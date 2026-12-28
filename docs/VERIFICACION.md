# Control de entrega
- Contenido: validador 0 asignaturas, 0 preguntas, ningún audio de narración; los archivos de glosario, prioridades, notas y configuración de voces arrancan sin contenido. Sin apuntes ni imágenes clínicas. Sin URL de origen ni credenciales del proyecto anterior.
- Navegador Chromium: arranque y todas las pestañas revisadas a 1366×768, 390×844, 820×1180; sin errores JS ni peticiones externas.
- Curso sintético en copia temporal: home/cuenta atrás, temario, lector sin voz (mensaje sin petición de audio inexistente), chuleta (12 casos sintéticos), test mixto, pista y 5 comodines visibles; sin errores JS.
- Offline Chromium 390×844: Service Worker guardó recursos; desconexión de la red, recarga, descarga copia local, audio Range 206 con longitud correcta, reproducción real de lluvia y fondo de perfil móvil. Sin errores JS.
- Sincronización: test con transporte simulado pasó respuestas/minutos concurrentes, merge de objetivos/checkmarks, copia cifrada, reimportación sin duplicar, revocación. No se conectó ni modificó un proyecto Supabase/Vercel nuevo ni el proyecto existente.
- Pendiente tras configurar una nueva instalación: comprobar backend real y dispositivos Android/iPhone físicos, permisos/alarma calendario, nueva narración, subrayados de nuevos textos y funcionamiento con todos los datos finales. No se han generado APK ni IPA firmados.
