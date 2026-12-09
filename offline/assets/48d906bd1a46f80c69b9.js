
; /* Start:"a:4:{s:4:"full";s:57:window.offlineAsset("https://altegrosky.ru/local/templates/.default/js/custom_new.js?17406363681758");s:6:"source";s:42:window.offlineAsset("https://altegrosky.ru/local/templates/.default/js/custom_new.js");s:3:"min";s:0:"";s:3:"map";s:0:"";}"*/
function  sendOtp() {
	let err=0;



	obj = {};
	$( "#fb-form-new" ).parent().parent().find('input').each(function( index ) {
		req = $( this ).attr('required');
		if (req=='required'){
			v = $( this ).val();
			n = $( this ).attr('name');
			if (v==''){
				console.log( index + ": " + $( this ).val() );
				$( this ).addClass('err');
				err=1;
			}
			else{
				$( this ).removeClass('err');
				obj[n]=v;
			}

				
		}
		else{
			v = $( this ).val();
			n = $( this ).attr('name');
			obj[n]=v;

		}
	  	
	});





	$( "#fb-form-new" ).parent().parent().find('textarea').each(function( index ) {
		req = $( this ).attr('required');
		if (req=='required'){
			v = $( this ).val();
			n = $( this ).attr('name');
			if (v==''){
				console.log( index + ": " + $( this ).val() );
				$( this ).addClass('err');
				err=1;
			}
			else{
				$( this ).removeClass('err');
				obj[n]=v;
			}
				
		}
		else{
			v = $( this ).val();
			n = $( this ).attr('name');
			obj[n]=v;

			console.log('v='+v);
			console.log('n='+n);
			if (n=='g-recaptcha-response'){

				if (v==''){
						err=1;
						$('#rc-anchor-container').addClass('err');
				}
			}
			

		}
	  	
	});


	if (err==0){




		console.log(obj);

		$.ajax({
			type: "POST",
			data: {
				"obj": obj,
			},
			dataType: "json",
			url: "/ajax/scr/sendOtp.php",
			beforeSend: function () {
				//$result.html('<div>Секунду...</div>');
			},
			success: function (data) {
	
				console.log(data);
				if (data.success){
					$( "#fb-form-new" ).parent().parent().html('<div class="resp">Спасибо! Ваша заявка принята.</div>');
				}




			},
		});


	}
	
}
/* End */
;; /* /local/templates/.default/js/custom_new.js?17406363681758*/
