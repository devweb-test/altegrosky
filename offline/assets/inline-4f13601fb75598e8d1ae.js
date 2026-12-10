
    var delay_popup = 3000;
    setTimeout("document.querySelector('.over__iformation-block').style.display='inline-block'", delay_popup);
    $('.over__iformation-block .ok').click(function(){
		document.getElementById('myPopup').style.display = 'none';
	});
