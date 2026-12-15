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
  city:      { win: 0xb9b4ff, winI: 1.5, sky: 0x5a5088, ground: 0x2a1e1c, hemiI: .17, fillI: .05, exp: 1.0 },
  rain:      { win: 0x8fb4c8, winI: .8,  sky: 0x3e5868, ground: 0x1f1c18, hemiI: .15, fillI: .06, exp: 1.02 },
  forest:    { win: 0x8fe6c8, winI: 1.0, sky: 0x2f6a66, ground: 0x1a1c16, hemiI: .16, fillI: .06, exp: 1.02 },
  forestday: { win: 0xfff2d6, winI: 3.2, sky: 0xd2e8f6, ground: 0x6f7a5c, hemiI: .95, fillI: .4,  exp: .92 },
  beach:     { win: 0xffecd0, winI: 3.6, sky: 0xc6ecf6, ground: 0xa08e6c, hemiI: 1.05, fillI: .45, exp: .9 },
  sunset:    { win: 0xff8f72, winI: 2.6, sky: 0x9a5c8e, ground: 0x3a2030, hemiI: .42, fillI: .16, exp: .98 },
  space:     { win: 0xc49cff, winI: .9,  sky: 0x4a3078, ground: 0x18141c, hemiI: .15, fillI: .05, exp: 1.04 },
  morning:   { win: 0xffc8a8, winI: 2.3, sky: 0xc0a8d8, ground: 0x5a4a4a, hemiI: .62, fillI: .25, exp: .96 },
  snow:      { win: 0xc2ceff, winI: 1.6, sky: 0x6670a0, ground: 0x2a2630, hemiI: .23, fillI: .09, exp: 1.0 },
};

// --- Room themes: wall paint + tints (multiplied onto curtains, rug, desk wood, floor) ---
// The shuffle button picks one of these at random together with a background and lights.
export const DEFAULT_ROOM = 'linen';
export const ROOM_THEMES = [
  { id: 'linen',    zh: '亚麻米',   en: 'Linen',      wall: 0xcbbfae, curtain: 0xe9e0cf, rug: 0xffffff, desk: 0xffffff, floor: 0xffffff },
  { id: 'sage',     zh: '鼠尾草绿', en: 'Sage',       wall: 0xa3b59c, curtain: 0xf0ecdc, rug: 0xe4f0d8, desk: 0xffffff, floor: 0xf4ecdc },
  { id: 'rose',     zh: '灰粉',     en: 'Dusty Rose', wall: 0xd7a9a3, curtain: 0xf6e8e2, rug: 0xf8dcd6, desk: 0xffffff, floor: 0xfff0e6 },
  { id: 'midnight', zh: '午夜蓝',   en: 'Midnight',   wall: 0x47587a, curtain: 0xcdd6ea, rug: 0xb4c2e4, desk: 0xd8cac4, floor: 0xb4a49c },
  { id: 'terra',    zh: '陶土橘',   en: 'Terracotta', wall: 0xc88560, curtain: 0xf2e4cc, rug: 0xf4d2a6, desk: 0xfff4e4, floor: 0xf0dcc8 },
  { id: 'lavender', zh: '薰衣草',   en: 'Lavender',   wall: 0xb3a6cf, curtain: 0xeee8f6, rug: 0xdcd2f2, desk: 0xf4e8e8, floor: 0xe8dcdc },
  { id: 'butter',   zh: '奶油黄',   en: 'Butter',     wall: 0xe4d195, curtain: 0xfbf5e0, rug: 0xf6eed0, desk: 0xffffff, floor: 0xffffff },
  { id: 'charcoal', zh: '炭灰',     en: 'Charcoal',   wall: 0x57534f, curtain: 0xc2bbac, rug: 0xa8a096, desk: 0xc8b8a8, floor: 0x9c8c7e },
  { id: 'teal',     zh: '孔雀青',   en: 'Teal',       wall: 0x3f7a7c, curtain: 0xe6ece4, rug: 0xc4e4dc, desk: 0xf0e0d0, floor: 0xd8c8b8 },
];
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
  candle3:  [2.6,  0, -1.45, .3],
  candle4:  [1.5,  0, 1.95,  .08],
  candle5:  [-4.55, 0, .7,   0],
  candle6:  [-2.6, 0, 1.95,  0],
  player:   [3.55, 0, .1,    -.06],
  clock:    [-1.35, 0, -1.4, .15],
  plant2:   [4.55, 0, -1.4,  0],
  glasses:  [-.4,  0, 1.75,  -.25],
  teapot:   [-2.2, 0, .45,   .5],
  cat9:     [4.3,  0, 1.8,   -.5],
  pomo:     [-1.75, 0, .2,   0],
};

// Every candle-type item (lit together by the candle switch; each can be clicked)
export const CANDLE_IDS = ['candle1', 'candle2', 'candle3', 'candle4', 'candle5', 'candle6'];

// --- Default items on desk at startup ---
export const DEFAULT_ITEMS = ['lamp', 'plant1', 'notebook', 'cup', 'dclock', 'candle1', 'player', 'pomo'];

// --- Auto-enable on load (button IDs to click after startup) ---
export const AUTO_ENABLE = ['b-lamp', 'b-candle'];

// --- Collision radii for drag (per item id) ---
export const COLLISION_RADIUS = {
  lamp: .7, player: 1.25, candle1: .28, candle2: .28, candle3: .26, candle4: .52, candle5: .22, candle6: .44, plant1: .5, plant2: .42,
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
