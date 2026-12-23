/* SimulHeures — La Saga de Kitsune : lecture des données (22/12/2026)
   Une semaine terminée = un épisode. Ce fichier LIT les heures du compteur annuel (M1) et des heures
   mensualisées (M2) et décide de l'histoire. Il n'écrit rien dans M1, M2 ou Fox : sa seule clé est SAGA_ETAT.
   Partagé par menu.html (annonce d'un nouvel épisode) et fox/saga.html (le jeu).
   - Semaine : commence le jour prévu par la convention (debutSemaine), comme M1.
   - Heures sup : extra − récup − absence (congé payé : règle CP_JURIS_<exercice>), M1 d'abord, sinon M2, jour par jour.
   - Limites strictes, mêmes règles que Fox (moteur .60) : 10 h par jour, 48 h par semaine, 44 h sur 12 semaines,
     7 jours d'affilée ; IDCC 3239 : seulement les plafonds de la convention, pas de contingent.
   - XP : mêmes plafonds et même courbe de niveau que Fox ; le total vient de rpg_xp. */
(function(root){
  'use strict';
  var RE=/^\d{4}-\d{2}-\d{2}$/, M2='CA_HS_TRACKER_V1_DATA_', CLE='SAGA_ETAT';
  function p2(n){return String(n).padStart(2,'0');}
  function iso(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());}
  function dat(k){return new Date(k+'T12:00:00');}
  function plus(k,n){var d=dat(k);d.setDate(d.getDate()+n);return iso(d);}
  function r2(x){return Math.round(x*100)/100;}
  function num(x){x=Number(x);return isFinite(x)&&x>0?x:0;}
  var FAUX=null; /* épisode d'exemple : données inventées, en mémoire seulement */
  function get(k){if(FAUX)return k in FAUX?FAUX[k]:null;try{return root.localStorage.getItem(k);}catch(e){return null;}}
  function json(k){try{var o=JSON.parse(get(k)||'null');return o&&typeof o==='object'?o:null;}catch(e){return null;}}
  function cles(){if(FAUX)return Object.keys(FAUX);var o=[];try{for(var i=0;i<root.localStorage.length;i++)o.push(root.localStorage.key(i));}catch(e){}return o;}

  /* Règles de la convention : même ordre que Fox (accord personnalisé, IDCC, droit commun) */
  function regles(){
    var def={seuil:35,taux1:25,palier1:8,taux_inter:null,palier_inter:0,taux2:50,contingent:220,maxHebdo:48,debutSemaine:1},r=null;
    var c=json('CCN_CUSTOM'); if(c&&num(c.seuil))r=c;
    if(!r&&root.CCN_API){try{r=root.CCN_API.getGroupeForCCN(parseInt(get('CCN_IDCC')||'0',10)||0);}catch(e){}}
    var o={},k;for(k in def)o[k]=def[k];if(r)for(k in r)if(r[k]!==null&&r[k]!==undefined)o[k]=r[k];
    return o;
  }
  function tranches(hs,r){
    var a=Math.min(hs,r.palier1),i=0,b=0,out=[];
    if(r.taux_inter&&r.palier_inter){i=Math.min(Math.max(hs-r.palier1,0),r.palier_inter);b=Math.max(hs-r.palier1-r.palier_inter,0);}
    else b=Math.max(hs-r.palier1,0);
    [[a,r.taux1],[i,r.taux_inter],[b,r.taux2]].forEach(function(x){x[0]=r2(x[0]);if(!(x[0]>0))return;
      var z=out[out.length-1];if(z&&z.taux===x[1])z.h=r2(z.h+x[0]);else out.push({h:x[0],taux:x[1]});});
    return out;
  }
  /* Courbe de Fox (fox/js/xp-system.js) */
  function besoin(n){return Math.floor(950+14*n);}
  function niveau(xp){var n=1,t=0;while(t+besoin(n)<=xp){t+=besoin(n);n++;}return {n:n,dans:Math.max(0,xp-t),besoin:besoin(n)};}
  function forme(n){return Math.min(10,Math.ceil(Math.min(Math.max(1,n),50)/5));}

  /* Tous les jours saisis : {date:{x,rec,abs,absHS,cp,src,ex}} */
  function jours(){
    var J={},ks=cles().sort(),m1=[],m2=[],vac={};
    ks.forEach(function(k){
      if(/^DATA_REPORT_\d{4}$/.test(k))m1.push(k.slice(-4));
      else if(k.indexOf(M2)===0&&/^\d{4}$/.test(k.slice(M2.length)))m2.push(k.slice(-4));
      else if(/^DTE_VACANCES_\d{4}$/.test(k)){var v=json(k)||{};for(var d in v)if(RE.test(d)&&v[d])vac[d]=1;}
    });
    m1.forEach(function(y){var o=json('DATA_REPORT_'+y)||{},juris=get('CP_JURIS_'+y)!=='false';
      for(var d in o){var e=o[d];if(!RE.test(d)||!e||typeof e!=='object')continue;
        var j={x:num(e.extra),rec:num(e.recup),abs:num(e.absent),cp:!!e.cp,src:'M1',ex:y};j.absHS=j.cp&&juris?0:j.abs;
        var a=J[d];if(a&&(a.x||a.rec||a.abs)&&!(j.x||j.rec||j.abs))continue;J[d]=j;}});
    m2.forEach(function(y){var o=json(M2+y)||{};
      for(var mk in o){if(!/^\d{4}-\d{2}$/.test(mk)||!o[mk]||!o[mk].days)continue;
        for(var q in o[mk].days){var h=num(parseFloat(o[mk].days[q])),n=parseInt(q,10);if(!h||!(n>=1&&n<=31))continue;
          var d=mk+'-'+p2(n);if(J[d])continue;J[d]={x:h,rec:0,abs:0,absHS:0,cp:false,src:'M2',ex:y};}}});
    return {J:J,vac:vac};
  }
  function decor(d){var x=dat(d),m=x.getMonth();if(m===11&&x.getDate()>=14)return 'fox-bg-noel';return ['fox-bg','fox-bg-2','fox-bg-3','fox-bg-4'][Math.floor(m/3)];}
  function semaineISO(d){var x=dat(d);x.setDate(x.getDate()-(x.getDay()+6)%7+3);var a=new Date(x.getFullYear(),0,4,12);return {n:1+Math.round(((x-a)/864e5-3+(a.getDay()+6)%7)/7),an:x.getFullYear()};}

  /* Variété : chaque élément tourne à son propre rythme (13 rencontres, 11 soirées, 7 démarches, 5 ciels…),
     donc deux semaines de suite ne se ressemblent jamais, et l'ensemble met des années à se répéter. */
  /* Les 52 histoires (js/saga-recits.js), dans l'ordre des semaines de l'année */
  var T_RECITS=['L’horloge têtue','Le bonhomme de neige frileux','La grande descente','Le bal sur la glace','La crêpe et la lune','Le livre qui chuchote','Une lettre pour la lune','La veilleuse de l’ours','Le masque d’or','La clé rouillée','Le rhume du dragon','Le printemps en retard','L’œuf mystérieux','Le poisson farceur','Le phare éteint','Le train des nuages','Le labyrinthe vert','Le muguet géant','Le robot rouillé','Le colis de la tortue','Tempête dans une théière','Le cerf-volant trop grand','L’abeille et la ville','La carte au trésor','Le concert de l’étang','La rivière sauvage','Le fantôme peureux','Le bouquet final','La baleine volante','La nuit sous la tente','Le puits aux étoiles','L’étoile filante','Le volcan ronfleur','Le marchand de sable','Le tableau vivant','L’école des monstres','L’échiquier géant','Le moulin sans vent','Le vieux chêne','Le grand parapluie','L’épave endormie','Les citrouilles en cavale','Le manoir aux mille portes','Le bal des fantômes','Le voleur de couleurs','Le grand tournoi','Le reflet farceur','La soupe impossible','L’araignée qui tricotait','La boîte à musique','L’atelier des jouets','Le traîneau en panne'];
  /* Un boss par limite, et seulement si elle est dépassée */
  var T_BOSS={repos:'L’Ombre de fatigue',semaine:'Le Golem des dossiers',jour:'Le Spectre du réveil',moyenne:'L’Hydre des plannings',contingent:'Le Gardien du contingent',zenji:'Zenji, le grand chef'};   /* zenji : plusieurs limites la même semaine */
  var CIELS={'fox-bg':['clair','aurore','brume','nuit','tempete'],'fox-bg-2':['clair','pluie','couchant','nuit','brume'],'fox-bg-3':['clair','couchant','orage','nuit','pluie'],'fox-bg-4':['clair','orage','brume','nuit','pluie'],'fox-bg-noel':['clair','aurore','tempete','nuit','brume']};
  var DATES={'01-01':'an','01-06':'rois','02-02':'crepes','02-14':'amour','03-20':'printemps','04-01':'avril','05-01':'muguet','06-21':'musique','07-14':'national','08-12':'etoiles','10-31':'halloween','12-25':'noel'};
  function paques(y){var a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;return y+'-'+p2(Math.floor(n/31))+'-'+p2(n%31+1);}
  function feteDe(jours){var f=null;jours.forEach(function(j){f=f||DATES[j.d.slice(5)]||(paques(+j.d.slice(0,4))===j.d?'paques':null);});return f;}

  function construire(auj){
    auj=auj||iso(new Date());
    var R=regles(),D=jours(),J=D.J,vac=D.vac,ds=(R.debutSemaine||1),ds0=ds%7;
    var dates=Object.keys(J).filter(function(d){return J[d].x||J[d].rec||J[d].abs;}).concat(Object.keys(vac)).sort();
    dates=dates.filter(function(d){return d<=auj;});
    if(!dates.length)return [];
    function lundi(d){var x=dat(d);return plus(d,-((x.getDay()-ds0+7)%7));}
    var c3239=!!R.sansContingent,maxSem=c3239?(R.maxHebdo||48):48,maxEnMoy=c3239&&!!R.maxHebdoMoyenne;
    var nMoy=c3239?(R.maxMoyenneSemaines||0):12,maxMoy=c3239?(R.maxMoyenne||48):44;
    var debut=lundi(dates[0]),lim=lundi(plus(auj,-7*156));if(debut<lim)debut=lim;
    var W=[],dernierAvecSaisie='',cum={},courant=lundi(auj);
    for(var w=debut;w<=courant;w=plus(w,7)){
      var ex='',bases={};
      var e={cle:w,fin:plus(w,6),jours:[],hs:0,total:0,conges:0,offs:0,saisies:0,src:{}},sx=0,sr=0,capJ=0,moy=0;
      for(var i=0;i<7;i++){
        var d=plus(w,i),j=J[d]||null;
        if(j){e.src[j.src]=1;ex=ex||j.ex;}
        var by=j?j.ex:d.slice(0,4);if(!(by in bases))bases[by]=Math.max(num(get('BASE_HEBDO_'+by)),R.seuil);
        var base=bases[by],bj=i<5?base/5:0,pause=0,h=bj;
        if(j){sx+=j.x;sr+=j.rec+j.absHS;capJ+=Math.min(5,j.x);pause=j.rec+j.abs;h=bj+j.x-pause;if(j.x||j.rec||j.abs)e.saisies++;}
        if(vac[d]&&!(j&&j.x)){pause=Math.max(pause,bj);h=0;}
        h=r2(Math.max(0,h));
        var libre=h===0,cong=libre&&i<5&&(pause>0);
        if(cong)e.conges++;if(libre)e.offs++;
        moy+=cong?bj:h; e.total+=h;
        /* Au-delà de 13 h, impossible avec 11 h de repos : la semaine a sans doute été saisie en une fois */
        e.jours.push({d:d,js:dat(d).getDay(),h:h,x:j?r2(j.x):0,conge:cong,cp:!!(j&&j.cp)||!!vac[d],groupe:h>13});
      }
      e.base=bases[ex]||Math.max(num(get('BASE_HEBDO_'+w.slice(0,4))),R.seuil);
      e.ex=ex||e.fin.slice(0,4);e.hs=r2(Math.max(0,sx-sr));e.total=r2(e.total);e.pourMoyenne=e.conges>=3?e.base:moy;
      e.xpH=Math.max(0,Math.min(35,capJ)-sr);
      e.enCours=w===courant;if(e.saisies||e.conges)dernierAvecSaisie=w;
      W.push(e);
    }
    /* Contingent : cumul de l'exercice, calé sur le total officiel du module */
    var tot={};W.forEach(function(e){tot[e.ex]=(tot[e.ex]||0)+e.hs;});
    var dec={};Object.keys(tot).forEach(function(y){var o=null;try{o=root.hsOfficiel&&!FAUX?root.hsOfficiel(y):null;}catch(x){}dec[y]=o&&o.total>tot[y]?o.total-tot[y]:0;});
    /* XP : le total de Fox moins ce qui a été gagné après chaque semaine */
    var an={},somme=0;W.forEach(function(e){var a=an[e.ex]||0,g=Math.min(e.xpH,Math.max(0,450-a));an[e.ex]=a+g;e.xp=Math.floor(g*100);somme+=e.xp;});
    /* Le total est celui de Fox, jamais plus : si Fox a déjà compté ces heures, on prend son XP tel quel ;
       sinon, ce qu'il créditera à sa prochaine ouverture (le plus grand des deux modules, sans les additionner). */
    var par={M1:0,M2:0};W.forEach(function(e){for(var m in e.src)par[m]+=e.xp;});
    var rpg=num(get('rpg_xp')),credit=Math.max(par.M1,par.M2),lc=json('FOX_LAST_CUMUL');
    var total=rpg&&lc&&Math.max(num(lc.m1),num(lc.m2))*100>=credit-50?rpg:Math.max(rpg,credit),reste=somme,energie=100;
    W.forEach(function(e,i){
      e.xpAvant=Math.max(0,total-reste);reste-=e.xp;var xp=e.xpApres=Math.max(0,total-reste);e.nivAvant=niveau(e.xpAvant);e.nivApres=niveau(xp);
      e.formeAvant=forme(e.nivAvant.n);e.forme=forme(e.nivApres.n);e.evolution=e.forme>e.formeAvant;
      cum[e.ex]=(cum[e.ex]===undefined?dec[e.ex]:cum[e.ex]);var av=cum[e.ex];cum[e.ex]=av+e.hs;
      e.contingent=c3239?null:{max:R.contingent,avant:r2(av),apres:r2(cum[e.ex]),pct:Math.round(cum[e.ex]/R.contingent*100)};
      e.franchi=!c3239&&e.hs>0&&av<=R.contingent&&cum[e.ex]>R.contingent;
      e.auDela=!c3239&&e.hs>0&&cum[e.ex]>R.contingent;
      e.tranches=tranches(e.hs,R);
      /* Limites dépassées */
      var L=[],pause=e.conges>=3;
      if(e.saisies&&!pause){
        if(!maxEnMoy&&e.total>maxSem)L.push({t:'semaine',max:maxSem,trop:r2(e.total-maxSem)});
        if(!c3239){
          var jl=e.jours.filter(function(j){return j.h>10&&!j.groupe;});if(jl.length)L.push({t:'jour',n:jl.length,h:Math.max.apply(null,jl.map(function(j){return j.h;})),max:10});
          if(e.jours.every(function(j){return j.h>0;}))L.push({t:'repos'});
        }
      }
      if(nMoy&&i>=nMoy-1&&e.hs>0){var s=0;for(var k=i-nMoy+1;k<=i;k++)s+=W[k].pourMoyenne;e.moyenne=r2(s/nMoy);if(e.moyenne>maxMoy)L.push({t:'moyenne',n:nMoy,max:maxMoy,h:e.moyenne});}
      e.limites=L;
      /* Une seule saisie dans la semaine : c'est peut-être toute la semaine notée d'un coup → on signale, sans boss */
      e.aVerifier=L.length===1&&L[0].t==='jour'&&e.saisies===1;
      var lourd=e.total>R.seuil+.6*(maxSem-R.seuil);
      e.type=pause?'conges':L.length&&!e.aVerifier?'boss':e.franchi?'contingent':e.hs===0?'calme':lourd||e.aVerifier?'combat':'pieces';
      /* Énergie : baisse avec les heures en plus, remonte avec le repos. Elle ne vient QUE du jeu. */
      e.energieAvant=energie;
      var bas=Math.max(6,energie-Math.round(e.hs*3+L.length*14)),rep=Math.max(0,e.offs)*9+(e.hs===0?14:0)+e.conges*7;
      energie=Math.min(100,bas+rep);e.energieBasse=bas;e.energie=energie;
      e.victoire=!(e.type==='boss'&&e.offs===0);
      e.decor=decor(plus(e.cle,3));var si=semaineISO(plus(e.cle,3));e.numero=si.n;e.saison=si.an;
      var n=Math.round(dat(e.cle).getTime()/6048e5),v=e.v={n:n,rencontre:n%13,repos:0,allure:0,ciel:CIELS[e.decor][n%5],niveau:n%5,fete:feteDe(e.jours),espece:0,fin:0};
      v.coup=n;v.fin=n%7;
      e.recit=(e.numero-1)%52;
      e.boss=null;if(e.type==='boss')['repos','semaine','jour','moyenne'].some(function(k){return L.some(function(l){return l.t===k;})?(e.boss=k,true):false;});else if(e.type==='contingent')e.boss='contingent';
      e.nLimites=L.length+(e.franchi?1:0);if(e.boss&&e.boss!=='repos'&&e.nLimites>1)e.boss='zenji';
      e.jourMax=r2(Math.max.apply(null,e.jours.map(function(j){return j.groupe?0:j.h;})));var jm=Math.round((e.jourMax-Math.floor(e.jourMax))*60);e.jourMax=Math.floor(e.jourMax)+' h'+(jm?' '+p2(jm):'');
      e.theme=e.boss||e.type;
      e.titre=e.boss?T_BOSS[e.boss]:T_RECITS[e.recit];
      e.src=Object.keys(e.src).join(' et ');e.ds=ds;e.seuil=R.seuil;e.maxSem=maxSem;e.maxEnMoy=maxEnMoy;e.c3239=c3239;
      /* pas de saisie récente : l'appli n'est plus remplie, on ne raconte rien */
      e.vide=!e.saisies&&!e.conges;
    });
    W.forEach(function(e,i){if(!e.vide)return;var a=0;for(var k=Math.max(0,i-3);k<i;k++)if(!W[k].vide)a=1;e.muet=!a;});
    return W.filter(function(e){return !e.enCours&&!e.muet;});
  }

  function faux(o,f){FAUX=o;try{return f();}finally{FAUX=null;}}
  /* XP réel de la personne : la forme de Kitsune ne dépasse jamais ce qu'elle a débloqué */
  function xpActuel(){try{var E=construire();if(E.length)return E[E.length-1].xpApres;}catch(e){}return num(get('rpg_xp'));}
  function exemple(){
    var reel=String(xpActuel());
    var a=iso(new Date()),d=dat(a);d.setDate(d.getDate()-(d.getDay()+6)%7-7);var o={},k=iso(d);
    [4,3,3,3,2].forEach(function(x,i){o[plus(k,i)]={extra:x};});
    var S={rpg_xp:reel};S['DATA_REPORT_'+k.slice(0,4)]=JSON.stringify(o);
    return faux(S,function(){var E=construire(a);return E[E.length-1];});
  }
  /* Démo (fox/saga.html?demo) : 52 semaines inventées qui passent par tous les cas */
  function annee(){
    var a=iso(new Date()),d=dat(a);d.setDate(d.getDate()-(d.getDay()+6)%7-7*52);var S={rpg_xp:'52600'},cp={absent:7,cp:true},o={},
      M=[[1,0,2],[2,2,3,3,2],[],[1,1,1],[4,3,3,3,2],[0,2,0,2],[],[3,3,2,2,2],[2],[cp,cp,cp,cp,cp],[1,2,1,2,1],[2,2,2,2,2,4],[1,1],[1,1,1,1,1,3,2],[],[3,2,3,2,2],[0,0,4]];
    for(var i=0;i<52;i++){var k=plus(iso(d),7*i),m=M[i%M.length];m.forEach(function(x,j){if(x){var q=plus(k,j),y=q.slice(0,4);(o[y]=o[y]||{})[q]=typeof x==='object'?x:{extra:x};}});}
    for(var y in o)S['DATA_REPORT_'+y]=JSON.stringify(o[y]);
    return faux(S,function(){return construire(a);});
  }
  function etat(){return json(CLE)||{};}
  function maj(o){var e=etat();for(var k in o)e[k]=o[k];try{root.localStorage.setItem(CLE,JSON.stringify(e));}catch(x){}return e;}
  /* Annonce dans le menu : 'proposer' (jamais demandé), 'episode' (activé, nouvel épisode) ou null */
  var DEBUT='2027-01-01';   /* lancement : avant cette date, rien n'est affiché dans le menu ni dans Fox (SAGA_TEST : Sandbox seulement) */
  function ouverte(auj){return !!root.SAGA_TEST||(auj||iso(new Date()))>=DEBUT;}
  function nouveau(e){var s=etat();return !!e&&!e.exemple&&!(s.vu&&s.vu>=e.cle)&&(dat(iso(new Date()))-dat(e.fin))/864e5<=28;}
  function annonce(auj){
    auj=auj||iso(new Date());var s=etat();if(s.actif===false||!ouverte(auj))return null;
    var E=construire(auj),d=E[E.length-1],vieux=!d||(dat(auj)-dat(d.fin))/864e5>28;
    /* première ouverture du menu après le lancement : on présente la Saga à tout le monde, une fois par jour, deux fois au plus */
    if(s.actif!==true){if(s.propose===auj)return null;if(vieux){d=exemple();d.exemple=true;}return {quoi:'proposer',ep:d};}
    if(vieux)return null;
    if(s.vu&&s.vu>=d.cle)return null;
    if(s.tard===d.cle+'|'+auj||(s.reports===d.cle&&s.nReports>=2))return null;
    return {quoi:'episode',ep:d};
  }
  function plusTard(ep,auj){auj=auj||iso(new Date());var s=etat();return maj({tard:ep.cle+'|'+auj,reports:ep.cle,nReports:s.reports===ep.cle?(s.nReports||0)+1:1});}
  function h(x){var a=Math.floor(x+1e-9),m=Math.round((x-a)*60);if(m===60){a++;m=0;}return a+' h'+(m?' '+p2(m):'');}
  var MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  function periode(e){var a=dat(e.cle),b=dat(e.fin),j=function(d){return d.getDate()===1?'1er':d.getDate();};return j(a)+(a.getMonth()===b.getMonth()?'':' '+MOIS[a.getMonth()])+' au '+j(b)+' '+MOIS[b.getMonth()];}
  function resume(e){
    if(e.type==='conges')return e.conges+' jours de pause';
    if(e.type==='calme')return 'Aucune heure sup notée';
    var L={semaine:'plus de '+h(e.maxSem)+' dans la semaine',jour:'une journée à plus de 10 h',moyenne:'moyenne trop haute',repos:'aucun jour de repos'};
    return h(e.hs)+' sup'+(e.limites.length?', '+L[e.limites[0].t]:e.franchi?', contingent dépassé':'');
  }
  root.Saga={T_RECITS:T_RECITS,exemple:exemple,xpActuel:xpActuel,ouverte:ouverte,nouveau:nouveau,annee:annee,construire:construire,annonce:annonce,plusTard:plusTard,etat:etat,maj:maj,h:h,periode:periode,resume:resume,niveau:niveau,forme:forme,regles:regles,CLE:CLE};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.Saga;
})(typeof window!=='undefined'?window:globalThis);
