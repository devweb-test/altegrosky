
    var sect = 'https://altegrosky.ru/tariff-old/';
 	if(sect !== undefined ) {
    var activeMenu = document.querySelector( '.header-menu a[data-source-route="'+sect+'"]' ); if (activeMenu) activeMenu.parentElement.classList.add("active");
	}
