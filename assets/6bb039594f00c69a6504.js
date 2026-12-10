jQuery(document).ready(function($) {
    $(".header__menu-phone").click(function(event) {
        e.preventDefault();
        $(".connect").addClass('show');
    });


    if ( $(window).width() > 959 ) {
    	$('.main-slider__bxslider').bxSlider({
			'controls': false,
			'pager': true
		});
    } else {
    	$('.main-slider__bxslider').bxSlider({
			'controls': true,
			'pager': true
		});
    }

	$('.inner-slider__bxslider').bxSlider({
		'controls': false,
		'pagerCustom': '.bx-text',
		'pager': true
	});

	$('.inner-slider-2__bxslider').bxSlider({
		'controls': false,
		'pager': true
	});

	$('.adv__bxslider').bxSlider({
		'controls': false,
		'pager': true
	});

	$('.company__bxslider').bxSlider({
		'controls': true,
		'pager': true
	});

	$('.bxslider-3').bxSlider({
		'controls': false,
		'pager': true
	});

	$('.tarif-bxslider').bxSlider({
		'controls': true,
		'pager': false
	});

	$('.promo-bxslider').bxSlider({
		'controls': false,
		'pager': true
	});

	$('.droplist__item-title').click(function() {
		$(this).parent().toggleClass('show');
		$(this).parent().find('.droplist__item-wrap').slideToggle(300);
	});

	$('.droplist__item-wrap__item-title').click(function() {
		$(this).toggleClass('show-title');
		$(this).parent().find('.droplist__item-wrap__item-content').slideToggle(300);
	});

	$('.map-wrap__type-btn').click(function() {
		$('.map-wrap__type-btn').removeClass('active');
		$(this).addClass('active');

		$('.map-wrap__type-block').removeClass('active');
		$('.map-wrap__type-block--' + $(this).attr('block')).addClass('active');
	});

	$('.categories__item.active').find('.categories__item-text').show();

	$('.categories__item-title').click(function() {
		$(this).parent().toggleClass('active');
		$(this).parent().find('.categories__item-text').slideToggle(300);
	});

  $(document).on('click', '.map-wrap__objects .info-block__panel-link--show', function (e) {
    e.preventDefault();

    $(this).text($(this).text() == 'Информация спутника' ? 'Свернуть' : 'Информация спутника');

    var block = $(this).parents('.info-block__item');
    if(!block.hasClass('info-block__item--show')){
      block.addClass('info-block__item--show')
        .find('.info-block__body').slideDown(300);
    }else{
      block.removeClass('info-block__item--show')
        .find('.info-block__body').slideUp(300);
    }
  });

	//ползунок на тарифе
	$('.slider-range').slider({
	  range: 'max',
	  min: 1,
	  max: 5000,
	  value: 1390,
	  slide: function( event, ui ) {
	    $('.tarif-filter__price .sum').text(ui.value );
	  }
	});

	$('.tarif-filter__price .sum').text( $('.slider-range').slider('value') );

	//кастомизация форм
	// $('input[type="radio"]').styler();
	// $('input[type="checkbox"]').styler();

	//Открыть попап выбора города
	$('.topline__area-title').click(function(e) {
		e.preventDefault();

		$('.city').addClass('show');
	});

	//Закрыть попап выбора города
	$('.city__inner-header .close').click(function(e) {
		e.preventDefault();

		$(this).parent().parent().parent().removeClass('show');
	});

	//Приравнивание ширины попапа авторизации к ширине контента
	$('.cabinet').css('width', $('.container').width());
	$(window).resize(function () {
	    $('.cabinet').css('width', $('.container').width());
	});

	//Приравнивание ширины попапа авторизации к ширине контента
	$('.result').css('width', $('.container').width());
	$(window).resize(function () {
	    $('.result').css('width', $('.container').width());
	});


	//Открыть попап авторизации
	$('.header__support .user').click(function(e) {
		e.preventDefault();

		$('.cabinet').addClass('show');
	});

	//Закрыть попап авторизации
	$('.cabinet__inner-header .close').click(function(e) {
		e.preventDefault();

		$(this).parent().parent().parent().removeClass('show');
	});

	//Приравнивание ширины попапа подключения к ширине контента
	$('.connect').css('width', $('.container').width());
	$(window).resize(function () {
	    $('.connect').css('width', $('.container').width());
	});

	//Открыть попап подключения
	$('.btn-connect').click(function(e) {
		e.preventDefault();

		$('.connect').addClass('show');
	});

	//Закрыть попап подключения
	$('.connect .close').click(function(e) {
		e.preventDefault();

		$(this).parent().parent().parent().removeClass('show');
	});

	//Открыть попап подтверждения
	$('.geo .btn-orange').click(function(e) {
		e.preventDefault();

		$('.result').addClass('show');
	});

	//Закрыть попап подтверждения
	$('.result .close').click(function(e) {
		e.preventDefault();

		$(this).parent().parent().removeClass('show');
	});

	//Выпадающие панели кнопок у блоков оборудования
	$('.complect__list-item').hover(function() {
		$(this).toggleClass('zindex500');
	});

	//Подключить тариф
	$('.info-block__panel-link--connect').click(function(e) {
		e.preventDefault();
		$(this).parent().parent().addClass('info-block--checked');
	});

	$('.info-block__panel-link--back').click(function(e) {
		e.preventDefault();
		$(this).parent().parent().removeClass('info-block--checked');
	});

	$('.obj-list__item').hover(function() {
		$(this).toggleClass('zindex500');
	});

	//Подробнее о тарифе
	$('.more-tarif').click(function(e) {
		e.preventDefault();

		$(this).parent().parent().parent().parent().toggleClass('show');
		$(this).parent().parent().parent().parent().find('.tarif-descr').slideToggle(300);
	});

	//Особенности
	$('.features__title').click(function(e) {
		e.preventDefault();

		$(this).toggleClass('show');
		$(this).parent().find('.features__descr').slideToggle(300);
	});

	//Смена вида список/таблица
	$('.view-toggle__type').click(function() {
		$(this).toggleClass('type-list');

		$('.view-table').toggleClass('view-show');
		$('.view-list').toggleClass('view-show');
	});

	//Слайдер фотографий оборудования
	$('.tools-photo').bxSlider({
		'controls': false,
		'pager': true
	});

	//Инфо-блок
	$('.info-block__panel-link--show').click(function(e) {
		e.preventDefault();

		$(this).parent().parent().toggleClass('info-block__item--show');
		$(this).parent().parent().find('.info-block__body').slideToggle(300);
	});

	//Адаптивность: Мобильное меню
	$('.header__menu-open').click(function(e) {
		e.preventDefault();
		$('.menu-mobile').toggleClass('menu-mobile-show');
	});

	//Адаптивность: Открыть попап авторизации
	$('.header__menu-user').click(function(e) {
		e.preventDefault();

		$('.cabinet').addClass('show');
	});

	//Выбор тарифа в таблице
	$('.view-list__wrap table tr').click(function(e) {
		e.preventDefault();
		$('.view-list__wrap table tr td').removeClass('activetd');
		$(this).find('td').toggleClass('activetd');
	});

    //Скрытие шапки в попапе городов при скроллинге
    $('.city').scroll(function() {
        if ( $(this).scrollTop() > 5 ) {
            $('.city__inner-header').addClass('city__inner-header--hide');
            $('.close-hide').addClass('show');
        } else {
            $('.city__inner-header').removeClass('city__inner-header--hide');
            $('.close-hide').removeClass('show');
        }
    });
/*
	$(window).on('scroll', widgetTopUpdate);

		function widgetTopUpdate(){
			var windowTop = $(window).scrollTop();
			var blockTop = $(".close-hide.show").offset().top;
			var fromTop = 5;

			if(blockTop == 0)
				return;

			if(windowTop > blockTop - fromTop){
				this.setState({
					top: windowTop - blockTop + fromTop
				});
			}else{
				this.setState({
					top: 0
				});
			}
		};

*/
//закрытие попапа городов (мобильные)
	$('.city .btn-back').click(function(e) {
		e.preventDefault();
		$(this).parent().parent().fadeOut(300);
	});

	//закрытие мобильного меню\
	$('.menu-mobile__close').click(function() {
		$(this).parent().parent().parent().toggleClass('menu-mobile-show');
	});




	//Приравнивание ширины попапа подключения к ширине контента
	$('.friend').css('width', $('.container').width());
	$(window).resize(function () {
		$('.friend').css('width', $('.container').width());
	});

	//Открыть попап подключения
	$('.btn-friend').click(function(e) {
		e.preventDefault();

		$('.friend').addClass('show');
	});
	$(document).on( 'click', '.btn-show-popup', function(e){
		e.preventDefault();

		$('.friend').addClass('show');
	} );

	//Закрыть попап подключения
	$(document).on('click', '.friend .close', function (e) {
        e.preventDefault();

        $(this).parent().parent().parent().removeClass('show');
    });
    
    $('.models-panel__item label').click(function(){
	   if( $(this).parent().find('input[type="checkbox"]').is(':checked') ) {
	      $(this).parent().removeClass('active');
	   } else {
	      $(this).parent().addClass('active');
	   }
	});

});
