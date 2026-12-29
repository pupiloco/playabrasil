"""Argentina. No hay un sistema nacional: cada organismo publica a su manera, y muchos no publican.

  caru  río Uruguay: informes semanales en PDF, con enterococos, E. coli y cianobacterias de cada playa
  mdp   Mar del Plata: mapa de Obras Sanitarias con una categoría por playa, sin valor ni fecha exacta
  costa la costa bonaerense sin boletín (argentina_costa.json): pronóstico y lo que se sepa. En el Río de la Plata suma el
        Cianosemáforo de la Provincia: riesgo por cianobacterias, semanal, en un CSV
  pub   resultados y prohibiciones que solo salieron en un comunicado o en la prensa: argentina_publicados.json, a mano

Regla (CARU y Autoridad del Agua bonaerense): el promedio, como media geométrica, de las últimas 5 muestras no puede pasar
de 35 enterococos ni de 200 E. coli cada 100 ml. CARU publica los valores, no un «apto»: la calificación es cuenta nuestra.
Muestra: [fecha, 1 dentro del valor guía o 0, enterococos, null, E. coli, cianobacterias 0 a 2]
"""
import csv, html, io, json, math, re, time, urllib.parse
import xml.etree.ElementTree as ET
from calendar import monthrange
from datetime import date
from difflib import SequenceMatcher
from pathlib import Path

CARU = "https://caru.org.uy/nuevositio/vigilancia-de-playas/"
OSSE = "https://www.osmgp.gov.ar/osse/banabilidad/"
CARPETA = "https://drive.google.com/embeddedfolderview?id={}#list"
PDF = "https://drive.google.com/uc?export=download&id={}"
KML = "https://www.google.com/maps/d/kml?mid={}&forcekml=1"
CIANO = "https://www.minfra.gba.gob.ar/visorciano/datos.csv"
NOMINATIM = "https://nominatim.openstreetmap.org/search?"
OVERPASS = "https://overpass-api.de/api/interpreter"
ENT, ECO, VENCE, VENTANA = 35, 200, 60, 150  # VENTANA: días hacia atrás que entran en el promedio, para no mezclar temporadas
FIJAS = {"er-concepcion-del-uruguay-isla-del-puerto": [-32.475, -58.215, "aproximada, no está en el mapa de CARU"]}
PROV = {"entre rios": "ER", "corrientes": "COR"}
CAJA = (-55.2, -21.7, -73.6, -53.6)
COSTA = Path(__file__).resolve().parent / "argentina_costa.json"
PUBLICADOS = Path(__file__).resolve().parent / "argentina_publicados.json"
MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()


def norm(s):
    import unicodedata
    s = unicodedata.normalize("NFKD", str(s or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def corta(f): return f"{int(f[8:])}/{int(f[5:7])}"
def num(v): return None if v is None else float(str(v).strip("<>"))
def mil(x): return f"{round(x):,}".replace(",", ".")


# ---------- CARU ----------
def leer_carpeta(pagina):
    """Vista simple de una carpeta pública de Drive: [(id, título, fecha)] del más viejo al más nuevo."""
    out = []
    for i, t in re.findall(r'<a[^>]+href="https://drive\.google\.com/file/d/([\w-]+)/[^"]*"[^>]*>(.*?)</a>', pagina, re.S):
        t = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", t)).split()); f = re.search(r"(20\d\d)\D{0,3}(\d\d)\D{0,3}(\d\d)", t)
        if f and "inf" in t.lower(): out.append((i, t, "-".join(f.groups())))
    return sorted(set(out), key=lambda x: x[2])


def valor(t):
    t = t.strip()
    if re.fullmatch(r"[<>]?\d{1,3}(\.\d{3})+", t): t = t.replace(".", "")
    return int(t) if t.isdigit() else t if re.fullmatch(r"[<>]\d+", t) else None


def dentro(en, ec, alga): return 0 if (num(en) or 0) > ENT or (num(ec) or 0) > ECO or alga == 2 else 1


def leer_informe(texto):
    """[(playa, municipio, provincia, [muestra, ...])] de las playas argentinas. Una visita sin muestra queda con todo en null."""
    out, act = [], None
    for l in texto.splitlines():
        l = " ".join(re.sub(r"([<>])\s+(?=\d)", r"\1", l).split())
        if c := re.match(r"[“\"«]\s*(.+?)\s*[”\"»]\s*,?\s*(.*?)\s*\((.+)\)\s*$", l):
            z = [x.strip() for x in c[3].split(",")]; act = None
            if z[-1] != "RA" or len(z) < 2 or norm(z[-2]) not in PROV: continue
            mun = z[0] if not c[2] or norm(c[2]).startswith("embalse") else c[2]
            act = (c[1], mun, PROV[norm(z[-2])], []); out.append(act)
        elif act and (f := re.match(r"(\d\d)/(\d\d)/(20\d\d) (\S+) (\S+) (.+)$", l)):
            a = norm(f[6]); alga = 0 if a.startswith("vigilancia") else int(a[-1]) if re.fullmatch(r"alerta [12]", a) else None
            ec, en = valor(f[4]), valor(f[5])
            act[3].append([f"{f[3]}-{f[2]}-{f[1]}", None if en is None and ec is None else dentro(en, ec, alga), en, None, ec, alga])
    if len(out) < 3 or not any(m[1] is not None for x in out for m in x[3]): raise ValueError(f"CARU: el informe trae {len(out)} playas argentinas legibles")
    return out


def media(v):
    v = [max(num(x), 1) for x in v if x is not None]
    return math.exp(sum(map(math.log, v)) / len(v)) if v else None


def decidir(ms, hoy):
    """(ok, por qué, alertas) a partir de las muestras de una playa, en orden de fecha."""
    ms = [list(m) + [None] * (6 - len(m)) for m in ms]; edad = lambda f: (date.fromisoformat(hoy) - date.fromisoformat(f)).days
    con = [m for m in ms if m[2] is not None or m[4] is not None]; v = [m for m in con if edad(m[0]) <= VENTANA][-5:]; vacia = ms and (not con or ms[-1][0] > con[-1][0])
    if not v or edad(v[-1][0]) > VENCE:
        return None, (f"en la visita del {corta(ms[-1][0])} no se pudo tomar la muestra: condiciones adversas o inseguras" if vacia else "no hay una muestra vigente" + (f" (la última es del {corta(con[-1][0])}/{con[-1][0][:4]})" if con else "")), []
    n, algas = len(v), [m[5] for m in ms if m[5] is not None and edad(m[0]) <= 30]; en, ec = media([m[2] for m in v]), media([m[4] for m in v])
    if algas and algas[-1] == 2: return 0, "hay una floración de cianobacterias en alerta 2: CARU recomienda no bañarse", []
    mal = [(x, t, b) for x, t, b in ((en, ENT, "enterococos"), (ec, ECO, "E. coli")) if x is not None and x > t]
    if mal:
        x, t, b = max(mal, key=lambda z: z[0] / z[1])
        return 0, f"{'su única muestra reciente dio' if n == 1 else f'el promedio de sus últimas {n} muestras da'} {mil(x)} {b} cada 100 ml, y el máximo es {t}", []
    al, u = [], v[-1]
    if n < 5: al.append(f"tiene solo {n} {'muestra reciente' if n == 1 else 'muestras recientes'}, y la regla pide 5")
    if not dentro(u[2], u[4], 0):
        b, x = ("enterococos", u[2]) if (num(u[2]) or 0) > ENT else ("E. coli", u[4]); al.append(f"la última muestra dio {x} {b}, más del valor guía")
    if vacia: al.append(f"el {corta(ms[-1][0])} no se pudo tomar la muestra")
    if algas and algas[-1] == 1: al.append("hay cianobacterias en alerta 1: enjuagate con agua limpia al salir")
    return 1, "", al


def texto_pdf(b):
    import pdfplumber
    if b[:4] != b"%PDF": raise ValueError("Drive no devolvió un PDF")
    with pdfplumber.open(io.BytesIO(b)) as d: return "\n".join(p.extract_text(x_tolerance=1.5) or "" for p in d.pages)


# ---------- mapas de Google ----------
def leer_kml(t):
    """[(nombre, {campo: valor}, lat, lon)] de un mapa de Google My Maps."""
    t = re.sub(rb'\sxmlns="[^"]+"', b"", t if isinstance(t, bytes) else t.encode(), count=1); out = []
    for p in ET.fromstring(t).iter("Placemark"):
        c = p.findtext(".//Point/coordinates")
        if not c: continue
        lo, la = map(float, c.strip().split(",")[:2]); d = {norm(x.get("name")): (x.findtext("value") or "").strip() for x in p.iter("Data")}
        for k, v in re.findall(r"([^:<>\n]+):\s*([^<\n]*)", html.unescape(p.findtext("description") or "")): d.setdefault(norm(k), v.strip())
        out.append((" ".join((p.findtext("name") or "").split()), d, la, lo))
    return out


def mapas(pagina): return list(dict.fromkeys(re.findall(r"google\.com/maps/d/(?:u/\d+/)?(?:embed|viewer|edit)\?(?:[^\"'\s]*?&(?:amp;)?)?mid=([\w-]+)", html.unescape(pagina))))


def simple(s): return re.sub(r"^(playa|balneario|camping|municipal|embalse|parque)\b ?|\b(playa|balneario|municipal)\b ?", "", norm(s)).strip() or norm(s)


def cruzar(nombre, municipio, marcas):
    """La marca del mapa de CARU que corresponde a una playa: por nombre, y si no por ciudad cuando hay una sola."""
    def p(x):
        if norm(x[0]) == norm(nombre): return 1.2
        if " " in norm(nombre) and norm(x[0]).startswith(norm(nombre) + " "): return 1.1
        a, b = simple(nombre), simple(x[0]); r = SequenceMatcher(None, a, b).ratio()
        return max(r, .92 if len(a) > 4 and (f" {a} " in f" {norm(x[0])} " or f" {b} " in f" {norm(nombre)} " and len(b) > 4) else 0)
    c = sorted(((p(x), i) for i, x in enumerate(marcas)), reverse=True)
    if c and c[0][0] >= .8 and (len(c) < 2 or c[0][0] - c[1][0] > .03 or abs(marcas[c[0][1]][2] - marcas[c[1][1]][2]) < .01): return marcas[c[0][1]]
    m = [x for x in marcas if f" {norm(municipio)} " in f" {norm(x[0])} {norm(' '.join(x[1].values()))} "]
    return m[0] if len(m) == 1 else None


# ---------- Mar del Plata ----------
CALIDAD = {"excelente": 1, "muy buena": 1, "buena": 1, "apta": 1, "suficiente": 1, "mala": 0, "insuficiente": 0, "no apta": 0}
def leer_osse(pagina, kmls, hoy):
    t = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", pagina)).split())
    m = re.search(r"[ÚU]ltima actualizaci[oó]n:?\s*([a-zA-Z]+)(?:\s+de)?\s+(20\d\d)", t)
    if not m or norm(m[1]) not in MESES: raise ValueError("OSSE: no aparece el mes de actualización")
    mes, anio = MESES.index(norm(m[1])) + 1, int(m[2]); fin = f"{anio}-{mes:02}-{monthrange(anio, mes)[1]}"; out = {}
    for k in kmls:
        for n, d, la, lo in leer_kml(k):
            if "calidad" in d and n: out.setdefault(norm(n), (n, d["calidad"], la, lo))
        if len(out) >= 10: break
    if len(out) < 10: raise ValueError(f"OSSE: el mapa trae {len(out)} playas con calidad")
    raras = sorted({c for _, c, _, _ in out.values() if norm(c) not in CALIDAD})
    return min(fin, hoy), f"{MESES[mes - 1]} de {anio}", list(out.values()), raras


# ---------- costa bonaerense ----------
def leer_ciano(t, minimo=40):
    """{(municipio, punto): (color, fecha, lat, lon)} del CSV del Cianosemáforo."""
    out = {}
    for f in csv.DictReader(io.StringIO(t.lstrip("\ufeff"))):
        c = re.match(r"\s*(\d+)\D+(\d+)\D+([\d.]+)\D*?S\s+(\d+)\D+(\d+)\D+([\d.]+)", f.get("COORDENADAS DEL LUGAR") or ""); d = re.search(r"(\d\d)/(\d\d)/(?:20)?(\d\d)\b", f.get("SITUACIÓN") or "")
        if not c: continue
        g = [float(x) for x in c.groups()]; color = norm(f.get("COLOR CIANO FINAL")).split(" ")[0]
        out[norm(f["MUNICIPIO"]), norm(f["PUNTO"])] = (color if color in CIANOS else None, f"20{d[3]}-{d[2]}-{d[1]}" if d else None, round(-(g[0] + g[1] / 60 + g[2] / 3600), 5), round(-(g[3] + g[4] / 60 + g[5] / 3600), 5))
    if len(out) < minimo: raise ValueError(f"trae {len(out)} puntos")
    return out


CIANOS = {"verde": "sin riesgo", "amarillo": "riesgo bajo", "naranja": "riesgo medio", "rojo": "riesgo alto"}
def km(a, b): return math.hypot(a[0] - b[0], (a[1] - b[1]) * math.cos(math.radians(a[0]))) * 111.2


def a_la_costa(p, lineas):
    """El punto de la línea de costa más cercano a p: ([lat, lon], km)."""
    mejor = (None, 1e9); k = math.cos(math.radians(p[0]))
    for l in lineas:
        for (a, b), (c, d) in zip(l, l[1:]):
            x, y, u, v = (d - b) * k, c - a, (p[1] - b) * k, p[0] - a; t = max(0, min(1, (u * x + v * y) / (x * x + y * y or 1))); q = [a + t * (c - a), b + t * (d - b)]; z = km(p, q)
            if z < mejor[1]: mejor = (q, z)
    return mejor


def ubicar_costa(xs, marcas, bajar):
    """Busca cada localidad en OpenStreetMap y la lleva a la costa. Se hace una sola vez por playa. xs: [(id, playa)]"""
    falta, avisos, anclas = [(i, x) for i, x in xs if i not in marcas], [], {}
    for i, x in falta:
        anclas[i] = x["ll"]
        try:
            q = json.loads(bajar(NOMINATIM + urllib.parse.urlencode(dict(q=f"{x['nombre']}, Buenos Aires, Argentina", format="jsonv2", limit=8, countrycodes="ar")), 40)); time.sleep(1.5)
            c = sorted((km(x["ll"], ll), ll) for r in q if (ll := [float(r["lat"]), float(r["lon"])]))
            if c and c[0][0] < 12: anclas[i] = c[0][1]
            else: avisos.append(f"OpenStreetMap no encuentra {x['nombre']} cerca de lo esperado")
        except Exception as e: avisos.append(f"ubicar {x['nombre']}: {type(e).__name__}: {e}"[:140])
    if not falta: return avisos
    try:
        q = "[out:json][timeout:120];(" + "".join(f'way(around:5000,{a[0]:.5f},{a[1]:.5f})["natural"="coastline"];' for a in anclas.values()) + ");out geom;"
        lineas = [[(g["lat"], g["lon"]) for g in w["geometry"]] for w in json.loads(bajar(OVERPASS, 180, urllib.parse.urlencode({"data": q}).encode()))["elements"]]
        for i, x in falta:
            ll, d = a_la_costa(anclas[i], lineas)
            if ll and d < 5: marcas[i] = [round(ll[0], 5), round(ll[1], 5), "costa de OpenStreetMap"]
            else: avisos.append(f"sin costa cerca: {x['nombre']}")
    except Exception as e: avisos.append(f"línea de costa: {type(e).__name__}: {e}"[:160])
    return avisos


# ---------- armado ----------
def correr(bajar, dir_, previo, estado, hoy, hist, playa_id):
    """Devuelve (datos por provincia, avisos). Cada fuente es independiente: si una falla, quedan sus playas de antes."""
    avisos, nuevas = [], {}; estado["leidas"] = []
    viejas = {o: [(k, b) for k, e in previo.items() for b in e["playas"] if b["origen"] == o] for o in ("caru", "mdp", "pub")}
    base = lambda uf, n, m, **k: dict(id=playa_id(uf, m, n), nombre=n, municipio=m, **k)

    try:
        pag = bajar(CARU).decode("utf-8", "replace"); todos = []
        for c in dict.fromkeys(re.findall(r"drive\.google\.com/drive/(?:u/\d+/)?folders/([\w-]+)", pag)):
            try: todos += leer_carpeta(bajar(CARPETA.format(c).split("#")[0]).decode("utf-8", "replace"))
            except Exception as e: avisos.append(f"carpeta de CARU: {type(e).__name__}: {e}"[:160])
        todos.sort(key=lambda x: x[2])
        if not todos: raise ValueError("no encontré los informes en Drive")
        ya = set(estado.get("leidos", [])); faltan = [x for x in todos if x[0] not in ya or x in todos[-2:]][::-1][:45]; series, leidos = {}, 0
        for i, t, f in faltan:
            try: filas = leer_informe(texto_pdf(bajar(PDF.format(i))))
            except Exception as e:
                avisos.append(f"informe {t}: {type(e).__name__}: {e}"[:160]); continue
            for n, mun, uf, ms in filas: series.setdefault((uf, mun, n), []).append(ms)
            if (i, t, f) not in todos[-2:]: ya.add(i)
            leidos += 1; time.sleep(.5)
        if not leidos: raise ValueError("no pude leer ningún informe")
        estado["leidos"], estado["ultimo"] = sorted(ya), todos[-1][2]
        for (uf, mun, n), tandas in series.items():  # del más viejo al más nuevo, para que gane la última corrección
            k = hist.lugar(uf, mun); d = hist.abrir(dir_, k, uf)
            for ms in tandas[::-1]: hist.agregar(d, playa_id(uf, mun, n), "caru", n, ms, 2)  # a veces CARU corrige la fecha uno o dos días
            hist.guardar(dir_, k, d)
        marcas = FIJAS | estado.get("marcas", {})
        faltan_ll = [x for x in series if playa_id(*[x[0], x[1], x[2]]) not in marcas]
        if faltan_ll:
            m = []
            for mid in mapas(pag):
                try: m += [x for x in leer_kml(bajar(KML.format(mid))) if CAJA[0] < x[2] < CAJA[1] and CAJA[2] < x[3] < CAJA[3]]
                except Exception as e: avisos.append(f"mapa de CARU: {type(e).__name__}: {e}"[:160])
            for uf, mun, n in faltan_ll:
                if x := cruzar(n, mun, m): marcas[playa_id(uf, mun, n)] = [round(x[2], 5), round(x[3], 5), x[0]]
                else: avisos.append(f"sin ubicar: {n}, {mun}")
            if m and any("sin ubicar" in a for a in avisos): avisos.append("marcas del mapa de CARU: " + "; ".join(x[0] for x in m)[:700])
        estado["marcas"] = dict(sorted(marcas.items()))
        nuevas["caru"] = [(uf, base(uf, n, mun, origen="caru", agua="río" if "embalse" not in norm(n) else "lago", fuente="CARU", url=CARU, ll=marcas[pid][:2])) for uf, mun, n in series if (pid := playa_id(uf, mun, n)) in marcas]
        # Una playa que salió de los últimos informes sigue con lo que tenía
        nuevas["caru"] += [(k, b | {"ll": b["puntos"][0]["ll"]}) for k, b in viejas["caru"] if b["id"] not in {x["id"] for _, x in nuevas["caru"]}]
        for uf, b in nuevas["caru"]:
            ms = hist.abrir(dir_, hist.lugar(uf, b["municipio"]), uf)["playas"].get(b["id"], {}).get("caru", {"m": []})["m"]
            ok, porque, al = decidir(ms, hoy); con = [m for m in ms if len(m) > 2 and m[1] is not None]
            f = con[-1][0] if ok is not None else ms[-1][0] if ms else hoy
            b.update(puntos=[dict(id="caru", nombre=b["nombre"], ll=b.pop("ll"), ok=ok, fecha=f)], porque=porque, alertas=al, historial=[[m[0], m[1]] for m in con][-12:])
        estado["leidas"].append("caru")
    except Exception as e: avisos.append(f"CARU: {type(e).__name__}: {e}"[:220]); nuevas["caru"] = viejas["caru"]

    try:
        pag = bajar(OSSE).decode("utf-8", "replace"); km = []
        for mid in mapas(pag):
            try: km.append(bajar(KML.format(mid)))
            except Exception as e: avisos.append(f"mapa de OSSE: {type(e).__name__}: {e}"[:160])
        f, mes, xs, raras = leer_osse(pag, km, hoy)
        if raras: avisos.append(f"OSSE: calidad desconocida {raras}")
        nuevas["mdp"] = []
        for n, c, la, lo in xs:
            ok = CALIDAD.get(norm(c)); b = base("BUE", n, "Mar del Plata", origen="mdp", agua="mar", fuente="Obras Sanitarias de Mar del Plata", url=OSSE, mes=mes, alertas=[])
            b.update(puntos=[dict(id="osse", nombre=n, ll=[round(la, 5), round(lo, 5)], ok=ok, fecha=f)], historial=[[f, ok]] if ok is not None else [],
                     porque=f"calidad «{c.lower()}» según el municipio ({mes})" if ok == 0 else "", bien=f"calidad «{c.lower()}» según el municipio, {mes}")
            nuevas["mdp"].append(("BUE", b))
        estado["leidas"].append("mdp")
    except Exception as e: avisos.append(f"Mar del Plata: {type(e).__name__}: {e}"[:220]); nuevas["mdp"] = viejas["mdp"]

    P = json.loads(PUBLICADOS.read_text("utf-8")); nuevas["pub"] = []
    for x in P["playas"]:
        if x.get("hasta") and x["hasta"] < hoy: continue
        vence = not x.get("hasta") and (date.fromisoformat(hoy) - date.fromisoformat(x["fecha"])).days > VENCE
        b = base(x["prov"], x["nombre"], x["municipio"], origen="pub", agua=x["agua"], fuente=x["fuente"], url=x["url"], alertas=x.get("alertas", []), porque="" if vence else x.get("porque", ""))
        if x.get("prohibido"): b["prohibido"] = 1
        if x.get("bien"): b["bien"] = x["bien"]
        b.update(puntos=[dict(id="pub", nombre=x.get("punto", x["nombre"]), ll=x["ll"], ok=None if vence else x["ok"], fecha=hoy if x.get("prohibido") else x["fecha"])], historial=[] if x.get("prohibido") or x["ok"] is None else [[x["fecha"], x["ok"]]])
        nuevas["pub"].append((x["prov"], b))

    C = json.loads(COSTA.read_text("utf-8"))["playas"]; ids = [(playa_id("BUE", x["municipio"], x["nombre"]), x) for x in C]; marcas = estado.setdefault("marcas", {}); nuevas["costa"] = []
    try: estado["ciano"] = {"|".join(k): list(v) for k, v in leer_ciano(bajar(CIANO).decode("utf-8", "replace")).items()}; estado["leidas"].append("ciano")
    except Exception as e: avisos.append(f"Cianosemáforo: {type(e).__name__}: {e}"[:160])
    ciano = {tuple(k.split("|")): v for k, v in estado.get("ciano", {}).items()}
    avisos += ubicar_costa([(i, x) for i, x in ids if "ciano" not in x], marcas, bajar)
    for i, x in ids:
        c = ciano.get(tuple(map(norm, x["ciano"]))) if "ciano" in x else None; ll = [c[2], c[3]] if c else marcas.get(i, x["ll"])[:2]; ok, porque = (0, "está prohibido bañarse por la contaminación del Río de la Plata") if x.get("prohibido") else (None, x.get("porque", "no encontramos un análisis de agua publicado")); al = []
        if c and c[0] and c[1] and (date.fromisoformat(hoy) - date.fromisoformat(c[1])).days <= 21:
            if c[0] in ("naranja", "rojo"): ok, porque = 0, (porque + "; además, " if ok == 0 else "") + f"hay {CIANOS[c[0]]} por cianobacterias, según el Cianosemáforo del {corta(c[1])}"
            else: porque += f"; por cianobacterias, {CIANOS[c[0]]} al {corta(c[1])}"
        b = base("BUE", x["nombre"], x["municipio"], origen="costa", agua=x["agua"], fuente=x.get("fuente", ""), url=x.get("url", ""), alertas=al, porque=porque, historial=[])
        if x.get("texto"): b["texto"] = x["texto"]
        if x.get("prohibido"): b["prohibido"] = 1
        if x["agua"] == "río" and not b["url"]: b["fuente"], b["url"] = "Cianosemáforo de la Provincia de Buenos Aires", "https://www.gba.gob.ar/cianobacterias"
        b["puntos"] = [dict(id="costa", nombre=x["nombre"], ll=ll, ok=ok, fecha=hoy)]; nuevas["costa"].append(("BUE", b))

    out = {}
    for o in ("caru", "mdp", "pub", "costa"):
        for uf, b in nuevas[o]:
            b["alertas"] = [a for a in b["alertas"] if a not in [x["texto"] for x in P["avisos"]]]
            if b["puntos"][0]["ok"] == 1 and b["agua"] == "río": b["alertas"] = [x["texto"] for x in P["avisos"] if uf in x["prov"] and b["municipio"] in x.get("ciudades", [b["municipio"]]) and x["hasta"] >= hoy] + b["alertas"]
            la, lo = b["puntos"][0]["ll"]
            if not (CAJA[0] < la < CAJA[1] and CAJA[2] < lo < CAJA[3]): avisos.append(f"fuera de Argentina: {b['id']}"); continue
            out.setdefault(uf, []).append(b)
    if o := next((uf for uf, v in out.items() if len({b["id"] for b in v}) < len(v)), None): raise ValueError(f"Argentina: hay playas repetidas en {o}")
    for uf, v in out.items():  # el historial de lo que no es CARU también se guarda
        for b in v:
            if b["origen"] == "caru" or b.get("prohibido") or not b["historial"]: continue
            k = hist.lugar(uf, b["municipio"]); d = hist.abrir(dir_, k, uf); p, nuevo = b["puntos"][0], b["historial"][-1:]; ya = d["playas"].get(b["id"], {}).get(p["id"], {"m": []})["m"]
            # Mar del Plata informa solo el mes: una anotación por mes, salvo que cambie la categoría
            if b["origen"] == "mdp" and ya and ya[-1][0][:7] == nuevo[0][0][:7] and ya[-1][1] == nuevo[0][1]: nuevo = []
            hist.agregar(d, b["id"], p["id"], p["nombre"], nuevo); hist.guardar(dir_, k, d)
            b["historial"] = hist.por_playa(d["playas"][b["id"]], 12)
    return {uf: dict(fecha=max(b["puntos"][0]["fecha"] for b in v), playas=sorted(v, key=lambda b: (norm(b["municipio"]), b["id"]))) for uf, v in sorted(out.items())}, avisos
