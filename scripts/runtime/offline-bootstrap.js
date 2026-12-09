(function () {
  'use strict';
  var root = new URL('./', document.currentScript.src);
  var assets = /* ASSET_MAP */{};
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
    if (anchor && anchor.closest('[data-pagination-container]')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      location.href = anchor.href;
    }
  }, true);
}());
