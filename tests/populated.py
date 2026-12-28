import os
from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile,shutil,json,datetime,threading,http.server,os
root=(Path(__file__).resolve().parents[1]/'public')
with tempfile.TemporaryDirectory() as d:
 dest=Path(d)/'public';shutil.copytree(root,dest)
 day=(datetime.date.today()+datetime.timedelta(days=12)).isoformat()
 subs=[dict(id='logic',name='Curso de prueba',short='Prueba',exam=day+'T15:00',end='16:00',color='#19e6d6',topics=[{'id':'t1','n':'Tema sintético','count':12}],format=dict(n=10,mins=30,pen=0.25,info='Examen de prueba'))]
 (dest/'data/subjects.json').write_text(json.dumps(subs))
 qs=[dict(id=f'logic-q{i}',t='t1',q=f'¿Qué número se obtiene al sumar {i} y 1?',o=[str(i+1),str(i+2),str(i+3),str(i+4)],a=0,e='Sumar uno produce el entero siguiente.',d=i%3+1,src='Material sintético',hints=['Piensa en el número que sigue.','Cuenta un paso.','Compara las alternativas.'],examSources=['2024']) for i in range(12)]
 (dest/'data/logic.json').write_text(json.dumps(qs))
 (dest/'lessons/logic.json').write_text(json.dumps({'t1':{'intro':'El siguiente entero se obtiene al sumar una unidad.','secs':[{'h':'Sumas','html':'<p>Al aumentar un entero en una unidad, avanzamos una posición en la recta numérica. El número anterior es el que resulta al restar una unidad.</p>'}],'exam':['La posición siguiente.']}}))
 handler=lambda *a,**kw:http.server.SimpleHTTPRequestHandler(*a,directory=str(dest),**kw)
 srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler);threading.Thread(target=srv.serve_forever,daemon=True).start()
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN') or None,args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
  c=b.new_context(viewport={'width':390,'height':844});pg=c.new_page();err=[]
  pg.on('pageerror',lambda e:err.append(str(e)))
  url=f'http://127.0.0.1:{srv.server_port}/'
  pg.goto(url);pg.wait_for_timeout(1200)
  print('HOME',pg.locator('#main').inner_text()[:250],err)
  assert 'CUENTA ATRÁS POR EXAMEN' in pg.locator('#main').inner_text().upper()
  pg.locator('[data-tab="temario"]').click();pg.wait_for_timeout(100)
  print('TEMARIO',pg.locator('#main').inner_text()[:250])
  pg.locator('[data-act="lesson"]').first.click();pg.wait_for_timeout(300)
  print('LESSON',pg.locator('#sheetRoot').inner_text()[:500]);pg.locator('[data-act="readStart"]').click();pg.wait_for_timeout(100)
  print('READ',pg.locator('.toast').last.inner_text())
  assert 'no está configurada' in pg.locator('.toast').last.inner_text()
  pg.locator('[data-act="closeLesson"]').click()
  pg.locator('[data-tab="test"]').click();pg.wait_for_timeout(100)
  print('TEST',pg.locator('#main').inner_text()[:250])
  pg.locator('[data-act="quiz"][data-mode="mix"]').first.click();pg.wait_for_timeout(250)
  print('QUIZ',pg.locator('#sheetRoot').inner_text()[:600])
  assert 'Pedir pista' in pg.locator('#sheetRoot').inner_text()
  assert '50:50' in pg.locator('#sheetRoot').inner_text()
  print('ERRORS',err);assert not err,err
  b.close()
 srv.shutdown()
