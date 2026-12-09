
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
;
; /* Start:"a:4:{s:4:"full";s:85:window.offlineAsset("https://altegrosky.ru/bitrix/components/bitrix/map.yandex.view/templates/.default/script.js?16817168371540");s:6:"source";s:70:window.offlineAsset("https://altegrosky.ru/bitrix/components/bitrix/map.yandex.view/templates/.default/script.js");s:3:"min";s:0:"";s:3:"map";s:0:"";}"*/
if (!window.BX_YMapAddPlacemark)
{
	window.BX_YMapAddPlacemark = function(map, arPlacemark)
	{
		if (null == map)
			return false;

		if(!arPlacemark.LAT || !arPlacemark.LON)
			return false;

		var props = {};
		if (null != arPlacemark.TEXT && arPlacemark.TEXT.length > 0)
		{
			var value_view = '';

			if (arPlacemark.TEXT.length > 0)
			{
				var rnpos = arPlacemark.TEXT.indexOf("\n");
				value_view = rnpos <= 0 ? arPlacemark.TEXT : arPlacemark.TEXT.substring(0, rnpos);
			}

			props.balloonContent = arPlacemark.TEXT.replace(/\n/g, '<br />');
			props.hintContent = value_view;
		}

		var obPlacemark = new ymaps.Placemark(
			[arPlacemark.LAT, arPlacemark.LON],
			props,
			{balloonCloseButton: true}
		);

		map.geoObjects.add(obPlacemark);

		return obPlacemark;
	}
}

if (!window.BX_YMapAddPolyline)
{
	window.BX_YMapAddPolyline = function(map, arPolyline)
	{
		if (null == map)
			return false;

		if (null != arPolyline.POINTS && arPolyline.POINTS.length > 1)
		{
			var arPoints = [];
			for (var i = 0, len = arPolyline.POINTS.length; i < len; i++)
			{
				arPoints.push([arPolyline.POINTS[i].LAT, arPolyline.POINTS[i].LON]);
			}
		}
		else
		{
			return false;
		}

		var obParams = {clickable: true};
		if (null != arPolyline.STYLE)
		{
			obParams.strokeColor = arPolyline.STYLE.strokeColor;
			obParams.strokeWidth = arPolyline.STYLE.strokeWidth;
		}
		var obPolyline = new ymaps.Polyline(
			arPoints, {balloonContent: arPolyline.TITLE}, obParams
		);

		map.geoObjects.add(obPolyline);

		return obPolyline;
	}
}
/* End */
;; /* /local/templates/.default/js/custom_new.js?17406363681758*/
; /* /bitrix/components/bitrix/map.yandex.view/templates/.default/script.js?16817168371540*/
