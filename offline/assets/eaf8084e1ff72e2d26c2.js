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
            window.offlineJSON($,window.offlineAsset("https://altegrosky.ru/ajax/map/satellites.php"))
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
        },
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
    var GoogleMap = {
        map: null,
        marker: null,
        searchBox: {},
        searchBoxMobile: {},
        polygons: [],
        position: {},
		overlay:[],
        //инициализация карты/маркера/событий
        init: function(){
            if(HistoryAPI.get('lng') != false && HistoryAPI.get('lat') != false){
                GoogleMap.position = new google.maps.LatLng(
                    parseFloat(HistoryAPI.get('lat')),
                    parseFloat(HistoryAPI.get('lng'))
                );
            }
			else if( Geoip.getCity().lat == undefined) {
                GoogleMap.position = new google.maps.LatLng(55.7560, 37.5992);
            }
			else {
                GoogleMap.position = new google.maps.LatLng(
                    parseFloat(Geoip.getCity().lat),
                    parseFloat(Geoip.getCity().lng)
                );
            }			
            $('.satellite-coordinate-lat').val(GoogleMap.position.lat().toFixed(4));
            $('.satellite-coordinate-lng').val(GoogleMap.position.lng().toFixed(4));

            GoogleMap.map = new google.maps.Map(
                document.getElementById('satellite-map'),
                {
                    scrollwheel: false,
            	    zoom: 3,
            	    center: GoogleMap.position,
            	    mapTypeId: google.maps.MapTypeId.ROADMAP,
            	    styles: [
            	       {
            	          "featureType": "administrative.country",
            	          "elementType": "labels",
            	          "stylers": [{"visibility": "off"}]
            	       },
            	       {
            	          "featureType": "administrative.country",
            	          "elementType": "geometry",
            	          "stylers": [{"visibility": "off"}]
            	       }
            	    ]
            	}
            );

            GoogleMap.marker = new google.maps.Marker({
        		position: GoogleMap.position,
        		draggable : true
        	});

            google.maps.event.addListener(GoogleMap.marker, 'drag', function(e){
                GoogleMap.position = e.latLng;

                $('.satellite-coordinate-lat').val(GoogleMap.position.lat().toFixed(4));
                $('.satellite-coordinate-lng').val(GoogleMap.position.lng().toFixed(4));
                $("#search-address-installer, #search-address-satellite, #search-address-satellite-mobile").val('');
                GoogleMap.render();
                GoogleMap.drawLineOnMap();
            });
            google.maps.event.addListener(GoogleMap.marker, 'dragend', function(e){
                GoogleMap.position = e.latLng;
                HistoryAPI.set('lat', GoogleMap.position.lat().toFixed(4));
                HistoryAPI.set('lng', GoogleMap.position.lng().toFixed(4));
                GoogleMap.render();
                GoogleMap.drawLineOnMap();
            });
        	GoogleMap.marker.setMap(GoogleMap.map);
        },
        //инициализация полигончиков
        draw: function(){
			var firstPol=0;
            Store.beams.forEach(function(beam, index) {				
                var polygon = new google.maps.Polygon({
                    id: beam.id,
                    name: beam.name,
                    paths: beam.points,
                    strokeColor: beam.color,
                    strokeOpacity: 0.8,
                    strokeWeight: 3,
                    fillColor: beam.color,
                    fillOpacity: beam.opacity/100,
                    diapason: beam.diapason,
                    polarity: beam.polarity,
                    signal: beam.signal,
                    type: beam.type,
                    satellite: beam.satellite,
                    visible: true,
                    show: function(){
                        if(!this.visible){
                            this.visible = true;
                            this.setMap(GoogleMap.map);
                        }else{
                            $("#beam-"+this.id).hide();
                        }
                        return this;
                    },
                    calc: function(){
                        var lat = GoogleMap.position.lat(),
                            lng = GoogleMap.position.lng(),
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
                            this.setMap(null);							
                           
                        }
						 $("#beam-"+this.id).hide();
                        return this;
                    }					
                });
                polygon.setMap(GoogleMap.map);
                GoogleMap.polygons.push(polygon);			
            });	
			
        },
        searchByCoordinates: function(){
            var lat = parseFloat($('.satellite-coordinate-lat').val()),
                lng = parseFloat($('.satellite-coordinate-lng').val());

            if(lat <= 0 || lng <= 0)
                return;

            GoogleMap.setPosition(new google.maps.LatLng(lat, lng));
            $("#map-page-search-address-satellite").val('');
        },
        setPosition: function(position){           
            GoogleMap.position = position;
            GoogleMap.marker.setPosition(position);
            GoogleMap.map.setCenter(position);
            GoogleMap.render();
            GoogleMap.drawLineOnMap();

            $('.satellite-coordinate-lat').val(GoogleMap.position.lat().toFixed(4));
            $('.satellite-coordinate-lng').val(GoogleMap.position.lng().toFixed(4));

            HistoryAPI.set('lat', position.lat().toFixed(4));
            HistoryAPI.set('lng', position.lng().toFixed(4));
        },
        //проверки всякие, что марка входит в полигончики
        render: function(){
            var satellites_diapasons = [];
            var satellites_active = [];
			var satellites_show_diam = [];
			var satellites_minAnt_maxSig = [];
			//var satellites = [];
            this.polygons.forEach(function(polygon, index){
                //смотрим входит ли точка в полигон
                if(google.maps.geometry.poly.containsLocation(GoogleMap.position, polygon)){		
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
										 GoogleMap.polygons[satellites_minAnt_maxSig[polygon.satellite]['ind']].hide();
										 GoogleMap.polygons[satellites_minAnt_maxSig[polygon.satellite]['ind']].show();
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
			if (GoogleMap.overlay != null)
			{
				for (var i in GoogleMap.overlay)
					GoogleMap.overlay[i].setMap(null);

				GoogleMap.overlay.splice(0, GoogleMap.overlay.length);
			}
			var satellites_diapasons = [];
            var satellites_active = [];
			var satellites_show_diam = [];
			var satellites = [];
            this.polygons.forEach(function(polygon, index){
                //смотрим входит ли точка в полигон
                if(google.maps.geometry.poly.containsLocation(GoogleMap.position, polygon)){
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
			var d = GoogleMap.position;		
			var tochkaSputnika = new google.maps.LatLng(0, degr);
			var g = new Array();

			// составные х и у маркера в радианах
			var radY = d.lat() * (Math.PI / 180);
			var radX = d.lng() * (Math.PI / 180);
			// составные х и у  точки спутника  в радианах
			var j = tochkaSputnika.lat() * (Math.PI / 180);
			var k = tochkaSputnika.lng() * (Math.PI / 180);
			var l = (k - radX);
			var m = (l * 180 / Math.PI).fixLon();
			l = m * (Math.PI / 180);
			var f = (l / 50);
			var o = radX;
			var q = radY;
			var p = new google.maps.LatLng(q / (Math.PI / 180), o / (Math.PI / 180));
			g.push(p);

			for (var n = 0; n < 50; n++)
			{
				q = q + f * Math.cos(q) / Math.tan(Math.PI - Math.atan(Math.tan(k - o) / Math.sin(q)));
				o = o + f;
				var p = new google.maps.LatLng(q / (Math.PI / 180), o / (Math.PI / 180));
				g.push(p)
			}
			var p = new google.maps.LatLng(0, k / (Math.PI / 180));
			g.push(p);
			poly = new google.maps.Polyline({path:g, strokeColor:b, strokeWeight:3, strokeOpacity:0.8});
			// здесь выводится линия до спутника
			poly.setMap(GoogleMap.map);
			GoogleMap.overlay.push(poly);
		}		
    }
    if(typeof google != 'undefined'){
        //инициализация
        GoogleMap.init();
        Store.init();
        //получение данных с сервера
        Store.getList(function(){
            //рисуем все после того как данные получены
            View.render();
            GoogleMap.draw();
            GoogleMap.render();
            GoogleMap.drawLineOnMap();
        });
        // поиск по гео объектам
        GoogleMap.searchBox = new google.maps.places.SearchBox(document.getElementById('search-address-satellite'));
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
        }

    }

    //фильтрация спутников
    $(document).on('change', '.sattelite-map-checkbox', function(event) {
        event.preventDefault();
        var filter = [];
        $('.sattelite-map-checkbox').each(function(index, el) {
            if($(this).prop('checked')){
                filter.push($(this).val())
            }
        });
        Store.filter.satellite = filter;
        HistoryAPI.set('satellite', filter);
        GoogleMap.render();
        GoogleMap.drawLineOnMap();
    });

    //фильтрация спутников (mobile)
    $(document).on('click', '.satellite-map-mobile-checkbox', function(event) {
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

    $('.satellite-coordinate-search').on("click", function(event) {
        google.maps.event.trigger('place_changed');
        GoogleMap.searchByCoordinates();
    });

    $('.satellite-coordinate-lat, .satellite-coordinate-lng').keyup(function(event) {
        if(event.keyCode == 13){
            GoogleMap.searchByCoordinates();
        }
    });

    $('#satellite-coordinate-search').on('click', function(event) {
        GoogleMap.searchByCoordinates();      
    });
    
    $("body").on('click', '.btn--query--add', function(event) {
        event.preventDefault();
        $(".connect").addClass('show');
    });

    $( ".satellite-coordinate-mobile-lat" ).bind( "change", function(event, ui) {
        $(".satellite-coordinate-lat").val($(this).val());
    });

    $( ".satellite-coordinate-mobile-lng" ).bind( "change", function(event, ui) {
        $(".satellite-coordinate-lng").val($(this).val());
    });

    $("body").on('click', '.satellite-coordinate-mobile-search', function(event) {
        event.preventDefault();
        $('.satellite-coordinate-search').click();
        $(this).parent().parent().fadeOut(300);
        $('html,body').removeClass('hidden');
    });

    $("body").on('click', '.satellite-places-mobile-search', function(event) {
        event.preventDefault();
        var input = document.getElementById('search-address-satellite-mobile');
        google.maps.event.trigger( input, 'focus');
        google.maps.event.trigger( input, 'keydown', {keyCode:13});
        $(this).parent().parent().parent().fadeOut(300);
        $('html,body').removeClass('hidden');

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
