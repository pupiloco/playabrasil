#!/usr/bin/env python3
"""Baja los datos del día y actualiza sitio/datos/*.json.

Tres fuentes independientes: si una falla, se conserva su último dato bueno,
queda anotado en estado.json y la página lo muestra.
  1. boletines: apta / impropia por punto (INEA, republicado por PraiaLimpa)
  2. clima:     pronóstico y mar (Open-Meteo)
  3. valores:   enterococos por 100 ml (archivo "Dados Brutos" del INEA)
"""
import csv, html, io, json, os, re, sys, unicodedata, urllib.parse, urllib.request, zipfile
from datetime import date, datetime, timedelta, timezone
from difflib import SequenceMatcher
from pathlib import Path

DATOS = Path(__file__).resolve().parent.parent / "sitio" / "datos"
BRT = timezone(timedelta(hours=-3))
REPO = os.environ.get("GITHUB_REPOSITORY", "local")
UA = f"playas-rio-buzios/1.0 (+https://github.com/{REPO})"
PRAIALIMPA = {"rio": "https://praialimpa.net/rio-de-janeiro/rio-de-janeiro/",
              "buzios": "https://praialimpa.net/rio-de-janeiro/buzios/"}
ESTADOS = {"propria": 1, "impropria": 0, "interditada": 0, "amostragem-nao-realizada": None}
INEA = ["https://www.inea.rj.gov.br/ar-agua-e-solo/como-e-feito-o-monitoramento-das-praias/",
        "https://www.inea.rj.gov.br/ar-agua-e-solo/balneabilidade-das-praias/"]
CLIMA = {"sul": (-22.987, -43.205), "barra": (-23.015, -43.40), "buzios": (-22.755, -41.885)}
MAR = {"oeste": (-23.06, -43.55), "barra": (-23.03, -43.35), "sul": (-23.0, -43.205),
       "baia": (-22.95, -43.16), "buzS": (-22.78, -41.90), "buzE": (-22.735, -41.87)}
DIAS = 8


def leer(n): return json.loads((DATOS / n).read_text("utf-8"))
def escribir(n, d): (DATOS / n).write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", "utf-8")
def norm(s):
    s = unicodedata.normalize("NFKD", str(s or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def bajar(url, espera=60):
    partes = urllib.parse.urlsplit(url)
    url = urllib.parse.urlunsplit(partes._replace(path=urllib.parse.quote(partes.path, safe="/%")))
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=espera) as r:
        return r.read()


# ---------- 1. boletines ----------
def parsear_boletin(pagina):
    f = re.search(r"Atualizado em (\d{2})/(\d{2})/(\d{4})", pagina)
    if not f: raise ValueError("PraiaLimpa: no aparece la fecha del boletín")
    pts = []
    patron = r'<div class="beach">\s*<div class="status ([^"]*)">.*?</div>\s*<div class="name">\s*<a[^>]*>(.*?)</a>\s*</div>\s*<div class="location">(.*?)</div>'
    for clase, praia, ref in re.findall(patron, pagina, re.S):
        c = clase.strip()
        if c not in ESTADOS: raise ValueError(f"PraiaLimpa: estado desconocido «{c}»")
        limpio = lambda t: html.unescape(re.sub(r"<[^>]+>", "", t)).strip()
        pts.append((limpio(praia), limpio(ref), ESTADOS[c]))
    if not pts: raise ValueError("PraiaLimpa: no se encontró ninguna playa (¿cambió la página?)")
    return f"{f[3]}-{f[2]}-{f[1]}", pts


def cruzar(pts, playas):
    """Une cada punto del boletín con el catálogo. Devuelve estados por playa y lo que no cruzó."""
    libres, res, faltan = list(pts), {}, []
    for b in playas:
        res[b["id"]] = []
        for p in b["puntos"]:
            cand = [(SequenceMatcher(None, norm(r), norm(p["ref"])).ratio(), i)
                    for i, (pr, r, _) in enumerate(libres) if norm(pr) == norm(b["praia"])]
            mejor = max(cand, default=(0, -1))
            if mejor[0] >= 0.8: res[b["id"]].append(libres.pop(mejor[1])[2])
            else: res[b["id"]].append(None); faltan.append(f'{b["nombre"]}: {p["ref"]}')
    return res, faltan


def boletines():
    playas, hist, faltan, fechas = leer("playas.json"), leer("boletines.json"), [], []
    for ciudad, url in PRAIALIMPA.items():
        grupo = [b for b in playas if (b["zona"] == "buzios") == (ciudad == "buzios")]
        fecha, pts = parsear_boletin(bajar(url).decode("utf-8", "replace"))
        puntos, f = cruzar(pts, grupo)
        if len(f) > len(pts) // 3: raise ValueError(f"{ciudad}: no cruzan {len(f)} puntos, no piso los datos")
        faltan += f; fechas.append(fecha)
        if hist[ciudad] and fecha < hist[ciudad][-1]["fecha"]: continue
        frac = {k: (round(sum(x == 1 for x in v) / len(v), 2) if any(x is not None for x in v) else None) for k, v in puntos.items()}
        nuevo = {"fecha": fecha, "fuente": "PraiaLimpa", "playas": frac, "puntos": puntos}
        hist[ciudad] = [e for e in hist[ciudad] if e["fecha"] != fecha] + [nuevo]
    escribir("boletines.json", hist)
    return "Boletines del " + " y ".join(fechas) + (f". Sin cruzar: {'; '.join(faltan)}" if faltan else "")


# ---------- 2. clima ----------
def om(host, camino, puntos, **q):
    q |= {"latitude": ",".join(str(a) for a, _ in puntos), "longitude": ",".join(str(b) for _, b in puntos), "timezone": "America/Sao_Paulo"}
    r = json.loads(bajar(f"https://{host}/v1/{camino}?" + urllib.parse.urlencode(q, safe=",")))
    return r if isinstance(r, list) else [r]


def armar_clima(met, mar, ahora):
    red = lambda l, n=1: [None if x is None else round(x, n) for x in l]
    out = {"actualizado": ahora, "dias": met[0]["daily"]["time"][1:], "zonas": {}, "mar": {}}
    for z, r in zip(CLIMA, met, strict=True):
        d = r["daily"]
        out["zonas"][z] = dict(tmax=red(d["temperature_2m_max"][1:]), sensacion=red(d["apparent_temperature_max"][1:]), lluvia_mm=red(d["precipitation_sum"][1:]),
            lluvia_prob=d["precipitation_probability_max"][1:], uv=red(d["uv_index_max"][1:]), rafagas=red(d["wind_gusts_10m_max"][1:]),
            viento_dir=d["wind_direction_10m_dominant"][1:], lluvia_ayer=d["precipitation_sum"][0] or 0)
    for z, r in zip(MAR, mar, strict=True):
        agua = []
        for dia in out["dias"]:
            v = [t for h, t in zip(r["hourly"]["time"], r["hourly"]["sea_surface_temperature"]) if h.startswith(dia) and t is not None]
            agua.append(round(sum(v) / len(v), 1) if v else None)
        out["mar"][z] = dict(olas=red(r["daily"]["wave_height_max"], 2), agua=agua)
    n = len(out["dias"])
    if n != DIAS or any(len(m["olas"]) != n for m in out["mar"].values()): raise ValueError("Open-Meteo: cantidad de días inesperada")
    if any(x is None for z in out["zonas"].values() for k in ("tmax", "sensacion", "lluvia_mm", "lluvia_prob", "rafagas", "viento_dir") for x in z[k]) or any(x is None for m in out["mar"].values() for x in m["olas"]):
        raise ValueError("Open-Meteo: faltan valores")
    return out


def clima():
    met = om("api.open-meteo.com", "forecast", CLIMA.values(), past_days=1, forecast_days=DIAS,
             daily="temperature_2m_max,apparent_temperature_max,precipitation_sum,precipitation_probability_max,uv_index_max,wind_gusts_10m_max,wind_direction_10m_dominant")
    mar = om("marine-api.open-meteo.com", "marine", MAR.values(), forecast_days=DIAS, daily="wave_height_max", hourly="sea_surface_temperature")
    d = armar_clima(met, mar, datetime.now(BRT).isoformat(timespec="seconds"))
    escribir("clima.json", d)
    return f"Pronóstico del {d['dias'][0]} al {d['dias'][-1]}"


# ---------- 3. valores ----------
def filas(nombre, crudo):
    """Devuelve listas de filas de un .xlsx, .csv o .zip que los contenga."""
    n = nombre.lower().split("?")[0]
    if crudo[:2] == b"PK" and not n.endswith(".xlsx"):
        with zipfile.ZipFile(io.BytesIO(crudo)) as z:
            if "[Content_Types].xml" not in z.namelist():
                for m in z.namelist():
                    if m.lower().endswith((".xlsx", ".csv", ".txt")): yield from filas(m, z.read(m))
                return
    if crudo[:2] == b"PK":
        import openpyxl
        for hoja in openpyxl.load_workbook(io.BytesIO(crudo), read_only=True, data_only=True): yield [list(f) for f in hoja.iter_rows(values_only=True)]
        return
    if crudo[:4] == b"%PDF" or crudo[:4] == b"\xd0\xcf\x11\xe0" or crudo[:1] == b"<": raise ValueError(f"formato no soportado: {nombre}")
    try: t = crudo.decode("utf-8-sig")
    except UnicodeDecodeError: t = crudo.decode("latin-1")
    yield list(csv.reader(io.StringIO(t), delimiter=max(";,\t", key=t[:3000].count)))


def fecha_de(x):
    if isinstance(x, datetime): return x.date().isoformat()
    if isinstance(x, date): return x.isoformat()
    s = str(x or "").strip()
    if m := re.match(r"(\d{4})-(\d{2})-(\d{2})", s): return "-".join(m.groups())
    if m := re.match(r"(\d{1,2})/(\d{1,2})/(\d{4})", s): return f"{m[3]}-{int(m[2]):02}-{int(m[1]):02}"


def numero(x):
    if isinstance(x, (int, float)): return x
    s = re.sub(r"[^\d.,]", "", str(x or ""))
    if re.fullmatch(r"\d{1,3}(\.\d{3})+(,\d+)?", s): s = s.replace(".", "")
    try: return float(s.replace(",", "."))
    except ValueError: return None


def extraer_valores(tablas, playas, guardar=10):
    cod = {norm(p["codigo"]).replace(" ", ""): f'{b["id"]}/{i}' for b in playas for i, p in enumerate(b["puntos"]) if p.get("codigo")}
    res, vio = {}, False
    for t in tablas:
        for i, f in enumerate(t[:40]):
            c = [norm(x) for x in f]
            col = lambda *k: next((j for j, x in enumerate(c) if any(q in x for q in k)), None)
            cv, cf, cp, cl = col("enteroc"), col("data"), col("codigo", "ponto", "estacao"), col("localiza", "referencia")
            cb = col("praia")
            if cv is None or cf is None: continue
            vio = True
            for r in t[i + 1:]:
                r = list(r) + [None] * (len(c) - len(r)); fe, v = fecha_de(r[cf]), numero(r[cv])
                if not fe or v is None: continue
                k = cod.get(norm(r[cp]).replace(" ", "")) if cp is not None else None
                if not k and cb is not None:
                    donde = r[cl] if cl is not None else ""
                    cand = [(SequenceMatcher(None, norm(donde), norm(p["ref"])).ratio() if len(b["puntos"]) > 1 or b["praia"] == "Recreio" else 1, f'{b["id"]}/{j}')
                            for b in playas if norm(b["praia"]) == norm(r[cb]) for j, p in enumerate(b["puntos"])]
                    m = max(cand, default=(0, None)); k = m[1] if m[0] >= 0.8 else None
                if k: res.setdefault(k, {})[fe] = dict(fecha=fe, valor=round(v), menor="<" in str(r[cv]), mayor=">" in str(r[cv]))
            break
    if not vio: raise ValueError("no hay una tabla con columnas de fecha y enterococos")
    if not res: raise ValueError("hay tabla de enterococos, pero ningún punto cruza con el catálogo")
    return {k: [d[f] for f in sorted(d)[-guardar:]] for k, d in sorted(res.items())}


def valores():
    enlaces, errores = [], []
    for u in INEA:
        try: pag = bajar(u).decode("utf-8", "replace")
        except Exception as e: errores.append(f"{type(e).__name__}: {e}"); continue
        for href, txt in re.findall(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', pag, re.S | re.I):
            if "dados brutos" in norm(re.sub(r"<[^>]+>", "", html.unescape(txt))): enlaces.append(urllib.parse.urljoin(u, html.unescape(href)))
    if not enlaces: raise ValueError("no encontré el enlace a Dados Brutos. " + "; ".join(errores)[:200])
    for u in dict.fromkeys(enlaces):
        try:
            tablas = list(filas(u, bajar(u, 180)))
            for t in tablas[:3]: print("   muestra del archivo:", t[:4])
            pts = extraer_valores(tablas, leer("playas.json"))
            escribir("valores.json", dict(actualizado=date.today().isoformat(), origen=u, unidad="NMP de enterococos por 100 ml", puntos=pts))
            return f"{len(pts)} puntos, último valor del {max(v[-1]['fecha'] for v in pts.values())}"
        except Exception as e: errores.append(f"{u}: {e}")
    raise ValueError("; ".join(errores)[:400])


def main():
    est, bien, hoy = leer("estado.json"), 0, datetime.now(BRT)
    for nombre, f in (("boletines", boletines), ("clima", clima), ("valores", valores)):
        try:
            d = f(); est["fuentes"][nombre] = dict(ok=True, ultimo_ok=hoy.date().isoformat(), detalle=d); bien += 1; print("OK   ", nombre, d)
        except Exception as e:
            est["fuentes"].setdefault(nombre, {"ultimo_ok": None}).update(ok=False, detalle=f"{type(e).__name__}: {e}"[:400])
            print(f"::warning title={nombre}::{type(e).__name__}: {e}")
    est["corrida"] = hoy.isoformat(timespec="seconds"); escribir("estado.json", est)
    # Boletines y clima son imprescindibles: si caen los dos, el job sale en rojo.
    ok = est["fuentes"]; return 0 if ok["boletines"]["ok"] or ok["clima"]["ok"] else 1


if __name__ == "__main__": sys.exit(main())
