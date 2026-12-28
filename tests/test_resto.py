import json, sys, tempfile, unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import actualizar as A, historial as H, resto as R

b = lambda s, n, l="": f'<div class="beach"><div class="status x">{s}</div><div class="name"><a href="/x/">{n}</a></div><div class="location">{l}</div></div>'
BA = ('<h1>Balneabilidade</h1><h2><a href="/bahia/salvador/">Salvador</a></h2>' + b("Imprópria", "Porto da Barra", "Em frente à Rua César Zama.") + b("Própria", "Rio Vermelho", "Em frente à Rua Bartolomeu de Gusmão.")
      + b("Imprópria", "Rio Vermelho", "Em frente à igreja Nossa Senhora de Santana.") + b("Própria", "Lagoa de Abaete", "Em frente à placa.") + b("n/a", "Ondina", "Próximo à escada.") + '<p>Atualizado em 25/12/2026</p>'
      + '<h2><a href="/bahia/cairu/">Cairu</a></h2>' + b("Própria", "2a. Praia de Morro de S&atilde;o Paulo", "Início da segunda praia.") + "<p>Atualizado em 18/12/2026</p><h3>Fonte</h3>")
MMA = ("\ufeffDATA_COLETA;ESTADO;CODMUN;MUNICIPIO;NOME_PONTO;NOME_BALNEARIO;REFERÊNCIA_LOCALIZACAO;ANÁLISE_BALNEABILIDADE;LATITUDE;LONGITUDE\n"
       "04/01/2021;BA;1;Salvador;SSA PB 100;Porto da Barra;Em frente à Rua César Zama.;Própria;-13,00355;-38,5333\n" * 2
       + "04/01/2021;BA;1;Salvador;SSA RV 100;Rio Vermelho;Em frente à Rua Bartolomeu de Gusmão.;Própria;-13.0121;-38.4951\n04/01/2021;BA;1;Salvador;SSA RV 200;Rio Vermelho;Em frente à igreja Nossa Senhora de Santana.;Própria;-13.0136;-38.4901\n"
       "04/01/2021;BA;1;Salvador;SSA ON 100;Ondina;Próximo à escada.;Própria;0;0\n04/01/2021;RS;1;Alegrete;ALE 01;Caverá;Arroio;Própria;-29,7;-55,7\n").encode()


class Pagina(unittest.TestCase):
    def test_lee_ciudad_punto_fecha(self):
        x = R.leer_pagina(BA, "BA")
        self.assertEqual([(m, p, c, f) for m, p, _, c, f in x], [("Salvador", "Porto da Barra", 0, "2026-12-25"), ("Salvador", "Rio Vermelho", 1, "2026-12-25"), ("Salvador", "Rio Vermelho", 0, "2026-12-25"), ("Salvador", "Ondina", None, "2026-12-25"), ("Cairu", "2a. Praia de Morro de São Paulo", 1, "2026-12-18")])

    def test_calificaciones(self):
        self.assertEqual([R.calificacion(t) for t in ("Própria", "Imprópria", "Aconselhável", "Desaconselhável", "Interditada", "n/a", "Amostragem não realizada", "???")], [1, 0, 1, 0, 0, None, None, None])

    def test_pagina_cambiada_avisa(self):
        with self.assertRaises(ValueError): R.leer_pagina("<html>mantenimiento</html>", "BA")

    def test_filtra_ciudades(self):
        t = "".join(f"<h2>{c}</h2>{b('Própria', 'Centro')}<p>Atualizado em 18/12/2026</p>" for c in ("Rio de Janeiro", "Niterói", "Búzios", "Torres", "Alegrete"))
        self.assertEqual([x[0] for x in R.leer_pagina(t, "RI")], ["Niterói", "Torres", "Alegrete"]); self.assertEqual([x[0] for x in R.leer_pagina(t, "RS")], ["Torres"])


class Zonas(unittest.TestCase):
    def test_zonas_de_rio(self):
        self.assertEqual([R.zona("RI", c, p) for c, p in (("Região da Costa Verde (Mangaratiba e Itaguaí)", "Coroa Grande"), ("Região da Costa Verde (Mangaratiba e Itaguaí)", "Muriqui"), ("Ilha do Governador e Ramos", "Galeão"), ("Conceição de Jacareí", "Conceição"), ("Niterói", "Icaraí"))], ["Itaguaí", "Mangaratiba", None, "Mangaratiba", "Niterói"])
        self.assertEqual(R.zona("PE", "Cabo de Sto Agostinho", "Gaibú"), "Cabo de Santo Agostinho")


class Nombres(unittest.TestCase):
    def test_barrio_entre_parentesis(self): self.assertEqual([R.corto(x) for x in ("Praia do Nenel (Ilha do Boi)", "Praia de Camburi", "Balneário Quintão", "Prainha")], ["nenel", "camburi", "quintao", "prainha"])
    def test_dos_ciudades_en_un_titulo(self): self.assertEqual([R.misma("RI", "Iguaba Grande e São Pedro d'Aldeia", c) for c in ("iguaba grande", "sao pedro d aldeia", "cabo frio")], [True, True, False]); self.assertFalse(R.misma("BA", "Conde e Entre Rios", "conde"))


class Ubicar(unittest.TestCase):
    OSM = [{"type": "city", "category": "place", "name": "Cairu", "lat": "-13.49", "lon": "-39.04", "address": {"city": "Cairu"}}, {"type": "beach", "category": "natural", "name": "2ª Praia de Morro de São Paulo", "lat": "-13.3813", "lon": "-38.9119", "address": {"municipality": "Cairu"}}]
    def ubicar(self, osm, coord=None):
        pedidos = []
        def bajar(u, espera=0): pedidos.append(u); return MMA if u == R.MMA else json.dumps(osm).encode()
        c = {} if coord is None else coord; av = R.ubicar([("BA", x) for x in R.leer_pagina(BA, "BA")], c, bajar, "2026-12-28", dormir=lambda s: None)
        return c, av, pedidos

    def test_ministerio_y_mapa(self):
        c, av, _ = self.ubicar(self.OSM); v = list(c.values())
        self.assertEqual(av, []); self.assertIn([-13.00355, -38.5333, "mma"], v); self.assertIn([-13.0136, -38.4901, "mma"], v); self.assertIn([-13.3813, -38.9119, "osm"], v)
        self.assertEqual(c["BA|salvador|ondina"], [None, None, "2026-12-28"])  # 0,0 no sirve y OSM contestó otra ciudad

    def test_no_repite_busquedas(self):
        c, _, _ = self.ubicar(self.OSM); antes = json.dumps(c); _, _, p = self.ubicar([], c); self.assertEqual(p, []); self.assertEqual(json.dumps(c), antes)

    def test_nunca_el_centro_de_la_ciudad(self): self.assertIsNone(R.en_osm(self.OSM[:1], "BA", ("Cairu", "Cairu", "")))

    def test_una_calle_no(self): self.assertIsNone(R.en_osm([{"type": "residential", "category": "highway", "name": "Praia de Jatiúca", "lat": "-9.6", "lon": "-35.7", "address": {"city": "Maceió"}}], "AL", ("Maceió", "Praia de Jatiúca", "")))

    def test_un_corte_no_se_anota_como_no_encontrada(self):
        def bajar(u, espera=0):
            if u == R.MMA: return MMA
            raise OSError("503")
        c = {}; av = R.ubicar([("BA", x) for x in R.leer_pagina(BA, "BA")], c, bajar, "2026-12-28", dormir=lambda s: None)
        self.assertTrue(all(v[0] is not None for v in c.values())); self.assertEqual(av, [])

    def test_otro_punto_de_la_misma_playa(self):
        x = [("Salvador", "Rio Vermelho", "Um lugar novo, sem nada em comum", 1, "2026-12-25"), *R.leer_pagina(BA, "BA")[1:3]]; c = {}
        R.ubicar([("BA", y) for y in x], c, lambda u, e=0: MMA if u == R.MMA else self.fail("no hacía falta buscar"), "2026-12-28", dormir=lambda s: None)
        self.assertEqual(len(R.con_coordenadas("BA", x, c)[0]), 3)

    def test_otra_ciudad_no(self): self.assertIsNone(R.en_osm(self.OSM, "BA", ("Itacaré", "2a. Praia de Morro de São Paulo", "")))


class Integra(unittest.TestCase):
    def test_agrupa_y_guarda_historial(self):
        c, _, _ = Ubicar.ubicar(self, Ubicar.OSM); pts, sin = R.con_coordenadas("BA", R.leer_pagina(BA, "BA"), c)
        self.assertEqual(sin, ["Ondina (Salvador)"])
        e = A.agrupar("BA", pts, None, 3, R.ESTADOS["BA"][2]); ids = [x["id"] for x in e["playas"]]
        self.assertEqual(ids, ["ba-cairu-2a-praia-de-morro-de-sao-paulo", "ba-salvador-porto-da-barra", "ba-salvador-rio-vermelho"]); self.assertEqual([p["ok"] for p in e["playas"][2]["puntos"]], [1, 0])
        with tempfile.TemporaryDirectory() as t:
            t = Path(t); self.assertEqual(H.resto(t, {"BA": e}), 4); self.assertEqual(H.resto(t, {"BA": e}), 0)
            self.assertEqual(sorted(f.name for f in t.glob("*.json")), ["cairu-ba.json", "salvador-ba.json"])

    def test_ciudades_repetidas_no_se_pisan(self): self.assertEqual([H.lugar(u, "Conde") for u in ("BA", "PB", "SC")], ["conde-ba", "conde-pb", "conde"]); self.assertEqual(H.lugar("RI", "Niterói"), "niteroi-rj")


if __name__ == "__main__": unittest.main()
