import contextlib, io, sys, unittest, unittest.mock
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import actualizar as a

PLAYAS = a.leer("playas.json")
RIO = [b for b in PLAYAS if b["zona"] != "buzios"]
CL = {1: "propria", 0: "impropria", None: "amostragem-nao-realizada"}


def pagina(playas, estados, fecha="28/12/2026"):
    return "".join(f'<div class="beach"><div class="status {CL[e]}">x</div><div class="name"><a href="/x/">{b["praia"]}</a></div><div class="location">{p["ref"].replace(chr(39), "&#39;")}</div></div>'
                   for b in playas for p, e in zip(b["puntos"], estados[b["id"]])) + f"<p>Atualizado em {fecha}</p>"


class Boletin(unittest.TestCase):
    est = {b["id"]: [(i + j) % 2 for j, _ in enumerate(b["puntos"])] for i, b in enumerate(RIO)}

    def test_ida_y_vuelta(self):
        f, pts = a.parsear_boletin(pagina(RIO, self.est))
        r, faltan = a.cruzar(pts, RIO)
        self.assertEqual((f, faltan, r), ("2026-12-28", [], self.est))

    def test_punto_desaparecido_no_inventa(self):
        _, pts = a.parsear_boletin(pagina(RIO, self.est))
        r, faltan = a.cruzar([p for p in pts if p[0] != "Leme"], RIO)
        self.assertEqual(r["leme"], [None]); self.assertEqual(len(faltan), 1)

    def test_pagina_rota(self):
        for h in ("<html></html>", "Atualizado em 28/12/2026", pagina(RIO, self.est).replace("status propria", "status rara")):
            with self.assertRaises(ValueError): a.parsear_boletin(h)


class Valores(unittest.TestCase):
    def test_csv_por_codigo_y_por_nombre(self):
        c = "Praia;Ponto;Localização;Data;Enterococos (NMP/100mL)\nArpoador;AR 00;Canto esquerdo;21/12/2026;<10\nArpoador;AR00;x;14/12/2026;1.200\nIpanema;ZZ9;Em frente à Rua Garcia D'Ávila;21/12/2026;>2419,6\nMarte;Q;x;21/12/2026;5\n"
        r = a.extraer_valores(a.filas("x.csv", c.encode("latin-1")), PLAYAS)
        self.assertEqual([v["valor"] for v in r["arpoador/0"]], [1200, 10]); self.assertTrue(r["arpoador/0"][1]["menor"])
        self.assertEqual(r["ipanema/1"][0]["valor"], 2420); self.assertEqual(set(r), {"arpoador/0", "ipanema/1"})

    def test_xlsx_con_titulo(self):
        import openpyxl
        from datetime import datetime
        w = openpyxl.Workbook(); h = w.active; b = io.BytesIO()
        for f in (["INEA"], ["Data da coleta", "Código do ponto", "Enterococos"], [datetime(2026, 12, 21), "BZ0004", 41]): h.append(f)
        w.save(b); r = a.extraer_valores(a.filas("x.xlsx", b.getvalue()), PLAYAS)
        self.assertEqual(r["geriba/0"][0], dict(fecha="2026-12-21", valor=41, menor=False, mayor=False))

    def test_sin_tabla(self):
        with self.assertRaises(ValueError): a.extraer_valores([[["a", "b"], [1, 2]]], PLAYAS)


class Clima(unittest.TestCase):
    dias = [f"2026-12-{d}" for d in range(22, 31)]

    def caso(self):
        ks = "temperature_2m_max apparent_temperature_max precipitation_sum precipitation_probability_max uv_index_max wind_gusts_10m_max wind_direction_10m_dominant".split()
        met = [{"daily": {"time": self.dias, "sunrise": [d + "T05:10" for d in self.dias], "sunset": [d + "T19:40" for d in self.dias], **{k: list(range(9)) for k in ks}}} for _ in a.CLIMA]
        mar = [{"daily": {"wave_height_max": [1.0] * 8, "wave_period_max": [7.0] * 8, "wave_direction_dominant": [90] * 8}, "hourly": {"time": [d + "T12:00" for d in self.dias[1:]], "sea_surface_temperature": [24.0] * 8, "sea_level_height_msl": [0.0] * 8}} for _ in a.MAR]
        return met, mar

    def test_separa_ayer(self):
        met, mar = self.caso(); met[0]["daily"]["precipitation_sum"][0] = 12
        d = a.armar_clima(met, mar, "x")
        self.assertEqual((d["dias"][0], d["zonas"]["sul"]["lluvia_ayer"], d["zonas"]["sul"]["tmax"][0], d["mar"]["sul"]["agua"][0]), ("2026-12-23", 12, 1, 24.0))

    def test_hueco_no_se_publica(self):
        met, mar = self.caso(); mar[2]["daily"]["wave_height_max"][3] = None
        with self.assertRaises(ValueError): a.armar_clima(met, mar, "x")


class Marea(unittest.TestCase):
    def test_extremos(self):
        h = [f"2026-12-28T{i:02}:00" for i in range(7)]
        self.assertEqual(a.mareas(h, [0, .5, .2, -.3, -.3, .4, .1], ["2026-12-28"]), [[["01:00", "alta", .5], ["03:00", "baja", -.3], ["05:00", "alta", .4]]])

    def test_ondulacion_minima_no_es_marea(self):
        h = [f"2026-12-28T{i:02}:00" for i in range(7)]
        self.assertEqual(a.mareas(h, [0, .5, .46, .48, .2, -.2, .1], ["2026-12-28"]), [[["01:00", "alta", .5], ["05:00", "baja", -.2]]])


class Otros(unittest.TestCase):
    ms = 1797735600000  # 20/12/2026

    def cetesb(self, n=120, q=1, ms=None):
        f = lambda i, p, q: dict(attributes=dict(id_praia=f"X{i}", municipio="SÃO SEBASTIÃO", praia=p, qualidade=q, data_amostra_final=ms or self.ms), geometry=dict(x=-45.5, y=-23.8))
        return dict(features=[f(0, "MARESIAS - PRAÇA DO SURF", 1), f(1, "MARESIAS - TRAVESSA QUINZE", 0), f(2, "PRAIA DO SUL - ILHA ANCHIETA", q)] + [f(i, f"PRAIA {i}", q) for i in range(3, n)])

    def test_cetesb_agrupa_puntos_de_una_playa(self):
        d = {b["nombre"]: b for b in a.agrupar("SP", a.leer_cetesb(self.cetesb()), None)["playas"]}
        self.assertEqual([p["ok"] for p in d["Maresias"]["puntos"]], [1, 0]); self.assertEqual(d["Maresias"]["historial"], [["2026-12-20", .5]])
        self.assertEqual((d["Maresias"]["id"], d["Maresias"]["municipio"]), ("sp-sao-sebastiao-maresias", "São Sebastião")); self.assertIn("Praia do Sul (Ilha Anchieta)", d)

    def test_guion_pegado(self):
        casos = {"ENSEADA-R. CHILE": ("Enseada", "R. Chile"), "TOQUE-TOQUE GRANDE": ("Toque-Toque Grande", ""), "PEREQUÊ-AÇU": ("Perequê-Açu", ""), "PEREQUÊ-MIRIM": ("Perequê-Mirim", ""), "ITARARÉ-POSTO 2": ("Itararé", "Posto 2"), "SUARÃO - AFPESP": ("Suarão", "Afpesp")}
        for k, v in casos.items():
            j = self.cetesb(1); j["features"][0]["attributes"]["praia"] = k; r = a.leer_cetesb(j)[0]
            self.assertEqual((r[1].lower(), r[2].lower()), (v[0].lower(), v[1].lower()), k)

    def test_historial_acumula_sin_duplicar(self):
        uno = a.agrupar("SP", a.leer_cetesb(self.cetesb()), None); igual = a.agrupar("SP", a.leer_cetesb(self.cetesb()), uno)
        self.assertEqual(uno, igual)
        dos = a.agrupar("SP", a.leer_cetesb(self.cetesb(ms=self.ms + 7 * 864e5)), igual); self.assertEqual(len(dos["playas"][0]["historial"]), 2)
        with self.assertRaises(ValueError): a.agrupar("SP", a.leer_cetesb(self.cetesb()), dos)

    def test_respuesta_cortada(self):
        with self.assertRaises(ValueError): a.agrupar("SP", a.leer_cetesb(self.cetesb(20)), None)

    def test_ima(self):
        f = lambda i, c, d: dict(CODIGO=str(i), MUNICIPIO="FLORIANÓPOLIS", BALNEARIO="PRAIA DO CAMPECHE" if i < 2 else f"PRAIA {i}", PONTO_NOME="Ponto 01", LOCALIZACAO="Rua X", LATITUDE="-27.68", LONGITUDE="-48.48", CONDICAO=c, ULTIMA_COLETA=d)
        r = a.agrupar("SC", a.leer_ima([f(0, "PRÓPRIA", "2026-12-21 10:00:00"), f(1, "IMPRÓPRIA", "2026-12-21"), f(2, "PRÓPRIO", "2026-05-01")] + [f(i, "PRÓPRIA", "2026-12-21") for i in range(3, 120)]), None)
        d = {b["nombre"]: b for b in r["playas"]}
        self.assertEqual([p["ok"] for p in d["Praia do Campeche"]["puntos"]], [1, 0]); self.assertIsNone(d["Praia 2"]["puntos"][0]["ok"]); self.assertEqual(d["Praia 2"]["historial"], [])


class Corrida(unittest.TestCase):
    def test_fuente_caida_conserva_datos(self):
        import tempfile, shutil
        orig, bajar = a.DATOS, a.bajar; p = unittest.mock.patch.object(a.time, "sleep"); p.start(); self.addCleanup(p.stop)
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            shutil.copytree(orig, t, dirs_exist_ok=True); a.DATOS = Path(t)
            try:
                antes = a.leer("boletines.json")
                def b(u, e=60, cuerpo=None):
                    if "praialimpa" not in u: raise OSError("caída")
                    g = [x for x in PLAYAS if (x["zona"] == "buzios") == ("buzios" in u)]
                    return pagina(g, {x["id"]: [1] * len(x["puntos"]) for x in g}, "29/12/2026").encode()
                a.bajar = b; cl = a.leer("clima.json"); self.assertEqual(a.main(), 0); self.assertEqual(a.main(), 0)
                h = a.leer("boletines.json"); self.assertEqual(len(h["rio"]), len(antes["rio"]) + 1); self.assertEqual(h["rio"][-1]["playas"]["ipanema"], 1)
                self.assertEqual(a.leer("clima.json"), cl); self.assertFalse(a.leer("estado.json")["fuentes"]["clima"]["ok"])
                a.bajar = lambda *_, **__: (_ for _ in ()).throw(OSError("todo caído")); self.assertEqual(a.main(), 1); self.assertEqual(a.leer("boletines.json"), h)
            finally: a.DATOS, a.bajar = orig, bajar


class Reintentos(unittest.TestCase):
    def test_om(self):
        r = [OSError("corte"), OSError("corte"), b'{"daily": 1}']
        with unittest.mock.patch.object(a, "bajar", side_effect=r), unittest.mock.patch.object(a.time, "sleep"), contextlib.redirect_stdout(io.StringIO()): self.assertEqual(a.om("h", "c", [(1, 2)]), [{"daily": 1}])
        with unittest.mock.patch.object(a, "bajar", side_effect=OSError("corte")), unittest.mock.patch.object(a.time, "sleep"), contextlib.redirect_stdout(io.StringIO()), self.assertRaises(OSError): a.om("h", "c", [(1, 2)])


class Lecturas(unittest.TestCase):
    def test_hora_de_cada_parte(self):
        with unittest.mock.patch.dict(a.LEIDAS, {"resto": ["BA", "CE"]}, clear=True):
            f = {}; a.anotar(f, "resto", "2026-12-28T17:00:00-03:00", "x"); a.LEIDAS["resto"] = ["BA"]; a.anotar(f, "resto", "2026-12-29T17:00:00-03:00", "x"); a.anotar(f, "sp", "2026-12-29T17:00:00-03:00", "x")
        self.assertEqual(f["resto"]["leido"], {"BA": "2026-12-29T17:00:00-03:00", "CE": "2026-12-28T17:00:00-03:00"}); self.assertEqual(f["sp"]["leido"], {"todo": "2026-12-29T17:00:00-03:00"})


if __name__ == "__main__": unittest.main()
