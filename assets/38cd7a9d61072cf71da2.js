var ShareHandler = {
    title: 'Поделиться',
    width: 600,
    height: 400,

    // init: function() {
    //     var share = document.querySelectorAll('.social');
    //     for(var i = 0, l = share.length; i < l; i++) {
    //         var url = share[i].getAttribute('data-url') || location.href;
    //         var el = share[i].querySelectorAll('a');
    //         for(var a = 0, al = el.length; a < al; a++) {
    //             var id = el[a].getAttribute('data-id');
    //             if(id)
    //                 this.addEventListener(el[a], 'click', {id: id, url: url});
    //         }
    //     }
    // },
    //
    // addEventListener: function(el, eventName, opt) {
    //     var _this = this, handler = function() {
    //         _this.share(opt.id, opt.url);
    //     };
    //     if(el.addEventListener) {
    //         el.addEventListener(eventName, handler);
    //     } else {
    //         el.attachEvent('on' + eventName, function() {
    //             handler.call(el);
    //         });
    //     }
    // },

    share: function(id, url) {
        url = encodeURIComponent(url);
        switch(id) {
            case 'fb':
                this.popupCenter('https://www.facebook.com/sharer/sharer.php?u=' + url, this.title, this.width, this.height);
                break;
            case 'vk':
                this.popupCenter('https://vk.com/share.php?url=' + url, this.title, this.width, this.height);
                break;
            case 'tw':
                this.popupCenter('https://twitter.com/intent/tweet?url=' + url, this.title, this.width, this.height);
                break;
            case 'gp':
                this.popupCenter('https://plus.google.com/share?url=' + url, this.title, this.width, this.height);
                break;
            case 'ok':
                this.popupCenter('https://connect.ok.ru/dk?st.cmd=WidgetSharePreview&st.shareUrl=' + url, this.title, this.width, this.height);
                break;
        };
    },

    // newTab: function(url) {
    //     var win = window.open(url, '_blank');
    //     win.focus();
    // },

    popupCenter: function(url, title, w, h) {
        var dualScreenLeft = window.screenLeft !== undefined ? window.screenLeft : screen.left;
        var dualScreenTop = window.screenTop !== undefined ? window.screenTop : screen.top;
        var width = window.innerWidth ? window.innerWidth : document.documentElement.clientWidth ? document.documentElement.clientWidth : screen.width;
        var height = window.innerHeight ? window.innerHeight : document.documentElement.clientHeight ? document.documentElement.clientHeight : screen.height;
        var left = ((width / 2) - (w / 2)) + dualScreenLeft;
        var top = ((height / 3) - (h / 3)) + dualScreenTop;
        var newWindow = window.open(url, title, 'scrollbars=yes, width=' + w + ', height=' + h + ', top=' + top + ', left=' + left);
        if (window.focus) {
            newWindow.focus();
        }
    }
};
jQuery(document).ready(function($) {
    // ShareHandler.init();
    $('.social_tariffs a').on('click', function (e) {
        e.preventDefault();
        var id = $(this).attr('id');
        if (id) {
            var data = $(this).parent('.social_tariffs');
            var tariff = TariffFilter.reset().filterByType($(".tariff--filter--type.active").attr('code')).tariffs[0];
            var url = location.origin+"/share/tariffs/?id="+tariff.ID+"&city="+Geoip.city.name;
            ShareHandler.share(id, url);
        }
    });
    $('.social_equipment a').on('click', function (e) {
        e.preventDefault();
        var id = $(this).attr('id');
        if (id) {
            var equipment_id = $(this).parent('.social_equipment').data('equipment-id');
            var url = location.origin+"/share/equipment/?id="+equipment_id+"&city="+Geoip.city.name;
            ShareHandler.share(id, url);
        }
    });
    $('.social_stock a').on('click', function (e) {
        e.preventDefault();
        var id = $(this).attr('id');
        if (id) {
            var stock_id = $(this).parent('.social_stock').data('stock-id');
            var url = location.origin+"/share/stock/?id="+stock_id+"&city="+Geoip.city.name;
            ShareHandler.share(id, url);
        }
    });
});