#!/usr/bin/env python3
"""Meaningful browser, style-parity, download and routing checks for the media concept."""
import asyncio,functools,json,os,re,threading,zipfile,xml.etree.ElementTree as ET
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from bs4 import BeautifulSoup
from playwright.async_api import async_playwright,expect
from capture_source import browser_executable
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('CLONE_OUT',ROOT/'.clone-work/full-site-stage')).resolve()
SCREEN=ROOT/'.clone-work/media-concept/screenshots';SCREEN.mkdir(parents=True,exist_ok=True)
CONFIG=json.loads((ROOT/'config/media-concept.json').read_text())
ONLY=os.environ.get('MEDIA_INTERACTIONS_ONLY')=='1'
STYLE=['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color','backgroundColor','borderRadius','padding','borderTopWidth','borderTopColor','textTransform']
async def dismiss_cookie(page):
 b=page.get_by_role('button',name='Отклонить',exact=True)
 if await b.count() and await b.first.is_visible():await b.first.click()
async def main():
 class Handler(SimpleHTTPRequestHandler):
  def log_message(self,*args):pass
 host=ROOT/'.clone-work/verification-http';host.mkdir(exist_ok=True)
 link=host/'altegrosky'
 if link.is_symlink():link.unlink()
 link.symlink_to(OUT,target_is_directory=True)
 server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(host)));threading.Thread(target=server.serve_forever,daemon=True).start()
 base=f'http://127.0.0.1:{server.server_port}/altegrosky'
 report=json.loads((ROOT/'verification/media-concept.json').read_text()) if ONLY else {'pages':[],'responsive':[],'style_parity':[],'interactions':{},'files':{},'failures':[]}
 # File-level checks cover every delivered HTML, not only concept pages.
 robots=[]
 for f in OUT.rglob('*.html'):
  s=BeautifulSoup(f.read_text().split('</head>',1)[0]+'</head>','html.parser');meta=s.select('meta[name=robots]')
  if len(meta)!=1 or meta[0].get('content')!='noindex, nofollow':robots.append(str(f.relative_to(OUT)))
 report['files']['html_count']=len(list(OUT.rglob('*.html')));report['files']['robots_failures']=robots
 from pypdf import PdfReader
 pdfs=[]
 for f in sorted((OUT/'media-assets/downloads').glob('*.pdf')):
  reader=PdfReader(f);text='\n'.join(p.extract_text() for p in reader.pages)
  pdfs.append({'file':f.name,'bytes':f.stat().st_size,'pages':len(reader.pages),'text_characters':len(text),'cyrillic':bool(re.search('[А-Яа-я]',text))})
  assert len(text)>800 and re.search('[А-Яа-я]',text),f.name
 report['files']['pdfs']=pdfs
 with zipfile.ZipFile(OUT/'media-assets/downloads/shablon-tz.docx') as z:
  ET.fromstring(z.read('[Content_Types].xml'));doc=ET.fromstring(z.read('word/document.xml'));assert 'Исходные требования' in ''.join(doc.itertext())
 report['files']['editable_docx']=True
 feed=ET.parse(OUT/'media/feed.xml');report['files']['rss_items']=len(feed.findall('./channel/item'));assert report['files']['rss_items']==52
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path=browser_executable(),headless=True,args=['--no-sandbox'])
  context=await browser.new_context(viewport={'width':1440,'height':1000},offline=True)
  sem=asyncio.Semaphore(4)
  async def check(item):
   async with sem:
    page=await context.new_page();errors=[];missing=[]
    page.on('pageerror',lambda e:errors.append(str(e)));page.on('requestfailed',lambda r:missing.append(r.url) if r.url.startswith('file:') else None)
    try:
     await page.goto((OUT/item['file']).as_uri(),wait_until='load');await page.wait_for_timeout(120)
     await page.evaluate('async()=>{await document.fonts.ready;document.querySelectorAll("img[loading]").forEach(i=>i.loading="eager")}');await page.wait_for_timeout(80)
     data=await page.evaluate('''()=>({h1:[...document.querySelectorAll('h1')].map(e=>e.innerText),robots:[...document.querySelectorAll('meta[name=robots]')].map(e=>e.content),broken:[...document.images].filter(e=>e.getBoundingClientRect().width>0&&(!e.complete||!e.naturalWidth)).map(e=>e.src),video:document.querySelectorAll('video').length})''')
     row={'path':item['path'],'errors':errors,'missing':missing,**data};report['pages'].append(row)
     if errors or missing or data['broken'] or data['robots']!=['noindex, nofollow'] or len(data['h1'])!=1 or data['video']:report['failures'].append(row)
    except Exception as e:report['failures'].append({'path':item['path'],'exception':str(e)})
    finally:await page.close()
  if not ONLY:await asyncio.gather(*(check(x) for x in CONFIG['routes']))
  print('Checked concept routes:',len(report['pages']),flush=True)
  page=await context.new_page();await page.goto((OUT/'media/index.html').as_uri());await dismiss_cookie(page)
  # The source/native component styles remain the visual contract.
  contracts=json.loads((ROOT/'config/media-style-reference.json').read_text())['components']
  for contract in ([] if ONLY else contracts):
   await page.goto((OUT/contract['target_file']).as_uri())
   b=await page.locator(contract['target_selector']).first.evaluate('(el,keys)=>{let c=getComputedStyle(el);return Object.fromEntries(keys.map(k=>[k,c[k]]))}',STYLE)
   a=contract['styles'];delta={k:[a[k],b[k]] for k in STYLE if a[k]!=b[k]}
   report['style_parity'].append({'source':contract['source_selector'],'target':contract['target_selector'],'source_styles':a,'target_styles':b,'differences':delta})
   if delta:report['failures'].append({'style':contract['source_selector'],'differences':delta})
  reps=['media/index.html','media/satellite-industry-outlook/index.html','media/shkola-svyazi/index.html','media/biblioteka/index.html','media/podobrat-reshenie/index.html','media/vopros-ekspertu/index.html','service-support/index.html','media/satellite-industry-outlook/kak-vybrat-provaydera-sputnikovogo-interneta-dlya-biznesa/index.html']
  for width in ([] if ONLY else [320,390,768,960,1024,1440]):
   await page.set_viewport_size({'width':width,'height':900})
   for file in reps:
    await page.goto((OUT/file).as_uri());await dismiss_cookie(page);await page.wait_for_timeout(120)
    dimensions=await page.evaluate('''()=>({scroll:document.documentElement.scrollWidth,viewport:innerWidth,overflow:[...document.querySelectorAll('.media-concept input,.media-concept select,.media-concept textarea,.media-card-grid,.media-tile-grid,.media-nav')].filter(e=>{let r=e.getBoundingClientRect();return r.width&&r.right>innerWidth+2}).map(e=>e.className||e.id)})''')
    row={'width':width,'file':file,**dimensions};report['responsive'].append(row)
    if dimensions['scroll']>width+2 or dimensions['overflow']:report['failures'].append(row)
    if width in [390,1440] and file in reps[:4]+reps[-1:]:
     await page.screenshot(path=str(SCREEN/(file.replace('/','_')+f'-{width}.png')),full_page=True)
  await page.set_viewport_size({'width':390,'height':844});await page.goto((OUT/'media/index.html').as_uri());await dismiss_cookie(page)
  await page.locator('[data-mobile-menu-opener]').first.click();report['interactions']['mobile_menu']=await page.locator('[data-mobile-menu]').evaluate('e=>e.classList.contains("open")')
  assert report['interactions']['mobile_menu']
  assert await page.locator('.mobile-menu a[data-source-route="/media/"]').count()>0
  (ROOT/'verification/media-concept.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
  await context.close()
  http=await browser.new_context(viewport={'width':1440,'height':1000},accept_downloads=True)
  await http.route(re.compile(r'^https?://(?!127\.0\.0\.1:)'),lambda r:r.abort())
  page=await http.new_page();await page.goto(base+'/media/satellite-industry-outlook/');await dismiss_cookie(page)
  visible=page.locator('[data-media-item]:visible');assert await visible.count()==12
  await page.locator('[data-media-more]').click();assert await visible.count()==24
  await page.locator('#media-search').fill('провайдера');await page.wait_for_timeout(300);assert await visible.count()>=1
  assert 'q=' in page.url
  await page.reload();assert await page.locator('#media-search').input_value()=='провайдера'
  await page.locator('#media-search').fill('несуществующийзапрос');await page.wait_for_timeout(300);assert await visible.count()==0;assert await page.locator('[data-media-empty]').is_visible()
  await page.locator('[data-media-reset]').click();assert await visible.count()==12
  await page.locator('[name=industry]').select_option('sea');await page.locator('[data-rubric="sectors"]').click();count=await visible.count();assert count>0
  assert await visible.evaluate_all('els=>els.every(e=>e.dataset.industries.split(" ").includes("sea")&&e.dataset.itemRubric==="sectors")')
  report['interactions']['search_filter_pagination']={'initial':12,'after_more':24,'sector_results':count,'url_state':True,'empty_state':True}
  await page.goto(base+'/media/biblioteka/');await page.locator('[name=format]').select_option('Шаблон ТЗ');assert await page.locator('[data-media-item]:visible').count()==1
  async with page.expect_download() as download:await page.locator('[data-media-item]:visible a[download]').click()
  d=await download.value;assert d.suggested_filename=='altegrosky-shablon-tz.pdf';assert not await d.failure()
  report['interactions']['download']=d.suggested_filename
  await page.goto(base+'/media/podobrat-reshenie/');await page.locator('[data-quiz-result]').click();assert not await page.locator('[data-choice-result]').is_visible()
  await page.locator('[name=object]').select_option('sea');await page.locator('[name=region]').fill('Мурманск');await page.locator('[name=need]').select_option(label='Корпоративные приложения и интернет');await page.locator('[name=users]').fill('25');await page.locator('[name=channel]').select_option(label='Основной');await page.locator('[data-quiz-result]').click();assert await page.locator('[data-choice-result]').is_visible();assert 'судне' in await page.locator('[data-choice-title]').inner_text()
  await page.locator('[data-choice-contact]').click();assert '/media/vopros-ekspertu/' in page.url;await expect(page.locator('#expert-task')).to_have_value(re.compile('Мурманск'))
  await page.locator('[data-prepare-request]').click();assert not await page.locator('[data-request-preview]').is_visible()
  await page.locator('[name=name]').fill('Тестовый пользователь');await page.locator('[name=company]').fill('Тестовая компания');await page.locator('[name=email]').fill('test@example.com');await page.locator('[name=consent]').check();await page.locator('[data-prepare-request]').click();assert await page.locator('[data-request-preview]').is_visible();assert (await page.locator('[data-request-mail]').get_attribute('href')).startswith('mailto:store@altegrosky.ru?')
  async with page.expect_download() as download:await page.locator('[data-request-save]').click()
  request_download=await download.value;assert request_download.suggested_filename=='altegrosky-zadacha.txt'
  report['interactions']['chooser_and_request']={'validation':True,'context_passed':True,'mailto_prepared':True,'text_download':True,'automatic_submission':False}
  await page.goto(base+'/media/satellite-industry-outlook/?FILTER_YEAR=2024');assert 'FILTER_YEAR=2024' in page.url;assert await page.locator('meta[name=robots]').get_attribute('content')=='noindex, nofollow'
  report['interactions']['old_archive_route']=page.url
  await page.goto((OUT/'media/satellite-industry-outlook/index.html').as_uri());await page.locator('details').evaluate('e=>e.open=true');await page.locator('a[data-source-route="/media/satellite-industry-outlook/?FILTER_YEAR=2024"]').click();await page.wait_for_url(re.compile(r'index--[a-f0-9]+\.html'))
  report['interactions']['file_archive']=page.url.split('/')[-1]
  await page.goto((OUT/'media/index.html').as_uri());await page.locator('.media-tile-grid a').first.click();await page.wait_for_url(re.compile(r'/media/satellite-industry-outlook/index\.html$'))
  report['interactions']['file_navigation']=True
  await http.close();await browser.close()
 server.shutdown()
 if robots:report['failures'].append({'robots':robots})
 report['pages'].sort(key=lambda x:x['path'])
 (ROOT/'verification/media-concept.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'pages':len(report['pages']),'responsive_checks':len(report['responsive']),'pdfs':len(pdfs),'failures':report['failures']},ensure_ascii=False),flush=True)
 assert not report['failures']
if __name__=='__main__':asyncio.run(main())
