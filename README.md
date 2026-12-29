# Aprobado · tu app de estudio

Aprobado es una app para preparar exámenes. Tiene un plan diario, tests, temario con lector en voz alta, fallos, cuenta atrás, música para estudiar, y funciona en el ordenador, en Android y en iPhone, también sin Internet.

Esta copia viene **vacía**: no trae asignaturas, temas ni preguntas. Tú pones las tuyas (con ayuda de una IA, más abajo te explico cómo).

> No hace falta saber programar ni saber qué es GitHub. Sigue los pasos en orden.

---

## Índice
1. [Palabras que vas a ver](#1-palabras-que-vas-a-ver)
2. [Descargar la app](#2-descargar-la-app)
3. [Probarla en tu ordenador](#3-probarla-en-tu-ordenador)
4. [Tenerla en el móvil (Android o iPhone)](#4-tenerla-en-el-móvil-android-o-iphone)
5. [Meter tus asignaturas con una IA](#5-meter-tus-asignaturas-con-una-ia)
6. [Ajustes personales](#6-ajustes-personales)
7. [Tu música](#7-tu-música)
8. [Cuando cambies algo: actualizar la app](#8-cuando-cambies-algo-actualizar-la-app)
9. [Problemas frecuentes](#9-problemas-frecuentes)
10. [Para usuarios avanzados e IAs](#10-para-usuarios-avanzados-e-ias)

---

## 1. Palabras que vas a ver

| Palabra | Qué significa |
|---|---|
| **GitHub** | Una web donde se guardan proyectos como este. Para usar la app **no necesitas cuenta**: solo descargas el ZIP. |
| **Repositorio (repo)** | La carpeta del proyecto guardada en GitHub. |
| **ZIP** | Un archivo comprimido con todas las carpetas dentro. Se abre con doble clic (o clic derecho → *Extraer todo*). |
| **Carpeta `public`** | La app en sí. Es la carpeta que se sube a Internet o se abre en el ordenador. |
| **Vercel** | Una web gratuita que pone tu app en Internet con una dirección propia (por ejemplo `mi-estudio.vercel.app`). |
| **Sin conexión / offline** | Que la app funciona sin Internet una vez abierta y guardada. |

---

## 2. Descargar la app

1. En la página del proyecto en GitHub, pulsa el botón verde **`<> Code`**.
2. Pulsa **Download ZIP**.
3. Busca el ZIP en tu carpeta *Descargas* y descomprímelo:
   - **Windows:** clic derecho sobre el ZIP → **Extraer todo** → **Extraer**.
   - **Mac:** doble clic sobre el ZIP.
4. Te queda una carpeta (por ejemplo `aprobado-plantilla-universal-main`). Dentro verás, entre otras cosas, `README.md` (este archivo), `iniciar-windows.bat` y la carpeta `public`.

> Si alguien te ha pasado el ZIP directamente, empieza en el paso 3.

---

## 3. Probarla en tu ordenador

### Windows
1. Entra en la carpeta que descomprimiste.
2. Haz **doble clic en `iniciar-windows.bat`**.
   - Si Windows dice *«Windows protegió su PC»*: pulsa **Más información** → **Ejecutar de todas formas**.
3. Se abre una ventana negra (no la cierres) y la app aparece en tu navegador.
   - Si no se abre sola, escribe en el navegador: `http://localhost:8080` (o `http://127.0.0.1:8080`).
4. Para cerrarla, cierra la ventana negra.

No necesitas instalar nada: si tienes Python lo usa, y si no, usa PowerShell, que ya viene con Windows.

### Mac
1. Abre la app **Terminal** (búscala con ⌘ + espacio).
2. Escribe `cd ` (con un espacio al final), **arrastra la carpeta** descomprimida a la ventana de Terminal y pulsa Intro.
3. Copia y pega esto y pulsa Intro:
   ```
   python3 -m http.server 8080 --bind 127.0.0.1 --directory public
   ```
   Si el Mac pide instalar *herramientas de desarrollo*, acepta y repite el paso 3.
4. Abre en el navegador: `http://127.0.0.1:8080`.

> En el ordenador también puedes usar la versión de Internet del paso 4: es más cómodo y se instala como una app.

---

## 4. Tenerla en el móvil (Android o iPhone)

Para usarla en el móvil, la app tiene que estar en Internet. La forma más fácil es **Vercel Drop**: arrastras una carpeta y listo. Es gratis.

### 4.1 Subirla a Internet (desde el ordenador, 5 minutos)
1. Entra en **https://vercel.com/drop**.
2. **Arrastra la carpeta `public`** (la que está dentro de la carpeta descomprimida) a la página.
   - O pulsa en elegir carpeta y selecciona `public`.
   - Ojo: arrastra **`public`**, no la carpeta de fuera.
3. Espera a que suba (son unos 70 MB, porque lleva la lluvia y los fondos).
4. Te da una dirección que termina en **`.vercel.app`**. Ábrela y comprueba que sale la app.
5. **Importante:** pulsa **Claim Project** y crea una cuenta gratuita (puedes entrar con Google). Si no lo haces, la web se borra sola al terminar la cuenta atrás que se ve en pantalla.
6. Apunta la dirección: es tu app.

### 4.2 Instalarla en el móvil
**Android (Chrome)**
1. Abre tu dirección `.vercel.app` en Chrome.
2. Menú **⋮** → **Instalar aplicación** (o **Añadir a pantalla de inicio**).
3. Abre la app desde el icono nuevo.

**iPhone / iPad (Safari)**
1. Abre tu dirección en **Safari** (en otros navegadores no se instala bien).
2. Pulsa **Compartir** (el cuadrado con la flecha hacia arriba) → **Añadir a pantalla de inicio** → **Añadir**.
3. Abre la app desde el icono nuevo.

**Ordenador (Chrome o Edge):** en la barra de direcciones pulsa el icono de instalar (una pantalla con una flecha) → **Instalar**.

### 4.3 Que funcione sin Internet
1. Con Internet, abre la app instalada.
2. Ve a la pestaña **Progreso** → **Modo sin conexión** → **Guardar recursos offline**.
3. Espera al mensaje *«Recursos offline guardados en este dispositivo»*.

Desde entonces puedes estudiar en modo avión. Repite este paso cada vez que actualices la app (sección 8).

---

## 5. Meter tus asignaturas con una IA

La app necesita tres cosas por asignatura: la ficha (nombre, fecha del examen, temas), el **temario** (las lecciones) y las **preguntas**. Lo más fácil es pedírselo a una IA como Claude.

### Qué darle a la IA
- El archivo **`AGENTS.md`** de esta carpeta. Son las instrucciones técnicas: la IA sabe así exactamente qué archivos crear.
- **Tus apuntes** (PDF, Word o fotos legibles) y, si los tienes, **exámenes de otros años**.
- Los datos de cada asignatura: nombre, **fecha y hora del examen**, cuánto dura, cuántas preguntas tiene, si los fallos restan y cuánto (por ejemplo «cada 3 mal quitan 1 bien»). En `docs/FUNCIONAMIENTO.md` está cómo lo cuenta la app.

### Qué pedirle (copia y pega, y rellena lo que va entre [ ])
```
Te paso AGENTS.md (instrucciones de mi app de estudio) y mis apuntes.
Sigue AGENTS.md al pie de la letra y créame los archivos de esta asignatura:
- Asignatura: [nombre]
- Examen: [día/mes/año] a las [hora], dura [X] minutos, [N] preguntas, los fallos restan [lo que sea o "no restan"]
- Zona horaria: [por ejemplo Europe/Madrid]
Quiero: public/data/subjects.json, public/data/<id>.json (preguntas con explicación,
referencia y 3 pistas) y public/lessons/<id>.json (temario claro y completo).
Usa solo lo que está en mis apuntes y exámenes; no te inventes datos ni años.
Dame los archivos completos para descargar y dime en qué carpeta va cada uno.
```
Con varias asignaturas, pídeselas de una en una y dile que **añada** cada una al `subjects.json` que ya tienes, sin borrar las anteriores.

### Dónde poner lo que te dé
- `subjects.json` y los archivos de preguntas → carpeta **`public/data/`** (sustituye el `subjects.json` que había).
- Los archivos del temario → carpeta **`public/lessons/`**.
- Las imágenes de preguntas, si hay → carpeta **`public/img/`**.

Después pruébala en el ordenador (sección 3). Si algo no sale, dile a la IA qué ves y pásale el archivo que falla.

> **Si usas una IA que trabaja con GitHub** (Claude Code, por ejemplo), basta con darle acceso a tu repositorio y decirle: *«Lee AGENTS.md y añade mi asignatura con estos apuntes»*. Ella crea los archivos, los prueba y los sube.

> **Revisa siempre** las preguntas antes de fiarte. La IA puede equivocarse, y quien se examina eres tú.

---

## 6. Ajustes personales

### Dentro de la app (no hay que tocar archivos)
- **Copia de seguridad:** tu progreso se guarda **solo en ese navegador**. En **Progreso → 💾 Copia de seguridad** pulsa **Descargar copia** de vez en cuando y guárdala en un sitio seguro. Para recuperarla, o para pasar tu progreso del ordenador al móvil, usa **Cargar copia**.
- **Recordatorios de examen:** en **Hoy**, en la cuenta atrás, pulsa **Añadir recordatorios al calendario**. Se descarga un archivo; ábrelo y tu calendario (Google, Apple, Outlook) añade los exámenes con avisos.
- **Aspecto y sonido:** los colores se cambian con el botón de colores de arriba; el sonido y la vibración, en **Progreso → Aspecto y avisos**.

### En el archivo `public/config.js` (opcional)
Ábrelo con el **Bloc de notas** (Windows: clic derecho → *Abrir con* → Bloc de notas) o con **TextEdit** (Mac).
- `timeZone:"Europe/Madrid"`: cámbialo si vives en otra zona horaria, por ejemplo `"America/Mexico_City"` o `"America/Bogota"`. Las horas de examen se interpretan en esa zona.
- No cambies nada más si no sabes lo que es. Guarda el archivo y actualiza la app (sección 8).

### Sincronizar varios dispositivos automáticamente (avanzado, opcional)
Sin hacer nada, puedes pasar el progreso entre dispositivos con **Descargar copia** y **Cargar copia**. Si quieres que se sincronice solo, hace falta una cuenta gratuita de Supabase. Es más técnico: pásale a una IA el archivo `docs/INSTALACION.md` y dile *«configúrame la sincronización siguiendo el apartado 3»*.

---

## 7. Tu música

La app trae 4 grabaciones de lluvia. Para añadir tus canciones hay dos formas:
- **En un solo dispositivo:** mantén pulsado el botón de la nube ☁️ (arriba) → **➕ Añadir canciones de este dispositivo** → elige tus archivos de música. Se guardan en ese móvil u ordenador y suenan sin Internet.
- **Para todos tus dispositivos:** copia los archivos de música a la carpeta **`public/media/music/`** y actualiza la app (sección 8). En el ordenador hay que ejecutar antes `build-offline.py`; si no sabes, pídeselo a una IA.
  - Las canciones Tokyo Rain Lofi 1, 2 y 3 ya están preparadas: solo falta copiar sus archivos (`tokyo-rain-lofi-00.m4a`, `-01`, `-02`) a esa carpeta.

Usa solo música que puedas usar. Si vas a compartir tu app con más gente, no metas canciones con derechos de autor.

---

## 8. Cuando cambies algo: actualizar la app

- **En el ordenador (sección 3):** cierra la ventana negra, vuelve a abrir `iniciar-windows.bat` y recarga la página.
- **En Internet (Vercel):**
  1. Entra en **https://vercel.com**, inicia sesión y abre tu proyecto.
  2. **Arrastra otra vez la carpeta `public`** al proyecto. Vercel lo publica en la misma dirección.
  3. En el móvil, abre la app con Internet, ciérrala y vuelve a abrirla. Después repite **Guardar recursos offline** (sección 4.3).

Tu progreso **no se borra** al actualizar. Aun así, descarga una copia de seguridad antes, por si acaso.

---

## 9. Problemas frecuentes

| Problema | Solución |
|---|---|
| Al abrir `index.html` con doble clic sale vacía o con errores | Es normal: no se abre así. Usa `iniciar-windows.bat` (sección 3) o la versión de Internet (sección 4). |
| La ventana negra se cierra sola | El puerto 8080 está ocupado: reinicia el ordenador y prueba otra vez. |
| La app dice que está vacía | Todavía no has metido asignaturas (sección 5). |
| He metido una asignatura y no sale | Revisa que `subjects.json` está en `public/data/` y que los nombres de archivo coinciden con el `id` de la asignatura. Pásale los archivos a la IA y dile qué ves. |
| En el móvil no veo los cambios | Abre la app con Internet, ciérrala del todo y vuelve a abrirla. |
| Vercel dice que la web ha caducado | No pulsaste **Claim Project**. Crea la cuenta y vuelve a arrastrar `public` (sección 4.1). |
| El lector dice que no hay voz | Las voces no vienen incluidas. Para crearlas, mira `docs/LECTOR.md` (mejor con ayuda de una IA). |
| Cambié de móvil | En el viejo: **Descargar copia**. En el nuevo: **Cargar copia**. |

---

## 10. Para usuarios avanzados e IAs

- **`AGENTS.md`**: instrucciones completas para una IA (formato de datos, herramientas, pruebas obligatorias).
- **`docs/INSTALACION.md`**: GitHub, Vercel conectado a GitHub, Supabase (sincronización), PWA y apps nativas (Capacitor).
- **`docs/LECTOR.md`** y **`tools/lector/`**: crear las voces del lector (extraer textos, cuaderno de Colab, registrar voces).
- **`docs/FUNCIONAMIENTO.md`**: cómo funcionan y dónde se configuran los exámenes, la resta por fallos, el subrayado y el marcador, las animaciones (normas y ejemplo) y las recompensas.
- **`docs/MEDIOS.md`**: lluvia, fondos y canciones (`public/media/music/` + `canciones.json`).
- **`tools/validate.py`**: comprueba los datos. **`build-offline.py`**: regenera la lista de archivos sin conexión; ejecútalo tras cambiar contenido o medios.
- **`tests/`**: pruebas automáticas (ver `tests/README.md`).
- Para publicar desde GitHub con actualizaciones automáticas en vez de arrastrar la carpeta, sigue `docs/INSTALACION.md` §2 y §4.
