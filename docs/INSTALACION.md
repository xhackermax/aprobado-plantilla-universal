# Instalación independiente: online y offline

## 1. PC (sin Internet, sin desplegar)
Descomprime. Windows: iniciar-windows.bat (usa Python 3 si está instalado y, si no, el servidor de PowerShell incluido en Windows, `tools/servidor-local.ps1`, en http://localhost:8080/; si Windows pregunta por el firewall, no hace falta permitir redes públicas porque solo escucha en este equipo). macOS/Linux: iniciar-mac-linux.sh o python3 -m http.server 8080 --bind 127.0.0.1 --directory public. Abre http://127.0.0.1:8080/. No abras index.html mediante file://: fetch JSON, Service Worker y Web Crypto requieren contexto adecuado. El servidor escucha solo en tu equipo. Guarda el ZIP y copias de progreso en una carpeta segura. En esta modalidad no hay sincronización entre equipos; es local por definición.

## 2. Crear repositorio GitHub nuevo
No hagas fork con historial de la aplicación anterior. En GitHub crea repositorio privado vacío, nombre elegido por usuario. Usa CLI con sesión autorizada o interfaz de GitHub. Desde la raíz de la carpeta (no dentro de public):
    git init -b main
    git add .
    git commit -m "Plantilla de estudio independiente"
    git remote add origin https://github.com/USUARIO/NUEVO_REPO.git
    git push -u origin main
Verifica que los archivos son solo los del ZIP, sin .env ni copias de progreso ni materiales privados, y que git status es limpio. No incluyas .git de otro proyecto. Mantén un README y revisa licencias antes de hacerlo público. Si public/media crece, almacena medios en un bucket dedicado en Supabase y genera una versión offline con copias locales como se indica más abajo.

## 3. Supabase nuevo (opcional para offline, necesario para sincronizar online)
- Crea **otro** proyecto en la organización autorizada. No conectar el original. Anota REF del proyecto y URL del nuevo frontend (solo la URL pública, no las claves). Comprueba límites del plan y presupuesto. No contrates ni actives pago sin autorización.
- SQL Editor: ejecuta supabase/setup.sql sobre el nuevo proyecto. Solo crea tabla vacía y RPCs. Comprueba RLS activado, anon/authenticated sin permisos para leer, escribir ni ejecutar RPCs; service_role solamente. No des acceso directo a la tabla de sincronización.
- Usa Edge Function study-sync incluida en supabase/functions/study-sync/index.ts. Es API de capacidad privada, no login: la copia crea clave aleatoria de 32 bytes; el cliente cifra progreso con AES-GCM, deriva token de acceso separado, servidor conserva hash de token, revisión y blob cifrado. Revisión evita sobrescribir una edición concurrente, revocar borra payload. La URL del vínculo contiene fragmento secreto y no se envía en el HTTP; no publicarlo, copiarlo en logs o analytics. No guardes backups en repositorio.
- En la raíz, tras instalar CLI oficial, comprueba supabase --version y supabase functions deploy --help. Ejecuta supabase init si aún no existe configuración, supabase login (sesión autorizada), supabase link --project-ref NUEVA_REF. Si se usa migrations, genera archivo con supabase migration new study_sync, copia setup.sql en el archivo y aplica en proyecto NUEVO; no volver a aplicar contra producción por error.
- En supabase/config.toml incorpora:
    [functions.study-sync]
    verify_jwt = false
  Solo esta función admite acceso sin JWT; exige el token derivado aleatorio por cada operación, limita payload y CORS. No desactives la autenticación para otras funciones. El CORS no reemplaza autenticación; considera rate limits por cliente en producción, los límites de creación y alertas de consumo.
- Configura secreto (la dirección no es secreta, se mantiene como configuración de servidor):
    supabase secrets set STUDY_APP_ORIGIN=https://TU-NUEVA-APP.vercel.app
    supabase functions deploy study-sync --no-verify-jwt
  Comprueba que origen y función son correctos antes de confirmar CLI. SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY son variables del entorno servidor que Supabase proporciona, no las copies a JavaScript público. Si hay dominios alternativos, usar uno canónico; cambia CORS y syncOrigin coordinadamente. Deja admin, secret y service-role en backend.
- Crea buckets públicos **solo para contenido revisado con derecho de distribución**: study-content (JSON y medios), study-reader (audio de narración autorizado). No compartas material privado. Public read basta; no políticas de escritura ni de listado anónimas. Subir con dashboard o servidor autenticado. Configura límites de archivo, mime types, RLS en storage; no activar subida pública. Si el material debe ser privado, usar autenticación/RLS y URLs firmadas, y diseñar offline respetando usuario autorizado; no cambiar a público para arreglar acceso.
- Contenido online: cargar subjects.json, <sid>.json, lesson--<sid>.json (mismo JSON que public/lessons/<sid>.json), lesson-review.json, lesson-development.json, con IDs estables, en una carpeta de versión, por ejemplo v1. Para que modo offline sea completo mantén mismos JSON revisados dentro de public/ como fallback y empaqueta los medios autorizados. No reutilizar rutas/secretos de otro despliegue. Cualquier asset remoto nuevo necesita fallback local para uso offline; las rutas img son relativas a public/img. Audio generado: MP3 locales en audio/ para offline; si online exclusivamente se usa readerBase con URL del bucket. Para medios muy grandes, distribuir el paquete offline por separado; no precachear archivos remotos ni afirmar offline sin descargarlos. Opcional: generar build distintos de una sola fuente de contenido con config online y config local. Prueba que ambos leen la misma versión.
- Edita public/config.js:
    window.STUDY_CONFIG=Object.freeze({
      timeZone:"Europe/Madrid",
      contentBase:"https://NUEVA_REF.supabase.co/storage/v1/object/public/study-content/v1/",
      readerBase:"https://NUEVA_REF.supabase.co/storage/v1/object/public/study-reader/",
      syncEndpoint:"https://NUEVA_REF.supabase.co/functions/v1/study-sync",
      syncOrigin:"https://TU-NUEVA-APP.vercel.app",
      glossary:[],vocabulary:[]
    });
  No añadir ni publishable key si no hace falta. Para **offline** dejar contentBase, syncEndpoint y syncOrigin vacíos y readerBase:"audio/". Copias locales siguen disponibles. Configurar red implica un proyecto y origen válidos, no un enlace de ejemplo.
- Valida API desde navegador y dos perfiles: CORS solo origen canónico; token inválido 400; acceso anon a tabla denegado; creación, lectura, escritura concurrente 409/reintento, revocar 410; sin red mantiene progreso, reconectar merge; la revisión y estado sincronizado deben coincidir. No pruebes modificando registros reales; usa un vínculo sintético desechable y revócalo al acabar. Ejecuta Security Advisor y revisa log/consumo. Este ZIP incluye el esquema y función, no un Supabase ya desplegado.

## 4. Vercel
1. GitHub y Vercel: New Project → Import Git Repository → NUEVO_REPO. Si no aparece, autoriza acceso solo a ese repo. No selecciones el proyecto Aprobado que ya existe.
2. Framework Other; raíz del repo; sin comando de build ni instalación de dependencias para app estática; Output Directory public. vercel.json ya incluye esto. Antes de push, ejecuta python tools/validate.py y python build-offline.py. En Vercel, comprueba los límites de despliegue vigentes; con biblioteca extensa, usa Supabase y package offline que incluya los medios en vez de sobrecargar Vercel.
3. Deploy. Anota dominio definitivo; ajusta STUDY_APP_ORIGIN y syncOrigin, redeploy si cambia. Verifica método por defecto, JS, JSON, rutas hash, manifest y sw.js, recuperación, cache y media. Comprueba que no hay peticiones a la app antigua. GitHub guarda el motor y datos públicos permitidos; Vercel sirve frontend; Supabase almacena contenido grande y sincronización. No metas secretos en GitHub ni frontend; evita analytics con enlaces privados. Las siguientes actualizaciones se publican desde commits revisados.
4. Si necesitas usar Vercel CLI, consulta vercel --help y vercel link --help. Vincula únicamente al proyecto nuevo; no usar --prod si estás en repo equivocado. Asegúrate que el deployment está READY, usa URL real para pruebas. Conserva copia anterior y rollback.

## 5. Instalar sin conexión en los tres sistemas (PWA)
Se instala primero desde una dirección HTTPS con una conexión disponible. Validar que el manifest y Service Worker se registran. La descarga de shell es automática; **Progreso → Modo sin conexión → Guardar recursos offline** guarda música, paisajes y narraciones locales que se hayan añadido. Espera confirmación final. Luego activa modo avión, cierra, reabre y prueba. Cambios del temario: actualiza SW, abre online y vuelve a guardar recursos. No borrar caché ni almacenamiento sin copia.
- Android (Chrome): abre URL HTTPS, menú ⋮ → Instalar aplicación o Añadir a pantalla de inicio. Abrir icono; descargar recursos en Progreso. No necesitas usar Play Store.
- PC (Chrome/Edge): instalar desde icono en la barra de direcciones o menú de aplicaciones. Abre como ventana independiente y guarda recursos; también se puede ejecutar por servidor localhost. 
- iPhone/iPad (Safari): abre URL HTTPS → Compartir → Añadir a pantalla de inicio → Abrir como app web si aparece → Añadir. Abre icono, descarga recursos. No funciona como instalación haciendo doble clic en ZIP desde Archivos. El almacenamiento de navegador se puede purgar por falta de espacio; exporta copias y verifica después de actualizaciones. No prometas ejecución de alarmas web con la app cerrada: botón de cuenta atrás exporta un ICS para calendario nativo (recordatorios 24 h y 1 h antes); al importarlo, comprobar alarmas, permisos y zona horaria en el calendario.
- Sin Internet, sincronización espera; el estudio, fallos, anotaciones y tiempo se conservan localmente. Cuando vuelva la red muestra estado real y compara revision/último contacto en ambos equipos. Backup cifrado + vínculo se importa una vez por otro equipo. Si no se configura Supabase: exportar/importar manualmente copia local, sin enlace de sincronización útil.
- Cuida espacio: el ZIP contiene cuatro audios de 20:15 (MP3, compatibles), paisajes responsivos y efectos; la app local ocupa aproximadamente 72 MB, más caché, narraciones futuras y progreso. Navegadores pueden expulsar cachés; nadie puede garantizar que duren indefinidamente. No precachear grandes colecciones sin interacción.

## 6. Si quieren APK/IPA completamente local desde la primera apertura
La solución anterior es PWA, no aplicación nativa firmada. Para empaquetar con Capacitor, usa repositorio separado (ver https://capacitorjs.com/docs). Configura webDir:"public" y appId propio, instala versiones compatibles y bloquea dependencias, npx cap init, npx cap add android/ios, npx cap sync. Empaqueta JSON/audio/medios locales, no depende de Service Worker para archivos en bundle; ajustar src, origen WebView, persistencia mediante Preferences/Filesystem, descargas de backup con Share, MediaSession y reanudación. La ruta de estudio "index.html" y hash, QR y sincronización cifrada requieren revisión del origen e implementación CORS para los orígenes nativos y HTTPS autorizados. No uses un servidor remoto para lanzar la versión local. Android Studio/JDK/SDK para compilar y firmar APK/AAB; para iOS se necesita Mac con Xcode, certificado y aprovisionamiento autorizado, instalar por Xcode o TestFlight/App Store según permisos. Nunca distribuir claves de firma. No usar npm latest sin probar. Prueba en dispositivos reales: arranque en modo avión desde primera ejecución, lector, descarga, subida de backup, tamaño, background/foreground y notificaciones. Para recordatorios con app cerrada usa notificaciones locales nativas con permiso, no timers JavaScript. PC empaquetado nativo opcional mediante Tauri/Electron y firma según plataforma, o usar PWA/servidor local. Estas instrucciones son una ruta de desarrollo, no un APK/IPA compilado o probado.

## Referencias oficiales
- Vercel configuración estática: https://vercel.com/docs/builds/configure-a-build ; https://vercel.com/docs/project-configuration/vercel-json
- Supabase Edge Functions: https://supabase.com/docs/guides/functions/deploy ; https://supabase.com/docs/guides/functions/function-configuration
- Supabase permisos/RLS: https://supabase.com/docs/guides/api/securing-your-api ; https://supabase.com/docs/guides/storage/security/access-control
- PWA: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/What_is_a_progressive_web_app
- iPhone: https://support.apple.com/es-es/guide/iphone/iphea86e5236/ios
- Capacitor: https://capacitorjs.com/docs
