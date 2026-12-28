# ¿A qué playa voy?

Mapa de las playas de Río de Janeiro y Búzios para decidir a cuál ir cada día. Cruza la calidad del agua con olas, viento, lluvia, calor y temperatura del mar.

## Cómo se actualiza

El workflow [`diario.yml`](.github/workflows/diario.yml) corre todos los días a las 06:17 (hora de Brasil y Argentina): corre los tests, baja los datos, y commitea lo que cambió en `sitio/datos`. También se puede disparar a mano desde **Actions > Actualización diaria > Run workflow**.

## Hosting

Cloudflare Pages conectado a este repo: cada push a `main`, incluidos los del robot, despliega solo.

| Opción | Valor |
|---|---|
| Framework preset | None |
| Build command | (vacío) |
| Build output directory | `sitio` |

## Fuentes

| Dato | Origen | Archivo |
|---|---|---|
| Apta o impropia, por punto | Boletín del INEA, republicado por [PraiaLimpa](https://praialimpa.net/rio-de-janeiro/) | `boletines.json` |
| Pronóstico y mar, 8 días | [Open-Meteo](https://open-meteo.com/) (CC BY 4.0) | `clima.json` |
| Enterococos por 100 ml | Archivo "Dados Brutos" del [INEA](https://www.inea.rj.gov.br/ar-agua-e-solo/como-e-feito-o-monitoramento-das-praias/) | `valores.json` |
| Catálogo de playas y puntos | Armado a mano | `playas.json` |

Si una fuente falla, se conserva el último dato bueno, queda anotado en `estado.json` y el sitio lo avisa.

El lector de "Dados Brutos" se escribió sin haber visto el archivo real, porque el sitio del INEA no respondía. Busca una tabla con columnas de fecha y enterococos; si no la encuentra, deja una muestra en el log del workflow para ajustarlo.

Los boletines anteriores al 21/12/2026 (16/12 en Búzios) se cargaron a mano desde la prensa.

## Correrlo localmente

```bash
pip install openpyxl
python -m unittest discover -s tests
python scripts/actualizar.py
python -m http.server -d sitio
```

## Límites

El veredicto y el puntaje son un criterio propio, explicado en el sitio; no son un índice oficial. Las coordenadas son aproximadas. Ante la duda, manda el boletín del [INEA](https://www.inea.rj.gov.br/ar-agua-e-solo/balneabilidade-das-praias/).

Mapa © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright). Licencias de terceros en [`LICENCIAS.md`](LICENCIAS.md).
