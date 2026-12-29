"""Copia las voces generadas por el cuaderno del lector a la app (versión offline).

Uso (desde la raíz del repo):
    python3 tools/lector/registrar-voces.py <carpeta salida descargada de Drive>

Lee las fichas <clave>.ficha.json de esa carpeta, comprueba que cada MP3 existe y que
sus marcas (cues) son coherentes, copia los MP3 a public/audio/ y escribe
public/audio/reader-r14.js y public/audio/reader-r14-manifest.json.
Después ejecuta:  python3 build-offline.py  (y abre la app para probar el lector).
"""
import hashlib, json, re, shutil, sys
from pathlib import Path

root = Path(__file__).resolve().parents[2]
audio = root / "public" / "audio"
KEY = re.compile(r"^[a-zA-Z0-9_-]+-[A-Za-z0-9_-]+-[AB]$")
FILE = re.compile(r"^[A-Za-z0-9._-]+\.mp3$")


def fallo(msg):
    sys.exit("✗ " + msg)


def main():
    if len(sys.argv) != 2:
        fallo(__doc__.strip())
    salida = Path(sys.argv[1]).expanduser().resolve()
    fichas = sorted(salida.glob("*.ficha.json"))
    if not fichas:
        fallo(f"No hay fichas *.ficha.json en {salida}")
    subjects = {s["id"]: {t["id"] for t in s.get("topics", [])}
                for s in json.loads((root / "public/data/subjects.json").read_text(encoding="utf-8"))}
    tracks, items, avisos = {}, [], []
    for f in fichas:
        d = json.loads(f.read_text(encoding="utf-8"))
        key = d["key"]
        if not KEY.match(key):
            fallo(f"Clave no válida «{key}» (debe ser <asignatura>-<tema>-A|B)")
        sid = key.split("-")[0]
        if sid not in subjects:
            avisos.append(f"{key}: la asignatura «{sid}» no está en subjects.json")
        segs = []
        for s in d["segments"]:
            name = s["file"]
            if not FILE.match(name):
                fallo(f"{key}: nombre de archivo no válido «{name}»")
            mp3 = salida / name
            if not mp3.is_file():
                fallo(f"{key}: falta {name} en {salida}")
            for part, pts in s["cues"].items():
                if not pts or pts[0][0] != 0:
                    avisos.append(f"{key}/{part}: la primera marca no empieza en la palabra 0")
                if any(b[0] <= a[0] or b[1] < a[1] for a, b in zip(pts, pts[1:])):
                    fallo(f"{key}/{part}: marcas desordenadas")
            b = mp3.read_bytes()
            items.append({"key": key, "file": name, "bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()})
            segs.append({"file": name, "cues": s["cues"]})
        tracks[key] = segs
    audio.mkdir(parents=True, exist_ok=True)
    for it in items:
        shutil.copy2(salida / it["file"], audio / it["file"])
    (audio / "reader-r14.js").write_text(
        "/* Generado por tools/lector/registrar-voces.py. Claves <asignatura>-<tema>-A|B; ver docs/LECTOR.md. */\n"
        "window.READ_R14=" + json.dumps(tracks, ensure_ascii=False) + ";\n", encoding="utf-8")
    (audio / "reader-r14-manifest.json").write_text(
        json.dumps({"version": "local", "tracks": items}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    for a in avisos:
        print("⚠️ ", a)
    mb = sum(i["bytes"] for i in items) / 1e6
    print(f"✓ {len(tracks)} pistas, {len(items)} MP3 ({mb:.1f} MB) en public/audio/.")
    print("  Siguiente paso: python3 build-offline.py  y prueba el lector en la app.")


if __name__ == "__main__":
    main()
