(function () {
  'use strict';
  var root = new URL('./', document.currentScript.src);
  var assets = /* ASSET_MAP */{};
  var routes = /* ROUTE_MAP */{};
  var sourceData = /* DATA_MAP */{};
  function localize(value) {
    if (typeof value === 'string') {
      var absolute;
      try { absolute = new URL(value, 'https://altegrosky.ru/').href; } catch (_) { return value; }
      return assets[absolute] ? new URL(assets[absolute], root).href : value;
    }
    if (Array.isArray(value)) return value.map(localize);
    if (value && typeof value === 'object') Object.keys(value).forEach(function (k) { value[k] = localize(value[k]); });
    return value;
  }
  window.offlineJSON = function (library, url) {
    return library.Deferred().resolve(localize(sourceData[url] || {})).promise();
  };
  // Query-based pagination needs a static snapshot on GitHub Pages.
  if (location.protocol !== 'file:' && location.search) {
    var currentPath = '/' + decodeURI(location.pathname.slice(root.pathname.length));
    var entries = Array.from(new URLSearchParams(location.search).entries()).sort(function(a,b){return a[0].localeCompare(b[0]);});
    var logical = currentPath + "?" + new URLSearchParams(entries).toString();
    var snapshot = routes[logical];
    if (snapshot && snapshot.indexOf('--') !== -1) {
      var destination = new URL(snapshot, root);
      destination.search = location.search;
      destination.hash = location.hash;
      location.replace(destination.href);
    }
  }
  document.addEventListener('DOMContentLoaded', function () {
    var route = document.body.getAttribute('data-offline-route');
    if (route && location.protocol !== 'file:' && /index--[a-f0-9]+\.html$/.test(location.pathname)) {
      history.replaceState(null, '', new URL(route.slice(1), root).href + location.hash);
    }
  });
  window.offlineAsset = function (url) {
    return assets[url] ? new URL(assets[url], root).href : url;
  };
  // Source UI callbacks may report analytics; the offline copy does not collect it.
  window.ym = function () {};
  window.yaCounter37690 = { reachGoal: function () {} };
  function notice(form) {
    if (!form) return;
    var message = form.querySelector('.offline-form-notice');
    if (message) {
      message.textContent = 'Данные не отправлены: это автономная копия страницы. Для обращения используйте оригинальный сайт или указанные контакты.';
      message.setAttribute('role', 'status');
      message.scrollIntoView({ block: 'nearest' });
    }
  }
  window.offlineFormNotice = notice;
  document.addEventListener('submit', function (event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    notice(event.target);
  }, true);
  HTMLFormElement.prototype.submit = function () { notice(this); };
  document.addEventListener('click', function (event) {
    var anchor = event.target.closest('a[href]');
    // Let navigation work when the source's pagination normally intercepts it for AJAX.
    if (anchor && anchor.hasAttribute('data-offline-file') && (location.protocol === 'file:' || anchor.closest('[data-pagination-container]') || /index--[a-f0-9]+\.html/.test(anchor.getAttribute('data-offline-file')))) {
      event.preventDefault();
      event.stopImmediatePropagation();
      var file = new URL(anchor.getAttribute('data-offline-file'), location.href);
      if (location.protocol !== 'file:') file.search = new URL(anchor.href).search;
      location.href = file.href;
    }
  }, true);
}());
