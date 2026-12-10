document.addEventListener('DOMContentLoaded', function () {
  
    var swiper = new Swiper('.swiper-container.service-slider', {
      //direction: 'vertical',
     // autoplay: {
     //    delay: 5000,
     //   disableOnInteraction: false,
     // },
     loop: true,
     //spaceBetween: 30,
    // centeredSlides: true,
    //spaceBetween: 20,
     // slidesPerView: "auto",
  //     pagination: {
  //       el: ".swiper_pagination_luch",
  //       type: "fraction",
  //     },
      navigation: {
        nextEl: '.outside-nav__next',
        prevEl: '.outside-nav__prev',
      },
      breakpoints:{
            300: {
                allowTouchMove: true,
                 slidesPerView: "1",
                 autoHeight: true,
                 spaceBetween: 40,
            },
            800: {
                allowTouchMove: true,
                 slidesPerView: "2",
                 autoHeight: true,
            },  
            1000: {
                allowTouchMove: true,
                 slidesPerView: "3",
                 autoHeight: true,
            },    
            1200: {
                allowTouchMove: true,
                 slidesPerView: "3",
                 autoHeight: true,
            },      
      }
    }); 
    
}, {once:true});