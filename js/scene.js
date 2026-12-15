// ============================================================
// THREE.JS SCENE — renderer, camera, desk, lighting; hosts the current room
// ============================================================
/* global THREE */
import { CAMERA, BRIGHTNESS_DEFAULT, MOODS, DEFAULT_BG, DESK, PAINTS } from './config.js';
import { makeGlow, setMaxAnisotropy } from './textures.js';
import { DIM, col, mat, glaze, mk, rbox, woodMat } from './kit.js';
import { buildRoom, disposeRoom, DEFAULT_ROOM } from './rooms.js';
import { setBgScroll } from './backgrounds.js';
export { col, mat, glaze, mk, rbox, woodMat };

const { FLOOR_Y, BACK_Z, WALL_T } = DIM;
let W = innerWidth, H = innerHeight;

export const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c3d'), antialias: true, alpha: true });
renderer.setSize(W, H);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// Colour-managed pipeline: sRGB in, linear lighting, filmic tone map, sRGB out
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.setClearColor(0x000000, 0);
setMaxAnisotropy(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(CAMERA.fov, W / H, .1, 80);

// Soft studio reflections for metals, glazes and varnish (image-based lighting)
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), .04).texture;
pmrem.dispose();

// --- Outside view: the 2D background canvas mapped onto a plane behind the window ---
const bgCanvas = document.getElementById('bg');
export const bgTex = new THREE.CanvasTexture(bgCanvas);
bgTex.encoding = THREE.sRGBEncoding; bgTex.minFilter = THREE.LinearFilter; bgTex.generateMipmaps = false;
const VIEW_D = 2.0;
const view = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: bgTex, toneMapped: false }));
scene.add(view);
const VW = { cx: 0, cy: 5, w: 8, h: 5 };       // what the view plane has to cover (set per room)
function updView() {
  // Keep the picture centred in the window as the camera moves (reads as far-away scenery)
  const k = VIEW_D / Math.max(.5, camera.position.z - (BACK_Z - WALL_T));
  view.position.set(VW.cx + (VW.cx - camera.position.x) * k, VW.cy + (VW.cy - camera.position.y) * k, BACK_Z - WALL_T - VIEW_D);
}

// --- Desk: plank top, tapered legs, slim drawer (wood can be swapped per room) ---
const brassMat = mat(0xb08d4a, .32, 1, { envMapIntensity: 1 });
const deskG = new THREE.Group(); scene.add(deskG);
const deskParts = { top: [], under: [], leg: [], drawer: [] };
function part(kind, mesh) { deskParts[kind].push(mesh); deskG.add(mesh); return mesh; }
const dtop = part('top', new THREE.Mesh(rbox(DESK.w, .2, DESK.d, .045, 4), woodMat('top', 1, 1)));
dtop.position.y = .02; dtop.receiveShadow = true; dtop.castShadow = true;
const underMat = woodMat('walnut', 1, .12, 0xc8b8a8);
part('under', mk(new THREE.BoxGeometry(DESK.w - 1.1, .42, .07), underMat, 0, -.29, DESK.d / 2 - .42, 0, 0, 0, true));
part('under', mk(new THREE.BoxGeometry(DESK.w - 1.1, .42, .07), underMat, 0, -.29, -DESK.d / 2 + .42, 0, 0, 0, true));
[-1, 1].forEach(s => part('under', mk(new THREE.BoxGeometry(.07, .42, DESK.d - .84), underMat, s * (DESK.w / 2 - .55), -.29, 0, 0, 0, 0, true)));
part('drawer', mk(rbox(2.5, .36, .06, .02, 2), woodMat('walnut', .3, .1), DESK.w / 2 - 2.2, -.3, DESK.d / 2 - .38, 0, 0, 0, true));
deskG.add(mk(new THREE.CylinderGeometry(.022, .022, .5, 10), brassMat, DESK.w / 2 - 2.2, -.3, DESK.d / 2 - .3, 0, 0, Math.PI / 2, true));
const legLen = (1.75 - .08) - FLOOR_Y, legMat = woodMat('walnut', .12, 1, 0xb8a898);
[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(c => {
  const piv = new THREE.Group();   // pivot at the top of the leg so the splay keeps the joint in place
  piv.position.set(c[0] * (DESK.w / 2 - .7), -.08, c[1] * (DESK.d / 2 - .55));
  piv.rotation.set(-c[1] * .05, 0, c[0] * .05);
  const leg = mk(new THREE.CylinderGeometry(.15, .075, legLen, 18), legMat, 0, -legLen / 2, 0, 0, 0, 0, true); deskParts.leg.push(leg); piv.add(leg);
  piv.add(mk(new THREE.CylinderGeometry(.078, .07, .1, 14), brassMat, 0, -legLen + .05, 0));
  deskG.add(piv);
});
// Soft contact shadow on the floor under the desk (grounds it; real shadows there are faint)
(function () {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'), g = c.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.55, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(DESK.w * 1.5, DESK.d * 2.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, toneMapped: false }));
  ao.rotation.x = -Math.PI / 2; ao.position.set(0, FLOOR_Y + .02, .5); ao.renderOrder = 1; scene.add(ao);
})();
deskG.position.set(0, 1.75, .5);
export const SURF = deskG.position.y + .12;
export const DPLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -SURF);
const deskSets = {};
function setDeskWood(kind, tint) {
  const key = kind + '|' + tint;
  if (!deskSets[key]) {
    const side = kind === 'oak' ? 'oak' : 'walnut', k = c => new THREE.Color(c).multiply(new THREE.Color(tint)).getHex();
    deskSets[key] = { top: woodMat(kind === 'oak' ? 'oakTop' : 'top', 1, 1, tint), under: woodMat(side, 1, .12, k(0xc8b8a8)), leg: woodMat(side, .12, 1, k(0xb8a898)), drawer: woodMat(side, .3, .1, tint) };
  }
  Object.keys(deskParts).forEach(p => deskParts[p].forEach(m => { m.material = deskSets[key][p]; }));
}

// --- Lighting ---
// Ambient: sky/ground hemisphere + a soft overhead bounce (grounding shadows)
const hemi = new THREE.HemisphereLight(0x8090b0, 0x2a2018, .2); scene.add(hemi);
const fill = new THREE.DirectionalLight(col(0xfff1e0), .15);
fill.position.set(0, 8.7, 6.5); fill.target.position.set(0, 1.8, .5); scene.add(fill.target);
fill.castShadow = true; fill.shadow.mapSize.set(1024, 1024);
fill.shadow.camera.left = -8; fill.shadow.camera.right = 8; fill.shadow.camera.top = 6; fill.shadow.camera.bottom = -6;
fill.shadow.camera.near = 1; fill.shadow.camera.far = 22; fill.shadow.bias = -.0006; fill.shadow.normalBias = .03; fill.shadow.radius = 4;
scene.add(fill);
// Key from outside: moon / sun raking in through the window, throwing the frame's shadow across the desk
export const winLight = new THREE.DirectionalLight(0xffffff, .5);
winLight.position.set(-5.5, 11.5, -15); winLight.target.position.set(.6, 1.6, 1.4); scene.add(winLight.target);
winLight.castShadow = true; winLight.shadow.mapSize.set(2048, 2048);
winLight.shadow.camera.left = -12; winLight.shadow.camera.right = 12; winLight.shadow.camera.top = 10; winLight.shadow.camera.bottom = -8;
winLight.shadow.camera.near = 2; winLight.shadow.camera.far = 42; winLight.shadow.bias = -.0008; winLight.shadow.normalBias = .04; winLight.shadow.radius = 3;
scene.add(winLight);
// Sky wash on the wall around the window (bounce light, no shadows)
const winGlow = new THREE.PointLight(0xffffff, .3, 9, 2); scene.add(winGlow);
// Ceiling pendant: one light + glow sprite, moved to wherever the room hangs its lamp
const ceilLight = new THREE.PointLight(col(0xffd9a6), 0, 24, 1.6); scene.add(ceilLight);
const lanternGlow = makeGlow(0xffcf96, 6.4, 0); scene.add(lanternGlow);
let ceilOn = false, ceilK = 0;
export function setCeiling(on) { ceilOn = on; }

// --- Rooms ---
let room = null, themed = [];
export let curRoom = '', curPaint = '';
export function roomPaintable() { return !!(room && room.paint); }
function applyPaint(instant) {
  const p = room.paint ? PAINTS.find(x => x.id === curPaint) : null;
  themed = [];
  ['wall', 'curtain', 'rug'].forEach(k => room.mats[k].forEach(m => {
    const target = m.userData.base.clone();
    if (p) { if (k === 'wall') target.copy(col(p.wall)).multiplyScalar(m === room.mats.wall[0] ? 1 : .94); else target.multiply(col(p[k])); }
    if (instant) m.color.copy(target); themed.push({ m, target });
  }));
}
export function setPaint(id, instant) { curPaint = id || ''; if (room) applyPaint(instant); }
export function setRoom(id) {
  if (room && room.id === id) return;
  if (room) { scene.remove(room.g); disposeRoom(room); }
  room = buildRoom(id); curRoom = room.id; scene.add(room.g);
  const w = room.win, v = w.view || w;
  VW.cx = (v.x0 + v.x1) / 2; VW.cy = (v.y0 + v.y1) / 2; VW.w = v.x1 - v.x0; VW.h = v.y1 - v.y0;
  view.scale.set(VW.w * (w.view ? 1 : 1.3), VW.h * (w.view ? 1 : 1.3), 1);
  winGlow.position.set((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, BACK_Z + 1.2);
  ceilLight.position.copy(room.pendant.pos); ceilLight.color.copy(col(room.pendant.color));
  lanternGlow.position.copy(room.pendant.pos); lanternGlow.scale.setScalar(room.pendant.glow || .001); lanternGlow.material.color.set(room.pendant.color);
  room.pendant.set(ceilK);
  setDeskWood(room.deskWood, room.deskTint);
  setBgScroll(room.scroll);
  applyPaint(true);
  for (let i = 0; i < RAIN_N; i++) seedDrop(i, false);
  updView();
}

// --- Mood: every background brings its own daylight / moonlight ---
const mood = { win: new THREE.Color(), sky: new THREE.Color(), ground: new THREE.Color(), winI: 0, hemiI: 0, fillI: 0, exp: 1 };
const moodT = { win: new THREE.Color(), sky: new THREE.Color(), ground: new THREE.Color(), winI: 0, hemiI: 0, fillI: 0, exp: 1 };
let brF = 1, moodInit = false;
export function setMood(id) {
  const m = MOODS[id] || MOODS[DEFAULT_BG];
  moodT.win.copy(col(m.win)); moodT.sky.copy(col(m.sky)); moodT.ground.copy(col(m.ground));
  moodT.winI = m.winI; moodT.hemiI = m.hemiI; moodT.fillI = m.fillI; moodT.exp = m.exp;
  if (!moodInit) { moodInit = true; ['win', 'sky', 'ground'].forEach(k => mood[k].copy(moodT[k])); ['winI', 'hemiI', 'fillI', 'exp'].forEach(k => { mood[k] = moodT[k]; }); }
}
setMood(DEFAULT_BG);

// Look: 'soft' keeps the room readable, 'moody' lets it fall into shadow around the light sources
let lookAmb = 1, lookExp = 1, lookGlow = 1;
export let curLook = 'soft';
export function setLook(id) {
  curLook = id === 'moody' ? 'moody' : 'soft';
  const m = curLook === 'moody';
  lookAmb = m ? .4 : 1; lookExp = m ? .9 : 1; lookGlow = m ? .45 : 1;
  document.body.classList.toggle('look-moody', m);
}

// Brightness slider: 0–100 → camera exposure plus a little ambient lift
export function applyBr(v) { brF = .45 + v / 100 * 1.1; }
applyBr(BRIGHTNESS_DEFAULT);

export function tickLights(dt, t) {
  const k = 1 - Math.exp(-dt * 2.2), kr = 1 - Math.exp(-dt * 3.5);
  themed.forEach(e => e.m.color.lerp(e.target, kr));
  mood.win.lerp(moodT.win, k); mood.sky.lerp(moodT.sky, k); mood.ground.lerp(moodT.ground, k);
  ['winI', 'hemiI', 'fillI', 'exp'].forEach(p => { mood[p] += (moodT[p] - mood[p]) * k; });
  const amb = (.6 + brF * .4) * lookAmb;
  hemi.color.copy(mood.sky); hemi.groundColor.copy(mood.ground); hemi.intensity = mood.hemiI * amb;
  fill.intensity = mood.fillI * amb;
  winLight.color.copy(mood.win); winLight.intensity = mood.winI;
  winGlow.color.copy(mood.win); winGlow.intensity = mood.winI * .34 * lookGlow;
  renderer.toneMappingExposure = mood.exp * brF * lookExp;
  // Pendant eases on/off
  ceilK += ((ceilOn ? 1 : 0) - ceilK) * (1 - Math.exp(-dt * 6));
  ceilLight.intensity = 1.5 * ceilK;
  if (room) { room.pendant.set(ceilK); if (room.tick) room.tick(t || 0, dt); }
  lanternGlow.material.opacity = .36 * ceilK;
  lanternGlow.visible = ceilK > .01 && !!(room && room.pendant.glow);
}

// --- Rain: streaks falling just outside the glass ---
const RAIN_N = 420;
const rGeo = new THREE.BufferGeometry();
const rPA = new Float32Array(RAIN_N * 6);
function seedDrop(i, top) {
  const w = room ? room.win : { x0: -3.4, x1: 3.4, y0: 2.75, y1: 6.85 }, ww = w.x1 - w.x0, wh = w.y1 - w.y0;
  const x = w.x0 - 1 + Math.random() * (ww + 2), y = top ? w.y1 + 1 + Math.random() * 2 : w.y0 - 1 + Math.random() * (wh + 3), z = BACK_Z - WALL_T - .15 - Math.random() * 1.6;
  rPA[i * 6] = x; rPA[i * 6 + 1] = y; rPA[i * 6 + 2] = z;
  rPA[i * 6 + 3] = x - .03; rPA[i * 6 + 4] = y - .28; rPA[i * 6 + 5] = z;
}
rGeo.setAttribute('position', new THREE.BufferAttribute(rPA, 3));
const rPts = new THREE.LineSegments(rGeo, new THREE.LineBasicMaterial({ color: 0xb8cce8, transparent: true, opacity: .32, depthWrite: false }));
rPts.visible = false; rPts.frustumCulled = false; scene.add(rPts);
export function tickRain(on, dt) {
  rPts.visible = on;
  if (!on) return;
  const dy = 9.5 * dt, dx = 1.0 * dt, floorY = room.win.y0 - 1.2;
  for (let i = 0; i < RAIN_N; i++) {
    rPA[i * 6 + 1] -= dy; rPA[i * 6 + 4] -= dy; rPA[i * 6] -= dx; rPA[i * 6 + 3] -= dx;
    if (rPA[i * 6 + 1] < floorY) seedDrop(i, true);
  }
  rGeo.attributes.position.needsUpdate = true;
}

// --- Dust motes drifting through the light ---
const DUST_N = 70, dPA = new Float32Array(DUST_N * 3), dPh = [];
for (let i = 0; i < DUST_N; i++) { dPA[i * 3] = (Math.random() - .5) * 11; dPA[i * 3 + 1] = SURF + .2 + Math.random() * 4.2; dPA[i * 3 + 2] = -1.8 + Math.random() * 4.6; dPh.push(Math.random() * 6.28); }
const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(dPA, 3));
const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ color: 0xffe2b8, size: .035, transparent: true, opacity: .32, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
dust.frustumCulled = false; scene.add(dust);
export function tickDust(t, dt) {
  for (let i = 0; i < DUST_N; i++) {
    dPA[i * 3] += Math.sin(t * .21 + dPh[i]) * .05 * dt;
    dPA[i * 3 + 1] += (Math.sin(t * .17 + dPh[i] * 2) * .04 + .012) * dt;
    dPA[i * 3 + 2] += Math.cos(t * .19 + dPh[i]) * .04 * dt;
    if (dPA[i * 3 + 1] > SURF + 4.6) dPA[i * 3 + 1] = SURF + .2;
  }
  dGeo.attributes.position.needsUpdate = true;
}

// --- Camera orbit + pan ---
let camT = CAMERA.theta, camP = CAMERA.phi, camR = CAMERA.radius;
let panX = CAMERA.lookAt[0], panY = CAMERA.lookAt[1], panZ = CAMERA.lookAt[2];
let fit = 1; // pulls the camera back on narrow / portrait screens so the desk stays in frame
function calcFit() { fit = Math.max(1, Math.min(2.3, 1.38 / (W / H))); }
calcFit();
export function updCam() {
  const r = camR * fit;
  camera.position.set(panX + r * Math.sin(camT) * Math.cos(camP), panY + r * Math.sin(camP), panZ + r * Math.cos(camT) * Math.cos(camP));
  camera.lookAt(panX, panY + (fit - 1) * .9, panZ);
  updView();
}
export function getCam() { return { camT, camP, camR, panX, panY, panZ }; }
export function setCam(t, p, r) { if (t !== undefined) camT = t; if (p !== undefined) camP = p; if (r !== undefined) camR = r; }
export function panCam(dx, dy) { panX += dx; panZ += dy; }
updCam();
setRoom(DEFAULT_ROOM);

// --- Resize handler ---
export function onResize() {
  W = innerWidth; H = innerHeight;
  renderer.setSize(W, H); camera.aspect = W / H; camera.updateProjectionMatrix();
  calcFit(); updCam();
}

// --- Camera tween ---
let tweenTarget = null, tweenStart = null, tweenTime = 0, tweenDur = 0;
export function tweenCamTo(t, p, r, dur) {
  tweenStart = { t: camT, p: camP, r: camR };
  tweenTarget = { t, p, r };
  tweenTime = 0; tweenDur = dur || .8;
}
export function tickCamTween(dt) {
  if (!tweenTarget) return;
  tweenTime += dt;
  const prog = Math.min(tweenTime / tweenDur, 1);
  const e = 1 - Math.pow(1 - prog, 3);
  camT = tweenStart.t + (tweenTarget.t - tweenStart.t) * e;
  camP = tweenStart.p + (tweenTarget.p - tweenStart.p) * e;
  camR = tweenStart.r + (tweenTarget.r - tweenStart.r) * e;
  updCam();
  if (prog >= 1) tweenTarget = null;
}
