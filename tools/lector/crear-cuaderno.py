"""Genera el cuaderno de Google Colab que crea las voces del lector.

Uso:  python3 tools/lector/crear-cuaderno.py   → escribe tools/lector/Lector_Aprobado.ipynb.
El cuaderno lee textos-lecciones.json (de extraer-textos.cjs), sintetiza cada tema
frase a frase, mide dónde empieza cada frase (cues) y deja en la carpeta «salida» de Drive:
  <asig>-<tema>-A-<versión>.mp3, ...-B-....mp3, reader-r14.js y reader-r14-manifest.json.
Después: python3 tools/lector/registrar-voces.py <carpeta salida>  (los copia a public/audio/)
o, si se suben a un bucket (SUPABASE_KEY), basta copiar reader-r14.js y poner readerBase en config.js.
"""
import json, os

cells = []
def md(s): cells.append({"cell_type": "markdown", "metadata": {}, "source": s.strip()})
def code(s): cells.append({"cell_type": "code", "metadata": {}, "execution_count": None, "outputs": [], "source": s.strip()})

md("""
# 🔊 Voces del lector · Aprobado (plantilla)

Convierte las lecciones de la app en audio con la línea que sigue la lectura y «Leer desde aquí».

**Antes de empezar (una vez)**
1. Sube a una carpeta de tu Drive (por defecto `Aprobado - Lector`): `textos-lecciones.json` (sale de `tools/lector/extraer-textos.cjs`) y `pronunciation.py`.
   Si quieres clonar una voz, añade también `muestra-A.wav` (y `muestra-B.wav` para la segunda voz): 20–60 s de voz limpia, sin música.
2. Si vas a clonar voz: **Entorno de ejecución → Cambiar tipo de entorno → GPU T4**. Con Piper (voces libres, sin muestra) basta la CPU.
3. (Opcional) Para subir los audios a tu bucket: icono 🔑 (Secretos) → `SUPABASE_KEY` = clave **service_role** de tu proyecto **nuevo** de Supabase (solo en los secretos de Colab, nunca en el repo ni en config.js).
   Sin ella, todo se queda en la carpeta `salida` de Drive: descárgala y ejecuta `python3 tools/lector/registrar-voces.py salida` en tu PC (versión offline, audios dentro de `public/audio/`).
4. Usa solo voces con licencia o tu propia voz; no clones a terceros sin permiso (AGENTS.md §1.7).

**Cada vez:** Entorno de ejecución → Ejecutar todo. Retoma solo donde lo dejó.
""")
code(r'''
#@title 1 · Ajustes
CARPETA = "/content/drive/MyDrive/Aprobado - Lector"  #@param {type:"string"}
SUPABASE_URL = ""   #@param {type:"string"}
BUCKET = "study-reader"  #@param {type:"string"}
MOTOR = "piper"      #@param ["piper", "xtts", "voxcpm"]
PIPER_VOZ = "es_ES-sharvard-medium"  #@param {type:"string"}
VOCES = ["A", "B"]   # A = primera voz del selector, B = segunda. Quita "B" si solo quieres una.
ASIGNATURAS = []     # vacío = todas las de textos-lecciones.json; o p. ej. ["historia", "biologia"]
VERSION = "v1"       # cámbialo si regeneras todo (los archivos nuevos no pisan a los viejos)
''')
code(r'''
#@title 2 · Drive e instalación
from google.colab import drive
drive.mount("/content/drive")
import os, subprocess, sys, json, time, re, hashlib
assert os.path.isdir(CARPETA), f"No encuentro {CARPETA} en tu Drive"
for f in ["textos-lecciones.json", "pronunciation.py"]:
    assert os.path.exists(f"{CARPETA}/{f}"), f"Falta {f} en la carpeta"
subprocess.run([sys.executable, "-m", "pip", "install", "-q", "soundfile", "requests"], check=True)
SALIDA = f"{CARPETA}/salida"; CACHE = f"{SALIDA}/trozos"; os.makedirs(CACHE, exist_ok=True)
sys.path.insert(0, CARPETA)
from pronunciation import spoken
import numpy as np, soundfile as sf
textos = json.load(open(f"{CARPETA}/textos-lecciones.json"))
claves = [k for k in textos if not ASIGNATURAS or k.split("-")[0] in ASIGNATURAS]
print(len(claves), "temas:", ", ".join(claves))
''')
code(r'''
#@title 3 · Cargar el motor de voz y escuchar una prueba
import IPython.display as ipd
PRUEBA = "Esta es la voz del lector. Selecciona una frase de la lección para leer desde ahí."

def cargar_piper():
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "piper-tts"], check=True)
    subprocess.run([sys.executable, "-m", "piper.download_voices", "--download-dir", "/content/voces", PIPER_VOZ], check=True)
    from piper import PiperVoice, SynthesisConfig
    v = PiperVoice.load(f"/content/voces/{PIPER_VOZ}.onnx")
    ids = v.config.speaker_id_map or {}
    # Sharvard tiene un hablante M y otro F: A = M, B = F. Otras voces: A = 0, B = 1 (si existe).
    spk = {"A": ids.get("M", 0) if ids else None, "B": ids.get("F", 1 if len(ids) > 1 else None) if ids else None}
    def tts(t, voz):
        chunks = list(v.synthesize(t, syn_config=SynthesisConfig(speaker_id=spk.get(voz))))
        return np.concatenate([c.audio_int16_array for c in chunks]).astype(np.float32) / 32768, v.config.sample_rate
    return tts

def muestra(voz):
    p = f"{CARPETA}/muestra-{voz}.wav"
    assert os.path.exists(p), f"Para clonar la voz {voz} falta muestra-{voz}.wav"
    return p

def cargar_xtts():
    os.environ["COQUI_TOS_AGREED"] = "1"   # licencia CPML: uso no comercial
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "coqui-tts"], check=True)
    from TTS.api import TTS
    m = TTS("tts_models/multilingual/multi-dataset/xtts_v2").to("cuda")
    return lambda t, voz: (np.asarray(m.tts(text=t, speaker_wav=muestra(voz), language="es"), dtype=np.float32), 24000)

def cargar_voxcpm():
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "voxcpm", "faster-whisper"], check=True)
    from voxcpm import VoxCPM
    from faster_whisper import WhisperModel
    w = WhisperModel("small", device="cuda", compute_type="float16"); ref = {}
    for voz in VOCES:
        segs = list(w.transcribe(muestra(voz), language="es", vad_filter=True)[0])
        ref[voz] = " ".join(s.text.strip() for s in segs)
    m = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False); sr = m.tts_model.sample_rate
    return lambda t, voz: (np.asarray(m.generate(text=t, prompt_wav_path=muestra(voz), prompt_text=ref[voz]), dtype=np.float32), sr)

tts = {"piper": cargar_piper, "xtts": cargar_xtts, "voxcpm": cargar_voxcpm}[MOTOR]()
for voz in VOCES:
    wav, sr = tts(PRUEBA, voz); print("Voz", voz); ipd.display(ipd.Audio(wav, rate=sr))
palabras = sum(len(re.findall(r"[^\W_]+", p["text"])) for k in claves for s in textos[k] for p in s)
print(f"~{palabras/150/60:.1f} h de audio por voz")
''')
code(r'''
#@title 4 · Generar y publicar (déjalo funcionando; retoma solo)
import requests, torch
from google.colab import userdata
WORD = re.compile(r"[^\W_]+")
try: KEY = userdata.get("SUPABASE_KEY")
except Exception: KEY = None
if not (KEY and SUPABASE_URL): print("⚠️ Sin SUPABASE_URL o SUPABASE_KEY: todo se queda en la carpeta salida para subirlo a mano.")

def frases(texto):
    """Trozos de hasta ~260 caracteres con el índice de su primera palabra (como cuenta la app)."""
    out, w = [], 0
    for f in re.split(r"(?<=[.!?;:])\s+", texto):
        trozos = [f]
        if len(f) > 260:
            trozos, cur = [], ""
            for p in re.split(r"(?<=,)\s+", f):
                if cur and len(cur) + len(p) > 260: trozos.append(cur); cur = p
                else: cur = (cur + " " + p).strip()
            if cur: trozos.append(cur)
        for t in trozos:
            n = len(WORD.findall(t))
            if n: out.append((w, t)); w += n
    return out

def a22k(wav, sr):
    if sr == 22050: return wav
    import torchaudio
    return torchaudio.functional.resample(torch.from_numpy(wav), sr, 22050).numpy()

def subir(ruta, nombre, tipo, cache="31536000"):
    if not (KEY and SUPABASE_URL): return False
    with open(ruta, "rb") as fh:
        r = requests.post(f"{SUPABASE_URL.rstrip('/')}/storage/v1/object/{BUCKET}/{nombre}", data=fh, timeout=600,
            headers={"Authorization": f"Bearer {KEY}", "apikey": KEY, "x-upsert": "true", "Content-Type": tipo, "cache-control": f"max-age={cache}"})
    if r.status_code >= 300: print("  error al subir", nombre, r.status_code, r.text[:200]); return False
    return True

def publicar_manifiesto():
    """reader-r14.js (lo que lee la app) + reader-r14-manifest.json (sha256, bytes) en la carpeta salida."""
    tracks, items = {}, []
    for f in sorted(os.listdir(SALIDA)):
        if f.endswith(".ficha.json"):
            d = json.load(open(f"{SALIDA}/{f}"))
            tracks[d["key"]] = d["segments"]
            for sgm in d["segments"]:
                b = open(f"{SALIDA}/{sgm['file']}", "rb").read()
                items.append({"key": d["key"], "file": sgm["file"], "bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()})
    open(f"{SALIDA}/reader-r14.js", "w").write("/* Generado por el cuaderno del lector (" + MOTOR + ", " + VERSION + "). */\nwindow.READ_R14=" + json.dumps(tracks, ensure_ascii=False) + ";\n")
    json.dump({"version": VERSION, "motor": MOTOR, "updated": time.strftime("%Y-%m-%d %H:%M"), "tracks": items},
              open(f"{SALIDA}/reader-r14-manifest.json", "w"), ensure_ascii=False, indent=1)
    print(f"📄 reader-r14.js actualizado: {len(tracks)} pistas")

PAUSA_FRASE, PAUSA_PARTE = .22, .45
for voz in VOCES:
    for clave in claves:
        key = f"{clave}-{voz}"; ficha = f"{SALIDA}/{key}.ficha.json"
        if os.path.exists(ficha) and (json.load(open(ficha)).get("subido") or not KEY): continue
        t0 = time.time(); print("▶", key); segments = []
        for si, seg in enumerate(textos[clave]):
            nombre = f"{key}-{VERSION}" + (f"-s{si+1}" if len(textos[clave]) > 1 else "") + ".mp3"; mp3 = f"{SALIDA}/{nombre}"
            if not os.path.exists(mp3 + ".cues.json"):
                pista, cues, ms = [], {}, 0.0
                for pi, parte in enumerate(seg):
                    h = hashlib.sha1((MOTOR + voz + parte["text"]).encode()).hexdigest()[:10]
                    cf = f"{CACHE}/{key}-{VERSION}-{si}-{pi}-{h}.flac"; cj = cf[:-5] + ".json"
                    if os.path.exists(cj):
                        trozos = json.load(open(cj)); audio, _ = sf.read(cf, dtype="float32")
                    else:
                        audio, trozos, pos = [], [], 0.0
                        for w0, t in frases(parte["text"]):
                            wav, sr = tts(spoken(t, parte["text"]), voz); wav = a22k(wav, sr)
                            trozos.append([w0, round(pos * 1000)]); audio += [wav, np.zeros(int(22050 * PAUSA_FRASE), np.float32)]
                            pos += len(wav) / 22050 + PAUSA_FRASE
                        audio = np.concatenate(audio) if audio else np.zeros(2205, np.float32)
                        sf.write(cf, audio, 22050); json.dump(trozos, open(cj, "w"))
                    cues[parte["part"]] = [[w, round(ms + t)] for w, t in trozos]
                    pista += [audio, np.zeros(int(22050 * PAUSA_PARTE), np.float32)]
                    ms += (len(audio) / 22050 + PAUSA_PARTE) * 1000
                full = np.concatenate(pista); full = full / (np.abs(full).max() or 1) * 0.89
                sf.write("/content/tmp.wav", full, 22050)
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", "/content/tmp.wav", "-ac", "1", "-ar", "22050", "-b:a", "48k", mp3], check=True)
                json.dump(cues, open(mp3 + ".cues.json", "w"))
            segments.append({"file": nombre, "cues": json.load(open(mp3 + ".cues.json"))})
        subido = all(subir(f"{SALIDA}/{s['file']}", s["file"], "audio/mpeg") for s in segments) if KEY and SUPABASE_URL else False
        json.dump({"key": key, "segments": segments, "subido": subido}, open(ficha, "w"), ensure_ascii=False)
        print(f"  ✓ {key} en {(time.time()-t0)/60:.1f} min" + (" · subido" if subido else ""))
        publicar_manifiesto()
print("🎉 Terminado")
''')
md("""
**Llevarlo a la app**
- *Offline / dentro de la web (recomendado):* descarga la carpeta `salida` y en tu PC ejecuta `python3 tools/lector/registrar-voces.py salida`. Copia los MP3 y `reader-r14.js` a `public/audio/` y regenera el Service Worker (`build-offline.py`).
- *Online desde un bucket:* si subiste los MP3 (SUPABASE_KEY), copia `salida/reader-r14.js` a `public/audio/` y pon en `config.js` → `readerBase` la URL pública del bucket (acabada en `/`).
Luego abre una lección, pulsa 🔊 y comprueba la lista de AGENTS.md §4 (Reader).

**Si cambias una lección**, vuelve a ejecutar `extraer-textos.cjs`, sube el nuevo `textos-lecciones.json`, borra de `salida` las fichas (`*.ficha.json`) y los `.mp3.cues.json` de esos temas, y ejecuta otra vez (o sube `VERSION`).
""")
nb = {"cells": cells, "metadata": {"accelerator": "GPU", "colab": {"provenance": [], "gpuType": "T4"},
      "kernelspec": {"name": "python3", "display_name": "Python 3"}, "language_info": {"name": "python"}},
      "nbformat": 4, "nbformat_minor": 0}
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "Lector_Aprobado.ipynb")
json.dump(nb, open(out, "w"), ensure_ascii=False, indent=1)
print("escrito", out)
