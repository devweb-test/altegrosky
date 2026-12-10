function getSort(x) {
    let url=window.location.href;

     if (url.indexOf("?") >= 0){

    let url_mass=url.split("?");

    

    let getPat=url_mass[1].split("&");
    let flag=0;
    for (let i = 0; i < getPat.length; ++i) {
       if (getPat[i].indexOf("sort") >= 0){
           getPat[i]='sort='+x;
           flag=1;
       }
    }
    if (flag==0){
        getPat.push('sort='+x);
    }
    let newGet=getPat.join('&');
     newUrl=url_mass[0]+'?'+newGet;

    }
    else{
      newUrl=url+'?sort='+x;    
    }


    window.location.href = newUrl;
}


function showFiltr(){
    document.querySelector('.bx-sidebar-block').classList.toggle('active');
}

function setClass(cl,el,noel){

    if (noel){

if (document.querySelector(el).classList.contains(cl)) {
    document.querySelector(el).classList.remove(cl);
    $('.det_el_opis_cont_str').removeClass('active');
}
else{


  document.querySelector(el).classList.add(cl);
  $('.det_el_opis_cont_str').addClass('active');
}


      
     
        
    }
}