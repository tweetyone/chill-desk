// ============================================================
// ITEM FACTORY FUNCTIONS — each returns a THREE.Group
// Convention: every item is built with its base resting on y = 0.
// Scale: 1 unit ≈ 20 cm.
// ============================================================
/* global THREE */
import { mat, mk, glaze, rbox, woodMat, col } from './scene.js';
import { makeGlow } from './textures.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
function lathe(pts, seg) { return new THREE.LatheGeometry(pts.map(p => V2(p[0], p[1])), seg || 40); }
// --- Skin: the current room's take on the desk objects (set before items are built) ---
const METALS = { brass: [0xb48a44, 1], chrome: [0xc9ced4, 1], iron: [0x1c1c1e, .7], copper: [0xb9744a, 1], gold: [0xd4af5a, 1], steel: [0x8a94a2, 1] };
const DEFAULT_SKIN = { metal: 'brass', shade: 0x20382f, ceramic: 0xefe8db, accent: 0x9db5a4, cover: 0x2c4a3e, wax: 0xf2e3c2, pot: 0xe4dccd, wood: 'walnut', led: [255, 176, 86], charm: 'globe' };
export const SKIN = Object.assign({}, DEFAULT_SKIN);
export function setItemSkin(sk) { Object.keys(SKIN).forEach(k => delete SKIN[k]); Object.assign(SKIN, DEFAULT_SKIN, sk || {}); }
function brass(ro) { const m = METALS[SKIN.metal] || METALS.brass; return mat(m[0], ro === undefined ? .3 : ro, m[1], { envMapIntensity: 1 }); }
function srgbTex(cv) { const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }

// --- GLB model loader helper ---
const glbLoader = new THREE.GLTFLoader();
// Callback set by items-registry to re-collect meshes after async load
let _onGLBReady = null;
export function setOnGLBReady(fn) { _onGLBReady = fn; }

export function loadGLBModel(path, scale, onLoad) {
  const g = new THREE.Group();
  glbLoader.load(path, (gltf) => {
    const model = gltf.scene;
    model.scale.setScalar(scale);
    // Auto-center the model
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
    model.traverse(c => {
      if (c.isMesh) {
        c.castShadow = true; c.receiveShadow = true;
        if (c.material && 'envMapIntensity' in c.material) c.material.envMapIntensity = .3;
      }
    });
    g.add(model);
    g.userData.model = model;
    // Play animations if available
    if (gltf.animations && gltf.animations.length > 0) {
      const mixer = new THREE.AnimationMixer(model);
      gltf.animations.forEach(clip => { mixer.clipAction(clip).play(); });
      g.userData.mixer = mixer;
    }
    if (onLoad) onLoad(g, gltf);
    // Re-collect meshes so raycasting works for drag
    if (_onGLBReady) _onGLBReady();
  });
  return g;
}

// ------------------------------------------------------------
// Desk lamp — brass gooseneck with an enamel dome shade
// ------------------------------------------------------------
export function makeLamp() {
  const g = new THREE.Group(), B = brass(.28);
  // Weighted base
  g.add(mk(lathe([[0, 0], [.4, 0], [.43, .02], [.43, .05], [.4, .075], [.12, .1], [.06, .16], [0, .16]]), B, 0, 0, 0, 0, 0, 0, true));
  // Stem + gooseneck
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, .14, 0), new THREE.Vector3(0, 1.0, 0), new THREE.Vector3(.01, 1.7, 0),
    new THREE.Vector3(.2, 2.2, 0), new THREE.Vector3(.56, 2.36, 0), new THREE.Vector3(.82, 2.26, 0),
  ]);
  g.add(mk(new THREE.TubeGeometry(curve, 48, .032, 12), B, 0, 0, 0, 0, 0, 0, true));
  g.add(mk(new THREE.SphereGeometry(.05, 16, 12), B, .01, 1.7, 0));
  // Head (tilted toward the work area)
  const head = new THREE.Group(); head.position.set(.84, 2.22, 0); head.rotation.z = .3; g.add(head);
  head.add(mk(new THREE.CylinderGeometry(.06, .075, .12, 18), B, 0, .05, 0));
  const shadeProf = [[.07, 0], [.2, -.03], [.36, -.14], [.46, -.3], [.49, -.42]];
  const outer = mk(lathe(shadeProf, 48), glaze(SKIN.shade, .32, { side: THREE.DoubleSide }), 0, 0, 0, 0, 0, 0, true);
  head.add(outer);
  const innerM = mat(0xf3ead8, .7, 0, { emissive: new THREE.Color(0xffc98a), emissiveIntensity: 0 });
  head.add(mk(lathe(shadeProf.map(p => [p[0] * .965, p[1] - .012]), 48), innerM));
  const rim = mk(new THREE.TorusGeometry(.49, .012, 8, 48), B, 0, -.42, 0, Math.PI / 2, 0, 0); head.add(rim);
  const bm = new THREE.MeshBasicMaterial({ color: 0x40382e, toneMapped: false });
  head.add(mk(new THREE.SphereGeometry(.1, 16, 12), bm, 0, -.2, 0));
  const glow = makeGlow(0xffc27a, 2.6, 0); glow.position.set(0, -.3, 0); head.add(glow);
  // Light: a soft spot under the shade + a little warm spill
  const sp = new THREE.SpotLight(col(0xffc98c), 0, 14, 1.02, .85, 1.3);
  sp.position.set(0, -.12, 0);
  const st = new THREE.Object3D(); st.position.set(0, -3, 0); head.add(st); sp.target = st; head.add(sp);
  sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0012; sp.shadow.normalBias = .02; sp.shadow.radius = 5;
  sp.shadow.camera.near = .3; sp.shadow.camera.far = 14;
  const pt = new THREE.PointLight(col(0xffb877), 0, 5, 2);
  pt.position.set(0, -.5, 0); head.add(pt);
  // Bounce: the lit desktop throws warm light back into the room
  const bounce = new THREE.PointLight(col(0xffc898), 0, 15, 1.4);
  bounce.position.set(1.9, .9, 0); g.add(bounce);
  g.userData.pt = pt; g.userData.sp = sp; g.userData.bm = bm;
  g.userData.setOn = function (on) {
    sp.intensity = on ? 5.2 : 0; pt.intensity = on ? .7 : 0; bounce.intensity = on ? .24 : 0;
    bm.color.set(on ? 0xfff0d4 : 0x40382e);
    innerM.emissiveIntensity = on ? .85 : 0;
    glow.material.opacity = on ? .5 : 0; glow.visible = on;
  };
  g.userData.setOn(false);
  return g;
}

// ------------------------------------------------------------
// Turntable — walnut plinth, alloy platter, S-arm
// ------------------------------------------------------------
function vinylTexture() {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d'), h = S / 2;
  c.fillStyle = '#0c0c0d'; c.fillRect(0, 0, S, S);
  for (let r = 70; r < 248; r += 1.6) {
    c.strokeStyle = 'rgba(255,255,255,' + (.02 + Math.random() * .05).toFixed(3) + ')'; c.lineWidth = .8;
    c.beginPath(); c.arc(h, h, r, 0, 6.29); c.stroke();
  }
  [112, 158, 204].forEach(r => { c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = 2.4; c.beginPath(); c.arc(h, h, r, 0, 6.29); c.stroke(); });
  // Anisotropic sheen wedges
  for (let k = 0; k < 2; k++) {
    const gr = c.createConicGradient ? c.createConicGradient(k * Math.PI, h, h) : null;
    if (!gr) break;
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.04, 'rgba(255,255,255,.1)'); gr.addColorStop(.08, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(h, h, 248, 0, 6.29); c.fill();
  }
  // Label
  c.fillStyle = '#c8553a'; c.beginPath(); c.arc(h, h, 62, 0, 6.29); c.fill();
  c.fillStyle = '#efe4cf'; c.beginPath(); c.arc(h, h, 62, Math.PI * .08, Math.PI * .92); c.fill();
  c.strokeStyle = 'rgba(40,20,10,.55)'; c.lineWidth = 2;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(h - 30 + i * 4, h + 24 + i * 9); c.lineTo(h + 30 - i * 4, h + 24 + i * 9); c.stroke(); }
  c.fillStyle = '#18130f'; c.beginPath(); c.arc(h, h, 5, 0, 6.29); c.fill();
  return srgbTex(cv);
}

export function makePlayer() {
  const g = new THREE.Group();
  const P = new THREE.Group(); P.position.y = .25; g.add(P); // old origin convention: plinth centred on y = 0
  const alu = mat(0xb9b9b6, .28, 1, { envMapIntensity: .9 }), dark = mat(0x151515, .55, .1);
  P.add(mk(rbox(2.4, .36, 1.8, .06, 3), woodMat(SKIN.wood, .5, .4), 0, -.03, 0, 0, 0, 0, true));
  P.add(mk(rbox(2.3, .03, 1.7, .012, 1), mat(0x1b1b1c, .42, .2), 0, .163, 0));
  // Platter + mat
  P.add(mk(lathe([[0, 0], [.63, 0], [.645, .012], [.645, .07], [.63, .082], [0, .082]], 64), alu, -.3, .178, .1, 0, 0, 0, true));
  P.add(mk(new THREE.CylinderGeometry(.615, .615, .012, 64), mat(0x101010, .95, 0), -.3, .266, .1));
  // Record (one textured disc so it can spin)
  const discM = new THREE.MeshStandardMaterial({ map: vinylTexture(), roughness: .32, metalness: .15, envMapIntensity: .7 });
  const sideM = mat(0x0c0c0d, .4, .1);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .012, 64), [sideM, discM, sideM]);
  disc.position.set(-.3, .279, .1); disc.castShadow = true; P.add(disc);
  const lbl = disc; // kept for backwards compatibility
  P.add(mk(new THREE.CylinderGeometry(.014, .014, .07, 12), alu, -.3, .31, .1));
  // Tonearm: pivot tower + arm (pivots about Y; rest ≈ 82°, playing = 30°)
  P.add(mk(new THREE.CylinderGeometry(.085, .095, .05, 24), alu, .82, .2, -.42));
  P.add(mk(new THREE.CylinderGeometry(.045, .045, .2, 18), alu, .82, .28, -.42, 0, 0, 0, true));
  const taG = new THREE.Group();
  const tube = mk(new THREE.CylinderGeometry(.016, .016, .98, 12), alu, -.36, 0, 0, 0, 0, Math.PI / 2, true); taG.add(tube);
  taG.add(mk(rbox(.14, .035, .09, .01, 1), dark, -.9, -.012, 0, 0, 0, 0, true));          // headshell
  taG.add(mk(new THREE.CylinderGeometry(.006, .006, .09, 6), alu, -.94, 0, .06, Math.PI / 2, 0, 0)); // finger lift
  taG.add(mk(new THREE.CylinderGeometry(.055, .055, .14, 18), mat(0x2a2a2a, .35, .8), .2, 0, 0, 0, 0, Math.PI / 2, true)); // counterweight
  taG.add(mk(new THREE.SphereGeometry(.04, 14, 10), alu, 0, 0, 0));
  taG.position.set(.82, .39, -.42); taG.rotation.y = Math.PI / 2.2; P.add(taG);
  // Controls
  P.add(mk(new THREE.CylinderGeometry(.085, .09, .07, 28), alu, .82, .213, .55, 0, 0, 0, true));
  P.add(mk(new THREE.BoxGeometry(.012, .012, .07), dark, .82, .252, .525));
  P.add(mk(new THREE.CylinderGeometry(.04, .04, .03, 18), alu, .5, .193, .68));
  const ldm = new THREE.MeshBasicMaterial({ color: 0x2a1c10, toneMapped: false });
  P.add(mk(new THREE.CylinderGeometry(.016, .016, .012, 10), ldm, 1.02, .184, .7));
  // Feet
  [-1, 1].forEach(s => { [-1, 1].forEach(s2 => { P.add(mk(new THREE.CylinderGeometry(.09, .08, .05, 18), mat(0x111111, .8, .2), s * .95, -.225, s2 * .68)); }); });
  g.userData.disc = disc; g.userData.lbl = lbl; g.userData.ta = taG;
  // ui.js toggles ldm.emissiveIntensity — route that to the indicator colour
  g.userData.ldm = { set emissiveIntensity(v) { ldm.color.set(v > 0 ? 0xffb45e : 0x2a1c10); }, get emissiveIntensity() { return 0; } };
  return g;
}

// ------------------------------------------------------------
// Candles — shared flame + light plumbing, several styles
// ------------------------------------------------------------
function makeFlame(s) {
  s = s || 1;
  const fg = new THREE.Group();
  const fl = (w, hh, c, o) => {
    const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([w * Math.pow(Math.sin(Math.PI * Math.pow(t, .62)), 1.1) + .0001, t * hh]); }
    const m = new THREE.Mesh(lathe(pts, 16), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.raycast = function () {}; return m;
  };
  fg.add(fl(.04 * s, .21 * s, 0xff7a1c, .55)); fg.add(fl(.026 * s, .15 * s, 0xffc35a, .85)); fg.add(fl(.012 * s, .08 * s, 0xfff6d8, 1));
  const glow = makeGlow(0xffa24a, 1.15 * s, .42); glow.position.y = .09 * s; fg.add(glow);
  return fg;
}
function wick(g, x, y, z) { g.add(mk(new THREE.CylinderGeometry(.005, .005, .055, 6), mat(0x1a1612, .95), x, y, z)); }
function waxMat(c) { return mat(c, .62, 0, { emissive: new THREE.Color(0xffa860), emissiveIntensity: 0 }); }
// flames: [[x, y, z, scale]] in item space · power scales the light
function finishCandle(g, flames, waxMats, power) {
  const holder = new THREE.Group(), list = []; let cy = 0;
  flames.forEach(f => { const fl = makeFlame(f[3]); fl.position.set(f[0], f[1], f[2]); holder.add(fl); list.push(fl); cy += f[1]; });
  holder.visible = false; g.add(holder);
  const cl = new THREE.PointLight(col(0xff9a48), 0, 6.5, 1.7); cl.position.y = cy / flames.length + .16; g.add(cl);
  Object.assign(g.userData, { fg: holder, flames: list, cl, lit: false, power: power || 1 });
  g.userData.setOn = function (on) { g.userData.lit = on; holder.visible = on; cl.intensity = on ? .85 * g.userData.power : 0; waxMats.forEach(m => { m.emissiveIntensity = on ? .1 : 0; }); };
  return g;
}

// Beeswax pillar in a small brass chamberstick
export function makeCandle(h) {
  const g = new THREE.Group(), B = brass(.34);
  g.add(mk(lathe([[0, 0], [.2, 0], [.235, .02], [.245, .045], [.225, .05], [.12, .032], [.115, .1], [.1, .1], [.098, .04], [0, .04]], 32), B, 0, 0, 0, 0, 0, 0, true));
  g.add(mk(new THREE.TorusGeometry(.06, .013, 8, 20), B, .27, .05, 0, Math.PI / 2, 0, 0));
  const wm = waxMat(SKIN.wax), y0 = .04, top = y0 + h;
  g.add(mk(lathe([[0, y0], [.094, y0], [.096, y0 + h * .5], [.093, top - .02], [.086, top], [.06, top - .012], [.02, top - .028], [0, top - .03]], 28), wm, 0, 0, 0, 0, 0, 0, true));
  const drip = mk(new THREE.SphereGeometry(.018, 8, 8), wm, .093, top - .09, .02); drip.scale.set(.8, 2.6, .8); g.add(drip);
  wick(g, 0, top, 0);
  return finishCandle(g, [[0, top + .02, 0, 1]], [wm], 1);
}

// Scented candle in an amber glass jar
export function makeJarCandle() {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: col(0xc9792e), roughness: .08, metalness: 0, transparent: true, opacity: .5, envMapIntensity: .9, side: THREE.DoubleSide, depthWrite: false });
  const jar = mk(lathe([[0, 0], [.2, 0], [.22, .02], [.22, .34], [.2, .37], [.2, .4], [.215, .41]], 36), glass, 0, 0, 0, 0, 0, 0, true); jar.renderOrder = 3; g.add(jar);
  const wm = waxMat(0xf4e6cf);
  g.add(mk(new THREE.CylinderGeometry(.205, .19, .2, 32), wm, 0, .112, 0));
  wick(g, 0, .235, 0);
  // Kraft label
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const c = cv.getContext('2d');
  c.fillStyle = '#e9dcc0'; c.fillRect(0, 0, 256, 96); c.strokeStyle = '#6a5238'; c.lineWidth = 2; c.strokeRect(8, 8, 240, 80);
  c.fillStyle = '#4a3828'; c.font = 'italic 30px Georgia, serif'; c.textAlign = 'center'; c.fillText('amber', 128, 48); c.font = '13px Georgia, serif'; c.fillText('N\u00ba 07 \u00b7 fig & cedar', 128, 72);
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(.223, .223, .16, 32, 1, true, -.7, 1.4), new THREE.MeshStandardMaterial({ map: srgbTex(cv), roughness: .9 }));
  lab.position.y = .17; lab.rotation.y = 0; g.add(lab);
  return finishCandle(g, [[0, .255, 0, .8]], [wm], .9);
}

// Three tealights in glass cups on an oak tray
export function makeTealights() {
  const g = new THREE.Group();
  g.add(mk(rbox(1.0, .05, .4, .024, 2), woodMat('oak', .5, .2), 0, .025, 0, 0, 0, 0, true));
  const cup = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .05, transparent: true, opacity: .22, envMapIntensity: 1, side: THREE.DoubleSide, depthWrite: false });
  const wm = waxMat(0xfbf3e2), flames = [];
  [-.31, 0, .31].forEach((x, i) => {
    const c = mk(lathe([[0, .05], [.1, .05], [.12, .07], [.125, .2]], 24), cup, x, 0, 0, 0, 0, 0, true); c.renderOrder = 3; g.add(c);
    g.add(mk(new THREE.CylinderGeometry(.092, .092, .06, 24), brass(.4), x, .085, 0));
    g.add(mk(new THREE.CylinderGeometry(.084, .084, .055, 24), wm, x, .092, 0));
    wick(g, x, .13, 0); flames.push([x, .14, 0, .55]);
  });
  return finishCandle(g, flames, [wm], 1.1);
}

// Slim taper in a tall brass candlestick
export function makeTaper() {
  const g = new THREE.Group(), B = brass(.3);
  g.add(mk(lathe([[0, 0], [.19, 0], [.2, .02], [.17, .045], [.06, .07], [.035, .12], [.03, .3], [.055, .34], [.03, .38], [.03, .52], [.07, .56], [.085, .6], [.05, .6], [.045, .56], [0, .56]], 32), B, 0, 0, 0, 0, 0, 0, true));
  const wm = waxMat(0xa9b89a), top = 1.42;
  g.add(mk(lathe([[0, .56], [.04, .56], [.038, 1.0], [.032, top - .03], [.012, top], [0, top]], 20), wm, 0, 0, 0, 0, 0, 0, true));
  wick(g, 0, top + .01, 0);
  return finishCandle(g, [[0, top + .03, 0, .85]], [wm], .9);
}

// Three pillars of different heights on a stoneware plate
export function makePillarTrio() {
  const g = new THREE.Group();
  g.add(mk(lathe([[0, 0], [.3, 0], [.4, .03], [.42, .05], [.4, .055], [.3, .03], [0, .03]], 40), glaze(0xe9e2d4, .4), 0, 0, 0, 0, 0, 0, true));
  const mats = [], flames = [];
  [[-.14, .08, .62, .1, 0xe7b8b0], [.15, .02, .42, .12, 0xf3e7d2], [-.02, -.17, .26, .1, 0xd9c2a0]].forEach(p => {
    const wm = waxMat(p[4]), y0 = .03, top = y0 + p[2], r = p[3]; mats.push(wm);
    g.add(mk(lathe([[0, y0], [r, y0], [r * 1.02, y0 + p[2] * .5], [r, top - .02], [r * .9, top], [r * .6, top - .014], [0, top - .03]], 28), wm, p[0], 0, p[1], 0, 0, 0, true));
    wick(g, p[0], top, p[1]); flames.push([p[0], top + .02, p[1], .95]);
  });
  return finishCandle(g, flames, mats, 1.5);
}

// ------------------------------------------------------------
// Plants — real leaf blades (curved, folded along the midrib)
// ------------------------------------------------------------
function leafGeo(len, wid, bend, fold, tipPow) {
  const g = new THREE.PlaneGeometry(1, 1, 6, 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), v = p.getY(i) + .5;
    const prof = Math.pow(Math.sin(Math.PI * Math.pow(v * .96 + .02, tipPow || .7)), .85);
    const X = x * wid * prof;
    const a = bend * v;
    const Y = bend ? Math.sin(a) / bend * len : v * len;
    const Z = bend ? (1 - Math.cos(a)) / bend * len : 0;
    const f = Math.abs(x) * 2 * fold * wid * prof;   // raise the edges: a shallow V along the midrib
    p.setXYZ(i, X, Y + f * Math.sin(a), Z - f * Math.cos(a));
  }
  g.computeVertexNormals();
  return g;
}

export function makePlant(sc, kind) {
  sc = sc || 1; const g = new THREE.Group();
  const leafy = kind !== 'snake';
  // Pot + saucer
  const potM = leafy ? mat(SKIN.pot, .78, 0) : mat(0xb8623a, .86, 0);
  const R = .27 * sc, Hh = .44 * sc;
  g.add(mk(lathe([[0, 0], [R * 1.12, 0], [R * 1.2, .02 * sc], [R * 1.22, .045 * sc], [R * 1.05, .05 * sc], [0, .035 * sc]], 36), potM, 0, 0, 0, 0, 0, 0, true));
  g.add(mk(lathe([[0, .03 * sc], [R * .74, .03 * sc], [R * .8, .06 * sc], [R * .97, Hh * .9], [R * 1.02, Hh * .92], [R * 1.03, Hh], [R * .93, Hh], [R * .9, Hh * .86], [0, Hh * .86]], 36), potM, 0, 0, 0, 0, 0, 0, true));
  g.add(mk(new THREE.CircleGeometry(R * .9, 28), mat(0x241a12, 1, 0), 0, Hh * .87, 0, -Math.PI / 2, 0, 0));
  const greens = [0x3f6b3a, 0x4f7f45, 0x345c33, 0x5c8c4e, 0x2f5530];
  const N = leafy ? 13 : 8;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), az = i * 2.39996 + (leafy ? 0 : .3);
    let len, wid, bend, tilt, fold, geo;
    if (leafy) {
      len = (.5 + t * .52) * sc; wid = (.2 + t * .1) * sc; bend = .5 + t * 1.0; tilt = .12 + t * .78; fold = .22;
      geo = leafGeo(len, wid, bend, fold, .7);
    } else {
      len = (1.15 - t * .5) * sc; wid = (.15 - t * .03) * sc; bend = .12 + t * .2; tilt = .04 + t * .32; fold = .3;
      geo = leafGeo(len, wid, bend, fold, .5);
    }
    const lm = mat(greens[i % greens.length], leafy ? .5 : .62, 0, { side: THREE.DoubleSide, envMapIntensity: .3 });
    const lf = new THREE.Mesh(geo, lm); lf.castShadow = true; lf.receiveShadow = true;
    const piv = new THREE.Group(); piv.rotation.order = 'YXZ';
    piv.position.set(Math.sin(az) * R * .22 * t, Hh * .86, Math.cos(az) * R * .22 * t);
    piv.rotation.set(tilt, az, 0); piv.add(lf); g.add(piv);
  }
  return g;
}

// ------------------------------------------------------------
// Coffee — stoneware mug and saucer, latte art, steam
// ------------------------------------------------------------
export function makeCup() {
  const g = new THREE.Group(), CM = glaze(SKIN.ceramic, .3);
  g.add(mk(lathe([[0, 0], [.2, 0], [.24, .012], [.4, .05], [.42, .062], [.41, .072], [.23, .036], [.15, .03], [0, .03]], 48), CM, 0, 0, 0, 0, 0, 0, true));
  const y0 = .03;
  g.add(mk(lathe([[0, y0], [.15, y0], [.185, y0 + .025], [.21, y0 + .17], [.222, y0 + .34], [.228, y0 + .37], [.214, y0 + .372], [.207, y0 + .34], [.196, y0 + .17], [.17, y0 + .04], [0, y0 + .03]], 44), CM, 0, 0, 0, 0, 0, 0, true));
  // Coffee surface with heart latte art
  const latteCv = document.createElement('canvas');
  latteCv.width = 128; latteCv.height = 128;
  const lx = latteCv.getContext('2d');
  lx.fillStyle = '#3a1c0c';
  lx.beginPath(); lx.arc(64, 64, 64, 0, 6.28); lx.fill();
  const edgeG = lx.createRadialGradient(64, 64, 40, 64, 64, 62);
  edgeG.addColorStop(0, 'rgba(0,0,0,0)');
  edgeG.addColorStop(1, 'rgba(0,0,0,.3)');
  lx.fillStyle = edgeG;
  lx.beginPath(); lx.arc(64, 64, 62, 0, 6.28); lx.fill();
  lx.strokeStyle = '#7a4a26';
  lx.lineWidth = 3;
  lx.beginPath(); lx.arc(64, 64, 54, 0, 6.28); lx.stroke();
  lx.save(); lx.translate(64, 64); lx.rotate(Math.PI * 1.5); lx.translate(-64, -64);
  const milkBase = lx.createRadialGradient(64, 54, 5, 64, 56, 28);
  milkBase.addColorStop(0, 'rgba(220,195,150,.4)');
  milkBase.addColorStop(1, 'rgba(220,195,150,0)');
  lx.fillStyle = milkBase;
  lx.fillRect(30, 30, 68, 50);
  lx.fillStyle = '#d2b488';
  lx.globalAlpha = .62;
  lx.beginPath();
  lx.moveTo(64, 74);
  lx.quadraticCurveTo(42, 58, 46, 46);
  lx.quadraticCurveTo(50, 36, 64, 48);
  lx.quadraticCurveTo(78, 36, 82, 46);
  lx.quadraticCurveTo(86, 58, 64, 74);
  lx.fill();
  lx.fillStyle = '#ead4ac';
  lx.globalAlpha = .5;
  lx.beginPath();
  lx.moveTo(64, 68);
  lx.quadraticCurveTo(50, 56, 52, 50);
  lx.quadraticCurveTo(55, 42, 64, 52);
  lx.quadraticCurveTo(73, 42, 76, 50);
  lx.quadraticCurveTo(78, 56, 64, 68);
  lx.fill();
  lx.globalAlpha = 1;
  lx.restore();
  const latteMat = new THREE.MeshStandardMaterial({ map: srgbTex(latteCv), roughness: .12, metalness: 0, envMapIntensity: .5 });
  g.add(mk(new THREE.CircleGeometry(.205, 32), latteMat, 0, y0 + .335, 0, -Math.PI / 2, 0, 0));
  // Handle — an ear, not a ring
  const hc = new THREE.CatmullRomCurve3([new THREE.Vector3(.2, y0 + .3, 0), new THREE.Vector3(.31, y0 + .3, 0), new THREE.Vector3(.35, y0 + .2, 0), new THREE.Vector3(.29, y0 + .1, 0), new THREE.Vector3(.19, y0 + .09, 0)]);
  g.add(mk(new THREE.TubeGeometry(hc, 20, .024, 10), CM, 0, 0, 0, 0, 0, 0, true));
  // Steam wisps — thin rising curves
  const steamGroup = new THREE.Group();
  steamGroup.position.set(0, y0 + .36, 0);
  const steamWisps = [];
  for (let wi = 0; wi < 6; wi++) {
    const pts = [];
    for (let s = 0; s <= 8; s++) pts.push(new THREE.Vector3(0, s * .06, 0));
    const curve = new THREE.BufferGeometry().setFromPoints(pts);
    const wMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .3, depthWrite: false });
    const line = new THREE.Line(curve, wMat);
    line.position.set((Math.random() - .5) * .12, 0, (Math.random() - .5) * .12);
    steamGroup.add(line);
    steamWisps.push({ line, phase: Math.random() * 6.28, speed: .003 + Math.random() * .004, age: Math.random() });
  }
  g.add(steamGroup);
  g.userData.steamGroup = steamGroup;
  g.userData.steamWisps = steamWisps;
  return g;
}

// ------------------------------------------------------------
// Notebook — open, with ruled pages and a pen
// ------------------------------------------------------------
function pageTexture(seed) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 360;
  const c = cv.getContext('2d');
  c.fillStyle = '#f3ecdc'; c.fillRect(0, 0, 256, 360);
  c.strokeStyle = 'rgba(120,140,170,.35)'; c.lineWidth = 1;
  for (let y = 44; y < 344; y += 22) { c.beginPath(); c.moveTo(18, y); c.lineTo(238, y); c.stroke(); }
  // Handwriting-like scribbles
  let r = seed * 9973 % 233280; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  c.strokeStyle = 'rgba(40,44,70,.72)'; c.lineWidth = 1.5; c.lineCap = 'round';
  const rows = seed ? 5 : 9;
  for (let l = 0; l < rows; l++) {
    const y = 40 + l * 22; let x = 22; const end = 90 + rnd() * 140;
    while (x < end) {
      const w = 8 + rnd() * 22; c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < w; k += 3) c.lineTo(x + k, y - 2 - rnd() * 7 * (k % 2 ? 1 : .2));
      c.stroke(); x += w + 6;
    }
  }
  return srgbTex(cv);
}

export function makeNotebook() {
  const g = new THREE.Group();
  const pw = .86, pd = 1.18;
  g.add(mk(rbox(pw * 2 + .1, .028, pd + .07, .012, 2), mat(SKIN.cover, .7, 0), 0, .014, 0, 0, 0, 0, true));
  const edge = mat(0xe9e0cc, .9, 0);
  [-1, 1].forEach((s, i) => {
    const pm = new THREE.MeshStandardMaterial({ map: pageTexture(i), roughness: .92, metalness: 0, envMapIntensity: .1 });
    const blk = new THREE.Mesh(new THREE.BoxGeometry(pw, s < 0 ? .05 : .034, pd), [edge, edge, pm, edge, edge, edge]);
    blk.position.set(s * (pw / 2 + .004), .028 + (s < 0 ? .025 : .017), 0); blk.rotation.z = s * .018;
    blk.castShadow = true; blk.receiveShadow = true; g.add(blk);
  });
  // Ribbon marker
  g.add(mk(new THREE.BoxGeometry(.035, .003, .42), mat(0xb5482f, .8, 0), .05, .066, pd / 2 + .12, 0, .12, 0));
  // Pen across the right page
  const pen = new THREE.Group();
  pen.add(mk(new THREE.CylinderGeometry(.022, .022, .62, 12), mat(0x1c1c1e, .35, .2), 0, 0, 0, 0, 0, Math.PI / 2, true));
  pen.add(mk(new THREE.CylinderGeometry(.023, .023, .05, 12), brass(), .12, 0, 0, 0, 0, Math.PI / 2));
  pen.add(mk(new THREE.ConeGeometry(.022, .08, 12), brass(), -.35, 0, 0, 0, 0, Math.PI / 2));
  pen.add(mk(new THREE.BoxGeometry(.2, .008, .012), brass(), .2, .024, 0));
  pen.position.set(.5, .088, .12); pen.rotation.y = .7; g.add(pen);
  return g;
}

// ------------------------------------------------------------
// Brass desk clock (analogue). Hands are driven from main.js.
// ------------------------------------------------------------
export function makeClock() {
  const g = new THREE.Group(), bc = brass(.3);
  const face = new THREE.Group();
  face.add(mk(lathe([[0, -.065], [.36, -.065], [.385, -.04], [.385, .05], [.37, .075], [.345, .075], [.345, .066], [0, .066]], 48), bc, 0, 0, 0, 0, 0, 0, true));
  face.add(mk(new THREE.CylinderGeometry(.345, .345, .012, 48), mat(0xf4ecd8, .7, 0), 0, .07, 0));
  for (let ti = 0; ti < 12; ti++) {
    const ta = (ti / 12) * 6.28;
    const mkr = mk(new THREE.BoxGeometry(ti % 3 === 0 ? .022 : .012, .004, ti % 3 === 0 ? .07 : .04), mat(0x2a2018, .8), Math.sin(ta) * .285, .078, Math.cos(ta) * .285);
    mkr.rotation.y = ta; face.add(mkr);
  }
  const hH = mk(new THREE.BoxGeometry(.03, .006, .2), mat(0x1a140e, .6), 0, .094, 0); face.add(hH);
  const mH = mk(new THREE.BoxGeometry(.02, .006, .27), mat(0x1a140e, .6), 0, .094, 0); face.add(mH);
  const sH = mk(new THREE.BoxGeometry(.008, .006, .3), mat(0xc4472c, .5), 0, .094, 0); face.add(sH);
  face.add(mk(new THREE.CylinderGeometry(.022, .022, .034, 14), bc, 0, .097, 0));
  // Domed crystal
  const crystal = new THREE.Mesh(new THREE.SphereGeometry(.6, 32, 10, 0, 6.29, 0, .62), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .03, transparent: true, opacity: .1, envMapIntensity: 1, depthWrite: false }));
  crystal.position.y = .1 - .6 * Math.cos(.62) + .005; crystal.raycast = function () {}; face.add(crystal);
  face.rotation.x = Math.PI / 2 - .14;
  face.position.set(0, .43, 0);
  g.add(face);
  // Little feet
  [-1, 1].forEach(s => g.add(mk(new THREE.SphereGeometry(.05, 14, 10), bc, s * .2, .05, .02, 0, 0, 0, true)));
  g.add(mk(new THREE.CylinderGeometry(.018, .018, .34, 8), bc, 0, .2, -.14, -.5, 0, 0, true));
  g.userData.hH = hH; g.userData.mH = mH; g.userData.sH = sH;
  return g;
}

// ------------------------------------------------------------
// Books — a small stack of cloth-bound hardcovers
// ------------------------------------------------------------
export function makeBooks() {
  const g = new THREE.Group(); let y = 0;
  const books = [
    { h: .2, w: 1.0, d: 1.36, c: 0x2f4a48, r: .12 },
    { h: .26, w: .92, d: 1.26, c: 0x9a4a30, r: -.07 },
    { h: .16, w: .82, d: 1.14, c: 0xd9cba8, r: .2 },
  ];
  const pageMat = mat(0xefe6d0, .95, 0);
  books.forEach((b) => {
    const bookG = new THREE.Group();
    const coverMat = mat(b.c, .86, 0);
    bookG.add(mk(rbox(b.w, .026, b.d, .01, 1), coverMat, 0, .013, 0, 0, 0, 0, true));
    bookG.add(mk(rbox(b.w, .026, b.d, .01, 1), coverMat, 0, b.h - .013, 0, 0, 0, 0, true));
    // Rounded spine
    const spine = mk(new THREE.CylinderGeometry(b.h / 2, b.h / 2, b.d, 16, 1, false, Math.PI, Math.PI), coverMat, -b.w / 2 + b.h * .32, b.h / 2, 0, Math.PI / 2, 0, 0, true);
    spine.scale.x = .55; bookG.add(spine);
    bookG.add(mk(new THREE.BoxGeometry(b.w - .1, b.h - .05, b.d - .07), pageMat, .03, b.h / 2, 0));
    // Foil band on the spine
    bookG.add(mk(new THREE.BoxGeometry(.012, b.h * .5, .05), brass(.4), -b.w / 2 + .02, b.h / 2, b.d * .3));
    bookG.position.y = y;
    bookG.rotation.y = b.r;
    g.add(bookG);
    y += b.h + .002;
  });
  return g;
}

// ------------------------------------------------------------
// Glasses
// ------------------------------------------------------------
export function makeGlasses() {
  const g = new THREE.Group();
  const gf = mat(0x2a1d14, .3, 0, { envMapIntensity: .6 });
  const gl = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .03, transparent: true, opacity: .16, envMapIntensity: 1, depthWrite: false });
  const frame = new THREE.Group();
  [-1, 1].forEach(s => {
    const fr = mk(new THREE.TorusGeometry(.13, .014, 10, 36), gf, s * .165, 0, 0, 0, 0, 0, true);
    fr.rotation.x = Math.PI / 2; frame.add(fr);
    frame.add(mk(new THREE.CylinderGeometry(.122, .122, .006, 32), gl, s * .165, 0, 0));
  });
  const bridge = mk(new THREE.TorusGeometry(.04, .01, 8, 14, Math.PI), gf, 0, 0, .02);
  bridge.rotation.set(Math.PI / 2, 0, 0);
  frame.add(bridge);
  [-1, 1].forEach(s => {
    frame.add(mk(new THREE.BoxGeometry(.02, .016, .02), gf, s * .3, 0, 0));
    frame.add(mk(rbox(.32, .012, .014, .005, 1), gf, s * .14, 0, -.075));
  });
  frame.rotation.x = -.08;
  frame.position.y = .028;
  g.add(frame);
  return g;
}

// ------------------------------------------------------------
// Teapot — celadon-glazed, cane handle
// ------------------------------------------------------------
export function makeTeapot() {
  const g = new THREE.Group(), tm = glaze(SKIN.accent, .3);
  g.add(mk(lathe([[0, 0], [.17, 0], [.2, .015], [.3, .12], [.335, .25], [.31, .38], [.22, .455], [.15, .47], [.15, .485], [0, .485]], 44), tm, 0, 0, 0, 0, 0, 0, true));
  g.add(mk(lathe([[0, .5], [.15, .485], [.16, .495], [.1, .525], [.035, .535], [.03, .56], [.05, .585], [.035, .61], [0, .615]], 32), tm, 0, 0, 0, 0, 0, 0, true));
  // Spout
  const sc = new THREE.CatmullRomCurve3([new THREE.Vector3(.27, .2, 0), new THREE.Vector3(.4, .26, 0), new THREE.Vector3(.47, .38, 0), new THREE.Vector3(.54, .46, 0)]);
  const spout = new THREE.TubeGeometry(sc, 16, .05, 12);
  (function () { const p = spout.attributes.position, c = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 13) / 16; const ctr = sc.getPoint(t); c.set(p.getX(i), p.getY(i), p.getZ(i)).sub(ctr).multiplyScalar(1.25 - t * .7).add(ctr); p.setXYZ(i, c.x, c.y, c.z); } spout.computeVertexNormals(); })();
  g.add(mk(spout, tm, 0, 0, 0, 0, 0, 0, true));
  // Arched cane handle with brass lugs
  const hc = new THREE.CatmullRomCurve3([new THREE.Vector3(-.2, .44, 0), new THREE.Vector3(-.2, .7, 0), new THREE.Vector3(0, .84, 0), new THREE.Vector3(.2, .7, 0), new THREE.Vector3(.2, .44, 0)]);
  g.add(mk(new THREE.TubeGeometry(hc, 28, .02, 8), mat(0xb08a56, .8, 0), 0, 0, 0, 0, 0, 0, true));
  [-1, 1].forEach(s => g.add(mk(new THREE.SphereGeometry(.03, 10, 8), brass(), s * .2, .44, 0)));
  return g;
}

// ------------------------------------------------------------
// Digital clock — walnut block with warm seven-segment LEDs
// ------------------------------------------------------------
const SEG = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg' };
function sevenSeg(ctx, ch, x, y, w, h, on, off) {
  const t = h * .1, g = t * .22, hw = w, hh = h / 2;
  const hor = (cx, cy) => { ctx.beginPath(); ctx.moveTo(cx - hw / 2 + t / 2 + g, cy); ctx.lineTo(cx - hw / 2 + t + g, cy - t / 2); ctx.lineTo(cx + hw / 2 - t - g, cy - t / 2); ctx.lineTo(cx + hw / 2 - t / 2 - g, cy); ctx.lineTo(cx + hw / 2 - t - g, cy + t / 2); ctx.lineTo(cx - hw / 2 + t + g, cy + t / 2); ctx.closePath(); ctx.fill(); };
  const ver = (cx, cy) => { const L = hh; ctx.beginPath(); ctx.moveTo(cx, cy - L / 2 + t / 2 + g); ctx.lineTo(cx + t / 2, cy - L / 2 + t + g); ctx.lineTo(cx + t / 2, cy + L / 2 - t - g); ctx.lineTo(cx, cy + L / 2 - t / 2 - g); ctx.lineTo(cx - t / 2, cy + L / 2 - t - g); ctx.lineTo(cx - t / 2, cy - L / 2 + t + g); ctx.closePath(); ctx.fill(); };
  const cx = x + w / 2, lit = SEG[ch] || '';
  const draw = (s, fn, a, b) => { ctx.fillStyle = lit.indexOf(s) >= 0 ? on : off; fn(a, b); };
  ctx.save(); ctx.transform(1, 0, -.07, 1, h * .035, 0);
  draw('a', hor, cx, y + t / 2); draw('g', hor, cx, y + hh); draw('d', hor, cx, y + h - t / 2);
  draw('f', ver, x + t / 2, y + hh / 2 + t / 4); draw('b', ver, x + w - t / 2, y + hh / 2 + t / 4);
  draw('e', ver, x + t / 2, y + hh * 1.5 - t / 4); draw('c', ver, x + w - t / 2, y + hh * 1.5 - t / 4);
  ctx.restore();
}

export function makeDigitalClock() {
  const g = new THREE.Group();
  g.add(mk(rbox(1.36, .6, .46, .09, 4), woodMat(SKIN.wood, .32, .28), 0, .3, 0, 0, 0, 0, true));
  // Smoked front
  g.add(mk(rbox(1.18, .42, .02, .008, 1), mat(0x0c0b0a, .22, 0, { envMapIntensity: .5 }), 0, .3, .225));
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 176;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.encoding = THREE.sRGBEncoding; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const dispMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false });
  g.add(mk(new THREE.PlaneGeometry(1.1, .378), dispMat, 0, .3, .2365));
  const halo = makeGlow(new THREE.Color(SKIN.led[0] / 255, SKIN.led[1] / 255, SKIN.led[2] / 255).getHex(), 1.5, .1); halo.position.set(0, .3, .3); halo.scale.set(2.3, 1.1, 1); g.add(halo);
  // Felt feet
  [[-.5, -.14], [.5, -.14], [-.5, .14], [.5, .14]].forEach(p => g.add(mk(new THREE.CylinderGeometry(.045, .045, .02, 12), mat(0x1a1a1a, .95), p[0], .005, p[1])));
  let last = '';
  const led = SKIN.led.slice();
  // Redraw only when the visible text changes
  g.userData.update = function (n) {
    const pad = x => String(x).padStart(2, '0');
    const hh = pad(n.getHours()), mm = pad(n.getMinutes()), ss = pad(n.getSeconds());
    const key = hh + mm + ss;
    if (key === last) return; last = key;
    const L = led, ON = 'rgb(' + L.join(',') + ')', OFF = 'rgba(' + L.join(',') + ',.055)';
    ctx.clearRect(0, 0, 512, 176);
    ctx.shadowColor = 'rgba(' + L.join(',') + ',.55)'; ctx.shadowBlur = 14;
    const dw = 62, dh = 112, y = 32; let x = 44;
    [hh[0], hh[1]].forEach(c => { sevenSeg(ctx, c, x, y, dw, dh, ON, OFF); x += dw + 18; });
    ctx.fillStyle = n.getSeconds() % 2 === 0 ? ON : OFF;
    ctx.beginPath(); ctx.arc(x + 6, y + dh * .32, 6.5, 0, 6.29); ctx.arc(x + 3, y + dh * .7, 6.5, 0, 6.29); ctx.fill(); x += 30;
    [mm[0], mm[1]].forEach(c => { sevenSeg(ctx, c, x, y, dw, dh, ON, OFF); x += dw + 18; });
    const sw = 30, sh = 54; x += 4;
    [ss[0], ss[1]].forEach(c => { sevenSeg(ctx, c, x, y + dh - sh, sw, sh, ON, OFF); x += sw + 10; });
    ctx.shadowBlur = 0;
    tex.needsUpdate = true;
  };
  g.userData.canvas = canvas; g.userData.ctx = ctx; g.userData.tex = tex;
  return g;
}

// --- GLB desk pet ---
export function make9Cat() { return loadGLBModel('assets/3d_9cat.glb', .12); }

// ------------------------------------------------------------
// Pomodoro timer (tomato kitchen timer)
// ------------------------------------------------------------
export function makePomodoro() {
  const g = new THREE.Group();
  // Canvas texture for the tomato body — time displayed directly on it
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 512;
  const ctx = cv.getContext('2d');
  const tex = srgbTex(cv);
  const bodyMat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: .38, metalness: 0, clearcoat: .6, clearcoatRoughness: .25, envMapIntensity: .5 });
  // Body — gently lobed, squashed sphere
  const geo = new THREE.SphereGeometry(.24, 40, 28), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
    const top = Math.max(0, y / .24);
    const k = 1 + Math.cos(a * 5) * .025 * (1 - Math.abs(y) / .24) - top * top * .05;
    p.setXYZ(i, x * k, y * (.84 - top * top * .07), z * k);
  }
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, bodyMat);
  body.position.y = .2;
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);
  // Calyx
  const leafMat = mat(0x3f6a2c, .7, 0, { side: THREE.DoubleSide });
  g.add(mk(new THREE.CylinderGeometry(.012, .018, .07, 8), mat(0x4a5a28, .8, 0), 0, .41, 0));
  for (let li = 0; li < 6; li++) {
    const piv = new THREE.Group(); piv.rotation.order = 'YXZ'; piv.position.y = .385;
    piv.rotation.set(1.32, li / 6 * 6.283 + .3, 0);
    const lf = new THREE.Mesh(leafGeo(.13, .05, 1.1, .3, .6), leafMat); lf.castShadow = true; piv.add(lf); g.add(piv);
  }
  g.userData.pomoCanvas = cv;
  g.userData.pomoCtx = ctx;
  g.userData.pomoTex = tex;
  return g;
}

// ------------------------------------------------------------
// Room charm — one small signature object per room (SKIN.charm picks the model)
// ------------------------------------------------------------
function basic(c, ex) { return new THREE.MeshBasicMaterial(Object.assign({ color: c, toneMapped: false }, ex || {})); }
const CHARMS = {
  globe(g) {                       // study: desk globe
    g.add(mk(lathe([[0, 0], [.2, 0], [.22, .03], [.05, .06], [.035, .16], [0, .16]], 24), brass(), 0, 0, 0, 0, 0, 0, true));
    const gl = new THREE.Group(); gl.position.y = .46; gl.rotation.z = .4;
    gl.add(mk(new THREE.SphereGeometry(.27, 32, 24), mat(0x3f6f8a, .55, 0), 0, 0, 0, 0, 0, 0, true));
    [[.1, .12, .2, .16], [-.18, .02, .14, .13], [.05, -.14, -.2, .12], [-.1, .16, -.16, .1]].forEach(c => { const l = mk(new THREE.SphereGeometry(c[3], 12, 10), mat(0x8aa870, .8, 0), c[0], c[1], c[2]); l.scale.z = .5; l.lookAt(0, 0, 0); l.position.multiplyScalar(1.02); gl.add(l); });
    gl.add(mk(new THREE.TorusGeometry(.3, .012, 6, 40, Math.PI), brass(), 0, 0, 0, 0, 0, -Math.PI / 2)); g.add(gl);
  },
  croissant(g) {                   // café
    g.add(mk(lathe([[0, 0], [.2, 0], [.36, .03], [.38, .05], [.2, .025], [0, .025]], 36), glaze(SKIN.ceramic, .3), 0, 0, 0, 0, 0, 0, true));
    for (let i = 0; i < 7; i++) { const t = i / 6 - .5, a = t * 2.2, r = .11 * (1 - Math.abs(t) * 1.3) + .03; const b = mk(new THREE.SphereGeometry(r, 14, 10), mat(i % 2 ? 0xc98a3e : 0xd9a050, .6, 0), Math.sin(a) * .17, .03 + r * .8, -Math.cos(a) * .17 + .12, 0, 0, 0, true); b.scale.set(1.2, .8, 1); g.add(b); }
  },
  starfish(g) {                    // beach
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; const arm = mk(new THREE.ConeGeometry(.07, .26, 8), mat(0xe8805a, .8, 0), Math.sin(a) * .13, .035, Math.cos(a) * .13, Math.PI / 2, 0, -a, true); arm.rotation.set(Math.PI / 2, 0, 0); arm.rotation.z = -a; arm.scale.z = .5; g.add(arm); }
    g.add(mk(new THREE.SphereGeometry(.08, 12, 8), mat(0xe8805a, .8, 0), 0, .035, 0));
    const sh = mk(new THREE.ConeGeometry(.13, .3, 14), glaze(0xf3d9c8, .3), .36, .1, .1, 0, 0, 1.35, true); g.add(sh);
  },
  holo(g) {                        // starship: hologram planet
    g.add(mk(new THREE.CylinderGeometry(.22, .25, .06, 24), mat(0x2a323e, .4, .7), 0, .03, 0, 0, 0, 0, true)); g.add(mk(new THREE.CylinderGeometry(.16, .16, .01, 24), basic(0x8fe9ff), 0, .065, 0));
    const p = new THREE.Mesh(new THREE.SphereGeometry(.2, 14, 10), basic(0x8fe9ff, { wireframe: true, transparent: true, opacity: .7 })); p.position.y = .45; p.raycast = function () {}; g.add(p);
    const r = new THREE.Mesh(new THREE.TorusGeometry(.31, .006, 6, 40), basic(0xff9ad0)); r.position.y = .45; r.rotation.x = 1.25; g.add(r);
    const gl = makeGlow(0x6fdcff, 1.1, .35); gl.position.y = .42; g.add(gl); g.userData.spin = p;
  },
  pinecone(g) {                    // cabin
    [[0, 0, 1], [.26, .12, .8], [-.2, .2, .7]].forEach(c => { for (let k = 0; k < 6; k++) { const m = mk(new THREE.ConeGeometry(.1 * c[2] * (1 - k * .12), .1 * c[2], 9), mat(k % 2 ? 0x6a4628 : 0x7a5230, .9, 0), c[0], .05 * c[2] + k * .045 * c[2], c[1], Math.PI, 0, 0, true); g.add(m); } });
  },
  skyline(g) {                     // loft: little steel skyline
    g.add(mk(rbox(.8, .05, .26, .02, 1), mat(0x1c1c1e, .5, .3), 0, .025, 0, 0, 0, 0, true));
    [[-.3, .34], [-.17, .55], [-.03, .42], [.1, .7], [.22, .38], [.33, .5]].forEach((b, i) => g.add(mk(new THREE.BoxGeometry(.1, b[1], .12 + (i % 2) * .04), brass(.25), b[0], .05 + b[1] / 2, 0, 0, 0, 0, true)));
  },
  palette(g) {                     // studio
    const pl = mk(new THREE.CylinderGeometry(.34, .34, .025, 32), woodMat('oak', .4, .4), 0, .013, 0, 0, 0, 0, true); pl.scale.z = .75; g.add(pl);
    [0xd9534a, 0xe8b23a, 0x3f7fbf, 0x4aa37a, 0xf2efe6, 0x8a5fb0].forEach((c, i) => { const a = -1 + i * .5; const b = mk(new THREE.SphereGeometry(.05, 10, 8), mat(c, .4, 0), Math.cos(a) * .22, .03, Math.sin(a) * .16 - .02); b.scale.y = .4; g.add(b); });
    const br = new THREE.Group(); br.add(mk(new THREE.CylinderGeometry(.012, .016, .5, 8), woodMat('walnut', .1, 1), 0, 0, 0, 0, 0, Math.PI / 2, true)); br.add(mk(new THREE.CylinderGeometry(.018, .018, .07, 8), brass(), .27, 0, 0, 0, 0, Math.PI / 2)); br.add(mk(new THREE.ConeGeometry(.018, .09, 8), mat(0x3f7fbf, .6, 0), .35, 0, 0, 0, 0, -Math.PI / 2)); br.position.set(.1, .06, .2); br.rotation.y = .5; g.add(br);
  },
  drafting(g) {                    // sketch house: set square + pencil cube
    const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(.6, 0); tri.lineTo(0, .36); tri.lineTo(0, 0); const h = new THREE.Path(); h.moveTo(.1, .08); h.lineTo(.34, .08); h.lineTo(.1, .22); h.lineTo(.1, .08); tri.holes.push(h);
    g.add(mk(new THREE.ExtrudeGeometry(tri, { depth: .015, bevelEnabled: false }), new THREE.MeshPhysicalMaterial({ color: 0xe8a03a, roughness: .1, transparent: true, opacity: .6 }), -.3, .005, .2, -Math.PI / 2, 0, .2));
    const wc = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.3, .3, .3)), new THREE.LineBasicMaterial({ color: 0x15151a })); wc.position.set(.2, .16, -.1); wc.rotation.y = .5; g.add(wc);
    g.add(mk(new THREE.BoxGeometry(.3, .3, .3), new THREE.MeshBasicMaterial({ visible: false }), .2, .16, -.1));
  },
  bonsai(g) {                      // washitsu
    g.add(mk(rbox(.62, .13, .4, .04, 2), glaze(0x3f5560, .4), 0, .065, 0, 0, 0, 0, true)); g.add(mk(new THREE.BoxGeometry(.54, .02, .32), mat(0x3a4a2a, 1, 0), 0, .13, 0));
    const tr = new THREE.CatmullRomCurve3([new THREE.Vector3(-.05, .12, 0), new THREE.Vector3(.04, .3, .02), new THREE.Vector3(-.1, .46, 0), new THREE.Vector3(.12, .6, 0)]);
    g.add(mk(new THREE.TubeGeometry(tr, 16, .035, 8), mat(0x4a3424, .9, 0), 0, 0, 0, 0, 0, 0, true));
    [[.16, .64, 0, .2], [-.16, .5, .04, .16], [.02, .76, -.02, .15], [.3, .52, .02, .12]].forEach(c => { const f = mk(new THREE.SphereGeometry(c[3], 12, 10), mat(0x3f6b3a, .8, 0), c[0], c[1], c[2], 0, 0, 0, true); f.scale.y = .55; g.add(f); });
  },
  hourglass(g) {                   // bookshop
    const B = brass(); [0, .56].forEach(y => g.add(mk(new THREE.CylinderGeometry(.17, .17, .03, 20), B, 0, y + .015, 0, 0, 0, 0, true)));
    for (let i = 0; i < 3; i++) g.add(mk(new THREE.CylinderGeometry(.012, .012, .54, 6), B, Math.cos(i * 2.09) * .14, .29, Math.sin(i * 2.09) * .14));
    const gm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .04, transparent: true, opacity: .25, depthWrite: false });
    g.add(mk(lathe([[.0, .03], [.12, .05], [.12, .16], [.015, .295], [.12, .43], [.12, .54], [0, .56]], 20), gm));
    g.add(mk(new THREE.ConeGeometry(.1, .12, 14), mat(0xd9b46a, .9, 0), 0, .09, 0)); g.add(mk(new THREE.ConeGeometry(.07, .1, 14), mat(0xd9b46a, .9, 0), 0, .37, 0, Math.PI, 0, 0));
  },
  suitcase(g) {                    // train
    g.add(mk(rbox(.7, .44, .24, .05, 3), mat(0x7a4a2a, .6, 0), 0, .22, 0, 0, 0, 0, true));
    [-.2, .2].forEach(x => g.add(mk(new THREE.BoxGeometry(.05, .46, .26), mat(0x4a2a18, .7, 0), x, .22, 0)));
    g.add(mk(new THREE.TorusGeometry(.09, .016, 6, 16, Math.PI), mat(0x4a2a18, .7, 0), 0, .44, 0)); [-.2, .2].forEach(x => g.add(mk(new THREE.BoxGeometry(.06, .05, .02), brass(), x, .3, .125)));
    const tk = mk(new THREE.BoxGeometry(.2, .004, .1), mat(0xf0e2c0, .9, 0), .5, .004, .12, 0, .4, 0); g.add(tk);
  },
  wateringcan(g) {                 // greenhouse
    const m = mat(0x4f7a62, .4, .4, { envMapIntensity: .5 });
    g.add(mk(new THREE.CylinderGeometry(.17, .19, .34, 24), m, 0, .17, 0, 0, 0, 0, true));
    g.add(mk(new THREE.CylinderGeometry(.025, .04, .42, 10), m, .28, .26, 0, 0, 0, -1.0, true)); g.add(mk(new THREE.CylinderGeometry(.07, .03, .05, 12), brass(), .46, .38, 0, 0, 0, -1.0));
    g.add(mk(new THREE.TorusGeometry(.14, .016, 6, 20, Math.PI * 1.2), brass(), -.16, .24, 0, 0, 0, 1.2));
  },
  helmet(g) {                      // undersea: diving helmet
    const B = brass(.35);
    g.add(mk(lathe([[0, 0], [.3, 0], [.33, .04], [.3, .1], [.2, .14]], 28), B, 0, 0, 0, 0, 0, 0, true));
    g.add(mk(new THREE.SphereGeometry(.26, 28, 20), B, 0, .36, 0, 0, 0, 0, true));
    [[0, 0], [-1.25, 0], [1.25, 0]].forEach(a => { const d = new THREE.Vector3(Math.sin(a[0]), 0, Math.cos(a[0])); const ring = mk(new THREE.TorusGeometry(.1, .022, 8, 20), B, d.x * .25, .38, d.z * .25, 0, a[0], 0); g.add(ring); const gl = mk(new THREE.CircleGeometry(.09, 16), new THREE.MeshPhysicalMaterial({ color: 0x1a3038, roughness: .05, envMapIntensity: 1 }), d.x * .245, .38, d.z * .245, 0, a[0], 0); g.add(gl); });
    g.add(mk(new THREE.CylinderGeometry(.04, .04, .08, 10), B, 0, .64, 0));
  },
  crystal(g) {                     // wizard tower: crystal ball
    g.add(mk(lathe([[0, 0], [.2, 0], [.22, .03], [.12, .07], [.1, .12], [.15, .16], [0, .16]], 24), brass(), 0, 0, 0, 0, 0, 0, true));
    const ball = mk(new THREE.SphereGeometry(.24, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0xb8a8ff, roughness: .02, transparent: true, opacity: .45, envMapIntensity: 1.2, emissive: col(0x7a5cff), emissiveIntensity: .5 }), 0, .38, 0, 0, 0, 0, true); g.add(ball);
    const core = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), basic(0xd8c8ff)); core.position.y = .38; core.raycast = function () {}; g.add(core);
    const gl = makeGlow(0x9a7cff, 1.5, .5); gl.position.y = .38; g.add(gl);
    const pl = new THREE.PointLight(col(0x9a7cff), .45, 4, 2); pl.position.y = .5; g.add(pl);
  },
  holocube(g) {                    // cyberpunk
    g.add(mk(rbox(.36, .06, .36, .02, 1), mat(0x141418, .3, .6), 0, .03, 0, 0, 0, 0, true)); g.add(mk(new THREE.BoxGeometry(.3, .01, .3), basic(0xff4fd8), 0, .065, 0));
    const c1 = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.26, .26, .26)), new THREE.LineBasicMaterial({ color: 0x5ff2ff, toneMapped: false })); c1.position.y = .36; c1.rotation.set(.6, .6, 0); g.add(c1);
    const c2 = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(.11)), new THREE.LineBasicMaterial({ color: 0xff4fd8, toneMapped: false })); c2.position.y = .36; g.add(c2);
    g.add(mk(new THREE.BoxGeometry(.26, .26, .26), new THREE.MeshBasicMaterial({ visible: false }), 0, .36, 0));
    const gl = makeGlow(0xff4fd8, 1.2, .35); gl.position.y = .34; g.add(gl); g.userData.spin = c1;
  },
};
export function makeCharm() { const g = new THREE.Group(); (CHARMS[SKIN.charm] || CHARMS.globe)(g); return g; }
