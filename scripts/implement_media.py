#!/usr/bin/env python3
"""Apply the Блог_AS concept using the original AltegroSky templates and CSS.

Run after build_offline.py and before publish_site.py. No upstream fetch is needed.
Original article bodies live in config/media-sources.json; user documents stay private.
"""
import argparse,copy,hashlib,html,json,os,posixpath,re,shutil,sys,zipfile
from pathlib import Path
from urllib.parse import urlsplit
from xml.sax.saxutils import escape as xml_escape
from bs4 import BeautifulSoup
from media.catalog import BASE,RUBRICS,INDUSTRIES,NAV,KEYS,OVERRIDES,RESOURCES,TASKS
ROOT=Path(__file__).resolve().parents[1]
DEFAULT=ROOT/'.clone-work/full-site-stage'
E=lambda x:html.escape(str(x),quote=True)
QUERY_FILES={x['path']:x['file'] for x in json.loads((ROOT/'config/full-site.json').read_text()) if '?' in x['path']}

def file_for(route):return route.lstrip('/')+'index.html'
def relative(target,current):return posixpath.relpath(target,posixpath.dirname(current) or '.')
def link(route,label,current,cls='',attrs=''):
 u=urlsplit(route);file=file_for(u.path) if u.path.endswith('/') else u.path.lstrip('/')
 offline=relative(QUERY_FILES.get(route,file),current)
 href=relative(posixpath.dirname(file) or '.',current)+'/' if u.path.endswith('/') else offline
 if href=='./':href='./'
 suffix=('?'+u.query if u.query else '')+('#'+u.fragment if u.fragment else '')
 return f'<a href="{E(href+suffix)}" data-offline-file="{E(offline+suffix)}" data-source-route="{E(route)}"'+(f' class="{E(cls)}"' if cls else '')+f' {attrs}>{label}</a>'
def local_file(target,label,current,cls='',attrs=''):
 return f'<a href="{E(relative(target,current))}"'+(f' class="{E(cls)}"' if cls else '')+f' {attrs}>{label}</a>'
def fragment(value):return BeautifulSoup(value,'html.parser')
def rebase_markup(markup,old,new):
 s=fragment(markup)
 def adjust(v):
  if not v or v.startswith(('#','?','/','data:','http:','https:','mailto:','tel:','javascript:','blob:')):return v
  u=urlsplit(v);p=posixpath.normpath(posixpath.join(posixpath.dirname(old),u.path))
  r=relative(p,new)
  if u.path.endswith('/') and not r.endswith('/'):r+='/'
  return r+('?' +u.query if u.query else '')+('#'+u.fragment if u.fragment else '')
 for t in s.find_all(True):
  for key in ['src','href','data-offline-file','poster','data-src']:
   if t.get(key):t[key]=adjust(t[key])
  if t.get('style'):t['style']=re.sub(r'url\([\'"]?([^\)\'"]+)[\'"]?\)',lambda m:'url("'+adjust(m.group(1))+'")',t['style'])
 return str(s)

def classify(item):
 slug=item['path'].rstrip('/').split('/')[-1];t=item['title'].lower();i=copy.deepcopy(item)
 i.update({'rubric':'industry','industries':['remote','sea','construction','energy','office'],'format':'article','resource':'slovar-terminov'})
 if item['group']=='practice':i.update(rubric='practice',format='case',industries=['remote','construction','energy'],resource='praktika-altegrosky')
 elif item['group']=='expert':i.update(rubric='expert',format='video',industries=list(INDUSTRIES)[1:],resource='slovar-terminov')
 elif item['group']=='satellite-myths':i.update(rubric='simple')
 elif item['group']=='mobilnaya-sputnikovaya-svyaz-v-rossii':i.update(rubric='simple',industries=['sea','remote'],resource='svyaz-na-sudne')
 elif any(x in t for x in ['как работает','что такое','антенна','системы связи','за кулисами','диапазон','двухсторонний']):i.update(rubric='simple')
 elif any(x in t for x in ['выбрать','оборудование','проводной']):i.update(rubric='choice',resource='proverka-provaydera')
 elif any(x in t for x in ['морск','флот','море','полет','движении']):i.update(rubric='sectors',industries=['sea'],resource='svyaz-na-sudne')
 if 'подключ' in t or 'провести' in t:i.update(rubric='client',resource='pered-podklyucheniem')
 i.update(OVERRIDES.get(slug,{}))
 if item['group']=='expert' and 'championship' in slug:i.update(rubric='practice')
 if 'summary' not in i:
  i['summary']=[i['description'].split('. ')[0].rstrip('.')+'.','Сопоставьте описанные подходы с задачами и условиями вашего объекта.','Доступность услуги и параметры решения уточняются для конкретной площадки.']
 return i

class Site:
 def __init__(self,out):
  self.out=out;self.sources=[classify(x) for x in json.loads((ROOT/'config/media-sources.json').read_text())]
  self.sources.sort(key=lambda i:(next((n for n,k in enumerate(KEYS.values()) if k in i['path']),20),i['title']))
  self.by_path={x['path']:x for x in self.sources};self.by_key={k:next(x for x in self.sources if v in x['path']) for k,v in KEYS.items()}
  self.resources={x['slug']:x for x in RESOURCES};self.written=[]
  self.template=(out/'media/index.html').read_text()
 def breadcrumbs(self,title,current,parent=None):
  parts=[link('/','AltegroSky',current),link('/media/','Экспертная среда',current)]
  if parent:parts.append(link(parent[0],E(parent[1]),current))
  if current=='media/index.html':parts=parts[:1]
  return '<div class="breadcrumbs">'+''.join('<div class="breadcrumbs__item">'+x+'</div><span class="separator">—</span>' for x in parts)+'<div class="breadcrumbs__item"><span>'+E(title)+'</span></div></div>'
 def nav(self,current):
  return '<nav class="media-nav" aria-label="Разделы экспертной среды"><div class="container"><ul>'+''.join('<li>'+link(p,E(n),current,attrs='aria-current="page"' if file_for(p)==current else '')+'</li>' for p,n in NAV)+'</ul></div></nav>'
 def hero(self,title,desc,current,eyebrow='',buttons='',parent=None):
  return '<section class="head-banner head-banner--no-margin media-hero" style="background-image:url('+E(relative('assets/b8318c56a85626bfeb38.webp',current))+')"><div class="container">'+self.breadcrumbs(title,current,parent)+(f'<div class="media-eyebrow">{E(eyebrow)}</div>' if eyebrow else '')+'<h1 class="head-banner__name">'+E(title)+'</h1><div class="head-banner__description">'+E(desc)+'</div>'+(f'<div class="head-banner__buttons">{buttons}</div>' if buttons else '')+'</div></section>'+self.nav(current)
 def simple_head(self,title,desc,current):
  return '<div class="container">'+self.breadcrumbs(title,current)+'<h1>'+E(title)+'</h1><p class="media-intro" style="margin-left:0">'+E(desc)+'</p></div>'+self.nav(current)
 def update_navigation(self,s,current):
  for old in s.select('li[data-concept-menu]'):old.decompose()
  ul=s.select_one('.header-menu .wrap > ul')
  if ul and not ul.select_one('[data-concept-menu]'):
   li=fragment('<li data-concept-menu="">'+link('/media/','Медиа',current)+'<div class="fadeInLeftSmall animated"><ul class="header-menu__main-sub">'+''.join('<li>'+link(p,E(n),current)+'</li>' for p,n in NAV)+'</ul><div class="header-menu__description"><div class="header-menu__sub-head">Экспертная среда</div><p>Связь, которая решает задачи бизнеса.</p><p>Технологии, отрасли, практика и полезные материалы для тех, кто отвечает за инфраструктуру и непрерывность бизнеса.</p></div></div></li>').li;ul.append(li)
  ul=s.select_one('.mobile-menu .lvl1')
  if ul and not ul.select_one('[data-concept-menu]'):
   ul.append(fragment('<li data-concept-menu="">'+link('/media/','Экспертная среда',current)+'<ul class="lvl2">'+''.join('<li>'+link(p,E(n),current)+'</li>' for p,n in NAV[1:])+'</ul></li>').li)
 def write(self,route,title,desc,content):
  current=file_for(route);s=fragment(rebase_markup(self.template,'media/index.html',current))
  old=s.select_one('.main-container');old.replace_with(fragment('<div class="main-container media-concept">'+content+'</div>').div)
  s.title.string=title+' — AltegroSky'
  for m in s.select('meta[name=description],link[rel=canonical],[data-media-style],[data-media-runtime]'):m.decompose()
  s.head.append(s.new_tag('meta',attrs={'name':'description','content':desc}))
  s.head.append(s.new_tag('link',attrs={'rel':'stylesheet','href':relative('media-assets/media-concept.css',current),'data-media-style':''}))
  s.body.append(s.new_tag('script',attrs={'src':relative('media-assets/media-concept.js',current),'defer':'','data-media-runtime':''}))
  s.body['data-offline-route']=route
  if route not in self.by_path:s.body['data-source-url']='https://devweb-test.github.io/altegrosky'+route
  self.update_navigation(s,current)
  for x in s.select('[data-fade-eddect]'):
   # Keep original header/footer behavior; new content deliberately has no reveal gate.
   if x.find_parent(class_='main-container'):del x['data-fade-eddect']
  robots=s.select('meta[name=robots]')
  assert len(robots)==1;robots[0]['content']='noindex, nofollow'
  path=self.out/current;path.parent.mkdir(parents=True,exist_ok=True);path.write_text(str(s))
  self.written.append(dict(path=route,file=current,title=title))
 def tile(self,n,title,desc,route,current):
  return link(route,f'<span class="news-grid-element__count">{n:02}</span><span class="news-grid-element__name">{E(title)}</span><span class="media-tile-description">{E(desc)}</span>',current,'news-grid-element')
 def card(self,item,current,feature=False,show_image=True,filterable=False):
  category=RUBRICS[item['rubric']][0];fmt={'article':'Статья','case':'Проект','video':'Архивное видео'}[item['format']]
  image=item.get('image','');has_image=bool(image and (self.out/image).is_file() and show_image)
  attrs=''
  if filterable:attrs=f' data-media-item="" data-item-rubric="{item["rubric"]}" data-format="{item["format"]}" data-industries="{" ".join(item["industries"])}" data-search="{E(item["title"]+" "+item["description"]+" "+category)}"'
  image_html=link(item['path'],'',current,'main-whats-el__image',f'aria-label="{E(item["title"])}" style="background-image:url({E(relative(image,current))})"') if has_image else ''
  return '<article class="main-whats-el'+(' main-whats-el--big' if feature and has_image else '')+'"'+attrs+'>'+image_html+'<div class="main-whats-el__info"><div class="main-whats-el__category">'+E(category)+'</div>'+link(item['path'],E(item['title']),current,'main-whats-el__name')+'<div class="main-whats-el__date">'+fmt+' · '+str(item['minutes'])+' мин чтения'+(' · 2019' if item['format']=='video' else '')+'</div><div class="main-whats-el__text">'+E(item['description'])+'</div><div class="main-whats-el__link">'+link(item['path'],'Открыть материал' if item['format']=='video' else 'Читать статью',current)+'</div></div></article>'
 def cards(self,items,current):return '<div class="media-card-grid">'+''.join(self.card(x,current) for x in items)+'</div>'
 def resource_row(self,r,current,filterable=False):
  attrs=f' data-media-item="" data-format="{E(r["kind"])}" data-search="{E(r["title"]+" "+r["desc"]+" "+r["kind"])}"' if filterable else ''
  return '<article class="media-list-row"'+attrs+'><div><div class="media-eyebrow">'+E(r['kind'])+'</div><h3>'+link('/media/biblioteka/'+r['slug']+'/',E(r['title']),current)+'</h3><p>'+E(r['desc'])+'</p></div>'+local_file('media-assets/downloads/'+r['slug']+'.pdf','Скачать PDF',current,'btn btn--blue',f'download="altegrosky-{r["slug"]}.pdf" data-media-download="{r["slug"]}"')+'</article>'
 def cta(self,current,title='Обсудим задачу вашего объекта',desc='Опишите площадку, приложения и требования к связи. Это поможет начать разговор с инженером с нужных исходных данных.'):
  return '<section class="container media-section media-no-print"><div class="media-panel"><h2>'+E(title)+'</h2><p>'+E(desc)+'</p><div class="media-actions">'+link('/media/vopros-ekspertu/','Обсудить с экспертом',current,'btn btn--blue')+link('/media/podobrat-reshenie/','Подобрать направление',current,'btn btn--blue')+'</div></div></section>'
 def follow(self,current):
  return '<section class="container media-section media-no-print"><div class="media-two-columns"><div><h2>Следить за публикациями</h2><p>Новые материалы AltegroSky — в официальном Telegram-канале. Ленту экспертного журнала можно добавить в RSS-ридер.</p><div class="media-actions"><a class="btn btn--blue" href="https://t.me/altegrosky" target="_blank" rel="noopener">Telegram</a>'+local_file('media/feed.xml','RSS журнала',current,'btn btn--blue')+'</div></div><div><h2>Уже работаете с нами?</h2><p>Подключение, инструкции, документы и помощь при неполадках собраны в клиентском навигаторе.</p>'+link('/service-support/','Клиентский навигатор',current,'btn btn--blue')+'</div></div></section>'
 def filters(self,current,items,rubrics=True,library=False):
  opts=sorted(set(x['kind'] for x in RESOURCES)) if library else ['article','case','video']
  fmt_labels={'article':'Статьи','case':'Проекты','video':'Архивные видео'}
  f='<div class="media-filter" data-media-filter=""><div class="form-group"><label for="media-search">Поиск по материалам</label><input id="media-search" name="q" type="text" placeholder="Например: резервирование или флот" autocomplete="off"/></div>'
  if not library:f+='<div class="form-group"><label for="media-industry">Отрасль</label><select id="media-industry" name="industry">'+''.join('<option value="'+E(k)+'">'+E(v)+'</option>' for k,v in INDUSTRIES.items())+'</select></div>'
  f+='<div class="form-group"><label for="media-format">Формат</label><select id="media-format" name="format"><option value="all">Все форматы</option>'+''.join('<option value="'+E(x)+'">'+E(fmt_labels.get(x,x))+'</option>' for x in opts)+'</select></div></div>'
  if rubrics:f+='<div class="media-chips" aria-label="Рубрики"><button class="media-chip" type="button" data-rubric="" aria-pressed="true">Все материалы</button>'+''.join('<button class="media-chip" type="button" data-rubric="'+k+'" aria-pressed="false">'+E(v[0])+'</button>' for k,v in RUBRICS.items())+'</div>'
  f+='<div class="media-results"><span data-media-count="" role="status" aria-live="polite">Материалов: '+str(len(items))+'</span><button type="button" class="media-link-button" data-media-reset="">Сбросить фильтры</button></div>'
  f+=('<div class="media-list">'+''.join(self.resource_row(x,current,True) for x in items)+'</div>') if library else '<div class="media-card-grid">'+''.join(self.card(x,current,filterable=True) for x in items)+'</div>'
  return f+'<div class="media-empty" data-media-empty="" hidden><h3>Материалы не найдены</h3><p>Попробуйте другой запрос или сбросьте фильтры.</p></div><div class="media-center"><button class="btn btn--blue" type="button" data-media-more="" hidden>Показать ещё</button></div>'
 def build_hubs(self):
  current='media/index.html';desc='Связь, которая решает задачи бизнеса. Технологии, отрасли, практика и решения для тех, кто отвечает за связь и непрерывность бизнеса.'
  content=self.hero('Экспертная среда',desc,current,'ALTEGROSKY MEDIA',link(BASE,'Экспертный журнал',current,'btn btn--blue')+link('/media/podobrat-reshenie/','Найти решение по задаче',current,'btn btn--blue'))
  tiles=[('Экспертный журнал','Аналитика, технологии и мнения специалистов',BASE),('Школа связи','Объяснения, схемы и понятные ответы','/media/shkola-svyazi/'),('Практика и решения','Отраслевые задачи и опубликованные проекты','/media/resheniya/'),('Библиотека материалов','Чек-листы, шаблоны ТЗ и руководства','/media/biblioteka/'),('Видеотека','Интервью и репортажи из архива','/media/video/'),('Вопросы эксперту','Подготовка к разговору об объекте','/media/vopros-ekspertu/')]
  content+='<section class="container media-section"><h2>Знания для задач вашего бизнеса</h2><p>Выберите удобный формат или начните с задачи вашего объекта.</p><div class="media-tile-grid">'+''.join(self.tile(n,t,d,r,current) for n,(t,d,r) in enumerate(tiles,1))+'</div></section>'
  content+='<section class="main-whats-new media-feature"><div class="container"><h2 class="main-whats-new__head">В фокусе</h2><div class="media-feature-grid">'+self.card(self.by_key['provider'],current,show_image=False)+self.card(self.by_key['sea'],current,feature=True)+'</div></div></section>'
  content+=self.task_section(current)
  content+='<section class="container media-section"><h2>Полезно сохранить</h2><p>Практические материалы доступны без регистрации. Их можно передать коллегам или использовать при подготовке требований.</p><div class="media-list">'+''.join(self.resource_row(self.resources[x],current) for x in ['proverka-provaydera','shablon-tz','rezervnyy-kanal'])+'</div><div class="media-center">'+link('/media/biblioteka/','Вся библиотека',current,'btn btn--blue')+'</div></section>'
  content+=self.cta(current)+self.follow(current)
  content+='<section class="container media-section"><h2>Новости компании и архив</h2><p>'+link('/media/novosti/','Новости AltegroSky',current)+' · '+link('/media/satellite-myths/','Мифы о спутниковой связи',current)+' · '+link('/media/mobilnaya-sputnikovaya-svyaz-v-rossii/','Системы спутниковой связи MSS',current)+'</p></section>'
  self.write('/media/','Экспертная среда',desc,content)
  # The journal retains the original public path. Archive snapshots remain accessible.
  current=file_for(BASE);desc='Материалы о спутниковых технологиях, выборе связи, отраслевых задачах и практике AltegroSky.'
  content=self.simple_head('Экспертный журнал',desc,current)
  content+='<section class="container media-section" data-media-catalog=""><h2>Найдите ответ на свой вопрос</h2>'+self.filters(current,self.sources)+'</section>'
  content+='<section class="container media-section"><details class="media-archive"><summary class="media-print-link">Архив «Перспективы отрасли» по годам</summary><p class="media-small">Сохранённые подборки прежнего раздела.</p><div class="media-tags">'+''.join(link(BASE+'?FILTER_YEAR='+str(year),str(year),current) for year in [2026,2025,2024,2020,2019,2018])+'</div></details></section>'+self.follow(current)
  self.write(BASE,'Экспертный журнал',desc,content)
  # Seven permanent rubrics have their own shareable addresses.
  for key,(title,desc) in RUBRICS.items():
   route='/media/rubriki/'+key+'/';current=file_for(route);items=[x for x in self.sources if x['rubric']==key]
   content=self.simple_head(title,desc,current)+'<section class="container media-section" data-media-catalog="">'+self.filters(current,items,rubrics=False)+'</section>'+self.cta(current)
   self.write(route,title,desc,content)
  route='/media/shkola-svyazi/';current=file_for(route);desc='Устройство спутниковой связи, объяснение терминов и последовательный маршрут от основ к выбору решения.'
  content=self.hero('Школа связи',desc,current,'Технологии простым языком')
  lessons=[('Понять, как устроена связь','Начните с VSAT и пути данных от объекта до корпоративной сети.','/vsat/'),('Разобраться в параметрах','Уточните диапазоны, орбиты, скорость, ограничения трафика и условия сервиса.',self.by_key['bands']['path']),('Описать свою задачу','Соберите приложения, профиль нагрузки и требования к непрерывности.',self.by_key['remote']['path']),('Сравнить предложения','Используйте единый список вопросов к поставщику.',self.by_key['provider']['path'])]
  content+='<section class="container media-section"><h2>С чего начать</h2><ol class="media-steps">'+''.join('<li><h3>'+link(r,E(t),current)+'</h3><p>'+E(d)+'</p></li>' for t,d,r in lessons)+'</ol></section>'
  content+='<section class="container media-section"><h2>Путь данных в VSAT-сети</h2><div class="media-diagram" aria-label="Приложения объекта, терминал, спутник, инфраструктура оператора, корпоративная сеть">'+''.join('<div>'+x+'</div>'+('<span aria-hidden="true">→</span>' if n<4 else '') for n,x in enumerate(['Приложения и локальная сеть объекта','Абонентский терминал и антенна','Спутник','Наземная инфраструктура оператора','Интернет или корпоративная сеть']))+'</div><p class="media-small">Упрощённая схема. Конкретная архитектура зависит от платформы и услуги.</p>'+link('/media/biblioteka/arkhitektura-vsat/','Открыть схему и пояснения',current)+'</section>'
  items=[x for x in self.sources if x['rubric']=='simple']
  content+='<section class="container media-section" data-media-catalog=""><h2>Объяснения и разборы</h2>'+self.filters(current,items,rubrics=False)+'</section><section class="container media-section"><h2>Термины под рукой</h2><div class="media-list">'+self.resource_row(self.resources['slovar-terminov'],current)+self.resource_row(self.resources['geo-meo-leo'],current)+'</div></section>'+self.cta(current)
  self.write(route,'Школа связи',desc,content)
  route='/media/resheniya/';current=file_for(route);desc='От бизнес-задачи к требованиям связи: отраслевые сценарии, опубликованные проекты и материалы для подготовки решения.'
  content=self.hero('Практика и решения',desc,current,'Опыт и задачи бизнеса',link('/media/podobrat-reshenie/','Подобрать направление',current,'btn btn--blue'))+self.task_section(current)
  projects=[x for x in self.sources if x['format']=='case']
  content+='<section class="container media-section"><h2>Проекты AltegroSky</h2><p>Опыт компании в опубликованных материалах. Условия каждого объекта рассматриваются отдельно.</p>'+self.cards(projects,current)+'</section><section class="container media-section"><h2>Как перейти от задачи к решению</h2><ol class="media-steps">'+''.join('<li><h3>'+t+'</h3><p>'+d+'</p></li>' for t,d in [('Описать объект и задачи','Координаты, приложения, пользователи и роль канала.'),('Проверить техническую возможность','Покрытие, размещение, условия эксплуатации и доступный ресурс.'),('Согласовать архитектуру и сервис','Оборудование, сеть, резервирование, поддержка и критерии приёмки.')])+'</ol>'+link('/media/biblioteka/shablon-tz/','Подготовить требования',current,'btn btn--blue')+'</section>'+self.cta(current)
  self.write(route,'Практика и решения',desc,content)
  route='/media/biblioteka/';current=file_for(route);desc='Чек-листы, схемы, шаблоны и руководства для выбора, подключения и эксплуатации спутниковой связи.'
  content=self.hero('Библиотека материалов',desc,current,'Сохранить и передать коллегам')+'<section class="container media-section" data-media-catalog=""><h2>Практические материалы</h2><p>Скачивайте без регистрации. Шаблон требований также доступен в редактируемом формате DOCX.</p>'+self.filters(current,RESOURCES,rubrics=False,library=True)+'</section><section class="container media-section"><div class="media-panel"><h2>Инструкции к оборудованию</h2><p>Руководства производителей и технические документы находятся в существующей библиотеке сайта.</p>'+link('/tekhnicheskaya-dokumentatsiya/','Техническая документация',current,'btn btn--blue')+'</div></section>'+self.cta(current)
  self.write(route,'Библиотека материалов',desc,content)
  route='/media/video/';current=file_for(route);desc='Интервью и репортажи из архива AltegroSky: взгляд специалистов и работа отрасли.'
  items=[x for x in self.sources if x['format']=='video']
  content=self.hero('Видеотека',desc,current,'Интервью · Репортажи')+'<section class="container media-section"><h2>Из архива: 2019</h2><p>Материалы сохраняют контекст времени публикации. Видеозапись можно открыть на исходной странице; здесь доступен текст и изображение-заглушка.</p>'+self.cards(items,current)+'</section><section class="container media-section"><h2>Разобраться в теме</h2>'+self.cards([self.by_key[x] for x in ['bands','remote','provider']],current)+'</section>'+self.cta(current)
  self.write(route,'Видеотека',desc,content)
 def task_section(self,current):
  return '<section class="container media-section"><h2>Связь для вашей отрасли</h2><p>Требования к каналу начинаются с того, какие задачи он должен решать.</p><div class="media-tile-grid">'+''.join(self.tile(n,t,d,'/media/otrasli/'+key+'/' if n!=6 else '/media/otrasli/remote/',current) for n,(t,d,key,r) in enumerate(TASKS,1))+'</div></section>'
 def build_industries(self):
  for key in list(INDUSTRIES)[1:]:
   route='/media/otrasli/'+key+'/';current=file_for(route);title=INDUSTRIES[key];desc='Материалы, вопросы к решению и сервисы для вашей задачи.'
   task=next(x for x in TASKS if x[2]==key)
   preferred={'remote':['remote','provider','backup'],'sea':['sea','fishing','bands'],'construction':['remote','provider','backup'],'energy':['backup','remote','provider'],'office':['backup','provider','bands']}[key]
   content=self.hero(title,desc,current,'Решения для отраслей')+'<section class="container media-section"><h2>Сначала определите требования</h2><div class="media-two-columns"><div><h3>Что подготовить</h3><p>Координаты или маршрут объекта, приложения, число одновременных пользователей, нагрузку и требования к непрерывности.</p>'+link('/media/biblioteka/shablon-tz/','Шаблон требований',current,'btn btn--blue')+'</div><div><h3>Что обсудить с инженером</h3><p>Техническую возможность, архитектуру сети, оборудование, условия эксплуатации и критерии приёмки.</p>'+link(task[3],'Посмотреть решение',current,'btn btn--blue')+'</div></div></section><section class="container media-section"><h2>Материалы по задаче</h2>'+self.cards([self.by_key[x] for x in preferred],current)+'</section>'+self.cta(current)
   self.write(route,title,desc,content)
 def build_articles(self):
  for item in self.sources:
   current=item['file'];title=item['title'];rubric=RUBRICS[item['rubric']][0]
   content=self.hero(title,item['description'],current,rubric,parent=('/media/rubriki/'+item['rubric']+'/',rubric))
   content+='<div class="container"><div class="media-meta"><span>'+('Проект AltegroSky' if item['format']=='case' else 'Материал AltegroSky')+'</span><span>'+str(item['minutes'])+' мин чтения</span><span>'+('Архив · 2019' if item['format']=='video' else rubric)+'</span><button type="button" class="media-link-button" data-media-copy="">Скопировать ссылку</button></div>'
   body=fragment(rebase_markup(item['body'],item['file'],current))
   headings=body.select('h2,h3')
   toc=[]
   for n,h in enumerate(headings,1):
    h['id']='section-'+str(n);toc.append((h['id'],re.sub(r'^\d+[.\s]+','',h.get_text(' ',strip=True))))
   if not toc:toc=[('article-body','Материал')]
   summary='<div class="media-summary" id="kratko"><h2>Кратко о главном</h2><ul>'+''.join('<li>'+E(x)+'</li>' for x in item['summary'])+'</ul></div>'
   cover=''
   if any(v in item['path'] for v in KEYS.values()) and item.get('image'):
    cover='<img class="media-cover" src="'+E(relative(item['image'],current))+'" alt="'+E(title)+'" loading="eager"/>'
   r=self.resources[item['resource']]
   download='<aside class="media-download" id="polezno"><div class="media-eyebrow">'+E(r['kind'])+'</div><h3>'+E(r['title'])+'</h3><p>'+E(r['desc'])+'</p>'+local_file('media-assets/downloads/'+r['slug']+'.pdf','Скачать PDF',current,'btn btn--blue',f'download="altegrosky-{r["slug"]}.pdf" data-media-download="{r["slug"]}"')+'<p class="media-small">Без регистрации · '+link('/media/biblioteka/'+r['slug']+'/','Посмотреть содержание',current)+'</p></aside>'
   expert='<div class="media-download" id="vopros"><h3>Разобрать задачу с инженером</h3><p>Подготовьте координаты, список приложений и требования к каналу. Специалисты помогут уточнить данные для оценки технической возможности.</p>'+link('/media/vopros-ekspertu/','Обсудить задачу',current,'btn btn--blue')+'</div>'
   if item['format']=='video':expert+='<p class="media-small">Архивный материал 2019 года. '+f'<a href="https://altegrosky.ru{E(item["path"])}" target="_blank" rel="noopener">Открыть видео на исходной странице</a>.</p>'
   text='<article class="styled-text">'+summary+cover+'<div class="media-article-body" id="article-body">'+str(body)+'</div>'+download+expert+'</article>'
   toc_html='<aside class="media-toc" aria-label="Содержание статьи"><details open data-media-toc=""><summary>В этом материале</summary><ol><li><a href="#kratko">Кратко о главном</a></li>'+''.join('<li><a href="#'+a+'">'+E(t)+'</a></li>' for a,t in toc)+'<li><a href="#polezno">Полезный материал</a></li><li><a href="#vopros">Обсудить задачу</a></li></ol></details></aside>'
   content+='<div class="media-article-layout">'+text+toc_html+'</div><div class="media-tags">'+link('/media/rubriki/'+item['rubric']+'/',E(rubric),current)+''.join(link('/media/otrasli/'+x+'/',E(INDUSTRIES[x]),current) for x in item['industries'][:3])+'</div></div>'
   related=[x for x in self.sources if x['path']!=item['path'] and (x['rubric']==item['rubric'] or set(x['industries'])&set(item['industries']))][:3]
   content+='<section class="container media-section media-no-print"><h2>Читайте также</h2>'+self.cards(related,current)+'</section>'+self.follow(current)
   self.write(item['path'],title,item['description'],content)
 def build_support(self):
  route='/service-support/';current=file_for(route);desc='От подготовки к подключению до эксплуатации: документы, инструкции и понятный путь к технической помощи.'
  content=self.hero('Клиентский навигатор',desc,current,'Уже работаете с AltegroSky?',link('/tekhnicheskaya-podderzhka/','Техническая поддержка',current,'btn btn--blue'))
  tiles=[('Начало работы','Подготовка площадки, установка и подключение','/sputnikovyi-internet-ustanovka/'),('Эксплуатация','Инструкции и технические материалы','/tekhnicheskaya-dokumentatsiya/'),('Техническая помощь','Порядок обращения и контакты поддержки','/tekhnicheskaya-podderzhka/'),('Документы','Руководства и документация к оборудованию','/tekhnicheskaya-dokumentatsiya/'),('Частые вопросы','Ответы на типовые вопросы','/faq/'),('Гарантии и обслуживание','Условия гарантии и порядок работы','/garantii/')]
  content+='<section class="container media-section"><h2>Что вам нужно сейчас?</h2><div class="media-tile-grid">'+''.join(self.tile(n,t,d,r,current) for n,(t,d,r) in enumerate(tiles,1))+'</div></section>'
  content+='<section class="container media-section"><div class="media-panel"><h2>Нужна техническая помощь?</h2><p>Служба поддержки: <a href="tel:+74996747060">+7 (499) 674-70-60</a>, <a href="mailto:support@altegrosky.ru">support@altegrosky.ru</a>.</p><p>Подготовьте номер договора или станции, контакты ответственного, время возникновения проблемы и описание затронутых сервисов. Перед изменением настроек согласуйте действия со специалистом.</p>'+link('/tekhnicheskaya-podderzhka/','Как обратиться в поддержку',current,'btn btn--blue')+'</div></section>'
  steps=[('Обсуждение задачи','Потребности, география и требования объекта.'),('Подготовка решения','Подбор оборудования, расчёт параметров и согласование условий.'),('Подключение и монтаж','Доставка, установка и настройка оборудования.'),('Проверка и запуск','Проверка канала и необходимых сервисов по согласованной программе.'),('Эксплуатация и поддержка','Сопровождение, диагностика и техническая помощь.')]
  content+='<section class="container media-section"><h2>Как проходит подключение</h2><ol class="media-steps">'+''.join('<li><h3>'+t+'</h3><p>'+d+'</p></li>' for t,d in steps)+'</ol><p class="media-small">Этапы, сроки и ответственность сторон согласовываются для конкретного проекта.</p></section><section class="container media-section"><h2>Полезно перед началом работ</h2><div class="media-list">'+self.resource_row(self.resources['pered-podklyucheniem'],current)+self.resource_row(self.resources['podgotovka-obekta'],current)+'</div></section>'
  content+='<section class="container media-section"><h2>Безопасность и обновления</h2><p>'+link('/media/satellite-myths/mif-5-nezashchishchennost-informatsii-v-vsat-setyakh/','Защита информации в VSAT-сетях',current)+' · '+link('/media/novosti/','Новости и изменения услуг',current)+' · '+link('/dostavka-v-regiony/','Доставка в регионы',current)+'</p></section>'
  self.write(route,'Клиентский навигатор',desc,content)
 def build_expert(self):
  route='/media/vopros-ekspertu/';current=file_for(route);desc='Подготовьте исходные данные для разговора с командой AltegroSky о связи на вашем объекте.'
  content=self.hero('Вопрос эксперту',desc,current,'От полезного материала к вашей задаче')
  content+='<section class="container media-section"><div class="media-two-columns"><div><h2>С чего начинается разговор</h2><p>Для первичной оценки полезно знать координаты объекта, нужные приложения, число одновременных пользователей и роль канала: основной или резервный.</p><p>Финальное решение требует проверки покрытия, условий эксплуатации и требований к сети.</p><h3>Отдел продаж</h3><p><a href="tel:+74956638910">+7 (495) 663-89-10</a><br/><a href="mailto:store@altegrosky.ru">store@altegrosky.ru</a></p><p>'+link('/tekhnicheskaya-podderzhka/','По действующей услуге — в техническую поддержку',current)+'</p></div><div><h2>Подготовить обращение</h2><p class="media-small">Форма сформирует текст письма. Проверьте его и отправьте через свою почтовую программу. До этого данные остаются в этой вкладке.</p><form data-media-expert-form="" data-media-local=""><div class="media-form-grid"><div class="form-group"><label class="media-field-label" for="expert-name">Ваше имя *</label><input id="expert-name" name="name" type="text" autocomplete="name" maxlength="120" required/></div><div class="form-group"><label class="media-field-label" for="expert-company">Компания *</label><input id="expert-company" name="company" type="text" autocomplete="organization" maxlength="200" required/></div><div class="form-group media-wide"><label class="media-field-label" for="expert-email">Электронная почта *</label><input id="expert-email" name="email" type="email" autocomplete="email" maxlength="200" required/></div><div class="form-group media-wide"><label class="media-field-label" for="expert-task">Объект и задача *</label><textarea id="expert-task" name="task" rows="6" minlength="15" maxlength="4000" placeholder="Где расположен объект, для чего нужна связь, какие приложения важны?" required></textarea></div></div><label class="media-consent"><input type="checkbox" name="consent" required/><span>Я ознакомился с '+link('/personal-info/','политикой обработки персональных данных',current)+' и готов передать указанные данные AltegroSky при отправке письма.</span></label><button type="button" class="btn btn--blue" data-prepare-request="">Подготовить письмо</button><div class="offline-form-notice" role="status">Письмо отправляется только вами из почтовой программы.</div></form><div class="media-form-result" data-request-preview="" hidden tabindex="-1"><h3>Проверьте обращение</h3><pre></pre><div class="media-actions"><a class="btn btn--blue" data-request-mail="" href="mailto:store@altegrosky.ru">Открыть почту</a><button type="button" class="btn btn--blue" data-request-save="">Скачать текст</button></div><p class="media-small">Если почтовая программа не настроена, скопируйте текст и отправьте его на store@altegrosky.ru. На сайте обращение не отправлено.</p></div></div></div></section>'
  content+='<section class="container media-section"><h2>Ответы уже есть в материалах</h2>'+self.cards([self.by_key[x] for x in ['provider','remote','backup']],current)+'</section>'
  self.write(route,'Вопрос эксперту',desc,content)
 def build_chooser(self):
  route='/media/podobrat-reshenie/';current=file_for(route);desc='Несколько вопросов помогут выбрать направление для изучения и подготовить разговор с инженером.'
  content=self.hero('Какое решение подойдёт вашему объекту?',desc,current,'Начните с задачи')
  content+='<section class="container media-section"><div class="media-two-columns"><div><h2>Что нужно учитывать</h2><p>Тип объекта, его расположение, приложения, одновременную нагрузку и требования к непрерывности.</p><p>Результат подбора — направление для обсуждения. Доступность сервиса, состав оборудования и параметры канала определяются после технической проверки.</p>'+link('/media/biblioteka/shablon-tz/','Скачать шаблон требований',current)+'</div><form data-media-quiz="" data-media-local=""><div class="media-form-grid">'
  fields=[('object','Тип объекта','select',[('remote','Месторождение, вахта или удалённая площадка'),('sea','Морское или речное судно'),('construction','Строительная площадка'),('energy','Энергетический объект'),('office','Офис или филиал')]),('region','Регион или координаты','text',None),('need','Основная задача','select',[(x,x) for x in ['Корпоративные приложения и интернет','Производственные данные и телеметрия','Телефония и видеосвязь','Доступ персонала или экипажа','Непрерывность при отказе основного канала']]),('users','Пользователей одновременно','number',None),('channel','Роль канала','select',[(x,x) for x in ['Основной','Резервный','Нужна консультация']])]
  for name,label,kind,options in fields:
   content+='<div class="form-group'+(' media-wide' if name in ['object','need','region'] else '')+'"><label class="media-field-label" for="choice-'+name+'">'+label+' *</label>'
   if kind=='select':content+='<select id="choice-'+name+'" name="'+name+'" required><option value="">Выберите вариант</option>'+''.join('<option value="'+E(v)+'">'+E(t)+'</option>' for v,t in options)+'</select>'
   else:content+='<input id="choice-'+name+'" name="'+name+'" type="'+kind+'" '+('min="1" max="100000" step="1"' if kind=='number' else 'maxlength="200"')+' required/>'
   content+='</div>'
  content+='</div><button type="button" class="btn btn--blue" data-quiz-result="">Показать направления</button><p class="media-small">Ответы не отправляются и не сохраняются после закрытия страницы.</p></form></div><div class="media-panel media-form-result" data-choice-result="" tabindex="-1" hidden><div class="media-eyebrow">Предварительное направление</div><h2 data-choice-title=""></h2><p data-choice-description=""></p><p class="media-small" data-choice-context=""></p><p>Для выбора технологии и расчёта необходимо проверить координаты, покрытие, условия монтажа и требования приложений.</p><div class="media-actions"><a class="btn btn--blue" href="#" data-choice-article="">Изучить материал</a><a class="btn btn--blue" href="#" data-choice-service="">Посмотреть услугу</a><a class="btn btn--blue" href="#" data-choice-contact="">Обсудить с инженером</a></div></div></section>'
  targets={}
  for key in list(INDUSTRIES)[1:]:
   t=next(x for x in TASKS if x[2]==key)
   targets[key]=dict(title={'sea':'Связь на морском или речном судне','office':'Основной или резервный канал для офиса'}.get(key,'Связь для удалённой площадки'),description={'sea':'Сравните решения для ваших маршрутов, производственных сервисов и связи экипажа.','office':'Начните с критичных приложений и сценария работы при отказе основного подключения.'}.get(key,'Начните с проверки технической возможности по координатам и описания нагрузки объекта.'),article=self.by_key['sea' if key=='sea' else 'backup' if key=='office' else 'remote']['path'],service=t[3] if key!='office' else '/services/sputnikovyi-internet/')
  content+='<script type="application/json" data-choice-config="">'+json.dumps(targets,ensure_ascii=False).replace('</','<\\/')+'</script>'
  self.write(route,'Подбор решения по задаче',desc,content)
 def build_resources(self):
  for r in RESOURCES:
   route='/media/biblioteka/'+r['slug']+'/';current=file_for(route)
   actions=local_file('media-assets/downloads/'+r['slug']+'.pdf','Скачать PDF',current,'btn btn--blue',f'download="altegrosky-{r["slug"]}.pdf" data-media-download="{r["slug"]}"')
   if r['slug']=='shablon-tz':actions+=local_file('media-assets/downloads/shablon-tz.docx','Скачать DOCX',current,'btn btn--blue','download="altegrosky-shablon-tz.docx" data-media-download="shablon-tz-docx"')
   content=self.hero(r['title'],r['desc'],current,r['kind'],actions,parent=('/media/biblioteka/','Библиотека'))
   content+='<section class="container media-section" data-resource-print=""><div class="media-eyebrow">ALTEGROSKY · ЭКСПЕРТНАЯ СРЕДА · '+E(r['kind'])+'</div><h2>'+E(r['title'])+'</h2><p>'+E(r['desc'])+'</p><div class="styled-text"><ol class="media-steps">'+''.join('<li><h3>'+E(t)+'</h3><p>'+E(d)+'</p></li>' for t,d in r['items'])+'</ol></div><p class="media-small">Материал помогает подготовить вопросы и исходные данные. Он не заменяет инженерный расчёт, проектную документацию и согласование условий услуги.</p><h3>Материал по теме</h3><p>'+link(self.by_key[r['article']]['path'],E(self.by_key[r['article']]['title']),current)+'</p>'
   if r['slug']=='praktika-altegrosky':content+='<div class="media-list">'+''.join('<p>'+link(x['path'],E(x['title']),current)+'</p>' for x in self.sources if x['format']=='case')+'</div>'
   content+='<p class="media-small">AltegroSky · +7 (495) 663-89-10 · store@altegrosky.ru</p></section>'+self.cta(current)
   self.write(route,r['title'],r['desc'],content)
 def enhance_existing(self):
  # Contextual paths from the commercial and support pages into the knowledge hub.
  mapping={
   '/':['provider','remote','backup'],
   '/services/sputnikovyi-internet/':['provider','remote','backup'],
   '/services/maritime-vsat/':['sea','fishing','bands'],
   '/solutions/':['remote','sea','backup'],
   '/svyaz-na-mestorozhdenii/':['remote','backup','provider'],
   '/svyaz-na-vakhte/':['remote','provider','backup'],
   '/stroitelstvo/':['remote','backup','provider'],
   '/elektroenergetika/':['backup','remote','provider'],
   '/vsat/':['bands','provider','remote'],
   '/tehnologiya-fap/':['provider','bands','remote'],
   '/tekhnicheskaya-dokumentatsiya/':['bands','provider','remote'],
   '/sputnikovyi-internet-ustanovka/':['remote','provider','backup'],
   '/tekhnicheskaya-podderzhka/':['backup','remote','provider'],
   '/faq/':['provider','bands','remote'],
  }
  for route,keys in mapping.items():
   current=file_for(route);p=self.out/current;s=fragment(p.read_text())
   for old in s.select('[data-media-enhancement]'):old.decompose()
   body=s.select_one('.main-container');assert body
   section='<section class="container media-section media-no-print" data-media-enhancement=""><h2>'+('Экспертная среда AltegroSky' if route=='/' else 'Полезно по вашей задаче')+'</h2><p>Технологии, практические вопросы и материалы для подготовки решения.</p>'+self.cards([self.by_key[k] for k in keys],current)+'<div class="media-center">'+link('/media/','Все материалы экспертной среды',current,'btn btn--blue')+'</div></section>'
   if route=='/':
    before=body.select_one('.main-whats-new')
    if before:before.insert_before(fragment(section).section)
    else:body.append(fragment(section).section)
   else:body.append(fragment(section).section)
   body['class']=list(dict.fromkeys(body.get('class',[])+['media-concept']))
   if not s.select_one('[data-media-style]'):s.head.append(s.new_tag('link',attrs={'rel':'stylesheet','href':relative('media-assets/media-concept.css',current),'data-media-style':''}))
   self.update_navigation(s,current)
   p.write_text(str(s));self.written.append(dict(path=route,file=current,title=s.h1.get_text(' ',strip=True),enhancement=True))
 def feed(self):
  items=''.join('<item><title>'+xml_escape(x['title'])+'</title><link>https://devweb-test.github.io/altegrosky'+x['path']+'</link><guid>https://devweb-test.github.io/altegrosky'+x['path']+'</guid><description>'+xml_escape(x['description'])+'</description></item>' for x in self.sources)
  (self.out/'media/feed.xml').write_text('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>AltegroSky — Экспертная среда</title><link>https://devweb-test.github.io/altegrosky/media/</link><description>Технологии, отрасли, практика и решения для бизнеса.</description><language>ru</language>'+items+'</channel></rss>')
 def register(self):
  manifest=json.loads((self.out/'manifest.json').read_text());known={x['file'] for x in manifest['pages']}
  manifest['media_concept']={'source_document':'Блог_AS.docx','articles':len(self.sources),'resources':len(RESOURCES),'routes':self.written,'forms':'prepare locally; user sends with mail client','videos':'archival image placeholders; no video files'}
  for row in self.written:
   if row['file'] not in known:manifest['pages'].append({'path':row['path'],'file':row['file'],'title':row['title'],'concept':True});known.add(row['file'])
  (self.out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
  config={'name':'AltegroSky | Экспертная среда','basis':'Блог_AS.docx: текст, 6 таблиц, 27 изображений','style':'Original AltegroSky CSS, Raleway, #1e22be, native cards/buttons/forms','articles':len(self.sources),'resources':len(RESOURCES),'routes':self.written}
  (ROOT/'config/media-concept.json').write_text(json.dumps(config,ensure_ascii=False,indent=2))
  # Keep the downloadable local catalog complete without changing existing entries.
  catalog=self.out/'catalog.html';s=fragment(catalog.read_text());container=s.body
  old=s.select_one('[data-concept-catalog]')
  if old:old.decompose()
  extra='<section data-concept-catalog=""><h2>Экспертная среда</h2><ul>'+''.join('<li>'+local_file(row['file'],E(row['title']),'catalog.html')+'</li>' for row in self.written if not row.get('enhancement'))+'</ul></section>'
  container.append(fragment(extra).section);catalog.write_text(str(s))

def write_docx(out):
 r=next(x for x in RESOURCES if x['slug']=='shablon-tz')
 paragraphs=[r['title'],r['desc']]+[part for pair in r['items'] for part in pair]+['Заготовка для обсуждения. Технические параметры требуют расчёта и согласования.','AltegroSky · store@altegrosky.ru · +7 (495) 663-89-10']
 doc='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+''.join('<w:p><w:r><w:t xml:space="preserve">'+xml_escape(t)+'</w:t></w:r></w:p>' for t in paragraphs)+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>'
 types='<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
 rels='<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'
 with zipfile.ZipFile(out/'media-assets/downloads/shablon-tz.docx','w',zipfile.ZIP_DEFLATED) as z:
  for name,content in [('[Content_Types].xml',types),('_rels/.rels',rels),('word/document.xml',doc)]:
   info=zipfile.ZipInfo(name,date_time=(2026,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;z.writestr(info,content)

def render_pdfs(out):
 from playwright.sync_api import sync_playwright
 from capture_source import browser_executable
 hashes_path=out/'media-assets/downloads/recipes.json'
 old=json.loads(hashes_path.read_text()) if hashes_path.exists() else {}
 hashes={}
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=browser_executable(),headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':1000,'height':1000},offline=True)
  for r in RESOURCES:
   digest=hashlib.sha256(json.dumps(r,ensure_ascii=False,sort_keys=True).encode()+b'pdf-layout-v1').hexdigest();hashes[r['slug']]=digest
   target=out/'media-assets/downloads'/ (r['slug']+'.pdf')
   if target.exists() and old.get(r['slug'])==digest:continue
   page.goto((out/file_for('/media/biblioteka/'+r['slug']+'/')).as_uri(),wait_until='load')
   page.evaluate('''async()=>{await document.fonts.ready;let main=document.querySelector('[data-resource-print]');main.classList.add('media-concept');document.body.replaceChildren(main);document.querySelectorAll('a[href]').forEach(a=>{let u=a.dataset.sourceRoute;if(u&&u.startsWith('/'))a.href='https://devweb-test.github.io/altegrosky'+u;});}''')
   page.add_style_tag(content='@page{size:A4;margin:18mm}body{display:block!important}body>section{width:100%;padding:0!important}.styled-text{padding:10px 0!important}h2{font-size:25px!important;line-height:1.3!important;margin-bottom:15px!important}h3{font-size:15px!important;line-height:1.5!important}.media-steps li{padding-bottom:18px!important;break-inside:avoid}a{overflow-wrap:anywhere}p{margin-bottom:12px!important}')
   page.pdf(path=str(target),format='A4',print_background=True,prefer_css_page_size=True)
   print('PDF',r['slug'],target.stat().st_size,flush=True)
  b.close()
 hashes_path.write_text(json.dumps(hashes,ensure_ascii=False,indent=2))

def build(out=DEFAULT,copy_archive=False):
 out=Path(out).resolve()
 if copy_archive:
  if out==ROOT/'offline':raise ValueError('Use a stage, not the delivered archive')
  out.mkdir(parents=True,exist_ok=True);shutil.copytree(ROOT/'offline',out,dirs_exist_ok=True)
 assert (out/'manifest.json').exists(),'Build or copy the baseline archive first'
 (out/'media-assets/downloads').mkdir(parents=True,exist_ok=True)
 for name in ['media-concept.css','media-concept.js']:shutil.copy2(ROOT/'scripts/media'/name,out/'media-assets'/name)
 site=Site(out);site.build_hubs();site.build_industries();site.build_support();site.build_expert();site.build_chooser();site.build_resources();site.build_articles();site.enhance_existing();site.feed();write_docx(out);render_pdfs(out);site.register()
 print('MEDIA CONCEPT:',len(site.written),'updated/new routes;',len(site.sources),'articles;',len(RESOURCES),'PDFs + editable DOCX',flush=True)
 return site

if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--out',type=Path,default=DEFAULT);parser.add_argument('--copy-offline',action='store_true');args=parser.parse_args();build(args.out,args.copy_offline)
