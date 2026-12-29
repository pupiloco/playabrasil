# Playa Brasil

[playabrasil.com](https://playabrasil.com): estado diario de más de 750 playas de Brasil y parte de Argentina para decidir a cuál ir. Cruza la calidad oficial del agua con olas, viento, lluvia, calor, UV y marea.

**Cobertura:** la costa de 13 estados. Faltan Rio Grande do Norte, Piauí, Pará y Amapá.

## Cómo se actualiza

[`diario.yml`](.github/workflows/diario.yml) corre todos los días a las 06:17, 09:56 y 16:43 (hora de Brasil y Argentina), por si GitHub saltea una: prueba el código, baja los datos, arma las páginas, prueba el MCP y pushea. Cloudflare despliega cada push. También se dispara a mano desde **Actions > Actualización diaria > Run workflow**.

| Dato | Fuente | Archivo en `sitio/datos` |
|---|---|---|
| Agua en Río y Búzios | INEA, republicado por [PraiaLimpa](https://praialimpa.net/rio-de-janeiro/) | `boletines.json` |
| Agua en San Pablo | [CETESB](https://cetesb.sp.gov.br/praias/) | `otros.json` |
| Agua en Santa Catarina | [IMA](https://balneabilidade.ima.sc.gov.br/) | `otros.json` |
| Agua en los demás estados | El organismo de cada uno, republicado por [PraiaLimpa](https://praialimpa.net/) | `resto.json` |
| Ubicación de esas playas | [Ministerio de Ambiente](https://dados.mma.gov.br/dataset/combate_lixo_mar) (CC BY) y OpenStreetMap; se busca una sola vez | `coordenadas.json` |
| Agua en el río Uruguay: enterococos, E. coli y cianobacterias | Informes en PDF de [CARU](https://caru.org.uy/nuevositio/vigilancia-de-playas/) | `argentina.json`, `caru.json` |
| Agua en Mar del Plata: categoría por playa | [Obras Sanitarias](https://www.osmgp.gov.ar/osse/banabilidad/) | `argentina.json` |
| Costa bonaerense: lista y lo que se sabe | A mano en `scripts/argentina_costa.json`; ubicación, de OpenStreetMap | `argentina.json` |
| Cianobacterias en el Río de la Plata | [Cianosemáforo](https://www.gba.gob.ar/cianobacterias) de la Provincia, CSV semanal | `argentina.json` |
| Agua en otros lugares de Argentina | Comunicados y prensa, a mano en `scripts/argentina_publicados.json` | `argentina.json` |
| Pronóstico, mar, marea y sol, 8 días | [Open-Meteo](https://open-meteo.com/) (CC BY 4.0) | `clima.json` |
| Historial de muestras de San Pablo: valores y calificación desde 2025 | [CETESB](https://www.cetesb.sp.gov.br/cetesb/qualidade_ambiental/agua/praias_litoraneas/resultados_microbiologicos) | `historial/<ciudad>.json` |
| Historial de muestras de Santa Catarina: valores y calificación desde 2025 | [IMA](https://balneabilidade.ima.sc.gov.br/) | `historial/<ciudad>.json` |
| Historial de Río y Búzios: calificación desde noviembre de 2026 | INEA, vía PraiaLimpa | `historial/<ciudad>.json` |
| Enterococos por 100 ml en Río | "Dados Brutos" del INEA | `valores.json` |
| Catálogo de Río y Búzios | Armado a mano | `playas.json` |

Si una fuente falla, queda su último dato bueno, se anota en `estado.json` y el sitio lo avisa. El lector de "Dados Brutos" se escribió sin haber visto el archivo real, porque el sitio del INEA no respondía.

## Historial de muestras

`scripts/historial.py` suma en cada corrida las muestras nuevas a `sitio/datos/historial/<ciudad>.json`. Nunca borra: completa lo que falta y corrige una calificación si el organismo la cambia. Cada muestra es `[fecha, calificación, valor cada 100 ml, lluvia]`:

- calificación: `1` apto, `0` impropio, `0.5` en parte, `null` sin informar;
- valor: número, `"<10"` o `">24196"` cuando el laboratorio informa un límite, `null` si no hay;
- lluvia: `0` sin lluvia, `1` débil, `2` moderada, `3` intensa (solo Santa Catarina).

En el río Uruguay siguen dos números más: E. coli cada 100 ml y cianobacterias (`0` sin alerta, `1` alerta 1, `2` alerta 2). Ahí la calificación es nuestra: compara la muestra con el valor guía.

## Qué hay

- `sitio/criterio.js`: el criterio de decisión. Lo usan el mapa, las páginas y el MCP.
- `scripts/resto.py`: lee los estados sin lector propio y ubica sus playas. Con `"resto": false` en `config.json` dejan de mostrarse.
- `scripts/argentina.py`: lee CARU y Mar del Plata y suma lo cargado a mano. Con `"argentina": false` en `config.json` deja de mostrarse.
- `scripts/argentina_publicados.json`: resultados y prohibiciones que solo salieron en un comunicado. Cada uno lleva fuente y fecha. Una muestra vence a los 60 días; una prohibición, en su `hasta`.
- `ESTADO`, en `sitio/criterio.js`: quién controla en cada estado, qué bacteria mide y sus límites.
- `sitio/historial.js`: explicación, gráfico y tabla de las muestras. También lo usan los tres.
- `sitio/origen.js`: de dónde sale cada número. Lo muestran la ficha de cada playa en el mapa y [/fuentes/](https://playabrasil.com/fuentes/).
- `sitio/index.html`, `app.js`: el mapa.
- `functions/mcp.js`: servidor MCP en `/mcp`, sin dependencias, de solo lectura. Habla la revisión 2026-07-28 y las anteriores.
- `scripts/preguntas.mjs`: los artículos de `/preguntas/`. Los números salen de los datos; lo sanitario y normativo se revisa a mano (`REVISADO`).
- `scripts/generar.mjs`: arma lo que no se edita a mano: `sitio/preguntas`, `sitio/playas`, `sitio/lugares`, `sitio/estados`, `sitio/pt`, `sitio/metodo`, `sitio/fuentes`, `sitio/conectar`, `sitio/api`, `llms.txt`, `llms-full.txt`, `robots.txt` y `sitemap.xml`.
- Los estilos y scripts llevan `?v=` con una huella de su contenido, que pone `generar.mjs`. No escribirla a mano.
- `scripts/portugues.mjs`: textos de `/pt/`, la versión en portugués (solo Brasil: portada, estados y ciudades). Traduce los motivos que arma `criterio.js`; si se agrega uno, hay que sumarlo ahí y una prueba lo controla.
- `scripts/indexnow.py`: avisa los cambios a Bing y otros buscadores.
- `config.json`: clave de IndexNow y, si hiciera falta, etiqueta de Search Console.
- `sitio/googleca304cddd5c00475.html` y `functions/googleca304cddd5c00475.html.js`: verificación de Search Console. No borrarlos.

## Hosting: Cloudflare Pages

Production branch `main`, Framework preset None, Build command vacío, Build output directory `sitio`. La carpeta `functions` se despliega sola. Tiene que ser un proyecto de **Pages**, no un Worker: `functions/` y `_headers` dependen de eso.

## Correrlo localmente

```bash
pip install openpyxl pdfplumber==0.11.11
python -m unittest discover -s tests && node --test tests/mcp.test.mjs tests/liviano.test.mjs
python scripts/actualizar.py && node scripts/generar.mjs
npx wrangler pages dev sitio
```

## Límites

El veredicto y el puntaje son un criterio propio, explicado en [/metodo/](https://playabrasil.com/metodo/). Las coordenadas de Río y Búzios son aproximadas. Mapa © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright). Licencias de terceros en [`LICENCIAS.md`](LICENCIAS.md).

## Velocidad y app instalable

- El mapa abre con `sitio/datos/mapa.json`, que trae solo lo necesario para decidir. Nombres de los puntos, mareas y sol llegan después, en `detalle.json`. Los arma `compactar` en `sitio/criterio.js`, y `tests/liviano.test.mjs` controla que el veredicto sea el mismo que con los datos completos.
- `scripts/sw.js` es la plantilla del servicio que permite abrir el sitio sin conexión. Páginas y datos se piden primero a la red; lo guardado se usa si no hay conexión o si tarda más de 4 segundos, con un aviso de la fecha. `generar.mjs` lo publica como `sitio/sw.js`.
- Los estilos de la portada se editan en `sitio/estilo.css`; `generar.mjs` los mete dentro de `index.html`.
