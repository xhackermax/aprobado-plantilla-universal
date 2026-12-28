import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN') or None,args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
 for width,height in [(1366,768),(390,844),(820,1180)]:
  c=b.new_context(viewport={'width':width,'height':height})
  pg=c.new_page(); errors=[]; extern=[]
  pg.on('pageerror',lambda e: errors.append(str(e)))
  pg.on('request',lambda r: extern.append(r.url) if not r.url.startswith(('http://127.0.0.1:8765','blob:','data:')) else None)
  pg.goto('http://127.0.0.1:8765/');pg.wait_for_timeout(800)
  print(width,'startup',pg.locator('#main').inner_text()[:180],errors,extern)
  for tab in ['plan','test','temario','fallos','progreso','hoy']:
   pg.locator(f'[data-tab="{tab}"]').click();pg.wait_for_timeout(100)
   print(tab,pg.locator('#main').inner_text()[:65])
  print('errors',errors)
  pg.screenshot(path=f'/tmp/template-{width}.png')
  assert not errors,errors
  assert not extern,extern
  c.close()
 b.close()
