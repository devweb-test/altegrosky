var TariffManager = {
    callback: function(){
    },
    setCallback: function(func){
        this.callback = func;
    },
    getActiveType: function(){
        return $(".tariff--filter--type.active").attr('code');
    },
    getActiveSatellite: function(){
        if($('.tariff--filter--satellite').length > 0)
            return $(".tariff--filter--satellite.active").attr('data-id');
        else
            false;
    },
    clearTariffSelection: function(){
        $('.tariff--table').removeClass('activetd');
        $(".tariff--slider").removeClass('info-block--checked');
        if(window.turbo_max_id !== -1)
            TariffManager.renderTurboTable(window.turbo_max_id);
    },
    selectTariff: function(id){
        this.clearTariffSelection();
        $('.tariff--slider--' + id)
            .removeClass('info-block__item--show')
            .addClass('info-block--checked')
            .find('.info-block__body').hide();

        $('.tariff--table--' + id).addClass('activetd');
        // TariffManager.renderFeatures(id);
        TariffManager.renderTurboTable(id);
    },
    getTariffSelectedName: function(){
        if($(".tariff--slider.info-block--checked").length > 0){
            return $(".tariff--slider.info-block--checked").find(".info-block__cell--nametarif").find('.info-block__value').first().text();
        }else if($(".tariff--table.activetd").length > 0){
            return TariffFilter.reset().filterById($(".tariff--table.activetd").attr("data-id")).NAME
        }else{
            return '';
        }
    },
    getTariffSelectedSatelliteData: function(){
        if($(".tariff--slider.info-block--checked").length > 0){
            return $(".tariff--slider.info-block--checked").find(".info-block__short").find('.info-block__short-item').first().text();
        }else if($(".tariff--table.activetd").length > 0){
            console.log(TariffFilter.reset().filterById($(".tariff--table.activetd").attr("data-id")));
            return TariffFilter.reset().filterById($(".tariff--table.activetd").attr("data-id")).NAME
        }else{
            return '';
        }
    },
    getEquipmentSelectedName: function(){
        if($(".tariff--equipment.info-block--checked").length > 0){
            return $(".tariff--equipment.info-block--checked").find(".info-block__cell--namecomplect").find('.info-block__value').first().text();
        }else{
            return '';
        }
    },
    // renderFeatures(id){
    //     var tariff = TariffFilter.reset().filterById(id);
    //     var features = [];
    //     features.push(tariff.SPEED_DESCRIPTION);
    //     features.push(tariff.UNLIMITED_NIGHT_DESCRIPTION);
    //     features.push(tariff.TURBO_DESCRIPTION);
    //     features.push(tariff.ADDITIONAL_INFO);
    //     $('.features__descr').html('');
    //     $(".features").hide();
    //     for (var i = 0; i < features.length; i++) {
    //         if(features[i].trim() != ''){
    //             if(i < 3)
    //                 $('.features__descr').append("<p><sup>" + (i+1) + "</sup> " + features[i] + "</p>");
    //             else
    //                 $('.features__descr').append("<p> " + features[i] + "</p>");
    //             $(".features").show();
    //         }
    //     }
    // },
    renderTurboTable: function(id){
        $(".table-option--turbo").hide();
        var tariff = TariffFilter.reset().filterById(id);
        if(tariff === undefined)
            return false;
        if(Array.isArray(tariff.TABLE_TURBO_OPTIONS)){
            var table = [];
            for (var i = 0; i < tariff.TABLE_TURBO_OPTIONS.length; i++) {
                table[i] = tariff.TABLE_TURBO_OPTIONS[i].split(';');
            }
            $(".table-option--turbo thead").html('');
            var tr = $('<tr></tr>');
            tr.append('<td>Опция «Турбо»</td>')
            for (var i = 0; i < table[0].length; i++) {
                tr.append('<td>' + table[0][i] + '</td>');
            }
            $(".table-option--turbo thead").append(tr);

            $(".table-option--turbo tbody").html('');
            for (var i = 1; i < table.length; i++) {
                var tr = $('<tr></tr>');
                for (var k = 0; k < table[i].length; k++) {
                    tr.append('<td>' + table[i][k] + '</td>');
                }
                $(".table-option--turbo tbody").append(tr);
            }

            $(".table-option--turbo").show();
        }
    }
}

jQuery(document).ready(function($) {
    $('.tariff--filter--type').click(function(event) {
        $('.tariff--filter--type').removeClass('active').removeClass('radio-span--active');
        $('.tariff--table--head').css("display", "none");
        // $(this).addClass('active');
        $('.tariff--filter--type--'+$(this).attr('code')).addClass('active');
        if($(this).hasClass('radio-span')){
            $(this).addClass('radio-span--active');
        }
        else{
            $('.tariff--filter--type--'+$(this).attr('code')+'.radio-span').addClass('radio-span--active');
        }
        $(".tarif-name--table").text($(this).text());
        $('.tariff--table--head--'+$(this).attr('code')).css("display", "");
        TariffManager.callback();
    });

    $('.tariff--filter--satellite').click(function(event) {
        $('.tariff--filter--satellite').removeClass('active');
        $(this).addClass('active');
        // TariffManager.callback();
    });

    //выбрать тариф в таблице
    $(".tariff--table").click(function(e) {
        var render = function(id){
            var tariff = TariffFilter.reset().filterById(id);
            var block = $(".tariff--slider--table");
            block.find('.info-block__value').eq(0).text(tariff.NAME);
            block.find('.info-block__value').eq(1).text(tariff.SPEED + " " + tariff.SPEED_UNITS);
            block.find('.info-block__value').eq(2).text(tariff.TRAFFIC);
            block.find('.info-block__value').eq(3).text(tariff.PRICE + " " + tariff.SUBSCRIPTION_FEE_TYPE);
            block.find('.info-block__panel--checked').find('.info-block__short-item').eq(0).text(satellites[tariff.SATELLITE].NAME);
        }

        e.preventDefault();
        TariffManager.selectTariff($(this).attr('data-id'));
        render($(this).attr('data-id'));
        $(".tariff--slider--table").delay(205).fadeIn(300);
        $('.tarif-panel__inner-row, .tarif-header-short, .view-list__wrap').slideUp(200)
            .animate(
                { opacity: 0 },
                { queue: false, duration: 130 }
            );
    });

    $(".tariff--slider--table .info-block__panel-link--back").click(function(event) {
        event.preventDefault();
        TariffManager.clearTariffSelection();
        $(this).parents(".tariff--slider--table").fadeOut(100);
        $('.tarif-panel__inner-row, .tarif-header-short, .view-list__wrap').slideDown(200)
            .animate(
                { opacity: 1 },
                { queue: false, duration: 130 }
            );
    });

    //выбрать тариф в слайдере
    $('.tariff--slider .info-block__panel-link--connect').click(function(e) {
        e.preventDefault();
        TariffManager.selectTariff($(this).attr('data-id'));
        setTimeout( function() {
            $('.tarif-panel__inner-row').slideUp(380)
    			.animate(
    				{ opacity: 0 },
                    { queue: false, duration: 150 }
    			);
        } , 400)
    });

    //снять выбор тарифа в слайдере
    $('.tariff--slider .info-block__panel-link--back').click(function(e) {
        e.preventDefault();
        TariffManager.clearTariffSelection();
        setTimeout( function() {
            $('.tarif-panel__inner-row').slideDown(380)
    			.animate(
    				{ opacity: 1 },
                    { queue: false, duration: 150 }
    			);
        } , 400);

    });

    //выбрать комплект
    $('.complect .info-block__panel-link--connect').click(function(e) {
        e.preventDefault();
        $(".tariff--equipment").removeClass('info-block--checked');
        var block = $(this).parents('.tariff--equipment');
        block.addClass('info-block--checked').removeClass('info-block__item--show')
            .find('.info-block__body').hide();
    });

    //снять выбор с комлекта
    $('.complect .info-block__panel-link--back').click(function(e) {
        e.preventDefault();
        $(".tariff--equipment").removeClass('info-block--checked');
        // $('.btn-orange.btn-connect').hide();
    });
});
