/* SimulHeures — La Saga de Kitsune : annonce dans le menu (22/12/2026)
   1re fois : on propose le jeu (« Voir mon épisode » ou « Non merci », demandé une seule fois).
   Ensuite, seulement si c'est activé : une fenêtre quand une semaine terminée donne un nouvel épisode.
   Réglage dans Paramètres du menu. Lit M1 et M2, n'écrit que la clé SAGA_ETAT. Demande js/saga-donnees.js. */
(function(){
  if(!window.Saga)return;
  var boite=null;
  function fermer(){if(boite){boite.remove();boite=null;document.removeEventListener('keydown',touche);}}
  function touche(e){if(e.key==='Escape'&&boite)boite.plusTard();}
  function el(t,css,txt){var n=document.createElement(t);n.style.cssText=css;if(txt!==undefined)n.textContent=txt;return n;}
  function montrer(a){
    var e=a.ep,prop=a.quoi==='proposer';if(boite)return;
    boite=el('div','position:fixed;inset:0;z-index:99990;background:rgba(6,3,16,.72);display:flex;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 16px) 18px calc(env(safe-area-inset-bottom,0px) + 16px);');
    boite.id='saga-annonce';boite.setAttribute('role','dialog');boite.setAttribute('aria-modal','true');boite.setAttribute('aria-labelledby','saga-t');
    var c=el('div','width:100%;max-width:380px;max-height:100%;overflow-y:auto;background:#150c2b;border:1px solid rgba(255,214,110,.55);border-radius:24px;color:#fff;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.6);');
    var h=el('div','height:190px;position:relative;overflow:hidden;border-radius:23px 23px 0 0;background:#20123f url(images/'+e.decor+'.jpg) 50% 62%/cover;');
    var im=el('img','position:absolute;left:50%;bottom:-6px;height:176px;transform:translateX(-50%);filter:drop-shadow(0 8px 10px rgba(0,0,0,.5));');im.src='images/saga/kitsune-'+(e.evolution?e.formeAvant:e.forme)+'.webp';im.alt='';h.appendChild(im);c.appendChild(h);
    var b=el('div','padding:18px 20px 20px;');
    b.appendChild(el('div','color:#ffd76a;font-size:13.5px;font-weight:800;',prop?'Nouveau : La Saga de Kitsune':'La Saga de Kitsune · épisode '+e.numero));
    var t=el('div','font-size:22px;font-weight:800;line-height:1.2;margin:4px 0 8px;',prop?'Ta semaine devient un épisode':e.titre);t.id='saga-t';b.appendChild(t);
    b.appendChild(el('div','font-size:14.5px;line-height:1.5;color:#d9d0f5;margin-bottom:16px;',prop?
      'Chaque semaine terminée, Kitsune vit tes heures dans un petit film de 30 secondes : pièces, combats, repos et évolutions. Il n’y a rien à faire, et tes heures ne sont jamais modifiées.':
      'Semaine du '+Saga.periode(e)+' : '+Saga.resume(e).replace(/^A/,'a')+'.'+(e.evolution?' Kitsune évolue !':'')));
    function bouton(txt,css,f){var x=el('button','display:block;width:100%;min-height:48px;border-radius:14px;font:inherit;font-weight:800;font-size:16px;cursor:pointer;touch-action:manipulation;'+css,txt);x.type='button';x.onclick=f;b.appendChild(x);return x;}
    var go=bouton(prop?'▶ Voir mon épisode':'▶ Regarder','border:0;background:linear-gradient(180deg,#ffe07a,#ff9f2e);color:#3d1c00;',function(){Saga.maj({actif:true});location.href='fox/saga.html?ep='+e.cle;});
    boite.plusTard=function(){
      if(prop){var n=(Saga.etat().nPropose||0)+1,d=new Date();Saga.maj({propose:d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2),nPropose:n});if(n>=2)Saga.maj({actif:false});}
      else Saga.plusTard(e);
      fermer();};
    if(prop)bouton('Non merci','margin-top:10px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;',function(){Saga.maj({actif:false});fermer();});
    else{bouton('Plus tard','margin-top:10px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;',boite.plusTard);
      bouton('Ne plus m’annoncer les épisodes','margin-top:4px;min-height:44px;border:0;background:transparent;color:#bfb3e2;font-weight:600;font-size:13.5px;',function(){Saga.maj({actif:false});fermer();});}
    if(prop)b.appendChild(el('div','font-size:12.5px;color:#a99fc9;margin-top:12px;line-height:1.4;','Tu peux changer d’avis dans Paramètres.'));
    c.appendChild(b);boite.appendChild(c);boite.addEventListener('click',function(x){if(x.target===boite)boite.plusTard();});
    document.body.appendChild(boite);document.addEventListener('keydown',touche);try{go.focus({preventScroll:true});}catch(x){}
  }
  /* Une autre fenêtre est ouverte (premier lancement, rappels, sauvegarde…) : on attend, on ne se superpose jamais */
  function occupe(){
    if(document.documentElement.classList.contains('sh-boot')||document.hidden)return true;
    var n=document.elementFromPoint(innerWidth/2,innerHeight/2);
    while(n&&n!==document.body&&n!==document.documentElement){var s=getComputedStyle(n);if(s.position==='fixed'&&(parseInt(s.zIndex,10)||0)>=100&&n.offsetWidth>innerWidth*.9&&n.offsetHeight>innerHeight*.8)return true;n=n.parentElement;}
    var a=document.activeElement;return !!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
  }
  function verifier(){
    try{
      if(location.hash==='#sauvegarde')return;
      var a=Saga.annonce();if(!a||(a.quoi==='proposer'&&localStorage.getItem('MENU_MODE_PRO')==='1'))return;
      var n=0;(function essai(){if(boite)return;if(!occupe())return montrer(a);if(++n<12)setTimeout(essai,2500);})();
    }catch(e){console.warn('[Saga] annonce',e);}
  }
  /* Réglage dans Paramètres */
  window.sagaReglage=function(bascule){
    var b=document.getElementById('sagaOpt');if(bascule)Saga.maj({actif:Saga.etat().actif!==true});if(!b)return;
    var on=Saga.etat().actif===true;b.setAttribute('aria-pressed',on?'true':'false');b.textContent=on?'🎬 Annonces activées':'🎬 Annonces désactivées';
  };
  function pret(){window.sagaReglage();setTimeout(verifier,1400);}
  if(document.readyState==='complete')pret();else window.addEventListener('load',pret);
  window.addEventListener('pageshow',function(e){if(e.persisted)window.sagaReglage();});
})();
