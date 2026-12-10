#!/usr/bin/env python3
"""Check every static snapshot in Chromium, plus original HTTP routes and UI."""
import asyncio,json,os,re,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from playwright.async_api import async_playwright
from capture_source import browser_executable
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('CLONE_OUT',str(ROOT/'.clone-work/full-site-stage')))
CONFIG=json.loads((ROOT/'config/full-site.json').read_text())
ONLY=set(json.loads(os.environ.get('CLONE_ONLY','[]')))
if ONLY:CONFIG=[x for x in CONFIG if x['path'] in ONLY]
async def main():
 host_root=ROOT/'.clone-work/verification-http';host_root.mkdir(parents=True,exist_ok=True)
 link=host_root/'altegrosky'
 if link.is_symlink():link.unlink()
 link.symlink_to(OUT,target_is_directory=True)
 class Handler(SimpleHTTPRequestHandler):
  def log_message(self,*args):pass
 server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(host_root)))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 base='http://127.0.0.1:'+str(server.server_port)+'/altegrosky'
 report={'mode':'file:// with network blocked','pages':[],'http':[],'interactions':{}}
 if ONLY and (ROOT/'verification/full-browser.json').exists():
  previous=json.loads((ROOT/'verification/full-browser.json').read_text())
  report['pages']=[x for x in previous['pages'] if x['path'] not in ONLY]
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path=browser_executable(),headless=True,args=['--no-sandbox'])
  context=await browser.new_context(viewport={'width':1440,'height':1000},offline=True)
  semaphore=asyncio.Semaphore(4)
  async def check(item):
   async with semaphore:
    page=await context.new_page();missing=[];errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('requestfailed',lambda r:missing.append(r.url) if r.url.startswith('file:') else None)
    try:
     await page.goto((OUT/item['file']).as_uri(),wait_until='load',timeout=25000)
     await page.wait_for_timeout(250)
     await page.evaluate('async()=>{await document.fonts.ready; document.querySelectorAll("img[loading]").forEach(i=>i.loading="eager")}')
     row=await page.evaluate('''()=>({robots:[...document.querySelectorAll('meta[name=robots]')].map(e=>e.content),h1:[...document.querySelectorAll('h1')].map(e=>e.innerText),broken:[...document.images].filter(e=>!e.complete||!e.naturalWidth).map(e=>({src:e.getAttribute('src'),visible:!!(e.getBoundingClientRect().width&&e.getBoundingClientRect().height)})),videos:document.querySelectorAll('video').length})''')
     report['pages'].append({'path':item['path'],'file':item['file'],'missing':missing,'errors':errors,**row})
    except Exception as e:report['pages'].append({'path':item['path'],'file':item['file'],'exception':str(e)})
    await page.close()
    if len(report['pages'])%40==0:print('BROWSER',len(report['pages']),flush=True)
  await asyncio.gather(*(check(item) for item in CONFIG))
  (ROOT/'verification/full-browser.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
  print('ALL PAGES CHECKED',flush=True)
  # Mobile and desktop interactions use representative original templates.
  page=await context.new_page()
  await page.goto((OUT/'index.html').as_uri());await page.wait_for_timeout(750)
  report['interactions']['sliders']=await page.evaluate("()=>[...document.querySelectorAll('.swiper-container')].map(e=>({slides:e.querySelectorAll('.swiper-slide').length,initialized:!!e.swiper,changes:e.swiper?(()=>{let b=e.swiper.activeIndex;e.swiper.slideNext();return b!==e.swiper.activeIndex})():false}))")
  await page.set_viewport_size({'width':390,'height':844});await page.reload();await page.wait_for_timeout(700)
  await page.locator('[data-mobile-menu-opener]').first.click()
  report['interactions']['mobile_menu']=await page.locator('[data-mobile-menu]').evaluate("e=>({open:e.classList.contains('open'),submenus:e.querySelectorAll('.lvl2').length})")
  await page.goto((OUT/'faq/index.html').as_uri());await page.wait_for_timeout(600)
  await page.evaluate('async()=>{for(let y=0;y<document.body.scrollHeight;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,40));}scrollTo(0,0)}');await page.wait_for_timeout(600)
  q=page.locator('.faq-list__question').first;await q.click();await page.wait_for_timeout(650)
  report['interactions']['faq']=await q.evaluate("q=>({expanded:q.getAttribute('aria-expanded'),answerHeight:q.nextElementSibling.getBoundingClientRect().height})")
  await page.goto((OUT/'kp-request/index.html').as_uri());await page.wait_for_timeout(500)
  report['interactions']['forms']=await page.evaluate("()=>{let f=document.forms[0];f.submit();return f.querySelector('.offline-form-notice')?.textContent}")
  await page.goto((OUT/'contacts/index.html').as_uri());await page.wait_for_timeout(700)
  report['interactions']['map']=await page.evaluate("()=>[...document.querySelectorAll('.offline-map-wrapper')].map(w=>({mapHeight:w.querySelector('[data-map-container]').clientHeight,fallbackHeight:w.querySelector('.offline-map-fallback').clientHeight,visible:!w.querySelector('.offline-map-fallback').hidden}))")
  await context.close()
  http=await browser.new_context(viewport={'width':1440,'height':1000})
  await http.route(re.compile(r'^https?://(?!127\.0\.0\.1:)'),lambda r:r.abort())
  page=await http.new_page()
  for path in ['/','/media/','/services/sputnikovyi-internet/','/media/novosti/?PAGEN_1=2']:
   await page.goto(base+path);await page.wait_for_timeout(650)
   report['http'].append({'requested':path,'url':page.url,'robots':await page.locator('meta[name=robots]').get_attribute('content'),'source':await page.locator('body').get_attribute('data-source-url')})
  # file:// links must choose explicit index.html rather than directory listing.
  await page.goto((OUT/'index.html').as_uri());await page.wait_for_timeout(400)
  anchor=page.locator('a[data-source-route="/media/"]').first
  await anchor.evaluate('a=>a.click()');await page.wait_for_timeout(400)
  report['interactions']['file_navigation']=page.url
  await browser.close()
 server.shutdown()
 report['pages'].sort(key=lambda r:r['path'])
 bad=[r for r in report['pages'] if r.get('exception') or r.get('missing') or r.get('errors') or r.get('robots')!=['noindex, nofollow'] or r.get('videos') or any(i['visible'] for i in r.get('broken',[]))]
 report['failures']=bad
 (ROOT/'verification/full-browser.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 print('DONE',len(report['pages']),'failures',len(bad),flush=True)
 for r in bad[:15]:print(json.dumps(r,ensure_ascii=False),flush=True)
if __name__=='__main__':asyncio.run(main())
