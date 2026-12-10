var TariffFilter = {
    tariffs: [],
    reset: function(){
        this.tariffs = window.tariffs;
        return this;
    },
    setTariffs: function(tariffs){
        this.tariffs = tariffs;
        return this;
    },
    toArray: function(){
        return this.tariffs;
    },
    filterById: function(id){
        for (var i = 0; i < this.tariffs.length; i++) {
            if(parseInt(this.tariffs[i].ID) == parseInt(id)){
                return this.tariffs[i];
            }
        }
    },
    filterByPrice: function(value){
        var tariffs_valid = [];
        for (var i = 0; i < this.tariffs.length; i++) {
            if(parseInt(this.tariffs[i].PRICE) == parseInt(value)){
                tariffs_valid.push(this.tariffs[i]);
            }
        }
        this.tariffs = tariffs_valid;
        return this;
    },
    filterBySatellite: function(value){
        var is_array = false;
        if(Array.isArray(value)){
            if(value.length == 0)
                return this;

            is_array = true;
            for (var i = 0; i < value.length; i++)
                value[i] = parseInt(value[i]);
        }
        var tariffs_valid = [];
        for (var i = 0; i < tariffs.length; i++) {
            if(is_array){
                if(value.indexOf(parseInt(this.tariffs[i].SATELLITE)) != -1){
                    tariffs_valid.push(this.tariffs[i]);
                }
            }else{
                if(parseInt(this.tariffs[i].SATELLITE) == parseInt(value)){
                    tariffs_valid.push(this.tariffs[i]);
                }
            }
        }
        this.tariffs = tariffs_valid;
        return this;
    },
    filterByType: function(value){
        var tariffs_valid = [];
        for (var i = 0; i < this.tariffs.length; i++) {
            if(this.tariffs[i].TYPE_CODE == value){
                tariffs_valid.push(this.tariffs[i]);
            }
        }
        this.tariffs = tariffs_valid;
        return this;
    },
    renderTypes: function(){
        $(".tariff--filter--type").hide().removeClass('visible').removeClass('visible--first').removeClass('visible--last')
        for (var i = 0; i < this.tariffs.length; i++) {
            $(".tariff--filter--type--" + this.tariffs[i].TYPE_CODE).show().addClass('visible');
        }
        $(".btns-panel .tariff--filter--type.visible").first().addClass('visible--first');
        $(".btns-panel .tariff--filter--type.visible").last().addClass('visible--last');

        return this;
    },
    renderTable: function(){
        var features = {
            SPEED_DESCRIPTION: "",
            UNLIMITED_NIGHT_DESCRIPTION: "",
            TURBO_DESCRIPTION: "",
            ADDITIONAL_INFO: "",
        };

        $(".tariff--table").hide();
        for (var i = 0; i < this.tariffs.length; i++) {
            $(".tariff--table--" + this.tariffs[i].ID).show();

            if(this.tariffs[i].SPEED_DESCRIPTION.length > 0)
                features.SPEED_DESCRIPTION = this.tariffs[i].SPEED_DESCRIPTION;
            if(this.tariffs[i].UNLIMITED_NIGHT_DESCRIPTION.length > 0)
                features.UNLIMITED_NIGHT_DESCRIPTION = this.tariffs[i].UNLIMITED_NIGHT_DESCRIPTION;
            if(this.tariffs[i].TURBO_DESCRIPTION.length > 0)
                features.TURBO_DESCRIPTION = this.tariffs[i].TURBO_DESCRIPTION;
            if(this.tariffs[i].ADDITIONAL_INFO.length > 0)
                features.ADDITIONAL_INFO = this.tariffs[i].ADDITIONAL_INFO;
        }
        $('.features__descr').html('');
        if(features.SPEED_DESCRIPTION.length > 0)
            $('.features__descr').append("<p><sup>1</sup> " + features.SPEED_DESCRIPTION + "</p>");
        if(features.UNLIMITED_NIGHT_DESCRIPTION.length > 0)
            $('.features__descr').append("<p><sup>2</sup> " + features.UNLIMITED_NIGHT_DESCRIPTION + "</p>");
        if(features.TURBO_DESCRIPTION.length > 0)
            $('.features__descr').append("<p><sup>3</sup> " + features.TURBO_DESCRIPTION + "</p>");
        if(features.ADDITIONAL_INFO.length > 0)
            $('.features__descr').append("<p>" + features.ADDITIONAL_INFO + "</p>");
        return this;
    },
    renderSlider: function(){
        $(".tariff--slider").hide();
        for (var i = 0; i < this.tariffs.length; i++) {
            $(".tariff--slider--" + this.tariffs[i].ID).show();
        }
        return this;
    },
    renderSatellites: function(){
        $('.tariff-satellite').hide().removeClass('visible');
        for (var i = 0; i < this.tariffs.length; i++) {
            $(".tariff-satellite--" + this.tariffs[i].SATELLITE).show().addClass('visible');
        }
        return this;
    }
}
