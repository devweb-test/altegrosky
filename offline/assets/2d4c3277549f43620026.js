var Geoip = {
    city: {
        id: null,
        name: null,
        lat: null,
        lng: null
    },
    init: function(){
        this.city.id = Cookies.set('CITY_ID');
        this.city.name = Cookies.set('CITY_NAME');
        this.city.lat = Cookies.set('CITY_LAT');
        this.city.lng = Cookies.set('CITY_LNG');
    },
    getCity: function(){
        return this.city;
    },
    setCity: function(id, name, lat, lng){
        this.city.id = id;
        this.city.name = name;
        this.city.lat = lat;
        this.city.lng = lng;
        Cookies.set('CITY_ID', id, { expires: 700, path: '/' });
        Cookies.set('CITY_NAME', name, { expires: 700, path: '/' });
        Cookies.set('CITY_LAT', lat, { expires: 700, path: '/' });
        Cookies.set('CITY_LNG', lng, { expires: 700, path: '/' });
        this.handleCityChange();
    },
    handleCityChange: function(){
        // тут город загрузился или изменился, делай что душа желает
        Cookies.set('CITY_CONFIRMED', true, { expires: 700, path: '/' });
        $('.topline__area-title').html(this.getCity().name);
    }
}

jQuery(document).ready(function($) {
    Geoip.init();
    $('.topline__area').click(function () {
        $('.jq-radio#'+Geoip.getCity().id+'-styler').addClass('checked');
    });
    // $('.geo__ask span').html(Geoip.getCity().name);

    $('.geo .btn-white').click(function(e) {
        e.preventDefault();
        $('.city').addClass('show');
    });
    $('.geo .btn-orange').click(function(e) {
        e.preventDefault();
        Cookies.set('CITY_CONFIRMED', true, { expires: 700, path: '/' });
        $('.geo-full').hide();
    });

    var reload_time = false;
    $('.city li').click(function(e) {
        // e.preventDefault();
        Geoip.setCity($(this).attr('id'), $(this).find('label').html(), $(this).attr('lat'), $(this).attr('lng'));
        $('.city__inner-header .title').html(Geoip.getCity().name);
        $('.city li input').attr('checked', false);
        $(this).find('input').attr('checked', true);
        clearTimeout(reload_time);
        reload_time = setTimeout( function() {
            $('.city.overlay.show').removeClass('show');
            $('.geo-full').hide();
            HistoryAPI.remove('f');
            HistoryAPI.remove('satellite');
            location.reload();
        } , 1000);
    });

    //Открыть попап выбора города
    $('.topline__area-title, .btn--change--region').click(function(e) {
        e.preventDefault();

        $('.city').addClass('show');
    });

    //Закрыть попап выбора города
    $('.city__inner-header .close').click(function(e) {
        e.preventDefault();

        $(this).parent().parent().parent().removeClass('show');
    });

    $('.city .close-hide').click(function(e) {
        e.preventDefault();

        $(this).parent().parent().parent().removeClass('show');
    });
});
