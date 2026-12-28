"""Estados sin fuente propia: la calificación sale de PraiaLimpa, que republica los boletines de cada organismo.

La página de un estado trae ciudad, playa, punto, calificación y fecha, pero no coordenadas. Se buscan una sola vez:
primero en el archivo abierto del Ministerio de Ambiente (CC BY) y después por nombre en OpenStreetMap. Lo que no se
puede ubicar con seguridad queda afuera del mapa y se avisa.
"""
import csv, hashlib, html, io, json, re, time, urllib.parse
from difflib import SequenceMatcher

# clave: (dirección en PraiaLimpa, nombre, caja [lat mín, lat máx, lon mín, lon máx]). RI: estado de Río sin la capital ni Búzios.
ESTADOS = {
    "MA": ("maranhao", "Maranhão", (-4.5, -1.0, -47.5, -41.7)), "CE": ("ceara", "Ceará", (-5.0, -2.7, -41.5, -37.2)),
    "PB": ("paraiba", "Paraíba", (-7.6, -6.4, -35.3, -34.7)), "PE": ("pernambuco", "Pernambuco", (-9.0, -7.4, -35.4, -34.7)),
    "AL": ("alagoas", "Alagoas", (-10.6, -8.8, -36.6, -35.1)), "SE": ("sergipe", "Sergipe", (-11.6, -10.4, -37.6, -36.3)),
    "BA": ("bahia", "Bahia", (-18.4, -11.4, -39.9, -37.3)), "ES": ("espirito-santo", "Espírito Santo", (-21.4, -18.3, -41.1, -39.6)),
    "RI": ("rio-de-janeiro", "Rio de Janeiro", (-23.4, -21.2, -44.9, -40.9)), "PR": ("parana", "Paraná", (-26.0, -25.1, -48.8, -48.0)),
    "RS": ("rio-grande-do-sul", "Rio Grande do Sul", (-33.8, -29.3, -53.4, -49.6))}
UF = lambda k: "RJ" if k == "RI" else k
SOLO = {"RS": {"torres", "arroio do sal", "terra de areia", "capao da canoa", "xangri la", "osorio", "imbe", "tramandai", "cidreira", "balneario pinhal", "palmares do sul", "mostardas", "tavares", "sao jose do norte", "rio grande", "santa vitoria do palmar", "chui"},
        "PR": {"guaratuba", "matinhos", "pontal do parana", "paranagua", "guaraquecaba"}}
FUERA = {"RI": {"rio de janeiro", "buzios", "armacao dos buzios"}}
# En el estado de Río algunos títulos son zonas y no ciudades. La Ilha do Governador y Paquetá son de la capital.
def zona(clave, c, playa):
    n = norm(c)
    if clave == "RI":
        if "governador" in n or "paqueta" in n or "sepetiba" in n or "guaratiba" in n and "mangaratiba" not in n: return None
        if "itaguai" in n: return "Itaguaí" if norm(playa) == "coroa grande" else "Mangaratiba"
        if n == "conceicao de jacarei": return "Mangaratiba"
        if n == "ilha grande" or "angra" in n: return "Angra dos Reis"
    return "Cabo de Santo Agostinho" if n == "cabo de sto agostinho" else c
DULCE = re.compile(r"^(rio|ribeirao|riacho|lagoa|lagoas|lagoinha do|lagamar|laguna|lago|cachoeira|fonte|represa|barragem|arroio|canal|corrego|acude|bica|foz do rio|balneario municipal)\b")
LAGUNA = {"praia da capilha"}  # sobre la Lagoa Mirim, en Rio Grande
MAR = {"rio vermelho", "rio das ostras", "rio doce", "lagoinha", "lagoa do pau"}  # empiezan como agua dulce y son playas de mar
ALIAS = {"cabo de sto agostinho": "cabo de santo agostinho", "itamaraca": "ilha de itamaraca", "xangri la": "xangri la"}


def norm(s):
    import unicodedata
    s = unicodedata.normalize("NFKD", str(s or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def corto(s):
    """El nombre sin «Praia de» y sin lo que va entre paréntesis, que suele ser el barrio."""
    n = norm(re.sub(r"\([^)]*\)", " ", str(s or ""))) or norm(s)
    return re.sub(r"^(praia|praias|prainha|balneario|baln) (d[aeo]s? )?(?=\w)", "", n) or n
parecido = lambda a, b: SequenceMatcher(None, a, b).ratio()
ciudad = lambda s: ALIAS.get(norm(s), norm(s))
def misma(clave, titulo, c):
    """En el estado de Río un título puede juntar dos ciudades: «Iguaba Grande e São Pedro d'Aldeia»."""
    return c == ciudad(titulo) or (clave == "RI" and len(c) > 4 and f" {c} " in f" {norm(titulo)} ")


def calificacion(t):
    t = norm(t)
    if re.match(r"(impropri|interditad|desaconselh|nao recomend)", t): return 0
    if re.match(r"(propri|aconselh|excelente|muito boa|satisfatori|boa\b)", t): return 1
    return None


def leer_pagina(pagina, clave):
    """[(ciudad, playa, punto, calificación, fecha)] de la página de un estado."""
    limpio = lambda t: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", t))).strip()
    pieza = re.compile(r"<h2[^>]*>(?P<h>.*?)</h2>|<div class=\"beach\">\s*<div class=\"status[^\"]*\">(?P<s>.*?)</div>\s*<div class=\"name\">(?P<n>.*?)</div>\s*(?:<div class=\"location\">(?P<l>.*?)</div>)?|Atualizado em (?P<f>\d{2}/\d{2}/\d{4})", re.S)
    mun, espera, out = None, [], []
    for m in pieza.finditer(pagina):
        if m["h"] is not None: mun, espera = limpio(m["h"]), []
        elif m["f"]:
            d, me, a = m["f"].split("/"); out += [(*x, f"{a}-{me}-{d}") for x in espera]; espera = []
        elif mun and (c := zona(clave, mun, limpio(m["n"]))): espera.append((c, re.sub(r" BTS$", "", limpio(m["n"])), limpio(m["l"] or ""), calificacion(limpio(m["s"]))))
    def sirve(x):
        c, n = norm(x[0]), norm(x[1])
        if c in FUERA.get(clave, ()) or (clave in SOLO and c not in SOLO[clave]): return False
        return n in MAR or not (DULCE.match(n) or n in LAGUNA)
    if not out: raise ValueError(f"{clave}: PraiaLimpa no trae ninguna playa (¿cambió la página?)")
    return [x for x in out if sirve(x)]


def leer_mma(crudo):
    """Puntos del archivo del Ministerio, sin repetir: {uf: [(ciudad, nombres, referencia, lat, lon)]}."""
    try: t = crudo.decode("utf-8-sig")
    except UnicodeDecodeError: t = crudo.decode("latin-1")
    # Por posición, como en el diccionario de datos: los títulos del archivo no coinciden con los documentados
    U, M, P, B, R, LA, LO = 1, 3, 4, 5, 6, 8, 9
    filas = csv.reader(io.StringIO(t), delimiter=";"); cab = next(filas)
    if len(cab) < 10: raise ValueError(f"MMA: {len(cab)} columnas en vez de 10")
    visto, out = set(), {}
    for f in filas:
        if len(f) <= max(LA, LO): continue
        k = (f[U].strip(), ciudad(f[M]), corto(f[P]), corto(f[B]), norm(f[R]))
        if k in visto: continue
        visto.add(k)
        try: la, lo = float(f[LA].replace(",", ".")), float(f[LO].replace(",", "."))
        except ValueError: continue
        out.setdefault(k[0], []).append((k[1], {k[2], k[3]} - {""}, k[4], la, lo))
    if len(out) < 2: raise ValueError(f"MMA: solo hay puntos de {list(out)}")
    return out


dentro = lambda ll, c: c[0] <= ll[0] <= c[1] and c[2] <= ll[1] <= c[3]


def en_mma(mma, clave, x):
    """La mejor coincidencia de un punto: misma ciudad y, además, la misma referencia o el mismo nombre de playa."""
    mejor = (0, None)
    for c, nombres, ref, la, lo in mma.get(UF(clave), []):
        if not misma(clave, x[0], c) or not dentro((la, lo), ESTADOS[clave][2]): continue
        n = max((.9 if q.startswith(corto(x[1]) + " ") else parecido(corto(x[1]), q) for q in nombres), default=0); r = parecido(norm(x[2]), ref) if x[2] and ref else 0
        p = n + r if n >= .85 else (1 + r if r >= .92 else 0)
        if p > mejor[0]: mejor = (p, [round(la, 5), round(lo, 5)])
    return mejor[1]


def en_osm(res, clave, x):
    """La playa x en OpenStreetMap: en esa ciudad y con ese nombre. Nunca una calle ni el centro de la ciudad."""
    mejor = (0, None)
    for r in res:
        a = r.get("address") or {}; lugares = {ciudad(a[k]) for k in ("city", "town", "municipality", "village", "county", "city_district") if a.get(k)}
        ll = [round(float(r["lat"]), 5), round(float(r["lon"]), 5)]; playa = r.get("type") == "beach"
        if not any(misma(clave, x[0], l) for l in lugares) or not dentro(ll, ESTADOS[clave][2]): continue
        if not playa and (r.get("category") not in ("natural", "place", "leisure", "tourism", "boundary") or ciudad(r.get("name")) == ciudad(x[0])): continue
        n = parecido(corto(x[1]), corto(r.get("name")))
        p = n + (1 if playa else 0)
        if n >= (.6 if playa else .8) and p > mejor[0]: mejor = (p, ll)
    return mejor[1]


def llave(clave, x, punto=True): return "|".join([clave, norm(x[0]), norm(x[1])] + ([norm(x[2])] if punto else []))


def ubicar(puntos, coord, bajar, hoy, tope=260, pausa=1.5, dormir=time.sleep):
    """Completa coord para los puntos nuevos. coord: {llave: [lat, lon, "mma" u "osm"] o [null, null, fecha del intento]}.

    Hasta tope consultas por corrida a OpenStreetMap, de a una y con pausa; lo ya buscado no se vuelve a pedir.
    """
    falta = lambda: [(c, x) for c, x in puntos if llave(c, x) not in coord and llave(c, x, False) not in coord]
    avisos, usadas, errores = [], 0, 0
    if falta():
        try:
            mma = leer_mma(bajar(MMA, 180))
            for c, x in falta():
                ll = en_mma(mma, c, x)
                if ll: coord[llave(c, x)] = [*ll, "mma"]
        except Exception as e: avisos.append(f"Coordenadas del Ministerio: {type(e).__name__}: {e}"[:200])
    # Un punto sin ubicar en una playa que ya tiene otro ubicado usa ese
    de_playa = {llave(c, x, False): coord[llave(c, x)] for c, x in puntos if coord.get(llave(c, x), [None])[0] is not None}
    for c, x in falta():
        if llave(c, x, False) in de_playa: coord[llave(c, x, False)] = de_playa[llave(c, x, False)]
    for c, x in falta():
        k = llave(c, x, False)
        if k in coord: continue
        n, ll, fallo = x[1], None, False
        for q in [n] if norm(n).startswith("prai") else [f"Praia de {n}", f"Praia do {n}", n]:
            if usadas >= tope: return avisos + ["Quedan playas sin ubicar para la próxima corrida"]
            usadas += 1
            u = NOMINATIM + urllib.parse.urlencode(dict(q=f"{re.sub(r'[ ]*[(].*', '', q)}, {x[0]}, {ESTADOS[c][1]}", format="jsonv2", addressdetails=1, limit=8, countrycodes="br"))
            try: ll = en_osm(json.loads(bajar(u, 40)), c, x)
            except Exception as e:
                errores, fallo = errores + 1, True
                if errores > 4: return avisos + [f"OpenStreetMap: {type(e).__name__}: {e}"[:200]]
            dormir(pausa + 10 * fallo)
            if ll or fallo: break
        if ll or not fallo: coord[k] = [*ll, "osm"] if ll else [None, None, hoy]
    return avisos


MMA = "https://dados.mma.gov.br/dataset/77beb804-190c-4d48-9410-bdf529d454bb/resource/b758b3a4-a8d9-457c-8e73-b10b6c8b0abc/download/app_praia_limpa_dgat_sqa.csv"
NOMINATIM = "https://nominatim.openstreetmap.org/search?"
PRAIALIMPA = "https://praialimpa.net/"


def punto_id(ref): return hashlib.sha1(norm(ref).encode()).hexdigest()[:8]


def con_coordenadas(clave, xs, coord):
    """Pasa a la forma que agrupa actualizar.py: (ciudad, playa, punto, lat, lon, calificación, fecha, id). Devuelve también lo que quedó sin ubicar."""
    out, sin, ids = [], set(), {}
    for x in xs:
        ll = coord.get(llave(clave, x)) or coord.get(llave(clave, x, False))
        if not ll or ll[0] is None: sin.add(f"{x[1]} ({x[0]})"); continue
        i = punto_id(x[2]); n = ids[(x[0], x[1], i)] = ids.get((x[0], x[1], i), 0) + 1
        out.append((x[0], x[1], x[2], ll[0], ll[1], x[3], x[4], i if n == 1 else f"{i}-{n}"))
    return out, sorted(sin)
