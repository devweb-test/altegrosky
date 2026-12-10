
        window.forms = window.forms || [];
        window.forms.push({
            formContainer: '#form-container6',
            ajaxMode: true,
            captchaImg: '.captcha-image',
            captchaReload: '.captcha-reload',
            uri: 'https://altegrosky.ru/partner-anket/'
        });
        function checkPoliticsAnket(){
            if(document.querySelector('.politick-anket .form-group').classList.contains('has-error')){
                document.querySelector('.form-politick.anket').classList.add('error')
            }else{
                document.querySelector('.form-politick.anket').classList.remove('error')
            }
            setTimeout(() => {
                if(document.querySelector('.politick-anket .form-group').classList.contains('has-error')){
                    document.querySelector('.form-politick.anket').classList.add('error')
                }else{
                    document.querySelector('.form-politick.anket').classList.remove('error')
                }
                if(document.querySelector('#politick-anket').checked){
                    document.querySelector('.politick-anket .form-group input').value = 'true'
                }else{
                    document.querySelector('.politick-anket .form-group input').value = ''
                }
            }, 1000);
        }
        function checkAnket(){
            if(document.querySelector('#politick-anket').checked){
                document.querySelector('.politick-anket .form-group input').value = 'true'
            }else{
                document.querySelector('.politick-anket .form-group input').value = ''
            }
        }
    