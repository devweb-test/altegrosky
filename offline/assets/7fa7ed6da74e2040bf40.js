jQuery(document).ready(function($) {
    $('.friend').submit(function(event) {
        event.preventDefault();
        $.ajax({
            url: '/ajax/stock/friend.php',
            type: 'POST',
            data: $(this).serialize()
        })
        .done(function(result) {
            console.log(result);
            $('.friend').removeClass('show');
            $('.result').addClass('show');
        });

    });
});
