// ============================================================
// 2D BACKGROUND CANVAS — painted scenery for the view outside the window.
// Each scene is built once into cached layers (sky / drifting clouds / foreground);
// only light, cheap things are animated per frame (twinkle, aurora, snow, fireflies…).
// ============================================================

const bgCv = document.getElementById('bg');
const bgCx = bgCv.getContext('2d');
export let curBg = 'city';

// Crossfade: keep a snapshot of the outgoing scene and dissolve it over the new one
const snapCv = document.createElement('canvas');
let snapAlpha = 0, snapT = 0;
export function setCurBg(id) {
  if (id === curBg) return;
  if (bgCv.width > 0) {
    snapCv.width = bgCv.width; snapCv.height = bgCv.height;
    snapCv.getContext('2d').drawImage(bgCv, 0, 0);
    snapAlpha = 1; snapT = 0;
  }
  curBg = id;
}

// The canvas is the texture for the view outside the window (see scene.js),
// so it has a fixed resolution instead of following the viewport.
export const BG_W = 1280, BG_H = 768;
const W = BG_W, H = BG_H;
export function resizeBg() { if (bgCv.width !== W) { bgCv.width = W; bgCv.height = H; } }
resizeBg();

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')';
const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const frac = x => x - Math.floor(x);

function sky(cx, stops, y1) {
  const g = cx.createLinearGradient(0, 0, 0, y1 || H);
  stops.forEach(s => g.addColorStop(s[0], s[1]));
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
}
function band(cx, y0, y1, c, a0, a1, a2) {       // soft horizontal mist band
  const g = cx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, rgba(c, a0)); g.addColorStop(.5, rgba(c, a1)); g.addColorStop(1, rgba(c, a2 === undefined ? a0 : a2));
  cx.fillStyle = g; cx.fillRect(0, y0, W, y1 - y0);
}
function glow(cx, x, y, r, c, a, mid) {
  const g = cx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(c, a)); g.addColorStop(mid || .4, rgba(c, a * .35)); g.addColorStop(1, rgba(c, 0));
  cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2);
}
function screen(cx, fn) { cx.save(); cx.globalCompositeOperation = 'screen'; fn(); cx.restore(); }

function stars(cx, seed, n, maxY, tint) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = Math.pow(r(), 1.3) * maxY, s = r();
    const c = tint && r() > .6 ? tint[(r() * tint.length) | 0] : [255, 255, 255];
    cx.fillStyle = rgba(c, .25 + s * .6 * (1 - y / maxY * .7));
    cx.beginPath(); cx.arc(x, y, .4 + s * s * 1.3, 0, 6.29); cx.fill();
  }
}
function twinkles(seed, n, maxY) {
  const r = rng(seed), a = [];
  for (let i = 0; i < n; i++) a.push({ x: r() * W, y: r() * maxY, s: 1 + r() * 1.6, ph: r() * 6.28, sp: .6 + r() * 1.6, big: r() > .8 });
  return a;
}
function drawTwinkles(cx, list, t, c) {
  c = c || [255, 255, 255];
  list.forEach(s => {
    const a = .25 + .75 * Math.pow(.5 + .5 * Math.sin(t * s.sp + s.ph), 2);
    cx.fillStyle = rgba(c, a);
    cx.beginPath(); cx.arc(s.x, s.y, s.s, 0, 6.29); cx.fill();
    if (s.big) {                                  // four-point sparkle
      const l = s.s * 5 * a; cx.strokeStyle = rgba(c, a * .6); cx.lineWidth = 1;
      cx.beginPath(); cx.moveTo(s.x - l, s.y); cx.lineTo(s.x + l, s.y); cx.moveTo(s.x, s.y - l); cx.lineTo(s.x, s.y + l); cx.stroke();
    }
  });
}
function shootingStar(cx, t, period, c) {
  const n = Math.floor(t / period), ph = t % period;
  if (ph > .9) return;
  const p = ph / .9, sx = W * (.12 + .6 * frac(Math.sin(n * 12.9898) * 43758.5)), sy = H * (.04 + .22 * frac(Math.sin(n * 78.233) * 12345.6));
  const x1 = sx + p * 300, y1 = sy + p * 120, x0 = x1 - 150 * Math.min(1, p * 3), y0 = y1 - 60 * Math.min(1, p * 3);
  const g = cx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, rgba(c || [255, 255, 255], 0)); g.addColorStop(1, rgba(c || [255, 255, 255], (1 - p) * .9));
  cx.strokeStyle = g; cx.lineWidth = 2; cx.lineCap = 'round';
  cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke();
}
function moon(cx, x, y, r, c, halo) {
  screen(cx, () => { glow(cx, x, y, r * 9, halo || c, .22, .3); glow(cx, x, y, r * 3.2, halo || c, .5, .45); });
  const g = cx.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, rgba(c, 1));
  cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 6.29); cx.fill();
  cx.fillStyle = rgba([120, 110, 150], .1);
  [[.3, -.2, .22], [-.35, .25, .28], [.1, .45, .15], [-.2, -.4, .14]].forEach(k => { cx.beginPath(); cx.arc(x + k[0] * r, y + k[1] * r, k[2] * r, 0, 6.29); cx.fill(); });
}

// Soft cloud made of overlapping puffs: bumpy top, flatter base
function puff(cx, x, y, r, c, a) {
  const g = cx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(c, a)); g.addColorStop(.55, rgba(c, a * .5)); g.addColorStop(1, rgba(c, 0));
  cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2);
}
function cloud(cx, r, x, y, w, h, c, a, wrap) {
  const n = Math.max(8, Math.round(w / 16));
  for (let i = 0; i < n; i++) {
    const dx = (r() + r() + r()) / 1.5 - 1, px = x + dx * w * .5, py = y - r() * h * .6 * (1 - dx * dx), rr = h * (.45 + r() * .65) * (1 - Math.abs(dx) * .45);
    puff(cx, px, py, rr, c, a);
    if (wrap) { if (px - rr < 0) puff(cx, px + W, py, rr, c, a); if (px + rr > W) puff(cx, px - W, py, rr, c, a); }
  }
}

// Ridge line (array of y every 4px). sharp → pointed peaks
function ridge(seed, y, amp, freq, sharp) {
  const r = rng(seed), ph = [r() * 10, r() * 10, r() * 10, r() * 10, r() * 10], pts = [];
  for (let x = 0; x <= W; x += 4) {
    const u = x / W * freq * 6.283;
    let v = Math.sin(u + ph[0]) * .5 + Math.sin(u * 2.3 + ph[1]) * .26 + Math.sin(u * 5.1 + ph[2]) * .13 + Math.sin(u * 11.3 + ph[3]) * .06 + Math.sin(u * 23 + ph[4]) * .03;
    if (sharp) v = .6 - Math.abs(v) * 1.7;
    pts.push(y * H - v * amp * H);
  }
  return pts;
}
function fillRidge(cx, pts, fill) {
  cx.fillStyle = fill; cx.beginPath(); cx.moveTo(0, H);
  pts.forEach((y, i) => cx.lineTo(i * 4, y));
  cx.lineTo(W, H); cx.closePath(); cx.fill();
}
function vgrad(cx, y0, y1, c0, c1) { const g = cx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; }
function pine(cx, x, base, h, col, snow) {
  cx.fillStyle = col; cx.fillRect(x - h * .018, base - h * .12, h * .036, h * .14);
  for (let k = 0; k < 4; k++) {
    const yT = base - h + k * h * .2, yB = yT + h * .4, hf = h * (.09 + k * .07);
    cx.fillStyle = col; cx.beginPath(); cx.moveTo(x, yT); cx.lineTo(x - hf, yB); cx.lineTo(x + hf, yB); cx.closePath(); cx.fill();
    if (snow) { cx.fillStyle = snow; cx.beginPath(); cx.moveTo(x, yT); cx.lineTo(x - hf * .62, yT + (yB - yT) * .58); cx.lineTo(x - hf * .2, yT + (yB - yT) * .44); cx.lineTo(x + hf * .15, yT + (yB - yT) * .6); cx.lineTo(x + hf * .6, yT + (yB - yT) * .55); cx.closePath(); cx.fill(); }
  }
}
function pinesOn(cx, pts, seed, step, hMin, hMax, col, snow) {
  const r = rng(seed);
  for (let x = -20; x < W + 20; x += step * (.5 + r())) {
    const y = pts[Math.max(0, Math.min(pts.length - 1, Math.round(x / 4)))];
    pine(cx, x, y + 6, hMin + r() * (hMax - hMin), col, snow);
  }
}
// Skyline layer. Returns the lit windows so a few can blink.
function skyline(cx, seed, minH, maxH, col, wins, lit) {
  const r = rng(seed), out = [];
  let x = -10;
  while (x < W) {
    const bw = 26 + r() * 54, bh = H * (minH + Math.pow(r(), 1.6) * (maxH - minH)), top = H - bh;
    cx.fillStyle = col; cx.fillRect(x, top, bw, bh);
    const kind = r();
    if (kind > .8) cx.fillRect(x + bw * .2, top - bh * .08, bw * .6, bh * .08 + 1);          // stepped crown
    else if (kind > .66) cx.fillRect(x + bw * .48, top - bh * .16, 2, bh * .16);             // antenna
    else if (kind > .56) { cx.beginPath(); cx.moveTo(x, top); cx.lineTo(x + bw * .5, top - bw * .35); cx.lineTo(x + bw, top); cx.fill(); }
    if (wins) for (let wy = top + 8; wy < H - 6; wy += 11) for (let wx = x + 5; wx < x + bw - 6; wx += 9) {
      if (r() < lit) { const c = wins[(r() * wins.length) | 0], a = .45 + r() * .55; cx.fillStyle = rgba(c, a); cx.fillRect(wx, wy, 4, 6); if (r() > .9) out.push({ x: wx, y: wy, c, ph: r() * 6.28 }); }
    }
    x += bw + (r() > .7 ? r() * 8 : 0);
  }
  return out;
}
function palm(cx, bx, by, th, lean) {
  const tx = bx + lean * th, ty = by - th;
  cx.strokeStyle = '#3a2a3a'; cx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const t0 = i / 14, t1 = (i + 1) / 14;
    cx.lineWidth = th * (.05 - t0 * .026); cx.beginPath(); cx.moveTo(bx + lean * th * t0 * t0, by - th * t0); cx.lineTo(bx + lean * th * t1 * t1, by - th * t1); cx.stroke();
  }
  for (let f = 0; f < 9; f++) {
    const ang = -Math.PI * .5 + (f - 4) * .42, len = th * (.46 - Math.abs(f - 4) * .028);
    const ex = tx + Math.cos(ang) * len, ey = ty + Math.sin(ang) * len * .7 + len * .34, mx = tx + Math.cos(ang) * len * .55, my = ty + Math.sin(ang) * len * .75 - len * .08;
    cx.fillStyle = f % 2 ? '#2f4a48' : '#263e42';
    cx.beginPath(); cx.moveTo(tx, ty); cx.quadraticCurveTo(mx, my - len * .09, ex, ey); cx.quadraticCurveTo(mx, my + len * .13, tx, ty); cx.fill();
  }
}
function particles(seed, n) { const r = rng(seed), a = []; for (let i = 0; i < n; i++) a.push({ x: r(), y: r(), s: r(), ph: r() * 6.28, v: .4 + r() * .6 }); return a; }

// ------------------------------------------------------------
// Scenes: back(cx) → animBack(cx,t) → clouds(cx) [drifting] → front(cx) → anim(cx,t)
// ------------------------------------------------------------
const ST = {};   // per-scene state created while building
const SCENES = {
  // Twilight city: violet-to-peach sky, big soft moon, three hazy skylines
  city: {
    drift: 5,
    back(cx) {
      sky(cx, [[0, '#0a0f2e'], [.32, '#1c1f5e'], [.56, '#49307c'], [.74, '#a84f8c'], [.87, '#ee8a7c'], [1, '#ffc79c']]);
      stars(cx, 11, 260, H * .6, [[255, 220, 240], [200, 220, 255]]);
      moon(cx, W * .73, H * .2, H * .055, [255, 244, 220], [255, 214, 230]);
      ST.tw = twinkles(12, 34, H * .5);
    },
    animBack(cx, t) { drawTwinkles(cx, ST.tw, t); shootingStar(cx, t, 11); },
    clouds(cx) { const r = rng(13); for (let i = 0; i < 6; i++) cloud(cx, r, r() * W, H * (.46 + r() * .2), 220 + r() * 260, 26 + r() * 22, i % 2 ? [255, 170, 190] : [190, 150, 230], .3, true); },
    front(cx) {
      skyline(cx, 14, .2, .44, '#6b4691');
      band(cx, H * .55, H, [255, 150, 170], 0, .22, .3);
      skyline(cx, 15, .13, .34, '#3a2866', [[255, 210, 160], [255, 170, 200]], .16);
      band(cx, H * .7, H, [255, 140, 150], 0, .14, .22);
      ST.win = skyline(cx, 16, .07, .24, '#15102f', [[255, 214, 150], [255, 180, 205], [160, 232, 255], [255, 240, 200]], .42);
      screen(cx, () => band(cx, H * .8, H, [255, 120, 140], 0, .12, .3));
    },
    anim(cx, t) { ST.win.forEach(w => { if (Math.sin(t * .7 + w.ph) > .55) { cx.fillStyle = '#15102f'; cx.fillRect(w.x, w.y, 4, 6); } }); },
  },
  // Rainy night: out-of-focus city lights behind wet glass
  rain: {
    back(cx) {
      sky(cx, [[0, '#070d1c'], [.5, '#10243a'], [1, '#1d3f4e']]);
      const r = rng(21);
      skyline(cx, 22, .2, .5, '#0c1c2e');
      screen(cx, () => {
        const cols = [[255, 190, 110], [255, 130, 150], [110, 220, 230], [255, 240, 210], [170, 140, 255]];
        for (let i = 0; i < 80; i++) {
          const x = r() * W, y = H * (.42 + Math.pow(r(), .8) * .56), rr = 9 + r() * 38, c = cols[(r() * cols.length) | 0], a = .1 + r() * .22;
          const g = cx.createRadialGradient(x, y, 0, x, y, rr);
          g.addColorStop(0, rgba(c, a * .75)); g.addColorStop(.82, rgba(c, a)); g.addColorStop(.9, rgba(c, a * 1.25)); g.addColorStop(1, rgba(c, 0));
          cx.fillStyle = g; cx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
        }
      });
      band(cx, H * .3, H, [40, 90, 110], 0, .18, .32);
      ST.rain = particles(23, 110);
    },
    anim(cx, t) {
      cx.strokeStyle = 'rgba(190,225,245,.3)'; cx.lineWidth = 1.1; cx.beginPath();
      ST.rain.forEach(d => { const y = ((d.y + t * (.9 + d.v * .9)) % 1.1) * H - 30, x = (d.x * 1.1 * W - y * .12 + W) % (W * 1.1), l = 16 + d.s * 26; cx.moveTo(x, y); cx.lineTo(x - l * .12, y + l); });
      cx.stroke();
      const f = t % 17; if (f < .35) { cx.fillStyle = 'rgba(200,225,255,' + (.16 * Math.sin(f / .35 * 3.14) * (.6 + .4 * Math.sin(f * 60))).toFixed(3) + ')'; cx.fillRect(0, 0, W, H); }
    },
  },
  // Northern lights over misty pine ridges
  forest: {
    back(cx) {
      sky(cx, [[0, '#020818'], [.5, '#06223a'], [.8, '#0d3d48'], [1, '#14524e']]);
      stars(cx, 31, 380, H * .7, [[200, 255, 240], [220, 220, 255]]);
      ST.tw = twinkles(32, 26, H * .5);
      ST.strips = [[90, 255, 190], [80, 220, 255], [190, 120, 255]].map(c => { const s = document.createElement('canvas'); s.width = 1; s.height = 128; const x = s.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, rgba(c, 0)); g.addColorStop(.55, rgba(c, .16)); g.addColorStop(.9, rgba(c, .6)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.fillRect(0, 0, 1, 128); return s; });
    },
    animBack(cx, t) {
      drawTwinkles(cx, ST.tw, t);
      cx.save(); cx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) for (let i = 0; i < 64; i++) {
        const x = i / 64 * W, u = x * .004;
        const base = H * (.42 + k * .07) + Math.sin(u + t * .13 + k * 2) * 46 + Math.sin(u * 2.7 - t * .09 + k) * 20;
        const hh = H * .34 * (.55 + .45 * Math.sin(u * 1.7 + t * .21 + k * 2.2)) * (.8 + .2 * Math.sin(i * 1.3 + t * 1.1));
        cx.globalAlpha = (.5 + .5 * Math.sin(u * 3.1 + t * .3 + k * 1.3)) * (k === 2 ? .45 : .8);
        cx.drawImage(ST.strips[k], x, base - hh, W / 64 + 1, hh);
      }
      cx.restore();
    },
    front(cx) {
      const a = ridge(33, .64, .07, 1.3, true), b = ridge(34, .73, .05, 1.8), c = ridge(35, .82, .04, 2.2), d = ridge(36, .93, .03, 1.5);
      fillRidge(cx, a, '#14454d'); band(cx, H * .6, H * .78, [120, 220, 200], 0, .16, 0);
      fillRidge(cx, b, '#0c3038'); pinesOn(cx, b, 37, 16, 26, 52, '#0c3038'); band(cx, H * .7, H * .86, [110, 210, 200], 0, .13, 0);
      fillRidge(cx, c, '#071f26'); pinesOn(cx, c, 38, 22, 46, 90, '#071f26'); band(cx, H * .8, H * .95, [100, 200, 190], 0, .1, 0);
      fillRidge(cx, d, '#020e12'); pinesOn(cx, d, 39, 46, 110, 210, '#020e12');
      ST.fly = particles(40, 26);
    },
    anim(cx, t) {
      cx.save(); cx.globalCompositeOperation = 'lighter';
      ST.fly.forEach(p => { const x = (p.x + Math.sin(t * .2 * p.v + p.ph) * .04) * W, y = H * (.7 + p.y * .28 + Math.sin(t * .3 * p.v + p.ph * 2) * .02), a = Math.pow(.5 + .5 * Math.sin(t * 1.4 * p.v + p.ph), 3); glow(cx, x, y, 9, [210, 255, 150], a * .9, .25); });
      cx.restore();
    },
  },
  // Soft morning valley: pastel ridges fading into mist
  forestday: {
    drift: 7,
    back(cx) {
      sky(cx, [[0, '#7ecbf2'], [.45, '#bfe7f6'], [.72, '#fdf3da'], [1, '#ffe9c2']]);
      screen(cx, () => { glow(cx, W * .7, H * .24, H * .7, [255, 244, 200], .55, .35); glow(cx, W * .7, H * .24, H * .14, [255, 255, 240], 1, .5); });
    },
    clouds(cx) { const r = rng(41); for (let i = 0; i < 7; i++) cloud(cx, r, r() * W, H * (.14 + r() * .32), 200 + r() * 300, 30 + r() * 30, [255, 255, 255], .5, true); },
    front(cx) {
      const a = ridge(42, .58, .13, 1.1, true), b = ridge(43, .66, .08, 1.5, true), c = ridge(44, .74, .05, 1.9), d = ridge(45, .84, .04, 2.3), e = ridge(46, .94, .03, 1.4);
      fillRidge(cx, a, vgrad(cx, H * .4, H * .7, '#b5d6e6', '#d7ecec')); band(cx, H * .54, H * .72, [255, 255, 255], 0, .5, 0);
      fillRidge(cx, b, vgrad(cx, H * .55, H * .8, '#8cc5bd', '#bfe2d2')); band(cx, H * .64, H * .8, [255, 255, 250], 0, .42, 0);
      fillRidge(cx, c, '#63ab90'); pinesOn(cx, c, 47, 15, 24, 50, '#559c84'); band(cx, H * .74, H * .88, [255, 255, 240], 0, .3, 0);
      fillRidge(cx, d, '#3f8a6c'); pinesOn(cx, d, 48, 24, 50, 96, '#35795f'); band(cx, H * .84, H * .96, [250, 255, 230], 0, .18, 0);
      fillRidge(cx, e, '#276048'); pinesOn(cx, e, 49, 52, 120, 220, '#1f5440');
      ST.dust = particles(50, 36);
    },
    anim(cx, t) { cx.save(); cx.globalCompositeOperation = 'lighter'; ST.dust.forEach(p => { const x = ((p.x + t * .006 * p.v) % 1) * W, y = H * (.3 + p.y * .6 + Math.sin(t * .25 + p.ph) * .02); glow(cx, x, y, 3 + p.s * 5, [255, 250, 210], .25 + .25 * Math.sin(t * .8 + p.ph), .3); }); cx.restore(); },
  },
  // Pastel shore: low sun, glitter path, palms
  beach: {
    drift: 6,
    back(cx) {
      sky(cx, [[0, '#4fbfe6'], [.3, '#9adff0'], [.5, '#ffe6c6'], [.585, '#ffc9a6']], H * .585);
      screen(cx, () => { glow(cx, W * .5, H * .5, H * .6, [255, 226, 170], .6, .3); });
      cx.fillStyle = '#fffbe6'; cx.beginPath(); cx.arc(W * .5, H * .5, H * .045, 0, 6.29); cx.fill();
    },
    clouds(cx) { const r = rng(51); for (let i = 0; i < 6; i++) cloud(cx, r, r() * W, H * (.12 + r() * .3), 200 + r() * 280, 24 + r() * 26, i % 2 ? [255, 255, 255] : [255, 214, 214], .5, true); },
    front(cx) {
      cx.fillStyle = vgrad(cx, H * .58, H * .82, '#7fd3d8', '#2f9fb8'); cx.fillRect(0, H * .58, W, H * .24);
      const g = cx.createLinearGradient(0, H * .72, 0, H * .83); g.addColorStop(0, 'rgba(150,236,224,0)'); g.addColorStop(1, 'rgba(170,244,230,.85)'); cx.fillStyle = g; cx.fillRect(0, H * .72, W, H * .11);
      screen(cx, () => band(cx, H * .58, H * .64, [255, 230, 190], .55, .2, 0));
      cx.fillStyle = vgrad(cx, H * .82, H, '#fdebc8', '#f1cc96'); cx.beginPath(); cx.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) cx.lineTo(x, H * .825 + Math.sin(x * .008) * 6 + Math.sin(x * .021 + 1) * 3);
      cx.lineTo(W, H); cx.fill();
      palm(cx, W * .1, H * .9, H * .5, .18); palm(cx, W * .2, H * .93, H * .36, .1); palm(cx, W * .92, H * .92, H * .56, -.2);
    },
    anim(cx, t) {
      for (let i = 0; i < 26; i++) { const y = H * (.588 + i * .0086), w = W * (.012 + i * .004) * (.55 + .45 * Math.sin(t * 2.3 + i * 1.7)); cx.fillStyle = 'rgba(255,248,214,' + (.75 - i * .022).toFixed(3) + ')'; cx.fillRect(W * .5 - w / 2 + Math.sin(t * 1.1 + i) * 5, y, w, 2.2); }
      cx.strokeStyle = 'rgba(255,255,255,.3)'; cx.lineWidth = 1.4;
      for (let k = 0; k < 5; k++) { const y0 = H * (.62 + k * .04); cx.beginPath(); for (let x = 0; x <= W; x += 16) { const y = y0 + Math.sin(x * .012 + t * (.6 + k * .1) + k) * 2.5; x ? cx.lineTo(x, y) : cx.moveTo(x, y); } cx.stroke(); }
      const sh = Math.sin(t * .5) * 5; cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.lineWidth = 3; cx.beginPath();
      for (let x = 0; x <= W; x += 8) { const y = H * .822 + sh + Math.sin(x * .008) * 6 + Math.sin(x * .021 + 1) * 3 + Math.sin(x * .05 + t) * 1.5; x ? cx.lineTo(x, y) : cx.moveTo(x, y); } cx.stroke();
    },
  },
  // Sunset: magenta sky, sun sinking behind violet peaks, lake reflection
  sunset: {
    drift: 4,
    back(cx) {
      sky(cx, [[0, '#24175a'], [.28, '#5c2a86'], [.48, '#b93f84'], [.62, '#ff7560'], [.72, '#ffc06a']], H * .74);
      stars(cx, 61, 70, H * .25);
      screen(cx, () => glow(cx, W * .5, H * .66, H * .75, [255, 170, 110], .7, .3));
      const g = cx.createLinearGradient(0, H * .52, 0, H * .76); g.addColorStop(0, '#fff3c4'); g.addColorStop(1, '#ff9a5e');
      cx.fillStyle = g; cx.beginPath(); cx.arc(W * .5, H * .64, H * .1, 0, 6.29); cx.fill();
    },
    clouds(cx) { const r = rng(62); for (let i = 0; i < 8; i++) cloud(cx, r, r() * W, H * (.2 + r() * .32), 260 + r() * 320, 14 + r() * 16, i % 3 ? [255, 150, 140] : [255, 200, 130], .42, true); },
    front(cx) {
      const a = ridge(63, .7, .13, 1.2, true), b = ridge(64, .75, .08, 1.7, true), c = ridge(65, .8, .04, 2.1);
      fillRidge(cx, a, vgrad(cx, H * .5, H * .78, '#9a4590', '#c4587e')); band(cx, H * .66, H * .8, [255, 150, 120], 0, .3, 0);
      fillRidge(cx, b, '#5a2a70'); fillRidge(cx, c, '#33184a'); pinesOn(cx, c, 66, 18, 20, 46, '#33184a');
      // Lake: mirrored sky colours
      cx.fillStyle = vgrad(cx, H * .82, H, '#ff9a6e', '#4a2468'); cx.fillRect(0, H * .82, W, H * .18);
      screen(cx, () => { cx.save(); cx.translate(W * .5, H * .82); cx.scale(.55, 1); glow(cx, 0, 0, H * .26, [255, 220, 150], .8, .4); cx.restore(); });
      cx.fillStyle = '#33184a'; cx.fillRect(0, H * .815, W, 6);
    },
    anim(cx, t) {
      for (let i = 0; i < 22; i++) { const y = H * (.835 + i * .0075), w = W * (.03 + i * .009) * (.5 + .5 * Math.sin(t * 1.6 + i * 2.1)); cx.fillStyle = 'rgba(255,226,170,' + (.55 - i * .02).toFixed(3) + ')'; cx.fillRect(W * .5 - w / 2 + Math.sin(t * .8 + i * 1.3) * 8, y, w, 2); }
      cx.strokeStyle = 'rgba(60,24,80,.28)'; cx.lineWidth = 1.5; cx.beginPath();
      for (let k = 0; k < 9; k++) { const y = H * (.85 + k * .017), x0 = ((k * 137 + t * 9) % (W + 200)) - 100; cx.moveTo(x0, y); cx.lineTo(x0 + 90 + k * 12, y); }
      cx.stroke();
    },
  },
  // Deep space: nebula, ringed planet
  space: {
    back(cx) {
      cx.fillStyle = '#04020f'; cx.fillRect(0, 0, W, H);
      const r = rng(71);
      screen(cx, () => {
        glow(cx, W * .3, H * .45, H * .7, [176, 42, 150], .5, .45); glow(cx, W * .62, H * .6, H * .65, [30, 140, 190], .45, .45);
        glow(cx, W * .5, H * .25, H * .55, [90, 60, 220], .45, .4); glow(cx, W * .2, H * .8, H * .4, [255, 140, 90], .22, .4);
        for (let i = 0; i < 90; i++) { const u = r(), x = W * (u * 1.2 - .1), y = H * (.85 - u * .7) + (r() - .5) * H * .22; puff(cx, x, y, 30 + r() * 70, [[255, 170, 220], [150, 200, 255], [200, 160, 255]][i % 3], .05 + r() * .06); }
      });
      stars(cx, 72, 700, H, [[255, 210, 230], [190, 220, 255], [255, 240, 200]]);
      // Planet
      const px = W * .76, py = H * .32, pr = H * .11;
      screen(cx, () => glow(cx, px, py, pr * 2.6, [255, 170, 210], .25, .5));
      cx.save(); cx.beginPath(); cx.arc(px, py, pr, 0, 6.29); cx.clip();
      const g = cx.createLinearGradient(px - pr, py - pr, px + pr, py + pr); g.addColorStop(0, '#ffd9c2'); g.addColorStop(.5, '#f08fb0'); g.addColorStop(1, '#5a3a9a'); cx.fillStyle = g; cx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      cx.translate(px, py); cx.rotate(-.35);
      for (let i = -6; i < 7; i++) { cx.fillStyle = i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(90,40,120,.12)'; cx.fillRect(-pr, i * pr * .16 + Math.sin(i) * 3, pr * 2, pr * .09); }
      cx.rotate(.35); const sh = cx.createRadialGradient(-pr * .45, -pr * .45, pr * .3, 0, 0, pr * 1.15); sh.addColorStop(0, 'rgba(10,4,30,0)'); sh.addColorStop(1, 'rgba(10,4,30,.75)'); cx.fillStyle = sh; cx.fillRect(-pr, -pr, pr * 2, pr * 2);
      cx.restore();
      cx.save(); cx.translate(px, py); cx.rotate(-.35); cx.scale(1, .26);
      [[1.55, 'rgba(255,220,230,.55)', 9], [1.8, 'rgba(200,180,255,.4)', 5], [2.0, 'rgba(255,200,170,.25)', 3]].forEach(k => { cx.strokeStyle = k[1]; cx.lineWidth = k[2]; cx.beginPath(); cx.arc(0, 0, pr * k[0], -.08, Math.PI + .08); cx.stroke(); });
      cx.restore();
      ST.tw = twinkles(73, 46, H);
    },
    anim(cx, t) { drawTwinkles(cx, ST.tw, t, [235, 225, 255]); shootingStar(cx, t, 8, [255, 230, 250]); shootingStar(cx, t + 3.3, 13, [200, 230, 255]); },
  },
  // Dawn: lavender hills in peach mist, the last stars fading
  morning: {
    drift: 5,
    back(cx) {
      sky(cx, [[0, '#34367a'], [.28, '#7f66ae'], [.5, '#f0a3b8'], [.66, '#ffd3a2'], [.76, '#fff1cc']], H * .78);
      stars(cx, 81, 60, H * .22);
      screen(cx, () => { glow(cx, W * .42, H * .7, H * .8, [255, 214, 160], .75, .3); glow(cx, W * .42, H * .7, H * .16, [255, 252, 230], 1, .5); });
    },
    clouds(cx) { const r = rng(82); for (let i = 0; i < 8; i++) cloud(cx, r, r() * W, H * (.16 + r() * .34), 240 + r() * 300, 16 + r() * 20, i % 2 ? [255, 190, 190] : [210, 180, 240], .45, true); },
    front(cx) {
      const a = ridge(83, .7, .1, 1.1, true), b = ridge(84, .75, .07, 1.6), c = ridge(85, .82, .05, 2), d = ridge(86, .93, .03, 1.4);
      fillRidge(cx, a, vgrad(cx, H * .55, H * .8, '#c3a4d2', '#f1c3c8')); band(cx, H * .66, H * .82, [255, 226, 200], 0, .55, 0);
      fillRidge(cx, b, vgrad(cx, H * .65, H * .9, '#957ebb', '#d3a8c4')); band(cx, H * .74, H * .88, [255, 220, 200], 0, .42, 0);
      fillRidge(cx, c, '#65588f'); pinesOn(cx, c, 87, 20, 34, 70, '#5a4e86'); band(cx, H * .82, H * .96, [255, 210, 200], 0, .28, 0);
      fillRidge(cx, d, '#35305e'); pinesOn(cx, d, 88, 50, 110, 200, '#2c2852');
      ST.dust = particles(89, 24);
    },
    anim(cx, t) { cx.save(); cx.globalCompositeOperation = 'lighter'; ST.dust.forEach(p => { const x = ((p.x + t * .005 * p.v) % 1) * W, y = H * (.4 + p.y * .5 + Math.sin(t * .22 + p.ph) * .02); glow(cx, x, y, 3 + p.s * 5, [255, 230, 200], .2 + .2 * Math.sin(t * .7 + p.ph), .3); }); cx.restore(); },
  },
  // Snowy night: moonlit hills, a lit cabin, falling snow
  snow: {
    back(cx) {
      sky(cx, [[0, '#0b1232'], [.4, '#222a60'], [.66, '#4d4c8a'], [.8, '#9484b0']], H * .82);
      stars(cx, 91, 240, H * .6, [[210, 225, 255]]);
      moon(cx, W * .27, H * .2, H * .05, [240, 244, 255], [190, 205, 255]);
      ST.tw = twinkles(92, 26, H * .45);
    },
    animBack(cx, t) { drawTwinkles(cx, ST.tw, t, [230, 238, 255]); },
    front(cx) {
      const a = ridge(93, .68, .1, 1.1, true), b = ridge(94, .76, .05, 1.5), c = ridge(95, .85, .04, 1.9), d = ridge(96, .95, .025, 1.3);
      fillRidge(cx, a, vgrad(cx, H * .5, H * .8, '#7f8cc4', '#a9a6cf')); band(cx, H * .66, H * .8, [210, 215, 255], 0, .3, 0);
      fillRidge(cx, b, vgrad(cx, H * .7, H * .9, '#a9b7e2', '#8f9bcf')); pinesOn(cx, b, 97, 20, 26, 54, '#27325e', 'rgba(232,238,255,.9)');
      fillRidge(cx, c, vgrad(cx, H * .8, H, '#dbe3fa', '#b3bfe6'));
      // Cabin with a lit window
      const hx0 = W * .62, hy = c[Math.round(hx0 / 4)] + 6, s = 1.5;
      screen(cx, () => glow(cx, hx0 + 22 * s, hy - 16 * s, 130, [255, 190, 110], .5, .3));
      cx.fillStyle = '#2b2440'; cx.fillRect(hx0, hy - 28 * s, 54 * s, 28 * s);
      cx.fillStyle = '#eef2ff'; cx.beginPath(); cx.moveTo(hx0 - 6 * s, hy - 27 * s); cx.lineTo(hx0 + 27 * s, hy - 50 * s); cx.lineTo(hx0 + 60 * s, hy - 27 * s); cx.closePath(); cx.fill();
      cx.fillStyle = '#2b2440'; cx.fillRect(hx0 + 38 * s, hy - 50 * s, 7 * s, 14 * s); cx.fillStyle = '#eef2ff'; cx.fillRect(hx0 + 37 * s, hy - 52 * s, 9 * s, 3 * s);
      cx.fillStyle = '#ffd58a'; cx.fillRect(hx0 + 9 * s, hy - 21 * s, 11 * s, 11 * s); cx.fillRect(hx0 + 32 * s, hy - 21 * s, 11 * s, 11 * s);
      cx.fillStyle = '#2b2440'; cx.fillRect(hx0 + 14 * s, hy - 21 * s, 1.5, 11 * s); cx.fillRect(hx0 + 37 * s, hy - 21 * s, 1.5, 11 * s);
      ST.smoke = [hx0 + 41.5 * s, hy - 54 * s];
      pinesOn(cx, c, 98, 70, 70, 130, '#1b2548', 'rgba(240,244,255,.95)');
      fillRidge(cx, d, vgrad(cx, H * .9, H, '#f4f7ff', '#d5def5'));
      ST.flakes = particles(99, 130);
    },
    anim(cx, t, moving) {
      if (!moving) for (let i = 0; i < 6; i++) { const p = ((t * .12 + i / 6) % 1); puff(cx, ST.smoke[0] + p * 34 + Math.sin(p * 6 + i) * 5, ST.smoke[1] - p * 70, 7 + p * 22, [225, 228, 250], .3 * (1 - p)); }
      cx.fillStyle = 'rgba(255,255,255,.85)'; cx.beginPath();
      ST.flakes.forEach(f => { const y = ((f.y + t * (.035 + f.s * .05)) % 1.05) * H - 10, x = ((f.x + Math.sin(t * .5 * f.v + f.ph) * .015 + t * .006) % 1) * W, r = .9 + f.s * 2.4; cx.moveTo(x + r, y); cx.arc(x, y, r, 0, 6.29); });
      cx.fill();
    },
  },
};

// Underwater: light shafts, drifting whale, fish schools, jellyfish, bubbles
SCENES.ocean = {
  back(cx) {
    sky(cx, [[0, '#1b86a8'], [.3, '#0c5878'], [.65, '#053450'], [1, '#021a2c']]);
    screen(cx, () => { const r = rng(101); for (let i = 0; i < 9; i++) { const x = W * (.05 + r() * .9), w0 = 20 + r() * 50, w1 = w0 * 3.5, lean = -120 + r() * 60; const g = cx.createLinearGradient(0, 0, 0, H * .85); g.addColorStop(0, 'rgba(170,240,255,' + (.14 + r() * .12).toFixed(3) + ')'); g.addColorStop(1, 'rgba(170,240,255,0)'); cx.fillStyle = g; cx.beginPath(); cx.moveTo(x, 0); cx.lineTo(x + w0, 0); cx.lineTo(x + lean + w1, H * .85); cx.lineTo(x + lean, H * .85); cx.fill(); } glow(cx, W * .5, -H * .1, H * .8, [160, 240, 255], .35, .4); });
    const r2 = rng(102); for (let i = 0; i < 160; i++) { cx.fillStyle = 'rgba(200,245,255,' + (r2() * .25).toFixed(3) + ')'; cx.fillRect(r2() * W, r2() * H, 1.5, 1.5); }
  },
  animBack(cx, t) {            // a whale, far off
    const x = ((t * 9) % (W + 700)) - 350, y = H * .3 + Math.sin(t * .2) * 20; cx.save(); cx.translate(x, y); cx.fillStyle = 'rgba(3,40,62,.55)';
    cx.beginPath(); cx.ellipse(0, 0, 150, 40, 0, 0, 6.29); cx.fill(); cx.beginPath(); cx.moveTo(-130, 0); cx.quadraticCurveTo(-210, -6, -250, -42 + Math.sin(t) * 8); cx.quadraticCurveTo(-232, 0, -250, 40 + Math.sin(t) * 8); cx.quadraticCurveTo(-200, 12, -130, 8); cx.fill();
    cx.beginPath(); cx.moveTo(30, 30); cx.quadraticCurveTo(10, 80, -30, 86); cx.quadraticCurveTo(0, 50, -10, 30); cx.fill(); cx.restore();
  },
  front(cx) {
    const a = ridge(103, .86, .05, 1.4), b = ridge(104, .94, .035, 2.1), r = rng(105);
    fillRidge(cx, a, '#06384c'); band(cx, H * .78, H * .96, [40, 150, 170], 0, .18, 0);
    for (let i = 0; i < 26; i++) { const x = r() * W, base = a[Math.round(x / 4)] + 10, h = 60 + r() * 150; cx.strokeStyle = i % 2 ? '#0a5a4c' : '#0c4a58'; cx.lineWidth = 5 + r() * 6; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(x, base); cx.bezierCurveTo(x + 24, base - h * .35, x - 24, base - h * .7, x + 8, base - h); cx.stroke(); }
    fillRidge(cx, b, '#03202e');
    const cc = [[214, 96, 120], [232, 150, 90], [120, 200, 190], [170, 120, 210]];
    for (let i = 0; i < 16; i++) { const x = r() * W, base = b[Math.round(x / 4)] + 8, c = cc[i % 4], n = 4 + (r() * 4 | 0); for (let k = 0; k < n; k++) { const a2 = -Math.PI / 2 + (k - (n - 1) / 2) * .38, l = 26 + r() * 44; cx.strokeStyle = rgba(c, .75); cx.lineWidth = 7; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(x, base); cx.lineTo(x + Math.cos(a2) * l, base + Math.sin(a2) * l); cx.stroke(); cx.fillStyle = rgba(c, .9); cx.beginPath(); cx.arc(x + Math.cos(a2) * l, base + Math.sin(a2) * l, 6, 0, 6.29); cx.fill(); } }
    ST.fish = particles(106, 34); ST.bub = particles(107, 46);
  },
  anim(cx, t) {
    ST.fish.forEach((f, i) => { const sch = i % 3, dir = sch === 1 ? -1 : 1, sp = 26 + sch * 14; let x = ((f.x * 420 + t * sp) % (W + 500)) - 250; if (dir < 0) x = W - x; const y = H * (.26 + sch * .17) + (f.y - .5) * 110 + Math.sin(t * 1.5 + f.ph) * 6, s = 7 + f.s * 7; cx.fillStyle = sch === 0 ? 'rgba(255,196,120,.9)' : sch === 1 ? 'rgba(190,240,255,.85)' : 'rgba(255,150,170,.85)'; cx.beginPath(); cx.ellipse(x, y, s, s * .42, 0, 0, 6.29); cx.fill(); cx.beginPath(); cx.moveTo(x - dir * s * .8, y); cx.lineTo(x - dir * s * 1.7, y - s * .5); cx.lineTo(x - dir * s * 1.7, y + s * .5); cx.fill(); });
    [[.2, .5, [255, 170, 220]], [.82, .38, [170, 200, 255]]].forEach((j, i) => { const x = W * j[0] + Math.sin(t * .3 + i) * 30, pu = Math.sin(t * 1.6 + i * 2), y = H * j[1] + Math.sin(t * .4 + i * 3) * 24 - pu * 4, rr = 30 + pu * 3; cx.save(); cx.globalCompositeOperation = 'lighter'; glow(cx, x, y, 80, j[2], .3, .4); cx.restore(); cx.fillStyle = rgba(j[2], .6); cx.beginPath(); cx.ellipse(x, y, rr, rr * .7, 0, Math.PI, 0); cx.fill(); cx.strokeStyle = rgba(j[2], .5); cx.lineWidth = 2; for (let k = -2; k <= 2; k++) { cx.beginPath(); cx.moveTo(x + k * 9, y); cx.bezierCurveTo(x + k * 9 + Math.sin(t * 2 + k) * 8, y + 26, x + k * 9 - Math.sin(t * 2 + k) * 8, y + 52, x + k * 11, y + 74 + pu * 6); cx.stroke(); } });
    cx.strokeStyle = 'rgba(210,248,255,.55)'; cx.lineWidth = 1.3; ST.bub.forEach(b => { const y = H - ((b.y + t * (.03 + b.s * .05)) % 1) * H, x = b.x * W + Math.sin(t * 1.2 + b.ph) * 8, r = 2 + b.s * 5; cx.beginPath(); cx.arc(x, y, r, 0, 6.29); cx.stroke(); });
  },
};
// Neon megacity in the rain
SCENES.neon = {
  animFixed: true,
  back(cx) {
    sky(cx, [[0, '#07051a'], [.4, '#1c0c3a'], [.72, '#4a1560'], [1, '#12304a']]);
    screen(cx, () => { glow(cx, W * .3, H * .8, H * .7, [255, 60, 200], .4, .4); glow(cx, W * .75, H * .75, H * .6, [40, 220, 255], .35, .4); });
    skyline(cx, 111, .35, .8, '#160d30');
    band(cx, H * .3, H, [255, 70, 200], 0, .1, .2);
  },
  front(cx) {
    skyline(cx, 112, .2, .58, '#100a26', [[90, 240, 255], [255, 90, 220], [255, 200, 120]], .2);
    screen(cx, () => band(cx, H * .5, H, [60, 220, 255], 0, .12, .2));
    ST.win = skyline(cx, 113, .1, .4, '#07051a', [[90, 240, 255], [255, 90, 220], [255, 220, 150], [170, 120, 255]], .34);
    const r = rng(114), cols = [[255, 70, 210], [70, 235, 255], [255, 210, 90], [150, 110, 255]]; ST.signs = [];
    for (let i = 0; i < 9; i++) { const x = 40 + i * (W - 80) / 9 + r() * 60, w = 22 + r() * 16, h = 110 + r() * 170, y = H * (.34 + r() * .3), c = cols[i % 4]; ST.signs.push({ x, y, w, h, c, ph: r() * 6 });
      cx.fillStyle = 'rgba(6,4,16,.9)'; cx.fillRect(x - 4, y - 4, w + 8, h + 8); cx.strokeStyle = rgba(c, 1); cx.lineWidth = 3; cx.strokeRect(x, y, w, h);
      for (let k = 0; k < Math.floor(h / 26); k++) { cx.fillStyle = rgba(c, .95); const gy = y + 8 + k * 26; if (r() > .5) { cx.fillRect(x + 5, gy, w - 10, 4); cx.fillRect(x + w / 2 - 2, gy, 4, 16); } else { cx.fillRect(x + 5, gy, 4, 16); cx.fillRect(x + w - 9, gy, 4, 16); cx.fillRect(x + 5, gy + 6, w - 10, 4); } }
      screen(cx, () => glow(cx, x + w / 2, y + h / 2, h * .9, c, .28, .35)); }
    cx.strokeStyle = 'rgba(255,90,220,.9)'; cx.lineWidth = 4; cx.beginPath(); cx.arc(W * .62, H * .3, 46, 0, 6.29); cx.stroke(); cx.strokeStyle = 'rgba(90,240,255,.9)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(W * .62, H * .3, 34, .4, 5.2); cx.stroke(); screen(cx, () => glow(cx, W * .62, H * .3, 150, [255, 90, 220], .3, .35));
    ST.rain = particles(115, 90);
  },
  anim(cx, t) {
    ST.win.forEach(w => { if (Math.sin(t * .9 + w.ph) > .5) { cx.fillStyle = '#07051a'; cx.fillRect(w.x, w.y, 4, 6); } });
    ST.signs.forEach((s, i) => { if (i % 3 === 0 && Math.sin(t * 7 + s.ph) > .82) { cx.fillStyle = 'rgba(6,4,16,.75)'; cx.fillRect(s.x - 4, s.y - 4, s.w + 8, s.h + 8); } });
    cx.save(); cx.globalCompositeOperation = 'lighter';
    for (let l = 0; l < 3; l++) for (let k = 0; k < 4; k++) { const dir = l % 2 ? -1 : 1, y = H * (.2 + l * .11) + Math.sin(k * 3 + l) * 10; let x = ((t * (90 + l * 40) + k * 420 + l * 130) % (W + 300)) - 150; if (dir < 0) x = W - x; const c = l === 1 ? [255, 90, 120] : [255, 240, 200]; const g = cx.createLinearGradient(x - dir * 70, y, x, y); g.addColorStop(0, rgba(c, 0)); g.addColorStop(1, rgba(c, .8)); cx.strokeStyle = g; cx.lineWidth = 2.5; cx.beginPath(); cx.moveTo(x - dir * 70, y); cx.lineTo(x, y); cx.stroke(); glow(cx, x, y, 10, c, .9, .3); }
    cx.restore();
    cx.strokeStyle = 'rgba(190,210,255,.25)'; cx.lineWidth = 1; cx.beginPath(); ST.rain.forEach(d => { const y = ((d.y + t * (.9 + d.v * .9)) % 1.1) * H - 30, x = (d.x * 1.1 * W - y * .12 + W) % (W * 1.1), l = 16 + d.s * 26; cx.moveTo(x, y); cx.lineTo(x - l * .12, y + l); }); cx.stroke();
  },
};
['city', 'sunset', 'beach'].forEach(k => { SCENES[k].animFixed = true; });

// Sideways travel (train window): the foreground layer scrolls, mirrored every other tile so it never shows a seam
let scrollV = 0;
export function setBgScroll(v) { scrollV = v || 0; }
function drawScrolled(cx, cv, off) {
  off = ((off % (2 * W)) + 2 * W) % (2 * W);
  for (let i = 0; i < 4; i++) {
    const x = i * W - off; if (x >= W || x + W <= 0) continue;
    if (i % 2) { cx.save(); cx.translate(x + W, 0); cx.scale(-1, 1); cx.drawImage(cv, 0, 0); cx.restore(); } else cx.drawImage(cv, x, 0);
  }
}

// ------------------------------------------------------------
// Layer cache for the current scene only
// ------------------------------------------------------------
function layer() { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
const backCv = layer(), cloudCv = layer(), frontCv = layer();
let built = '';
function build(id) {
  const s = SCENES[id];
  [backCv, cloudCv, frontCv].forEach(c => c.getContext('2d').clearRect(0, 0, W, H));
  s.back(backCv.getContext('2d'));
  if (s.clouds) s.clouds(cloudCv.getContext('2d'));
  if (s.front) s.front(frontCv.getContext('2d'));
  built = id;
}

export function drawBg() {
  const s = SCENES[curBg] || SCENES.city, t = performance.now() / 1000;
  if (built !== curBg) build(SCENES[curBg] ? curBg : 'city');
  bgCx.drawImage(backCv, 0, 0);
  if (s.animBack) s.animBack(bgCx, t);
  if (s.clouds) { const off = (t * (s.drift || 5)) % W; bgCx.drawImage(cloudCv, -off, 0); bgCx.drawImage(cloudCv, W - off, 0); }
  if (s.front) { if (scrollV) drawScrolled(bgCx, frontCv, t * scrollV); else bgCx.drawImage(frontCv, 0, 0); }
  if (s.anim && !(scrollV && s.animFixed)) s.anim(bgCx, t, !!scrollV);
  if (snapAlpha > .01) {
    bgCx.save(); bgCx.globalAlpha = snapAlpha; bgCx.drawImage(snapCv, 0, 0, W, H); bgCx.restore();
    const nowT = performance.now();
    snapAlpha -= Math.min(.34, (nowT - (snapT || nowT)) / 900);   // ~0.9 s dissolve, independent of frame rate
    snapT = nowT;
  }
}

export const BG_LIST = [
  { id: 'city',      name: 'City Night',   c1: '#1c1f5e', c2: '#ee8a7c' },
  { id: 'rain',      name: 'Rainy Night',  c1: '#0a1424', c2: '#1d4a58' },
  { id: 'forest',    name: 'Forest Night', c1: '#06223a', c2: '#3fd6a8' },
  { id: 'forestday', name: 'Forest Day',   c1: '#8fd3f4', c2: '#63ab90' },
  { id: 'beach',     name: 'Beach',        c1: '#5ec6e8', c2: '#fbe0b4' },
  { id: 'sunset',    name: 'Sunset',       c1: '#5c2a86', c2: '#ff8a5c' },
  { id: 'space',     name: 'Deep Space',   c1: '#1a0f4a', c2: '#b02a8f' },
  { id: 'morning',   name: 'Morning Dawn', c1: '#7f66ae', c2: '#ffd3a2' },
  { id: 'snow',      name: 'Snowy Night',  c1: '#222a60', c2: '#c9d4f0' },
  { id: 'ocean',     name: 'Deep Sea',     c1: '#1b86a8', c2: '#021a2c' },
  { id: 'neon',      name: 'Neon City',    c1: '#1c0c3a', c2: '#ff46d2' },
];
