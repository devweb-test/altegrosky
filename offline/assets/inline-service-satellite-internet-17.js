
	function checkPoliticssiu(){
		if(document.querySelector('[name="form_text_121"]').classList.contains('err')){
			document.querySelector('.form-politick.siu').classList.add('error')
		}else{
			document.querySelector('.form-politick.siu').classList.remove('error')
		}
		setTimeout(() => {
			if(document.querySelector('[name="form_text_121"]').classList.contains('err')){
				document.querySelector('.form-politick.siu').classList.add('error')
			}else{
				document.querySelector('.form-politick.siu').classList.remove('error')
			}
			if(document.querySelector('#politick-siu').checked){
				document.querySelector('[name="form_text_121"]').value = 'true'
			}else{
				document.querySelector('[name="form_text_121"]').value = ''
			}
		}, 1000);
	}
	function checksiu(){
		if(document.querySelector('#politick-siu').checked){
			document.querySelector('[name="form_text_121"]').value = 'true'
		}else{
			document.querySelector('[name="form_text_121"]').value = ''
		}
	}
