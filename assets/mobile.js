/* Device layout guidance only. No account, session or private storage access. */
(function(root,factory){'use strict';
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else{root.EmDiaMobile=api;api.init();}
})(typeof window==='object'?window:globalThis,function(root){'use strict';
  const NOTICE_ID='em-dia-mobile-notice';
  let initialized=false,dismissed=false,notice=null;
  function desktopViewportOnPhone({screenWidth,screenHeight,layoutWidth,touch=false}={}){
    return touch===true&&Number.isFinite(screenWidth)&&Number.isFinite(screenHeight)&&Number.isFinite(layoutWidth)
      &&screenWidth>=240&&screenWidth<=600&&screenHeight>screenWidth
      &&layoutWidth>=760&&layoutWidth>=screenWidth*1.5;
  }
  function deviceMismatch(){
    let coarse=false;
    try{coarse=root.matchMedia?.('(any-pointer: coarse)').matches===true;}catch(_){/* Touch remains an optional fallback. */}
    return desktopViewportOnPhone({screenWidth:root.screen?.width,screenHeight:root.screen?.height,
      layoutWidth:root.document?.documentElement?.clientWidth||root.innerWidth,
      touch:coarse||root.navigator?.maxTouchPoints>0});
  }
  function dismiss(){dismissed=true;if(notice)notice.hidden=true;}
  function render(){
    const document=root.document;
    if(!document?.body||!document.createElement)return;
    const visible=!dismissed&&deviceMismatch();
    if(!visible){if(notice)notice.hidden=true;return;}
    if(!notice){
      notice=document.getElementById?.(NOTICE_ID)||document.createElement('aside');
      notice.id=NOTICE_ID;notice.className='mobile-view-notice';notice.setAttribute('aria-label','Visualização no celular');
      const text=document.createElement('p');
      text.textContent='A tela parece estar em modo computador. No menu do navegador, desmarque “Versão para computador” ou escolha “Solicitar Site Móvel”.';
      const close=document.createElement('button');
      close.type='button';close.className='icon-btn';close.setAttribute('aria-label','Fechar orientação de visualização');
      close.textContent='×';close.addEventListener('click',dismiss);
      notice.appendChild(text);notice.appendChild(close);
      if(!notice.parentNode)document.body.insertBefore(notice,document.body.firstChild);
    }
    notice.hidden=false;
  }
  function init(){
    if(initialized)return;initialized=true;
    if(root.document?.readyState==='loading')root.document.addEventListener('DOMContentLoaded',render,{once:true});else render();
    root.addEventListener?.('resize',render);root.addEventListener?.('orientationchange',render);root.addEventListener?.('pageshow',render);
  }
  return Object.freeze({desktopViewportOnPhone,init});
});
