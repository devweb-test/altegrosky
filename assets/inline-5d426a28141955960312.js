
    $(function (){
        $('.setFilterJs').click();
    })
var ua = window.navigator.userAgent;
    var msie = ua.indexOf("rv:");
    if (msie > 0) // If Internet Explorer, return version number
    {
       $('label[for=labelsqs1]').addClass('labelsqs1IE');
    }
