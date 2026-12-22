/* SimulHeures — Kitsune en 3D (22/12/2026), partagé par Fox (js/kitsune3d.js) et la Saga (fox/saga.html)
   Charge une forme (images/saga3d/kitsune-N.glb : maillage léger, texture, squelette de 25 os) et l'anime par le code.
   Si la 3D n'est pas possible, on garde le dessin. Three.js r170 en local (js/vendor). */
import * as T from './vendor/three.module.min.js';import {GLTFLoader} from './vendor/GLTFLoader.js';import {RoomEnvironment} from './vendor/RoomEnvironment.js';
export const FORMES3D=[1,2,3,4,5,6,7,8,9,10],HAUTEUR={4:.89,5:.91};
const AXE=new T.Vector3(-.057,.087,1).normalize();   /* axe des ailes du moulin */
export function atelier(r){
 const sc=new T.Scene(),pm=new T.PMREMGenerator(r);sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;pm.dispose();
 const cle=new T.DirectionalLight(0xfff0d8,1.9);cle.position.set(.8,1.6,2);const contre=new T.DirectionalLight(0x9fb8ff,1.3);contre.position.set(-1.4,1.5,-1.6);sc.add(cle,contre);
 const cam=new T.PerspectiveCamera(24,1,.1,20),V=1.9,cache={};cam.position.set(0,.62,V/2/Math.tan(12*Math.PI/180));cam.lookAt(0,.58,0);let act=null;
 async function monstre(f,url){if(cache[f])return cache[f];const g=await new GLTFLoader().loadAsync(url),rac=new T.Group(),mo={T:{value:0},A:{value:0},R:{value:/^objet/.test(f)?0:1},P:{value:/monstre-[01]$|fantome|mizuki|baleine/.test(f)?1:.22},Q:{value:/zenji/.test(f)?1:0}},e=g.scene.userData;
  g.scene.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;o.material.onBeforeCompile=h=>{h.uniforms.T=mo.T;h.uniforms.A=mo.A;h.uniforms.Ri=mo.R;h.uniforms.Pi=mo.P;h.uniforms.Qu=mo.Q;h.vertexShader='uniform float T,A,Ri,Pi,Qu;\n'+h.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float bas=Ri*Pi*(1.-smoothstep(0.,.45,transformed.y)),br=Ri*(1.-Qu)*smoothstep(.20,.46,abs(transformed.x));
   transformed.x+=sin(T*2.4+transformed.y*9.)*.030*bas;transformed.z+=cos(T*2.1+transformed.y*8.)*.024*bas;
   transformed.y+=br*(sin(T*2.6+sign(transformed.x)*.8)*.045+A*.16);transformed.z+=br*A*.20;
   {float qu=Qu*(1.-smoothstep(-.10,-.02,position.z))*smoothstep(.10,.45,abs(position.x));float on=sin(T*2.3-abs(position.x)*7.+position.y*5.+sign(position.x)*.7);transformed.y+=qu*on*(.035+A*.04);transformed.x+=qu*cos(T*1.9-position.y*6.)*(.018+A*.03);transformed.z+=qu*on*.05;}`)}});
  rac.add(g.scene);rac.visible=false;sc.add(rac);return cache[f]={rac,mo,ailesM:g.scene.getObjectByName('ailes'),cx:e.cx||0,cz:e.cz||0}}
 async function charger(f,url){if(cache[f])return cache[f];const g=await new GLTFLoader().loadAsync(url),b={},rac=new T.Group(),pli={T:{value:0},V:{value:1}};g.scene.traverse(o=>{if(o.isBone)b[o.name]=o;if(o.isMesh){o.frustumCulled=false;o.material.envMapIntensity=1;o.material.onBeforeCompile=h=>{h.uniforms.T=pli.T;h.uniforms.Vt=pli.V;h.vertexShader='uniform float T,Vt;\n'+h.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec4 cp=step(15.5,skinIndex)*(1.-step(18.5,skinIndex));float wc=dot(cp*(skinIndex-15.),skinWeight)*.34;
   float o1=sin(T*5.2-transformed.y*17.+transformed.x*9.),o2=sin(T*3.7+transformed.x*21.-transformed.y*7.);
   transformed.z+=wc*Vt*(o1*.017+o2*.012);transformed.x+=wc*Vt*o2*.007;`)}}});const x=g.scene.userData;rac.add(g.scene);rac.visible=false;sc.add(rac);return cache[f]={rac,b,pli,p0:b.bassin.position.clone(),ad:x.ad||0,ailes:!!x.ailes,cx:b.bassin.position.x,cz:b.bassin.position.z}}
 function liberer(garde){for(const f in cache)if(!garde.includes(isNaN(f)?f:+f)){const k=cache[f];k.rac.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map&&o.material.map.dispose();o.material.dispose()}});sc.remove(k.rac);delete cache[f]}}
 const S=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},mel=(a,c,k)=>a+(c-a)*k;
 /* q : t, marche, ph, vent, tour, accroupi, att{k,cote}, salut, course */
 function pose(K,q){if(K.mo){const u=K.mo;u.T.value=q.t;u.A.value=q.atk||0;if(K.ailesM)K.ailesM.quaternion.setFromAxisAngle(AXE,q.ailes||0);const z=1+Math.sin(q.t*2)*.012*u.R.value;K.rac.scale.set(1/z,z,1/z);const a=q.tour||0;K.rac.rotation.set((q.atk||0)*.18,a,Math.sin(q.t*1.3)*.03);K.rac.position.set(-K.cx*Math.cos(a),0,K.cx*Math.sin(a));return}const b=K.b,eul=(o,x=0,y=0,z=0)=>b[o].rotation.set(x,y,z),t=q.t,w=q.marche||0,ph=q.ph||0,s=Math.sin(ph),c=Math.cos(ph),r=Math.sin(t*2.1),ac=q.accroupi||0,ad=K.ad*(1-ac*.6),cr=q.course||0;
  b.bassin.position.set(K.p0.x+w*.012*s,K.p0.y+w*(Math.abs(c)*.022-.012)+r*.003*(1-w)-ac*.06,K.p0.z);
  eul('bassin',ac*.10+w*(.03+cr*.12),w*.10*s,w*.03*s);eul('dos',w*.05+r*.012,-w*.08*s,0);
  for(const[d,sg]of[['G',-1],['D',1]]){const u=ph+(sg>0?0:Math.PI),f=Math.sin(u),lv=Math.max(0,Math.cos(u)),A=w*(.46+cr*.22);eul('cuisse'+d,-A*f-ac*.55,0,-sg*ad);eul('tibia'+d,w*(.12+(.72+cr*.4)*lv)+ac*.95,0,-sg*ad*.25);eul('pied'+d,w*(.38*f-.25*lv)-ac*.40,0,sg*ad*1.05)}
  let tx=0,ty=-w*.10*s,hx=-w*.02+r*.02,hy=w*.05*s+Math.sin(t*.9)*.12*(1-w);const bras={G:[w*.32*s,0,-.05+r*.02,0,0],D:[-w*.32*s,0,.05-r*.02,0,0]};
  if(q.att){const k=q.att.k,arm=S(k/.38),fr=S((k-.38)/.16),rt=S((k-.72)/.28),v=(a,h)=>mel(mel(mel(0,a,arm),h,fr),0,rt);for(const[d,sg]of[['G',-1],['D',1]]){if(q.att.cote!=='X'&&q.att.cote!==d)continue;const o=bras[d];o[0]+=v(-1.75,-.55);o[1]+=v(0,-sg*.45);o[2]+=v(sg*.35,-sg*.15);o[3]+=v(-.30,-.15);o[4]+=v(1.0,1.65)}const sg=q.att.cote==='D'?1:q.att.cote==='G'?-1:0;ty+=v(-sg*.45,sg*.65);tx+=v(-.16,.28);hy-=ty*.55;hx-=tx*.5}
  if(q.salut){const k=S(q.salut);for(const[d,sg]of[['G',-1],['D',1]]){bras[d][0]-=1.35*k;bras[d][2]+=sg*.55*k;bras[d][3]-=.25*k;bras[d][4]+=1.25*k}hx-=.18*k;tx-=.10*k}
  for(const d of['G','D']){const o=bras[d];eul('bras'+d,o[0],o[1],o[2]);eul('avant'+d,o[3],0,0);eul('main'+d,o[4],0,0)}
  eul('torse',tx,ty,0);eul('machoire',q.parle?-(.5+.5*Math.sin(t*17+Math.sin(t*5.3)*2))*.34*q.parle:0,0,0);eul('tete',hx,hy,Math.sin(t*1.3)*.03);const v=q.vent===undefined?w*.5:q.vent;
  /* la cape : une vague descend le long du tissu, plus ample quand il marche ou qu'il y a du vent ; les plis fins sont dans le shader */
  const cv=Math.min(1.3,.35+v),ca=t*(3+1.6*Math.min(1,v)),cs=Math.sin(t*1.3)*.5+Math.sin(t*2.17+1)*.3;
  eul('cape1',.10+.16*cv+Math.sin(ca)*(.05+.05*cv),cs*.05,Math.sin(ca*.5)*.05*cv+w*.05*s);eul('cape2',.06+.20*cv+Math.sin(ca-1.1)*(.09+.11*cv),cs*.10,Math.sin(ca*.5-.6)*.09*cv+w*.06*s);eul('cape3',.04+.18*cv+Math.sin(ca-2.2)*(.14+.18*cv),Math.sin(t*1.7-.8)*.12,Math.sin(ca*.5-1.2)*.13*cv);
  if(K.pli){K.pli.T.value=t;K.pli.V.value=.6+.7*cv}
  eul('queue1',0,Math.sin(t*2.6)*.14,0);eul('queue2',0,Math.sin(t*2.6-.7)*.20,Math.sin(t*2)*.05);eul('queue3',Math.sin(t*2.2)*.08,Math.sin(t*2.6-1.4)*.26,0);
  if(K.ailes){const f=Math.sin(t*(q.salut?7:3.2))*(.16+.22*(q.salut||0)+.12*v);eul('ailG',0,-.22+f,f*.25);eul('ailD',0,.22-f,-f*.25)}
  const a=q.tour||0;K.rac.rotation.set(0,a,0);K.rac.position.set(-K.cx*Math.cos(a)-(K.cz-.12)*Math.sin(a),0,K.cx*Math.sin(a)-(K.cz-.12)*Math.cos(a))}
 const PIED=.5-.58/V;
 function eclairer(l){cle.color.setHex(l.c);cle.intensity=l.i;contre.color.setHex(l.k);contre.intensity=l.j;sc.environmentIntensity=l.e}
 return{V,PIED,scene:sc,cam,charger,monstre,liberer,pret:f=>!!cache[f],eclairer,
  preparer(f,q){const K=cache[f];if(!K)return false;for(const g in cache)cache[g].rac.visible=g===String(f);pose(K,q);return true},
  async chauffer(f){const K=cache[f];if(!K)return;K.rac.visible=true;try{await r.compileAsync(sc,cam)}catch(e){}}}}
/* La Saga : Kitsune dans son propre canevas transparent */
export async function scene3d(taille=900){
 const r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});r.setPixelRatio(1);r.setSize(taille,taille,false);r.setClearColor(0,0);r.toneMapping=T.NeutralToneMapping;const A=atelier(r);
 return{toile:r.domElement,V:A.V,pied:1-A.PIED,charger:A.charger,monstre:A.monstre,liberer:A.liberer,pret:A.pret,taille(n){r.setSize(n,n,false)},
  async chauffer(f){await A.chauffer(f);A.preparer(f,{t:0});r.render(A.scene,A.cam)},
  rendre(f,q,l){if(!A.preparer(f,q))return false;if(l)A.eclairer(l);r.render(A.scene,A.cam);return true}}}
