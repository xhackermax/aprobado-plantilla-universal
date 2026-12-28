"""Cadena del lector de principio a fin, sin voces reales y sin tocar public/:
curso sintético → extraer-textos.cjs → «salida» falsa (tonos MP3 con ffmpeg) →
registrar-voces.py → la app lee con la voz A y la B, y «Leer desde aquí» funciona.
Necesita: node + playwright (npm), ffmpeg y Python playwright."""
import json, os, shutil, subprocess, sys, tempfile, threading, http.server, datetime
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
tmp = Path(tempfile.mkdtemp())
repo = tmp / "repo"
shutil.copytree(root, repo, ignore=shutil.ignore_patterns(".git", "media"))
shutil.copytree(root / "public/media", repo / "public/media")  # rain.js los referencia
app = repo / "public"
day = (datetime.date.today() + datetime.timedelta(days=20)).isoformat()
(app / "data/subjects.json").write_text(json.dumps([dict(id="logic", name="Curso de prueba", short="Prueba", exam=day + "T15:00", end="16:00", color="#19e6d6", topics=[{"id": "t1", "n": "Tema sintético", "count": 2}])]))
(app / "data/logic.json").write_text(json.dumps([dict(id=f"logic-q{i}", t="t1", q=f"¿Cuánto es {i} más 1?", o=[str(i + 1), str(i + 2), str(i + 3)], a=0, e="Se suma una unidad.", d=1, src="Sintético", hints=["a", "b", "c"]) for i in range(2)]))
(app / "lessons/logic.json").write_text(json.dumps({"t1": {"intro": "El siguiente entero se obtiene al sumar una unidad.", "secs": [{"h": "Sumas", "html": "<p>Al aumentar un entero en una unidad avanzamos una posición. Restar una unidad da el número anterior.</p>"}], "exam": ["La posición siguiente."]}}))

env = dict(os.environ, NODE_PATH=os.environ.get("NODE_PATH", "") + ":/opt/node22/lib/node_modules")
textos = repo / "tools/lector/textos-lecciones.json"
r = subprocess.run(["node", str(repo / "tools/lector/extraer-textos.cjs"), str(app), str(textos)], capture_output=True, text=True, env=env, timeout=180)
print(r.stdout.strip()[-400:], r.stderr.strip()[-400:])
data = json.loads(textos.read_text())
assert "logic-t1" in data and data["logic-t1"][0], data
parts = data["logic-t1"][0]
print("PARTES", [p["part"] for p in parts])

# «salida» como la deja el cuaderno: un MP3 por voz + ficha con cues (1 s por parte)
salida = tmp / "salida"; salida.mkdir()
for voz, f in (("A", 330), ("B", 520)):
    key = f"logic-t1-{voz}"; name = f"{key}-v1.mp3"; secs = len(parts) + 1
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", f"sine=frequency={f}:duration={secs}", "-ac", "1", "-ar", "22050", "-b:a", "48k", str(salida / name)], check=True)
    cues = {p["part"]: [[0, i * 1000]] for i, p in enumerate(parts)}
    (salida / f"{key}.ficha.json").write_text(json.dumps({"key": key, "segments": [{"file": name, "cues": cues}], "subido": False}))
r = subprocess.run([sys.executable, str(repo / "tools/lector/registrar-voces.py"), str(salida)], capture_output=True, text=True)
print(r.stdout.strip(), r.stderr.strip()); assert r.returncode == 0
r = subprocess.run([sys.executable, str(repo / "build-offline.py")], capture_output=True, text=True); assert r.returncode == 0, r.stderr
assert (app / "audio/logic-t1-A-v1.mp3").exists() and "logic-t1-B" in (app / "audio/reader-r14.js").read_text()

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
handler = lambda *a, **kw: Quiet(*a, directory=str(app), **kw)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler); threading.Thread(target=srv.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_BIN") or None, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        pg = b.new_context(viewport={"width": 390, "height": 844}).new_page(); err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.goto(f"http://127.0.0.1:{srv.server_port}/"); pg.wait_for_timeout(1200)
        pg.locator('[data-tab="temario"]').click(); pg.wait_for_timeout(150)
        pg.locator('[data-act="lesson"]').first.click(); pg.wait_for_timeout(400)
        sheet = pg.locator("#sheetRoot").inner_text()
        print("LECCIÓN", sheet[:160].replace("\n", " | "))
        pg.locator('[data-act="readStart"]').click()
        pg.wait_for_function("()=>(document.querySelector('[data-read-status]')?.textContent||'').includes('Leyendo')", timeout=15000)
        pg.wait_for_timeout(1500)
        print("VOZ A:", pg.locator('[data-read-status]').first.inner_text(), "· línea:", pg.locator('.read-follow, [data-read-follow], .read-current').count())
        pg.locator('select[data-study-voice]').first.select_option('1'); pg.wait_for_timeout(300)
        pg.locator('[data-act="readStart"]').click()
        with pg.expect_request(lambda r: "logic-t1-B-v1.mp3" in r.url, timeout=15000): pass
        pg.wait_for_function("()=>(document.querySelector('[data-read-status]')?.textContent||'').includes('Leyendo')", timeout=15000)
        print("VOZ B:", pg.locator('[data-read-status]').first.inner_text())
        print("ERRORES", err); assert not err, err
        b.close()
finally:
    srv.shutdown(); shutil.rmtree(tmp, ignore_errors=True)
print("PASS lector")
