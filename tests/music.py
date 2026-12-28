"""Canciones extra (public/media/music/) e importadas desde el dispositivo.
Trabaja sobre una copia temporal de public/: no deja archivos en la plantilla."""
import os,shutil,subprocess,sys,tempfile,time,wave,struct,math
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
tmp=Path(tempfile.mkdtemp());app=tmp/'public';shutil.copytree(root/'public',app)
def tone(path,secs=6,f=330):
    with wave.open(str(path),'wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(22050)
        w.writeframes(b''.join(struct.pack('<h',int(8000*math.sin(2*math.pi*f*i/22050))) for i in range(22050*secs)))
tone(app/'media'/'music'/'tokyo-rain-lofi-00.wav')   # sin datos en canciones.json → nombre del archivo
shutil.copy(root/'build-offline.py',tmp/'build-offline.py')
print(subprocess.run([sys.executable,str(tmp/'build-offline.py')],capture_output=True,text=True).stdout.strip())
mine=tmp/'Mi cancion.wav';tone(mine,4,440)
srv=subprocess.Popen([sys.executable,'-m','http.server','8766','--bind','127.0.0.1','--directory',str(app)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN') or None,args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
  c=b.new_context(viewport={'width':390,'height':844});pg=c.new_page();errors=[]
  pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.goto('http://127.0.0.1:8766/');pg.wait_for_function('window.RAIN');pg.wait_for_timeout(500)
  tr=pg.evaluate('RAIN.tracks');print('PISTAS',[t['name'] for t in tr])
  assert len(tr)==5 and tr[4]['url']=='media/music/tokyo-rain-lofi-00.wav',tr
  # abrir lista (pulsación larga) y añadir una canción del dispositivo
  pg.evaluate('document.querySelector("#rainOpen").dispatchEvent(new MouseEvent("contextmenu",{bubbles:true}))')
  pg.wait_for_selector('.rain-pop:not([hidden])')
  pg.set_input_files('[data-rain=file]',str(mine))
  pg.wait_for_function('RAIN.tracks.length===6',timeout=10000)
  print('IMPORTADA',pg.evaluate('RAIN.tracks[5]'),pg.locator('.rain-mine-st').inner_text())
  # tocar la canción de media/music y luego la importada
  pg.locator('[data-rt="4"]').click();pg.wait_for_function('RAIN.current.playing&&RAIN.current.id.startsWith("music-")&&RAIN.current.time>0.3',timeout=12000)
  print('SUENA',pg.evaluate('RAIN.current.id'))
  pg.locator('[data-rt="5"]').click();pg.wait_for_function('RAIN.current.id.startsWith("mine-")&&RAIN.current.time>0.3',timeout=15000)
  print('SUENA',pg.evaluate('RAIN.current.id'))
  pg.evaluate('RAIN.pause()')
  # persiste tras recargar y sin conexión
  pg.reload();pg.wait_for_function('RAIN.tracks.length===6',timeout=10000)
  c.set_offline(True);pg.reload();pg.wait_for_function('window.RAIN&&RAIN.tracks.length===6',timeout=10000)
  pg.evaluate('document.querySelector("#rainOpen").dispatchEvent(new MouseEvent("contextmenu",{bubbles:true}))')
  pg.locator('[data-rt="5"]').click();pg.wait_for_function('RAIN.current.id.startsWith("mine-")&&RAIN.current.playing&&RAIN.current.time>0.3',timeout=15000)
  print('SIN CONEXIÓN suena',pg.evaluate('RAIN.current.id'))
  c.set_offline(False)
  # quitarla
  print('POP',pg.evaluate('document.querySelector(".rain-pop").hidden'),pg.locator('[data-rdel]').count())
  pg.locator('[data-rdel]').click();pg.wait_for_timeout(1500);print('TRAS QUITAR',len(pg.evaluate('RAIN.tracks')),pg.locator('.rain-mine-st').inner_text(),errors)
  pg.wait_for_function('RAIN.tracks.length===5',timeout=5000)
  pg.reload();pg.wait_for_function('window.RAIN');pg.wait_for_timeout(800)
  assert len(pg.evaluate('RAIN.tracks'))==5
  print('QUITADA; ERRORS',errors);assert not errors,errors
  b.close()
finally:
 srv.terminate();shutil.rmtree(tmp,ignore_errors=True)
print('PASS música')
