#!/usr/bin/env python3
"""Baja los datos del día y actualiza sitio/datos/*.json.

Fuentes independientes: si una falla, se conserva su último dato bueno,
queda anotado en estado.json y la página lo muestra.
  1. boletines: apta / impropia por punto en Río y Búzios (INEA, republicado por PraiaLimpa)
  2. sp:        apta / impropia por punto en San Pablo (CETESB)
  3. sc:        apta / impropia por punto en Santa Catarina (IMA)
  4. clima:     pronóstico, mar, marea y sol (Open-Meteo)
  5. valores:   enterococos por 100 ml en Río (archivo "Dados Brutos" del INEA)
  6. resto:     apta / impropia por punto en los demás estados (PraiaLimpa, ver resto.py)
  7. argentina: río Uruguay (CARU), Mar del Plata (OSSE) y resultados publicados en comunicados (ver argentina.py)
  8. historial: valor medido y calificación de cada muestra, por punto (ver historial.py)
"""
import csv, html, io, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request, zipfile
from datetime import date, datetime, timedelta, timezone
from difflib import SequenceMatcher
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import argentina, historial, resto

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
CETESB = ("https://services2.arcgis.com/BEvb0JJKmqoSCmHW/arcgis/rest/services/Praias_Litorâneas_visualização/FeatureServer/0/query?"
          "where=1%3D1&outFields=id_praia,municipio,praia,qualidade,data_amostra_final&outSR=4326&orderByFields=ordem&f=json")
IMA = "https://balneabilidade.ima.sc.gov.br/relatorio/mapa"
VENCE = 60  # días: una muestra más vieja no cuenta como apta ni impropia


def leer(n): return json.loads((DATOS / n).read_text("utf-8"))
def escribir(n, d): (DATOS / n).write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", "utf-8")
def norm(s):
    s = unicodedata.normalize("NFKD", str(s or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def bajar(url, espera=60, cuerpo=None):
    partes = urllib.parse.urlsplit(url)
    url = urllib.parse.urlunsplit(partes._replace(path=urllib.parse.quote(partes.path, safe="/%")))
    with urllib.request.urlopen(urllib.request.Request(url, data=cuerpo, headers={"User-Agent": UA}), timeout=espera) as r:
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


# ---------- 2 y 3. San Pablo y Santa Catarina ----------
MINUS = {"de", "da", "do", "dos", "das", "e"}
def titulo(s):
    t = " ".join(str(s or "").replace("´", "'").split()).lower()
    t = re.sub(r"(?<![^\W\d_'’])[^\W\d_]+", lambda m: m[0] if m[0] in MINUS and m.start() else m[0][0].upper() + m[0][1:], t)
    return re.sub(r"\b(Afpesp|Sesc)\b", lambda m: m[0].upper(), t)


def slug(s): return norm(s).replace(" ", "-")


def playa_id(uf, mun, pl): return f"{uf.lower()}-{slug(mun)}-{slug(pl)}"


def agrupar(uf, puntos, previo, minimo=100, caja=(-30, -22, -51, -44)):
    """puntos: (municipio, playa, detalle, lat, lon, estado, fecha, id). Una playa junta todos sus puntos."""
    if len(puntos) < minimo: raise ValueError(f"{uf}: llegaron solo {len(puntos)} puntos")
    ultima, playas = max(p[6] for p in puntos), {}
    for mun, pl, det, la, lo, ok, f, pid in puntos:
        if not (mun and pl and caja[0] <= la <= caja[1] and caja[2] <= lo <= caja[3]): raise ValueError(f"{uf}: punto incompleto ({mun}, {pl}, {la}, {lo})")
        vencida = (date.fromisoformat(ultima) - date.fromisoformat(f)).days > VENCE
        k = playa_id(resto.UF(uf), mun, pl)
        b = playas.setdefault(k, dict(id=k, nombre=pl, municipio=mun, puntos=[]))
        if pl != b["nombre"] and not pl.isascii(): b["nombre"] = pl  # "Itagua" e "Itaguá": gana la que tiene tilde
        b["puntos"].append(dict(id=pid, nombre=det or pl, ll=[round(la, 5), round(lo, 5)], ok=None if vencida else ok, fecha=f))
    if sum(x["ok"] is not None for b in playas.values() for x in b["puntos"]) < minimo: raise ValueError(f"{uf}: casi no hay puntos con control vigente")
    if previo and ultima < previo["fecha"]: raise ValueError(f"{uf}: la fuente devolvió datos más viejos que los publicados")
    viejo = {b["id"]: b["historial"] for b in (previo or {}).get("playas", [])}
    for b in playas.values():
        v = [x["ok"] for x in b["puntos"] if x["ok"] is not None]
        f = max(x["fecha"] for x in b["puntos"])
        h = [e for e in viejo.get(b["id"], []) if e[0] < f]
        b["historial"] = (h + [[f, round(sum(v) / len(v), 2)]] if v else h)[-12:]
    return dict(fecha=ultima, playas=sorted(playas.values(), key=lambda b: (slug(b["municipio"]), b["id"])))


def leer_cetesb(j):
    out = []
    for f in j["features"]:
        a, g = f["attributes"], f["geometry"]
        # "ENSEADA-R. CHILE" y "MARESIAS - PRAÇA DO SURF" son playa y punto; "TOQUE-TOQUE" y "PEREQUÊ-AÇU" son nombres
        nombre, det = (re.split(r"\s+-\s+|-(?!(?:toque|açu|mirim)\b)", titulo(a["praia"]), maxsplit=1, flags=re.I) + [""])[:2]
        if det.startswith("Ilha"): nombre, det = f"{nombre} ({det})", ""
        ok = {1: 1, 0: 0}.get(a["qualidade"])
        out.append((titulo(a["municipio"]), nombre.strip(), det, g["y"], g["x"], ok, datetime.fromtimestamp(a["data_amostra_final"] / 1000, BRT).date().isoformat(), a["id_praia"]))
    return out


def leer_ima(j):
    out = []
    for p in j:
        c = norm(p["CONDICAO"]); ok = 0 if c.startswith("impr") else 1 if c.startswith("pr") else None
        det = ", ".join(x for x in (str(p.get("PONTO_NOME") or "").strip(), str(p.get("LOCALIZACAO") or "").strip()) if x)
        out.append((titulo(p["MUNICIPIO"]), titulo(p["BALNEARIO"]), det, float(p["LATITUDE"]), float(p["LONGITUDE"]), ok, str(p["ULTIMA_COLETA"])[:10], p["CODIGO"][:8]))
    return out


def estado_uf(uf, puntos):
    o = leer("otros.json"); o[uf] = agrupar(uf, puntos, o.get(uf)); escribir("otros.json", o)
    n = [x["ok"] for b in o[uf]["playas"] for x in b["puntos"]]
    return f"{len(n)} puntos al {o[uf]['fecha']}: {n.count(1)} aptos, {n.count(0)} impropios, {n.count(None)} sin control vigente"


CRUDO = {}  # lo que bajaron sp y sc, para no pedirlo dos veces
def sp(): CRUDO["SP"] = json.loads(bajar(CETESB)); return estado_uf("SP", leer_cetesb(CRUDO["SP"]))
def sc(): CRUDO["SC"] = json.loads(bajar(IMA, cuerpo=b"")); return estado_uf("SC", leer_ima(CRUDO["SC"]))


# ---------- 6. los demás estados ----------
LEIDAS = {}  # {fuente: [partes que se leyeron bien en esta corrida]}, para las que siguen con lo anterior si falla una parte
def otros_estados():
    """Cada estado es independiente: si uno falla, queda su último dato bueno."""
    f = DATOS / "resto.json"; o = json.loads(f.read_text("utf-8")) if f.exists() else {}
    g = DATOS / "coordenadas.json"; coord = json.loads(g.read_text("utf-8")) if g.exists() else {}
    paginas, mal, sin = {}, [], []
    for k, (camino, _, _) in resto.ESTADOS.items():
        try: paginas[k] = resto.leer_pagina(bajar(f"{resto.PRAIALIMPA}{camino}/").decode("utf-8", "replace"), k)
        except Exception as e: mal.append(f"{k}: {type(e).__name__}: {e}"[:160])
    if not paginas: raise ValueError("; ".join(mal)[:400])
    hoy = datetime.now(BRT).date()
    # Lo que no se encontró se vuelve a buscar una vez por mes
    coord = {k: v for k, v in coord.items() if v[0] is not None or (hoy - date.fromisoformat(v[2])).days < 30}
    mal += resto.ubicar([(k, x) for k, xs in paginas.items() for x in xs], coord, bajar, hoy.isoformat())
    g.write_text("{\n" + ",\n".join(f" {json.dumps(k, ensure_ascii=False)}: {json.dumps(v)}" for k, v in sorted(coord.items())) + "\n}\n", "utf-8")
    for k, xs in paginas.items():
        pts, s = resto.con_coordenadas(k, xs, coord); sin += s
        try: o[k] = agrupar(k, pts, o.get(k), 3, resto.ESTADOS[k][2]); LEIDAS.setdefault("resto", []).append(k)
        except Exception as e: mal.append(f"{k}: {e}"[:160])
    escribir("resto.json", {k: o[k] for k in resto.ESTADOS if k in o})
    for a in mal: print(f"::notice title=resto::{a}")
    if sin: print(f"::notice title=resto::Sin ubicar ({len(sin)}): {'; '.join(sin)[:900]}")
    return f"{sum(len(e['playas']) for e in o.values())} playas en {len(o)} estados; {len(sin)} sin ubicar" + (f". Con problemas: {'; '.join(mal)}"[:260] if mal else "")


# ---------- 7. Argentina ----------
def argentina_():
    f, g = DATOS / "argentina.json", DATOS / "caru.json"; abrir = lambda x: json.loads(x.read_text("utf-8")) if x.exists() else {}
    est, previo = abrir(g), abrir(f); d, avisos = argentina.correr(bajar, DATOS / "historial", previo, est, datetime.now(BRT).date().isoformat(), historial, playa_id)
    if sum(len(e["playas"]) for e in d.values()) < sum(len(e["playas"]) for e in previo.values()) * .6: raise ValueError("quedaron muchas menos playas que antes: " + "; ".join(avisos)[:300])
    LEIDAS["argentina"] = est.pop("leidas"); escribir("argentina.json", d); escribir("caru.json", est)
    for a in avisos: print(f"::notice title=argentina::{a}")
    return f"{sum(len(e['playas']) for e in d.values())} playas en {len(d)} provincias; último informe de CARU, {est.get('ultimo', 's/d')}" + (f". {len(avisos)} avisos" if avisos else "")


# ---------- 8. historial ----------
VERANO = ("2025-12-21", "2026-03-20")
def guardar_historial():
    d, partes, avisos = DATOS / "historial", [], []
    partes.append(f"Río y Búzios +{historial.rio(d, leer('playas.json'), leer('boletines.json'), leer('valores.json'))}")
    if "SP" in CRUDO:
        pts = [dict(id=p[7], crudo=f["attributes"]["praia"], playa=playa_id("SP", p[0], p[1]), nombre=p[2] or p[1], municipio=p[0], fecha=p[6], ok=p[5]) for f, p in zip(CRUDO["SP"]["features"], leer_cetesb(CRUDO["SP"]))]
        n, a = historial.san_pablo(d, pts, bajar); partes.append(f"San Pablo +{n}"); avisos += a
    if "SC" in CRUDO:
        n, a = historial.santa_catarina(d, CRUDO["SC"], lambda m, b: playa_id("SC", titulo(m), titulo(b)), bajar, titulo); partes.append(f"Santa Catarina +{n}"); avisos += a
    f = DATOS / "resto.json"
    if f.exists(): partes.append(f"demás estados +{historial.resto(d, json.loads(f.read_text('utf-8')))}")
    # El historial por playa y el verano pasado salen de las muestras guardadas
    o = leer("otros.json")
    for uf, x in o.items():
        for b in x["playas"]:
            f = d / f"{historial.lugar(uf, b['municipio'])}.json"; pts = json.loads(f.read_text("utf-8"))["playas"].get(b["id"], {}) if f.exists() else {}
            h = historial.por_playa(pts); v = [y for a, y in h if VERANO[0] <= a <= VERANO[1]]
            if h: b["historial"] = h[-12:]
            b["verano"] = round(sum(v) / len(v) * 100, 1) if len(v) >= 6 else None
    escribir("otros.json", o)
    for a in avisos[:12]: print(f"::notice title=historial::{a}")
    tot = [m for f in d.glob("*.json") if f.name != "leidos.json" for b in json.loads(f.read_text("utf-8"))["playas"].values() for p in b.values() for m in p["m"]]
    return f"{len(tot)} muestras guardadas, {sum(len(m) > 2 and m[2] is not None for m in tot)} con valor ({', '.join(partes)})" + (f". {len(avisos)} avisos" if avisos else "")


# ---------- 4. clima ----------
def zonas_otros():
    """Un punto de pronóstico por municipio: el del medio de su costa."""
    z = {}
    f = DATOS / "resto.json"
    for uf, d in (leer("otros.json") | (json.loads(f.read_text("utf-8")) if f.exists() else {})).items():
        for b in d["playas"]: z.setdefault(f"{uf.lower()}-{slug(b['municipio'])}", []).extend(p["ll"] for p in b["puntos"])
    z, m = {k: tuple(sorted(v)[len(v) // 2]) for k, v in z.items()}, {}; f = DATOS / "argentina.json"
    # En Argentina hay ríos y lagos: ahí no se piden olas ni mareas
    for uf, d in (json.loads(f.read_text("utf-8")) if f.exists() else {}).items():
        for b in d["playas"]: m.setdefault((f"{uf.lower()}-{slug(b['municipio'])}", b["agua"] == "mar"), []).extend(p["ll"] for p in b["puntos"])
    a = {k: (tuple(sorted(v)[len(v) // 2]), mar) for (k, mar), v in m.items()}
    return z | {k: v for k, (v, _) in a.items()}, z | {k: v for k, (v, mar) in a.items() if mar}


def mareas(horas, nivel, dias):
    """Pleamares y bajamares del nivel horario del modelo. Saltea ondulaciones de menos de 10 cm."""
    ex = []
    for i in range(1, len(nivel) - 1):
        a, b, c = nivel[i - 1:i + 2]
        if None in (a, b, c) or not (a < b >= c or a > b <= c): continue
        t = "alta" if b > a else "baja"
        if ex and ex[-1][1] == t:  # entre las dos hubo una ondulación salteada: queda la más extrema
            if (b > ex[-1][2]) == (t == "alta"): ex[-1] = (horas[i], t, b)
        elif not ex or abs(ex[-1][2] - b) >= .1: ex.append((horas[i], t, b))
    return [[[h[11:16], t, round(v, 1)] for h, t, v in ex if h[:10] == d] for d in dias]


def om(host, camino, puntos, **q):
    q |= {"latitude": ",".join(str(a) for a, _ in puntos), "longitude": ",".join(str(b) for _, b in puntos), "timezone": "America/Sao_Paulo"}
    for i in (1, 2, 3):  # un corte de red no tiene que dejar el sitio con el pronóstico anterior
        try: r = json.loads(bajar(f"https://{host}/v1/{camino}?" + urllib.parse.urlencode(q, safe=","))); break
        except OSError as e:
            if i == 3: raise
            print(f"{host}: {type(e).__name__}: {e}. Reintento {i}"[:200]); time.sleep(20 * i)
    return r if isinstance(r, list) else [r]


def armar_clima(met, mar, ahora, cz=CLIMA, cm=MAR):
    red = lambda l, n=1: [None if x is None else round(x, n) for x in l]
    out = {"actualizado": ahora, "dias": met[0]["daily"]["time"][1:], "zonas": {}, "mar": {}}
    for z, r in zip(cz, met, strict=True):
        d = r["daily"]
        out["zonas"][z] = dict(tmax=red(d["temperature_2m_max"][1:]), sensacion=red(d["apparent_temperature_max"][1:]), lluvia_mm=red(d["precipitation_sum"][1:]),
            lluvia_prob=d["precipitation_probability_max"][1:], uv=red(d["uv_index_max"][1:]), rafagas=red(d["wind_gusts_10m_max"][1:]),
            viento_dir=d["wind_direction_10m_dominant"][1:], lluvia_ayer=d["precipitation_sum"][0] or 0,
            sol=[[a[11:16], b[11:16]] for a, b in zip(d["sunrise"][1:], d["sunset"][1:])])
    for z, r in zip(cm, mar, strict=True):
        agua = []
        for dia in out["dias"]:
            v = [t for h, t in zip(r["hourly"]["time"], r["hourly"]["sea_surface_temperature"]) if h.startswith(dia) and t is not None]
            agua.append(round(sum(v) / len(v), 1) if v else None)
        out["mar"][z] = dict(olas=red(r["daily"]["wave_height_max"], 2), periodo=red(r["daily"]["wave_period_max"]), olas_dir=r["daily"]["wave_direction_dominant"],
                             agua=agua, marea=mareas(r["hourly"]["time"], r["hourly"]["sea_level_height_msl"], out["dias"]))
    n = len(out["dias"])
    if n != DIAS or any(len(m["olas"]) != n for m in out["mar"].values()): raise ValueError("Open-Meteo: cantidad de días inesperada")
    if any(x is None for z in out["zonas"].values() for k in ("tmax", "sensacion", "lluvia_mm", "lluvia_prob", "rafagas", "viento_dir") for x in z[k]) or any(x is None for z, m in out["mar"].items() if z in MAR for x in m["olas"]):
        raise ValueError("Open-Meteo: faltan valores")
    return out


def clima():
    ez, em = zonas_otros(); cz, cm = CLIMA | ez, MAR | em
    met = om("api.open-meteo.com", "forecast", cz.values(), past_days=1, forecast_days=DIAS,
             daily="temperature_2m_max,apparent_temperature_max,precipitation_sum,precipitation_probability_max,uv_index_max,wind_gusts_10m_max,wind_direction_10m_dominant,sunrise,sunset")
    mar = om("marine-api.open-meteo.com", "marine", cm.values(), forecast_days=DIAS, daily="wave_height_max,wave_period_max,wave_direction_dominant",
             hourly="sea_surface_temperature,sea_level_height_msl")
    d = armar_clima(met, mar, datetime.now(BRT).isoformat(timespec="seconds"), cz, cm)
    (DATOS / "clima.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")) + "\n", "utf-8")
    return f"{len(cz)} zonas, del {d['dias'][0]} al {d['dias'][-1]}"


# ---------- 5. valores ----------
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


def anotar(fuentes, nombre, momento, detalle):
    """Una lectura buena. «leido»: hora de la última lectura buena de la fuente («todo») o de cada una de sus partes."""
    antes = fuentes.get(nombre, {}).get("leido", {})
    fuentes[nombre] = dict(ok=True, ultimo_ok=momento[:10], detalle=detalle, leido=antes | {k: momento for k in LEIDAS.get(nombre, ["todo"])})


def main():
    est, bien, hoy = leer("estado.json"), 0, datetime.now(BRT)
    for nombre, f in (("boletines", boletines), ("sp", sp), ("sc", sc), ("resto", otros_estados), ("argentina", argentina_), ("clima", clima), ("valores", valores), ("historial", guardar_historial)):
        try:
            d = f(); anotar(est["fuentes"], nombre, hoy.isoformat(timespec="seconds"), d); bien += 1; print("OK   ", nombre, d)
        except Exception as e:
            est["fuentes"].setdefault(nombre, {"ultimo_ok": None}).update(ok=False, detalle=f"{type(e).__name__}: {e}"[:400])
            nivel = "notice" if nombre == "valores" else "warning"  # valores es opcional: el sitio del INEA casi nunca responde
            print(f"::{nivel} title={nombre}::{type(e).__name__}: {e}")
    est["corrida"] = hoy.isoformat(timespec="seconds"); escribir("estado.json", est)
    # Boletines y clima son imprescindibles: si caen los dos, el job sale en rojo.
    ok = est["fuentes"]; return 0 if ok["boletines"]["ok"] or ok["clima"]["ok"] else 1


if __name__ == "__main__": sys.exit(main())
