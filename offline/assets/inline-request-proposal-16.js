
    (function(){
        function agCookie(n){var m=document.cookie.match('(^|; )'+n+'=([^;]*)');return m?decodeURIComponent(m[2]):'';}
        var d={};
        try{var raw=agCookie('ag_src'); if(raw){d=JSON.parse(raw);}}catch(e){d={};}
        function agSet(k,v){
            var el=document.querySelector('.kp-steps-form [data-ag-src="'+k+'"]');
            if(el){el.value=(v||'').toString().slice(0,250);}
        }
        try{
            var agP = new URLSearchParams(window.location.search);
            var agKeys = ['yclid','utm_source','utm_medium','utm_campaign','utm_content','utm_term'];
            var agHas = false;
            for (var ai=0; ai<agKeys.length; ai++){ if (agP.get(agKeys[ai])) { d[agKeys[ai]] = agP.get(agKeys[ai]); agHas = true; } }
            if (agHas) { d.landing = window.location.href.split('#')[0]; d.ref = document.referrer || ''; }
        }catch(e){}
        agSet('yclid',d.yclid);
        agSet('utm_source',d.utm_source);
        agSet('utm_medium',d.utm_medium);
        agSet('utm_campaign',d.utm_campaign);
        agSet('utm_content',d.utm_content);
        agSet('utm_term',d.utm_term);
        agSet('landing',(d.landing||'')+(d.ref?(' | ref: '+d.ref):'')+(d.ts?(' | '+d.ts):''));
        function agClientId(){
            try{ if(typeof ym==='function'){ ym(37690,'getClientID',function(id){ if(id){ agSet('ym_client_id', id); } }); } }catch(e){}
        }
        agClientId();
        var agTries = 0;
        var agTimer = setInterval(function(){
            agTries++;
            var agEl = document.querySelector('.kp-steps-form [data-ag-src="ym_client_id"]');
            if ((agEl && agEl.value) || agTries > 10) { clearInterval(agTimer); return; }
            agClientId();
        }, 1000);
        var agForm = document.querySelector('.kp-steps-form');
        if (agForm) { agForm.addEventListener('submit', agClientId); }
    })();
    