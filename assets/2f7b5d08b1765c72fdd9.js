
jQuery(document).ready(function($) {

    //фильтр в новостях (мобильные)
    //открыть
    $('.filter-mobile__button').click(function() {
        $(this).parent().find('.filter-mobile__overlay').fadeIn(300);
        $('html,body').addClass('hiddens');
    });
    //закрыть
    $('.btn-back').click(function (e) {
        e.preventDefault();
        $('.filter-mobile__overlay').fadeOut(300);
        $('html,body').removeClass('hiddens');
        $('html, body').animate({ scrollTop: $('.tarif-panel').offset().top }, 0);
    });
});