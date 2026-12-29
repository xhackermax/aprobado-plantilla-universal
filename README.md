# Aprobado · Plantilla universal
Versión independiente sin asignaturas, temarios, preguntas, voces, progreso ni enlaces del proyecto original.

## Abrir en PC sin Internet
1. Descomprime la carpeta.
2. En Windows, ejecuta iniciar-windows.bat (con Python 3 si lo tienes; si no, usa PowerShell, que ya viene con Windows).
3. En macOS/Linux: python3 -m http.server 8080 --bind 127.0.0.1 --directory public
4. Abre http://127.0.0.1:8080/ y usa la pestaña Progreso.
5. Para instalar en PC, Android o iPhone desde una dirección HTTPS, consulta docs/INSTALACION.md. La primera descarga requiere conexión; luego se puede utilizar offline. El ZIP no es un APK ni un IPA firmado.

## Para la IA
Entrega esta carpeta completa a la IA. Indícale que lea AGENTS.md antes de tocar nada. Empieza por incorporar los materiales de tu nuevo curso y validar su contenido.

## Música propia
Copia tus canciones en `public/media/music/` y ejecuta `python build-offline.py` (ya están preparadas Tokyo Rain Lofi 1–3: solo falta copiar los archivos). También puedes añadirlas desde el móvil o el PC en el panel de la lluvia. Detalles en docs/MEDIOS.md.

## Voces del lector
Herramientas en `tools/lector/` (extraer textos, cuaderno de Colab y registrar las voces). Pasos en docs/LECTOR.md.
