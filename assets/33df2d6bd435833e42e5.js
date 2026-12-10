var ApplicationHandler = {
    handle: function (tariff_name, tariff_satellite_data, equip_name, stock_name, add_service_name, service_name, installer_name, installer_address, installer_phone, installer_site, station_id, case_name, base_station_name, region) {
        var full_name = $('input[name = "name"]').val();
        var phone = $('input[name = "phone"]').val();
        var time = $('input[name = "time"]').val();
        var email = $('input[name = "email"]').val();
        // var referer = document.referrer;
        var path = window.location.pathname;
        $.ajax({
            url: '/ajax/application-popup/application-add.php',
            type: 'POST',
            data: {
                full_name: full_name,
                phone: phone,
                time: time,
                email: email,
                tariff_name: tariff_name,
                tariff_satellite_data: tariff_satellite_data,
                equip_name: equip_name,
                stock_name: stock_name,
                add_service_name: add_service_name,
                service_name: service_name,
                installer_name: installer_name,
                installer_address: installer_address,
                installer_phone: installer_phone,
                installer_site: installer_site,
                station_id: station_id,
                case_name: case_name,
                base_station_name: base_station_name,
                // referer: referer,
                region: region,
                path: path
            }
        })
        .done(function (result) {
            // console.log(result);
        });
    }
};

jQuery(document).ready(function($) {
    $('.connect__inner-wrap .btn-orange').click(function (e) {
        e.preventDefault();
        var f = true;
        if($('input[name = "name"]').val().length == 0){
            $('input[name = "name"]').parent().parent().addClass('error');
            f = false;
        } else {
            $('input[name = "name"]').parent().parent().removeClass('error');
        }

        if($('input[name = "phone"]').val().length == 0){
            $('input[name = "phone"]').parent().parent().addClass('error');
            f = false;
        } else {
            $('input[name = "phone"]').parent().parent().removeClass('error');
        }

        var email = $('input[name = "email"]').val();
        regEx = /\S@\S/;
        if((email.length == 0) || (!regEx.test(email))){
            $('input[name = "email"]').parent().parent().addClass('error');
            f = false;
        }
        else{
            $('input[name = "email"]').parent().parent().removeClass('error');
        }

        if(f)
        {
            $('.connect').removeClass('show');
            $('.result').addClass('show');
            setTimeout( function() {
                $('.result').removeClass('show');
            } , 7000)
            if(!($(this).attr('data-tariff-selected'))){
                var tariff_name = TariffManager.getTariffSelectedName();
            }
            else{
                var tariff_name = $(this).attr('data-tariff-selected');
            }

            var tariff_satellite_data = TariffManager.getTariffSelectedSatelliteData();
            var equip_name = TariffManager.getEquipmentSelectedName();
            equip_name = equip_name?equip_name:$(this).attr('data-equip-selected');
            var stock_name = $(this).attr('data-stock-name');
            var service_name = $(".tariff--equipment.info-block--checked").attr('service');
            var add_service_name = $(this).attr('data-service-name');
            var installer_name = $(this).attr('data-installer-name');
            var installer_address = $(this).attr('data-installer-address');
            var installer_phone = $(this).attr('data-installer-phone');
            var installer_site = $(this).attr('data-installer-site');
            var station_id = $(this).attr('data-station-id');
            var case_name = $(this).attr('data-case-name');
            var base_station_name = $(this).attr('data-base-station-name');
            var region = $(this).attr('data-region');
            ApplicationHandler.handle(tariff_name, tariff_satellite_data, equip_name, stock_name, add_service_name, service_name, installer_name, installer_address, installer_phone, installer_site, station_id, case_name, base_station_name, region);
        }
        $("body").removeClass("overflowhidden");
    });

    $('.btn--montage').click(function(event) {
        event.preventDefault();
        if($(this).hasClass('active')){
            $(this).removeClass('active');
            $(this).find('span').text($(this).attr('text'));
            $(this).find('div').removeClass('btn-minus').addClass('btn-plus');

            var block = $(this).parents('.tariff--equipment');
            block.attr("service", '');
            var value = block.find('.info-block__cell--price').find('.info-block__value');
            block.find('.info-block__cell--price').find('.info-block__title').hide();
            value.show().text(value.attr('price'));
            block.find(".info-block__cell--btn").hide();
        }else{
            $(this).addClass('active');
            $(this).attr('text', $(this).find('span').text());
            $(this).find('span').text('Отменить монтаж');
            $(this).find('div').removeClass('btn-plus').addClass('btn-minus');

            var block = $(this).parents('.tariff--equipment');
            block.attr("service", 'Монтаж');
            var value = block.find('.info-block__cell--price').find('.info-block__value');
            block.find('.info-block__cell--price').find('.info-block__title').show();
            value.show().text(value.attr('price-montage'));
            block.find(".info-block__cell--btn").show();
        }
    });
    $('.tariff--equipment .info-block__cell--btn').click(function(event) {
        event.preventDefault();
        var block = $(this).parents('.tariff--equipment');
        block.find('.btn--montage').click();
    });

    $(".btn--query--add").click(function(event) {
        if($(this).hasClass('map')){
            if($(".map-wrap__type-btn.active").hasClass("map-wrap__type-btn--installers")){
                $('.connect__inner .btn-orange').attr('data-installer-name', "-1");
                $('.connect__inner .btn-orange').attr('data-installer-address', '');
                $('.connect__inner .btn-orange').attr('data-installer-phone', '');
                $('.connect__inner .btn-orange').attr('data-installer-site', '');
            }
            else{
                $('.connect__inner .btn-orange').attr('data-installer-name', '');
                $('.connect__inner .btn-orange').attr('data-installer-address', '');
                $('.connect__inner .btn-orange').attr('data-installer-phone', '');
                $('.connect__inner .btn-orange').attr('data-installer-site', '');
            }
        }
        $('.connect').addClass('show');
    });
    $('.tarifs-list__item .btn-connect').click(function () {
        $('.connect__inner .btn-orange').attr('data-tariff-selected', $(this).attr('data-code'));
    });

    $('.promo.btn-connect').click(function () {
        $('.connect__inner .btn-orange').attr('data-region', $(this).attr('data-region'));
    });

    // $('.complect .info-block__panel-link--connect').click(function () {
        // $('.connect__inner .btn-orange').attr('data-equip-selected', $(this).attr('data-name'));
    // });
    // $('.btn-show-popup.info-block__panel-link--connect').click(function () {//equip detail
    //     $('.connect__inner .btn-orange').attr('data-equip-selected', $(this).attr('data-equip-name'));
    // });
    // $('.tariffs .info-block__panel-link--connect').click(function () {
        // $('.connect__inner .btn-orange').attr('data-tariff-selected', $(this).attr('data-name'));
    // });

    $('.stock-view .btn-connect').click(function () {
        $('.connect__inner .btn-orange').attr('data-stock-name', $(this).attr('data-name'));
    });

    $('.tool-header .btn-connect').click(function () {
        $('.connect__inner .btn-orange').attr('data-equip-selected', $(this).attr('data-name'));
    });

    $('.service.btn-connect').click(function () {
        $('.connect__inner .btn-orange').attr('data-service-name', $(this).attr('data-service-name'));
    });

    $(document).on('click', '.btn-show-popup',function (e) {
        e.preventDefault();
        $('.connect__inner .btn-orange').attr('data-installer-name', $(this).attr('data-installer-name'));
        $('.connect__inner .btn-orange').attr('data-installer-address', $(this).attr('data-installer-address'));
        $('.connect__inner .btn-orange').attr('data-installer-phone', $(this).attr('data-installer-phone'));
        $('.connect__inner .btn-orange').attr('data-installer-site', $(this).attr('data-installer-site'));
    });

    $('.categories .btn-connect').click(function () {
        $('.connect__inner .btn-orange').attr('data-case-name', $(this).attr('data-case-name'));
    });
    $('.btn-connect').click(function () {
        if($(this).hasClass('call'))
            $('.connect__inner-header').html('<div class="close"></div> Перезвоните мне <div class="connect-under">Наш специалист свяжется с вами в ближайшее время</div>');
        else
            $('.connect__inner-header').html('<div class="close"></div> Оставить заявку <div class="connect-under">Наш специалист свяжется с вами в ближайшее время</div>');
    });

    Inputmask("+7 (999) 999-99-99").mask(".mobile-phone");//, {androidHack: "rtfm"}
    
    // $(".mobile-phone").mask("+7 (999) 999-99-99"); //old one mask

    $(".mobile-phone").focus(function () {
        // if($('input[name = "phone"]').attr('value')==""){
        //     $('input[name = "phone"]').attr('value','+7 (___) ___-__-__');
        // }
        $(this).siblings("span").hide();//hide placeholder
    });

    $(".mobile-phone").blur(function () {
        var RE = /\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}/g;
        if(!RE.test($('input[name = "phone"]').attr('value'))){
            $('input[name = "phone"]').attr('value', '').val('');
        }
        $(this).siblings("span").show();//show placeholder
    });
});
