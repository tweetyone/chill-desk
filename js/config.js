// ============================================================
// CONFIG — all tunable presets in one place
// ============================================================

// --- Camera defaults ---
export const CAMERA = {
  theta: 0,       // horizontal orbit angle
  phi: .3,        // vertical tilt (higher = more top-down)
  radius: 13,     // distance from center
  lookAt: [0, 2.45, 0],
  fov: 42,
};

// --- Desk top size (world units; 1 unit ≈ 20 cm → a 2.1 m × 0.9 m desk) ---
export const DESK = { w: 10.4, d: 4.6 };

// --- Brightness ---
export const BRIGHTNESS_DEFAULT = 50;

// --- Mood per background: light that comes in through the window ---
// win/winI: sun or moon colour + strength · sky/ground/hemiI: ambient · fillI: overhead bounce · exp: exposure
export const MOODS = {
  city:      { win: 0xa9c0ff, winI: 1.5, sky: 0x4a5878, ground: 0x2a1e16, hemiI: .13, fillI: .05, exp: 1.0 },
  rain:      { win: 0x93a6c8, winI: .8,  sky: 0x465068, ground: 0x221b16, hemiI: .15, fillI: .06, exp: 1.02 },
  forest:    { win: 0xa2c4d8, winI: 1.1, sky: 0x3e5560, ground: 0x1e1b14, hemiI: .14, fillI: .06, exp: 1.02 },
  forestday: { win: 0xfff0d2, winI: 3.4, sky: 0xd6e4f6, ground: 0x7a6a52, hemiI: .95, fillI: .4,  exp: .92 },
  beach:     { win: 0xfff4dc, winI: 3.8, sky: 0xcfe6f8, ground: 0x9a8662, hemiI: 1.05, fillI: .45, exp: .9 },
  sunset:    { win: 0xff9a58, winI: 2.8, sky: 0x8e6a72, ground: 0x3a2218, hemiI: .4,  fillI: .16, exp: .98 },
  space:     { win: 0x9a9cff, winI: .9,  sky: 0x35355e, ground: 0x18141c, hemiI: .13, fillI: .05, exp: 1.04 },
  morning:   { win: 0xffd2a0, winI: 2.4, sky: 0xa8b8d6, ground: 0x5a4a3a, hemiI: .6,  fillI: .25, exp: .96 },
  snow:      { win: 0xc2d2ff, winI: 1.6, sky: 0x66748f, ground: 0x2a2420, hemiI: .22, fillI: .09, exp: 1.0 },
};
// --- Item default positions ---
// Each: [x, yOffset (added to SURF), z, rotationY]
export const ITEM_POSITIONS = {
  lamp:     [-4.0, 0, -.95,  -.55],
  plant1:   [-2.6, 0, -1.2,  0],
  notebook: [-.55, 0, .75,   .06],
  books:    [-3.55, 0, 1.2,  .3],
  cup:      [.95,  0, .95,   -.5],
  dclock:   [.1,   0, -1.4,  0],
  candle1:  [1.75, 0, -.6,   0],
  candle2:  [1.3,  0, -1.3,  0],
  player:   [3.55, 0, .1,    -.06],
  clock:    [-1.35, 0, -1.4, .15],
  plant2:   [4.55, 0, -1.4,  0],
  glasses:  [-.4,  0, 1.75,  -.25],
  teapot:   [-2.2, 0, .45,   .5],
  cat9:     [4.3,  0, 1.8,   -.5],
  pomo:     [-1.75, 0, .2,   0],
};

// --- Default items on desk at startup ---
export const DEFAULT_ITEMS = ['lamp', 'plant1', 'notebook', 'cup', 'dclock', 'candle1', 'player', 'pomo'];

// --- Auto-enable on load (button IDs to click after startup) ---
export const AUTO_ENABLE = ['b-lamp', 'b-candle'];

// --- Collision radii for drag (per item id) ---
export const COLLISION_RADIUS = {
  lamp: .7, player: 1.25, candle1: .28, candle2: .28, plant1: .5, plant2: .42,
  cup: .42, notebook: .7, clock: .4, books: .55, glasses: .32, teapot: .45, dclock: .7,
  cat9: .6, pomo: .3,
  default: .5,
};

// --- Desk drag bounds (item centres stay inside the top) ---
export const DESK_BOUNDS = {
  xMin: -DESK.w / 2 + .45, xMax: DESK.w / 2 - .45,
  zMin: .5 - DESK.d / 2 + .3, zMax: .5 + DESK.d / 2 - .5,   // desk is centred on z = .5
};

// Layout version — bump when desk geometry changes so saved layouts get re-fitted
export const LAYOUT_VERSION = 2;
export const OLD_DESK_BOUNDS = { x: 6.4, z: 2.6 };

// --- Default background ---
export const DEFAULT_BG = 'city';
