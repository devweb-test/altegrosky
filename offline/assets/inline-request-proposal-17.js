
        window.forms = window.forms || [];
        window.forms.push({
            formContainer: '#form-container6',
            ajaxMode: true,
            captchaImg: '.captcha-image',
            captchaReload: '.captcha-reload',
            uri: 'https://altegrosky.ru/kp-request/'
        });
        function syncPolitickField(){
            var $real = document.querySelector('.politick-kp .form-group input');
            var $visible = document.querySelector('#politick-kp');
            if(!$real || !$visible) return;
            if($real.type === 'checkbox'){
                $real.checked = $visible.checked;
            } else {
                $real.value = $visible.checked ? 'true' : '';
            }
        }
        function updatePolitickErrorStyle(){
            var $visible = document.querySelector('#politick-kp');
            if(document.querySelector('.politick-kp .form-group').classList.contains('has-error') && !$visible.checked){
                document.querySelector('.form-politick.kp').classList.add('error')
            }else{
                document.querySelector('.form-politick.kp').classList.remove('error')
            }
        }
        function checkPoliticsKP(){
            syncPolitickField();
            updatePolitickErrorStyle();
        }
        function checkKP(){
            syncPolitickField();
            updatePolitickErrorStyle();
        }
    