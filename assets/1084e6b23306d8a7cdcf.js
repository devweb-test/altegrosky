/* AltegroSky: уведомление о cookie с выбором категорий. Создано 11.11.2026.
   Выбор хранится в cookie ag_consent: "a1m0" (a — аналитические, m — маркетинговые), на 365 дней.
   Учитывает прежний выбор из cookie cookie_policy (accepted / rejected) старой плашки.
   Публичный интерфейс: window.AgConsent.get(), window.AgConsent.openSettings(). */
(function () {
    var COOKIE = 'ag_consent', DAYS = 365;
    var banner = null, modal = null;

    function getCookie(n) { var m = document.cookie.match('(?:^|; )' + n + '=([^;]*)'); return m ? decodeURIComponent(m[1]) : null; }
    function setCookie(n, v) { var d = new Date(); d.setTime(d.getTime() + DAYS * 86400000); document.cookie = n + '=' + encodeURIComponent(v) + '; expires=' + d.toUTCString() + '; path=/; SameSite=Lax'; }
    function parse(v) { if (!v || !/^a[01]m[01]$/.test(v)) { return null; } return { analytics: v.charAt(1) === '1', marketing: v.charAt(3) === '1' }; }
    function encode(c) { return 'a' + (c.analytics ? 1 : 0) + 'm' + (c.marketing ? 1 : 0); }

    function current() {
        var c = parse(getCookie(COOKIE));
        if (c) { return c; }
        var legacy = getCookie('cookie_policy');
        if (legacy === 'accepted') { return { analytics: true, marketing: true }; }
        if (legacy === 'rejected') { return { analytics: false, marketing: false }; }
        return null;
    }

    function apply(c) {
        try { window.dispatchEvent(new CustomEvent('agconsentchange', { detail: c })); } catch (e) {}
        if (window.AgConsentLoader && typeof window.AgConsentLoader.apply === 'function') { window.AgConsentLoader.apply(c); }
    }

    function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstChild; }
    function closeBanner() { if (banner && banner.parentNode) { banner.parentNode.removeChild(banner); } banner = null; }
    function closeModal() { if (modal && modal.parentNode) { modal.parentNode.removeChild(modal); } modal = null; }

    function save(c) {
        setCookie(COOKIE, encode(c));
        setCookie('cookie_policy', (c.analytics && c.marketing) ? 'accepted' : 'rejected');
        closeModal();
        closeBanner();
        apply(c);
    }

    function showBanner() {
        if (banner) { return; }
        banner = el('<div class="agc-banner" role="dialog" aria-label="Уведомление об использовании cookie"><div class="agc-banner__inner">'
            + '<div class="agc-banner__text">Сайт использует файлы cookie, в том числе аналитические и маркетинговые (Яндекс.Метрика, сервисы учёта звонков и рекламы). Нажимая «Принять», вы даёте согласие на их использование. Вы можете отказаться или выбрать категории в настройках. Подробнее — в <a href="/personal-info/">Политике конфиденциальности</a>.</div>'
            + '<div class="agc-banner__buttons"><button type="button" class="agc-btn" data-agc="accept">Принять</button>'
            + '<button type="button" class="agc-btn agc-btn--gray" data-agc="reject">Отклонить</button>'
            + '<button type="button" class="agc-btn agc-btn--link" data-agc="settings">Настроить</button></div>'
            + '</div></div>');
        document.body.appendChild(banner);
    }

    function openSettings() {
        closeModal();
        var c = current() || { analytics: false, marketing: false };
        modal = el('<div class="agc-modal"><div class="agc-modal__box" role="dialog" aria-label="Настройки cookie">'
            + '<p class="agc-modal__title">Настройки cookie</p>'
            + '<p class="agc-modal__intro">Выберите, какие категории файлов cookie разрешить. Обязательные нужны для работы сайта и не отключаются.</p>'
            + '<div class="agc-cat"><div class="agc-cat__body"><p class="agc-cat__name">Обязательные</p><p class="agc-cat__desc">Работа сайта и форм, защита от спама, запоминание вашего выбора.</p></div><label class="agc-switch"><input type="checkbox" checked disabled><span></span></label></div>'
            + '<div class="agc-cat"><div class="agc-cat__body"><p class="agc-cat__name">Аналитические</p><p class="agc-cat__desc">Яндекс.Метрика — статистика посещений, помогает улучшать сайт.</p></div><label class="agc-switch"><input type="checkbox" data-agc-cat="analytics"' + (c.analytics ? ' checked' : '') + '><span></span></label></div>'
            + '<div class="agc-cat"><div class="agc-cat__body"><p class="agc-cat__name">Маркетинговые</p><p class="agc-cat__desc">Учёт звонков, защита рекламы от недобросовестных кликов, рекламные сервисы.</p></div><label class="agc-switch"><input type="checkbox" data-agc-cat="marketing"' + (c.marketing ? ' checked' : '') + '><span></span></label></div>'
            + '<div class="agc-modal__buttons"><button type="button" class="agc-btn agc-btn--gray" data-agc="save">Сохранить выбор</button><button type="button" class="agc-btn" data-agc="accept">Принять все</button></div>'
            + '</div></div>');
        document.body.appendChild(modal);
    }

    document.addEventListener('click', function (e) {
        var t = (e.target && e.target.closest) ? e.target.closest('[data-agc]') : null;
        if (!t) {
            if (modal && e.target === modal) { closeModal(); }
            return;
        }
        var a = t.getAttribute('data-agc');
        if (a === 'accept') { e.preventDefault(); save({ analytics: true, marketing: true }); }
        else if (a === 'reject') { e.preventDefault(); save({ analytics: false, marketing: false }); }
        else if (a === 'settings') { e.preventDefault(); openSettings(); }
        else if (a === 'save' && modal) {
            e.preventDefault();
            var an = modal.querySelector('[data-agc-cat="analytics"]'), mk = modal.querySelector('[data-agc-cat="marketing"]');
            save({ analytics: !!(an && an.checked), marketing: !!(mk && mk.checked) });
        }
    });

    function init() {
        var c = current();
        if (c) {
            if (!parse(getCookie(COOKIE))) { setCookie(COOKIE, encode(c)); }
            apply(c);
        } else {
            showBanner();
        }
    }

    window.AgConsent = { get: current, openSettings: openSettings };
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
