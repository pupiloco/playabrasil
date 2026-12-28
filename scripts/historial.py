"""Historial permanente de muestras: sitio/datos/historial/<lugar>.json

Cada corrida agrega lo nuevo y corrige lo que la fuente haya corregido. Nunca borra una muestra vieja.
Forma: {"unidad", "limites": [aviso, tope], "playas": {id_playa: {id_punto: {"n": nombre, "m": [muestra, ...]}}}}
Muestra: [fecha, calificación, valor, lluvia]
  calificación  1 apto, 0 impropio, null no informada, 0.5 solo se sabe que la playa dio apta en parte de sus puntos
  valor         bacterias cada 100 ml; texto si el laboratorio informó un límite ("<10", ">24196"); null si no se publicó
  lluvia        0 sin lluvia, 1 débil, 2 moderada, 3 intensa (solo Santa Catarina). Los null del final no se escriben.
En el río Uruguay (CARU) siguen dos más: E. coli cada 100 ml y cianobacterias (0 vigilancia, 1 alerta 1, 2 alerta 2);
  ahí la calificación dice si esa muestra quedó dentro del valor guía, y es cuenta nuestra.
"""
import csv, html, io, json, re, sys, time, unicodedata, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from difflib import SequenceMatcher

SEMANAL = "https://sistemasinter.cetesb.sp.gov.br/praias/qualipraias-web.html"
MICRO = "https://www.cetesb.sp.gov.br/cetesb/qualidade_ambiental/agua/praias_litoraneas/resultados_microbiologicos"
IMA_CSV = "https://balneabilidade.ima.sc.gov.br/relatorio/exportarCSV"
DESDE = 2025
UNIDAD = {"ER": "UFC de enterococos por 100 ml", "COR": "UFC de enterococos por 100 ml", "RJ": "NMP de enterococos por 100 ml", "SP": "UFC de enterococos por 100 ml", "SC": "NMP de E. coli por 100 ml"}
LIMITES = {"ER": [35, 35], "COR": [35, 35], "RJ": [100, 400], "SP": [100, 400], "SC": [800, 2000]}
PROPIOS = {"RJ", "SP", "SC"}  # estados con lector propio; de los demás solo hay calificación
LLUVIA = {"ausente": 0, "fraca": 1, "moderada": 2, "intensa": 3}


def norm(s):
    s = unicodedata.normalize("NFKD", str(s or "").replace("ª", "").replace("º", "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


# ---------- almacén ----------
def lugar(uf, municipio, region=None): return {"rio": "rio-de-janeiro", "buzios": "buzios"}.get(region) or norm(municipio).replace(" ", "-") + ("" if uf in PROPIOS else "-rj" if uf == "RI" else f"-{uf.lower()}")


def abrir(dir_, k, uf):
    f = dir_ / f"{k}.json"
    return json.loads(f.read_text("utf-8")) if f.exists() else {"uf": uf, "unidad": UNIDAD.get(uf), "limites": LIMITES.get(uf), "playas": {}}


def guardar(dir_, k, d):
    """Una línea por punto: se lee bien en el diff y ocupa poco."""
    dir_.mkdir(parents=True, exist_ok=True); c = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
    playas = ",\n".join(f' {c(b)}: {{\n' + ",\n".join(f'  {c(p)}: {{"n": {c(v["n"])}, "m": {c(v["m"])}}}' for p, v in sorted(ps.items())) + "\n }" for b, ps in sorted(d["playas"].items()))
    cab = "".join(f' {c(x)}: {c(y)},\n' for x, y in d.items() if x != "playas")
    (dir_ / f"{k}.json").write_text("{\n" + cab + ' "playas": {\n' + playas + "\n}}\n", "utf-8")


def recortar(m):
    m = list(m)
    while len(m) > 2 and m[-1] is None: m.pop()
    return m


def fundir(viejas, nuevas, tolerancia=0):
    """Suma muestras a una serie. Una nueva pisa a la vieja de la misma fecha solo en lo que trae; nada se borra.

    tolerancia: días de diferencia que se consideran la misma muestra (CETESB titula la semana por el domingo).
    """
    s = {m[0]: list(m) + [None] * (6 - len(m)) for m in viejas}
    for n in nuevas:
        n = list(n) + [None] * (6 - len(n)); d = date.fromisoformat(n[0])
        k = n[0] if n[0] in s else next((f for f in (str(d + timedelta(days=i * z)) for i in range(1, tolerancia + 1) for z in (1, -1)) if f in s), None)
        if k is None: s[n[0]] = n
        else: s[k] = [k] + [b if b is not None else a for a, b in zip(s[k][1:], n[1:])]
    return [recortar(s[k]) for k in sorted(s)]


def agregar(d, playa, punto, nombre, muestras, tolerancia=0):
    p = d["playas"].setdefault(playa, {}).setdefault(punto, {"n": nombre, "m": []})
    p["n"], p["m"] = nombre, fundir(p["m"], muestras, tolerancia)


def por_playa(puntos, n=None):
    """[fecha, fracción apta] de una playa a partir de las series de sus puntos."""
    f = {}
    for p in puntos.values():
        for m in p["m"]:
            if m[1] is not None: f.setdefault(m[0], []).append(m[1])
    r = [[k, round(sum(v) / len(v), 2)] for k, v in sorted(f.items())]
    return r[-n:] if n else r


# ---------- San Pablo ----------
def fechas(dias, anio):
    """Los encabezados traen solo el día; cuando baja, cambió el mes. Tolera un día mal tipeado si el resto es semanal."""
    out, mes, ant = [], 1, 0
    for d in dias:
        if d < ant: mes += 1
        ant = d
        try: out.append(date(anio, mes, d))
        except ValueError: out.append(None)
    base = out[0]
    if base and len(dias) >= 50:
        sem = [base + timedelta(days=7 * i) for i in range(len(dias))]
        if sum(a.day == b for a, b in zip(sem, dias)) >= len(dias) * .8: out = [b if b and abs((b - a).days) <= 2 else a for a, b in zip(sem, out)]
    if None in out or out[0].weekday() not in (6, 0): raise ValueError(f"encabezado de fechas ilegible o de otro año ({anio}): {dias}")
    return [x.isoformat() for x in out]


def leer_semanal(pagina):
    """Clasificación semanal de CETESB: [(municipio, punto, [[fecha, 1|0], ...])] de norte a sur."""
    limpio = lambda t: " ".join(html.unescape(re.sub(r"<[^>]+>", " ", t)).split())
    a = re.search(r"Classifica\S+ Semanal por Munic\S+\s+\S+\s+(20\d\d)", limpio(pagina)); filas = re.findall(r"<tr([^>]*)>(.*?)</tr>", pagina, re.S)
    if not a: raise ValueError("CETESB semanal: no aparece el año")
    dias, mun, out = None, None, []
    for atr, t in filas:
        c = [limpio(x) for x in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", t, re.S)]
        if dias is None:
            if len(c) >= 50 and all(x.isdigit() for x in c): dias = fechas([int(x) for x in c], int(a[1]))
            continue
        if "city-row" in atr: mun = c[0]; continue
        if len(c) != len(dias) + 1: raise ValueError(f"CETESB semanal: {len(c)} celdas en «{c[:1]}», esperaba {len(dias) + 1}")
        e = {"P": 1, "SB": 1, "I": 0}
        out.append((mun, c[0], [[f, e[x.upper()]] for f, x in zip(dias, c[1:]) if x.upper() in e]))
    if len(out) < 100: raise ValueError(f"CETESB semanal: solo {len(out)} puntos")
    return out


def leer_micro(pdf, anio):
    """PDF de enterococos de CETESB: [(punto, [[fecha, None, valor], ...])]. Ubica cada valor por su columna."""
    import pdfplumber
    out, cols = [], None
    with pdfplumber.open(io.BytesIO(pdf)) as doc:
        for pag in doc.pages:
            lineas = {}
            for w in pag.extract_words(keep_blank_chars=False, x_tolerance=1.5): lineas.setdefault(round((w["top"] + w["bottom"]) / 2 / 3), []).append(w)
            filas = []
            for k in sorted(lineas):  # junta renglones partidos por el redondeo
                if filas and abs(filas[-1][0] - k) <= 1 and k - filas[-1][0] < 2 and not (set(range(int(min(w["x0"] for w in lineas[k])), int(max(w["x1"] for w in lineas[k])))) & {int(w["x0"]) for w in filas[-1][1]}): filas[-1][1].extend(lineas[k])
                else: filas.append([k, lineas[k]])
            for _, ws in filas:
                ws.sort(key=lambda w: w["x0"]); txt = " ".join(w["text"] for w in ws)
                if re.search(r"Local de Amostragem", txt, re.I):
                    n = [w for w in ws if w["text"].isdigit()]; x0 = next(w["x0"] for w in ws if w["text"].lower() == "local")
                    f = fechas([int(w["text"]) for w in n], anio); cx = [(w["x0"] + w["x1"]) / 2 for w in n]
                    cols = (x0, list(zip(cx, f)), min(b - a for a, b in zip(cx, cx[1:])) * .75); continue
                if not cols: continue
                izq, c, margen = cols; vals, nombre = [], []
                for w in ws:
                    m = (w["x0"] + w["x1"]) / 2
                    if m < c[0][0] - margen:
                        if w["x0"] >= izq - 4: nombre.append(w["text"])
                        continue
                    d, f = min((abs(m - x), f) for x, f in c)
                    if d <= margen and re.fullmatch(r"[<>]?\d+", w["text"]): vals.append([f, None, int(w["text"]) if w["text"].isdigit() else w["text"]])
                if nombre and len(vals) >= 3: out.append((" ".join(nombre), vals))
    if len(out) < 50: raise ValueError(f"PDF de CETESB: año {anio}, {len(out)} puntos")
    # Las semanas todavía sin analizar vienen rellenas con ceros: no son mediciones
    col = {}
    for _, v in out:
        for f, _, x in v: col.setdefault(f, []).append(x)
    vacias = {f for f, x in col.items() if sum(y == 0 for y in x) >= len(x) * .9}
    out = [(n, [x for x in v if x[0] not in vacias]) for n, v in out]
    return out


ABREV = {"r": "", "rua": "", "av": "", "avenida": "", "praia": "", "da": "", "de": "", "do": "", "das": "", "dos": "", "col": "colonia", "sta": "santa", "s": "sao", "i": "ilha", "dois": "2", "xv": "quinze", "15": "quinze", "trav": "travessa", "pca": "praca", "baln": "balneario", "balnerario": "balneario", "jd": "jardim", "estr": "estrada", "cond": "condominio", "h": "", "altura": "", "no": "", "n": "", "do": ""}
def claves(s): return [y for x in re.sub(r"\b(i|ilha) anchieta\b", "", norm(s)).split() if (y := ABREV.get(x, x))]


def parecido(a, b):
    """0 a 1. Pesa más la primera palabra; compara también sin «prainha» o «balneário» adelante, que no todos escriben."""
    def f(A, B): return .55 * SequenceMatcher(None, A[0], B[0]).ratio() + .45 * SequenceMatcher(None, " ".join(A), " ".join(B)).ratio() if A and B else 0
    A, B = claves(a), claves(b); corta = lambda r: r[1:] if len(r) > 1 and r[0] in ("prainha", "balneario") else r
    return max(f(A, B), f(corta(A), corta(B)))


def alinear(a, b, minimo=.5):
    """Cruza dos listas del mismo litoral en el mismo orden, aunque escriban distinto los nombres. [(i, j)]"""
    n, m = len(a), len(b); P = [[parecido(x, y) for y in b] for x in a]; T = [[0.0] * (m + 1) for _ in range(n + 1)]
    for i in range(n):
        for j in range(m): T[i + 1][j + 1] = max(T[i][j + 1], T[i + 1][j], T[i][j] + (P[i][j] if P[i][j] >= minimo else -1))
    r, i, j = [], n, m
    while i and j:
        if P[i - 1][j - 1] >= minimo and abs(T[i][j] - T[i - 1][j - 1] - P[i - 1][j - 1]) < 1e-9: r.append((i - 1, j - 1)); i -= 1; j -= 1
        elif T[i][j] == T[i - 1][j]: i -= 1
        else: j -= 1
    # Lo que quedó suelto por estar en otro orden: solo si el nombre es casi igual y no hay dos candidatos
    r = r[::-1]; li, lj = [i for i in range(n) if i not in {x for x, _ in r}], [j for j in range(m) if j not in {y for _, y in r}]
    for i in li:
        c = [j for j in lj if P[i][j] >= .85]
        if len(c) == 1 and sum(P[k][c[0]] >= .85 for k in li) == 1: r.append((i, c[0]))
    return sorted(r)


def regla(valores, limites, previos=5):
    """Calificación que sale de los últimos 5 valores, para controlar que los datos cruzados sean del mismo punto."""
    n = lambda v: float(str(v).strip("<>")); v = [n(x) for x in valores if x is not None][-previos:]
    return None if len(v) < previos else 0 if v[-1] > limites[1] or sum(x > limites[0] for x in v) >= 2 else 1


# ---------- Santa Catarina ----------
def leer_csv(b):
    """CSV del IMA para una playa y un año: {punto: [[fecha, calificación, valor, lluvia], ...]}"""
    f = list(csv.reader(io.StringIO(b.decode("utf-8-sig", "replace"))))
    if not f or len(f[0]) < 13: raise ValueError("IMA: el CSV no tiene las 13 columnas de siempre")
    out = {}
    for x in f[1:]:
        if len(x) < 13 or not (d := re.fullmatch(r"(\d\d)/(\d\d)/(\d{4})", x[4].strip())): continue
        v, c = x[11].replace(" ", ""), norm(x[12])
        out.setdefault(x[2].strip(), []).append([f"{d[3]}-{d[2]}-{d[1]}", 0 if c.startswith("impr") else 1 if c.startswith("pr") else None,
                                                 int(v) if v.isdigit() else v if re.fullmatch(r"[<>]\d+", v) else None, LLUVIA.get(norm(x[8]))])
    return out


# ---------- corridas ----------
NORTE = {"ubatuba", "caraguatatuba", "sao sebastiao", "ilhabela"}
def _lote(dir_, uf, filas, tolerancia=0):
    """filas: [(lugar, playa, punto, nombre, muestras)]"""
    n = 0
    for k in {f[0] for f in filas}:
        d = abrir(dir_, k, uf)
        for l, b, p, nombre, ms in filas:
            if l == k: antes = len(d["playas"].get(b, {}).get(p, {"m": []})["m"]); agregar(d, b, p, nombre, ms, tolerancia); n += len(d["playas"][b][p]["m"]) - antes
        guardar(dir_, k, d)
    return n


def san_pablo(dir_, puntos, bajar):
    """puntos: [dict(id, crudo, playa, nombre, municipio, fecha, ok)] en el orden de CETESB (norte a sur)."""
    avisos, n, hoy = [], 0, date.today().year
    fila = lambda p, ms: (lugar("SP", p["municipio"]), p["playa"], p["id"], p["nombre"], ms)
    clase = {}
    try:
        sem = leer_semanal(bajar(SEMANAL).decode("utf-8", "replace"))
        for i, j in alinear([p["crudo"] for p in puntos], [x[1] for x in sem]):
            if norm(sem[j][0]) == norm(puntos[i]["municipio"]): clase[i] = sem[j][2]
        if len(clase) < len(puntos) * .9: raise ValueError(f"solo cruzan {len(clase)} de {len(puntos)} puntos")
        n += _lote(dir_, "SP", [fila(puntos[i], ms) for i, ms in clase.items()], 2)
    except Exception as e: clase = {}; avisos.append(f"clasificación semanal: {type(e).__name__}: {e}")
    n += _lote(dir_, "SP", [fila(p, [[p["fecha"], p["ok"]]]) for p in puntos if p["ok"] is not None], 2)
    try:
        pag = html.unescape(bajar(MICRO).decode("utf-8", "replace")); listo = dir_ / "leidos.json"; ya = json.loads(listo.read_text()) if listo.exists() else []
        for t in re.findall(r"<tr>(.*?)</tr>", pag, re.S):
            u = re.search(r"href=['\"]([^'\"]*dam/v1[^'\"]*)", t); a = re.search(r"\b(20\d\d)\b", re.sub(r"<[^>]+>|href=\S+", " ", t)); norte = "Litoral Norte" in t
            if not u or not a or int(a[1]) < DESDE: continue
            anio, clave = int(a[1]), f"{a[1]}-{'norte' if norte else 'sur'}"
            if clave in ya: continue
            try:
                v = leer_micro(bajar(urllib.parse.urljoin(MICRO, u[1])), anio); ix = [i for i, p in enumerate(puntos) if (norm(p["municipio"]) in NORTE) == norte]; filas = []
                for x, y in alinear([puntos[i]["crudo"] for i in ix], [f[0] for f in v]):
                    i, ms = ix[x], v[y][1]
                    ofi = dict((f, c) for f, c in clase.get(i, [])); ac = [r == ofi[ms[t][0]] for t in range(len(ms)) if ms[t][0] in ofi and (r := regla([m[2] for m in ms[:t + 1]], LIMITES["SP"])) is not None]
                    if len(ac) >= 5 and sum(ac) / len(ac) < .6: avisos.append(f"{anio} {puntos[i]['crudo']}: los valores no coinciden con la calificación oficial, no los uso"); continue
                    filas.append(fila(puntos[i], ms))
                if len(filas) < len(ix) * .8: raise ValueError(f"solo cruzan {len(filas)} de {len(ix)} puntos")
                n += _lote(dir_, "SP", filas, 2)
                if anio < hoy: ya.append(clave)
            except Exception as e: avisos.append(f"valores {clave}: {type(e).__name__}: {e}")
        listo.write_text(json.dumps(sorted(ya)) + "\n")
    except Exception as e: avisos.append(f"valores: {type(e).__name__}: {e}")
    return n, avisos


def santa_catarina(dir_, mapa, playa_id, bajar, titulo, segundos=480):
    """Baja el CSV anual del IMA solo para las playas a las que les falta algo. Lo que no entra en el tiempo, sigue en la próxima corrida."""
    fin, hoy, grupos, avisos = time.time() + segundos, date.today().year, {}, []
    for p in mapa: grupos.setdefault((p["MUNICIPIO"], p["BALNEARIO"]), []).append(p)
    D = {k: abrir(dir_, k, "SC") for k in {lugar("SC", m) for m, _ in grupos}}; tareas = []
    for (m, b), ps in grupos.items():
        d, pid = D[lugar("SC", m)], playa_id(m, b); d.setdefault("anios", {})
        serie = lambda p: d["playas"].get(pid, {}).get(p["CODIGO"][:8], {"m": []})["m"]
        falta = any(not (s := serie(p)) or s[-1][0] < str(p["ULTIMA_COLETA"])[:10] or len(s[-1]) < 3 or s[-1][2] is None for p in ps)
        for a in range(hoy, DESDE - 1, -1):
            if (a == hoy and falta) or (a < hoy and a not in d["anios"].get(pid, [])): tareas.append((a, m, b))
    tareas.sort(key=lambda t: -t[0])

    def una(t):
        if time.time() > fin: return t, None
        for intento in range(2):
            try: r = leer_csv(bajar(IMA_CSV, 60, urllib.parse.urlencode({"municipioID": t[1], "localID": t[2], "ano": t[0]}).encode())); time.sleep(.3); return t, r
            except Exception as e: err = e; time.sleep(2)
        return t, err

    n = pend = 0
    with ThreadPoolExecutor(3) as ex:
        for (a, m, b), r in ex.map(una, tareas):
            if r is None: pend += 1; continue
            if isinstance(r, Exception): avisos.append(f"{m}, {b} {a}: {type(r).__name__}: {r}"); continue
            d, pid = D[lugar("SC", m)], playa_id(m, b)
            for p in grupos[(m, b)]:
                ms = r.get(p["PONTO_NOME"].strip(), []); antes = len(d["playas"].get(pid, {}).get(p["CODIGO"][:8], {"m": []})["m"])
                agregar(d, pid, p["CODIGO"][:8], ", ".join(x for x in (p["PONTO_NOME"].strip(), str(p.get("LOCALIZACAO") or "").strip()) if x), ms); n += len(d["playas"][pid][p["CODIGO"][:8]]["m"]) - antes
            if a < hoy: d["anios"].setdefault(pid, []).append(a)
    for k, d in D.items(): guardar(dir_, k, d)
    if pend: avisos.append(f"{pend} descargas quedaron para la próxima corrida")
    return n, avisos


def rio(dir_, playas, boletines, valores):
    """Río y Búzios: los boletines que se fueron juntando, más los valores si algún día aparecen."""
    n = 0
    for reg, H in boletines.items():
        filas = []
        for b in playas:
            if (b["zona"] == "buzios") != (reg == "buzios"): continue
            for i, p in enumerate(b["puntos"]):
                ms = []
                for e in H:
                    r = e["playas"].get(b["id"]); v = e["puntos"][b["id"]][i] if "puntos" in e else r if r in (0, 1) else .5 if isinstance(r, float) else None
                    if v is not None: ms.append([e["fecha"], int(v) if v in (0, 1) else v])
                ms += [[x["fecha"], None, f"{'<' if x.get('menor') else '>' if x.get('mayor') else ''}{x['valor']}" if x.get("menor") or x.get("mayor") else x["valor"]] for x in (valores.get("puntos") or {}).get(f"{b['id']}/{i}", [])]
                filas.append((lugar("RJ", "", reg), b["id"], str(i), p["nombre"], ms))
        n += _lote(dir_, "RJ", filas)
    return n


def resto(dir_, estados):
    """Los demás estados: la calificación de cada boletín, una por punto y fecha."""
    n = 0
    for uf, e in estados.items():
        n += _lote(dir_, uf, [(lugar(uf, b["municipio"]), b["id"], p["id"], p["nombre"], [[p["fecha"], p["ok"]]] if p["ok"] is not None else []) for b in e["playas"] for p in b["puntos"]])
    return n
