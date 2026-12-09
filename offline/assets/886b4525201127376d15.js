$(document).ready(function() {
	$(document).on("submit", "[data-register-form]", function(event) {
		event.preventDefault();
		var form = $(event.currentTarget);
		$.post({
			url: form.attr("action"),
			data: form.serialize(),
			success: function(data) {
				if(data.STATUS == "registered") {
					form.replaceWith("<div class='success-text'>Ваша заявка на регистрацию отравлена администратору, после проверки вам придет письмо на почту и вы сможете зайти под своим логином и паролем. </div>");
					//setTimeout(function() {location.reload()}, 800);
				} else {
					form.replaceWith($(data));
				}
			}
		});
	});
	
	$(document).on("submit", "[data-auth-modal]", function(event) {
		event.preventDefault();
		var form = $(event.currentTarget);
		$.post({
			url: form.attr("action"),
			data: form.serialize(),
			success: function(data) {
             	if(data.STATUS == "authorized") {
					form.replaceWith("<div class='success-text'>Вы успешно авторизовались</div>");
					setTimeout(function() {location.reload()}, 800);
				} else {
                    //setTimeout(function() {location.reload()}, 800);
					form.replaceWith($(data));
				}
			}
		});
	});
	/* Offline: call tracking removed. */

  // Отслеживаем события копирования почты и телефона
	(function () {
	  // Указать идентификатор счётчика
	  const METRIKA_ID = 37690;

	  // Указать идентификаторы целей
	  const GOAL_COPY_MAIL = 'copyMail';
	  const GOAL_COPY_TEL = 'copyTel';

	  function sendGoal(goalName) {
	    if (typeof ym === 'function') {
	      ym(METRIKA_ID, 'reachGoal', goalName);
	    }
	  }

	  document.querySelectorAll('a[href^="mailto:"]').forEach(function (link) {
	    link.addEventListener('copy', function () {
	      sendGoal(GOAL_COPY_MAIL);
	    });
	  });

	  document.querySelectorAll('a[href^="tel:"]').forEach(function (link) {
	    link.addEventListener('copy', function () {
	      sendGoal(GOAL_COPY_TEL);
	    });
	  });
	})();

  // Проверяем запись в куках о посещении
  // Если запись есть - ничего не происходит
     if (!$.cookie('hideModal')) {
  // если cookie не установлено появится окно
  // с задержкой 5 секунд
    var delay_popup = 1000;
    setTimeout("document.querySelector('.bottom__cookie-block').style.display='inline-block'", delay_popup);
     }
     $.cookie('hideModal', true, {
	   // Время хранения cookie в днях
		expires: 30,
		path: '/'
	   });
	$('.bottom__cookie-block .ok').click(function(){
		$('.bottom__cookie-block').fadeOut();
	});

    // До этого места меняю про кукисы

	$('body').on('click', '.mfp-close', function() {
		var form = $(this).prev('form');
		if (!form.find('.alert-success').length) {
			if (form.attr('id') == 'form-container8') {
				yaCounter37690.reachGoal('ServiceRequestBreak');
			} else if (form.attr('id') == 'form-container9') {
				yaCounter37690.reachGoal('EquipmentRequestBreak');
			}
		}
	});

	$('body').on('click', '.faq-list__question', function() {
		$(this).toggleClass('active');
	});

	if ($(window).width() < 960) {
/* Offline: mobile menu is already in HTML. */

		$('body').on('click', '.mobile-menu .lvl1 > li', function () {
			$('.mobile-menu .lvl1 > li').addClass('hide');
			$(this).removeClass('hide').addClass('show').append('<span class="back">Назад</span>');
			$(this).css('opacity', 0).animate({'opacity': 1}, 300);
		});
		$('body').on('click', '.mobile-menu .lvl1 a', function (e) {
			e.stopPropagation();
		});
		$('body').on('click', '.mobile-menu .back', function (e) {
			e.stopPropagation();
			$(this).remove();
			$('.mobile-menu .lvl1 > li').removeAttr('class')
				.css('opacity', 0).animate({'opacity': 1}, 300);
		});
	}

	$(".read-more").click(function(event) {
		event.preventDefault();
	
		var $spoiler = $(this).closest(".spoiler");
	
		$spoiler.toggleClass("open");
	
		$(this).text(function(i, text) {
			return text === "Читать далее" ? "Свернуть" : "Читать далее";
		});
	});
});


function zagrPosle(x,el){
	console.log('zagr_'+el)
	$('.zagr_'+el).html('<img src="'+x+'" alt="" loading="lazy">');
}

function zagrPosle2(x,el){
	$('.zagr2_'+el).html(x);
}
