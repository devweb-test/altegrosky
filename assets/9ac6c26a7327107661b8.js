var EquipmentFilter = {
    getActiveSatelliteID: function () {
        if ($('.satellite-filter .active').length>0) {
            return $('.satellite-filter .active').attr('id');
        }
        else {
            return false;
        }
    },
    handleChange: function () {
        if (this.getActiveSatelliteID() != false) {
            var active_satellite_id  = this.getActiveSatelliteID();
            $('.tools__list-item').each(function (key, val) {
                var satellite_ids = $(this).attr('data-satellite-ids');
                if(satellite_ids){
                    satellite_ids = satellite_ids.split(',');
                    if(satellite_ids.indexOf(active_satellite_id)!=-1){
                        $(this).show();
                    }
                    else{
                        $(this).hide();
                    }
                }
                else{
                    $(this).hide();
                }
            });
        }
        else{
            $('.tools__list-item').each(function (key, val) {
                $(this).show();
            });
        }
    },
    init: function () {
        this.handleChange();
    }
};
jQuery(document).ready(function($) {
    EquipmentFilter.init();

    //смена фильтра тарифа(безлим/лим/без абон)
    $('.satellite-filter div').click(function (e) {
        e.preventDefault();
        if($(this).hasClass("active")){
            $('.satellite-filter div').removeClass("active");
        }
        else{
            $('.satellite-filter div').removeClass("active");
            $(this).addClass("active");
        }
        HistoryAPI.set('satellite', EquipmentFilter.getActiveSatelliteID());
        // history.replaceState('', '', '?f='+EquipmentFilter.getActiveSatelliteID());
        EquipmentFilter.handleChange();
    });
    
    var hide_time = false;
    $('.satellite-equipment-mobile-radiobutton').click(function (e) {
        e.preventDefault();
        $('.satellite-filter--'+$(this).attr('code')).click();
        $('.satellite-equipment-mobile-radiobutton').removeClass('radio-span--active');

        if($('.satellite-filter--'+$(this).attr('code')).hasClass('active')){
            $(this).addClass('radio-span--active');
        }
        clearTimeout(hide_time);
        hide_time = setTimeout( function() {
            $('.filter-mobile__overlay').fadeOut(300);
            $('html,body').removeClass('hidden');
        } , 1000);
    })

});
