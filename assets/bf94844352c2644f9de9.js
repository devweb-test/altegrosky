//Тут вся работа с картами, включая стили вывода без стран //все баблим(замыкаем), зачем нам все в window.* ? :)
$(document).ready(function($) {
    //тут данные
    var Store = {
        satellites: {},
        diapasons: {},
        beams: [],
        filter: {
            satellite: []
        },
        init: function(){
            //window.store = this;
            //инициализация фильтра
            var satellite = HistoryAPI.get('satellite');
            if(satellite != false){
                this.filter.satellite = satellite.split(',');
            }
        },
        getList: function(onLoad){
            window.offlineJSON($,window.offlineAsset("https://altegrosky.ru/ajax/map/satellites_yandex.php"))
            .done(function(result) {
                Store.satellites = result.satellites;
                Store.diapasons = result.diapasons;
                Store.beams = result.beams;
                onLoad();
            });
        }
    };

    //для расчетов величин относительно позиции на карте
    var Calculator = {
        angle: function(degree, lat, lng){
            var toRad = Math.PI / 180.0,
                toDeg = 180.0 / Math.PI
                elevation = degree - lng;

            while (elevation < -180) {
                elevation += 360;
            }
            while (elevation > 180) {
                elevation -= 360;
            }
            elevation = Math.atan(
                (Math.cos(Math.acos((Math.cos(elevation * toRad) * Math.cos(lat * toRad)))) - 0.1513) / Math.sin(Math.acos((Math.cos(elevation * toRad) * Math.cos(lat * toRad))))) * toDeg;
            return elevation.toFixed(2);
        },
        //поиск доступных антенн в диапазоне
        antenna: function(diapason, angle){
            var result = false;

            if(Store.diapasons[diapason] === undefined)
                return result;

            if(Store.diapasons[diapason].possibility.length == 0)
                return result;

            angle = parseInt(angle);
            Store.diapasons[diapason].possibility.forEach(function(antenna){
                if(parseInt(antenna.degree_from) <= angle && angle <= parseInt(antenna.degree_to)){
                    if(!result || result > parseFloat(antenna.diametr))
                        result = parseFloat(antenna.diametr);
                }
            });
            if(result == false){
                return '<a href="#" class="btn--query--add">Уточняйте</a>'
            }else{
                return result + ' м';
            }
        },
        polarity: function(degree, lat, lng){
            var toRad = Math.PI / 180.0;

            var polarity = Math.atan(Math.sin(lng * toRad - degree * toRad) / Math.tan(lat * toRad)) / toRad;
            return polarity.toFixed(2) + ' °';
        },
        azimuth: function(degree, lat, lng){
            var toRad = Math.PI / 180.0;
            var azimuth =  (Math.PI + Math.atan( Math.tan( lng * toRad - degree * toRad) / Math.sin( lat * toRad))) / toRad;
            return azimuth.toFixed(2) + ' °';
        },
        distance: function(degree, lat, lng){
            return parseInt(6378.16 * Math.sqrt(
                Math.pow((42164 / 6378), 2) + 1 -
                    2 * (42164 / 6378) * Math.cos((lng - degree) * (Math.PI / 180)) * Math.cos(lat * (Math.PI / 180)))) + ' км';
        }
    }

    //первый рендеринг спутников
    var View = {
        render: function(){
            function renderBlockCell(title, value, modifier){
                var cell_title = $('<div></div>').addClass('info-block__title').text(title),
                    cell_value = $('<div></div>').addClass('info-block__value').addClass('satellite-value--' + modifier).text(value);
                return $('<div></div>').addClass('info-block__cell').append(cell_title).append(cell_value);
            }

            function renderTableCell(title, value, modifier){
                var cell_title = $('<div></div>').addClass('info-block__td').text(title),
                    cell_value = $('<div></div>').addClass('info-block__td').addClass('satellite-value--' + modifier).text(value);
                return $('<div></div>').addClass('info-block__tr').append(cell_title).append(cell_value);
            }

            function renderTableFiles(files){
                var file_list = $('<div></div>').addClass('info-block__td').addClass('info-block__filelist');
                files.forEach(function(file){
                    var file_name = $('<div></div>').addClass('info-block__filelist-title').text(file.name),
                        file_link = $('<a></a>').addClass('btn btn--transparent').text('Скачать').attr('href', file.src).attr('target', '_blank'),
                        file_row = $('<div></div>').addClass('info-block__filelist-row').append(file_name).append(file_link);
                    file_list.append(file_row);
                });
                return $('<div></div>').addClass('info-block__tr').append(file_list);
            }


            var satellite_container = $('.map-wrap__objects .info-block');
            // satellite_container.html('');
            Store.beams.forEach(function(beam){
                var satellite = Store.satellites[beam.satellite],
                    diapason = Store.diapasons[beam.diapason];
                var item = $('<div></div>').addClass('info-block__item')
                    .attr('id', 'beam-' + beam.id);

                var header = $('<div></div>').addClass('info-block__header')
                    // .append(
                        // renderBlockCell(
                            // 'Спутник',
                            // satellite.name + '/' + diapason.name + ' (' + beam.name + ')',
                            // 'name'
                        // )
                    // )
                    .append(renderBlockCell('Спутник',satellite.name,'name'))
                    .append(renderBlockCell('Угол места', '23.484 °', 'angle'))
                    .append(renderBlockCell('Поляризация', '5.4 °', 'polarity'))
                    //.append(renderBlockCell('Размер антенны', '0.74 м', 'antenna'))
                    .append(renderBlockCell('Азимут', '189.42 °', 'azimuth'))
                    .append(renderBlockCell('Луч', beam.name, 'beam'));

                var table = $('<div></div>').addClass('info-block__table')
                    .append(renderTableCell('Угол места', '23.484 °', 'angle'))
                    .append(renderTableCell('Азимут', '189.42 °', 'azimuth'))
                    .append(renderTableCell('Поляризация', '5.4 °', 'polarity'))
                    //.append(renderTableCell('Размер антенны', '10.74 м', 'antenna'))
                    .append(renderTableCell('Точка стояния', satellite.degree + ' ° в.д.', 'sat'))
                    .append(renderTableCell('Луч', beam.name, 'beam'))
                    .append(renderTableCell('Расстояние', '38911 км', 'distance'))
                    .append(renderTableFiles(satellite.files));

                var body = $('<div></div>').addClass('info-block__body').append(table);
                var panel = "<div class='info-block__panel'>"+
                        "<div class='info-block__cell'>"+
                            /*"<a href='/tariffs/personal/?satellite=" + beam.satellite + "' class='btn btn--blue'>Расчет КП</a>" +
                            "<a href='/tariffs/personal/?satellite=" + beam.satellite + "' class='btn btn--transparent2'>Тарифы</a>"*/
                            "<a href='/kp-request/' class='btn btn--blue'>Расчет КП</a>" +
                            "<a href='/tariff/' class='btn btn--transparent2'>Тарифы</a>"+
                        "</div><div>"+
                            "<a href='#' class='info-block__panel-link info-block__panel-link--show'>Информация спутника</a>" +
                        "</div>"+
                    "</div>";
                item.append(header).append(body).append(panel);
                satellite_container.append(item);
            });
        }
    }

    //вся работа с картами: инициализация, рисовка полигонов, показ нужных полигонов
    var YandexMap = {
        map: null,
        marker: null,
        //searchBox: {},
        //searchBoxMobile: {},
        polygons: [],
        position: {},
        overlay:[],
        //инициализация карты/маркера/событий
        init: function(){
            if(HistoryAPI.get('lng') != false && HistoryAPI.get('lat') != false){
                YandexMap.position = [
                    parseFloat(HistoryAPI.get('lat')),
                    parseFloat(HistoryAPI.get('lng'))
                ];
            }
			else if( Geoip.getCity().lat == undefined) {
                YandexMap.position = [55.7560, 37.5992];
            }
			else {
                YandexMap.position = [
                    parseFloat(Geoip.getCity().lat),
                    parseFloat(Geoip.getCity().lng)

                ];
            }
            $('.satellite-coordinate-lat-ya').val(YandexMap.position[0].toFixed(4));
            $('.satellite-coordinate-lng-ya').val(YandexMap.position[1].toFixed(4));

            YandexMap.map = new ymaps.Map(
                "satellite-map",
                {
            	    zoom: 3,
            	    center: YandexMap.position,
                    controls: ['rulerControl', 'typeSelector', 'zoomControl', 'fullscreenControl']
            	}
            );
            if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)){
                YandexMap.map.behaviors.disable('drag');
            }
            YandexMap.map.behaviors.disable('scrollZoom');

            YandexMap.marker = new ymaps.Placemark(
                YandexMap.position,
                {},
                {
                    draggable : true
                }
            );
            YandexMap.marker.events.add('drag', function(e){
                YandexMap.position = e.get('target').geometry.getCoordinates();

                $('.satellite-coordinate-lat-ya').val(YandexMap.position[0].toFixed(4));
                $('.satellite-coordinate-lng-ya').val(YandexMap.position[1].toFixed(4));
                $("#search-address-installer, #search-address-satellite, #search-address-satellite-mobile").val('');
                YandexMap.render();
                YandexMap.drawLineOnMap();
            });
            YandexMap.marker.events.add('dragend', function(e){
                YandexMap.position = e.get('target').geometry.getCoordinates();
                HistoryAPI.set('lat', YandexMap.position[0].toFixed(4));
                HistoryAPI.set('lng', YandexMap.position[1].toFixed(4));
                YandexMap.render();
                YandexMap.drawLineOnMap();
            });
            YandexMap.map.geoObjects.add(YandexMap.marker);
        },
        //инициализация полигончиков
        draw: function(){
            Store.beams.forEach(function(beam, index) {
                var polygon = new ymaps.Polygon(
                    [
                        beam.points
                    ],
                    {},
                    {
                        id: beam.id,
                        name: beam.name,
                        strokeColor: beam.color,
                        strokeOpacity: 0.8,
                        strokeWidth: 3,
                        fillColor: beam.color,
                        fillOpacity: beam.opacity/100,
                        diapason: beam.diapason,
                        polarity: beam.polarity,
                        signal: beam.signal,
                        type: beam.type,
                        satellite: beam.satellite,
                        visible: true
                    }
                );

                YandexMap.map.geoObjects.add(polygon);
                YandexMap.polygons.push(
                    {
                        id: beam.id,
                        name: beam.name,
                        paths: beam.points,
                        strokeColor: beam.color,
                        strokeOpacity: 0.8,
                        strokeWidth: 3,
                        fillColor: beam.color,
                        fillOpacity: beam.opacity/100,
                        diapason: beam.diapason,
                        polarity: beam.polarity,
                        signal: beam.signal,
                        type: beam.type,
                        satellite: beam.satellite,
                        visible: true,
                        polygon: polygon,
                        show: function(){
                            if(!this.visible){
                                this.visible = true;
                                this.polygon.options.set('visible', true);
                            }else{
                                $("#beam-"+this.id).hide();
                            }
                            return this;
                        },
                        calc: function(){
                            var lat = YandexMap.position[0],
                                lng = YandexMap.position[1],
                                satellite = Store.satellites[this.satellite],
                                angle = Calculator.angle(satellite.degree, lat, lng),
                                antenna = Calculator.antenna(this.diapason, angle);

                            $("#beam-" + this.id + ' .satellite-value--angle').text(angle + ' °');
                            $("#beam-" + this.id + ' .satellite-value--antenna').html(antenna);
                            $("#beam-" + this.id + ' .satellite-value--azimuth').text(Calculator.azimuth(satellite.degree, lat, lng));
                            $("#beam-" + this.id + ' .satellite-value--distance').text(Calculator.distance(satellite.degree, lat, lng));
                            if((beam.diapason == 1216 || beam.diapason == 190 || beam.diapason == 1349 || beam.diapason == 1350 || beam.diapason == 1398) && beam.polarity != ""){
                                $("#beam-" + this.id + ' .satellite-value--polarity').html(beam.polarity);
                            }else{
                                $("#beam-" + this.id + ' .satellite-value--polarity').text(Calculator.polarity(satellite.degree, lat, lng));
                            }

                            if(antenna == false){
                                return;
                            }else{
                                $("#beam-"+this.id).show();
                            }
                        },
                        hide: function(){
                            if(this.visible){
                                this.visible = false;
                                this.polygon.options.set('visible', false);
                            }
                            $("#beam-"+this.id).hide();
                            return this;
                        }
                    }
                );
            });
        },
        searchByCoordinates: function(){
            var lat = parseFloat($('.satellite-coordinate-lat-ya').val()),
                lng = parseFloat($('.satellite-coordinate-lng-ya').val());

            if(lat <= 0 || lng <= 0)
                return;

            YandexMap.setPosition([lat, lng]);
            $("#map-page-search-address-satellite").val('');
        },
        setPosition: function(position){
            YandexMap.position = position;
            YandexMap.marker.geometry.setCoordinates(position);
            YandexMap.map.setCenter(position);
            YandexMap.render();
            YandexMap.drawLineOnMap();

            $('.satellite-coordinate-lat-ya').val(YandexMap.position[0].toFixed(4));
            $('.satellite-coordinate-lng-ya').val(YandexMap.position[1].toFixed(4));

            HistoryAPI.set('lat', position[0].toFixed(4));
            HistoryAPI.set('lng', position[1].toFixed(4));
        },
        //проверки всякие, что марка входит в полигончики
        render: function(){
            var satellites_diapasons = [];
            var satellites_active = [];
            var satellites_show_diam = [];
            var satellites_minAnt_maxSig = [];
            //var satellites = [];
            var objectsInsidePolygon = {};
            var point = ymaps.geoQuery([
                {
                    type: 'Point',
                    coordinates: [YandexMap.position[0], YandexMap.position[1]]
                }
            ]);
            this.polygons.forEach(function(polygon, index){
                //смотрим входит ли точка в полигон
                objectsInsidePolygon = point.searchInside(polygon.polygon);

                if(objectsInsidePolygon.getLength()){
                    var sign_ind = [];
                    if(Store.filter.satellite.indexOf(polygon.satellite) != -1 || Store.filter.satellite.length == 0){
                        // if(satellites_diapasons.indexOf(polygon.satellite + '_' + polygon.diapason) == -1){
                        if(satellites_diapasons.indexOf(polygon.satellite + '_' + polygon.diapason) == -1 || satellites_diapasons.indexOf(polygon.satellite + '_' + polygon.diapason) == 0){
                            if(satellites_active.indexOf(parseInt(polygon.satellite)) == -1){
                                satellites_diapasons.push(polygon.satellite + '_' + polygon.diapason);
                                satellites_active.push(parseInt(polygon.satellite));
                                satellites_show_diam.push(Store.diapasons[polygon.diapason].possibility[0].diametr);
                                if(polygon.type == 'Расчетный, невидимый'){
                                    polygon.hide().calc();
                                }else{
                                    polygon.show().calc();
                                }
                                sign_ind['signal'] = polygon.signal;
                                sign_ind['ind'] = index;
                                satellites_minAnt_maxSig[polygon.satellite]=sign_ind;
                            }else if(satellites_show_diam[$.inArray(parseInt(polygon.satellite), satellites_active)]>Store.diapasons[polygon.diapason].possibility[0].diametr){
                                satellites_diapasons.push(polygon.satellite + '_' + polygon.diapason);
                                satellites_active.push(parseInt(polygon.satellite));
                                satellites_show_diam.push(Store.diapasons[polygon.diapason].possibility[0].diametr);
                                if(polygon.type == 'Расчетный, невидимый'){
                                    polygon.hide().calc();
                                }else{
                                    polygon.show().calc();
                                }
                            }else if(satellites_show_diam[$.inArray(parseInt(polygon.satellite), satellites_active)] == Store.diapasons[polygon.diapason].possibility[0].diametr){
                                if(satellites_minAnt_maxSig.length != 0){
                                    if(satellites_minAnt_maxSig[polygon.satellite]['signal'] < polygon.signal){
                                        if(polygon.type == 'Расчетный, невидимый'){
                                            polygon.hide().calc();
                                        }else{
                                            polygon.show().calc();
                                        }
                                        //polygon.show().calc();
                                        YandexMap.polygons[satellites_minAnt_maxSig[polygon.satellite]['ind']].hide();
                                        YandexMap.polygons[satellites_minAnt_maxSig[polygon.satellite]['ind']].show();
                                        sign_ind['signal'] = polygon.signal;
                                        sign_ind['ind'] = index;
                                        satellites_minAnt_maxSig[polygon.satellite]=[];
                                        satellites_minAnt_maxSig[polygon.satellite]=sign_ind;
                                    }else{
                                        if(polygon.type == 'Расчетный, невидимый'){
                                            polygon.hide();
                                        }else{
                                            polygon.show();
                                        }
                                        //polygon.show();
                                    }
                                }else{
                                    if(polygon.type == 'Расчетный, невидимый'){
                                        polygon.hide().calc();
                                    }else{
                                        polygon.show().calc();
                                    }
                                    //polygon.show().calc();
                                    sign_ind['signal'] = polygon.signal;
                                    sign_ind['ind'] = index;
                                    satellites_minAnt_maxSig[polygon.satellite]=sign_ind;
                                }
                            }
                            else{
                                if(polygon.type == 'Расчетный, невидимый'){
                                    polygon.hide();
                                }else{
                                    polygon.show();
                                }
                                // polygon.show();
                            }
                        }
                        else{
                            if(polygon.type == 'Расчетный, невидимый'){
                                polygon.hide();
                            }else{
                                polygon.show();
                            }
                            // polygon.show();
                        }
                    }else{
                        polygon.hide();
                    }
                }else{
                    polygon.hide();
                }
            });
            // filterTariff(satellites_active);     
        },
        drawLineOnMap: function(){
			if (YandexMap.overlay != null)
            {
				for (var i in YandexMap.overlay){
                    YandexMap.map.geoObjects.remove(YandexMap.overlay[i]);
                }
                YandexMap.overlay.splice(0, YandexMap.overlay.length);
			}
            var satellites_diapasons = [];
            var satellites_active = [];
            var satellites_show_diam = [];
            var satellites = [];
            var objectsInsidePolygon = {};
            var point = ymaps.geoQuery([
                {
                    type: 'Point',
                    coordinates: [YandexMap.position[0], YandexMap.position[1]]
                }
            ]);
            this.polygons.forEach(function(polygon, index){
                //смотрим входит ли точка в полигон
                objectsInsidePolygon = point.searchInside(polygon.polygon);
                if(objectsInsidePolygon.getLength()){
                    if(Store.filter.satellite.indexOf(polygon.satellite) != -1 || Store.filter.satellite.length == 0){
                        if(satellites_diapasons.indexOf(polygon.satellite + '_' + polygon.diapason) == -1){
                            if(satellites_active.indexOf(parseInt(polygon.satellite)) == -1){
                                satellites_diapasons.push(polygon.satellite + '_' + polygon.diapason);
                                satellites_active.push(parseInt(polygon.satellite));
                                satellites_show_diam.push(Store.diapasons[polygon.diapason].possibility[0].diametr);
                                satellites.push(Store.satellites[polygon.satellite]);
                            }
                            else if(satellites_show_diam[$.inArray(parseInt(polygon.satellite), satellites_active)]>Store.diapasons[polygon.diapason].possibility[0].diametr){
                                satellites_diapasons.push(polygon.satellite + '_' + polygon.diapason);
                                satellites_active.push(parseInt(polygon.satellite));
                                satellites_show_diam.push(Store.diapasons[polygon.diapason].possibility[0].diametr);
                                satellites.push(polygon.satellite);
                            }
                        }
                    }
                }
            });
            var		b 		= null;
            var		satInfo	= satellites[0];

            if (satInfo != undefined)
            {
                b = "#7D69A9"; // Цвет линии до спутника если спутник в зоне приема.
                ptcolor = "#535B64";
                var degr=satInfo.degree;
            }
            else
            {
                b = "#ff0000"; // Цвет линии до спутника если спутник в не зоны приема.
                ptcolor = "#ff0000";
                var degr=8;
            }
			var d = YandexMap.position;
			var tochkaSputnika = [0, degr];
            var g = new Array();

            // составные х и у маркера в радианах
			var radY = d[0] * (Math.PI / 180);
			var radX = d[1] * (Math.PI / 180);
            // составные х и у  точки спутника  в радианах
			var j = tochkaSputnika[0] * (Math.PI / 180);
			var k = tochkaSputnika[1] * (Math.PI / 180);
            var l = (k - radX);
            var m = (l * 180 / Math.PI).fixLon();
            l = m * (Math.PI / 180);
            var f = (l / 50);
            var o = radX;
            var q = radY;
			var p = [q / (Math.PI / 180), o / (Math.PI / 180)];
            g.push(p);

            for (var n = 0; n < 50; n++)
            {
                q = q + f * Math.cos(q) / Math.tan(Math.PI - Math.atan(Math.tan(k - o) / Math.sin(q)));
                o = o + f;
				var p = [q / (Math.PI / 180), o / (Math.PI / 180)];
                g.push(p)
            }
			var p = [0, k / (Math.PI / 180)];
            g.push(p);
            var poly = new ymaps.Polyline(
                g,
                {},
                {
                    draggable: true,
                    strokeColor: b,
                    strokeWidth: 3,
                    strokeOpacity: 0.8
                }
            );
            // здесь выводится линия до спутника
            YandexMap.map.geoObjects.add(poly);

            YandexMap.overlay.push(poly);
        }
    }
    if(typeof ymaps != 'undefined'){
        //инициализация
        ymaps.ready(function() {
            YandexMap.init();
            Store.init();
            //получение данных с сервера
            Store.getList(function(){
                //рисуем все после того как данные получены
                View.render();
                YandexMap.draw();
                YandexMap.render();
                YandexMap.drawLineOnMap();
            });
            // поиск по гео объектам
            /*GoogleMap.searchBox = new google.maps.places.SearchBox(document.getElementById('search-address-satellite'));
            GoogleMap.searchBox.addListener('places_changed', function() {
                console.log('places_changed');
                $("#search-address-installer").val($("#search-address-satellite").val());
                console.log('places_changed');
                GoogleMap.setPosition(GoogleMap.searchBox.getPlaces()[0].geometry.location);
            });

            if($("#search-address-satellite-mobile").length > 0){
                GoogleMap.searchBoxMobile = new google.maps.places.SearchBox(document.getElementById('search-address-satellite-mobile'));
                GoogleMap.searchBoxMobile.addListener('places_changed', function() {
                    $("#search-address-installer").val($("#search-address-satellite-mobile").val());
                    GoogleMap.setPosition(GoogleMap.searchBoxMobile.getPlaces()[0].geometry.location);
                });
            }*/
        });
    }

    //фильтрация спутников
    $(document).on('change', '.sattelite-map-checkbox-ya', function(event) {
        event.preventDefault();
        var filter = [];
        $('.sattelite-map-checkbox-ya').each(function(index, el) {
            if($(this).prop('checked')){
                filter.push($(this).val())
            }
        });
        Store.filter.satellite = filter;
        HistoryAPI.set('satellite', filter);
        YandexMap.render();
        YandexMap.drawLineOnMap();
    });

    //фильтрация спутников (mobile)
    $(document).on('click', '.satellite-map-mobile-checkbox-ya', function(event) {
        var SatNumb = this.getAttribute('code');
        var SatChkbox = $('.sattelite-map-checkbox--'+SatNumb);
        SatChkbox.click();
        if(SatChkbox.prop('checked')){
            $(this).addClass('radio-span--active');
        }
        else{
            $(this).removeClass('radio-span--active');
        }
    });

//    $('.satellite-coordinate-search').on("click", function(event) {
//        //google.maps.event.trigger('place_changed');
//        YandexMap.searchByCoordinates();
//    });

    $('.satellite-coordinate-lat-ya, .satellite-coordinate-lng-ya').keyup(function(event) {
        if(event.keyCode == 13){
            YandexMap.searchByCoordinates();
        }
    });

    $('#satellite-coordinate-search-ya').on('click', function(event) {
        YandexMap.searchByCoordinates();
    });

    $("body").on('click', '.btn--query--add', function(event) {
        event.preventDefault();
        $(".connect").addClass('show');
    });
});
Number.prototype.fixLon = function () {
    lon = this;
    while (lon < -180) {
        lon += 360
    }
    while (lon > 180) {
        lon -= 360
    }
    return lon
};
