var url = 'https://lk.astrainternet.ru';

var doSearch = function (term) {
    $.ajax({
        url: url + "/api/sip/request",
        type: "POST",
        dataType: "json",
        data: {
            search:term
        },
        success: function(data) {
            console.log(data);
            if (data.fix == null && data.mobile == null)
            {

                // $('.dinamic-tarifs .gorod-name').html('Введите направление или номер в международном формате');
                $('.price-list-full').hide();

            } else {
                //$('.dinamic-tarifs .gorod-name').html(term);
                //$.each(data, function(e, index){alert(e)});
                //process mob
                $('.price-list-full').html('');
                if(data.mobile !== null){
                    $('.price-list-full').append(searchResultTemplate(data.mobile, 'Мобильные', data.mobile[0].price));
                }

                if(typeof data.fix !== 'undefined' && data.fix.length != 0) {
                    $('.price-list-full').append(searchResultTemplate(data.fix, 'Городские', data.fix[0].price));

                }

                $('.price-list-full').show();

            }

            $('.dinamic-tarifs .gorod-name').show();
            // $('.dinamic-tarifs .gorod-block').show();

        },
        complete: function(){
            ask = true;
        }
    });
};
var searchResultTemplate = function (rows, title, fprice){
    var html = '';

    if(rows.length > 0)
    {
        html += '<div class="price-block"><div class="price-block__header"><div class="price-block__type"><div class="price-block__type-title">Номера</div><div class="price-block__type-undertitle">'
            +title;
        html += '</div></div><div class="price-block__tarif">от '+ fprice + ' руб./мин.</div></div><div class="price-block__body">';

        for(var i = 0; i < rows.length; i++)
        {

                html += '<div class="price-block__row">';
                html += '<div class="price-block__row-title">' + rows[i].descr_dst + '</div>';
                html += '<div class="price-block__row-tarif">'+ rows[i].price +' руб./мин.</div>';
                html += '</div>';
        }
        html += '</div></div>';
    }
    return html;
};
jQuery(document).ready(function($) {
    $('#price-call__button').click(function (e) {
        e.preventDefault();
        doSearch($('#price-call__input').val());
    });
    $('#price-call__input').on('keypress', '', function (e) {
        if(e.which == 13 && $(this).val() != '') {
            // hit enter
            doSearch($(this).val());
        }
    })
});