
	function checkPoliticskp2(){
		if(document.querySelector('[name="form_text_121"]').classList.contains('err')){
			document.querySelector('.form-politick.kp2').classList.add('error')
		}else{
			document.querySelector('.form-politick.kp2').classList.remove('error')
		}
		setTimeout(() => {
			if(document.querySelector('[name="form_text_121"]').classList.contains('err')){
				document.querySelector('.form-politick.kp2').classList.add('error')
			}else{
				document.querySelector('.form-politick.kp2').classList.remove('error')
			}
			if(document.querySelector('#politick-kp2').checked){
				document.querySelector('[name="form_text_121"]').value = 'true'
			}else{
				document.querySelector('[name="form_text_121"]').value = ''
			}
		}, 1000);
	}
	function checkkp2(){
		if(document.querySelector('#politick-kp2').checked){
			document.querySelector('[name="form_text_121"]').value = 'true'
		}else{
			document.querySelector('[name="form_text_121"]').value = ''
		}
	}
