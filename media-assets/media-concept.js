(function () {
  'use strict';
  function ready() {
    var root = document.querySelector('.media-concept');
    if (!root) return;
    function emit(action, detail) { document.dispatchEvent(new CustomEvent('media:interaction', {detail: Object.assign({action: action}, detail || {})})); }
    function textDownload(name, text) {
      var url = URL.createObjectURL(new Blob(['\ufeff' + text], {type:'text/plain;charset=utf-8'}));
      var a = document.createElement('a'); a.href=url; a.download=name; a.click(); setTimeout(function(){URL.revokeObjectURL(url);},1000);
    }
    function setRoute(anchor, route, base) {
      var file=route.replace(/\/$/,'/index.html').replace(/^\//,'');
      anchor.href=new URL((location.protocol==='file:'?file:route.replace(/^\//,'')),base).href;
    }
    var script = document.querySelector('script[data-media-runtime]');
    var base = new URL('../', script.src);
    root.querySelectorAll('[data-media-toc]').forEach(function(toc){var mq=matchMedia('(max-width:960px)');toc.open=!mq.matches;mq.addEventListener('change',function(e){toc.open=!e.matches;});});
    var filter = root.querySelector('[data-media-filter]');
    if (filter) {
      var scope=filter.closest('[data-media-catalog]'),items=Array.from(scope.querySelectorAll('[data-media-item]'));
      var q=filter.querySelector('[name=q]'),industry=filter.querySelector('[name=industry]'),format=filter.querySelector('[name=format]');
      var chips=Array.from(scope.querySelectorAll('[data-rubric]')),rubric='',limit=12;
      var status=scope.querySelector('[data-media-count]'),empty=scope.querySelector('[data-media-empty]'),more=scope.querySelector('[data-media-more]');
      var params=new URLSearchParams(location.search);
      q.value=params.get('q')||'';
      if(industry&&Array.from(industry.options).some(function(o){return o.value===params.get('industry');})) industry.value=params.get('industry');
      if(format&&Array.from(format.options).some(function(o){return o.value===params.get('format');})) format.value=params.get('format');
      if(chips.some(function(c){return c.dataset.rubric===params.get('rubric');})) rubric=params.get('rubric');
      function normalize(s){return s.toLocaleLowerCase('ru').replace(/ё/g,'е');}
      function update(changeURL) {
        var words=normalize(q.value.trim()).split(/\s+/).filter(Boolean);
        var matches=items.filter(function(el){
          var haystack=normalize(el.dataset.search||el.textContent);
          return words.every(function(w){return haystack.includes(w);}) && (!industry||industry.value==='all'||(el.dataset.industries||'').split(' ').includes(industry.value)) && (!format||format.value==='all'||el.dataset.format===format.value) && (!rubric||el.dataset.itemRubric===rubric);
        });
        items.forEach(function(el){el.hidden=true;}); matches.slice(0,limit).forEach(function(el){el.hidden=false;});
        chips.forEach(function(c){c.setAttribute('aria-pressed',String(c.dataset.rubric===rubric));});
        status.textContent='Найдено материалов: '+matches.length;
        empty.hidden=matches.length!==0;
        if(more){more.hidden=matches.length<=limit;more.textContent='Показать ещё ('+Math.min(12,Math.max(0,matches.length-limit))+')';}
        if(changeURL&&location.protocol!=='file:'){
          var next=new URL(location.href);['q','industry','format','rubric'].forEach(function(k){next.searchParams.delete(k);});
          if(q.value.trim()) next.searchParams.set('q',q.value.trim());
          if(industry&&industry.value!=='all') next.searchParams.set('industry',industry.value);
          if(format&&format.value!=='all') next.searchParams.set('format',format.value);
          if(rubric)next.searchParams.set('rubric',rubric);
          history.replaceState(null,'',next.href);
        }
      }
      var timer;
      q.addEventListener('input',function(){clearTimeout(timer);timer=setTimeout(function(){limit=12;update(true);emit('search');},180);});
      [industry,format].filter(Boolean).forEach(function(el){el.addEventListener('change',function(){limit=12;update(true);emit('filter');});});
      chips.forEach(function(c){c.addEventListener('click',function(){rubric=c.dataset.rubric;limit=12;update(true);emit('rubric',{rubric:rubric});});});
      scope.querySelector('[data-media-reset]').addEventListener('click',function(){q.value='';if(industry)industry.value='all';if(format)format.value='all';rubric='';limit=12;update(true);q.focus();});
      if(more)more.addEventListener('click',function(){limit+=12;update(false);emit('load_more');});
      window.addEventListener('popstate',function(){location.reload();});
      update(false);
    }
    root.querySelectorAll('[data-media-download]').forEach(function(a){a.addEventListener('click',function(){emit('download',{material:a.dataset.mediaDownload});});});
    root.querySelectorAll('[data-media-copy]').forEach(function(button){button.addEventListener('click',async function(){
      try{await navigator.clipboard.writeText(location.href);button.textContent='Ссылка скопирована';}
      catch(_){button.textContent='Скопируйте адрес из строки браузера';}
      emit('share');
    });});
    var quiz=root.querySelector('[data-media-quiz]');
    if(quiz){
      var quizButton=quiz.querySelector('[data-quiz-result]'),result=root.querySelector('[data-choice-result]');
      var targets=JSON.parse(root.querySelector('[data-choice-config]').textContent);
      quizButton.addEventListener('click',function(){
        if(!quiz.reportValidity())return;
        var fd=new FormData(quiz),key=fd.get('object'),target=targets[key];
        result.hidden=false;result.querySelector('[data-choice-title]').textContent=target.title;
        result.querySelector('[data-choice-description]').textContent=target.description;
        result.querySelector('[data-choice-context]').textContent='Регион: '+fd.get('region')+'. Пользователей одновременно: '+fd.get('users')+'. Роль канала: '+fd.get('channel')+'. Задача: '+fd.get('need')+'.';
        setRoute(result.querySelector('[data-choice-article]'),target.article,base);
        setRoute(result.querySelector('[data-choice-service]'),target.service,base);
        var contact=result.querySelector('[data-choice-contact]');setRoute(contact,'/media/vopros-ekspertu/',base);
        var u=new URL(contact.href);['object','region','users','channel','need'].forEach(function(k){u.searchParams.set(k,fd.get(k));});contact.href=u.href;
        result.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});result.focus();emit('solution_result',{object:key});
      });
      quiz.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.tagName!=='TEXTAREA'){e.preventDefault();quizButton.click();}});
    }
    var expert=root.querySelector('[data-media-expert-form]');
    if(expert){
      var incoming=new URLSearchParams(location.search),topic=expert.querySelector('[name=task]');
      var labels={remote:'Удалённый объект',sea:'Судно',construction:'Строительство',energy:'Энергетика',office:'Офис или филиал'};
      if(incoming.get('object')){
        topic.value='Объект: '+(labels[incoming.get('object')]||incoming.get('object'))+'\nРегион / координаты: '+(incoming.get('region')||'')+'\nПользователей: '+(incoming.get('users')||'')+'\nКанал: '+(incoming.get('channel')||'')+'\nЗадача: '+(incoming.get('need')||'');
      }
      var prepare=expert.querySelector('[data-prepare-request]'),preview=root.querySelector('[data-request-preview]');
      prepare.addEventListener('click',function(){
        if(!expert.reportValidity())return;
        var fd=new FormData(expert);
        var body='Здравствуйте! Хочу обсудить задачу связи.\n\nИмя: '+fd.get('name')+'\nКомпания: '+fd.get('company')+'\nЭлектронная почта: '+fd.get('email')+'\n\n'+fd.get('task');
        preview.querySelector('pre').textContent=body;
        var mail=new URLSearchParams({subject:'Задача связи — Экспертная среда AltegroSky',body:body});
        preview.querySelector('[data-request-mail]').href='mailto:store@altegrosky.ru?'+mail.toString().replace(/\+/g,'%20');
        preview.hidden=false;preview.focus();preview.scrollIntoView({block:'start',behavior:'smooth'});
        preview.querySelector('[data-request-save]').onclick=function(){textDownload('altegrosky-zadacha.txt',body);emit('request_download');};
        emit('request_prepared');
      });
      expert.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.tagName!=='TEXTAREA'){e.preventDefault();prepare.click();}});
    }
    root.querySelectorAll('[data-media-print]').forEach(function(b){b.addEventListener('click',function(){window.print();});});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
}());
