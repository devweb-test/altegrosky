$(document).ready(function($) {
    var Store = {
        page: window.location.pathname,
        installers: [],
        getList: function(onLoad) {
            window.offlineJSON($,window.offlineAsset("https://altegrosky.ru/ajax/map/installers.php")).done(function(result) {
                Store.installers = result.installers;
                onLoad();
            });
        },
        getPage: function () {
            return this.page;
        }
    };

    var View = {
        render: function(){
            Store.installers.forEach(function(installer){
                var site = (installer.site == '') ? '' : '<div class="info-block__cell">' +
                    '<div class="info-block__title">Сайт</div>' +
                    '<div class="info-block__value"><a target="_blank" href="http://' + installer.site + '">' + installer.site + '</div>' +
                '</div>';
                $('.info-block--installer').append(
                    '<div class="info-block__item info-block__item--installer" id="installer-' + installer.id + '">' +
                        '<div class="info-block__header">' +
                            '<div class="info-block__cell">' +
                                '<div class="info-block__title">Установщик</div>' +
                                '<div class="info-block__value">' + installer.name + '</div>' +
                            '</div>' +
                            '<div class="info-block__cell">' +
                                '<div class="info-block__title">Адрес</div>' +
                                '<div class="info-block__value">' + installer.address + '</div>' +
                            '</div>' +
                            '<div class="info-block__cell">' +
                                '<div class="info-block__title">Телефон</div>' +
                                '<div class="info-block__value">' + installer.phone + '</div>' +
                            '</div>' +
                            site +
                            '<img src=window.offlineAsset("https://altegrosky.ru/local/templates/.default/assets/i/icons/close-dark.svg") class="btn-delete" />' +
                        '</div>' +
                        '<a href="#" class="btn-orange btn-show-popup" data-installer-name="'+installer.name+'"'+
                    ' data-installer-address="'+installer.address+'"  data-installer-phone="'+installer.phone+'"'+
                    ' data-installer-site="'+installer.site+'">Отправить заявку</a>' +
                    '</div>'
                );
                $('.info-block__item--installer').hide();
            });
        }
    }

    var YandexMap = {
        map: null,
        clusterer: null,
        searchBox: null,
        searchBoxMobile: null,
        circle: null,
        geoObjects: null,
        position: [
            0, 0
        ],
        setPosition: function(lat, lng){
            if(this.position[0] == parseFloat(lat) && this.position[1] == parseFloat(lng))
                return;

            if(this.map == null)
                return;

            this.position = [parseFloat(lat), parseFloat(lng)];
            this.map.setCenter(this.position, 10);
            this.render();

            HistoryAPI.set('lat', this.position[0]);
            HistoryAPI.set('lng', this.position[1]);
        },
        init: function() {
            if (HistoryAPI.get('lng') != false && HistoryAPI.get('lat') != false) {
                YandexMap.position = [
                    parseFloat(HistoryAPI.get('lat')),
                    parseFloat(HistoryAPI.get('lng'))
                ];
            } else if( Geoip.getCity().lat == undefined) {
                YandexMap.position = [55.7560, 37.5992];
            }
			else {
                YandexMap.position = [
                    parseFloat(Geoip.getCity().lat),
                    parseFloat(Geoip.getCity().lng)
                ];
            }
            YandexMap.map = new ymaps.Map("yandex-installers-map", {
                center: YandexMap.position,
                zoom: 10
            });
            if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)){
                YandexMap.map.behaviors.disable('drag');
            }
            YandexMap.map.behaviors.disable('scrollZoom');

            YandexMap.circle = new ymaps.Circle([YandexMap.position, 50000], {}, {
                opacity: 0
            });
            YandexMap.map.geoObjects.add(YandexMap.circle);

            YandexMap.map.events.add('actionend', function(e){
                HistoryAPI.set('lat', YandexMap.map.getCenter()[0].toFixed(4));
                HistoryAPI.set('lng', YandexMap.map.getCenter()[1].toFixed(4));
                YandexMap.render();
            });

            YandexMap.clusterer = new ymaps.Clusterer({
                preset: 'islands#invertedBlueClusterIcons',
                groupByCoordinates: false,
                clusterHideIconOnBalloonOpen: false,
                geoObjectHideIconOnBalloonOpen: false
            });
        },
        draw: function() {
            var geoObjects = [];
            Store.installers.forEach(function(installer){
                var position = [parseFloat(installer.lat), parseFloat(installer.lng)];
                var site = (installer.site != '') ? 'Сайт: ' + installer.site + '<br/>' : '',
                    desc = (installer.desc != '') ? installer.desc : '';
                var marker = new ymaps.Placemark(position, {
                    id: installer.id,
                    balloonContentHeader: installer.name,
                    balloonContent: installer.address + '<br/>' +
                        'Телефон: ' + installer.phone + '<br/>' + site + desc
                });

                marker.events.add('click', function(e){

                    $("#installer-" + e.originalEvent.target.properties._data.id).show();
                    if(Store.getPage() == "/tariffs/collective/"){
                        $('#yandex-installers-map').hide();
                        $('.tarif-panel').show();
                    }
                });

                geoObjects.push(marker);
            });
            YandexMap.geoObjects = ymaps.geoQuery(geoObjects).addToMap(YandexMap.map);
            YandexMap.clusterer.add(geoObjects);
            YandexMap.map.geoObjects.add(YandexMap.clusterer);
        },
        render: function(){
            if(Store.getPage() != "/tariffs/collective/"){
                // $(".info-block__item--installer").hide();
                YandexMap.circle.geometry.setCoordinates(YandexMap.map.getCenter());
                var objectsInsideCircle = YandexMap.geoObjects.searchInside(YandexMap.circle);
                objectsInsideCircle.each(function(el) {
                    $("#installer-" + el.properties._data.id).show();
                });
            }
        }
    };
    if(typeof ymaps != 'undefined'){
        ymaps.ready(function() {
            Store.getList(function() {
                YandexMap.init();
                View.render();
                YandexMap.draw();
                YandexMap.render();
            });
        });

        YandexMap.searchBox = new google.maps.places.SearchBox(document.getElementById('search-address-installer'));
        YandexMap.searchBox.addListener('places_changed', function() {
            $(".info-block__item--installer").hide();
            YandexMap.setPosition(
                YandexMap.searchBox.getPlaces()[0].geometry.location.lat(),
                YandexMap.searchBox.getPlaces()[0].geometry.location.lng()
            );
        });

        YandexMap.searchBoxMobile = new google.maps.places.SearchBox(document.getElementById('search-address-installer-mobile'));
        YandexMap.searchBoxMobile.addListener('places_changed', function() {
            $(".info-block__item--installer").hide();
            YandexMap.setPosition(
                YandexMap.searchBoxMobile.getPlaces()[0].geometry.location.lat(),
                YandexMap.searchBoxMobile.getPlaces()[0].geometry.location.lng()
            );
        });

        $(document).on('click', '.info-block__item--installer .btn-delete', function(event) {
            event.preventDefault();
            $(this).parents('.info-block__item--installer').hide();
            if(Store.getPage() == "/tariffs/collective/"){
                $('#yandex-installers-map').show();
                $('.tarif-panel').hide();
            }
        });

        $(".map-wrap__type-btn--installers").click(function(event) {
            if(HistoryAPI.get('lat') != false && HistoryAPI.get('lng') != false)
                YandexMap.setPosition(
                    HistoryAPI.get('lat'),
                    HistoryAPI.get('lng')
                );
        });

        $("body").on('click', '.installer-places-mobile-search', function(event) {
            event.preventDefault();
            var input = document.getElementById('search-address-installer-mobile');
            google.maps.event.trigger( input, 'focus');
            google.maps.event.trigger( input, 'keydown', {keyCode:13});
            $(this).parent().parent().parent().fadeOut(300);
            $('html,body').removeClass('hidden');

        });
    }
});
