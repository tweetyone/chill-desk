// ============================================================
// THREE.JS SCENE — renderer, camera, room geometry, lighting
// ============================================================
/* global THREE */
import { CAMERA, BRIGHTNESS_DEFAULT, MOODS, DEFAULT_BG, DESK, ROOM_THEMES, DEFAULT_ROOM } from './config.js';
import { woodTextures, plasterTexture, rugTexture, makeGlow, setMaxAnisotropy } from './textures.js';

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
const ENV_DEFAULT = .14;

// --- Helpers ---
// Hex colours are authored in sRGB and converted to linear for correct lighting.
export function col(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }

export function mat(c, ro, me, ex) {
  const o = { color: col(c), roughness: ro === undefined ? .8 : ro, metalness: me === undefined ? 0 : me, envMapIntensity: ENV_DEFAULT };
  if (me !== undefined && me > .5) o.envMapIntensity = .9;
  if (ex) {
    Object.assign(o, ex);
    if (ex.emissive && ex.emissive.isColor) o.emissive = ex.emissive.clone().convertSRGBToLinear();
  }
  return new THREE.MeshStandardMaterial(o);
}

// Glazed / lacquered surfaces — thin clear coat on top of the base colour
export function glaze(c, ro, ex) {
  const o = { color: col(c), roughness: ro === undefined ? .35 : ro, metalness: 0, clearcoat: .8, clearcoatRoughness: .18, envMapIntensity: .5 };
  if (ex) Object.assign(o, ex);
  return new THREE.MeshPhysicalMaterial(o);
}

export function mk(geo, m, px, py, pz, rx, ry, rz, sh) {
  const mesh = new THREE.Mesh(geo, m);
  if (px !== undefined) mesh.position.set(px, py || 0, pz || 0);
  if (rx !== undefined) mesh.rotation.set(rx, ry || 0, rz || 0);
  if (sh) mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function rbox(w, h, d, r, seg) {
  return new THREE.RoundedBoxGeometry(w, h, d, seg || 3, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
}

// Shared wood sets (generated once)
export const WOOD = {
  walnut: woodTextures({ light: 0x8e5f3a, dark: 0x4c2e1c, seed: 7, grain: 1, rough: [.36, .6] }),
  top:    woodTextures({ w: 2048, h: 1024, light: 0x8a5a36, dark: 0x3c2315, planks: 4, butt: false, seed: 13, grain: .3, rough: [.3, .55] }),
  oak:    woodTextures({ light: 0xb98f5e, dark: 0x8a6238, seed: 21, grain: .8, rough: [.45, .7] }),
  floor:  woodTextures({ w: 1024, h: 1024, light: 0x6b4a30, dark: 0x3a2618, planks: 8, seed: 4, grain: .35, rough: [.4, .68] }),
};
const _woodTexCache = {};
function woodTex(kind, repX, repY) {
  const key = kind + '|' + repX + '|' + repY;
  if (_woodTexCache[key]) return _woodTexCache[key];
  const t = WOOD[kind] || WOOD.walnut;
  const map = t.map.clone(); map.needsUpdate = true; map.repeat.set(repX, repY);
  const rm = t.roughnessMap.clone(); rm.needsUpdate = true; rm.repeat.set(repX, repY);
  map._shared = rm._shared = true;
  return (_woodTexCache[key] = { map, rm });
}
export function woodMat(kind, repX, repY, tint) {
  const t = woodTex(kind, repX || 1, repY || 1);
  return new THREE.MeshStandardMaterial({ map: t.map, roughnessMap: t.rm, roughness: 1, metalness: 0, color: tint ? col(tint) : 0xffffff, envMapIntensity: .35 });
}

// --- Room constants ---
const FLOOR_Y = -1.4, BACK_Z = -2.7, CEIL_Y = 9.4, ROOM_W = 18, ROOM_D = 18;
const HALF = ROOM_W / 2;
const WIN_X0 = -3.4, WIN_X1 = 3.4, WIN_Y0 = 2.75, WIN_Y1 = 6.85;
const WIN_CX = (WIN_X0 + WIN_X1) / 2, WIN_CY = (WIN_Y0 + WIN_Y1) / 2;
const WIN_W = WIN_X1 - WIN_X0, WIN_H = WIN_Y1 - WIN_Y0;
const WALL_T = .34; // wall thickness — gives the window a real reveal

const plaster = plasterTexture(0xf6f6f6, 3);   // neutral: the wall colour comes from the room theme
const wallMat = new THREE.MeshStandardMaterial({ map: plaster, roughness: .94, metalness: 0, envMapIntensity: .035 });
const sidePl = plaster.clone(); sidePl.needsUpdate = true;
const wallMat2 = new THREE.MeshStandardMaterial({ map: sidePl, roughness: .94, metalness: 0, envMapIntensity: .035, color: col(0xf0ece6) });
const ceilMat = mat(0xcfc6b8, .96, 0, { envMapIntensity: .05 });
const trimMat = mat(0xe9e2d6, .55, 0);

// --- Floor, rug & ceiling ---
const floorMat = woodMat('floor', 3, 3);
const floor = mk(new THREE.PlaneGeometry(ROOM_W, ROOM_D), floorMat, 0, FLOOR_Y, BACK_Z + ROOM_D / 2, -Math.PI / 2, 0, 0);
scene.add(floor);
const rug = mk(new THREE.CircleGeometry(4.1, 64), new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1, metalness: 0, envMapIntensity: .05, transparent: true, alphaTest: .5 }), .3, FLOOR_Y + .012, 1.6, -Math.PI / 2, 0, 0);
scene.add(rug);
const ceil = mk(new THREE.PlaneGeometry(ROOM_W, ROOM_D), ceilMat, 0, CEIL_Y, BACK_Z + ROOM_D / 2, Math.PI / 2, 0, 0);
scene.add(ceil);

// --- Side walls ---
[-1, 1].forEach(s => {
  const w = mk(new THREE.PlaneGeometry(ROOM_D, CEIL_Y - FLOOR_Y), wallMat2, s * HALF, (FLOOR_Y + CEIL_Y) / 2, BACK_Z + ROOM_D / 2, 0, -s * Math.PI / 2, 0);
  w.castShadow = true; scene.add(w);
});

// --- Back wall: one sheet with a window opening + deep reveal ---
const wallShape = new THREE.Shape();
wallShape.moveTo(-HALF, FLOOR_Y); wallShape.lineTo(HALF, FLOOR_Y); wallShape.lineTo(HALF, CEIL_Y); wallShape.lineTo(-HALF, CEIL_Y); wallShape.closePath();
const hole = new THREE.Path();
hole.moveTo(WIN_X0, WIN_Y0); hole.lineTo(WIN_X0, WIN_Y1); hole.lineTo(WIN_X1, WIN_Y1); hole.lineTo(WIN_X1, WIN_Y0); hole.closePath();
wallShape.holes.push(hole);
const backGeo = new THREE.ShapeGeometry(wallShape);
// ShapeGeometry UVs are in world units — normalise so the plaster tiles evenly
(function () {
  const uv = backGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + HALF) / ROOM_W, (uv.getY(i) - FLOOR_Y) / (CEIL_Y - FLOOR_Y));
})();
const backWall = new THREE.Mesh(backGeo, wallMat);
backWall.position.z = BACK_Z; backWall.receiveShadow = true; backWall.castShadow = true; scene.add(backWall);
// Reveal (the inside faces of the opening)
const revealMat = mat(0xf0f0f0, .92, 0, { envMapIntensity: .06 });
// (thick enough to stop light sneaking between the sash and the wall)
[[WIN_W + .5, .25, WIN_CX, WIN_Y1 + .125], [WIN_W + .5, .25, WIN_CX, WIN_Y0 - .125], [.25, WIN_H, WIN_X0 - .125, WIN_CY], [.25, WIN_H, WIN_X1 + .125, WIN_CY]].forEach(r => {
  const rv = mk(new THREE.BoxGeometry(r[0], r[1], WALL_T), revealMat, r[2], r[3], BACK_Z - WALL_T / 2 - .002, 0, 0, 0, true);
  rv.receiveShadow = false; scene.add(rv);
});

// --- Window: painted timber sash with slim muntins ---
const wfMat = mat(0xe6dfd2, .5, 0);
const FR = .13, FZ = BACK_Z - WALL_T + .08; // frame sits at the outer face of the wall
function frameBar(w, h, d, x, y) { const b = mk(rbox(w, h, d, .018, 2), wfMat, x, y, FZ, 0, 0, 0, true); scene.add(b); return b; }
frameBar(WIN_W, FR, .12, WIN_CX, WIN_Y1 - FR / 2);
frameBar(WIN_W, FR, .12, WIN_CX, WIN_Y0 + FR / 2);
frameBar(FR, WIN_H, .12, WIN_X0 + FR / 2, WIN_CY);
frameBar(FR, WIN_H, .12, WIN_X1 - FR / 2, WIN_CY);
frameBar(.07, WIN_H - FR * 2, .07, WIN_CX, WIN_CY);                       // centre mullion
frameBar(WIN_W - FR * 2, .055, .07, WIN_CX, WIN_Y0 + WIN_H * .66);       // transom
frameBar(.045, WIN_H * .34 - FR, .06, WIN_CX - WIN_W / 4, WIN_Y0 + WIN_H * .83);
frameBar(.045, WIN_H * .34 - FR, .06, WIN_CX + WIN_W / 4, WIN_Y0 + WIN_H * .83);
// Glass — faint reflection only
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .04, metalness: 0, transparent: true, opacity: .07, envMapIntensity: .6, depthWrite: false });
const glass = new THREE.Mesh(new THREE.PlaneGeometry(WIN_W, WIN_H), glassMat);
glass.position.set(WIN_CX, WIN_CY, FZ - .02); glass.renderOrder = 2; scene.add(glass);
// Sill — oak board that projects into the room
const sill = mk(rbox(WIN_W + .5, .09, WALL_T + .32, .03), woodMat('oak', 1.4, .25), WIN_CX, WIN_Y0 - .045, BACK_Z - WALL_T / 2 + .16, 0, 0, 0, true);
sill.receiveShadow = false;   // grazing moonlight on the sill only produces shadow-map stair-stepping
scene.add(sill);
// Interior casing (architrave) around the opening
const CAS = .2;
[[WIN_W + CAS * 2, CAS, WIN_CX, WIN_Y1 + CAS / 2], [CAS, WIN_H, WIN_X0 - CAS / 2, WIN_CY], [CAS, WIN_H, WIN_X1 + CAS / 2, WIN_CY]].forEach(c => {
  scene.add(mk(rbox(c[0], c[1], .05, .02, 2), trimMat, c[2], c[3], BACK_Z + .025, 0, 0, 0, true));
});

// --- Outside view: the 2D background canvas mapped onto a plane behind the window ---
const bgCanvas = document.getElementById('bg');
export const bgTex = new THREE.CanvasTexture(bgCanvas);
bgTex.encoding = THREE.sRGBEncoding; bgTex.minFilter = THREE.LinearFilter; bgTex.generateMipmaps = false;
const VIEW_D = 2.0;
const viewMat = new THREE.MeshBasicMaterial({ map: bgTex, toneMapped: false });
const view = new THREE.Mesh(new THREE.PlaneGeometry(WIN_W * 1.3, WIN_H * 1.3), viewMat);
view.position.set(WIN_CX, WIN_CY, BACK_Z - WALL_T - VIEW_D); scene.add(view);
function updView() {
  // Keep the picture centred in the window as the camera moves (reads as far-away scenery)
  const k = VIEW_D / Math.max(.5, camera.position.z - (BACK_Z - WALL_T));
  view.position.x = WIN_CX + (WIN_CX - camera.position.x) * k;
  view.position.y = WIN_CY + (WIN_CY - camera.position.y) * k;
}

// --- Baseboard ---
scene.add(mk(new THREE.BoxGeometry(ROOM_W, .32, .06), trimMat, 0, FLOOR_Y + .16, BACK_Z + .03));
[-1, 1].forEach(s => scene.add(mk(new THREE.BoxGeometry(.06, .32, ROOM_D), trimMat, s * (HALF - .03), FLOOR_Y + .16, BACK_Z + ROOM_D / 2)));

// --- Linen curtains on a brass rod ---
const brassMat = mat(0xb08d4a, .32, 1, { envMapIntensity: 1 });
const curtainMat = mat(0xffffff, .98, 0, { side: THREE.DoubleSide, envMapIntensity: .04 });
(function () {
  const rodY = WIN_Y1 + .62, rodZ = BACK_Z + .3;
  const rod = mk(new THREE.CylinderGeometry(.035, .035, WIN_W + 3.6, 12), brassMat, WIN_CX, rodY, rodZ, 0, 0, Math.PI / 2, true);
  scene.add(rod);
  [-1, 1].forEach(s => {
    scene.add(mk(new THREE.SphereGeometry(.07, 16, 12), brassMat, WIN_CX + s * (WIN_W / 2 + 1.8), rodY, rodZ));
    scene.add(mk(new THREE.CylinderGeometry(.02, .02, .3, 8), brassMat, WIN_CX + s * (WIN_W / 2 + 1.55), rodY, rodZ - .15, Math.PI / 2, 0, 0));
  });
  const linen = curtainMat;
  const cw = 1.5, ch = rodY - (WIN_Y0 - 1.9);
  [-1, 1].forEach(s => {
    const g = new THREE.PlaneGeometry(cw, ch, 40, 12);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), u = x / cw + .5, v = y / ch + .5;
      const fold = Math.sin(u * Math.PI * 9) * .085 + Math.sin(u * Math.PI * 23 + 1.3) * .018;
      p.setZ(i, fold * (.75 + .25 * v));
      p.setX(i, x * (.94 + .06 * v));   // gathers very slightly toward the hem
    }
    g.computeVertexNormals();
    const c = new THREE.Mesh(g, linen);
    c.position.set(WIN_CX + s * (WIN_W / 2 + .95), rodY - ch / 2 - .04, rodZ);
    c.castShadow = true; c.receiveShadow = true; scene.add(c);
  });
})();

// --- Framed print (left of the window) ---
(function () {
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 512;
  const c = cv.getContext('2d');
  c.fillStyle = '#ece4d4'; c.fillRect(0, 0, 384, 512);
  c.fillStyle = '#c9744a'; c.beginPath(); c.arc(236, 190, 74, 0, 6.29); c.fill();
  c.fillStyle = '#8a9a7b'; c.beginPath(); c.moveTo(0, 330); c.bezierCurveTo(90, 250, 170, 300, 250, 330); c.bezierCurveTo(300, 348, 340, 320, 384, 300); c.lineTo(384, 512); c.lineTo(0, 512); c.fill();
  c.fillStyle = '#4f5d52'; c.beginPath(); c.moveTo(0, 410); c.bezierCurveTo(110, 350, 220, 440, 384, 372); c.lineTo(384, 512); c.lineTo(0, 512); c.fill();
  c.fillStyle = '#2f3833'; c.beginPath(); c.moveTo(0, 470); c.bezierCurveTo(140, 430, 260, 490, 384, 452); c.lineTo(384, 512); c.lineTo(0, 512); c.fill();
  const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
  const g = new THREE.Group();
  const fw = 1.9, fh = 2.5;
  g.add(mk(rbox(fw, fh, .09, .02, 2), woodMat('oak', .6, .2), 0, 0, 0, 0, 0, 0, true));
  g.add(mk(new THREE.PlaneGeometry(fw - .2, fh - .2), mat(0xf4efe6, .9, 0), 0, 0, .047));
  g.add(mk(new THREE.PlaneGeometry(fw - .62, fh - .78), new THREE.MeshStandardMaterial({ map: tex, roughness: .85, envMapIntensity: .1 }), 0, .02, .049));
  g.position.set(-6.85, 5.35, BACK_Z + .05); scene.add(g);
})();

// --- Floating shelf with a few objects (right of the window) ---
(function () {
  const g = new THREE.Group();
  g.add(mk(rbox(2.6, .1, .62, .03), woodMat('walnut', .6, .2), 0, 0, 0, 0, 0, 0, true));
  // Leaning books
  [[0x7a3f2e, .13, .82, 0], [0x2f4a48, .1, .74, 0], [0xd8cdb8, .16, .9, 0], [0x8f7b4e, .09, .7, .16]].forEach((b, i) => {
    const m = mk(rbox(b[1], b[2], .5, .012, 1), mat(b[0], .78, 0), -1.02 + i * .16 + (b[3] ? .06 : 0), .05 + b[2] / 2, 0, 0, 0, -b[3], true);
    g.add(m);
  });
  // Small stoneware vase with dried stems
  const prof = [[0, 0], [.13, 0], [.19, .1], [.2, .24], [.13, .4], [.07, .47], [.085, .52]].map(p => new THREE.Vector2(p[0], p[1]));
  g.add(mk(new THREE.LatheGeometry(prof, 28), mat(0xd6cbb8, .82, 0, { side: THREE.DoubleSide }), .62, .05, .02, 0, 0, 0, true));
  const stemM = mat(0x9a8358, .9, 0);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, len = .6 + (i % 3) * .16;
    const st = mk(new THREE.CylinderGeometry(.006, .008, len, 5), stemM, .62 + Math.sin(a) * .06, .57 + len / 2 - .04, .02 + Math.cos(a) * .05, Math.cos(a) * .22, 0, -Math.sin(a) * .26, true);
    g.add(st);
    const tip = mk(new THREE.SphereGeometry(.035, 8, 6), mat(0xc9b78a, .95, 0), 0, len / 2, 0); tip.scale.set(.7, 1.9, .7); st.add(tip);
  }
  // Brackets
  [-.9, .9].forEach(x => g.add(mk(new THREE.BoxGeometry(.04, .3, .04), brassMat, x, -.2, -.26)));
  g.position.set(6.4, 3.3, BACK_Z + .33); scene.add(g);
})();

// --- Ceiling pendant: paper lantern ---
const pendantX = 6.15, pendantZ = -.9;
const lanternY = 5.95, lanternR = .78;
scene.add(mk(new THREE.CylinderGeometry(.14, .14, .04, 20), brassMat, pendantX, CEIL_Y - .02, pendantZ));
scene.add(mk(new THREE.CylinderGeometry(.008, .008, CEIL_Y - lanternY - lanternR * .78, 6), mat(0x1c1a17, .8, 0), pendantX, (CEIL_Y + lanternY + lanternR * .78) / 2, pendantZ));
// Paper shade lit from inside: brightest where you look straight through to the bulb,
// falling off toward the silhouette, with the bamboo ribs showing as darker lines.
const paperGlowTex = (function () {
  const cv = document.createElement('canvas'); cv.width = 8; cv.height = 256;
  const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#8a7a66'); g.addColorStop(.3, '#e8dccb'); g.addColorStop(.58, '#ffffff'); g.addColorStop(.85, '#e0d2be'); g.addColorStop(1, '#9a8a74');
  c.fillStyle = g; c.fillRect(0, 0, 8, 256);
  c.fillStyle = 'rgba(70,45,20,.3)';
  for (let i = 1; i < 17; i++) c.fillRect(0, Math.round(i * 256 / 17) - 1, 8, 2);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
})();
const paperMat = mat(0xfaf3e3, .96, 0, { side: THREE.DoubleSide, transparent: true, opacity: .94, emissive: new THREE.Color(0xffc480), emissiveMap: paperGlowTex, emissiveIntensity: 0, envMapIntensity: .05 });
paperMat.onBeforeCompile = function (sh) {
  sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\n  float lanternFacing = abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) );\n  totalEmissiveRadiance *= mix( 0.22, 2.6, pow( lanternFacing, 1.7 ) );');
};
(function () {
  // Slightly squashed globe with horizontal bamboo ribs pressed into the paper
  const geo = new THREE.SphereGeometry(lanternR, 48, 40);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), ring = 1 + Math.cos(y / lanternR * 34) * .012;
    p.setXYZ(i, p.getX(i) * ring, y * .8, p.getZ(i) * ring);
  }
  geo.computeVertexNormals();
  const globe = mk(geo, paperMat, pendantX, lanternY, pendantZ);
  globe.castShadow = false; scene.add(globe);
  const capMat = mat(0x2a2622, .6, .2);
  scene.add(mk(new THREE.CylinderGeometry(.16, .18, .05, 20), capMat, pendantX, lanternY + lanternR * .79, pendantZ));
  scene.add(mk(new THREE.CylinderGeometry(.2, .18, .04, 20), capMat, pendantX, lanternY - lanternR * .79, pendantZ));
})();
const lanternGlow = makeGlow(0xffcf96, 6.4, 0); lanternGlow.position.set(pendantX, lanternY, pendantZ); scene.add(lanternGlow);
const ceilLight = new THREE.PointLight(col(0xffd9a6), 0, 24, 1.6);
ceilLight.position.set(pendantX, lanternY, pendantZ); scene.add(ceilLight);
let ceilOn = false, ceilK = 0;
export function setCeiling(on) { ceilOn = on; }

// --- Desk: walnut top, tapered legs, slim drawer ---
const deskG = new THREE.Group(); scene.add(deskG);
const topMat = woodMat('top', 1, 1);
const dtop = new THREE.Mesh(rbox(DESK.w, .2, DESK.d, .045, 4), topMat);
dtop.position.y = .02; dtop.receiveShadow = true; dtop.castShadow = true; deskG.add(dtop);
const underMat = woodMat('walnut', 1, .12, 0xc8b8a8);
// Apron rails, set back from the edge
deskG.add(mk(new THREE.BoxGeometry(DESK.w - 1.1, .42, .07), underMat, 0, -.29, DESK.d / 2 - .42, 0, 0, 0, true));
deskG.add(mk(new THREE.BoxGeometry(DESK.w - 1.1, .42, .07), underMat, 0, -.29, -DESK.d / 2 + .42, 0, 0, 0, true));
[-1, 1].forEach(s => deskG.add(mk(new THREE.BoxGeometry(.07, .42, DESK.d - .84), underMat, s * (DESK.w / 2 - .55), -.29, 0, 0, 0, 0, true)));
// Drawer front with a brass pull
const drawer = mk(rbox(2.5, .36, .06, .02, 2), woodMat('walnut', .3, .1), DESK.w / 2 - 2.2, -.3, DESK.d / 2 - .38, 0, 0, 0, true);
deskG.add(drawer);
deskG.add(mk(new THREE.CylinderGeometry(.022, .022, .5, 10), brassMat, DESK.w / 2 - 2.2, -.3, DESK.d / 2 - .3, 0, 0, Math.PI / 2, true));
// Tapered, slightly splayed legs
const legLen = (1.75 - .08) - FLOOR_Y, legMat = woodMat('walnut', .12, 1, 0xb8a898);
[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(c => {
  const piv = new THREE.Group();   // pivot at the top of the leg so the splay keeps the joint in place
  piv.position.set(c[0] * (DESK.w / 2 - .7), -.08, c[1] * (DESK.d / 2 - .55));
  piv.rotation.set(-c[1] * .05, 0, c[0] * .05);
  piv.add(mk(new THREE.CylinderGeometry(.15, .075, legLen, 18), legMat, 0, -legLen / 2, 0, 0, 0, 0, true));
  piv.add(mk(new THREE.CylinderGeometry(.078, .07, .1, 14), brassMat, 0, -legLen + .05, 0));
  deskG.add(piv);
});
deskG.position.set(0, 1.75, .5);
export const SURF = deskG.position.y + .12;
export const DPLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -SURF);

// --- Lighting ---
// Ambient: sky/ground hemisphere + a soft overhead bounce (grounding shadows)
const hemi = new THREE.HemisphereLight(0x8090b0, 0x2a2018, .2); scene.add(hemi);
const fill = new THREE.DirectionalLight(col(0xfff1e0), .15);
fill.position.set(0, 8.7, 6.5); fill.target.position.set(0, 1.8, .5); scene.add(fill.target);
fill.castShadow = true; fill.shadow.mapSize.set(1024, 1024);
fill.shadow.camera.left = -8; fill.shadow.camera.right = 8; fill.shadow.camera.top = 6; fill.shadow.camera.bottom = -6;
fill.shadow.camera.near = 1; fill.shadow.camera.far = 22; fill.shadow.bias = -.0006; fill.shadow.normalBias = .03; fill.shadow.radius = 4;
scene.add(fill);
// Key from outside: moon / sun raking in through the window, throwing the sash shadows across the desk
export const winLight = new THREE.DirectionalLight(0xffffff, .5);
winLight.position.set(-5.5, 11.5, -15); winLight.target.position.set(.6, 1.6, 1.4); scene.add(winLight.target);
winLight.castShadow = true; winLight.shadow.mapSize.set(2048, 2048);
winLight.shadow.camera.left = -12; winLight.shadow.camera.right = 12; winLight.shadow.camera.top = 10; winLight.shadow.camera.bottom = -8;
winLight.shadow.camera.near = 2; winLight.shadow.camera.far = 42; winLight.shadow.bias = -.0008; winLight.shadow.normalBias = .04; winLight.shadow.radius = 3;
scene.add(winLight);
// Cool sky wash on the wall around the window (bounce light, no shadows)
const winGlow = new THREE.PointLight(0xffffff, .3, 9, 2);
winGlow.position.set(WIN_CX, WIN_CY, BACK_Z + 1.2); scene.add(winGlow);

// --- Room themes: repaint walls and tint the soft furnishings / wood ---
const themed = [[wallMat, 'wall'], [wallMat2, 'wall'], [revealMat, 'wall'], [curtainMat, 'curtain'], [rug.material, 'rug'],
  [topMat, 'desk'], [underMat, 'desk'], [legMat, 'desk'], [drawer.material, 'desk'], [floorMat, 'floor']]
  .map(e => ({ m: e[0], key: e[1], base: e[0].color.clone(), target: e[0].color.clone() }));
export let curRoom = '';
export function setRoom(id, instant) {
  const th = ROOM_THEMES.find(r => r.id === id) || ROOM_THEMES.find(r => r.id === DEFAULT_ROOM);
  curRoom = th.id;
  themed.forEach(e => { e.target.copy(e.base).multiply(col(th[e.key])); if (instant) e.m.color.copy(e.target); });
}
setRoom(DEFAULT_ROOM, true);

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

// Brightness slider: 0–100 → camera exposure plus a little ambient lift
export function applyBr(v) { brF = .45 + v / 100 * 1.1; }
applyBr(BRIGHTNESS_DEFAULT);

export function tickLights(dt) {
  const k = 1 - Math.exp(-dt * 2.2);
  const kr = 1 - Math.exp(-dt * 3.5);
  themed.forEach(e => e.m.color.lerp(e.target, kr));
  mood.win.lerp(moodT.win, k); mood.sky.lerp(moodT.sky, k); mood.ground.lerp(moodT.ground, k);
  ['winI', 'hemiI', 'fillI', 'exp'].forEach(p => { mood[p] += (moodT[p] - mood[p]) * k; });
  const amb = .6 + brF * .4;
  hemi.color.copy(mood.sky); hemi.groundColor.copy(mood.ground); hemi.intensity = mood.hemiI * amb;
  fill.intensity = mood.fillI * amb;
  winLight.color.copy(mood.win); winLight.intensity = mood.winI;
  winGlow.color.copy(mood.win); winGlow.intensity = mood.winI * .55;
  renderer.toneMappingExposure = mood.exp * brF;
  // Lantern eases on/off
  ceilK += ((ceilOn ? 1 : 0) - ceilK) * (1 - Math.exp(-dt * 6));
  ceilLight.intensity = 1.5 * ceilK;
  paperMat.emissiveIntensity = 1.15 * ceilK;
  lanternGlow.material.opacity = .36 * ceilK;
  lanternGlow.visible = ceilK > .01;
}

// --- Rain: streaks falling just outside the glass ---
const RAIN_N = 420;
const rGeo = new THREE.BufferGeometry();
const rPA = new Float32Array(RAIN_N * 6);
function seedDrop(i, top) {
  const x = WIN_X0 - 1 + Math.random() * (WIN_W + 2), y = top ? WIN_Y1 + 1 + Math.random() * 2 : WIN_Y0 - 1 + Math.random() * (WIN_H + 3), z = BACK_Z - WALL_T - .15 - Math.random() * 1.6;
  rPA[i * 6] = x; rPA[i * 6 + 1] = y; rPA[i * 6 + 2] = z;
  rPA[i * 6 + 3] = x - .03; rPA[i * 6 + 4] = y - .28; rPA[i * 6 + 5] = z;
}
for (let i = 0; i < RAIN_N; i++) seedDrop(i, false);
rGeo.setAttribute('position', new THREE.BufferAttribute(rPA, 3));
const rPts = new THREE.LineSegments(rGeo, new THREE.LineBasicMaterial({ color: 0xb8cce8, transparent: true, opacity: .32, depthWrite: false }));
rPts.visible = false; rPts.frustumCulled = false; scene.add(rPts);
export function tickRain(on, dt) {
  rPts.visible = on;
  if (!on) return;
  const dy = 9.5 * dt, dx = 1.0 * dt;
  for (let i = 0; i < RAIN_N; i++) {
    rPA[i * 6 + 1] -= dy; rPA[i * 6 + 4] -= dy; rPA[i * 6] -= dx; rPA[i * 6 + 3] -= dx;
    if (rPA[i * 6 + 1] < WIN_Y0 - 1.2) seedDrop(i, true);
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
