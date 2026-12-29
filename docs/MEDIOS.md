# Medios incorporados
Se conservan cuatro grabaciones de lluvia CC0 ya presentes en el proyecto del usuario, convertidas de OGG a MP3 para compatibilidad. 20:15 cada una, 81 min aproximadamente en total. Atribución y procedencia (también en rain.js):
- Lluvia continua — Simon Spiers, https://freesound.org/people/Simon%20Spiers/sounds/482935/
- Porche — joedeshon, https://freesound.org/people/joedeshon/sounds/430765/
- Tejado — archerjosiah, https://freesound.org/people/archerjosiah/sounds/843483/
- Truenos lejanos — jm, https://freesound.org/people/jm/sounds/495057/
Licencia declarada en el proyecto fuente: CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/. No se han descargado canciones de servicios externos. Las tres pistas lo-fi derivadas por el usuario no se redistribuyen aquí por falta de licencia independiente documentada; puedes añadir audios propios/licenciados a public/media y registrar pista y autor en rain.js. Usa duración real, formatos compatibles y predescarga. Mantener el fundido, progresión aleatoria de imágenes y selector de volumen.
Se incluyen fondos paisajísticos del proyecto (5 invernales, torii, pasarela, garganta, Tokio y bosque de recompensa), versiones responsive: escritorio 4K, tablet, teléfono y previews. Son activos aportados/generados para el proyecto, no material de asignaturas ni imágenes clínicas. Revisa derecho de redistribución si haces la plantilla pública.
Los efectos de recompensa están en celebrate.js; microinteracciones en microfx.js; nieve en index.html. El registro de animaciones de temario está vacío porque representa contenido específico de cada curso. Conserva efectos comunes y añade animaciones de lección con fuentes autorizadas. No se incluyen narraciones.

## Canciones propias (música)
Hay dos formas, y las dos funcionan sin conexión:
1. **Para toda la instalación:** copia los archivos (MP3, M4A, AAC, OGG, OPUS, WAV o FLAC) en `public/media/music/` y ejecuta `python build-offline.py`. Aparecen al final de la lista de la lluvia y entran en «Guardar recursos offline».
   - Nombre, autor, licencia, duración y fondo salen de `public/media/music/canciones.json` (clave `file`); si un archivo no está ahí se usa su nombre. `"wall":"tokyo"` usa los fondos de Tokio; si no, los de lluvia. Con `ffprobe` instalado la duración se mide sola.
   - Ya están registradas **Tokyo Rain Lofi 1, 2 y 3** (`tokyo-rain-lofi-00.m4a`, `-01`, `-02`, ~60 min cada una, fondo de Tokio). Solo hay que copiar los tres archivos a esa carpeta; mientras no estén, no salen en la lista. Pesan ~22 MB cada uno: si el repo o la web van a ser públicos, revisa antes el derecho de redistribución (ver arriba).
   - `music-tracks.js` lo genera `build-offline.py`; no se edita a mano.
2. **Solo en un dispositivo:** en el panel de la lluvia (mantén pulsado el botón ☁️) → «➕ Añadir canciones de este dispositivo». Se guardan en el navegador (IndexedDB), se pueden quitar con ×, no se suben a ningún sitio y no se sincronizan entre dispositivos. Si el navegador borra datos por falta de espacio, hay que volver a añadirlas.
