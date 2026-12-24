/* SANDBOX UNIQUEMENT — galerie de test de la Saga (22/12/2026). Ne pas mettre en prod.
   Liste toutes les animations et 52 épisodes inventés, à regarder une par une ou à la suite.
   Ne touche à aucune donnée : tout est inventé en mémoire. */
'use strict';
(function(){
  /* Kitsune est toujours à la forme réellement débloquée par la personne ; seul le groupe « Les 9 évolutions » montre la suite */
  const XPR=Saga.xpActuel(),reel=e=>{e.xpApres=XPR;e.xpAvant=Math.max(0,XPR-e.xp);e.nivAvant=Saga.niveau(e.xpAvant);e.nivApres=Saga.niveau(XPR);e.forme=e.formeAvant=Saga.forme(e.nivApres.n);e.evolution=false;return e};
  let NVT=0;const A=Saga.annee().map(reel),un=f=>A.find(f),P=un(e=>e.type==='pieces'&&!e.boss),N=un(e=>e.xp>0&&e.type==='pieces');
  const DEC=['fox-bg-2','fox-bg-3','fox-bg-4','fox-bg','fox-bg-noel'],L=[],DS=i=>i>=50?4:i<1?4:i<13?3:i<26?0:i<39?1:2;
  const faire=(base,v,x,ex)=>{const e=JSON.parse(JSON.stringify(base));Object.assign(e.v,{fete:null,ciel:'clair'},v);Object.assign(e,{exemple:true,evolution:false},x);e.formeAvant=e.forme;if(ex)e.extrait=ex;return e};
  const mets=(g,ico,nom,f)=>L.push({g,ico,nom,f});
  const HS={combat:P,reflexion:un(e=>e.hs===0&&e.type!=='conges')||P,vie:P,vacances:un(e=>e.type==='conges')||P,fete:P};
  const ICG={golem:'🗂️',reveil:'⏰',araignee:'🕷️',hydre:'🐉',ombre:'🌑',gardien:'🛡️',dragon:'🔥'},TG={reflexion:'Épisodes calmes : réflexion',vie:'Épisodes calmes : la vie de tous les jours',vacances:'Épisodes calmes : les vacances',fete:'Épisodes calmes : les fêtes'};
  /* les heures affichées : les vraies semaines de la personne, à tour de rôle ; sinon des semaines d'exemple, avec sa convention */
  const VRAI=EPS.filter(e=>!e.exemple&&!e.vide).map(e=>JSON.parse(JSON.stringify(e))),vus0=new Set(),SEMS=VRAI.length?VRAI:A.filter(e=>{const k=e.hs+'|'+e.total;return !e.vide&&!vus0.has(k)&&vus0.add(k)}),pour=(g,i)=>{const l=g==='vacances'?SEMS.filter(e=>e.type==='conges'):g==='combat'?SEMS.filter(e=>e.type!=='conges'):SEMS;return (l.length?l:SEMS)[i%(l.length||SEMS.length)]};
  const ORD=SagaEp.liste.slice().sort((a,b)=>(a.g==='combat'?0:1)-(b.g==='combat'?0:1)||a.n-b.n);
  ORD.forEach((x,i)=>mets(x.m?x.arc+' ('+['charge de travail','journées trop longues','messages le soir','horaires qui changent','manque de repos','connaître ses droits','tout est urgent'][['golem','reveil','araignee','hydre','ombre','gardien','dragon'].indexOf(x.m)]+')':TG[x.g],x.m?ICG[x.m]:'🍃',(x.ch?x.ch+'. ':'')+x.t,()=>{const e=faire(pour(x.g,i)||HS[x.g],{},{ep:x.id,titre:x.t,decor:DEC[i%5]});if(NVT){e.niveauTest=NVT}return e}));
  [['Une carte commune',[1]],['Une carte rare',[30]],['Une carte épique',[37]],['Une carte légendaire',[46]],['Trois cartes d’un coup',[17,60,50]]].forEach(([n,c])=>mets('Les cartes à collectionner','🃏',n,()=>faire(P,{},{cartes:c},S=>[S.CA-.3,S.TOTAL])));
  for(let f=2;f<=10;f++)mets('Les 9 évolutions (en vrai, seulement celles débloquées)','✨',NOMS[f],()=>({forme:f}));
  'Ondes,Étoile,Spirale,Cercle magique,Couronne d’étoiles'.split(',').forEach((n,i)=>mets('Les passages de niveau','⬆️',n,()=>faire(N,{niveau:i},{decor:DEC[i],nivApres:Object.assign({},N.nivApres,{n:N.nivAvant.n+1})},S=>[S.XP-.2,S.XP+3])));
  A.forEach(e=>mets('Exemple d’une année (heures inventées)',ICOE(e),'Semaine '+e.numero+' : '+e.titre,()=>{e.exemple=true;return e}));

  let i=-1,suite=false;const $=k=>document.getElementById(k),el=(t,c,x)=>{const n=document.createElement(t);n.style.cssText=c||'';if(x!==undefined)n.textContent=x;return n};
  const sc=$('scene'),pan=el('div','position:absolute;inset:0;z-index:7;background:#0f0920;display:none;flex-direction:column'),tete=el('div','display:flex;gap:10px;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 8px) 12px 10px;border-bottom:1px solid rgba(255,255,255,.12)'),corps=el('div','overflow-y:auto;flex:1;padding:10px 14px 40px;-webkit-overflow-scrolling:touch');
  const f=el('button','','✕');f.className='rond';f.onclick=()=>{pan.style.display='none';accueil(EPS[EPS.length-1])};tete.append(f,el('b','flex:1;font-family:Lilita;font-weight:400;font-size:20px','Test : '+L.length+' vidéos'));
  const tout=el('button','','');tout.className='petit';const z=()=>{tout.textContent=suite?'À la suite : oui':'À la suite : non';tout.setAttribute('aria-pressed',suite)};z();tout.onclick=()=>{suite=!suite;z()};tete.append(tout);pan.append(tete,corps);sc.append(pan);
  const barre=el('div','position:absolute;z-index:8;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);display:none;gap:8px');[['◀',()=>va(i-1)],['↻ Revoir',()=>va(i)],['Liste',()=>ouvrir()],['Suivante ▶',()=>va(i+1)]].forEach(([t,g],k)=>{const b=el('button','background:rgba(14,8,30,.86);flex:'+(k===0?'0 0 52px':k===3?'1.4':'1')+';padding:0 6px',t);b.className='petit';b.onclick=g;barre.append(b)});sc.append(barre);
  {const h=el('div','','Kitsune de tous les jours, dans Fox (évolution puis balade)');h.className='sais';const gr=el('div','display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:6px');const va3=f=>{try{f?sessionStorage.setItem('FOX_TEST_FORME',f):sessionStorage.removeItem('FOX_TEST_FORME')}catch(e){}location.href='index.html'};
   for(let f=1;f<=10;f++){const b=el('button','padding:10px 0;min-height:44px',String(f));b.className='petit';b.setAttribute('aria-label','Voir la forme '+f+' dans Fox : '+NOMS[f]);b.onclick=()=>va3(f);gr.append(b)}
   const rz=el('button','width:100%;margin-bottom:14px','Remettre ma vraie forme dans Fox');rz.className='petit';rz.onclick=()=>va3(0);const gp=el('button','width:100%;margin-bottom:8px','🪝 Voir la montée au grappin dans Fox');gp.className='petit';gp.onclick=()=>{location.href='index.html#grappin'};corps.append(h,gr,gp,rz)}
  {const h=el('div','','Niveau de Kitsune dans les épisodes : regarde le même combat à deux niveaux différents');h.className='sais';const gr=el('div','display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-bottom:12px'),B=[];for(let f=0;f<=10;f++){const b=el('button','padding:10px 0;min-height:44px'+(f?'':';grid-column:span 2'),f?String(f):'Le mien');b.className='petit';b.setAttribute('aria-pressed',!f);b.onclick=()=>{NVT=f;B.forEach((x,k)=>{x.setAttribute('aria-pressed',k===f);x.style.background=k===f?'#ff9f2e':'';x.style.color=k===f?'#3d1c00':''})};B.push(b);gr.append(b)}B[0].style.background='#ff9f2e';B[0].style.color='#3d1c00';corps.append(h,gr)}
  {const h=el('div','margin:0 0 12px;font-size:14px;line-height:1.45;opacity:.85',VRAI.length?'Heures affichées : tes '+VRAI.length+' vraies semaines, à tour de rôle.':'Heures affichées : des semaines d’exemple (aucune heure saisie sur cet appareil), avec les taux de ta convention.');corps.append(h)}
  const vus=new Set(),lig=[];let g='';L.forEach((x,k)=>{if(x.g!==g){g=x.g;const n=L.filter(y=>y.g===g).length;const h=el('div','',g+' ('+n+')');h.className='sais';corps.append(h)}const b=el('button','');b.className='ep';const ic=el('span','background:rgba(255,255,255,.08)',x.ico);ic.className='ic';const t=el('span');t.className='t';t.append(el('b','',x.nom));const v=el('span','flex:none;font-size:13px;color:#9dffb0','');b.append(ic,t,v);b.onclick=()=>va(k);corps.append(b);lig.push([b,v])});
  function ouvrir(){arreter();ecran(null);barre.style.display='none';pan.style.display='flex';if(i>=0)corps.scrollTop=lig[i][0].offsetTop-corps.offsetTop-corps.clientHeight/2}
  function va(k){i=(k+L.length)%L.length;arreter();pan.style.display='none';barre.style.display='none';vus.add(i);lig[i][1].textContent='vu ✓';const e=L[i].f();if(e.forme&&!e.v)revoirForme(e.forme,true);else lancer(e);encours=true}
  let encours=false;const finiAvant=fini;
  window.fini=fini=function(){finiAvant();if(!encours)return;ecran(null);if(suite&&i<L.length-1)setTimeout(()=>{if(!jeu&&pan.style.display==='none')va(i+1)},700);else barre.style.display='flex'};
  const acc=accueil;window.accueil=accueil=function(e){encours=false;barre.style.display='none';acc(e)};
  const li=liste;window.liste=liste=function(){if(encours)return ouvrir();li();const b=el('button','width:100%;margin:0 0 12px;border-color:#7be0a0;color:#c9ffd9','🧪 Test Sandbox : toutes les vidéos');b.className='petit';b.onclick=ouvrir;$('corps').prepend(b)};
  $('bListe').onclick=$('bAutres').onclick=()=>liste();
  const b=el('button','width:100%;margin-top:14px;border-color:#7be0a0;color:#c9ffd9','🧪 Test Sandbox : toutes les vidéos');b.className='petit';b.onclick=ouvrir;document.querySelector('#accueil .bas').append(b);
  window.sagaDemo={L,va,ouvrir,ou:()=>i};if(/[?&]demo/.test(location.search))ouvrir();
})();
