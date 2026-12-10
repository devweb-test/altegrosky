(function () {
  'use strict';
  [window.jQuery, window.$].forEach(function (library) {
    if (typeof library === 'function' && !library.cookie) {
      var demoCookies = {};
      library.cookie = function (name, value) {
        if (arguments.length > 1) demoCookies[name] = value;
        return demoCookies[name];
      };
    }
  });
  window.sendOtp = function () {
    var field = document.getElementById('fb-form-new');
    var form = field && field.closest('form');
    if (form && form.reportValidity()) window.offlineFormNotice(form);
    return false;
  };

  // Keep the source reveal animations working inside mobile scroll containers.
  if ('IntersectionObserver' in window) {
    var reveals = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('animated');
          var effect = entry.target.getAttribute('data-fade-eddect');
          if (effect) entry.target.classList.add(effect);
          reveals.unobserve(entry.target);
        }
      });
    });
    document.querySelectorAll('[data-fade-eddect]').forEach(function (node) { reveals.observe(node); });
  }
  // The FAQ's source answer content is already present in HTML.
  document.querySelectorAll('.faq-list__question').forEach(function (question) {
    question.setAttribute('role', 'button');
    question.setAttribute('tabindex', '0');
    question.setAttribute('aria-expanded', question.classList.contains('active') ? 'true' : 'false');
    question.addEventListener('click', function () {
      setTimeout(function () {
        question.setAttribute('aria-expanded', question.classList.contains('active') ? 'true' : 'false');
      }, 0);
    });
    question.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        question.click();
      }
    });
  });

  document.querySelectorAll('[data-map-container],#satellite-map,#yandex-installers-map').forEach(function (map) {
    var wrapper = document.createElement('div');
    wrapper.className = 'offline-map-wrapper';
    map.parentNode.insertBefore(wrapper, map);
    wrapper.appendChild(map);
    var fallback = document.createElement('div');
    fallback.className = 'offline-map-fallback';
    fallback.setAttribute('role', 'status');
    var title = document.createElement('strong');
    title.textContent = 'Интерактивная карта требует подключения к интернету';
    var address = document.createElement('div');
    try {
      var points = JSON.parse(map.getAttribute('data-points') || '[]');
      address.textContent = points[0] ? points[0].address : '';
    } catch (ignore) {}
    var link = document.createElement('a');
    link.href = document.body.getAttribute('data-source-url');
    link.textContent = 'Открыть карту на сайте AltegroSky';
    var retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Повторить подключение';
    fallback.append(title, address, link, retry);
    wrapper.appendChild(fallback);
    var attempted = Date.now();
    var hasMap = false;
    function rendered() {
      if (map.querySelector('[class*=ymaps][class*=-map] canvas,[class*=ymaps][class*=-map] img')) return true;
      var canvas = map.querySelector('.gm-style');
      var failed = map.querySelector('.gm-err-container,.gm-err-message');
      return !!(canvas && !failed && (canvas.querySelector('canvas') || canvas.querySelector('img') || canvas.querySelector('[aria-label="Map"],[role="region"]')));
    }
    function update() {
      var ready = rendered();
      map.setAttribute('data-offline-map-ready', ready ? 'true' : 'false');
      fallback.hidden = ready || (!hasMap && Date.now() - attempted < 8000 && navigator.onLine);
      // The fallback is absolutely positioned inside the original map's CSS box.
      wrapper.style.width = '100%';
    }
    function initialize() {
      attempted = Date.now();
      hasMap = true;
      if (map.id === 'satellite-map' || map.id === 'yandex-installers-map') {
        location.reload();
        return;
      }
      if (window.google && google.maps && typeof window.initMap === 'function') {
        try { window.initMap(); } catch (ignore) {}
      } else {
        var source = document.querySelector('script[src*="maps.googleapis.com/maps/api/js"]');
        if (source) {
          var script = document.createElement('script');
          script.src = source.src;
          script.async = true;
          script.onload = update;
          document.body.appendChild(script);
        }
      }
      update();
    }
    retry.addEventListener('click', initialize);
    window.addEventListener('online', initialize);
    window.addEventListener('resize', update);
    new MutationObserver(update).observe(map, { childList: true, subtree: true });
    setInterval(update, 1000);
    update();
  });
}());
