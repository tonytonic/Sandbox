/* SANDBOX UNIQUEMENT — galerie de test de la Saga (22/12/2026). Ne pas mettre en prod.
   Liste toutes les animations et 52 épisodes inventés, à regarder une par une ou à la suite.
   Ne touche à aucune donnée : tout est inventé en mémoire. */
'use strict';
(function(){
  const A=Saga.annee(),un=f=>A.find(f),P=un(e=>e.type==='pieces'),B=un(e=>e.type==='combat'),N=un(e=>e.xp>0&&e.type==='pieces');
  const DEC=['fox-bg-2','fox-bg-3','fox-bg-4','fox-bg','fox-bg-noel'],L=[];
  const faire=(base,v,x,ex)=>{const e=JSON.parse(JSON.stringify(base));Object.assign(e.v,{fete:null,ciel:'clair'},v);Object.assign(e,{exemple:true,evolution:false},x);e.formeAvant=e.forme;if(ex)e.extrait=ex;return e};
  const mets=(g,ico,nom,f)=>L.push({g,ico,nom,f}),R5=S=>(S.nj>=5?S.day(2):S.day(1))-.15;
  for(const f of EN3D)mets('Les Kitsune en 3D (marche et combat)','🦊',NOMS[f],()=>faire(B,{espece:f%7,fin:f%7,coup:f,allure:f%5},{decor:DEC[f%5],forme:f}));
  for(let f=2;f<=10;f++)mets('Les 9 évolutions','✨',NOMS[f],()=>({forme:f}));
  'L’Ombre de fatigue,Le Spectre du réveil,Le Dragon de brume,Le Golem des dossiers,L’Araignée des heures,Le Hibou de minuit,L’Hydre des plannings'.split(',').forEach((n,i)=>mets('Les monstres (combat entier)','👁️',n,()=>faire(B,{espece:i,fin:i,coup:i*2,ciel:['clair','nuit','orage','brume','clair','nuit','pluie'][i]},{decor:DEC[i%5],forme:EN3D[i],monstre:n.replace(/^(L’|Le )/,''),titre:n},S=>[S.OI-.3,S.TOTAL])));
  const G=un(e=>e.type==='contingent');if(G)mets('Les monstres (combat entier)','🛡️','Le Gardien du contingent',()=>faire(G,{},{},S=>[S.OI-.3,S.TOTAL]));
  const F=un(e=>e.type==='boss'&&!e.victoire);if(F)mets('Les monstres (combat entier)','🌙','Semaine sans repos : l’Ombre s’enfuit',()=>faire(F,{},{},S=>[S.OI-.3,S.TOTAL]));
  'Saut et sabre,Charge éclair,Boule d’énergie,Coup vers le ciel,Vrille,Météore,Foudre,Clones,Pluie de lames'.split(',').forEach((n,i)=>mets('Les attaques de Kitsune','⚔️',n,()=>faire(B,{espece:i%7},{decor:DEC[i%5],forme:EN3D[i%7]},S=>{S.sty[0]=i;return[S.K[0]-1,S.K[0]+1.3]})));
  'Double croix,Grande météorite,Pluie d’épées,Esprit du renard géant,Colonne de lumière,Tornade,Prison de glace'.split(',').forEach((n,i)=>mets('Les coups finaux','💥',n,()=>faire(B,{espece:(i+2)%7,fin:i},{decor:DEC[(i+1)%5],forme:EN3D[i]},S=>[S.FIN-1.4,S.FIN+2.4])));
  'Griffes,Boules d’ombre,Pics du sol,Éclairs noirs,Rayon des yeux,Ondes de choc'.split(',').forEach((n,i)=>mets('Les attaques des monstres','🌑',n,()=>faire(B,{espece:(i+1)%7},{decor:DEC[i%5],forme:EN3D[i]},S=>{S.oms[0]=i;return[S.M[0]-1.2,S.M[0]+1.2]})));
  'Papillons,Vol d’oiseaux,Baleine du ciel,Comète,Carpes volantes,Feu follet,Coffre surprise,Dragon de lumière,Tourbillon,Nuage grognon,Arc-en-ciel,Champignon géant,Portail'.split(',').forEach((n,i)=>mets('Les rencontres en chemin','🌈',n,()=>faire(P,{rencontre:i,allure:0},{decor:DEC[i%5],forme:EN3D[i%7]},S=>[R5(S)-.3,R5(S)+3.4])));
  'Marche,Course,Bonds,Roulade,Glissade,Danse,Vol'.split(',').forEach((n,i)=>mets('Les façons d’avancer','👣',n,()=>faire(P,{allure:i,rencontre:0},{decor:DEC[i%5],forme:i===6?5:[2,3,4,6,7,9][i]},S=>[S.D0-.5,S.day(4)])));
  'Feu de camp,Pêche,Nuit des étoiles,Lanternes,Bain chaud,Cerf-volant,Concert,Jardin,Montgolfières,Bulles,Goûter'.split(',').forEach((n,i)=>mets('Les soirées de repos','🔥',n,()=>faire(P,{repos:i,ciel:[2,3].includes(i)?'nuit':'clair'},{decor:DEC[i%5],forme:EN3D[i%7]},S=>[S.R-.4,S.R2])));
  [['Temps clair','clair',1],['Nuit étoilée','nuit',0],['Aurore boréale','aurore',3],['Coucher de soleil','couchant',1],['Brume','brume',0],['Pluie','pluie',0],['Orage','orage',2],['Tempête de neige','tempete',3]].forEach(([n,c,d],i)=>mets('Le temps qu’il fait','🌦️',n,()=>faire(P,{ciel:c,rencontre:5},{decor:DEC[d],forme:EN3D[i%7]},S=>[S.D0-.5,S.day(5)-.2])));
  Object.keys(FETES).forEach((k,i)=>mets('Les fêtes de l’année','🎉',FETES[k].replace('Spécial ',''),()=>faire(P,{fete:k,ciel:['an','national','etoiles','noel','halloween'].includes(k)?'nuit':'clair'},{decor:({an:4,noel:4,rois:3,crepes:3,amour:3,national:1,etoiles:1,musique:1,halloween:2})[k]===undefined?DEC[0]:DEC[({an:4,noel:4,rois:3,crepes:3,amour:3,national:1,etoiles:1,musique:1,halloween:2})[k]]},S=>[0,3.7])));
  'Ondes,Étoile,Spirale,Cercle magique,Couronne d’étoiles'.split(',').forEach((n,i)=>mets('Les passages de niveau','⬆️',n,()=>faire(N,{niveau:i},{decor:DEC[i],forme:EN3D[i],nivApres:Object.assign({},N.nivApres,{n:N.nivAvant.n+1})},S=>[S.XP-.2,S.XP+3])));
  A.forEach(e=>mets('Une année complète (52 épisodes entiers)',{calme:'🔥',conges:'🏰',pieces:'🪙',combat:'⚔️',boss:'👁️',contingent:'🛡️'}[e.type],e.numero+'. '+e.titre,()=>{e.exemple=true;return e}));

  let i=-1,suite=false;const $=k=>document.getElementById(k),el=(t,c,x)=>{const n=document.createElement(t);n.style.cssText=c||'';if(x!==undefined)n.textContent=x;return n};
  const sc=$('scene'),pan=el('div','position:absolute;inset:0;z-index:7;background:#0f0920;display:none;flex-direction:column'),tete=el('div','display:flex;gap:10px;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 8px) 12px 10px;border-bottom:1px solid rgba(255,255,255,.12)'),corps=el('div','overflow-y:auto;flex:1;padding:10px 14px 40px;-webkit-overflow-scrolling:touch');
  const f=el('button','','✕');f.className='rond';f.onclick=()=>{pan.style.display='none';accueil(EPS[EPS.length-1])};tete.append(f,el('b','flex:1;font-family:Lilita;font-weight:400;font-size:20px','Test : '+L.length+' vidéos'));
  const tout=el('button','','');tout.className='petit';const z=()=>{tout.textContent=suite?'À la suite : oui':'À la suite : non';tout.setAttribute('aria-pressed',suite)};z();tout.onclick=()=>{suite=!suite;z()};tete.append(tout);pan.append(tete,corps);sc.append(pan);
  const barre=el('div','position:absolute;z-index:8;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);display:none;gap:8px');[['◀',()=>va(i-1)],['↻ Revoir',()=>va(i)],['Liste',()=>ouvrir()],['Suivante ▶',()=>va(i+1)]].forEach(([t,g],k)=>{const b=el('button','background:rgba(14,8,30,.86);flex:'+(k===0?'0 0 52px':k===3?'1.4':'1')+';padding:0 6px',t);b.className='petit';b.onclick=g;barre.append(b)});sc.append(barre);
  {const h=el('div','','Kitsune de tous les jours, dans Fox (évolution puis balade)');h.className='sais';const gr=el('div','display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:6px');const va3=f=>{try{f?sessionStorage.setItem('FOX_TEST_FORME',f):sessionStorage.removeItem('FOX_TEST_FORME')}catch(e){}location.href='index.html'};
   for(let f=1;f<=10;f++){const b=el('button','padding:10px 0;min-height:44px',String(f));b.className='petit';b.setAttribute('aria-label','Voir la forme '+f+' dans Fox : '+NOMS[f]);b.onclick=()=>va3(f);gr.append(b)}
   const rz=el('button','width:100%;margin-bottom:14px','Remettre ma vraie forme dans Fox');rz.className='petit';rz.onclick=()=>va3(0);corps.append(h,gr,rz)}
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
