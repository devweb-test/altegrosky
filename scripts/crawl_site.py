#!/usr/bin/env python3
"""Inventory every public first-party HTML route from sitemaps and recursive links."""
import concurrent.futures, hashlib, json, re, time
from pathlib import Path
from urllib.parse import urljoin,urlsplit,urlunsplit,parse_qsl,urlencode,unquote
import requests
from bs4 import BeautifulSoup
import build_offline as b
ROOT=b.ROOT
CACHE=ROOT/'.clone-work/full-crawl'
CACHE.mkdir(parents=True,exist_ok=True)
b.CACHE.mkdir(parents=True,exist_ok=True)
SKIP=re.compile(r'^/(?:bitrix|ajax|auth|login|personal|converse|subscribe|search|test|tariff-test|adv)(?:/|$)|^/map/map_google.php|/filter/',re.I)
STATIC=re.compile(r'\.[a-z0-9]{1,6}$',re.I)
QUERY=re.compile(r'^(?:PAGEN_\d+|FILTER_YEAR|year|YEAR|month|MONTH|ELEMENT_ID|SECTION_ID)$')
def normalize(raw,base=b.ORIGIN+'/'):
 try:
  u=urlsplit(urljoin(base,raw.strip()))
  if u.scheme not in ('http','https') or u.hostname not in ('altegrosky.ru','www.altegrosky.ru'):return
  path=unquote(u.path) or '/'
  if SKIP.search(path) or '..' in path.split('/'):return
  ext=Path(path).suffix.lower()
  if ext and ext not in ('.html','.htm','.php'):return
  query=sorted((k,v) for k,v in parse_qsl(u.query) if QUERY.match(k) and len(v)<30)
  return urlunsplit(('https','altegrosky.ru',path,urlencode(query),''))
 except ValueError:return

def load(url):
 key=hashlib.sha256(url.encode()).hexdigest()
 bodyfile=CACHE/key;meta=CACHE/(key+'.json')
 if bodyfile.exists() and meta.exists():return bodyfile.read_bytes(),json.loads(meta.read_text())
 data,info=None,None
 for attempt in range(3):
  try:
   r=requests.get(url,headers={'User-Agent':b.UA},timeout=(12,40))
   info={'url':url,'final_url':r.url,'status':r.status_code,'content_type':r.headers.get('Content-Type',''),'bytes':len(r.content),'sha256':hashlib.sha256(r.content).hexdigest()}
   data=r.content;break
  except Exception:
   if attempt==2:raise
   time.sleep(.5)
 bodyfile.write_bytes(data);meta.write_text(json.dumps(info,ensure_ascii=False))
 if info['status']==200:
  (b.CACHE/key).write_bytes(data);(b.CACHE/(key+'.json')).write_text(json.dumps(info,ensure_ascii=False))
 return data,info

def main():
 import xml.etree.ElementTree as ET
 sitemap_queue=[b.ORIGIN+'/sitemap.xml'];seeds=[b.ORIGIN+'/'];sitemaps=set()
 while sitemap_queue:
  url=sitemap_queue.pop()
  if url in sitemaps:continue
  sitemaps.add(url)
  root=ET.fromstring(requests.get(url,timeout=40).content)
  urls=[e.text for e in root.iter() if e.tag.endswith('loc')]
  if root.tag.endswith('sitemapindex'):sitemap_queue.extend(urls)
  else:seeds.extend(urls)
 (ROOT/'.clone-work/sitemap-urls.json').write_text(json.dumps(sorted(set(seeds)),ensure_ascii=False))
 pending={u for s in seeds if (u:=normalize(s))};seen=set();pages={};fail={};aliases={}
 while pending:
  batch=sorted(pending-seen);pending.clear()
  if not batch:break
  with concurrent.futures.ThreadPoolExecutor(6) as pool:
   jobs={pool.submit(load,u):u for u in batch}
   for f in concurrent.futures.as_completed(jobs):
    url=jobs[f];seen.add(url)
    try:
     body,meta=f.result()
     if meta['status']!=200 or 'html' not in meta['content_type']:
      fail[url]=meta;continue
     target=normalize(meta['final_url'])
     if not target:continue
     if target!=url:aliases[url]=target
     soup=BeautifulSoup(body,'html.parser')
     if not soup.head or not soup.body:fail[url]={**meta,'reason':'No full HTML document'};continue
     title=soup.title.get_text(' ',strip=True) if soup.title else target
     pages[target]={'url':target,'path':target[len(b.ORIGIN):],'title':title,'sha256':meta['sha256'],'bytes':meta['bytes']}
     # Store response under final URL too, to avoid a second request in build.
     if target!=url:
      key=hashlib.sha256(target.encode()).hexdigest()
      (b.CACHE/key).write_bytes(body);(b.CACHE/(key+'.json')).write_text(json.dumps(meta,ensure_ascii=False))
     for a in soup.select('a[href],area[href]'):
      link=normalize(a['href'],target)
      if link and link not in seen:pending.add(link)
    except Exception as e:fail[url]={'error':str(e)}
  print('CRAWL',len(seen),'HTML',len(pages),'pending',len(pending-seen),'failed',len(fail),flush=True)
  (ROOT/'.clone-work/crawl-progress.json').write_text(json.dumps({'pages':pages,'aliases':aliases,'failed':fail},ensure_ascii=False))
 inventory=[]
 for url,item in sorted(pages.items()):
  u=urlsplit(url);path=u.path.lstrip('/')
  if not path or path.endswith('/'):file=path+'index.html'
  elif Path(path).suffix:file=path
  else:file=path+'/index.html'
  if u.query:
   p=Path(file);file=str(p.with_name(p.stem+'--'+hashlib.sha256(u.query.encode()).hexdigest()[:12]+p.suffix))
  inventory.append({'path':item['path'],'file':file,'group':u.path.strip('/').split('/')[0] or 'Главная','purpose':'Копия публичной страницы','title':item['title']})
 (ROOT/'config/full-site.json').write_text(json.dumps(inventory,ensure_ascii=False,indent=2))
 (ROOT/'verification/full-crawl.json').write_text(json.dumps({'pages':list(pages.values()),'aliases':aliases,'failed':fail,'seen':len(seen)},ensure_ascii=False,indent=2))
 print('COMPLETE',len(inventory),flush=True)
if __name__=='__main__':main()
