# Cómo funciona la app y qué se puede configurar

Esta guía explica cinco cosas: los exámenes, la resta por fallos, el subrayado, las animaciones y las recompensas. Para cada una dice qué hace la app y qué archivo hay que tocar para cambiarlo. Está escrita a partir del código de `public/index.html`. Si cambias ese código, actualiza también esta guía.

---

## 1. Exámenes y tests

### Qué hace la app
- **Tipos de test:** mixto, solo preguntas nuevas, por tema, de fallos, simulacro y examen final cronometrado.
- **Preguntas de examen:** cuentan como «de examen» las que tienen convocatorias reales en `examSources`, las que se repiten (`rep`) y las destacadas en clase (`hot`). En simulacros y finales salen primero; si no hay suficientes, se completa con preguntas variadas.
- **Examen final:**
  - Tiene cuenta atrás con la duración real.
  - Se puede volver atrás, dejar preguntas en blanco y marcar las dudosas.
  - Al entregar se ve la nota y el cálculo completo.
- **Ayudas:** se puede elegir *«Sin ayudas hasta entregar»* o *«Con pistas y comodines»*.
  - **Pistas:** cada pregunta tiene 3, y van de menos a más.
  - **Comodines 50:50:** hay `QUIZ_JOKERS` por test (5). No se pueden usar en preguntas de solo 2 opciones.
- **Fallos:** las preguntas falladas van al banco de fallos y salen hasta que las aciertas varias veces seguidas. Después de la fecha del examen, el banco de esa asignatura se archiva.

### Dónde se configura
En `public/data/subjects.json`, dentro de cada asignatura:
```json
{
  "id": "historia", "name": "Historia de España", "short": "Historia",
  "exam": "2027-06-15T09:00", "end": "11:00", "color": "#19e6d6",
  "topics": [{"id": "t1", "n": "01 · La Prehistoria", "count": 0}],
  "format": {"n": 40, "mins": 120, "pen": 0.33, "info": "40 preguntas, 4 opciones, cada fallo resta 1/3"}
}
```
| Campo | Qué es |
|---|---|
| `exam` | Día y hora de inicio, en la zona horaria de `config.js` (`timeZone`). |
| `end` | Hora de fin. Si falta `format.mins`, la duración se calcula con `exam` y `end`. |
| `format.n` | Número de preguntas del examen final y de los simulacros. Sin `format`, la app usa 30 o 50 según la duración, y 40 en el simulacro de examen. |
| `format.mins` | Minutos de la cuenta atrás del examen final. |
| `format.pen` | Lo que resta **cada fallo** (sección 2). |
| `format.info` | Texto libre que se muestra al alumno: formato, número de opciones, normas… |

En cada pregunta (`public/data/<id>.json`):
- `examSources`: convocatorias reales verificadas, por ejemplo `["Junio 2023", "Enero 2024"]`.
- `rep`: cuántas veces ha caído.
- `hint` o `hints`: las 3 pistas.

No inventes años ni convocatorias (AGENTS.md §1).

---

## 2. Resta por fallos (preguntas negativas)

### Fórmula
```
nota = (aciertos − pen × fallos) / número de preguntas × 10
```
- Las preguntas **en blanco no suman ni restan**.
- La nota nunca baja de 0.
- Al entregar se ve el cálculo, por ejemplo: «Nota final: (30 − 6 × 0,33) / 40 × 10 · sin restar sería 7,5».
- La **nota prevista** de la pestaña Hoy y de Progreso aplica la misma resta, calculada sobre tu probabilidad de acertar cada pregunta.

### Qué valor poner en `format.pen`
| Norma del examen | `pen` |
|---|---|
| Los fallos no restan | `0` (es el valor por defecto) |
| 4 opciones, «cada 3 mal quitan 1 bien» | `0.33` |
| 5 opciones, «cada 4 mal quitan 1 bien» | `0.25` |
| 3 opciones, «cada 2 mal quitan 1 bien» | `0.5` |
| «Cada fallo resta 0,2 puntos sobre 10» en un examen de 50 preguntas | `1` (0,2 puntos son 1 acierto de 50) |

Regla general: `pen` = (puntos que resta un fallo) ÷ (puntos que vale un acierto).

La resta se aplica por asignatura. El valor por defecto para todas está en `index.html`, en `const PEN=0`; no hace falta tocarlo.

---

## 3. Subrayado y marcador

Hay dos sistemas distintos.

### 3.1 Subrayado rojo: «esto cae en el examen» (automático)
- Lo pinta la app en la lección, con una leyenda roja arriba. Al tocar una frase subrayada se ven las convocatorias en las que cayó.
- **Sale solo** de las preguntas que tienen `examSources`, `rep` o `hot`, y se enlaza con el apartado de la lección que las responde (`lessons/review.js`). Para que enlace con el sitio exacto, la IA puede poner en la pregunta `reviewSection` (número del apartado, empezando en 0) y `contextPhrase` (la frase de la lección que la responde). Ver AGENTS.md §2.
- **Marcas de los apuntes** («IMPORTANTE», «CAE», «EXAMEN»): van a mano en `public/lessons/priority.js` (`rows`), con la frase exacta de la lección. Se muestran como «importante», nunca como «caído en examen».
- Se puede ocultar con el interruptor de subrayados de la lección.

### 3.2 Marcador personal (lo que subraya el alumno)
- Funciona como el resaltador de Word: seleccionas texto en una lección y eliges color.
  - Colores: amarillo, verde, azul, rosa y naranja (`HL_COLORS` en `index.html`).
  - Hay borrador.
  - Tocando una marca se puede cambiar de color o quitar.
  - En «Mis marcas» se ven todas.
- Las marcas se guardan con el progreso, entran en la copia de seguridad y en la sincronización, y siguen en su sitio aunque se corrija la lección (se recolocan buscando el texto).
- Para cambiar los colores: `HL_COLORS` y los estilos `mark.umk` en `index.html`.

---

## 4. Animaciones del temario

### Cómo se usan
En la lección (`public/lessons/<id>.json`), cada apartado puede llevar una animación y un pie:
```json
{"h": "Causa y efecto", "html": "<p>…</p>", "anim": "ejemplo_causa", "cap": "A provoca B"}
```
La animación se registra en `public/lessons/anim.js`, dentro de `window.ANIM`, con el mismo nombre. La plantilla viene **sin animaciones**, porque son contenido de cada temario; el sistema para mostrarlas sí está.

### Cómo deben verse (normas)
- **SVG** con `viewBox="0 0 320 200"` y `width="100%"`. Así se adapta al móvil y al PC.
- **Fondo oscuro** (`#0b1a1e`) con esquinas redondeadas.
- **Colores:** turquesa `#19e6d6` para lo principal, verde `#5fe08a` para lo correcto o el resultado, amarillo `#ffcc33` para lo que se mueve o hay que mirar, rojo `#ff3b5c` para errores, y texto `#e5efee`.
- **Movimiento:** con `<animate>` (SMIL) en **bucle** (`repeatCount="indefinite"`), de 3 a 8 segundos y sin saltos bruscos.
  - Las trayectorias deben ser continuas y respetar los límites reales: anatomía, física, el orden de un proceso…
  - Una animación debe explicar **una sola idea**.
- **Texto:** poco y grande, con `font-size` de 11 o más. Lo importante va en el pie (`cap`), que también lee el lector en voz alta.
- **Prohibido:** scripts, imágenes de Internet, enlaces y fotos de pacientes o de personas identificables.
- **Accesibilidad:** pon `role="img"` y un `aria-label` que diga qué muestra.
- **IDs únicos:** si usas `id`, `gradient` o `clipPath`, ponles un prefijo con el nombre de la animación para que no choquen con otras.

### Ejemplo completo (copiar en `public/lessons/anim.js`)
```js
window.ANIM = window.ANIM || {};
ANIM.ejemplo_causa = () => `<svg viewBox="0 0 320 200" width="100%" role="img" aria-label="A provoca B" xmlns="http://www.w3.org/2000/svg">
 <rect width="320" height="200" rx="14" fill="#0b1a1e"/>
 <rect x="20" y="70" width="90" height="60" rx="10" fill="#10282d" stroke="#19e6d6" stroke-width="2"/>
 <text x="65" y="105" text-anchor="middle" font-size="13" fill="#e5efee">Causa A</text>
 <rect x="210" y="70" width="90" height="60" rx="10" fill="#10282d" stroke="#5fe08a" stroke-width="2"/>
 <text x="255" y="105" text-anchor="middle" font-size="13" fill="#e5efee">Efecto B</text>
 <path d="M115 100 H198" stroke="#19e6d6" stroke-width="3" fill="none"/>
 <path d="M198 92 L208 100 L198 108 Z" fill="#19e6d6"/>
 <circle cx="120" cy="100" r="6" fill="#ffcc33">
  <animate attributeName="cx" values="120;196;196;120" keyTimes="0;.45;.8;1" dur="4.5s" repeatCount="indefinite"/>
  <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.75;.8;1" dur="4.5s" repeatCount="indefinite"/>
 </circle>
 <text x="160" y="40" text-anchor="middle" font-size="14" font-weight="600" fill="#19e6d6">A provoca B</text>
</svg>`;
```
Este ejemplo está probado: se ve dentro de una lección en móvil y PC. Muestra dos cajas y un punto amarillo que va de la causa al efecto, en bucle.

Después de añadir animaciones, ejecuta `python build-offline.py`.

---

## 5. Recompensas

### Experiencia (XP)
Cada día suma (función `dayXP` en `index.html`):

| Acción | XP |
|---|---|
| Cada respuesta | 2 |
| Cada acierto | 3 más |
| Cada minuto de estudio | 1 (hasta 240 al día) |
| Cada bloque del plan hecho | 10 |
| Cada sesión guiada completa | 25 |
| Rachas de aciertos seguidos | 2 por acierto de la racha (hasta 30) |
| Cofre del día (al completar las misiones del día) | 30, 60, 100 o 250 al azar |

- **Nivel:** el nivel 2 pide 100 XP, y cada nivel siguiente pide un 15 % más (`lvlOf`).
- **Racha de días:** un día cuenta si estudias 20 minutos, respondes 15 preguntas o haces 2 bloques.

### Rangos por tema
Cada tema tiene puntos (de 0 a 3000) según tu dominio. Los rangos van de Bronce a Plata, Oro, Platino, Diamante y PRO (`RTIERS` y `rankOf`).

### Animaciones de premio
Al aprobar un test sale una animación de «destruir el examen».
- Hay 10 en `celebrate.js`.
- Las 2 primeras están desde el principio y se desbloquea una cada 50 XP, hasta 400 XP (`ANIM_REWARDS` en `index.html`).
- Durante los tests cae nieve de fondo.

### Medallas
Hay medallas por asignatura según cómo respondes las preguntas difíciles (`medalHard`).

### Cambiar las recompensas
- **Umbrales de las animaciones:** el campo `xp` de cada fila de `ANIM_REWARDS`.
- **XP por acción:** los números de `dayXP`.

Si cambias la XP, cambian el nivel y los desbloqueos de todos. Hazlo antes de empezar a estudiar, no a mitad de curso.
