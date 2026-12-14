/* SimulHeures — Kitsune et son décor en 3D (Sandbox, 14/12/2026)
   On passe le Fox 2D en 3D façon dessin animé, sans rien changer à ce que fait Fox :
   - #bg-decor (image de saison) est remplacé par un décor 3D derrière l'écran ;
   - #kitsune-svg (image du renard) est remplacé par Kitsune en 3D, au même endroit :
     il garde le flottement, le clic (popup Fox) et les classes CSS du 2D.
   - Kitsune parle : quand la bulle #kitsune-bubble-text change, sa bouche bouge le temps de la phrase.
   - Il évolue (comme un Pokémon) quand le palier change : updatePNJLevel() met data-tier sur #kitsune-svg.
   - Humeur : pénalité (gameState.burnout) élevée → oreilles basses, yeux fatigués ; XP gagnée → petit saut.
   Le Kitsune est construit en code (formes arrondies, matières douces). Des modèles .glb générés
   depuis les 10 images pourront le remplacer plus tard (KITSUNE_GLB, voir chargerGlb()).
   Désactivable : localStorage FOX_3D = '0' (bouton 2D/3D dans la barre de Fox).
   Three.js r170 (MIT) en local : js/vendor/three.module.min.js + RoomEnvironment.js. */
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const LS = { get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }, set(k,v){ try { localStorage.setItem(k,v); } catch(e){} } };

function webglOk(){ try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch(e){ return false; } }

function demarrer(){
  if (!webglOk()) return;
  const img = document.getElementById('kitsune-svg'), centre = document.getElementById('kitsune-center');
  if (!img || !centre) return;
  try { decor3D(); } catch(e) { console.warn('[Kitsune 3D] décor', e); }
  try { renard3D(img, centre); } catch(e) { console.warn('[Kitsune 3D] renard', e); img.style.opacity = ''; }
}

/* ════════════════════════════ Utilitaires ════════════════════════════ */
const rnd = (a, b) => a + Math.random() * (b - a);
const auj = new Date(), mois = auj.getMonth(), jour = auj.getDate();
const FETES = (mois === 11 && jour >= 14) || (mois === 0 && jour <= 6);
const SAISON = (mois <= 1 || mois === 11) ? 'hiver' : mois <= 4 ? 'printemps' : mois <= 7 ? 'ete' : 'automne';
function haloTex(){
  if (haloTex.t) return haloTex.t;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); haloTex.t = new THREE.CanvasTexture(cv); return haloTex.t;
}
function texteTex(txt, { w = 320, h = 176, fond = '#6b3e1c', coul = '#ffd97a', taille = 58 } = {}){
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
  x.fillStyle = fond; x.fillRect(0, 0, w, h); x.strokeStyle = '#3f220c'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10);
  x.fillStyle = coul; x.font = `900 ${taille}px system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  const l = String(txt).split('\n'); l.forEach((s, i) => x.fillText(s, w / 2, h / 2 + (i - (l.length - 1) / 2) * taille * 1.05 + 3));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ════════════════════════════ LE DÉCOR 3D (remplace l'image de saison) ════════════════════════════ */
function decor3D(){
  const bg = document.getElementById('bg-decor');
  const P = {
    hiver:     { ciel1:0x14235e, ciel2:0x8a78e0, sol:0xeef4ff, solB:0xc9d7f2, pin:0x23604a, roche:0x8fa0c8, eau:0x7ccaff, neige:true },
    printemps: { ciel1:0x5aa6ee, ciel2:0xd8eeff, sol:0x8fd273, solB:0x70b65c, pin:0x2f8a4a, roche:0xa09a92, eau:0x5ab8ff, neige:false },
    ete:       { ciel1:0x3f92e6, ciel2:0xffe3ad, sol:0xa3d266, solB:0x88bb58, pin:0x2e7d3a, roche:0xa89e8e, eau:0x46b4ff, neige:false },
    automne:   { ciel1:0x2c3266, ciel2:0xeb915e, sol:0xbd9152, solB:0xa07440, pin:0x3b6b3f, roche:0x8e837a, eau:0x5aa0d0, neige:false },
  }[SAISON];
  const cv = document.createElement('canvas'); cv.id = 'fox3d-decor';
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:-998;pointer-events:none;display:block';
  document.body.insertBefore(cv, document.body.firstChild);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'low-power' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  if (bg) bg.style.display = 'none';
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(P.ciel2, 50, 170);
  const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 600);
  const taille = () => { const w = innerWidth, h = innerHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 62 : 48; cam.updateProjectionMatrix(); };
  addEventListener('resize', taille); taille();
  scene.add(new THREE.HemisphereLight(0xffffff, P.solB, 1.3));
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.5); sun.position.set(18, 30, 12); scene.add(sun);
  const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o));
  const B = (c, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o));

  /* ciel en dégradé, étoiles */
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(400, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { c1: { value: new THREE.Color(P.ciel1) }, c2: { value: new THREE.Color(P.ciel2) } },
    vertexShader: 'varying float vy; void main(){ vy = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 c1; uniform vec3 c2; varying float vy; void main(){ gl_FragColor = vec4(mix(c2, c1, smoothstep(-0.05, 0.5, vy)), 1.0);\n#include <colorspace_fragment>\n}' })));
  if (SAISON === 'hiver' || SAISON === 'automne') {
    const n = 450, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const t = Math.random() * 6.28, p = Math.random() * 1.1 + 0.2; pos.set([Math.cos(t) * Math.cos(p) * 380, Math.sin(p) * 380, Math.sin(t) * Math.cos(p) * 380], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, fog: false, transparent: true, opacity: .8 })));
  }

  /* chemin pavé qui part du bas de l'écran vers le château, comme sur le décor 2D */
  const courbe = new THREE.CatmullRomCurve3([[0,0,6],[1.5,0,-6],[-2.5,0,-18],[2,0,-30],[-1,0,-44],[3,0,-58],[0,0,-70]].map(p => new THREE.Vector3(p[0], 0, p[2])));
  const ECH = []; for (let i = 0; i <= 200; i++) ECH.push(courbe.getPointAt(i / 200));
  const distC = (x, z) => { let d = 1e9; for (const p of ECH) { const v = (p.x - x) ** 2 + (p.z - z) ** 2; if (v < d) d = v; } return Math.sqrt(d); };
  const solY = (x, z) => { const col = z < -62 ? Math.min(6, (-62 - z) * 0.35) * Math.max(0, 1 - Math.abs(x) / 30) : 0; const lo = Math.min(1, Math.max(0, (distC(x, z) - 3) / 8));
    return col + Math.max(0, (Math.sin(x * 0.17) * Math.cos(z * 0.12) * 1.8 + Math.sin(x * 0.06 + z * 0.05) * 2.4 + 1.4) * lo); };
  {
    const g = new THREE.PlaneGeometry(220, 200, 80, 80); g.rotateX(-Math.PI / 2); g.translate(0, 0, -50);
    const a = g.attributes.position, col = new Float32Array(a.count * 3), c1 = new THREE.Color(P.sol), c2 = new THREE.Color(P.solB), c = new THREE.Color();
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), y = solY(x, z); a.setY(i, y); c.copy(c1).lerp(c2, Math.min(1, Math.max(0, (Math.sin(x * .3) * Math.cos(z * .25) + 1) * .25))); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })));
    const geo = new THREE.CylinderGeometry(1, 1, 0.14, 9), tons = [0xc89a6a, 0xb98a5c, 0xd4a876, 0xa97c52].map(c => M(c));
    const L = courbe.getLength(), n = Math.floor(L / 0.95);
    for (let i = 0; i < n; i++) { const t = i / n, p = courbe.getPointAt(t), tg = courbe.getTangentAt(t);
      for (const s of [-1, 1]) { const k = rnd(0.45, 0.6), m = new THREE.Mesh(geo, tons[(i * 3 + (s > 0)) % 4]); const o = s * 0.62 + rnd(-.08, .08);
        m.position.set(p.x - tg.z * o, solY(p.x, p.z) + 0.07, p.z + tg.x * o); m.scale.set(k, 1, k * rnd(.8, 1.05)); m.rotation.y = Math.random() * 3; scene.add(m); } }
  }
  const pin = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, solY(x, z), z);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(.18, .26, 1, 6), M(0x5a3418)); tr.position.y = .5; g.add(tr); const h = rnd(2.4, 3.6);
    for (let k = 0; k < 3; k++) { const rr = 1.35 - k * .33, c = new THREE.Mesh(new THREE.ConeGeometry(rr, h * .5, 9), M(SAISON === 'automne' && Math.random() < .5 ? 0xd9661f : P.pin)); c.position.y = 1 + k * h * .27 + h * .2; g.add(c);
      if (P.neige) { const s2 = new THREE.Mesh(new THREE.ConeGeometry(rr * .55, h * .2, 9), M(0xffffff)); s2.position.y = c.position.y + h * .16; g.add(s2); } }
    g.scale.setScalar(s); scene.add(g); return g; };
  for (let i = 0; i < 130; i++) { const x = rnd(-60, 60), z = rnd(-120, 12); if (distC(x, z) < 4.5 || (Math.abs(x) < 12 && z < -64)) continue; pin(x, z, rnd(.8, 1.7)); }

  /* grand sapin (fêtes), coffre au trésor, lanternes, panneau, cascade, château */
  const anim = [];
  const sapin = new THREE.Group(); sapin.position.set(-6.5, 0, -4);
  { for (let k = 0; k < 4; k++) { const rr = 2.4 - k * .5, c = new THREE.Mesh(new THREE.ConeGeometry(rr, 2.3, 12), M(P.pin)); c.position.y = 1.6 + k * 1.15; sapin.add(c);
      if (P.neige) { const s2 = new THREE.Mesh(new THREE.ConeGeometry(rr * .5, .9, 12), M(0xffffff)); s2.position.y = c.position.y + .75; sapin.add(s2); } }
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(.3, .4, 1.2, 8), M(0x5a3418)); tr.position.y = .6; sapin.add(tr);
    if (FETES || SAISON === 'hiver') { const cols = [0xff3030, 0xffc830, 0xffffff, 0xd62a2a, 0x4ab0ff]; const boules = [];
      for (let k = 0; k < 28; k++) { const hh = rnd(1.3, 5.4), rr = Math.max(.35, 2.3 - (hh - 1.1) * .45), a = rnd(0, 6.28);
        const b = new THREE.Mesh(new THREE.SphereGeometry(rnd(.1, .18), 12, 10), M(cols[k % 5], { emissive: cols[k % 5], emissiveIntensity: .4, roughness: .3, metalness: .3 })); b.position.set(Math.cos(a) * rr, hh, Math.sin(a) * rr); sapin.add(b); boules.push(b); }
      anim.push(t => boules.forEach((b, i) => b.material.emissiveIntensity = .25 + Math.max(0, Math.sin(t * 3 + i)) * .7)); }
    const et = new THREE.Mesh(new THREE.OctahedronGeometry(.42), B(0xffe066)); et.position.y = 6.5; et.scale.set(1, 1.3, .5); sapin.add(et); anim.push(t => et.rotation.y = t);
    if (FETES) for (let k = 0; k < 6; k++) { const s = rnd(.5, .85), cols = [0xd62a2a, 0x2f9a5a, 0xffc830, 0x3a6ad6], g = new THREE.Group();
      const b = new THREE.Mesh(new THREE.BoxGeometry(s, s * .8, s), M(cols[k % 4])); b.position.y = s * .4; g.add(b);
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * .82, s * .18), M(0xffd84a)); r1.position.y = s * .4; g.add(r1);
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(s * .18, s * .82, s * 1.02), M(0xffd84a)); r2.position.y = s * .4; g.add(r2);
      g.position.set(Math.cos(k) * 2.6, 0, Math.sin(k) * 2.6); g.rotation.y = rnd(0, 3); sapin.add(g); }
    scene.add(sapin); }
  { const c = new THREE.Group(); c.position.set(6, solY(6, -9), -9); c.rotation.y = -.6;
    const bois = M(0x8a4f1e), or = M(0xe0b030, { metalness: .8, roughness: .3, emissive: 0x5a3a00, emissiveIntensity: .4 });
    const ca = new THREE.Mesh(new THREE.BoxGeometry(2, 1.1, 1.3), bois); ca.position.y = .55; c.add(ca);
    for (const xx of [-.85, .85]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.14, 1.14, 1.34), or); b.position.set(xx, .55, 0); c.add(b); }
    const cv2 = new THREE.Mesh(new THREE.CylinderGeometry(.66, .66, 2, 16, 1, false, 0, Math.PI), bois); cv2.rotation.z = Math.PI / 2; cv2.position.set(0, 1.15, -.55); cv2.rotation.x = -1.1; c.add(cv2);
    for (let k = 0; k < 40; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .04, 12), or); p.position.set(rnd(-.8, .8), 1.08 + Math.random() * .3, rnd(-.45, .45)); p.rotation.set(rnd(-.5, .5), 0, rnd(-.5, .5)); c.add(p); }
    const l = new THREE.PointLight(0xffc040, 3, 7); l.position.set(0, 1.7, 0); c.add(l); anim.push(t => l.intensity = 2.6 + Math.sin(t * 3) * .7);
    scene.add(c); }
  for (let k = 0; k < 7; k++) { const t = .05 + k * .13, p = courbe.getPointAt(t), tg = courbe.getTangentAt(t), s = k % 2 ? 1 : -1;
    const x = p.x - tg.z * 2.6 * s, z = p.z + tg.x * 2.6 * s, g = new THREE.Group(); g.position.set(x, solY(x, z), z);
    const po = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, 2.2, 8), M(0x2b2b33, { metalness: .5 })); po.position.y = 1.1; g.add(po);
    const ve = new THREE.Mesh(new THREE.BoxGeometry(.36, .46, .36), B(0xffcf6a)); ve.position.y = 2.45; g.add(ve);
    const to = new THREE.Mesh(new THREE.ConeGeometry(.36, .3, 4), M(0x2b2b33)); to.position.y = 2.85; to.rotation.y = Math.PI / 4; g.add(to);
    const ha = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: 0xffc860, transparent: true, depthWrite: false, opacity: .8 })); ha.scale.set(2.4, 2.4, 1); ha.position.y = 2.45; g.add(ha);
    anim.push(tt => ha.material.opacity = .65 + Math.sin(tt * 6 + k) * .12); scene.add(g); }
  { const x = 4.8, z = -20, g = new THREE.Group(); g.position.set(x, solY(x, z), z);
    const po = new THREE.Mesh(new THREE.CylinderGeometry(.12, .14, 2.6, 8), M(0x6b3e1c)); po.position.y = 1.3; g.add(po);
    const txt = FETES ? (mois === 0 || jour >= 26 ? 'Bonne\nAnnée !' : 'Joyeuses\nfêtes !') : { hiver: 'Bel\nhiver !', printemps: 'Beau\nprintemps !', ete: 'Bel\nété !', automne: 'Bel\nautomne !' }[SAISON];
    const bois = M(0x6b3e1c), pan = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, .12), [bois, bois, bois, bois, B(0xffffff, { map: texteTex(txt) }), bois]); pan.position.y = 2.4; pan.rotation.z = -.06; g.add(pan);
    g.rotation.y = -.5; scene.add(g); }
  { const cx = -15, cz = -40;
    for (let k = 0; k < 12; k++) { const ro = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(1.8, 3), 1), M(P.roche)); ro.position.set(cx + rnd(-8, 8), rnd(1, 4.5), cz - rnd(2, 5)); ro.scale.set(1.3, rnd(1.1, 1.8), 1); scene.add(ro);
      if (P.neige) { const n = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 1), M(0xffffff)); n.position.copy(ro.position).add(new THREE.Vector3(0, ro.scale.y * 2.1, 0)); n.scale.set(1.5, .35, 1.2); scene.add(n); } }
    const c2 = document.createElement('canvas'); c2.width = 64; c2.height = 256; const x = c2.getContext('2d');
    for (let i = 0; i < 64; i++) { x.fillStyle = `rgba(${200 + Math.random() * 55},${230 + Math.random() * 25},255,${.5 + Math.random() * .5})`; x.fillRect(i, 0, 1, 256); }
    for (let i = 0; i < 120; i++) { x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 2, 6 + Math.random() * 16); }
    const tx = new THREE.CanvasTexture(c2); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.repeat.set(2, 1);
    const ch = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 7.5), new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: .92 })); ch.position.set(cx, 3.6, cz - 1.6); scene.add(ch);
    anim.push((t, dt) => tx.offset.y += dt * 1.4);
    const ba = new THREE.Mesh(new THREE.CircleGeometry(5, 28), new THREE.MeshStandardMaterial({ color: P.eau, transparent: true, opacity: .85, roughness: .1, metalness: .2 })); ba.rotation.x = -Math.PI / 2; ba.position.set(cx, solY(cx, cz + 3) + .08, cz + 3); scene.add(ba); }
  { const cz = -82, ch = new THREE.Group(); ch.position.set(0, solY(0, cz), cz);
    const pi = M(0xeadcc4), toit = M(0x2f4fa8, { roughness: .5 }), fen = B(0xffd36b);
    const mur = new THREE.Mesh(new THREE.BoxGeometry(12, 3.4, 3), pi); mur.position.y = 1.7; ch.add(mur);
    const tour = (tx, tz, r, h) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, h, 16), pi); t.position.set(tx, h / 2, tz); ch.add(t);
      const to = new THREE.Mesh(new THREE.ConeGeometry(r * 1.35, h * .55, 16), toit); to.position.set(tx, h * 1.27, tz); ch.add(to);
      if (P.neige) { const n = new THREE.Mesh(new THREE.ConeGeometry(r * .75, h * .2, 16), M(0xffffff)); n.position.set(tx, h * 1.47, tz); ch.add(n); }
      const dr = new THREE.Mesh(new THREE.PlaneGeometry(.8, .45), new THREE.MeshStandardMaterial({ color: 0xd62a2a, side: THREE.DoubleSide })); dr.position.set(tx + .42, h * 1.55 + .85, tz); ch.add(dr); anim.push(t2 => dr.rotation.y = Math.sin(t2 * 3 + tx) * .4);
      for (let w = 0; w < 3; w++) { const f = new THREE.Mesh(new THREE.BoxGeometry(.3, .5, .1), fen); const a = w * .7 - .7; f.position.set(tx + Math.sin(a) * r, h * (.45 + w * .15), tz + Math.cos(a) * r); f.lookAt(tx + Math.sin(a) * r * 3, f.position.y, tz + Math.cos(a) * r * 3); ch.add(f); } };
    tour(-6, 0, 1.3, 7); tour(6, 0, 1.3, 7); tour(-3.2, -2.5, 1.1, 9); tour(3.2, -2.5, 1.1, 9); tour(0, -3.5, 1.9, 12);
    if (FETES) { const co = new THREE.Mesh(new THREE.TorusGeometry(.9, .22, 10, 20), M(0x2f7a3a)); co.position.set(0, 3.3, 1.6); ch.add(co); }
    const lu = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: 0xffe08a, transparent: true, opacity: .35, depthWrite: false })); lu.scale.set(24, 18, 1); lu.position.set(0, 6, -1); ch.add(lu);
    scene.add(ch); }

  let neige = null;
  if (P.neige) { const n = 1100, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set([rnd(-35, 35), rnd(0, 28), rnd(-90, 10)], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    neige = new THREE.Points(g, new THREE.PointsMaterial({ map: haloTex(), color: 0xffffff, size: .3, transparent: true, depthWrite: false })); scene.add(neige); }
  const feux = []; let feuT = 1;
  const feu = () => { const n = 80, pos = new Float32Array(n * 3), vel = [], cx = rnd(-30, 30), cy = rnd(24, 36), cz = rnd(-100, -80);
    for (let i = 0; i < n; i++) { pos.set([cx, cy, cz], i * 3); const t = rnd(0, 6.28), p = Math.acos(rnd(-1, 1)), v = rnd(6, 9); vel.push([Math.sin(p) * Math.cos(t) * v, Math.cos(p) * v, Math.sin(p) * Math.sin(t) * v]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const cols = [0xffd84a, 0xff5ad1, 0x5ad1ff, 0xff7a2a, 0x9dff5a, 0xffffff];
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: haloTex(), color: cols[Math.floor(Math.random() * cols.length)], size: 1.2, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    scene.add(pts); feux.push({ pts, vel, t: 0 }); };

  /* caméra : vue depuis le bas du chemin vers le château, qui respire doucement */
  let last = performance.now(), t = 0, acc = 0;
  function boucle(now){
    requestAnimationFrame(boucle);
    const dt = Math.min(.05, (now - last) / 1000); last = now; acc += dt; t += dt;
    if (acc < 1 / 30) return; const d = acc; acc = 0;   // 30 images/s suffisent pour le fond
    if (document.hidden) return;
    cam.position.set(Math.sin(t * .08) * 1.6, 4.2 + Math.sin(t * .11) * .3, 12);
    cam.lookAt(Math.sin(t * .05) * 2, 3.2, -40);
    anim.forEach(f => f(t, d));
    if (neige) { const a = neige.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - d * (1.5 + (i % 5) * .3); if (y < 0) y = 28; a.setXY(i, a.getX(i) + Math.sin(t + i) * d * .3, y); } a.needsUpdate = true; }
    if (FETES) { feuT -= d; if (feuT <= 0) { feu(); feuT = rnd(.9, 2.4); }
      for (let i = feux.length - 1; i >= 0; i--) { const f = feux[i]; f.t += d; const a = f.pts.geometry.attributes.position;
        for (let k = 0; k < a.count; k++) { f.vel[k][1] -= 4 * d; a.setXYZ(k, a.getX(k) + f.vel[k][0] * d, a.getY(k) + f.vel[k][1] * d, a.getZ(k) + f.vel[k][2] * d); }
        a.needsUpdate = true; f.pts.material.opacity = Math.max(0, 1 - f.t / 1.8); if (f.t > 1.8) { scene.remove(f.pts); f.pts.geometry.dispose(); feux.splice(i, 1); } } }
    r.render(scene, cam);
  }
  requestAnimationFrame(boucle);
}

/* ════════════════════════════ KITSUNE EN 3D ════════════════════════════ */
/* Les 10 formes (mêmes paliers que les images du Fox 2D : niv 1-5, 6-10, …, 46-50) */
const FORMES = [
  { nom: 'Kitsune Apprenti',             tenue: 'costume' },
  { nom: 'Kitsune Érudit',               tenue: 'armure', metal: 0xd9a53a, cape: 0x2b4fa8, gemme: 0x49b8ff, accessoires: ['livre', 'baton'], particules: 0x6ac8ff },
  { nom: 'Kitsune Flamboyant',           tenue: 'armure', metal: 0xd9a53a, cape: 0x2b4fa8, gemme: 0x49b8ff, accessoires: ['epee'], lame: 0xff7a1a, particules: 0xff8a2a },
  { nom: 'Kitsune Guerrier des flammes', tenue: 'armure', metal: 0xd29a2e, cape: 0x1f3a8a, gemme: 0x49b8ff, accessoires: ['epee', 'epee2'], lame: 0xff6a10, particules: 0xff7a20, couronne: true },
  { nom: 'Kitsune Phénix',               tenue: 'armure', metal: 0xe0aa38, cape: 0x1f3a8a, gemme: 0x49b8ff, accessoires: ['ailes'], ailes: 0xff6a10, particules: 0xff8a2a, couronne: true },
  { nom: 'Kitsune Chevalier d\'argent',  tenue: 'armure', metal: 0xc9cdd8, cape: 0x1c2540, gemme: 0x7fd0ff, accessoires: [], particules: 0xdfe8ff, couronne: true },
  { nom: 'Kitsune Lames de givre',       tenue: 'armure', metal: 0xc9cdd8, cape: 0x1f3a8a, gemme: 0x7fd0ff, accessoires: ['epee', 'epee2'], lame: 0x9fe4ff, glace: true, particules: 0xbfeaff, couronne: true },
  { nom: 'Kitsune Émeraude',             tenue: 'armure', metal: 0x2f9d52, liseré: 0xd9a53a, cape: 0x1f6a34, gemme: 0x6dff8a, accessoires: ['epee', 'epee2'], lame: 0x5dff6a, particules: 0x7dff8a, couronne: true },
  { nom: 'Kitsune Gardien d\'or',        tenue: 'armure', metal: 0xd9b23e, liseré: 0x2f9d52, cape: 0x1f6a34, gemme: 0x6dff8a, accessoires: ['epee', 'epee2'], lame: 0x5dff6a, particules: 0xb8ff7d, couronne: true },
  { nom: 'Kitsune Légendaire',           tenue: 'armure', metal: 0xc8892a, liseré: 0xd62a2a, cape: 0x8a1a12, gemme: 0xff4a3a, accessoires: ['ailes'], ailes: 0xff5010, particules: 0xff6a20, couronne: true },
];

function renard3D(img, centre){
  /* canvas au même endroit que l'image (dans #kitsune-center : il flotte et se clique comme avant) */
  const cv = document.createElement('canvas'); cv.id = 'kitsune-3d';
  cv.style.cssText = 'position:absolute;left:50%;bottom:-30px;transform:translateX(-50%);width:250px;height:250px;pointer-events:none;';
  centre.style.position = centre.style.position || ''; centre.appendChild(cv);
  img.style.opacity = '0';                         // l'image reste là (le code de Fox s'en sert) mais invisible
  const obsStyle = new MutationObserver(() => { if (img.style.opacity !== '0') img.style.opacity = '0'; });
  obsStyle.observe(img, { attributes: true, attributeFilter: ['style'] });

  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.setClearColor(0x000000, 0);
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.95;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.6;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 1.4, 6.6); cam.lookAt(0, 1.22, 0);
  const taille = () => { const w = cv.clientWidth || 270, h = cv.clientHeight || 300; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  taille(); addEventListener('resize', taille);
  /* lumières « studio » : clé chaude, contre-jour froid, débouchage */
  const cle = new THREE.DirectionalLight(0xfff1dc, 2.2); cle.position.set(2.5, 4, 4); scene.add(cle);
  const contre = new THREE.DirectionalLight(0x9ec8ff, 2.4); contre.position.set(-3, 3, -4); scene.add(contre);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a4a3a, 0.6));

  /* matières */
  const fourrure = (c, s = 0xffb070) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .8, sheen: .35, sheenColor: new THREE.Color(s), sheenRoughness: .6, envMapIntensity: .45 });
  const ORANGE = fourrure(0xe8621a), CREME = fourrure(0xf6e6d2, 0xffffff), BRUN = new THREE.MeshStandardMaterial({ color: 0x3a1f12, roughness: .5 });
  const TRUFFE = new THREE.MeshPhysicalMaterial({ color: 0x1c120c, roughness: .18, clearcoat: 1 });
  const BLANC_OEIL = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .12, clearcoat: 1 });
  const IRIS = new THREE.MeshPhysicalMaterial({ color: 0x7a4214, roughness: .2, clearcoat: 1 });
  const NOIR = new THREE.MeshPhysicalMaterial({ color: 0x0a0605, roughness: .1, clearcoat: 1 });
  const REFLET = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const BOUCHE = new THREE.MeshStandardMaterial({ color: 0x5a1218, roughness: .6, side: THREE.DoubleSide });
  const LANGUE = new THREE.MeshStandardMaterial({ color: 0xff7a8a, roughness: .5 });
  const S = (r, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);

  /* squelette simple */
  const kit = new THREE.Group(); scene.add(kit);
  const hanches = new THREE.Group(); hanches.position.y = .62; kit.add(hanches);
  const torse = new THREE.Group(); hanches.add(torse);
  const tete = new THREE.Group(); tete.position.y = .98; torse.add(tete);
  const brasG = new THREE.Group(), brasD = new THREE.Group(); brasG.position.set(.36, .62, 0); brasD.position.set(-.36, .62, 0); torse.add(brasG, brasD);
  const jambeG = new THREE.Group(), jambeD = new THREE.Group(); jambeG.position.set(.17, 0, 0); jambeD.position.set(-.17, 0, 0); hanches.add(jambeG, jambeD);
  const queue = new THREE.Group(); queue.position.set(0, .12, -.32); hanches.add(queue);

  /* corps */
  const ventre = new THREE.Mesh(S(.42), ORANGE); ventre.scale.set(1, 1.18, .9); ventre.position.y = .3; torse.add(ventre);
  const plastron = new THREE.Mesh(S(.3), CREME); plastron.scale.set(1, 1.25, .6); plastron.position.set(0, .38, .2); torse.add(plastron);
  for (const [j, s] of [[jambeG, 1], [jambeD, -1]]) {
    const cuisse = new THREE.Mesh(new THREE.CapsuleGeometry(.13, .3, 8, 16), ORANGE); cuisse.position.y = -.25; j.add(cuisse);
    const pied = new THREE.Mesh(S(.16), BRUN); pied.scale.set(1, .65, 1.45); pied.position.set(0, -.52, .08); j.add(pied); j.userData.pied = pied;
  }
  for (const [b, s] of [[brasG, 1], [brasD, -1]]) {
    const haut = new THREE.Mesh(new THREE.CapsuleGeometry(.1, .3, 8, 16), ORANGE); haut.position.set(.05 * s, -.2, 0); haut.rotation.z = .25 * s; b.add(haut);
    const main = new THREE.Mesh(S(.12), BRUN); main.position.set(.12 * s, -.45, .02); b.add(main); b.userData.main = main;
    b.rotation.z = .12 * s;
  }
  /* tête : grosse, ronde, joues en touffes, museau crème */
  const crane = new THREE.Mesh(S(.52, 48, 36), ORANGE); crane.scale.set(1.08, .96, .98); tete.add(crane);
  
  for (const s of [-1, 1]) {
    const joue = new THREE.Mesh(S(.2), CREME); joue.scale.set(1.15, .8, .8); joue.position.set(.3 * s, -.2, .3); tete.add(joue);
    const touffe = new THREE.Mesh(new THREE.ConeGeometry(.09, .2, 16), CREME); touffe.position.set(.5 * s, -.26, .12); touffe.rotation.z = (Math.PI / 2 + .7) * s; tete.add(touffe);
  }
  const museau = new THREE.Mesh(S(.19), CREME); museau.scale.set(1.1, .78, 1.1); museau.position.set(0, -.15, .44); tete.add(museau);
  const truffe = new THREE.Mesh(S(.075), TRUFFE); truffe.scale.set(1.25, .85, 1); truffe.position.set(0, -.04, .64); tete.add(truffe);
  /* bouche : un sourire au repos, s'ouvre quand il parle */
  const bouche = new THREE.Group(); bouche.position.set(0, -.21, .58); tete.add(bouche);
  const sourire = new THREE.Mesh(new THREE.TorusGeometry(.07, .012, 8, 20, Math.PI), NOIR); sourire.rotation.z = Math.PI; bouche.add(sourire);
  const gueule = new THREE.Mesh(S(.085, 24, 16), BOUCHE); gueule.scale.set(1.1, .05, .5); gueule.position.set(0, -.03, -.01); bouche.add(gueule);
  const langue = new THREE.Mesh(S(.05, 16, 12), LANGUE); langue.scale.set(1.2, .4, .8); langue.position.set(0, -.05, .01); bouche.add(langue); langue.visible = false;
  /* yeux expressifs */
  const yeux = [];
  for (const s of [-1, 1]) {
    const oeil = new THREE.Group(); oeil.position.set(.21 * s, .04, .43); oeil.rotation.y = .22 * s; tete.add(oeil);
    const blanc = new THREE.Mesh(S(.15), BLANC_OEIL); blanc.scale.set(.95, 1.15, .55); oeil.add(blanc);
    const iris = new THREE.Mesh(S(.105), IRIS); iris.scale.set(1, 1.12, .45); iris.position.z = .06; oeil.add(iris);
    const pupille = new THREE.Mesh(S(.062), NOIR); pupille.scale.set(1, 1.12, .4); pupille.position.z = .095; oeil.add(pupille);
    const r1 = new THREE.Mesh(S(.03, 12, 8), REFLET); r1.position.set(-.035, .05, .115); oeil.add(r1);
    const r2 = new THREE.Mesh(S(.011, 8, 6), REFLET); r2.position.set(.03, -.03, .1); oeil.add(r2);
    const sourcil = new THREE.Mesh(new THREE.CapsuleGeometry(.018, .09, 4, 8), BRUN); sourcil.rotation.z = Math.PI / 2 + .15 * s; sourcil.position.set(.0, .2, .05); oeil.add(sourcil);
    oeil.userData = { sourcil, s }; yeux.push(oeil);
  }
  /* oreilles */
  const oreilles = [];
  for (const s of [-1, 1]) {
    const o = new THREE.Group(); o.position.set(.3 * s, .38, -.02); o.rotation.z = -.32 * s; tete.add(o);
    const ext = new THREE.Mesh(new THREE.ConeGeometry(.2, .52, 24), ORANGE); ext.scale.z = .55; ext.position.y = .24; o.add(ext);
    const inte = new THREE.Mesh(new THREE.ConeGeometry(.12, .36, 24), CREME); inte.scale.z = .3; inte.position.set(0, .2, .06); o.add(inte);
    const bout = new THREE.Mesh(new THREE.ConeGeometry(.085, .17, 24), BRUN); bout.scale.z = .6; bout.position.y = .45; o.add(bout);
    o.userData.s = s; oreilles.push(o);
  }
  /* grande queue touffue */
  const segQ = [];
  { let parent = queue; const tailles = [.17, .22, .25, .24, .2, .16];
    tailles.forEach((rr, i) => { const g = new THREE.Group(); g.position.set(0, i ? .2 : 0, i ? -.08 : 0); g.rotation.x = i ? -.28 : -.9; parent.add(g);
      const m = new THREE.Mesh(S(rr), i >= 4 ? CREME : ORANGE); m.scale.set(1, 1.25, 1); g.add(m); segQ.push(g); parent = g; }); }

  /* ── Tenues (une par palier) ── */
  let tenueObjets = [];       // objets ajoutés pour la tenue courante
  const effets = [];          // particules de la tenue
  function metal(c, o = {}){ return new THREE.MeshPhysicalMaterial(Object.assign({ color: c, metalness: .95, roughness: .28, clearcoat: .6 }, o)); }
  function gemme(c){ return new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 1.2, roughness: .1, transmission: .3, thickness: .3, clearcoat: 1 }); }
  function ajouterA(parent, obj, liste){ parent.add(obj); liste.push(obj); return obj; }
  function fabriquerTenue(p){
    const f = FORMES[p - 1], L = [];
    if (f.tenue === 'costume') {
      const veste = new THREE.MeshPhysicalMaterial({ color: 0x4a2a1a, roughness: .7, sheen: .6, sheenColor: new THREE.Color(0x8a5a3a) });
      const v = ajouterA(torse, new THREE.Mesh(S(.44), veste), L); v.scale.set(1.03, 1.2, .93); v.position.y = .3;
      const chemise = ajouterA(torse, new THREE.Mesh(new THREE.ConeGeometry(.2, .5, 3), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .6 })), L); chemise.rotation.x = Math.PI; chemise.position.set(0, .5, .36); chemise.scale.z = .3;
      const cravate = ajouterA(torse, new THREE.Mesh(new THREE.ConeGeometry(.06, .34, 4), new THREE.MeshPhysicalMaterial({ color: 0xc41e2a, roughness: .4, clearcoat: .5 })), L); cravate.rotation.x = Math.PI; cravate.position.set(0, .45, .42);
      const noeud = ajouterA(torse, new THREE.Mesh(S(.045), cravate.material), L); noeud.position.set(0, .64, .4);
      for (const b of [brasG, brasD]) { const m = ajouterA(b, new THREE.Mesh(new THREE.CapsuleGeometry(.115, .28, 8, 16), veste), L); m.position.copy(b.children[0].position); m.rotation.copy(b.children[0].rotation); }
      /* pile de documents dans un bras */
      const doc = new THREE.Group(); for (let k = 0; k < 5; k++) { const d = new THREE.Mesh(new THREE.BoxGeometry(.36, .04, .27), new THREE.MeshStandardMaterial({ color: k % 2 ? 0xfff8ea : 0xf2e8d2, roughness: .9 })); d.position.y = k * .045; d.rotation.y = rnd(-.15, .15); doc.add(d); }
      doc.position.set(.08, -.42, .22); doc.rotation.z = -.2; ajouterA(brasD, doc, L);
      return { L, f };
    }
    const MET = metal(f.metal), LIS = metal(f.liseré || 0xf0c050), GEM = gemme(f.gemme);
    const plastr = ajouterA(torse, new THREE.Mesh(new THREE.SphereGeometry(.45, 32, 24, 0, Math.PI * 2, 0, Math.PI * .72), MET), L); plastr.scale.set(1.02, 1.12, .95); plastr.position.y = .32;
    const ceinture = ajouterA(torse, new THREE.Mesh(new THREE.TorusGeometry(.41, .045, 12, 32), LIS), L); ceinture.rotation.x = Math.PI / 2; ceinture.position.y = .06; ceinture.scale.set(1, .92, 1);
    const g1 = ajouterA(torse, new THREE.Mesh(new THREE.OctahedronGeometry(.08), GEM), L); g1.position.set(0, .45, .42); g1.scale.set(1, 1.3, .6);
    for (const [b, s] of [[brasG, 1], [brasD, -1]]) {
      const ep = ajouterA(b, new THREE.Mesh(new THREE.SphereGeometry(.2, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), MET), L); ep.position.set(.02 * s, .02, 0); ep.rotation.z = -.4 * s; ep.scale.set(1.1, .8, 1);
      const bord = ajouterA(b, new THREE.Mesh(new THREE.TorusGeometry(.18, .025, 8, 24), LIS), L); bord.position.set(.02 * s, .02, 0); bord.rotation.set(Math.PI / 2, 0, -.4 * s); bord.scale.set(1.1, 1, 1);
      const gant = ajouterA(b, new THREE.Mesh(new THREE.CylinderGeometry(.12, .1, .16, 16), MET), L); gant.position.set(.11 * s, -.36, .02);
    }
    for (const j of [jambeG, jambeD]) { const bo = ajouterA(j, new THREE.Mesh(new THREE.CylinderGeometry(.15, .17, .26, 16), MET), L); bo.position.y = -.4; }
    /* cape */
    const cape = ajouterA(torse, new THREE.Mesh(new THREE.CylinderGeometry(.42, .7, 1.25, 24, 1, true, Math.PI * .62, Math.PI * .76),
      new THREE.MeshPhysicalMaterial({ color: f.cape, roughness: .6, sheen: .8, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide })), L);
    cape.position.set(0, .05, -.06); cape.userData.cape = true;
    if (f.couronne) {
      const co = new THREE.Group(); co.position.set(0, .44, 0); co.rotation.x = -.12;
      const anneau = new THREE.Mesh(new THREE.TorusGeometry(.2, .03, 10, 24), LIS); anneau.rotation.x = Math.PI / 2; co.add(anneau);
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, pi = new THREE.Mesh(new THREE.ConeGeometry(.04, .15, 8), LIS); pi.position.set(Math.cos(a) * .2, .07, Math.sin(a) * .2); co.add(pi); }
      const gc = new THREE.Mesh(new THREE.OctahedronGeometry(.045), GEM); gc.position.set(0, .06, .2); co.add(gc);
      ajouterA(tete, co, L);
    }
    for (const a of f.accessoires) {
      if (a === 'livre') { const li = new THREE.Group(); const c1 = new THREE.Mesh(new THREE.BoxGeometry(.3, .04, .38), new THREE.MeshStandardMaterial({ color: 0x2b4fa8 })); c1.rotation.z = .25; c1.position.x = -.14; li.add(c1);
        const c2 = c1.clone(); c2.rotation.z = -.25; c2.position.x = .14; li.add(c2); const pa = new THREE.Mesh(new THREE.BoxGeometry(.52, .05, .34), new THREE.MeshStandardMaterial({ color: 0xfff6e0 })); pa.position.y = .03; li.add(pa);
        li.position.set(-.1, -.44, .28); li.rotation.x = .9; ajouterA(brasD, li, L); }
      if (a === 'baton') { const ba = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, 1.3, 10), LIS); ba.add(m);
        const fl = new THREE.Mesh(new THREE.OctahedronGeometry(.1), GEM); fl.position.y = .72; ba.add(fl); const ha = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: 0x6ac8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); ha.scale.set(.7, .9, 1); ha.position.y = .76; ba.add(ha);
        ba.position.set(.12, -.45, .1); ba.rotation.z = -.15; ajouterA(brasG, ba, L); }
      if (a === 'epee' || a === 'epee2') {
        const s = a === 'epee' ? 1 : -1, b = s > 0 ? brasG : brasD, ep = new THREE.Group();
        const lameM = new THREE.MeshPhysicalMaterial({ color: f.lame, emissive: f.lame, emissiveIntensity: f.glace ? .8 : 1.6, roughness: .1, transmission: f.glace ? .5 : 0, thickness: .2, clearcoat: 1 });
        const lame = new THREE.Mesh(new THREE.BoxGeometry(.09, .95, .025), lameM); lame.position.y = .55; ep.add(lame);
        const pointe = new THREE.Mesh(new THREE.ConeGeometry(.064, .18, 4), lameM); pointe.position.y = 1.11; pointe.rotation.y = Math.PI / 4; pointe.scale.z = .3; ep.add(pointe);
        const garde = new THREE.Mesh(new THREE.BoxGeometry(.3, .05, .06), LIS); garde.position.y = .06; ep.add(garde);
        const poignee = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .16, 8), BRUN); poignee.position.y = -.04; ep.add(poignee);
        const ha = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: f.lame, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false })); ha.scale.set(.55, 1.5, 1); ha.position.y = .6; ep.add(ha);
        ep.position.set(.12 * s, -.47, .06); ep.rotation.set(.15, 0, -.35 * s); ajouterA(b, ep, L);
      }
      if (a === 'ailes') {
        for (const s of [-1, 1]) { const aile = new THREE.Group(); aile.position.set(.2 * s, .62, -.3);
          for (let k = 0; k < 9; k++) { const pl = new THREE.Mesh(new THREE.ConeGeometry(.11, 1.05 + k * .1, 12), new THREE.MeshPhysicalMaterial({ color: f.ailes, emissive: k % 2 ? 0xffb020 : f.ailes, emissiveIntensity: 1.5, roughness: .3, transparent: true, opacity: .93 }));
            pl.scale.z = .35; pl.position.set(s * (.2 + k * .11), .25 + k * .06, -k * .015); pl.rotation.z = -s * (.15 + k * .17); aile.add(pl); }
          const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: f.ailes, transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(1.8, 1.6, 1); halo.position.set(s * .7, .7, -.1); aile.add(halo);
          aile.userData.aile = s; ajouterA(torse, aile, L); }
      }
    }
    return { L, f };
  }
  /* particules autour de Kitsune (braises, givre, étincelles) */
  const partMat = new THREE.SpriteMaterial({ map: haloTex(), color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  function particulesTenue(f){ effets.forEach(e => kit.remove(e.s)); effets.length = 0; if (!f.particules) return;
    for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(partMat.clone()); s.material.color.set(f.particules); s.scale.setScalar(rnd(.06, .14)); kit.add(s); effets.push({ s, a: rnd(0, 6.28), r: rnd(.5, 1), y: rnd(0, 2.2), v: rnd(.2, .6) }); } }
  /* bonnet de fête (sans couronne) */
  let bonnet = null;
  function majBonnet(f){ if (bonnet) { tete.remove(bonnet); bonnet = null; } if (!FETES || f.couronne) return;
    bonnet = new THREE.Group(); const rouge = new THREE.MeshPhysicalMaterial({ color: 0xd41f2a, roughness: .7, sheen: 1, sheenColor: new THREE.Color(0xff8080) });
    const c = new THREE.Mesh(new THREE.ConeGeometry(.3, .55, 24), rouge); c.position.set(0, .27, -.02); c.rotation.x = -.35; c.rotation.z = .25; bonnet.add(c);
    const bord = new THREE.Mesh(new THREE.TorusGeometry(.3, .07, 12, 28), CREME); bord.rotation.x = Math.PI / 2; bonnet.add(bord);
    const po = new THREE.Mesh(S(.08), CREME); po.position.set(.13, .48, -.18); bonnet.add(po);
    bonnet.position.set(0, .4, -.02); bonnet.rotation.x = -.1; tete.add(bonnet); }

  /* palier courant (lu sur l'image du Fox 2D, que Fox continue de mettre à jour) */
  const palierImg = () => { const t = parseInt(img.getAttribute('data-tier') || '0', 10); if (t >= 1) return Math.min(10, t);
    const m = (img.getAttribute('src') || '').match(/foxplayer-(\d+)/); if (m) return +m[1];
    try { const l = (window._fox_pre && window._fox_pre.lvl) || parseInt(LS.get('rpg_level') || '1', 10); return Math.min(10, Math.ceil(Math.min(l, 50) / 5)) || 1; } catch(e){ return 1; } };
  let palier = palierImg(), tenue = fabriquerTenue(palier);
  particulesTenue(tenue.f); majBonnet(tenue.f);

  /* ── Évolution (comme un Pokémon) ── */
  let evo = null;
  const evoTxt = document.createElement('div');
  evoTxt.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 120px);transform:translateX(-50%);z-index:9000;background:rgba(255,255,255,.96);color:#1d1d2b;border:3px solid #2b3a78;border-radius:14px;padding:12px 16px;font-weight:800;font-size:15px;text-align:center;max-width:86%;display:none;box-shadow:0 10px 30px rgba(0,0,0,.45)';
  const voile = document.createElement('div');
  voile.style.cssText = 'position:fixed;inset:0;z-index:8999;pointer-events:none;background:radial-gradient(ellipse at 50% 70%,rgba(255,255,255,0) 0,rgba(6,8,24,.7) 70%);opacity:0;transition:opacity .6s';
  document.body.append(voile, evoTxt);
  const meshesDe = objs => { const out = []; objs.forEach(o => o.traverse(m => { if (m.isMesh && m.material && 'emissive' in m.material) out.push(m); })); return out; };
  const corpsMeshes = meshesDe([kit]);
  function blanchir(liste, k){ liste.forEach(m => { const mt = m.material; if (!mt.userData.em0) mt.userData.em0 = { c: mt.emissive.clone(), i: mt.emissiveIntensity };
    mt.emissive.copy(mt.userData.em0.c).lerp(new THREE.Color(0xffffff), k); mt.emissiveIntensity = mt.userData.em0.i * (1 - k) + 2.2 * k; }); }
  function evoluer(de, a){
    const ancienne = tenue, nouvelle = fabriquerTenue(a); nouvelle.L.forEach(o => o.visible = false);
    evo = { t: 0, de, a, ancienne, nouvelle };
    voile.style.opacity = '1'; evoTxt.style.display = 'block'; evoTxt.innerHTML = 'Quoi ? <b>Kitsune</b> évolue !';
  }
  function majEvo(dt){
    if (!evo) return; evo.t += dt; const t = evo.t;
    const tous = meshesDe([kit]);
    if (t < 1.2) blanchir(tous, t / 1.2);
    else if (t < 5.4) { blanchir(tous, 1); const f = 1.2 + Math.pow((t - 1.2) / 4.2, 2) * 14, nouv = Math.sin((t - 1.2) * f * Math.PI) > 0;
      evo.ancienne.L.forEach(o => o.visible = !nouv); evo.nouvelle.L.forEach(o => o.visible = nouv); kit.scale.setScalar(1 + Math.sin(t * 10) * .03); }
    else if (!evo.fini) { evo.fini = true; evo.ancienne.L.forEach(o => o.parent && o.parent.remove(o)); evo.nouvelle.L.forEach(o => o.visible = true);
      tenue = evo.nouvelle; particulesTenue(tenue.f); majBonnet(tenue.f); kit.scale.setScalar(1); eclat();
      evoTxt.innerHTML = `Félicitations ! Kitsune est devenu<br><b style="color:#e8601c">${tenue.f.nom}</b> !`; }
    else if (t < 6.8) blanchir(meshesDe([kit]), Math.max(0, 1 - (t - 5.4) / 1.2));
    else if (t > 9) { blanchir(meshesDe([kit]), 0); voile.style.opacity = '0'; evoTxt.style.display = 'none'; evo = null; humeur.joie = 1.5; }
  }
  const eclats = [];
  function eclat(){ for (let i = 0; i < 60; i++) { const s = new THREE.Sprite(partMat.clone()); s.material.color.set(i % 2 ? 0xffe08a : 0xffffff); s.scale.setScalar(rnd(.08, .2)); s.position.set(0, 1.3, 0); kit.add(s);
    const a = rnd(0, 6.28), b = rnd(-1, 1); eclats.push({ s, v: new THREE.Vector3(Math.cos(a) * 3, b * 3 + 1, Math.sin(a) * 3), t: 0 }); } }
  window.kitsune3dEvoluer = (de, a) => { if (!evo) evoluer(de || Math.max(1, palier - 1), a || palier); };
  /* Palier : Fox le pose sur l'image (updatePNJLevel, au chargement puis à chaque niveau).
     On compare au dernier palier VU en 3D (FOX_3D_PALIER) : s'il a monté, même pendant ton
     absence, Kitsune évolue sous tes yeux ; sinon on applique simplement la bonne tenue. */
  const changerTenue = p => { tenue.L.forEach(o => o.parent && o.parent.remove(o)); tenue = fabriquerTenue(p); particulesTenue(tenue.f); majBonnet(tenue.f); };
  function verifierPalier(){
    if (evo || !img.hasAttribute('data-tier')) return;
    const p = palierImg(), vu = parseInt(LS.get('FOX_3D_PALIER') || '0', 10) || 0;
    if (vu && p > vu) { if (p !== palier) { palier = vu; changerTenue(vu); } const de = palier; palier = p; LS.set('FOX_3D_PALIER', String(p)); setTimeout(() => evoluer(de, p), 900); return; }
    if (p !== palier) { palier = p; changerTenue(p); }
    if (p !== vu) LS.set('FOX_3D_PALIER', String(p));
  }
  new MutationObserver(verifierPalier).observe(img, { attributes: true, attributeFilter: ['data-tier', 'src'] });
  verifierPalier();

  /* ── Parole : la bouche bouge le temps de la bulle ── */
  const bulle = document.getElementById('kitsune-bubble-text');
  let parole = 0;
  if (bulle) new MutationObserver(() => { const n = (bulle.textContent || '').trim().length; parole = Math.min(6, Math.max(1.2, n * .045)); humeur.regard = 1; })
    .observe(bulle, { childList: true, characterData: true, subtree: true });
  /* ── Humeur : pénalité (burnout), XP gagnée, toucher ── */
  const humeur = { fatigue: 0, joie: 0, saut: 0, regard: 0 };
  const hudXp = document.getElementById('hud-xp');
  if (hudXp) new MutationObserver(() => { humeur.joie = 1; humeur.saut = 1; }).observe(hudXp, { childList: true, characterData: true, subtree: true });
  centre.addEventListener('pointerdown', () => { humeur.saut = 1; humeur.joie = 1; humeur.tour = true; });
  setInterval(() => { try { const b = (window.gameState && gameState.burnout) || 0; humeur.fatigue = Math.min(1, Math.max(0, (b - 40) / 50)); } catch(e){} }, 2000);

  /* ── Animation ── */
  let last = performance.now(), t = 0, cligne = 2.5, cligneT = 0, oreilleT = 4;
  function boucle(now){
    requestAnimationFrame(boucle);
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    if (document.hidden) return;
    const fat = humeur.fatigue, joie = humeur.joie;
    humeur.joie = Math.max(0, joie - dt * .5);
    /* respiration, balancement */
    const resp = Math.sin(t * 2.2) * (fat ? .012 : .02);
    torse.scale.set(1 + resp, 1 - resp * .5 + .0, 1 + resp);
    hanches.rotation.z = Math.sin(t * 1.1) * .03; torse.rotation.y = Math.sin(t * .7) * .12;
    torse.rotation.x = fat * .12;
    /* saut de joie */
    if (humeur.saut > 0) { humeur.saut = Math.max(0, humeur.saut - dt * 1.6); const s = Math.sin((1 - humeur.saut) * Math.PI); kit.position.y = s * .45; kit.rotation.y = humeur.tour ? (1 - humeur.saut) * Math.PI * 2 : kit.rotation.y; if (humeur.saut === 0) { humeur.tour = false; kit.rotation.y = 0; } }
    else { kit.position.y = 0; kit.rotation.y += (Math.sin(t * .4) * .2 - kit.rotation.y) * .05; }
    /* tête : regarde autour, penche quand il parle */
    tete.rotation.y = Math.sin(t * .5) * .25 + Math.sin(t * 1.7) * .05;
    tete.rotation.x = Math.sin(t * .9) * .05 + fat * .18 - (parole > 0 ? Math.sin(t * 6) * .04 : 0);
    tete.rotation.z = Math.sin(t * .6) * .06 + (parole > 0 ? Math.sin(t * 3) * .05 : 0);
    /* bras : saluent quand il parle ou est content */
    brasG.rotation.z = .12 + Math.sin(t * 1.4) * .05 + (joie > .3 ? Math.sin(t * 12) * .25 + .6 : 0);
    brasD.rotation.z = -.12 - Math.sin(t * 1.4) * .05 - (parole > 0 ? .25 + Math.sin(t * 5) * .15 : 0);
    brasG.rotation.x = brasD.rotation.x = Math.sin(t * 1.1) * .06;
    /* queue qui fouette */
    segQ.forEach((g, i) => { g.rotation.z = Math.sin(t * (fat ? 1.2 : 2.6) - i * .6) * (.12 + i * .03) * (1 - fat * .6); });
    /* oreilles : basses si fatigué, frémissent parfois */
    oreilleT -= dt; const fr = oreilleT < 0 ? Math.sin(-oreilleT * 30) * .2 : 0; if (oreilleT < -.35) oreilleT = rnd(3, 7);
    oreilles.forEach(o => { o.rotation.z = (-.32 - fat * .7) * o.userData.s + (o.userData.s > 0 ? fr : 0); o.rotation.x = -fat * .4; });
    /* yeux : clignements, fatigue, regard */
    cligne -= dt; if (cligne < 0) { cligneT = .14; cligne = rnd(2.2, 5); }
    let ouv = 1; if (cligneT > 0) { cligneT -= dt; ouv = Math.abs(cligneT - .07) / .07; }
    ouv = Math.min(ouv, 1 - fat * .45); if (joie > .6) ouv = Math.min(ouv, .55);   // yeux plissés de joie
    yeux.forEach(o => { o.scale.y = Math.max(.08, ouv); o.userData.sourcil.rotation.z = Math.PI / 2 + (.15 + fat * .35 - joie * .2) * o.userData.s; o.userData.sourcil.position.y = .2 + joie * .03 - fat * .02; });
    /* bouche : parle (syllabes), sourit, baille si fatigué */
    let ouvB = 0; if (parole > 0) { parole -= dt; ouvB = Math.max(0, Math.sin(t * 16) * .6 + Math.sin(t * 9.3) * .4) ; }
    else if (fat > .5 && Math.sin(t * .35) > .97) ouvB = .9;
    else if (joie > .4) ouvB = .35;
    gueule.scale.y = .05 + ouvB * .8; gueule.position.y = -.03 - ouvB * .04; langue.visible = ouvB > .25; sourire.visible = ouvB < .2;
    /* cape et ailes */
    for (const o of tenue.L) { if (o.userData.cape) o.rotation.x = Math.sin(t * 1.6) * .04 - .05; if (o.userData.aile) o.rotation.y = o.userData.aile * (Math.sin(t * 3.2) * .25 + .15); }
    /* particules */
    effets.forEach(e => { e.y += dt * e.v; if (e.y > 2.6) e.y = 0; e.a += dt * .6; e.s.position.set(Math.cos(e.a) * e.r, e.y, Math.sin(e.a) * e.r * .6); e.s.material.opacity = Math.sin(e.y / 2.6 * Math.PI) * .9; });
    for (let i = eclats.length - 1; i >= 0; i--) { const e = eclats[i]; e.t += dt; e.v.y -= dt * 2; e.s.position.addScaledVector(e.v, dt); e.s.material.opacity = Math.max(0, 1 - e.t / 1.3); if (e.t > 1.3) { kit.remove(e.s); eclats.splice(i, 1); } }
    majEvo(dt);
    r.render(scene, cam);
  }
  requestAnimationFrame(boucle);
  window.kitsune3d = { palier: () => palier, forme: () => tenue.f.nom, parler: s => { parole = s || 2; }, humeur,
    forcer: p => { if (evo) return; palier = p; changerTenue(p); } };
}

/* démarrage (en fin de fichier : toutes les constantes sont prêtes) */
if (LS.get('FOX_3D') !== '0') demarrer();
