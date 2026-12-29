import json, sys, tempfile, unittest
from pathlib import Path
from unittest import mock
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import argentina as A, historial
from actualizar import playa_id

TXT = (Path(__file__).parent / "caru.txt").read_text("utf-8"); HOY = "2026-12-28"
marca = lambda n, la, lo, extra="": f"<Placemark><name>{n}</name>{extra}<Point><coordinates>{lo},{la},0</coordinates></Point></Placemark>"
kml = lambda *m: ('<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>' + "".join(m) + "</Document></kml>").encode()
CARU_KML = kml(marca("Monte Caseros", -30.25, -57.63), marca("Las Palmeras", -31.2, -57.95), marca("Los Sauces", -31.37, -58.0), marca("Banco Pelay", -32.45, -58.2), marca("Playa Ñandubaysal", -33.08, -58.37), marca("Los Pinos", -30.26, -57.6))
cal = lambda c: f'<ExtendedData><Data name="Nombre"><value>x</value></Data><Data name="Calidad"><value>{c}</value></Data></ExtendedData>'
OSSE_KML = kml(*[marca(f"Playa {i}", -38 - i / 100, -57.5, cal("Mala" if i == 3 else "Excelente")) for i in range(12)])
CARPETA = "".join(f'<a href="https://drive.google.com/file/d/{i}/view?usp=drive_web" target="_blank"><div class="flip-entry-title">{t}</div></a>' for i, t in [("bb", "2026 12 21 - Inf VP_261224_151041.pdf"), ("aa", "2026 12 14 - Inf VP.pdf"), ("cc", "Nota.pdf")])


CIANO = (Path(__file__).parent / "ciano.csv").read_text("utf-8")
LUGARES = json.loads(A.COSTA.read_text("utf-8"))["playas"]


def bajar(u, *_):
    if u == A.CIANO: return (CIANO + "\n".join(f"Relleno,Laguna {i},35°00'00.0S 60°00'00.0W,VERDE,22/12/2026" for i in range(40))).encode()
    if u.startswith(A.NOMINATIM): return json.dumps([{"lat": str(x["ll"][0]), "lon": str(x["ll"][1] - .01)} for x in LUGARES if A.urllib.parse.quote_plus(x["nombre"] + ", Buenos") in u]).encode()
    if u == A.OVERPASS: return json.dumps({"elements": [{"geometry": [{"lat": x["ll"][0] + d, "lon": x["ll"][1] + .01} for d in (-.05, .05)]} for x in LUGARES]}).encode()
    if u == A.CARU: return b'<a href="https://drive.google.com/drive/folders/1xmB?usp=sharing">x</a><iframe src="https://www.google.com/maps/d/embed?mid=CARU1&amp;ll=1"></iframe>'
    if u == A.OSSE: return '<p>Última actualización Diciembre 2026</p><iframe src="https://www.google.com/maps/d/u/0/embed?hl=es&mid=MDP1"></iframe>'.encode()
    if "embeddedfolderview" in u: return CARPETA.encode()
    if "mid=CARU1" in u: return CARU_KML
    if "mid=MDP1" in u: return OSSE_KML
    return b"%PDF" + u[-2:].encode()


class Caru(unittest.TestCase):
    def setUp(self): self.d = {n: (m, uf, ms) for n, m, uf, ms in A.leer_informe(TXT)}

    def test_solo_argentinas_y_municipio(self):
        self.assertEqual(list(self.d), ["Monte Caseros", "Playa Las Palmeras", "Playa Los Sauces", "Banco Pelay", "Ñandubaysal"])
        self.assertEqual(self.d["Playa Las Palmeras"][:2], ("Concordia", "ER"))
        self.assertEqual(self.d["Monte Caseros"][2][-1], ["2026-12-15", 0, 1580, None, 505, 0])
        self.assertEqual(self.d["Playa Los Sauces"][2][-1], ["2026-12-21", None, None, None, None, None])
        self.assertEqual(self.d["Ñandubaysal"][2], [["2026-12-14", 1, "<10", None, "<10", 0]])

    def test_decidir(self):
        f = lambda n: A.decidir(self.d[n][2], HOY)
        ok, porque, _ = f("Monte Caseros"); self.assertEqual(ok, 0); self.assertIn("188 enterococos", porque)  # (100·20·64·1170·1580)^(1/5)
        ok, _, al = f("Playa Las Palmeras"); self.assertEqual(ok, 1); self.assertTrue(any("alerta 1" in a for a in al))
        ok, porque, _ = f("Playa Los Sauces"); self.assertEqual(ok, 0); self.assertIn("única muestra", porque)
        ok, porque, _ = f("Banco Pelay"); self.assertIsNone(ok); self.assertIn("8/12", porque)
        ok, _, al = f("Ñandubaysal"); self.assertEqual(ok, 1); self.assertIn("solo 1 muestra", al[0])
        vieja = [[f"2026-03-{d}", 0, 900, None, 900, 0] for d in (10, 16, 25)]; self.assertEqual(A.decidir(vieja + self.d["Ñandubaysal"][2], HOY)[0], 1)  # la temporada pasada no entra
        self.assertIn("25/3/2026", A.decidir(vieja, HOY)[1])

    def test_alerta_2_y_vencida(self):
        ms = [["2026-12-20", 0, 3, None, 5, 2]]; self.assertEqual(A.decidir(ms, HOY)[0], 0); self.assertIn("cianobacterias", A.decidir(ms, HOY)[1])
        self.assertIsNone(A.decidir([["2026-09-01", 1, 3, None, 5, 0]], HOY)[0])
        self.assertIsNone(A.decidir([], HOY)[0])

    def test_cruzar(self):
        m = [(n, {}, -31 - i / 10, -58) for i, n in enumerate(["Las Palmeras", "Playa Las Perdices", "Playa Las Palmeras", "Playa Sol Salto Grande", "Playa Salto Chico", "Playa Nébel"])]
        self.assertEqual([A.cruzar(n, "Concordia", m)[0] for n in ("Playa Las Palmeras", "Playa Sol", "Playa Nebel")], ["Playa Las Palmeras", "Playa Sol Salto Grande", "Playa Nébel"])
        self.assertIsNone(A.cruzar("Isla del Puerto", "Concepción del Uruguay", m))

    def test_informe_ilegible(self):
        with self.assertRaises(ValueError): A.leer_informe("otra cosa")


class Costa(unittest.TestCase):
    def test_ciano(self):
        c = A.leer_ciano(CIANO, 5); self.assertEqual(c["berisso", "palo blanco"], ("verde", "2026-12-22", -34.85542, -57.83764)); self.assertEqual(c["magdalena", "balneario atalaya"][1], "2026-12-22")
        self.assertIsNone(c["la plata", "lago del bosque"][0]); self.assertEqual(c["general pueyrredon", "laguna de los padres punto compuerta arroyo latapera"][0], "naranja")
        for x in LUGARES:
            if "ciano" in x: self.assertLess(A.km(x["ll"], c[tuple(map(A.norm, x["ciano"]))][2:]), 1.5, x["nombre"])
        with self.assertRaises(ValueError): A.leer_ciano("MUNICIPIO,PUNTO\n")

    def test_a_la_costa(self):
        ll, d = A.a_la_costa([-37, -57], [[(-36, -56.9), (-38, -56.9)]]); self.assertAlmostEqual(ll[1], -56.9); self.assertAlmostEqual(d, 8.9, 1)

    def test_lista(self):
        self.assertEqual(len({(x["municipio"], x["nombre"]) for x in LUGARES}), len(LUGARES))
        for x in LUGARES: self.assertTrue(A.CAJA[0] < x["ll"][0] < A.CAJA[1] and x["agua"] in ("mar", "río") and bool(x.get("url")) == bool(x.get("fuente")) and (not x.get("texto") or x.get("url")), x["nombre"])


class Corrida(unittest.TestCase):
    def correr(self, d, bajar_=bajar, previo=None, est=None):
        with mock.patch.object(A, "texto_pdf", lambda b: TXT), mock.patch.object(A.time, "sleep"): return A.correr(bajar_, Path(d), previo or {}, est if est is not None else {}, HOY, historial, playa_id)

    def test_completa(self):
        with tempfile.TemporaryDirectory() as d:
            est = {}; r, avisos = self.correr(d, est=est); P = {b["id"]: b for e in r.values() for b in e["playas"]}
            self.assertFalse([a for a in avisos if "sin ubicar" in a or "CARU:" in a], avisos)
            self.assertEqual(len([b for b in P.values() if b["origen"] == "caru"]), 5); self.assertEqual(len([b for b in P.values() if b["origen"] == "mdp"]), 12)
            mc = next(b for b in P.values() if b["nombre"] == "Monte Caseros"); self.assertEqual(mc["puntos"][0]["ok"], 0); self.assertEqual(mc["puntos"][0]["ll"], [-30.25, -57.63])
            nan = next(b for b in P.values() if b["nombre"] == "Ñandubaysal"); self.assertIn("crecido", nan["alertas"][0])
            self.assertEqual(sum(b["puntos"][0]["ok"] == 0 for b in P.values() if b["origen"] == "mdp"), 1)
            self.assertEqual(est["ultimo"], "2026-12-21"); self.assertEqual(est["leidas"], ["caru", "mdp", "ciano"])
            costa = {b["nombre"]: b for b in P.values() if b["origen"] == "costa"}; self.assertEqual(len(costa), len(LUGARES))
            self.assertEqual(costa["La Balandra"]["puntos"][0]["ok"], 0); self.assertIn("sin riesgo al 22/12", costa["La Balandra"]["porque"]); self.assertIsNone(costa["Atalaya"]["puntos"][0]["ok"]); self.assertIsNone(costa["Pinamar"]["puntos"][0]["ok"])
            self.assertIn(costa["Cariló"]["id"], est["marcas"])
            h = json.loads((Path(d) / "monte-caseros-cor.json").read_text()); self.assertEqual(h["limites"], [35, 35]); self.assertEqual(len(h["playas"][mc["id"]]["caru"]["m"]), 5)
            with mock.patch(__name__ + ".HOY", "2026-12-30"): self.correr(d, previo=json.loads(json.dumps(r)), est=est)  # otro día del mismo mes: no repite la anotación
            m = json.loads((Path(d) / "mar-del-plata-bue.json").read_text())["playas"]; self.assertTrue(all(len(p["osse"]["m"]) == 1 for p in m.values()))
            # Si CARU y OSSE se caen, quedan sus playas
            def cae(u, *_): raise OSError("caído")
            r2, av = self.correr(d, cae, json.loads(json.dumps(r)), est); self.assertEqual({k: len(v["playas"]) for k, v in r2.items()}, {k: len(v["playas"]) for k, v in r.items()}); self.assertEqual(len(av), 3); self.assertEqual(est["leidas"], [])
            self.assertEqual(r2, self.correr(d, cae, json.loads(json.dumps(r2)), est)[0])

    def test_publicados(self):
        P = json.loads(A.PUBLICADOS.read_text("utf-8"))
        for x in P["playas"]:
            self.assertTrue(x["url"].startswith("https://") and x["fuente"] and x["fecha"] <= HOY, x["nombre"]); self.assertIn(x["ok"], (0, 1, None)); self.assertIn(x["agua"], ("mar", "río", "lago"))
            self.assertTrue(x["ok"] == 1 or x.get("porque"), x["nombre"]); self.assertTrue(x["ok"] != 1 or x.get("bien"), x["nombre"])


if __name__ == "__main__": unittest.main()
