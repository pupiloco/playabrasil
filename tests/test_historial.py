import sys, tempfile, unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import historial as H


class Almacen(unittest.TestCase):
    def test_nunca_borra_y_completa(self):
        v = [["2026-01-04", None, 30], ["2026-01-11", 1]]
        self.assertEqual(H.fundir(v, [["2026-01-04", 1], ["2026-01-11", 0, 500], ["2026-01-18", 0, None, 2]]), [["2026-01-04", 1, 30], ["2026-01-11", 0, 500], ["2026-01-18", 0, None, 2]])
        self.assertEqual(H.fundir(v, []), v); self.assertEqual(H.fundir(v, v), v)

    def test_misma_semana(self):
        self.assertEqual(H.fundir([["2026-12-20", 1, 8]], [["2026-12-21", 0]], 2), [["2026-12-20", 0, 8]])
        self.assertEqual(len(H.fundir([["2026-12-19", 1]], [["2026-12-21", 0]])), 2)

    def test_ida_y_vuelta(self):
        with tempfile.TemporaryDirectory() as t:
            t = Path(t); H._lote(t, "SP", [("x", "sp-x-a", "P1", "Rua “á”", [["2026-01-04", 1, "<10"]])]); n = H._lote(t, "SP", [("x", "sp-x-a", "P1", "Rua “á”", [["2026-01-04", 1, "<10"], ["2026-01-11", 0]])])
            self.assertEqual(n, 1); self.assertEqual(H.abrir(t, "x", "SP")["playas"]["sp-x-a"]["P1"]["m"], [["2026-01-04", 1, "<10"], ["2026-01-11", 0]])


class Lectores(unittest.TestCase):
    def test_fechas(self):
        d = [4, 11, 18, 25, 1, 8, 15, 22, 1, 8, 15, 22, 29, 5, 12, 19, 26, 3, 10, 17, 24, 31, 7, 14, 21, 28, 5, 12, 19, 1, 2, 9, 16, 23, 30, 6, 13, 20, 27, 4, 11, 18, 25, 1, 8, 15, 22, 29, 6, 13, 20, 27]  # CETESB escribió 1 en vez de 26 en julio
        f = H.fechas(d, 2026); self.assertEqual((f[0], f[29], f[30], f[-1], len(set(f))), ("2026-01-04", "2026-07-26", "2026-08-02", "2026-12-27", 52))
        with self.assertRaises(ValueError): H.fechas(d, 2025)

    def test_regla(self):
        self.assertEqual([H.regla(v, [100, 400]) for v in ([1, 1, 1, 1, 401], [101, 1, 101, 1, 1], [101, 1, 1, 1, 1], [1, 1], [500, 1, 1, 1, 1, 1])], [0, 0, 1, None, 1])

    def test_cruce(self):
        a = ["BORACÉIA", "ENSEADA-R. CHILE", "ENSEADA-AV. ATLÂNTICA", "PRAINHA", "PRAIA DO SUL - ILHA ANCHIETA"]; b = ["BORACEIA", "ENSEADA (R. Chile)", "MASSAGUAÇU (Av. M. H. Carvalho)", "ENSEADA (Av. Atlântica)", "PRAINHA (Av. S. Brito)", "PRAIA DO SUL - (I. Anchieta)"]
        self.assertEqual(H.alinear(a, b), [(0, 0), (1, 1), (2, 3), (3, 4), (4, 5)])

    def test_csv_ima(self):
        c = 'Municipio,Balneario,"Ponto Coleta",Localização,Data,Hora,Vento,Maré,Chuva,"Água (ºC}","Ar (ºC}","E. coli NMP*/100ml",Condição\n"X","Y","Ponto 01","Rua, n°1",21/12/2026,07:25,Sul,Vazante,Intensa,20,23,"> 24196",IMPRÓPRIA\n"X","Y","Ponto 01","Rua",14/12/2026,,,,Ausente,,,<10,INDETERMINADO\n"X","Y","Ponto 02",,2026,Sem registros\n'
        self.assertEqual(H.leer_csv(c.encode("utf-8-sig")), {"Ponto 01": [["2026-12-21", 0, ">24196", 3], ["2026-12-14", None, "<10", 0]]})
        with self.assertRaises(ValueError): H.leer_csv(b"<html>error</html>")


if __name__ == "__main__": unittest.main()
