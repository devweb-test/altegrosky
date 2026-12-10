
    var delay_popup = 5000;
    setTimeout("document.querySelector('.over__iformation-block').style.display='inline-block'", delay_popup);
    //function showPopup() {
       // document.getElementById('myPopup').style.display = 'inline-block'; 
    //}
    //function closePopup() {
        //document.getElementById('myPopup').style.display = 'none';
    //}
	//setTimeout(showPopup, 3000);
    $('.over__iformation-block .ok').click(function(){
		document.getElementById('myPopup').style.display = 'none';
		//$('.over__iformation-block').fadeOut();
	});
