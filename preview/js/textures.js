// ============================================================
// PROCEDURAL TEXTURES — wood, plaster, floor, rug, glow sprites
// All generated on canvas at startup (no external image assets).
// ============================================================
/* global THREE */

// --- Small deterministic value-noise (seeded) ---
function mulberry(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function makeNoise(seed) {
  const rnd = mulberry(seed || 1);
  const N = 256, perm = new Uint8Array(N * 2), val = new Float32Array(N);
  for (let i = 0; i < N; i++) { perm[i] = i; val[i] = rnd(); }
  for (let i = N - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
  for (let i = 0; i < N; i++) perm[i + N] = perm[i];
  const sm = t => t * t * (3 - 2 * t);
  function n2(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const X = xi & 255, Y = yi & 255;
    const a = val[perm[X + perm[Y]]], b = val[perm[X + 1 + perm[Y]]];
    const c = val[perm[X + perm[Y + 1]]], d = val[perm[X + 1 + perm[Y + 1]]];
    const u = sm(xf), v = sm(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, oct) {
    let s = 0, amp = .5, f = 1;
    for (let o = 0; o < (oct || 4); o++) { s += n2(x * f, y * f) * amp; f *= 2; amp *= .5; }
    return s;
  }
  return { n2, fbm, rnd };
}

let maxAniso = 4;
export function setMaxAnisotropy(v) { maxAniso = v; }

function toTex(cv, repeatX, repeatY, srgb) {
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX || 1, repeatY || 1);
  t.anisotropy = maxAniso;
  if (srgb) t.encoding = THREE.sRGBEncoding;
  return t;
}

const hex = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const lerp = (a, b, t) => a + (b - a) * t;

// --- Wood: long grain along U, planks optional. Returns { map, roughnessMap } ---
export function woodTextures(opts) {
  const o = Object.assign({ w: 1024, h: 512, light: 0x7a5232, dark: 0x40261a, planks: 0, butt: true, round: 0, seed: 7, grain: 1, rough: [.42, .72] }, opts);
  const { n2, fbm, rnd } = makeNoise(o.seed);
  const cv = document.createElement('canvas'); cv.width = o.w; cv.height = o.h;
  const rc = document.createElement('canvas'); rc.width = o.w; rc.height = o.h;
  const ctx = cv.getContext('2d'), rtx = rc.getContext('2d');
  const img = ctx.createImageData(o.w, o.h), rimg = rtx.createImageData(o.w, o.h);
  const L = hex(o.light), D = hex(o.dark);
  const plankH = o.planks ? o.h / o.planks : o.h;
  const plankShift = [];
  for (let p = 0; p < (o.planks || 1) + 1; p++) plankShift.push({ off: rnd() * 500, tone: (rnd() - .5) * .18, seam: rnd() * o.w });
  for (let y = 0; y < o.h; y++) {
    const pi = Math.floor(y / plankH), ps = plankShift[pi];
    const py = (y % plankH) / plankH;
    for (let x = 0; x < o.w; x++) {
      const u = x / o.w, v = y / o.h;
      // Long fibres running along U: slow drift lengthwise, fine variation across the board
      const drift = fbm(u * 2.2 + ps.off, v * 3.5 + ps.off, 3);
      const vv = v + (drift - .5) * .035;                       // fibres wander slightly
      const streak = n2(u * 3 + ps.off, vv * 150 * o.grain) * .5 + n2(u * 7 + ps.off, vv * 420 * o.grain) * .3 + n2(u * 14, vv * 900) * .2;
      const cathedral = Math.sin((vv * 16 * o.grain + drift * 5 + ps.off) * 1.0) * .5 + .5;   // broad growth bands
      const pore = n2(u * 260, vv * 1400) > .78 ? -.1 : 0;       // short dark pores
      let t = .05 + streak * .95 + cathedral * .2 + (drift - .5) * .35 + pore + ps.tone;
      t = Math.max(0, Math.min(1, t));
      let r = lerp(D[0], L[0], t), g = lerp(D[1], L[1], t), b = lerp(D[2], L[2], t);
      let rough = lerp(o.rough[1], o.rough[0], t);
      if (o.round) { const sh = .5 + .62 * Math.sin(py * Math.PI); r *= sh; g *= sh; b *= sh; }   // log / half-round profile
      if (o.planks) {
        const edge = Math.min(py, 1 - py) * plankH;
        if (edge < 1.6) { r *= .45; g *= .45; b *= .45; rough = .95; }
        // butt joints
        const sx = (x + ps.seam) % o.w;
        if (o.butt && sx < 1.6) { r *= .55; g *= .55; b *= .55; rough = .95; }
      }
      const i = (y * o.w + x) * 4;
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
      const rv = Math.max(0, Math.min(255, rough * 255));
      rimg.data[i] = rv; rimg.data[i + 1] = rv; rimg.data[i + 2] = rv; rimg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0); rtx.putImageData(rimg, 0, 0);
  return { map: toTex(cv, 1, 1, true), roughnessMap: toTex(rc) };
}

// --- Plaster / limewash wall: soft mottled tone ---
export function plasterTexture(base, seed) {
  const S = 512, { fbm, n2 } = makeNoise(seed || 3);
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(S, S);
  const B = hex(base);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    // tileable-ish by sampling on a torus
    const a = x / S * Math.PI * 2, b = y / S * Math.PI * 2;
    const nx = Math.cos(a) * 1.6 + 10, ny = Math.sin(a) * 1.6 + 10, nz = Math.cos(b) * 1.6, nw = Math.sin(b) * 1.6;
    const m = fbm(nx + nz, ny + nw, 5) - .5;
    const sp = (n2(x * .9, y * .9) - .5) * .05;
    const k = 1 + m * .07 + sp;
    const i = (y * S + x) * 4;
    img.data[i] = B[0] * k; img.data[i + 1] = B[1] * k; img.data[i + 2] = B[2] * k; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return toTex(cv, 3, 2, true);
}

// --- Woven rug: radial wool with a border band ---
export function rugTexture() {
  const S = 1024, { n2 } = makeNoise(11);
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(S, S);
  const C0 = hex(0xb3a388), C1 = hex(0xc4b59a), C2 = hex(0x8a7a64);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x / S - .5, dy = y / S - .5, r = Math.sqrt(dx * dx + dy * dy) * 2;
    const weave = ((x >> 1) + (y >> 1)) & 1 ? 1.04 : .96;
    const fuzz = (1 + (n2(x * .35, y * .35) - .5) * .16) * (.92 + .08 * Math.sin(r * 170));   // braided rings
    let c = C0;
    if (r > .93) c = C2; else if (r > .9) c = C1; else if (r > .885) c = C2;
    const i = (y * S + x) * 4;
    img.data[i] = c[0] * weave * fuzz; img.data[i + 1] = c[1] * weave * fuzz; img.data[i + 2] = c[2] * weave * fuzz;
    img.data[i + 3] = r > 1 ? 0 : 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = toTex(cv, 1, 1, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// --- Soft radial glow sprite texture (shared) ---
let _glowTex = null;
export function glowTexture() {
  if (_glowTex) return _glowTex;
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(.18, 'rgba(255,255,255,.55)');
  g.addColorStop(.45, 'rgba(255,255,255,.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  _glowTex = new THREE.CanvasTexture(cv);
  return _glowTex;
}

// Additive glow sprite — fakes bloom around light sources cheaply
export function makeGlow(color, size, opacity) {
  const m = new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity: opacity === undefined ? .8 : opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const s = new THREE.Sprite(m);
  s.scale.setScalar(size);
  s.renderOrder = 10;
  s.raycast = function () {}; // never intercept drag/click picking
  return s;
}

// ------------------------------------------------------------
// Extra surface textures for the themed rooms (all tileable canvases)
// ------------------------------------------------------------
export function canvasTex(cv) { const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = maxAniso; return t; }
function cvs(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
const css = (c, k) => 'rgb(' + Math.round(Math.min(255, c[0] * k)) + ',' + Math.round(Math.min(255, c[1] * k)) + ',' + Math.round(Math.min(255, c[2] * k)) + ')';

// Running-bond brick. vary = per-brick tone variation
export function brickTexture(base, mortar, seed, vary) {
  const S = 512, cv = cvs(S), c = cv.getContext('2d'), r = mulberry(seed || 5), B = hex(base);
  c.fillStyle = css(hex(mortar), 1); c.fillRect(0, 0, S, S);
  const rows = 8, rh = S / rows, bw = S / 3, gap = 5;
  for (let j = 0; j < rows; j++) for (let i = -1; i < 3; i++) {
    const x = i * bw + (j % 2 ? bw / 2 : 0), k = 1 + (r() - .5) * (vary === undefined ? .3 : vary);
    c.fillStyle = css(B, k); c.fillRect(x + gap / 2, j * rh + gap / 2, bw - gap, rh - gap);
    c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x + gap / 2, j * rh + gap / 2, bw - gap, 3);
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x + gap / 2, (j + 1) * rh - gap / 2 - 3, bw - gap, 3);
    for (let d = 0; d < 14; d++) { c.fillStyle = 'rgba(0,0,0,' + (r() * .08).toFixed(3) + ')'; c.fillRect(x + r() * bw, j * rh + r() * rh, 2 + r() * 5, 1 + r() * 3); }
  }
  return canvasTex(cv);
}
// Brushed metal wall panel with seams and rivets
export function panelTexture(base, seed) {
  const S = 512, cv = cvs(S), c = cv.getContext('2d'), r = mulberry(seed || 9), B = hex(base);
  c.fillStyle = css(B, 1); c.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 2) { c.fillStyle = 'rgba(' + (r() > .5 ? '255,255,255' : '0,0,0') + ',' + (r() * .05).toFixed(3) + ')'; c.fillRect(0, y, S, 2); }
  c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 6; c.strokeRect(0, 0, S, S);
  c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 2; c.strokeRect(7, 7, S - 14, S - 14);
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.strokeRect(40, 40, S - 80, S - 80);
  [[22, 22], [S - 22, 22], [22, S - 22], [S - 22, S - 22], [S / 2, 22], [S / 2, S - 22]].forEach(p => {
    c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.arc(p[0] + 1, p[1] + 1.5, 6, 0, 6.29); c.fill();
    c.fillStyle = css(B, 1.35); c.beginPath(); c.arc(p[0], p[1], 5, 0, 6.29); c.fill();
  });
  return canvasTex(cv);
}
// Two-colour checker floor tile with grout
export function tileTexture(c1, c2) {
  const S = 512, cv = cvs(S), c = cv.getContext('2d'), h = S / 2;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const g = c.createLinearGradient(i * h, j * h, i * h + h, j * h + h), C = hex((i + j) % 2 ? c2 : c1);
    g.addColorStop(0, css(C, 1.06)); g.addColorStop(1, css(C, .92)); c.fillStyle = g; c.fillRect(i * h, j * h, h, h);
  }
  c.strokeStyle = 'rgba(60,50,40,.55)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(S, 0); c.moveTo(0, h); c.lineTo(S, h); c.moveTo(0, 0); c.lineTo(0, S); c.moveTo(h, 0); c.lineTo(h, S); c.stroke();
  return canvasTex(cv);
}
// Dark deck plating with a perforated grid
export function gratingTexture(base) {
  const S = 256, cv = cvs(S), c = cv.getContext('2d'), B = hex(base);
  c.fillStyle = css(B, 1); c.fillRect(0, 0, S, S);
  for (let y = 16; y < S; y += 32) for (let x = 16; x < S; x += 32) { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x - 9, y - 4, 18, 8); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x - 9, y + 4, 18, 1.5); }
  c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; c.strokeRect(0, 0, S, S);
  return canvasTex(cv);
}
// Studio floor: pale concrete with years of paint drips
export function splatTexture(base, seed) {
  const S = 1024, cv = cvs(S), c = cv.getContext('2d'), r = mulberry(seed || 3), B = hex(base);
  c.fillStyle = css(B, 1); c.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) { const x = r() * S, y = r() * S, rr = 40 + r() * 160, g = c.createRadialGradient(x, y, 0, x, y, rr), d = r() > .5; g.addColorStop(0, 'rgba(' + (d ? '0,0,0' : '255,255,255') + ',.06)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  const cols = ['#d9534a', '#e8b23a', '#3f7fbf', '#4aa37a', '#f2efe6', '#8a5fb0', '#e88a6a', '#2c3a52'];
  for (let i = 0; i < 46; i++) {
    const x = 60 + r() * (S - 120), y = 60 + r() * (S - 120), rr = 4 + r() * r() * 34; c.fillStyle = cols[(r() * cols.length) | 0]; c.globalAlpha = .55 + r() * .4;
    c.beginPath(); c.ellipse(x, y, rr, rr * (.6 + r() * .5), r() * 3, 0, 6.29); c.fill();
    for (let d = 0; d < 6; d++) { const a = r() * 6.28, dd = rr * (1.2 + r() * 2.2); c.beginPath(); c.arc(x + Math.cos(a) * dd, y + Math.sin(a) * dd, 1 + r() * rr * .22, 0, 6.29); c.fill(); }
  }
  c.globalAlpha = 1;
  return canvasTex(cv);
}
// Woven check for cabin curtains
export function plaidTexture(c1, c2) {
  const S = 128, cv = cvs(S), c = cv.getContext('2d');
  c.fillStyle = css(hex(c1), 1); c.fillRect(0, 0, S, S);
  c.fillStyle = 'rgba(' + hex(c2).join(',') + ',.55)'; c.fillRect(0, 0, S / 2, S); c.fillRect(0, 0, S, S / 2);
  c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(S * .72, 0, 4, S); c.fillRect(0, S * .72, S, 4);
  return canvasTex(cv);
}
