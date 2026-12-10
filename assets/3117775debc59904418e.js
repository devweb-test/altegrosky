var TariffSlider = {
    object: $('.slider-range'),
    slider: null,
    points: [],
    values: [],
    value: 0,
    callback: function(){},
    setObject: function(obj){
        this.object = obj;
    },
    setValues: function(array){
        this.values = [];
        this.points = [];
        for (var i = 0; i < array.length; i++) {
            this.values.push(parseInt(array[i].PRICE));
        }
        this.values.sort(function(a, b) {
            return a - b;
        });
        var offset_step = 100 / (this.values.length - 1);
            offset = 0;
        $('.tarif-filter__values').html('');
        for (var i = 0; i < this.values.length; i++) {
            this.points.push(offset);
            $('.tarif-filter__values').append('<div class="tarif-filter__value" style="left: ' + offset + '%"></div>');
            offset += offset_step;
        }
        return this;
    },
    getValue: function(){
        var value_index = 0;
        var value_abs = 99999;
        for (var i = 0; i < this.points.length; i++) {
            var abs = Math.abs(this.value - this.points[i]);
            if(value_abs > abs){
                value_abs = abs;
                value_index = i;
            }
        }
        return this.values[value_index];
    },
    getSliderValue: function(){
        var value_index = 0;
        var value_abs = 99999;
        for (var i = 0; i < this.points.length; i++) {
            var abs = Math.abs(this.value - this.points[i]);
            if(value_abs > abs){
                value_abs = abs;
                value_index = i;
            }
        }
        return this.points[value_index];
    },
    getSliderIndex: function(){
        var value_index = 0;
        var value_abs = 99999;
        for (var i = 0; i < this.points.length; i++) {
            var abs = Math.abs(this.value - this.points[i]);
            if(value_abs > abs){
                value_abs = abs;
                value_index = i;
            }
        }
        return value_index;
    },
    setCallback: function(func){
        this.callback = func;
    },
    init: function(){
        this.slider = this.object.slider({
            range: 'max',
            step: .1,
            min: 0,
            max: 100,
            value: this.value,
            slide: function( event, ui ) {
                this.value = ui.value;
                $('.tarif-filter__price .sum').text(this.getValue());
                this.callback();
            }.bind(this),
            start: function(event, ui){
                $(".tarif-filter__slide .slider-range .ui-slider-handle").css('transition', 'none');
            },
            stop: function(event, ui){
                $(".tarif-filter__slide .slider-range .ui-slider-handle").css('transition', 'all 0.35s ease-out');
                this.slider.slider('value', this.getSliderValue());
            }.bind(this),
            change: function( event, ui ) {
                this.value = ui.value;
                $('.tarif-filter__price .sum').text(this.getValue());
                this.callback();
            }.bind(this)
        });
        this.slider.slider('value', 0);
    }
}

jQuery(document).ready(function($) {
    $(".btn-less").click(function(event) {
        var index = TariffSlider.getSliderIndex();
        if(index > 0)
            index--;
        TariffSlider.slider.slider('value', TariffSlider.points[index]);
    });
    $(".btn-more").click(function(event) {
        var index = TariffSlider.getSliderIndex();
        if(index < TariffSlider.values.length - 1)
            index++;
        TariffSlider.slider.slider('value', TariffSlider.points[index]);
    });
});
