// Verificación de Google Search Console. No borrar: si desaparece, se pierde la propiedad.
// Está acá además de en sitio/ porque Pages redirige las rutas .html a la versión sin extensión.
export const onRequest = () => new Response('google-site-verification: googleca304cddd5c00475.html', {headers: {'Content-Type': 'text/html; charset=utf-8'}});
