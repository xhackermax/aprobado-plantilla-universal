import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN') or None,args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
 c=b.new_context(viewport={'width':390,'height':844},accept_downloads=True)
 pg=c.new_page();err=[];pg.on('pageerror',lambda e:err.append(str(e)))
 pg.goto('http://127.0.0.1:8765/');pg.evaluate('navigator.serviceWorker.ready');pg.wait_for_timeout(1000)
 pg.locator('[data-tab="progreso"]').click();pg.locator('#offlinePack').click()
 pg.wait_for_function('document.querySelector("#offlineStatus")?.textContent.includes("offline guardados")',timeout=120000)
 print('CACHE',pg.locator('#offlineStatus').inner_text(),pg.evaluate('caches.keys()'))
 c.set_offline(True);pg.reload();pg.wait_for_timeout(500);print('OFFLINE',pg.locator('#main').inner_text()[:100]);assert 'ASPECTO' in pg.locator('#main').inner_text()
 pg.locator('[data-act="bkExport"]').first.scroll_into_view_if_needed()
 with pg.expect_download() as dl:pg.locator('[data-act="bkExport"]').first.click()
 print('BACKUP', dl.value.suggested_filename)
 r=pg.evaluate('''async()=>{const r=await fetch("media/rain-long-v2-suave.mp3",{headers:{Range:"bytes=0-1023"}});return {status:r.status,len:(await r.arrayBuffer()).byteLength}}''')
 print('AUDIO range',r);assert r=={'status':206,'len':1024}
 # rendered media button playback actual
 pg.locator("#rainOpen").click()
 pg.wait_for_function("window.RAIN?.current?.playing && window.RAIN.current.time > 0.4",timeout=12000)
 pg.wait_for_function("document.body.dataset.musicWallpaper",timeout=12000)
 print("RAIN",pg.evaluate("window.RAIN.current"),pg.evaluate("document.body.dataset.musicWallpaperProfile"))
 print('ERRORS',err);assert not err,err
 b.close()
