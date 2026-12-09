
function checkPoliticssiu(button) {
    const form = button.closest('form');
    const checkbox = form.querySelector('.politick-checkbox');
    const label = form.querySelector('.form-politick.siu');
    // Находим блок ошибки внутри текущей формы
    const errorBlock = form.querySelector('.politics-error-message');

    if (!checkbox || !checkbox.checked) {
        if (label) label.classList.add('error');
        
        // Показываем текст ошибки под label
        if (errorBlock) {
            errorBlock.innerText = 'Необходимо дать согласие на обработку персональных данных.';
            errorBlock.style.display = 'block';
        }
        
        return false; // Отменяем отправку
    } else {
        if (label) label.classList.remove('error');
        
        // Скрываем текст ошибки, если всё заполнено
        if (errorBlock) {
            errorBlock.style.display = 'none';
            errorBlock.innerText = '';
        }
        
        return true; // Разрешаем отправку
    }
}

function checksiu(checkbox) {
    const form = checkbox.closest('form');
    const label = checkbox.closest('.form-politick.siu');
    const errorBlock = form.querySelector('.politics-error-message');
    
    if (checkbox.checked) {
        if (label) label.classList.remove('error');
        // Прячем ошибку в реальном времени, когда пользователь ставит галочку
        if (errorBlock) {
            errorBlock.style.display = 'none';
            errorBlock.innerText = '';
        }
    } else {
        if (label) label.classList.add('error');
        // Снова показываем, если пользователь снял галочку вручную
        if (errorBlock) {
            errorBlock.innerText = 'Необходимо дать согласие на обработку персональных данных.';
            errorBlock.style.display = 'block';
        }
    }
}
