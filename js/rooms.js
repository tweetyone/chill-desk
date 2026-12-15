// ============================================================
// ROOMS — each room is a different shell around the same desk:
// walls, floor, window shape, pendant light and decor.
// buildRoom(id) returns { g, win, pendant, mats, tick, … } for scene.js.
// ============================================================
/* global THREE */
import { DIM, col, mat, glaze, lit, mk, rbox, woodMat } from './kit.js';
import { plasterTexture, rugTexture, makeGlow, canvasTex, brickTexture, panelTexture, tileTexture, gratingTexture, splatTexture, plaidTexture } from './textures.js';

const { FLOOR_Y, BACK_Z, CEIL_Y, ROOM_W, ROOM_D, WALL_T } = DIM;
const HALF = ROOM_W / 2, ROOM_H = CEIL_Y - FLOOR_Y, FZ = BACK_Z - WALL_T + .08;

// skin = how the desk objects dress for the room (see SKIN in items.js)
export const ROOM_LIST = [
  { id: 'study',   zh: '书房',       en: 'Study',        bgs: ['city', 'rain', 'snow', 'morning', 'forest'], skin: {} },
  { id: 'cafe',    zh: '咖啡馆',     en: 'Café',         bgs: ['rain', 'city', 'snow', 'morning'], skin: { lamp: 'arch', plant: 'flower', metal: 'iron', shade: 0x1c1c1c, ceramic: 0xf3ede2, accent: 0xc8553a, cover: 0x7a3f2e, pot: 0xf3ede2, charm: 'croissant' } },
  { id: 'beach',   zh: '海边小屋',   en: 'Beach Hut',    bgs: ['beach', 'morning', 'sunset'], skin: { lamp: 'mushroom', plant: 'monstera', plant2: 'cactus', shade: 0x86c4bd, ceramic: 0xfbf6ea, accent: 0x86c4bd, cover: 0xf08a6a, wax: 0xfbf6ea, pot: 0xfbf6ea, wood: 'oak', charm: 'starfish' } },
  { id: 'ship',    zh: '宇宙飞船',   en: 'Starship',     bgs: ['space'], skin: { lamp: 'tube', lampColor: 0xcfeaff, plant: 'terrarium', plant2: 'cactus', cup: 'tumbler', metal: 'chrome', shade: 0xd8dee6, ceramic: 0xdfe6ee, accent: 0x5a6a80, cover: 0x26323c, wax: 0xe6eef6, pot: 0xc8d0da, wood: 'oak', led: [110, 230, 255], charm: 'holo' } },
  { id: 'cabin',   zh: '树林小屋',   en: 'Forest Cabin', bgs: ['forest', 'snow', 'forestday', 'morning'], skin: { lamp: 'lantern', lampColor: 0xffb46a, plant: 'fern', cup: 'enamel', metal: 'iron', shade: 0x7a2a20, ceramic: 0xd8c8a8, accent: 0x7a2a20, cover: 0x4a2a18, pot: 0xb8623a, charm: 'pinecone' } },
  { id: 'loft',    zh: '城市大平层', en: 'City Loft',    bgs: ['city', 'sunset', 'rain', 'morning', 'neon'], skin: { lamp: 'orb', plant: 'succulent', metal: 'chrome', shade: 0x141414, ceramic: 0xf4f4f2, accent: 0x2c2c2e, cover: 0x1c1c1e, pot: 0x2c2c2e, led: [255, 255, 255], charm: 'skyline' } },
  { id: 'studio',  zh: '艺术家工作室', en: 'Artist Studio', bgs: ['morning', 'sunset', 'forestday', 'city'], skin: { lamp: 'arch', plant: 'monstera', shade: 0xe8b23a, ceramic: 0xf4f1ea, accent: 0x3f7fbf, cover: 0xd9534a, pot: 0xf4f1ea, wood: 'oak', charm: 'palette' } },
  { id: 'sketch',  zh: '手绘图纸屋', en: 'Sketch House', bgs: ['forestday', 'beach', 'morning', 'snow'], skin: { lamp: 'arch', plant: 'succulent', metal: 'iron', shade: 0xf4f2ee, ceramic: 0xf4f2ee, accent: 0xe8a03a, cover: 0x15151a, wax: 0xf4f2ee, pot: 0xf4f2ee, wood: 'oak', led: [255, 255, 255], charm: 'drafting' } },
  { id: 'washitsu', zh: '和室',      en: 'Washitsu',     bgs: ['forestday', 'snow', 'morning', 'forest'], skin: { lamp: 'paper', plant: 'bamboo', cup: 'yunomi', metal: 'iron', shade: 0x3f5560, ceramic: 0xcfc8b4, accent: 0x3f5560, cover: 0x7a2a20, pot: 0x3f5560, charm: 'bonsai' } },
  { id: 'bookshop', zh: '旧书店',    en: 'Old Bookshop', bgs: ['rain', 'snow', 'city', 'morning'], skin: { lamp: 'banker', plant: 'fern', cup: 'china', shade: 0x1f4a36, ceramic: 0xe9dcc0, accent: 0x7a2a20, cover: 0x5a1f24, charm: 'hourglass' } },
  { id: 'train',   zh: '火车车厢',   en: 'Night Train',  bgs: ['forestday', 'snow', 'sunset', 'morning', 'forest'], skin: { lamp: 'banker', plant: 'flower', cup: 'china', shade: 0x5a1f24, ceramic: 0xf0e6d0, accent: 0x1f4a36, cover: 0x1f4a36, charm: 'suitcase' } },
  { id: 'greenhouse', zh: '玻璃花房', en: 'Greenhouse',  bgs: ['rain', 'forestday', 'morning', 'sunset'], skin: { lamp: 'mushroom', plant: 'fern', plant2: 'cactus', metal: 'copper', shade: 0x4f7a62, ceramic: 0xf2efe6, accent: 0x4f7a62, cover: 0x4f7a62, pot: 0xb8623a, wood: 'oak', charm: 'wateringcan' } },
  { id: 'undersea', zh: '海底舱',    en: 'Undersea Cabin', bgs: ['ocean'], skin: { lamp: 'lantern', lampColor: 0xffc890, plant: 'terrarium', cup: 'enamel', metal: 'copper', shade: 0x2f5a62, ceramic: 0xcfe6e6, accent: 0x2f7a8a, cover: 0x1a3a44, led: [120, 255, 220], charm: 'helmet' } },
  { id: 'wizard',  zh: '巫师塔',     en: 'Wizard Tower', bgs: ['space', 'forest', 'snow', 'sunset'], skin: { lamp: 'orb', lampColor: 0xc8a8ff, plant: 'shroom', cup: 'goblet', metal: 'gold', shade: 0x3a2a6a, ceramic: 0xd8cfe8, accent: 0x5a3a9a, cover: 0x3a2a6a, wax: 0xe8e0f4, pot: 0x4a4458, led: [190, 150, 255], charm: 'crystal' } },
  { id: 'cyber',   zh: '赛博朋克公寓', en: 'Cyberpunk Flat', bgs: ['neon', 'rain', 'city'], skin: { lamp: 'tube', lampColor: 0xff8ae0, plant: 'cactus', cup: 'tumbler', metal: 'steel', shade: 0x141418, ceramic: 0x1c1c22, accent: 0xff4fd8, cover: 0x141418, wax: 0x30303a, pot: 0x1c1c22, led: [255, 80, 220], charm: 'holocube' } },
];
export const DEFAULT_ROOM = 'study';

// ------------------------------------------------------------
// Shared helpers
// ------------------------------------------------------------
const texCache = {};
// Cached tiling texture; tw/th = size of one tile in world units (shell UVs are in world units)
function tiled(key, make, tw, th) {
  if (!texCache[key]) { const t = make(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / tw, 1 / th); t._shared = true; texCache[key] = t; }
  return texCache[key];
}
function surf(map, ro, tint, ex) { return new THREE.MeshStandardMaterial(Object.assign({ map, roughness: ro === undefined ? .9 : ro, metalness: 0, envMapIntensity: .05, color: tint ? col(tint) : 0xffffff }, ex || {})); }
function worldUV(geo) { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i)); return geo; }
function brassM() { return mat(0xb08d4a, .32, 1, { envMapIntensity: 1 }); }
function steelM(c) { return mat(c === undefined ? 0x1c1c1e : c, .5, .6, { envMapIntensity: .5 }); }
function decal(cv, w, h, ex) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial(Object.assign({ map: canvasTex(cv), roughness: .9, envMapIntensity: .05 }, ex || {}))); }
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function outline(w) {
  const s = new THREE.Shape(), x0 = w.x0, x1 = w.x1, y0 = w.y0, y1 = w.y1, cx = (x0 + x1) / 2;
  if (w.shape === 'round') { s.absarc(cx, (y0 + y1) / 2, (x1 - x0) / 2, 0, Math.PI * 2, false); }
  else if (w.shape === 'arch') { const r = (x1 - x0) / 2; s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1 - r); s.absarc(cx, y1 - r, r, 0, Math.PI, false); s.lineTo(x0, y0); }
  else if (w.shape === 'gothic') { const yc = y1 - (y1 - w.spring) * .45; s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, w.spring); s.quadraticCurveTo(x1, yc, cx, y1); s.quadraticCurveTo(x0, yc, x0, w.spring); s.lineTo(x0, y0); }
  else if (w.shape === 'stadium') { const r = (y1 - y0) / 2; s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, Math.PI / 2, false); s.lineTo(x0 + r, y1); s.absarc(x0 + r, y0 + r, r, Math.PI / 2, Math.PI * 1.5, false); }
  else { s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.lineTo(x0, y0); }
  return s;
}

// Floor, ceiling, side walls and a thick back wall with the window cut out
function shell(R, o) {
  const g = R.g, w = R.win;
  const floor = mk(worldUV(new THREE.PlaneGeometry(ROOM_W, ROOM_D)), o.floor, 0, FLOOR_Y, BACK_Z + ROOM_D / 2, -Math.PI / 2, 0, 0); g.add(floor);
  g.add(mk(worldUV(new THREE.PlaneGeometry(ROOM_W, ROOM_D)), o.ceil, 0, CEIL_Y, BACK_Z + ROOM_D / 2, Math.PI / 2, 0, 0));
  [-1, 1].forEach(s => {
    const sw = mk(worldUV(new THREE.PlaneGeometry(ROOM_D, ROOM_H)), o.side || o.wall, s * HALF, (FLOOR_Y + CEIL_Y) / 2, BACK_Z + ROOM_D / 2, 0, -s * Math.PI / 2, 0);
    sw.castShadow = true; g.add(sw);
  });
  const ws = new THREE.Shape();
  ws.moveTo(-HALF, FLOOR_Y); ws.lineTo(HALF, FLOOR_Y); ws.lineTo(HALF, CEIL_Y); ws.lineTo(-HALF, CEIL_Y); ws.lineTo(-HALF, FLOOR_Y);
  ws.holes.push(new THREE.Path(outline(w).getPoints(40)));
  const back = new THREE.Mesh(new THREE.ExtrudeGeometry(ws, { depth: WALL_T, bevelEnabled: false, curveSegments: 40 }), [o.wall, o.reveal || o.wall]);
  back.position.z = BACK_Z - WALL_T; back.castShadow = true; back.receiveShadow = true; g.add(back);
  if (o.trim) {
    g.add(mk(new THREE.BoxGeometry(ROOM_W, .32, .06), o.trim, 0, FLOOR_Y + .16, BACK_Z + .03));
    [-1, 1].forEach(s => g.add(mk(new THREE.BoxGeometry(.06, .32, ROOM_D), o.trim, s * (HALF - .03), FLOOR_Y + .16, BACK_Z + ROOM_D / 2)));
  }
  // Faint reflection on the glass
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(outline(w), 40), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .04, transparent: true, opacity: .07, envMapIntensity: .6, depthWrite: false }));
  glass.position.z = FZ - .02; glass.renderOrder = 2; g.add(glass);
}

function bar(g, m, x, y, w, h, d) { const b = mk(rbox(w, h, d || .1, .015, 1), m, x, y, FZ, 0, 0, 0, true); g.add(b); return b; }
// Window frame with evenly spaced mullions, following the window shape
function frame(R, m, o) {
  const g = R.g, w = R.win, t = o.t || .12, mt = o.mt || t * .5, cx = (w.x0 + w.x1) / 2, W = w.x1 - w.x0, H = w.y1 - w.y0, d = o.d || .12;
  const cols = o.cols || 0, rows = o.rows || 0;
  if (w.shape === 'round') {
    const r = W / 2, cy = (w.y0 + w.y1) / 2;
    g.add(mk(new THREE.TorusGeometry(r - t / 2, t / 2, 10, 64), m, cx, cy, FZ, 0, 0, 0, true));
    if (cols) { bar(g, m, cx, cy, mt, r * 2 - t, d * .6); bar(g, m, cx, cy, r * 2 - t, mt, d * .6); }
    return;
  }
  if (w.shape === 'stadium') {
    const r = H / 2, cy = w.y0 + r;
    bar(g, m, cx, w.y1 - t / 2, W - r * 2, t, d); bar(g, m, cx, w.y0 + t / 2, W - r * 2, t, d);
    [-1, 1].forEach(s => { const a = mk(new THREE.TorusGeometry(r - t / 2, t / 2, 10, 32, Math.PI), m, cx + s * (W / 2 - r), cy, FZ, 0, 0, -s * Math.PI / 2, true); g.add(a); });
    for (let i = 1; i <= cols; i++) bar(g, m, w.x0 + r + (W - r * 2) * (i - .5) / cols * (cols > 1 ? 1 : 1) - (cols > 1 ? 0 : 0), cy, mt, H - t, d * .6);
    return;
  }
  if (w.shape === 'gothic') {
    const ys = w.spring, yc = w.y1 - (w.y1 - ys) * .45, hw = W / 2;
    const topAt = x => { const u = Math.sqrt(Math.max(0, 1 - Math.abs(x - cx) / hw)), k = 1 - u; return k * k * ys + 2 * k * u * yc + u * u * w.y1; };   // height of the pointed arch at x
    bar(g, m, cx, w.y0 + t / 2, W, t, d); [w.x0 + t / 2, w.x1 - t / 2].forEach(x => bar(g, m, x, (w.y0 + ys) / 2, t, ys - w.y0, d));
    [-1, 1].forEach(sd => { const pts = []; for (let i = 0; i <= 16; i++) { const x = cx + sd * hw * (1 - i / 16) * (1 - t / W); pts.push(new THREE.Vector3(x, topAt(x) - t * .5, FZ)); } g.add(mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, t / 2, 8), m, 0, 0, 0, 0, 0, 0, true)); });
    for (let i = 1; i < cols; i++) { const x = w.x0 + W * i / cols, top = topAt(x) - t; bar(g, m, x, (w.y0 + t + top) / 2, mt, top - w.y0 - t, d * .6); }
    for (let j = 1; j <= rows; j++) bar(g, m, cx, w.y0 + (ys - w.y0) * j / rows, W - t * 2, mt, d * .6);
    return;
  }
  const arch = w.shape === 'arch', r = W / 2, spring = arch ? w.y1 - r : w.y1;
  bar(g, m, cx, w.y0 + t / 2, W, t, d);
  bar(g, m, w.x0 + t / 2, (w.y0 + spring) / 2, t, spring - w.y0, d); bar(g, m, w.x1 - t / 2, (w.y0 + spring) / 2, t, spring - w.y0, d);
  if (arch) { g.add(mk(new THREE.TorusGeometry(r - t / 2, t / 2, 10, 48, Math.PI), m, cx, spring, FZ, 0, 0, 0, true)); bar(g, m, cx, spring, W - t, mt, d * .6); }
  else bar(g, m, cx, w.y1 - t / 2, W, t, d);
  for (let i = 1; i < cols; i++) {
    const x = w.x0 + W * i / cols, top = arch ? spring + Math.sqrt(Math.max(0, (r - t) * (r - t) - (x - cx) * (x - cx))) : w.y1 - t;
    bar(g, m, x, (w.y0 + t + top) / 2, mt, top - w.y0 - t, d * .6);
  }
  for (let j = 1; j < rows; j++) bar(g, m, cx, w.y0 + (spring - w.y0) * j / rows, W - t * 2, mt, d * .6);
  if (o.transom) bar(g, m, cx, w.y0 + H * o.transom, W - t * 2, mt, d * .6);
}
function sill(R, m, extra) { const w = R.win; const s = mk(rbox(w.x1 - w.x0 + (extra || .5), .09, WALL_T + .32, .03), m, (w.x0 + w.x1) / 2, w.y0 - .045, BACK_Z - WALL_T / 2 + .16, 0, 0, 0, true); s.receiveShadow = false; R.g.add(s); }
function casing(R, m) {
  const w = R.win, C = .2, W = w.x1 - w.x0, H = w.y1 - w.y0, cx = (w.x0 + w.x1) / 2, cy = (w.y0 + w.y1) / 2;
  [[W + C * 2, C, cx, w.y1 + C / 2], [C, H, w.x0 - C / 2, cy], [C, H, w.x1 + C / 2, cy]].forEach(c => R.g.add(mk(rbox(c[0], c[1], .05, .02, 2), m, c[2], c[3], BACK_Z + .025, 0, 0, 0, true)));
}
// Gathered curtains on a rod. len = drop below the rod
function curtains(R, m, o) {
  o = o || {}; const g = R.g, w = R.win, cx = (w.x0 + w.x1) / 2, W = w.x1 - w.x0, rodY = w.y1 + .62, rodZ = BACK_Z + .3, B = o.rod || brassM();
  g.add(mk(new THREE.CylinderGeometry(.035, .035, W + 3.6, 12), B, cx, rodY, rodZ, 0, 0, Math.PI / 2, true));
  [-1, 1].forEach(s => g.add(mk(new THREE.SphereGeometry(.07, 16, 12), B, cx + s * (W / 2 + 1.8), rodY, rodZ)));
  const cw = o.w || 1.5, ch = o.len || rodY - (w.y0 - 1.9);
  [-1, 1].forEach(s => {
    const geo = new THREE.PlaneGeometry(cw, ch, 40, 12), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), u = x / cw + .5, v = p.getY(i) / ch + .5; p.setZ(i, (Math.sin(u * Math.PI * 9) * .085 + Math.sin(u * Math.PI * 23 + 1.3) * .018) * (.75 + .25 * v)); p.setX(i, x * (.94 + .06 * v)); }
    geo.computeVertexNormals();
    const c = new THREE.Mesh(geo, m); c.position.set(cx + s * (W / 2 + .95), rodY - ch / 2 - .04, rodZ); c.castShadow = true; c.receiveShadow = true; g.add(c);
  });
}
function rug(R, tint, r, z) {
  if (!texCache.rug) { texCache.rug = rugTexture(); texCache.rug._shared = true; }
  const m = new THREE.MeshStandardMaterial({ map: texCache.rug, roughness: 1, metalness: 0, envMapIntensity: .05, transparent: true, alphaTest: .5, color: col(tint || 0xffffff) });
  R.g.add(mk(new THREE.CircleGeometry(r || 4.1, 64), m, .3, FLOOR_Y + .012, z === undefined ? 1.6 : z, -Math.PI / 2, 0, 0));
  R.mats.rug.push(m);
}
// Flat-woven rectangular rug: quiet field, two thin end stripes, short fringe
function rugRect(R, w, d, base, stripe, z) {
  const key = 'rugRect' + base + stripe;
  if (!texCache[key]) {
    const cv = canvas(512, 768), c = cv.getContext('2d'); c.clearRect(0, 0, 512, 768);
    c.fillStyle = base; c.fillRect(0, 14, 512, 740);
    for (let y = 14; y < 754; y += 3) { c.fillStyle = 'rgba(' + (y % 6 ? '0,0,0' : '255,255,255') + ',' + (.03 + Math.random() * .05).toFixed(3) + ')'; c.fillRect(0, y, 512, 2); }
    for (let x = 0; x < 512; x += 4) { c.fillStyle = 'rgba(0,0,0,' + (Math.random() * .05).toFixed(3) + ')'; c.fillRect(x, 14, 2, 740); }
    c.fillStyle = stripe; [[60, 10], [84, 3], [698, 10], [681, 3]].forEach(b => c.fillRect(0, b[0], 512, b[1]));
    c.strokeStyle = base; c.lineWidth = 2; for (let x = 3; x < 512; x += 6) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 14); c.moveTo(x, 754); c.lineTo(x, 768); c.stroke(); }
    texCache[key] = canvasTex(cv); texCache[key]._shared = true;
  }
  const m = new THREE.MeshStandardMaterial({ map: texCache[key], roughness: 1, metalness: 0, envMapIntensity: .04, transparent: true, alphaTest: .4 });
  const r = mk(new THREE.PlaneGeometry(d, w), m, .2, FLOOR_Y + .014, z === undefined ? 1.9 : z, -Math.PI / 2, 0, Math.PI / 2); R.g.add(r); R.mats.rug.push(m);
}
// Painted panelling on the lower wall with a cap rail and recessed panels
function wainscot(R, h, m) {
  const top = FLOOR_Y + h, g = R.g;
  g.add(mk(new THREE.PlaneGeometry(ROOM_W, h), m, 0, FLOOR_Y + h / 2, BACK_Z + .03)); g.add(mk(rbox(ROOM_W, .1, .1, .03, 2), m, 0, top, BACK_Z + .06, 0, 0, 0, true)); g.add(mk(new THREE.BoxGeometry(ROOM_W, .34, .07), m, 0, FLOOR_Y + .17, BACK_Z + .05));
  for (let i = 0; i < 8; i++) { const x = -HALF + 1.125 + i * 2.25, pw = 1.75, ph = h - 1.0, y = FLOOR_Y + .55 + ph / 2; [[pw, .05, 0, ph / 2], [pw, .05, 0, -ph / 2], [.05, ph, pw / 2, 0], [.05, ph, -pw / 2, 0]].forEach(b => g.add(mk(new THREE.BoxGeometry(b[0], b[1], .035), m, x + b[2], y + b[3], BACK_Z + .045))); }
  [-1, 1].forEach(s => { g.add(mk(new THREE.PlaneGeometry(ROOM_D, h), m, s * (HALF - .03), FLOOR_Y + h / 2, BACK_Z + ROOM_D / 2, 0, -s * Math.PI / 2, 0)); g.add(mk(new THREE.BoxGeometry(.1, .1, ROOM_D), m, s * (HALF - .06), top, BACK_Z + ROOM_D / 2)); });
}
function cord(R, m, x, y, z) { R.g.add(mk(new THREE.CylinderGeometry(.008, .008, CEIL_Y - y, 6), m, x, (CEIL_Y + y) / 2, z)); R.g.add(mk(new THREE.CylinderGeometry(.14, .14, .04, 20), m, x, CEIL_Y - .02, z)); }
function shelf(R, x, y, m, w) { const s = new THREE.Group(); s.add(mk(rbox(w || 2.6, .1, .62, .03), m, 0, 0, 0, 0, 0, 0, true)); [-.9, .9].forEach(dx => s.add(mk(new THREE.BoxGeometry(.04, .3, .04), brassM(), dx * (w || 2.6) / 2.6, -.2, -.26))); s.position.set(x, y, BACK_Z + .33); R.g.add(s); return s; }
function lathe(pts, seg) { return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg || 32); }

function bigPlant(R, x, z, sc) {
  sc = sc || 1; const pg = new THREE.Group(); pg.add(mk(lathe([[0, 0], [.5, 0], [.62, .1], [.7, 1.1], [.64, 1.12], [.6, 1.0], [0, 1.0]], 32), mat(0xb8623a, .85, 0), 0, 0, 0, 0, 0, 0, true));
  const lm = [0x2f5a3a, 0x3d6e45, 0x27502f];
  for (let i = 0; i < 9; i++) { const a = i * 2.4, len = 1.9 + (i % 3) * .5, pv = new THREE.Group(); pv.rotation.order = 'YXZ'; pv.rotation.set(.25 + (i % 4) * .17, a, 0); pv.position.y = 1.0;
    pv.add(mk(new THREE.CylinderGeometry(.025, .035, len, 6), mat(0x3a5a34, .8, 0), 0, len / 2, 0, 0, 0, 0, true));
    const lf = mk(new THREE.SphereGeometry(.62, 14, 10), mat(lm[i % 3], .55, 0, { envMapIntensity: .3 }), 0, len + .35, 0, .5, 0, 0, true); lf.scale.set(1, 1.25, .06); pv.add(lf); pg.add(pv); }
  pg.scale.setScalar(sc); pg.position.set(x, FLOOR_Y, z); R.g.add(pg);
}
function hangingPot(R, x, y, z, seed) {
  const g = new THREE.Group(), vm = [mat(0x3f7a45, .7, 0), mat(0x5a9a52, .7, 0)];
  g.add(mk(lathe([[0, 0], [.22, 0], [.34, .34], [.36, .36], [.3, .36], [0, .3]], 20), mat(0xb8623a, .85, 0), 0, 0, 0, 0, 0, 0, true));
  for (let v = 0; v < 7; v++) { const a = v * .9 + seed, len = 5 + ((v * 7 + seed * 3) % 6 | 0); for (let k = 0; k < len; k++) { const lf = mk(new THREE.SphereGeometry(.09, 8, 6), vm[(v + k) % 2], Math.cos(a) * (.3 + k * .012), .3 - k * .19, Math.sin(a) * (.3 + k * .012), 0, 0, 0, true); lf.scale.set(1, .5, .8); g.add(lf); } }
  [0, 2.09, 4.19].forEach(a => g.add(mk(new THREE.CylinderGeometry(.006, .006, CEIL_Y - y - .3, 4), mat(0x2a2420, .8, 0), Math.cos(a) * .3, .36 + (CEIL_Y - y - .3) / 2, Math.sin(a) * .3)));
  g.position.set(x, y, z); R.g.add(g);
}
function booksTexture() {
  const cv = canvas(1024, 512), c = cv.getContext('2d'); let sd = 77; const r = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
  const cols = ['#6a2a22', '#2f4a3e', '#c9b68a', '#2a3550', '#8a5a2e', '#4a2a44', '#b8483a', '#d8cdb0', '#3a4a2a', '#5a3a22', '#1f2a36'];
  c.fillStyle = '#20140c'; c.fillRect(0, 0, 1024, 512);
  for (let s = 0; s < 4; s++) { const y0 = s * 128; c.fillStyle = '#4a2f1c'; c.fillRect(0, y0 + 116, 1024, 12); c.fillStyle = 'rgba(255,220,170,.12)'; c.fillRect(0, y0 + 116, 1024, 2);
    let x = 0; while (x < 1024) { const w = 12 + r() * 20, h = 78 + r() * 34; if (r() < .06) { x += 30 + r() * 30; continue; } const cl = cols[(r() * cols.length) | 0];
      c.fillStyle = cl; c.fillRect(x, y0 + 116 - h, w - 1.5, h); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x, y0 + 116 - h, 2, h); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + w - 4, y0 + 116 - h, 2.5, h);
      if (r() > .4) { c.fillStyle = 'rgba(226,190,110,.8)'; c.fillRect(x + 2, y0 + 116 - h + 10 + r() * 20, w - 6, 2); c.fillRect(x + 2, y0 + 100, w - 6, 2); }
      x += w; }
    const sh = c.createLinearGradient(0, y0, 0, y0 + 40); sh.addColorStop(0, 'rgba(0,0,0,.6)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sh; c.fillRect(0, y0, 1024, 40); }
  return canvasTex(cv);
}
function tatamiTexture() {
  const cv = canvas(512, 512), c = cv.getContext('2d');
  for (let m = 0; m < 2; m++) { const y0 = m * 256; c.fillStyle = m ? '#aaa58c' : '#b3ae95'; c.fillRect(0, y0, 512, 256); c.strokeStyle = 'rgba(90,90,40,.18)'; c.lineWidth = 1; for (let y = y0; y < y0 + 256; y += 3) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); } c.fillStyle = '#23272b'; c.fillRect(0, y0, 512, 9); c.fillRect(0, y0 + 247, 512, 9); }
  return canvasTex(cv);
}
function stoneTexture(base, seed) {
  const cv = canvas(512, 512), c = cv.getContext('2d'); let sd = seed || 5; const r = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; }; const B = [(base >> 16) & 255, (base >> 8) & 255, base & 255];
  c.fillStyle = '#1c1a22'; c.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 6; j++) { const y = j * 512 / 6, h = 512 / 6; let x = -(r() * 80); while (x < 512) { const w = 70 + r() * 90, k = .8 + r() * .4; const dr = (xx) => { c.fillStyle = 'rgb(' + B.map(v => Math.min(255, v * k) | 0).join(',') + ')'; c.fillRect(xx + 3, y + 3, w - 6, h - 6); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(xx + 3, y + 3, w - 6, 4); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(xx + 3, y + h - 8, w - 6, 5); }; dr(x); if (x + w > 512) dr(x - 512); for (let d = 0; d < 8; d++) { c.fillStyle = 'rgba(0,0,0,' + (r() * .1).toFixed(3) + ')'; c.fillRect(x + r() * w, y + r() * h, 3 + r() * 9, 2 + r() * 4); } x += w; } }
  return canvasTex(cv);
}

// ------------------------------------------------------------
// Pendants — each returns { pos, color, glow, set(k) } ; k = 0…1 brightness
// ------------------------------------------------------------
function paperLantern(R, x, y, z) {
  const r = .78, cv = canvas(8, 256), c = cv.getContext('2d'), gr = c.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#8a7a66'); gr.addColorStop(.3, '#e8dccb'); gr.addColorStop(.58, '#ffffff'); gr.addColorStop(.85, '#e0d2be'); gr.addColorStop(1, '#9a8a74');
  c.fillStyle = gr; c.fillRect(0, 0, 8, 256); c.fillStyle = 'rgba(70,45,20,.3)';
  for (let i = 1; i < 17; i++) c.fillRect(0, Math.round(i * 256 / 17) - 1, 8, 2);
  const m = mat(0xfaf3e3, .96, 0, { side: THREE.DoubleSide, transparent: true, opacity: .94, emissive: new THREE.Color(0xffc480), emissiveMap: canvasTex(cv), emissiveIntensity: 0, envMapIntensity: .05 });
  // Lit from inside: brightest where you look straight through to the bulb
  m.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  float lanternFacing = abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) );\n  totalEmissiveRadiance *= mix( 0.22, 2.6, pow( lanternFacing, 1.7 ) );'); };
  const geo = new THREE.SphereGeometry(r, 48, 40), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const yy = p.getY(i), ring = 1 + Math.cos(yy / r * 34) * .012; p.setXYZ(i, p.getX(i) * ring, yy * .8, p.getZ(i) * ring); }
  geo.computeVertexNormals();
  R.g.add(mk(geo, m, x, y, z));
  const cap = mat(0x2a2622, .6, .2);
  R.g.add(mk(new THREE.CylinderGeometry(.16, .18, .05, 20), cap, x, y + r * .79, z)); R.g.add(mk(new THREE.CylinderGeometry(.2, .18, .04, 20), cap, x, y - r * .79, z));
  cord(R, mat(0x1c1a17, .8, 0), x, y + r * .78, z);
  return { pos: new THREE.Vector3(x, y, z), color: 0xffd9a6, glow: 6.4, set(k) { m.emissiveIntensity = 1.15 * k; } };
}
function bulbLamp(R, x, y, z, shade, o) {      // enamel cone / dome with a visible bulb
  o = o || {};
  const prof = o.dome ? [[.07, 0], [.3, -.05], [.52, -.22], [.6, -.42]] : [[.06, 0], [.12, -.1], [.5, -.5], [.56, -.52]];
  R.g.add(mk(lathe(prof, 40), shade, x, y, z, 0, 0, 0, true));
  const inner = mat(0xf3ead8, .7, 0, { side: THREE.BackSide, emissive: new THREE.Color(0xffc98a), emissiveIntensity: 0 });
  R.g.add(mk(lathe(prof.map(p => [p[0] * .96, p[1] - .012]), 40), inner, x, y, z));
  const bm = lit(0x40382e); R.g.add(mk(new THREE.SphereGeometry(.11, 16, 12), bm, x, y - .36, z));
  cord(R, mat(0x1c1a17, .8, 0), x, y, z);
  return { pos: new THREE.Vector3(x, y - .4, z), color: 0xffd09a, glow: 4.2, set(k) { inner.emissiveIntensity = 1.1 * k; bm.color.setRGB(.25 + .75 * k, .22 + .72 * k, .18 + .64 * k); } };
}
function rattanLamp(R, x, y, z) {
  const m = mat(0xc9a36a, .8, 0), r = .72;
  for (let i = 0; i < 8; i++) R.g.add(mk(new THREE.TorusGeometry(r, .014, 6, 40), m, x, y, z, 0, i * Math.PI / 8, 0, true));
  [-.5, 0, .5].forEach(h => R.g.add(mk(new THREE.TorusGeometry(Math.sqrt(r * r - h * h * r * r), .014, 6, 40), m, x, y + h * r, z, Math.PI / 2, 0, 0, true)));
  const bm = lit(0x40382e); R.g.add(mk(new THREE.SphereGeometry(.16, 16, 12), bm, x, y, z));
  cord(R, m, x, y + r, z);
  return { pos: new THREE.Vector3(x, y, z), color: 0xffd9a6, glow: 5, set(k) { bm.color.setRGB(.25 + .75 * k, .22 + .74 * k, .18 + .68 * k); } };
}
function ringLamp(R, x, y, z) {
  const bm = lit(0x26323c), hold = steelM(0x8a94a4);
  R.g.add(mk(new THREE.TorusGeometry(.8, .05, 10, 64), bm, x, y, z, Math.PI / 2, 0, 0));
  R.g.add(mk(new THREE.TorusGeometry(.8, .075, 10, 64, Math.PI * 2), hold, x, y + .05, z, Math.PI / 2, 0, 0));
  [-1, 1].forEach(s => R.g.add(mk(new THREE.CylinderGeometry(.012, .012, CEIL_Y - y, 6), hold, x + s * .8, (CEIL_Y + y) / 2, z)));
  return { pos: new THREE.Vector3(x, y - .1, z), color: 0xcfeaff, glow: 5.5, set(k) { bm.color.setRGB(.15 + .75 * k, .2 + .78 * k, .24 + .76 * k); } };
}
function oilLantern(R, x, y, z) {
  const fr = steelM(0x18140f);
  R.g.add(mk(new THREE.CylinderGeometry(.22, .26, .08, 16), fr, x, y - .42, z, 0, 0, 0, true)); R.g.add(mk(lathe([[.26, 0], [.2, .08], [.08, .16], [.05, .26]], 16), fr, x, y + .3, z, 0, 0, 0, true));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; R.g.add(mk(new THREE.CylinderGeometry(.014, .014, .7, 6), fr, x + Math.cos(a) * .22, y - .05, z + Math.sin(a) * .22)); }
  const gl = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .05, transparent: true, opacity: .16, envMapIntensity: 1, depthWrite: false });
  R.g.add(mk(lathe([[.12, -.38], [.2, -.2], [.2, .1], [.12, .3]], 20), gl, x, y, z));
  const bm = lit(0x30261a); const fl = mk(new THREE.SphereGeometry(.07, 12, 10), bm, x, y - .12, z); fl.scale.y = 1.7; R.g.add(fl);
  R.g.add(mk(new THREE.TorusGeometry(.16, .012, 6, 20, Math.PI), fr, x, y + .55, z));
  cord(R, fr, x, y + .7, z);
  return { pos: new THREE.Vector3(x, y - .1, z), color: 0xffb060, glow: 4.6, set(k) { bm.color.setRGB(.2 + .8 * k, .15 + .65 * k, .1 + .3 * k); } };
}
function barLamp(R, x, y, z, len) {
  const fr = steelM(0x141414), bm = lit(0x30302e);
  R.g.add(mk(rbox(len, .09, .14, .03, 2), fr, x, y, z, 0, 0, 0, true)); R.g.add(mk(new THREE.BoxGeometry(len - .1, .02, .09), bm, x, y - .05, z));
  [-1, 1].forEach(s => R.g.add(mk(new THREE.CylinderGeometry(.008, .008, CEIL_Y - y, 6), fr, x + s * len * .4, (CEIL_Y + y) / 2, z)));
  return { pos: new THREE.Vector3(x, y - .3, z), color: 0xffe2bc, glow: 0, set(k) { bm.color.setRGB(.2 + .8 * k, .19 + .75 * k, .17 + .65 * k); } };
}

// ------------------------------------------------------------
// Rooms
// ------------------------------------------------------------
const BUILD = {
  // --- Study: plaster walls, sash window, linen curtains, paper lantern ---
  study(R) {
    R.win = { shape: 'rect', x0: -3.4, x1: 3.4, y0: 2.75, y1: 6.85 };
    const pl = tiled('plaster', () => plasterTexture(0xf6f6f6, 3), 6, 5.4);
    const wall = surf(pl, .94, 0xcdc8bc, { envMapIntensity: .035 }), side = surf(pl, .94, 0xbdb8ad, { envMapIntensity: .035 });
    R.mats.wall.push(wall, side); R.paint = true;
    const trim = mat(0xdedad0, .55, 0);
    shell(R, { wall, side, ceil: mat(0xc4c0b6, .96, 0, { envMapIntensity: .05 }), floor: woodMat('floor', 1 / 6, 1 / 6, 0xd6d0ca) });
    wainscot(R, 3.95, mat(0x6d766c, .62, 0, { envMapIntensity: .08 }));
    R.g.add(mk(rbox(ROOM_W, .09, .07, .02, 1), trim, 0, 8.25, BACK_Z + .035));
    frame(R, mat(0xdedad0, .5, 0), { t: .13, cols: 2, transom: .66 });
    sill(R, woodMat('oak', 1.4, .25)); casing(R, trim);
    const linen = mat(0xd3ccbd, .98, 0, { side: THREE.DoubleSide, envMapIntensity: .04 }); R.mats.curtain.push(linen); curtains(R, linen, { rod: steelM(0x1c1c1e) });
    rugRect(R, 9.6, 6.2, '#a39a8a', '#4f4a44');
    // Framed print
    const cv = canvas(384, 512), c = cv.getContext('2d');
    c.fillStyle = '#ece4d4'; c.fillRect(0, 0, 384, 512);
    c.fillStyle = '#c9744a'; c.beginPath(); c.arc(236, 190, 74, 0, 6.29); c.fill();
    c.fillStyle = '#8a9a7b'; c.beginPath(); c.moveTo(0, 330); c.bezierCurveTo(90, 250, 170, 300, 250, 330); c.bezierCurveTo(300, 348, 340, 320, 384, 300); c.lineTo(384, 512); c.lineTo(0, 512); c.fill();
    c.fillStyle = '#4f5d52'; c.beginPath(); c.moveTo(0, 410); c.bezierCurveTo(110, 350, 220, 440, 384, 372); c.lineTo(384, 512); c.lineTo(0, 512); c.fill();
    c.fillStyle = '#2f3833'; c.beginPath(); c.moveTo(0, 470); c.bezierCurveTo(140, 430, 260, 490, 384, 452); c.lineTo(384, 512); c.lineTo(0, 512); c.fill();
    const pg = new THREE.Group(); pg.add(mk(rbox(1.9, 2.5, .09, .02, 2), woodMat('oak', .6, .2), 0, 0, 0, 0, 0, 0, true)); pg.add(mk(new THREE.PlaneGeometry(1.7, 2.3), mat(0xf4efe6, .9, 0), 0, 0, .047));
    const art = decal(cv, 1.28, 1.72); art.position.set(0, .02, .049); pg.add(art); pg.position.set(-6.85, 5.35, BACK_Z + .05); R.g.add(pg);
    // Shelf with books and a vase
    const sh = shelf(R, 6.4, 3.3, woodMat('walnut', .6, .2));
    [[0x7a3f2e, .13, .82, 0], [0x2f4a48, .1, .74, 0], [0xd8cdb8, .16, .9, 0], [0x8f7b4e, .09, .7, .16]].forEach((b, i) => sh.add(mk(rbox(b[1], b[2], .5, .012, 1), mat(b[0], .78, 0), -1.02 + i * .16 + (b[3] ? .06 : 0), .05 + b[2] / 2, 0, 0, 0, -b[3], true)));
    sh.add(mk(lathe([[0, 0], [.13, 0], [.19, .1], [.2, .24], [.13, .4], [.07, .47], [.085, .52]], 28), mat(0xd6cbb8, .82, 0, { side: THREE.DoubleSide }), .62, .05, .02, 0, 0, 0, true));
    for (let i = 0; i < 7; i++) { const a = i * 2.4, len = .6 + (i % 3) * .16; const st = mk(new THREE.CylinderGeometry(.006, .008, len, 5), mat(0x9a8358, .9, 0), .62 + Math.sin(a) * .06, .57 + len / 2 - .04, .02 + Math.cos(a) * .05, Math.cos(a) * .22, 0, -Math.sin(a) * .26, true); sh.add(st); const tip = mk(new THREE.SphereGeometry(.035, 8, 6), mat(0xc9b78a, .95, 0), 0, len / 2, 0); tip.scale.set(.7, 1.9, .7); st.add(tip); }
    R.pendant = paperLantern(R, 6.15, 5.95, -.9);
  },

  // --- Café: brick, steel shopfront window with lettering, string lights, chalkboard ---
  cafe(R) {
    R.win = { shape: 'rect', x0: -4.2, x1: 4.2, y0: 2.75, y1: 6.95 };
    const wall = surf(tiled('brickDusty', () => brickTexture(0x80655a, 0x93867a, 5, .2), 3.15, 2.6), .94);
    const side = surf(tiled('plaster', () => plasterTexture(0xf6f6f6, 3), 6, 5.4), .94, 0x2b312d);
    shell(R, { wall, side, ceil: mat(0x262320, .95, 0), floor: woodMat('floor', 1 / 6, 1 / 6, 0xb8b0a8), trim: mat(0x1f1d1b, .6, 0) });
    const st = steelM(); frame(R, st, { t: .11, cols: 3, transom: .78, mt: .06 }); sill(R, woodMat('walnut', 1.4, .25), .2);
    // Lettering on the glass
    const lv = canvas(1024, 256), lc = lv.getContext('2d');
    lc.fillStyle = 'rgba(250,244,230,.9)'; lc.textAlign = 'center'; lc.font = 'italic 150px Georgia, serif'; lc.fillText('chill café', 512, 150); lc.font = '34px Georgia, serif'; lc.fillText('C O F F E E   ·   T E A   ·   Q U I E T', 512, 215);
    const let_ = decal(lv, 5.6, 1.4, { transparent: true, depthWrite: false, emissive: col(0xfff0d8), emissiveIntensity: .12 }); let_.position.set(0, 5.6, FZ - .04); let_.renderOrder = 3; R.g.add(let_);
    // String lights
    const sl = new THREE.Group(), wire = mat(0x1a1a1a, .8, 0), pts = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(new THREE.Vector3(-6.2 + u * 12.4, 7.62 - Math.sin(u * Math.PI) * .38, BACK_Z + .2)); }
    sl.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .012, 5), wire));
    for (let i = 1; i < 24; i += 2) { const p = pts[i]; sl.add(mk(new THREE.SphereGeometry(.07, 10, 8), lit(0xffd9a0), p.x, p.y - .1, p.z)); const gl = makeGlow(0xffb060, .9, .5); gl.position.set(p.x, p.y - .1, p.z + .05); sl.add(gl); }
    R.g.add(sl);
    const pl = new THREE.PointLight(col(0xffc890), .45, 9, 1.6); pl.position.set(0, 7.4, -1.4); R.g.add(pl);
    // Chalkboard menu
    const bv = canvas(512, 640), bc = bv.getContext('2d'); bc.fillStyle = '#23292a'; bc.fillRect(0, 0, 512, 640);
    bc.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 40; i++) bc.fillRect(Math.random() * 512, Math.random() * 640, 60 + Math.random() * 120, 8);
    bc.fillStyle = '#f2efe6'; bc.textAlign = 'center'; bc.font = 'italic 64px Georgia, serif'; bc.fillText('today', 256, 96);
    bc.strokeStyle = '#f2efe6'; bc.lineWidth = 3; bc.beginPath(); bc.moveTo(120, 124); bc.lineTo(392, 124); bc.stroke();
    bc.font = '34px Georgia, serif'; bc.textAlign = 'left';
    [['flat white', '4'], ['pour over', '5'], ['matcha latte', '5'], ['oolong', '4'], ['cardamom bun', '3']].forEach((r, i) => { bc.fillStyle = i === 2 ? '#bfe0b0' : '#f2efe6'; bc.fillText(r[0], 70, 200 + i * 62); bc.textAlign = 'right'; bc.fillText(r[1], 440, 200 + i * 62); bc.textAlign = 'left'; });
    bc.strokeStyle = '#f3c9a0'; bc.lineWidth = 4; bc.beginPath(); bc.moveTo(196, 540); bc.lineTo(206, 596); bc.lineTo(290, 596); bc.lineTo(300, 540); bc.closePath(); bc.moveTo(300, 552); bc.quadraticCurveTo(340, 556, 300, 584); bc.moveTo(226, 520); bc.quadraticCurveTo(236, 500, 226, 486); bc.moveTo(262, 520); bc.quadraticCurveTo(272, 500, 262, 486); bc.stroke();
    const bg = new THREE.Group(); bg.add(mk(rbox(2.3, 2.85, .09, .02, 2), woodMat('walnut', .5, .2), 0, 0, 0, 0, 0, 0, true)); const bd = decal(bv, 2.08, 2.6); bd.position.z = .05; bg.add(bd); bg.position.set(-6.7, 5.2, BACK_Z + .06); R.g.add(bg);
    // Shelf of cups and jars
    const sh = shelf(R, 6.5, 3.5, woodMat('walnut', .6, .2), 2.9), cm = glaze(0xefe8db, .3);
    for (let i = 0; i < 4; i++) sh.add(mk(lathe([[0, 0], [.1, 0], [.14, .03], [.16, .22], [.15, .22], [.13, .04], [0, .03]], 20), i === 2 ? glaze(0x9db5a4, .3) : cm, -1.15 + i * .38, .05, .02, 0, 0, 0, true));
    [[.55, 0x5a3a22], [.95, 0xc9a56a]].forEach(j => { sh.add(mk(new THREE.CylinderGeometry(.15, .15, .42, 20), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .05, transparent: true, opacity: .25, depthWrite: false }), j[0], .26, 0)); sh.add(mk(new THREE.CylinderGeometry(.135, .135, .28, 20), mat(j[1], .9, 0), j[0], .2, 0)); sh.add(mk(new THREE.CylinderGeometry(.16, .16, .05, 20), woodMat('oak', .3, .3), j[0], .49, 0)); });
    R.pendant = bulbLamp(R, 6.2, 6.5, -.9, glaze(0x1c1c1c, .3, { side: THREE.DoubleSide }));
  },

  // --- Beach hut: whitewashed boards, shutters, rattan lamp, surfboard ---
  beach(R) {
    R.win = { shape: 'rect', x0: -3.8, x1: 3.8, y0: 2.75, y1: 6.9 };
    const wall = woodMat('whitePlank', 1 / 7, 1 / 3.2, 0xf4f7f5), side = woodMat('whitePlank', 1 / 7, 1 / 3.2, 0xe6ecea);
    [wall, side].forEach(m => { m.envMapIntensity = .05; }); R.mats.wall.push(wall, side); R.paint = true;
    shell(R, { wall, side, ceil: mat(0xf2f0ea, .95, 0), floor: woodMat('floorLight', 1 / 6, 1 / 6), trim: mat(0xfbfaf6, .6, 0) });
    const white = mat(0xfbfaf6, .5, 0); frame(R, white, { t: .13, cols: 2 }); sill(R, woodMat('oak', 1.4, .25)); casing(R, white);
    // Louvred shutters folded back against the wall
    const sm = mat(0x86c4bd, .6, 0), H = R.win.y1 - R.win.y0;
    [-1, 1].forEach(s => { const sg = new THREE.Group();
      [[-.72, 0, .1, H], [.72, 0, .1, H], [0, H / 2 - .05, 1.54, .1], [0, -H / 2 + .05, 1.54, .1], [0, 0, 1.54, .1]].forEach(b => sg.add(mk(new THREE.BoxGeometry(b[2], b[3], .07), sm, b[0], b[1], 0, 0, 0, 0, true)));
      for (let i = 0; i < 16; i++) sg.add(mk(new THREE.BoxGeometry(1.36, .03, .1), sm, 0, -H / 2 + .2 + i * (H - .4) / 15, 0, .6, 0, 0, true));
      sg.position.set(s * (R.win.x1 + 1.0), (R.win.y0 + R.win.y1) / 2, BACK_Z + .06); R.g.add(sg); });
    rug(R, 0xf2deb4, 3.9);
    // Surfboard
    const sb = new THREE.Group(), body = mk(new THREE.SphereGeometry(1, 32, 20), glaze(0xf08a6a, .3), 0, 0, 0, 0, 0, 0, true); body.scale.set(.6, 2.9, .07); sb.add(body);
    const stripe = mk(new THREE.SphereGeometry(1, 24, 16), glaze(0xfbf6ea, .3)); stripe.scale.set(.09, 2.86, .075); sb.add(stripe);
    sb.position.set(-7.3, FLOOR_Y + 2.8, BACK_Z + .45); sb.rotation.set(-.12, 0, -.07); R.g.add(sb);
    // Life ring
    const lr = new THREE.Group(); lr.add(mk(new THREE.TorusGeometry(.72, .2, 14, 40), mat(0xfbf8f0, .7, 0), 0, 0, 0, 0, 0, 0, true));
    for (let i = 0; i < 4; i++) lr.add(mk(new THREE.TorusGeometry(.72, .205, 14, 8, .5), mat(0xd9584a, .7, 0), 0, 0, 0, 0, 0, i * Math.PI / 2 + .55));
    lr.position.set(6.6, 3.9, BACK_Z + .22); R.g.add(lr);
    // Straw hat on a peg
    const hat = mk(lathe([[0, .3], [.3, .28], [.36, .04], [.8, 0], [.82, .02], [.36, .07], [.33, .3]], 32), mat(0xdcc089, .9, 0, { side: THREE.DoubleSide }), -5.4, 5.9, BACK_Z + .2, 1.25, 0, .15, true); R.g.add(hat);
    R.g.add(mk(new THREE.TorusGeometry(.345, .03, 6, 32), mat(0x3a5f7a, .8, 0), -5.4, 5.93, BACK_Z + .28, 1.25 - Math.PI / 2, 0, 0));
    R.pendant = rattanLamp(R, 6.2, 6.3, -.9); R.deskWood = 'oak';
  },

  // --- Starship: metal panels, capsule viewport, light strips, consoles ---
  ship(R) {
    R.win = { shape: 'stadium', x0: -4.5, x1: 4.5, y0: 3.0, y1: 6.9 };
    const pt = tiled('panel', () => panelTexture(0x56647a, 9), 3, 3);
    const wall = surf(pt, .5, 0, { metalness: .55, envMapIntensity: .45 });
    shell(R, { wall, ceil: mat(0x222a36, .7, .3), floor: surf(tiled('grate', () => gratingTexture(0x343c48), 1.5, 1.5), .55, 0, { metalness: .5, envMapIntensity: .35 }) });
    frame(R, steelM(0xaab4c2), { t: .3, d: .3 });
    const w = R.win, r = (w.y1 - w.y0) / 2;
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, sx = Math.cos(a) >= 0 ? 1 : -1; R.g.add(mk(new THREE.CylinderGeometry(.05, .05, .06, 8), steelM(0x6a7484), sx * (w.x1 - r) + Math.cos(a) * (r + .18), w.y0 + r + Math.sin(a) * (r + .18), BACK_Z + .03, Math.PI / 2, 0, 0)); }
    // Light strips
    const cy = lit(0x8fe9ff); R.g.add(mk(new THREE.BoxGeometry(ROOM_W, .07, .05), cy, 0, 8.35, BACK_Z + .04)); R.g.add(mk(new THREE.BoxGeometry(ROOM_W, .07, .05), cy, 0, 1.2, BACK_Z + .04));
    [-1, 1].forEach(s => R.g.add(mk(new THREE.BoxGeometry(.05, .07, ROOM_D), cy, s * (HALF - .04), 8.35, BACK_Z + ROOM_D / 2)));
    const sg1 = makeGlow(0x6fdcff, 9, .16); sg1.position.set(0, 8.35, BACK_Z + .2); sg1.scale.set(20, 1.6, 1); R.g.add(sg1);
    const pl = new THREE.PointLight(col(0x8fdcff), .55, 16, 1.5); pl.position.set(0, 8, -.5); R.g.add(pl);
    // Pipes
    [8.75, 8.95].forEach((y, i) => R.g.add(mk(new THREE.CylinderGeometry(.09 - i * .03, .09 - i * .03, ROOM_W, 12), steelM(i ? 0xc88a4a : 0x7a8494), 0, y, BACK_Z + .3 + i * .22, 0, 0, Math.PI / 2)));
    // Console (right) with a live readout
    const sv = canvas(512, 320), sc = sv.getContext('2d'), stex = canvasTex(sv);
    const con = new THREE.Group(); con.add(mk(rbox(2.9, 1.9, .16, .05, 2), steelM(0x2a323e), 0, 0, 0, 0, 0, 0, true));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.62), new THREE.MeshBasicMaterial({ map: stex, toneMapped: false })); scr.position.z = .085; con.add(scr);
    con.position.set(6.5, 4.4, BACK_Z + .1); R.g.add(con);
    const leds = []; for (let i = 0; i < 7; i++) { const m = lit(0x203040); leds.push(m); R.g.add(mk(new THREE.CylinderGeometry(.05, .05, .04, 10), m, 5.3 + i * .4, 3.15, BACK_Z + .06, Math.PI / 2, 0, 0)); }
    // Star chart (left)
    const mv = canvas(512, 512), mc = mv.getContext('2d'); mc.fillStyle = '#0a1420'; mc.fillRect(0, 0, 512, 512); mc.strokeStyle = 'rgba(120,230,255,.7)'; mc.lineWidth = 2;
    [60, 110, 165, 225].forEach((rr, i) => { mc.beginPath(); mc.ellipse(256, 256, rr, rr * .62, -.3, 0, 6.29); mc.stroke(); mc.fillStyle = ['#ffb86a', '#7fe8ff', '#ff8ac0', '#c8a8ff'][i]; const a = i * 1.9 + .6; mc.beginPath(); mc.arc(256 + Math.cos(a) * rr * Math.cos(-.3) - Math.sin(a) * rr * .62 * Math.sin(-.3), 256 + Math.cos(a) * rr * Math.sin(-.3) + Math.sin(a) * rr * .62 * Math.cos(-.3), 7 + i * 2, 0, 6.29); mc.fill(); });
    mc.fillStyle = '#fff2c8'; mc.beginPath(); mc.arc(256, 256, 16, 0, 6.29); mc.fill(); mc.strokeStyle = 'rgba(120,230,255,.25)'; mc.lineWidth = 1; for (let i = 0; i < 9; i++) { mc.beginPath(); mc.moveTo(i * 64, 0); mc.lineTo(i * 64, 512); mc.moveTo(0, i * 64); mc.lineTo(512, i * 64); mc.stroke(); }
    const mp = new THREE.Group(); mp.add(mk(rbox(2.5, 2.5, .14, .05, 2), steelM(0x2a323e), 0, 0, 0, 0, 0, 0, true)); const md = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 2.25), new THREE.MeshBasicMaterial({ map: canvasTex(mv), toneMapped: false })); md.position.z = .075; mp.add(md); mp.position.set(-6.7, 4.9, BACK_Z + .09); R.g.add(mp);
    let last = -1;
    R.tick = function (t) {
      const step = Math.floor(t * 2); if (step === last) return; last = step;
      sc.fillStyle = '#07111c'; sc.fillRect(0, 0, 512, 320);
      sc.strokeStyle = 'rgba(110,220,255,.18)'; sc.lineWidth = 1; for (let i = 0; i < 9; i++) { sc.beginPath(); sc.moveTo(20, 30 + i * 22); sc.lineTo(300, 30 + i * 22); sc.stroke(); }
      sc.strokeStyle = '#6fe6ff'; sc.lineWidth = 3; sc.beginPath(); for (let x = 0; x <= 280; x += 8) { const y = 120 + Math.sin(x * .05 + t * 1.5) * 36 + Math.sin(x * .13 + t) * 16; x ? sc.lineTo(20 + x, y) : sc.moveTo(20 + x, y); } sc.stroke();
      sc.strokeStyle = '#ff9a5a'; sc.lineWidth = 2; sc.beginPath(); for (let x = 0; x <= 280; x += 8) { const y = 150 + Math.cos(x * .04 - t) * 28; x ? sc.lineTo(20 + x, y) : sc.moveTo(20 + x, y); } sc.stroke();
      for (let i = 0; i < 7; i++) { const h = 30 + 90 * Math.abs(Math.sin(t * .8 + i * 1.3)); sc.fillStyle = i % 3 ? '#6fe6ff' : '#ff7ab8'; sc.fillRect(330 + i * 24, 220 - h, 15, h); }
      sc.fillStyle = '#bff4ff'; sc.font = '22px monospace'; sc.fillText('HDG 0' + (41 + step % 9) + '  VEL 0.' + (62 + step % 7) + 'c', 20, 268); sc.fillStyle = '#ffd08a'; sc.fillText('LIFE SUPPORT · NOMINAL', 20, 298);
      stex.needsUpdate = true;
      leds.forEach((m, i) => m.color.set(Math.sin(step * 1.7 + i * 2.3) > .2 ? [0x6fe6ff, 0xff7ab8, 0xffc86a][i % 3] : 0x203040));
    };
    R.pendant = ringLamp(R, 6.1, 6.6, -.9); R.deskWood = 'oak'; R.deskTint = 0xaab2c0;
  },

  // --- Forest cabin: log walls, small-pane window, plaid curtains, firewood ---
  cabin(R) {
    R.win = { shape: 'rect', x0: -3.0, x1: 3.0, y0: 2.9, y1: 6.5 };
    const wall = woodMat('logs', 1 / 7.2, 1 / 3.6), side = woodMat('logs', 1 / 7.2, 1 / 3.6, 0xe6dccf); [wall, side].forEach(m => { m.envMapIntensity = .06; });
    const dark = woodMat('walnut', .2, 2, 0x9a8672);
    shell(R, { wall, side, ceil: woodMat('floorDark', 1 / 6, 1 / 6, 0xb8a898), floor: woodMat('floorDark', 1 / 6, 1 / 6) });
    for (let i = 0; i < 4; i++) R.g.add(mk(new THREE.BoxGeometry(.5, .5, ROOM_D), dark, -6.6 + i * 4.4, CEIL_Y - .25, BACK_Z + ROOM_D / 2));
    const fm = woodMat('walnut', .5, .1, 0xc8b49c); frame(R, fm, { t: .17, cols: 3, rows: 2, mt: .07 }); sill(R, woodMat('oak', 1.4, .25), .7); casing(R, fm);
    const pld = plaidTexture(0xb8402e, 0x3a1612); pld.wrapS = pld.wrapT = THREE.RepeatWrapping; pld.repeat.set(3, 9);
    curtains(R, new THREE.MeshStandardMaterial({ map: pld, roughness: .98, side: THREE.DoubleSide, envMapIntensity: .04 }), { rod: steelM(0x18140f), w: 1.3, len: 4.9 });
    rug(R, 0xc8866a);
    // Firewood stack
    const fw = new THREE.Group(), bark = mat(0x5a3d28, .95, 0), cut = mat(0xd8b88a, .9, 0);
    [[5, 0], [4, 1], [3, 2]].forEach(rw => { for (let i = 0; i < rw[0]; i++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, 1.1, 14), [bark, cut, cut]); lg.rotation.x = Math.PI / 2; lg.position.set((i - (rw[0] - 1) / 2) * .41, .2 + rw[1] * .355, (i % 2) * .05); lg.castShadow = true; lg.receiveShadow = true; fw.add(lg); } });
    fw.position.set(-7.4, FLOOR_Y, BACK_Z + .7); R.g.add(fw);
    // Crossed skis + trail map
    const sk = new THREE.Group(); [-1, 1].forEach(s => sk.add(mk(rbox(.2, 3.6, .04, .02, 1), mat(s > 0 ? 0xb8402e : 0x2f4a48, .5, 0), 0, 0, s * .03, 0, 0, s * .32, true))); sk.position.set(6.7, 4.9, BACK_Z + .1); R.g.add(sk);
    const tv = canvas(384, 300), tc = tv.getContext('2d'); tc.fillStyle = '#e8dcc0'; tc.fillRect(0, 0, 384, 300); tc.strokeStyle = 'rgba(110,80,50,.55)'; tc.lineWidth = 1.5;
    for (let k = 0; k < 9; k++) { tc.beginPath(); for (let a = 0; a <= 6.3; a += .2) { const rr = 18 + k * 14 + Math.sin(a * 3 + k) * 6; const x = 150 + Math.cos(a) * rr * 1.3, y = 140 + Math.sin(a) * rr; a ? tc.lineTo(x, y) : tc.moveTo(x, y); } tc.closePath(); tc.stroke(); }
    tc.strokeStyle = '#b8402e'; tc.setLineDash([8, 6]); tc.lineWidth = 3; tc.beginPath(); tc.moveTo(40, 260); tc.quadraticCurveTo(120, 200, 150, 140); tc.quadraticCurveTo(220, 90, 340, 60); tc.stroke();
    const tm = new THREE.Group(); tm.add(mk(rbox(2.2, 1.75, .08, .02, 2), fm, 0, 0, 0, 0, 0, 0, true)); const td = decal(tv, 2.0, 1.56); td.position.z = .045; tm.add(td); tm.position.set(-6.5, 5.3, BACK_Z + .06); R.g.add(tm);
    R.pendant = oilLantern(R, 6.1, 6.1, -.9);
  },

  // --- City loft: glass wall, concrete, steel mullions, linear pendant ---
  loft(R) {
    R.win = { shape: 'rect', x0: -8.5, x1: 8.5, y0: 1.0, y1: 8.7, view: { x0: -9.5, x1: 9.5, y0: .3, y1: 9.3 } };
    const ct = tiled('plaster', () => plasterTexture(0xf6f6f6, 3), 6, 5.4);
    const wall = surf(ct, .8, 0xa9a7a2), side = surf(ct, .8, 0xb4b2ad);
    shell(R, { wall, side, ceil: surf(ct, .85, 0x8f8d89), floor: woodMat('floorLight', 1 / 6, 1 / 6, 0xe6ddd0) });
    frame(R, steelM(0x141414), { t: .09, cols: 6, transom: .78, mt: .06, d: .14 });
    rug(R, 0xb4b6bc, 4.3);
    // Large potted plant
    const pg = new THREE.Group(); pg.add(mk(lathe([[0, 0], [.5, 0], [.62, .1], [.7, 1.1], [.64, 1.12], [.6, 1.0], [0, 1.0]], 32), mat(0x2c2c2e, .7, 0), 0, 0, 0, 0, 0, 0, true));
    const lm = [0x2f5a3a, 0x3d6e45, 0x27502f];
    for (let i = 0; i < 9; i++) { const a = i * 2.4, len = 1.9 + (i % 3) * .5, tilt = .25 + (i % 4) * .17;
      const st = mk(new THREE.CylinderGeometry(.025, .035, len, 6), mat(0x3a5a34, .8, 0), 0, 1.0 + len / 2, 0, 0, 0, 0, true); const pv = new THREE.Group(); pv.rotation.order = 'YXZ'; pv.rotation.set(tilt, a, 0); pv.add(st); st.position.set(0, len / 2, 0); pv.position.y = 1.0;
      const lf = mk(new THREE.SphereGeometry(.62, 14, 10), mat(lm[i % 3], .55, 0, { envMapIntensity: .3 }), 0, len + .35, 0, 0, 0, 0, true); lf.scale.set(1, 1.25, .06); lf.rotation.x = .5; pv.add(lf); pg.add(pv); }
    pg.position.set(-7.3, FLOOR_Y, BACK_Z + 1.5); R.g.add(pg);
    // Telescope on a tripod
    const tg = new THREE.Group(), tb = brassM(), bl = steelM();
    [0, 2.09, 4.19].forEach(a => tg.add(mk(new THREE.CylinderGeometry(.03, .04, 4.4, 8), woodMat('walnut', .1, 1), Math.cos(a) * .55, 2.15, Math.sin(a) * .55, Math.sin(a) * .25, 0, -Math.cos(a) * .25, true)));
    const tube = new THREE.Group(); tube.add(mk(new THREE.CylinderGeometry(.16, .13, 2.1, 20), bl, 0, 0, 0, 0, 0, Math.PI / 2, true)); tube.add(mk(new THREE.CylinderGeometry(.175, .175, .1, 20), tb, 1.05, 0, 0, 0, 0, Math.PI / 2)); tube.add(mk(new THREE.CylinderGeometry(.07, .07, .4, 12), tb, -1.2, 0, 0, 0, 0, Math.PI / 2));
    tube.position.y = 4.4; tube.rotation.set(0, 1.9, .38); tg.add(tube); tg.position.set(7.0, FLOOR_Y, BACK_Z + 1.6); R.g.add(tg);
    R.pendant = barLamp(R, 0, 7.05, .2, 5.2);
  },

  // --- Artist studio: white brick, arched steel window, easel, splattered floor ---
  studio(R) {
    R.win = { shape: 'arch', x0: -2.9, x1: 2.9, y0: 2.4, y1: 8.3 };
    const bt = tiled('brickWhite', () => brickTexture(0xe8e2d8, 0xd2ccc0, 7, .1), 3.15, 2.6);
    const wall = surf(bt, .9), side = surf(bt, .9, 0xe8e4de); R.mats.wall.push(wall, side); R.paint = true;
    shell(R, { wall, side, ceil: mat(0xdedad2, .95, 0), floor: surf(tiled('splat', () => splatTexture(0xb9b5ad, 3), 9, 9), .7, 0, { envMapIntensity: .15 }) });
    frame(R, steelM(0x1f2a26), { t: .1, cols: 4, rows: 3, mt: .05 }); sill(R, mat(0xd8d2c6, .8, 0), .3);
    // Easel with a canvas in progress
    const pv = canvas(384, 480), pc = pv.getContext('2d'); pc.fillStyle = '#f1ebdd'; pc.fillRect(0, 0, 384, 480);
    [['#e8a03a', 120, 150, 120], ['#3f7fbf', 260, 200, 100], ['#d9534a', 170, 320, 110], ['#4aa37a', 300, 380, 70], ['#2c3a52', 80, 400, 50]].forEach(b => { pc.globalAlpha = .82; pc.fillStyle = b[0]; pc.beginPath(); pc.ellipse(b[1], b[2], b[3], b[3] * .8, b[1] * .01, 0, 6.29); pc.fill(); });
    pc.globalAlpha = 1; pc.strokeStyle = '#1c1c1c'; pc.lineWidth = 5; pc.lineCap = 'round'; pc.beginPath(); pc.moveTo(60, 90); pc.bezierCurveTo(160, 40, 220, 260, 340, 120); pc.moveTo(70, 300); pc.bezierCurveTo(140, 250, 250, 460, 330, 300); pc.stroke();
    const eg = new THREE.Group(), ew = woodMat('oak', .1, 1);
    [[-.75, .12], [.75, -.12]].forEach(l => eg.add(mk(new THREE.BoxGeometry(.09, 5.6, .09), ew, l[0], 2.8, 0, -.1, 0, l[1], true))); eg.add(mk(new THREE.BoxGeometry(.09, 5.4, .09), ew, 0, 2.7, -.9, .3, 0, 0, true)); eg.add(mk(new THREE.BoxGeometry(2.3, .1, .22), ew, 0, 2.0, .2, 0, 0, 0, true));
    eg.add(mk(new THREE.BoxGeometry(2.2, 2.75, .08), mat(0xf1ebdd, .9, 0), 0, 3.45, .12, -.1, 0, 0, true)); const pa = decal(pv, 2.2, 2.75); pa.position.set(0, 3.45, .165); pa.rotation.x = -.1; eg.add(pa);
    eg.position.set(6.3, FLOOR_Y, BACK_Z + 1.5); eg.rotation.y = -.25; R.g.add(eg);
    // Canvases leaning on the wall
    [[-7.6, 2.6, 3.2, 0xefe9da, -.03], [-6.5, 2.0, 2.4, 0xb89a6a, .05], [-5.7, 1.5, 1.7, 0xe8a03a, -.02]].forEach((cn, i) => R.g.add(mk(new THREE.BoxGeometry(cn[1], cn[2], .08), mat(cn[3], .9, 0), cn[0], FLOOR_Y + cn[2] / 2, BACK_Z + .5 + i * .22, -.16, 0, cn[4], true)));
    // Shelf of paint jars and brushes
    const sh = shelf(R, -6.2, 5.9, woodMat('oak', .6, .2), 3.0);
    [0xd9534a, 0xe8b23a, 0x3f7fbf, 0x4aa37a, 0x8a5fb0].forEach((c, i) => { sh.add(mk(new THREE.CylinderGeometry(.13, .13, .3, 16), mat(c, .5, 0), -1.2 + i * .34, .2, 0, 0, 0, 0, true)); sh.add(mk(new THREE.CylinderGeometry(.135, .135, .05, 16), mat(0xe9e4da, .5, .3), -1.2 + i * .34, .37, 0)); });
    sh.add(mk(new THREE.CylinderGeometry(.16, .14, .38, 16), glaze(0x9db5a4, .35), .95, .24, 0, 0, 0, 0, true));
    for (let i = 0; i < 6; i++) { const a = i * 1.1; sh.add(mk(new THREE.CylinderGeometry(.012, .012, .62, 5), woodMat('oak', .1, 1), .95 + Math.cos(a) * .06, .62, Math.sin(a) * .06, Math.sin(a) * .2, 0, -Math.cos(a) * .2)); }
    R.pendant = bulbLamp(R, 6.2, 7.2, -.6, glaze(0xf4f1ea, .35, { side: THREE.DoubleSide }), { dome: true }); R.deskWood = 'oak';
  },

  // --- Sketch house: a room drawn on drafting paper — ink lines and colour hatching ---
  sketch(R) {
    R.win = { shape: 'round', x0: -2.6, x1: 2.6, y0: 2.6, y1: 7.8 };
    const W = 1728, H = 1037, cv = canvas(W, H), c = cv.getContext('2d'), sx = W / ROOM_W, sy = H / ROOM_H;
    let seed = 11; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    const X = x => (x + HALF) * sx, Y = y => H - (y - FLOOR_Y) * sy;
    c.fillStyle = '#dedcd7'; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(40,40,60,.1)'; c.lineWidth = 1; for (let x = 0; x < W; x += sx) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += sy) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    function hatch(x0, y0, x1, y1, color, ang, gap) {      // loose pencil hatching inside a rectangle
      c.save(); c.beginPath(); c.rect(X(x0), Y(y1), X(x1) - X(x0), Y(y0) - Y(y1)); c.clip(); c.strokeStyle = color; c.lineWidth = 3.6; c.globalAlpha = .95;
      const L = 900, dx = Math.cos(ang), dy = Math.sin(ang);
      for (let k = -L; k < L; k += gap || 9) { const ox = X((x0 + x1) / 2) - dy * k + (rnd() - .5) * 4, oy = Y((y0 + y1) / 2) + dx * k + (rnd() - .5) * 4; c.beginPath(); c.moveTo(ox - dx * L, oy - dy * L); c.lineTo(ox + dx * L, oy + dy * L); c.stroke(); }
      c.restore();
    }
    function line(x0, y0, x1, y1, w, a) { c.strokeStyle = 'rgba(20,20,24,' + (a || 1) + ')'; c.lineWidth = (w || 2) * 1.5; c.beginPath(); c.moveTo(X(x0), Y(y0)); c.lineTo(X(x1), Y(y1)); c.stroke(); }
    function circ(x, y, r, w, a) { c.strokeStyle = 'rgba(20,20,24,' + (a || 1) + ')'; c.lineWidth = (w || 1.5) * 1.5; c.beginPath(); c.arc(X(x), Y(y), r * sx, 0, 6.29); c.stroke(); }
    // Colour fields
    hatch(-8.2, 4.6, -5.6, 7.4, '#e8a03a', -.5); hatch(-6.6, 2.2, -4.4, 4.6, '#4f86c6', .9); hatch(-8.6, -.4, -6.9, 2.2, '#5a2a22', -.9, 7);
    hatch(4.2, 5.2, 6.4, 7.6, '#6aa84f', .6); hatch(5.6, 3.0, 8.3, 5.2, '#c85aa8', -.35); hatch(6.4, 7.0, 8.6, 8.4, '#e8a03a', .2, 11);
    hatch(3.4, .2, 4.3, 3.2, '#6aa84f', 1.57, 7); hatch(-4.2, 7.9, -1.2, 8.7, '#9a7ad0', -.15, 10); hatch(-3.9, .4, -3.2, 2.4, '#c8964a', 1.2, 7);
    c.fillStyle = '#15151a'; c.fillRect(X(6.9), Y(3.0), 1.1 * sx, 2.6 * sy);
    // Construction lines: verticals through the paper, ground line, section of a little tower-house on the left
    [-8.2, -5.6, -4.4, 3.4, 4.3, 6.4, 8.3].forEach(x => line(x, -1.4, x, 9.4, 1, .35)); [2.2, 4.6, 7.4].forEach(y => line(-9, y, 9, y, 1, .3));
    line(-9, -.4, 9, -.4, 3);
    line(-8.2, -.4, -7.9, 4.6, 2.5); line(-5.6, -.4, -5.9, 4.6, 2.5); line(-8.4, 4.6, -5.4, 4.6, 2.5); line(-8.0, 4.6, -8.0, 6.3, 2.5); line(-5.8, 4.6, -5.8, 6.3, 2.5);
    line(-8.3, 6.3, -5.5, 6.3, 2.5); line(-8.0, 6.3, -6.9, 7.6, 2.5); line(-5.8, 6.3, -6.9, 7.6, 2.5); line(-6.9, 7.6, -6.9, 8.3, 2);
    for (let i = 0; i < 9; i++) line(-7.6 + (i % 2) * .5, .1 + i * .48, -7.1 + (i % 2) * .5, .58 + i * .48, 1.5);   // stair
    [[-7.4, 5.0], [-6.4, 5.0]].forEach(p => { c.strokeStyle = '#15151a'; c.lineWidth = 2; c.strokeRect(X(p[0]), Y(p[1] + .8), .5 * sx, .8 * sy); });
    // Circles and arcs
    circ(0, 5.2, 3.1, 1.2, .5); circ(0, 5.2, 3.6, 1, .3); circ(-6.9, 7.2, 1.3, 1.2, .5); circ(7.4, 6.3, 1.5, 2); circ(7.4, 6.3, .5, 1.2, .6); circ(5.3, 1.0, .9, 3); circ(5.3, 1.0, .35, 2); circ(-4.9, 1.2, .6, 1.2, .6);
    // Dimension ticks + labels
    line(-8.2, -1.0, 8.3, -1.0, 1, .6); [-8.2, -5.6, 3.4, 6.4, 8.3].forEach(x => line(x, -1.12, x, -.88, 1.5, .8));
    c.fillStyle = '#15151a'; c.font = 'bold 30px Helvetica, Arial, sans-serif'; c.fillText('Chill Desk — House for One Desk', X(-8.6), Y(8.75)); c.font = '17px Helvetica, Arial, sans-serif';
    c.fillText('A–A  Axial section · 1:50', X(-8.6), Y(8.45)); c.fillText('lantern and optic', X(-8.6), Y(7.8)); c.fillText('round window ø 1040', X(3.7), Y(8.0)); c.fillText('reading stair', X(-5.3), Y(3.1)); c.fillText('CD-01', X(7.9), Y(8.9)); c.fillText('+2.10 desk datum', X(6.6), Y(2.35));
    const mural = canvasTex(cv); mural.wrapS = mural.wrapT = THREE.ClampToEdgeWrapping; mural.repeat.set(1 / ROOM_W, 1 / ROOM_H); mural.offset.set(.5, -FLOOR_Y / ROOM_H);
    const wall = new THREE.MeshStandardMaterial({ map: mural, roughness: 1, envMapIntensity: .02 });
    // Paper grid for the other surfaces
    const gt = tiled('paper', () => { const g = canvas(256, 256), x = g.getContext('2d'); x.fillStyle = '#eceae6'; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(40,40,60,.1)'; x.lineWidth = 1; for (let i = 0; i <= 256; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); } x.strokeStyle = 'rgba(40,40,60,.3)'; x.lineWidth = 2; x.strokeRect(0, 0, 256, 256); return canvasTex(g); }, 4, 4);
    const paper = surf(gt, 1, 0, { envMapIntensity: .02 });
    shell(R, { wall, side: paper, reveal: mat(0xf4f2ee, 1, 0), ceil: paper, floor: surf(gt, .95, 0xe2e0dc, { envMapIntensity: .02 }) });
    const ink = mat(0x15151a, .8, 0); frame(R, ink, { t: .08, cols: 1, mt: .04 });
    // Outlined props: a wire-frame cube stool and rolled drawings
    const wc = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.5, 1.5, 1.5)), new THREE.LineBasicMaterial({ color: 0x15151a })); wc.position.set(-7.2, FLOOR_Y + .76, BACK_Z + 1.4); wc.rotation.y = .4; R.g.add(wc);
    const bin = new THREE.Group(); bin.add(mk(new THREE.CylinderGeometry(.5, .42, 1.3, 20, 1, true), mat(0x15151a, .8, 0, { side: THREE.DoubleSide }), 0, .65, 0, 0, 0, 0, true));
    [0xf4f2ee, 0xe8a03a, 0xf4f2ee, 0x4f86c6, 0xf4f2ee].forEach((cl, i) => bin.add(mk(new THREE.CylinderGeometry(.09, .09, 2.3 + (i % 3) * .4, 12), mat(cl, .9, 0), Math.cos(i * 1.3) * .22, 1.3 + (i % 3) * .2, Math.sin(i * 1.3) * .22, Math.sin(i * 1.3) * .14, 0, -Math.cos(i * 1.3) * .14, true)));
    bin.position.set(7.2, FLOOR_Y, BACK_Z + 1.2); R.g.add(bin);
    // Wire pendant
    const px = 6.1, py = 6.7, pz = -.9, lm = new THREE.LineBasicMaterial({ color: 0x15151a });
    const cone = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.ConeGeometry(.7, .8, 8, 1, true)), lm); cone.position.set(px, py, pz); R.g.add(cone);
    const bm = lit(0x55524c); R.g.add(mk(new THREE.SphereGeometry(.13, 16, 12), bm, px, py - .25, pz)); cord(R, ink, px, py + .4, pz);
    R.pendant = { pos: new THREE.Vector3(px, py - .3, pz), color: 0xfff0d8, glow: 4.5, set(k) { bm.color.setRGB(.3 + .7 * k, .29 + .67 * k, .26 + .58 * k); } };
    R.deskWood = 'oak';
  },
};

Object.assign(BUILD, {
  // --- Washitsu: round window on a garden, shoji screens, tatami ---
  washitsu(R) {
    R.win = { shape: 'round', x0: -2.4, x1: 2.4, y0: 2.6, y1: 7.4 };
    const pl = tiled('plaster', () => plasterTexture(0xf6f6f6, 3), 6, 5.4), wall = surf(pl, .96, 0xcbc5b4), dw = woodMat('walnut', .15, 1.5, 0x6e645a);
    shell(R, { wall, side: surf(pl, .96, 0xbdb7a6), ceil: woodMat('floorLight', 1 / 6, 1 / 6, 0xa89c88), floor: surf(tiled('tatami', tatamiTexture, 3.6, 3.6), .95) });
    frame(R, woodMat('walnut', .5, .1, 0x8a7a68), { t: .12, cols: 1, mt: .05 });
    [-3.05, 3.05, -6.05, 6.05].forEach(x => R.g.add(mk(new THREE.BoxGeometry(.26, ROOM_H, .14), dw, x, (FLOOR_Y + CEIL_Y) / 2, BACK_Z + .07, 0, 0, 0, true)));
    R.g.add(mk(new THREE.BoxGeometry(ROOM_W, .3, .16), dw, 0, 8.05, BACK_Z + .08, 0, 0, 0, true)); R.g.add(mk(new THREE.BoxGeometry(ROOM_W, .22, .14), dw, 0, FLOOR_Y + .11, BACK_Z + .07));
    // Shoji screens either side
    const paper = mat(0xfbf6ea, .95, 0, { emissive: new THREE.Color(0xfff0d8), emissiveIntensity: .22 });
    [-4.55, 4.55].forEach(x => { const sg = new THREE.Group(), w = 2.7, h = 6.4; sg.add(mk(new THREE.PlaneGeometry(w, h), paper, 0, 0, 0));
      for (let i = 0; i <= 3; i++) sg.add(mk(new THREE.BoxGeometry(i % 3 ? .04 : .09, h, .05), dw, -w / 2 + i * w / 3, 0, .03, 0, 0, 0, true)); for (let j = 0; j <= 7; j++) sg.add(mk(new THREE.BoxGeometry(w, j % 7 ? .04 : .09, .05), dw, 0, -h / 2 + j * h / 7, .03));
      sg.position.set(x, 4.5, BACK_Z + .16); R.g.add(sg); });
    // Hanging scroll
    const sv = canvas(256, 640), c = sv.getContext('2d'); c.fillStyle = '#efe6d0'; c.fillRect(0, 0, 256, 640); c.fillStyle = '#6a7a5a'; c.fillRect(0, 0, 256, 50); c.fillRect(0, 590, 256, 50);
    c.strokeStyle = 'rgba(20,20,24,.85)'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.arc(128, 220, 72, .5, 6.4); c.stroke();
    c.lineWidth = 7; c.beginPath(); c.moveTo(30, 500); c.quadraticCurveTo(80, 400, 120, 470); c.quadraticCurveTo(160, 380, 226, 500); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(40, 540); c.lineTo(216, 540); c.stroke(); c.fillStyle = '#b8402e'; c.fillRect(190, 340, 26, 26);
    const sc = decal(sv, 1.3, 3.25); sc.position.set(-7.6, 5.0, BACK_Z + .2); R.g.add(sc); R.g.add(mk(new THREE.CylinderGeometry(.04, .04, 1.5, 8), dw, -7.6, 3.36, BACK_Z + .22, 0, 0, Math.PI / 2));
    // Ikebana on a low stand
    const ig = new THREE.Group(); ig.add(mk(rbox(1.5, .9, .9, .04, 2), woodMat('walnut', .4, .3), 0, .45, 0, 0, 0, 0, true)); ig.add(mk(lathe([[0, 0], [.2, 0], [.3, .2], [.2, .5], [.1, .58], [.13, .62]], 24), glaze(0x3f5560, .35), 0, .9, 0, 0, 0, 0, true));
    const br = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.4, 0), new THREE.Vector3(.2, 2.2, 0), new THREE.Vector3(-.3, 2.9, .1), new THREE.Vector3(.4, 3.6, 0), new THREE.Vector3(.1, 4.2, 0)]); ig.add(mk(new THREE.TubeGeometry(br, 24, .035, 6), mat(0x3a2a20, .9, 0), 0, 0, 0, 0, 0, 0, true));
    for (let i = 0; i < 16; i++) { const p = br.getPoint(.25 + i / 16 * .75); ig.add(mk(new THREE.SphereGeometry(.1, 8, 6), mat(i % 3 ? 0xf2b8c6 : 0xfbe6ea, .8, 0), p.x + Math.sin(i * 2.1) * .22, p.y + Math.cos(i * 1.7) * .12, p.z + Math.cos(i * 2.1) * .2, 0, 0, 0, true)); }
    ig.position.set(7.5, FLOOR_Y, BACK_Z + .8); R.g.add(ig);
    R.pendant = paperLantern(R, 5.9, 6.5, -.7);
  },

  // --- Old bookshop: walls of books, arched window, library ladder ---
  bookshop(R) {
    R.win = { shape: 'arch', x0: -2.3, x1: 2.3, y0: 2.5, y1: 7.7 };
    const wd = woodMat('walnut', .5, .2, 0xa89078), wall = surf(tiled('books', booksTexture, 7.2, 3.6), .8, 0, { envMapIntensity: .08 });
    shell(R, { wall, reveal: wd, side: surf(tiled('plaster', () => plasterTexture(0xf6f6f6, 3), 6, 5.4), .9, 0x2f4a3e), ceil: woodMat('floorDark', 1 / 6, 1 / 6, 0xb8a898), floor: woodMat('floorDark', 1 / 6, 1 / 6), trim: wd });
    frame(R, wd, { t: .16, cols: 2, rows: 2, mt: .06 }); sill(R, wd, .5);
    R.g.add(mk(new THREE.TorusGeometry(2.52, .14, 8, 40, Math.PI), wd, 0, 7.7 - 2.3, BACK_Z + .04)); [-2.52, 2.52].forEach(x => R.g.add(mk(new THREE.BoxGeometry(.28, 2.9, .1), wd, x, 3.95, BACK_Z + .04)));
    rug(R, 0xa84a3e);
    // Rolling ladder
    const lg = new THREE.Group(); [-.42, .42].forEach(x => lg.add(mk(new THREE.BoxGeometry(.09, 9.6, .12), wd, x, 4.8, 0, 0, 0, 0, true))); for (let i = 0; i < 11; i++) lg.add(mk(new THREE.CylinderGeometry(.04, .04, .84, 8), wd, 0, .7 + i * .82, 0, 0, 0, Math.PI / 2, true));
    lg.position.set(-6.3, FLOOR_Y, BACK_Z + 1.5); lg.rotation.x = -.14; R.g.add(lg); R.g.add(mk(new THREE.CylinderGeometry(.035, .035, ROOM_W, 8), brassM(), 0, 8.2, BACK_Z + .2, 0, 0, Math.PI / 2));
    // Stacks of books on the floor
    [[6.2, 7], [7.3, 4], [5.2, 3]].forEach((st, si) => { for (let i = 0; i < st[1]; i++) R.g.add(mk(rbox(1.0 - (i % 3) * .1, .2, 1.3, .02, 1), mat([0x6a2a22, 0x2f4a3e, 0xc9b68a, 0x2a3550, 0x8a5a2e][(i + si) % 5], .85, 0), st[0], FLOOR_Y + .1 + i * .2, BACK_Z + 1.2 + si * .5, 0, (i % 3 - 1) * .2 + si, 0, true)); });
    R.pendant = bulbLamp(R, 6.2, 6.9, -.8, glaze(0x1f4a36, .3, { side: THREE.DoubleSide }), { dome: true });
  },

  // --- Night train: panelled compartment, luggage rack, the landscape sliding by ---
  train(R) {
    R.win = { shape: 'rect', x0: -4.8, x1: 4.8, y0: 2.9, y1: 6.3 }; R.scroll = 70;
    const wall = woodMat('walnut', 1 / 6, 1 / 3, 0xd8c4b0); wall.envMapIntensity = .12; const B = brassM(), cream = mat(0xe9dfc8, .9, 0);
    shell(R, { wall, ceil: cream, floor: surf(tiled('plaster', () => plasterTexture(0xf6f6f6, 3), 6, 5.4), 1, 0x5a1f24) });
    R.g.add(mk(new THREE.PlaneGeometry(ROOM_W, CEIL_Y - 7.75), cream, 0, (CEIL_Y + 7.75) / 2, BACK_Z + .012)); R.g.add(mk(new THREE.BoxGeometry(ROOM_W, .1, .08), B, 0, 7.75, BACK_Z + .04));
    frame(R, B, { t: .16, d: .16 });
    const mould = woodMat('walnut', .3, .1, 0xa89078); [-7.0, 7.0].forEach(x => { [[2.6, .07, 0, 1.6], [2.6, .07, 0, -1.6], [.07, 3.2, 1.3, 0], [.07, 3.2, -1.3, 0]].forEach(b => R.g.add(mk(new THREE.BoxGeometry(b[0], b[1], .05), mould, x + b[2], 4.8 + b[3], BACK_Z + .03))); });
    // Luggage rack
    [BACK_Z + .25, BACK_Z + .75, BACK_Z + 1.25].forEach(z => R.g.add(mk(new THREE.CylinderGeometry(.03, .03, 10.4, 8), B, 0, 6.95, z, 0, 0, Math.PI / 2, true)));
    [-5, -1.7, 1.7, 5].forEach(x => R.g.add(mk(new THREE.TorusGeometry(.55, .028, 6, 16, Math.PI / 2), B, x, 6.95 - .55, BACK_Z + .7 - .55 + .55, 0, Math.PI / 2, 0)));
    R.g.add(mk(rbox(2.1, .75, .95, .08, 3), mat(0x7a4a2a, .6, 0), -2.9, 7.36, BACK_Z + .75, 0, 0, 0, true)); R.g.add(mk(new THREE.CylinderGeometry(.5, .5, .55, 24), mat(0x2f4a48, .7, 0), 2.4, 7.26, BACK_Z + .75, 0, 0, 0, true)); R.g.add(mk(rbox(1.5, .55, .9, .08, 3), mat(0x3a2a22, .6, 0), 4.0, 7.26, BACK_Z + .75, 0, .1, 0, true));
    curtains(R, mat(0x6a1f28, .98, 0, { side: THREE.DoubleSide }), { w: 1.1, len: 4.4 });
    // Seat backs at both sides
    [-1, 1].forEach(s => { const sg = new THREE.Group(), vel = mat(0x1f4a36, .98, 0); sg.add(mk(rbox(2.0, 5.2, 1.0, .3, 4), vel, 0, 2.6, 0, 0, 0, 0, true)); sg.add(mk(new THREE.BoxGeometry(1.7, .9, .05), mat(0xf4efe2, .95, 0), 0, 4.5, .51));
      for (let i = 0; i < 6; i++) sg.add(mk(new THREE.SphereGeometry(.05, 8, 6), B, -.5 + (i % 3) * .5, 2.6 + (i / 3 | 0) * .9, .5)); sg.position.set(s * 7.9, FLOOR_Y, BACK_Z + 1.0); R.g.add(sg); });
    R.pendant = bulbLamp(R, 6.0, 7.0, -.2, glaze(0xe9dfc8, .35, { side: THREE.DoubleSide }), { dome: true });
  },

  // --- Greenhouse: white iron glazing, terracotta, plants everywhere ---
  greenhouse(R) {
    R.win = { shape: 'rect', x0: -8.5, x1: 8.5, y0: 1.0, y1: 8.7, view: { x0: -9.5, x1: 9.5, y0: .3, y1: 9.3 } };
    const pl = tiled('plaster', () => plasterTexture(0xf6f6f6, 3), 6, 5.4), white = mat(0xf6f6f2, .5, .2);
    shell(R, { wall: surf(tiled('brick', () => brickTexture(0x9c5b45, 0xcbbfb0, 5), 3.15, 2.6), .92), side: surf(pl, .9, 0xdfe8dc), ceil: surf(pl, .9, 0xe8efe6), floor: surf(tiled('terra', () => tileTexture(0xb8683f, 0xa85a34), 1.6, 1.6), .7) });
    frame(R, white, { t: .1, cols: 8, transom: .72, mt: .055, d: .14 });
    for (let i = 0; i < 8; i++) R.g.add(mk(new THREE.TorusGeometry(1.06, .028, 6, 20, Math.PI), white, -7.44 + i * 2.125, 1.0 + 7.7 * .72, FZ, 0, 0, 0));
    bigPlant(R, -7.4, BACK_Z + 1.5, 1); bigPlant(R, 7.5, BACK_Z + 1.3, .8); bigPlant(R, -5.4, BACK_Z + .9, .55);
    hangingPot(R, -4.6, 6.6, BACK_Z + 1.1, 1); hangingPot(R, -1.4, 7.2, BACK_Z + .8, 2.3); hangingPot(R, 3.2, 6.9, BACK_Z + 1.0, 4.1);
    // Potting bench at the right with small pots
    const bench = new THREE.Group(); bench.add(mk(rbox(3.0, .12, 1.0, .03, 2), woodMat('oak', .6, .2), 0, 3.3, 0, 0, 0, 0, true)); [-1.3, 1.3].forEach(x => bench.add(mk(new THREE.BoxGeometry(.1, 3.3, .9), woodMat('oak', .1, 1), x, 1.65, 0, 0, 0, 0, true)));
    [-1, -.3, .4, 1.05].forEach((x, i) => { bench.add(mk(lathe([[0, 0], [.14, 0], [.2, .26], [.22, .28], [0, .24]], 16), mat(0xb8623a, .85, 0), x, 3.36, 0, 0, 0, 0, true)); const f = mk(new THREE.SphereGeometry(.2 + (i % 2) * .08, 10, 8), mat([0x4f8a4a, 0x6aa85a, 0x3f7a45, 0x7ab86a][i], .7, 0), x, 3.78 + (i % 2) * .1, 0, 0, 0, 0, true); f.scale.y = 1.2; bench.add(f); });
    bench.position.set(6.3, FLOOR_Y, BACK_Z + .9); R.g.add(bench);
    R.pendant = rattanLamp(R, 6.3, 6.9, -.2); R.deskWood = 'oak';
  },

  // --- Undersea cabin: riveted porthole, copper pipes, gauges ---
  undersea(R) {
    R.win = { shape: 'round', x0: -2.7, x1: 2.7, y0: 2.3, y1: 7.7 };
    const pt = tiled('panel', () => panelTexture(0x56647a, 9), 3, 3), wall = surf(pt, .5, 0x6fb0aa, { metalness: .5, envMapIntensity: .4 }), cu = mat(0xb9744a, .35, 1, { envMapIntensity: .9 }), B = brassM();
    shell(R, { wall, ceil: mat(0x16282c, .7, .3), floor: surf(tiled('grate', () => gratingTexture(0x343c48), 1.5, 1.5), .55, 0x7ab0a8, { metalness: .5, envMapIntensity: .35 }) });
    frame(R, B, { t: .36, d: .34 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; R.g.add(mk(new THREE.SphereGeometry(.09, 10, 8), B, Math.cos(a) * 3.0, 5 + Math.sin(a) * 3.0, BACK_Z + .03)); }
    [[8.3, .13], [8.65, .08], [1.25, .11]].forEach(p => R.g.add(mk(new THREE.CylinderGeometry(p[1], p[1], ROOM_W, 12), cu, 0, p[0], BACK_Z + .3, 0, 0, Math.PI / 2, true)));
    R.g.add(mk(new THREE.CylinderGeometry(.12, .12, 7.05, 12), cu, -5.3, 4.8, BACK_Z + .3, 0, 0, 0, true));
    const vw = new THREE.Group(); vw.add(mk(new THREE.TorusGeometry(.5, .06, 8, 28), mat(0xb8402e, .5, .4), 0, 0, 0)); for (let i = 0; i < 4; i++) vw.add(mk(new THREE.CylinderGeometry(.035, .035, 1, 6), mat(0xb8402e, .5, .4), 0, 0, 0, 0, 0, i * Math.PI / 4)); vw.add(mk(new THREE.CylinderGeometry(.09, .09, .3, 10), B, 0, 0, -.12, Math.PI / 2, 0, 0)); vw.position.set(-5.3, 4.4, BACK_Z + .62); R.g.add(vw);
    // Gauges
    [[5.4, 5.6, .62, .3], [6.8, 5.9, .45, .75], [6.5, 4.6, .5, .55]].forEach(gd => { const gv = canvas(128, 128), c = gv.getContext('2d'); c.fillStyle = '#efe6cc'; c.beginPath(); c.arc(64, 64, 62, 0, 6.29); c.fill(); c.strokeStyle = '#2a2420'; c.lineWidth = 3; for (let i = 0; i <= 10; i++) { const a = Math.PI * .75 + i / 10 * Math.PI * 1.5; c.beginPath(); c.moveTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); c.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); c.stroke(); }
      c.strokeStyle = '#b8402e'; c.lineWidth = 6; c.beginPath(); c.arc(64, 64, 51, Math.PI * 2.0, Math.PI * 2.25); c.stroke(); const na = Math.PI * .75 + gd[3] * Math.PI * 1.5; c.strokeStyle = '#1a1612'; c.lineWidth = 4; c.beginPath(); c.moveTo(64, 64); c.lineTo(64 + Math.cos(na) * 44, 64 + Math.sin(na) * 44); c.stroke(); c.fillStyle = '#1a1612'; c.beginPath(); c.arc(64, 64, 6, 0, 6.29); c.fill();
      const d = new THREE.Mesh(new THREE.CircleGeometry(gd[2], 32), new THREE.MeshStandardMaterial({ map: canvasTex(gv), roughness: .5 })); d.position.set(gd[0], gd[1], BACK_Z + .09); R.g.add(d); R.g.add(mk(new THREE.TorusGeometry(gd[2], .06, 8, 32), B, gd[0], gd[1], BACK_Z + .08)); });
    const pl = new THREE.PointLight(col(0x6fe0e0), .5, 14, 1.6); pl.position.set(0, 5, 1.5); R.g.add(pl);
    R.tick = function (t) { pl.intensity = .45 + Math.sin(t * 1.3) * .08 + Math.sin(t * 2.9) * .05; };   // light wavering through the water
    R.pendant = bulbLamp(R, 6.2, 7.3, -.6, mat(0x1a2a2c, .5, .6, { side: THREE.DoubleSide }), { dome: true });
  },

  // --- Wizard tower: stone, pointed window, floating candles, potions ---
  wizard(R) {
    R.win = { shape: 'gothic', x0: -2.3, x1: 2.3, y0: 2.4, y1: 8.3, spring: 5.5 };
    const st = tiled('stone', () => stoneTexture(0x6e6c84, 5), 4.2, 3.4), wall = surf(st, .95), dark = steelM(0x1c1826);
    shell(R, { wall, side: surf(st, .95, 0xe0dcec), ceil: mat(0x1c1826, .95, 0), floor: surf(tiled('flags', () => stoneTexture(0x5a546a, 9), 5, 5), .85) });
    frame(R, dark, { t: .13, cols: 2, rows: 3, mt: .06 }); sill(R, surf(st, .9, 0xd8d4e4), .4);
    rug(R, 0x7a56b0);
    // Floating candles
    const cds = []; let sd = 3; const r = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
    for (let i = 0; i < 11; i++) { const cg = new THREE.Group(), h = .5 + r() * .5; cg.add(mk(new THREE.CylinderGeometry(.07, .07, h, 10), mat(0xf2e8d0, .6, 0, { emissive: new THREE.Color(0xffa860), emissiveIntensity: .12 }), 0, 0, 0, 0, 0, 0, true));
      const fl = mk(new THREE.SphereGeometry(.05, 8, 8), lit(0xffd890), 0, h / 2 + .09, 0); fl.scale.y = 2; cg.add(fl); const gl = makeGlow(0xffa24a, 1.2, .45); gl.position.y = h / 2 + .1; cg.add(gl);
      const x = -7.5 + r() * 15; cg.position.set(Math.abs(x) < 2.8 ? x * 2.4 : x, 5.5 + r() * 1.9, BACK_Z + .7 + r() * 2.2); R.g.add(cg); cds.push({ g: cg, fl, gl, y: cg.position.y, ph: r() * 6.28 }); }
    R.tick = function (t) { cds.forEach(c => { c.g.position.y = c.y + Math.sin(t * .7 + c.ph) * .12; }); };
    // Star-chart tapestry
    const tv = canvas(384, 512), c = tv.getContext('2d'); c.fillStyle = '#1a1c44'; c.fillRect(0, 0, 384, 512); c.strokeStyle = '#d8b45a'; c.lineWidth = 5; c.strokeRect(12, 12, 360, 488); c.lineWidth = 1.5; c.beginPath(); c.arc(192, 256, 150, 0, 6.29); c.stroke(); c.beginPath(); c.arc(192, 256, 96, 0, 6.29); c.stroke();
    const stars = []; for (let i = 0; i < 26; i++) stars.push([40 + r() * 304, 50 + r() * 412]); c.fillStyle = '#f4dc9a'; stars.forEach((s2, i) => { c.beginPath(); c.arc(s2[0], s2[1], 2 + (i % 4), 0, 6.29); c.fill(); }); c.strokeStyle = 'rgba(244,220,154,.6)'; c.lineWidth = 1.5; for (let i = 0; i < 20; i += 4) { c.beginPath(); c.moveTo(stars[i][0], stars[i][1]); for (let k = 1; k < 4; k++) c.lineTo(stars[i + k][0], stars[i + k][1]); c.stroke(); }
    c.fillStyle = '#f4dc9a'; c.beginPath(); c.arc(192, 256, 22, 0, 6.29); c.fill(); c.fillStyle = '#1a1c44'; c.beginPath(); c.arc(202, 250, 19, 0, 6.29); c.fill();
    const tp = decal(tv, 2.4, 3.2); tp.position.set(-6.5, 4.6, BACK_Z + .08); R.g.add(tp); R.g.add(mk(new THREE.CylinderGeometry(.05, .05, 2.8, 8), brassM(), -6.5, 6.25, BACK_Z + .1, 0, 0, Math.PI / 2));
    // Potion shelf
    const sh = shelf(R, 6.4, 3.5, surf(st, .9, 0xb8b4c8), 2.9);
    [[0x5fe0a0, .3], [0xb070ff, .42], [0xff7ab0, .26], [0x6ab8ff, .36], [0xffc85a, .3]].forEach((p, i) => { const m = new THREE.MeshPhysicalMaterial({ color: p[0], roughness: .2, transparent: true, opacity: .92, emissive: new THREE.Color(p[0]).convertSRGBToLinear(), emissiveIntensity: .22 }); m.color.convertSRGBToLinear(); sh.add(mk(lathe([[0, 0], [.13, 0], [.16, .08], [.14, p[1]], [.05, p[1] + .08], [.05, p[1] + .2], [.07, p[1] + .22]], 16), m, -1.15 + i * .55, .05, 0, 0, 0, 0, true)); sh.add(mk(new THREE.CylinderGeometry(.05, .04, .08, 8), mat(0xb89a6a, .9, 0), -1.15 + i * .55, .32 + p[1], 0)); });
    R.pendant = { pos: new THREE.Vector3(0, 7.2, .2), color: 0xffc078, glow: 0, set(k) { cds.forEach(cd => { cd.fl.visible = k > .05; cd.gl.material.opacity = .45 * k; }); } };
  },

  // --- Cyberpunk flat: neon through the rain, hologram, LED strips ---
  cyber(R) {
    R.win = { shape: 'rect', x0: -4.6, x1: 4.6, y0: 2.8, y1: 7.0 };
    const pl = tiled('plaster', () => plasterTexture(0xf6f6f6, 3), 6, 5.4);
    shell(R, { wall: surf(pl, .7, 0x2c2a3a), side: surf(pl, .7, 0x242232), ceil: mat(0x12121c, .8, 0), floor: mat(0x101018, .32, .3, { envMapIntensity: .22 }) });
    frame(R, steelM(0x0c0c10), { t: .1, cols: 4, mt: .05 });
    const mg = lit(0xff4fd8), cy = lit(0x5ff2ff);
    R.g.add(mk(new THREE.BoxGeometry(ROOM_W, .06, .05), mg, 0, 8.3, BACK_Z + .04)); R.g.add(mk(new THREE.BoxGeometry(ROOM_W, .06, .05), cy, 0, FLOOR_Y + .08, BACK_Z + .04));
    [-1, 1].forEach(s => R.g.add(mk(new THREE.BoxGeometry(.05, .06, ROOM_D), s < 0 ? mg : cy, s * (HALF - .04), FLOOR_Y + .08, BACK_Z + ROOM_D / 2)));
    // Neon sign
    const nv = canvas(512, 384), c = nv.getContext('2d'); c.shadowBlur = 22; c.lineCap = 'round'; c.lineJoin = 'round';
    c.shadowColor = '#ff4fd8'; c.strokeStyle = '#ffd0f4'; c.lineWidth = 9; c.font = 'bold 150px "PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif'; c.textAlign = 'center'; c.strokeText('营业中', 256, 190);
    c.shadowColor = '#5ff2ff'; c.strokeStyle = '#d8fbff'; c.lineWidth = 7; c.beginPath(); c.moveTo(60, 250); c.lineTo(452, 250); c.stroke(); c.font = 'bold 64px Helvetica, Arial, sans-serif'; c.lineWidth = 4; c.strokeText('OPEN · 24H', 256, 330);
    const ns = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.55), new THREE.MeshBasicMaterial({ map: canvasTex(nv), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); ns.position.set(-6.7, 5.3, BACK_Z + .12); R.g.add(ns);
    R.g.add(mk(new THREE.PlaneGeometry(3.7, 2.8), mat(0x101018, .6, .3), -6.7, 5.3, BACK_Z + .05));
    const g1 = makeGlow(0xff4fd8, 6, .3); g1.position.set(-6.7, 5.3, BACK_Z + .4); R.g.add(g1);
    const l1 = new THREE.PointLight(col(0xff4fd8), .9, 11, 1.6); l1.position.set(-6.2, 5.3, BACK_Z + 1.4); R.g.add(l1);
    const l2 = new THREE.PointLight(col(0x5ff2ff), .7, 11, 1.6); l2.position.set(6.6, 4.6, BACK_Z + 1.6); R.g.add(l2);
    // Hologram panel
    const hv = canvas(384, 384), h = hv.getContext('2d'); h.strokeStyle = '#5ff2ff'; h.fillStyle = '#5ff2ff'; h.lineWidth = 3; h.strokeRect(8, 8, 368, 368); h.beginPath(); h.arc(120, 130, 70, 0, 6.29); h.stroke(); h.beginPath(); h.arc(120, 130, 46, .5, 4.6); h.stroke();
    for (let i = 0; i < 6; i++) h.fillRect(220, 70 + i * 24, 60 + ((i * 53) % 80), 8); h.strokeStyle = '#ff4fd8'; h.beginPath(); for (let x = 0; x <= 330; x += 10) { const y = 300 + Math.sin(x * .05) * 30 + Math.sin(x * .13) * 14; x ? h.lineTo(26 + x, y) : h.moveTo(26 + x, y); } h.stroke(); h.font = '22px monospace'; h.fillText('SYS // ONLINE', 26, 240);
    const holo = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map: canvasTex(hv), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); holo.position.set(6.5, 4.6, BACK_Z + 1.2); holo.rotation.y = -.35; R.g.add(holo);
    R.g.add(mk(new THREE.CylinderGeometry(.35, .4, .12, 20), steelM(0x1a1a22), 6.5, FLOOR_Y + .06, BACK_Z + 1.2)); R.g.add(mk(new THREE.CylinderGeometry(.26, .26, .02, 20), cy, 6.5, FLOOR_Y + .13, BACK_Z + 1.2));
    // Loose cables along the ceiling line
    for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(new THREE.Vector3(-HALF + u * ROOM_W, 8.75 - Math.sin(u * Math.PI * (2 + k)) * .18 - k * .12, BACK_Z + .15 + k * .06)); } R.g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .03, 5), mat(0x0c0c10, .7, 0))); }
    R.tick = function (t) { holo.position.y = 4.6 + Math.sin(t * .9) * .08; holo.material.opacity = .7 + Math.sin(t * 13) * .05; const f = Math.sin(t * 9) > .96 ? .4 : 1; ns.material.opacity = f; l1.intensity = .9 * f; };
    R.pendant = barLamp(R, 0, 7.05, .2, 5.2); R.pendant.color = 0xffd8f4;
  },
});

export function buildRoom(id) {
  const info = ROOM_LIST.find(r => r.id === id) || ROOM_LIST[0];
  const R = { id: info.id, info, g: new THREE.Group(), mats: { wall: [], curtain: [], rug: [] }, paint: false, deskWood: 'walnut', deskTint: 0xffffff, scroll: 0, tick: null, win: null, pendant: null };
  BUILD[info.id](R);
  // Remember each tintable material's own colour so wall paint can be applied and removed
  ['wall', 'curtain', 'rug'].forEach(k => R.mats[k].forEach(m => { m.userData.base = m.color.clone(); }));
  return R;
}

export function disposeRoom(R) {
  R.g.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    ms.forEach(m => { ['map', 'emissiveMap', 'roughnessMap'].forEach(k => { if (m[k] && !m[k]._shared) m[k].dispose(); }); m.dispose(); });
  });
}
