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
  const o = Object.assign({ w: 1024, h: 512, light: 0x7a5232, dark: 0x40261a, planks: 0, butt: true, seed: 7, grain: 1, rough: [.42, .72] }, opts);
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
