# Playa Brasil

[playabrasil.com](https://playabrasil.com): estado diario de unas 340 playas de Brasil para decidir a cuál ir. Cruza la calidad oficial del agua con olas, viento, lluvia, calor, UV y marea.

**Cobertura:** ciudad de Río y Búzios, estado de San Pablo y estado de Santa Catarina.

## Cómo se actualiza

[`diario.yml`](.github/workflows/diario.yml) corre todos los días a las 06:17 (hora de Brasil y Argentina): prueba el código, baja los datos, arma las páginas, prueba el MCP y pushea. Cloudflare despliega cada push. También se dispara a mano desde **Actions > Actualización diaria > Run workflow**.

| Dato | Fuente | Archivo en `sitio/datos` |
|---|---|---|
| Agua en Río y Búzios | INEA, republicado por [PraiaLimpa](https://praialimpa.net/rio-de-janeiro/) | `boletines.json` |
| Agua en San Pablo | [CETESB](https://cetesb.sp.gov.br/praias/) | `otros.json` |
| Agua en Santa Catarina | [IMA](https://balneabilidade.ima.sc.gov.br/) | `otros.json` |
| Pronóstico, mar, marea y sol, 8 días | [Open-Meteo](https://open-meteo.com/) (CC BY 4.0) | `clima.json` |
| Enterococos por 100 ml en Río | "Dados Brutos" del INEA | `valores.json` |
| Catálogo de Río y Búzios | Armado a mano | `playas.json` |

Si una fuente falla, queda su último dato bueno, se anota en `estado.json` y el sitio lo avisa. El lector de "Dados Brutos" se escribió sin haber visto el archivo real, porque el sitio del INEA no respondía.

## Qué hay

- `sitio/criterio.js`: el criterio de decisión. Lo usan el mapa, las páginas y el MCP.
- `sitio/index.html`, `app.js`: el mapa.
- `functions/mcp.js`: servidor MCP en `/mcp`, sin dependencias, de solo lectura. Habla la revisión 2026-07-28 y las anteriores.
- `scripts/preguntas.mjs`: los artículos de `/preguntas/`. Los números salen de los datos; lo sanitario y normativo se revisa a mano (`REVISADO`).
- `scripts/generar.mjs`: arma lo que no se edita a mano: `sitio/preguntas`, `sitio/playas`, `sitio/lugares`, `sitio/metodo`, `sitio/conectar`, `sitio/api`, `llms.txt`, `llms-full.txt`, `robots.txt` y `sitemap.xml`.
- `scripts/indexnow.py`: avisa los cambios a Bing y otros buscadores.
- `config.json`: clave de IndexNow y, si hiciera falta, etiqueta de Search Console.
- `sitio/googleca304cddd5c00475.html` y `functions/googleca304cddd5c00475.html.js`: verificación de Search Console. No borrarlos.

## Hosting: Cloudflare Pages

Production branch `main`, Framework preset None, Build command vacío, Build output directory `sitio`. La carpeta `functions` se despliega sola. Tiene que ser un proyecto de **Pages**, no un Worker: `functions/` y `_headers` dependen de eso.

## Correrlo localmente

```bash
pip install openpyxl
python -m unittest discover -s tests && node --test tests/mcp.test.mjs
python scripts/actualizar.py && node scripts/generar.mjs
npx wrangler pages dev sitio
```

## Límites

El veredicto y el puntaje son un criterio propio, explicado en [/metodo/](https://playabrasil.com/metodo/). Las coordenadas de Río y Búzios son aproximadas. Mapa © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright). Licencias de terceros en [`LICENCIAS.md`](LICENCIAS.md).
