
        window.forms = window.forms || [];
        window.forms.push({
            formContainer: '#form-container12',
            ajaxMode: true,
            captchaImg: '.captcha-image',
            captchaReload: '.captcha-reload',
            uri: 'https://altegrosky.ru/support-form/'
        });
        function checkPoliticskp5(){
            if(document.querySelector('.politick-kp5 .form-group').classList.contains('has-error')){
                document.querySelector('.form-politick.kp5').classList.add('error')
            }else{
                document.querySelector('.form-politick.kp5').classList.remove('error')
            }
            setTimeout(() => {
                if(document.querySelector('.politick-kp5 .form-group').classList.contains('has-error')){
                    document.querySelector('.form-politick.kp5').classList.add('error')
                }else{
                    document.querySelector('.form-politick.kp5').classList.remove('error')
                }
                if(document.querySelector('#politick-kp5').checked){
                    document.querySelector('.politick-kp5 .form-group input').value = 'true'
                }else{
                    document.querySelector('.politick-kp5 .form-group input').value = ''
                }
            }, 1000);
        }
        function checkkp5(){
            if(document.querySelector('#politick-kp5').checked){
                document.querySelector('.politick-kp5 .form-group input').value = 'true'
            }else{
                document.querySelector('.politick-kp5 .form-group input').value = ''
            }
        }
    