// ============================================================
// ITEM REGISTRY — definitions, place/remove, mesh collection
// ============================================================
/* global THREE */
import { scene, SURF } from './scene.js';
import { makeJarCandle, makeTealights, makeTaper, makePillarTrio, makeLamp, makePlayer, makeCandle, makePlant, makeCup, makeNotebook, makeClock, makeBooks, makeGlasses, makeTeapot, makeDigitalClock, make9Cat, makePomodoro, makeCharm, setItemSkin, setOnGLBReady } from './items.js';
import { ITEM_POSITIONS, DEFAULT_ITEMS, DESK_BOUNDS, LAYOUT_VERSION, OLD_DESK_BOUNDS } from './config.js';

function pos(id) {
  const p = ITEM_POSITIONS[id] || [0, 0, 0, 0];
  return { p: [p[0], SURF + p[1], p[2]], ry: p[3] };
}

const ITEM_META = [
  { id: 'lamp',     icon: '💡', name: 'Desk Lamp',      desc: 'Warm brass desk lamp',       f: makeLamp },
  { id: 'plant1',   icon: '🌿', name: 'Plant A',        desc: 'Leafy plant in a stoneware pot',    f: () => makePlant(1) },
  { id: 'notebook', icon: '📓', name: 'Notebook',       desc: 'Open notebook',              f: makeNotebook },
  { id: 'books',    icon: '📚', name: 'Books',          desc: 'Stack of hardcovers',        f: makeBooks },
  { id: 'cup',      icon: '☕', name: 'Coffee Cup',     desc: 'Coffee cup with saucer',     f: makeCup },
  { id: 'dclock',   icon: '🕐', name: 'Digital Clock',  desc: 'LED digital clock',          f: makeDigitalClock },
  { id: 'candle1',  icon: '🕯', name: 'Candle A',       desc: 'Tall white candle',          f: () => makeCandle(.72) },
  { id: 'candle2',  icon: '🕯', name: 'Candle B',       desc: 'Short cream candle',         f: () => makeCandle(.52) },
  { id: 'candle3',  icon: '🕯', name: 'Jar Candle',     desc: 'Scented candle in amber glass', f: makeJarCandle },
  { id: 'candle4',  icon: '🕯', name: 'Tea Lights',     desc: 'Three tea lights on an oak tray', f: makeTealights },
  { id: 'candle5',  icon: '🕯', name: 'Taper Candle',   desc: 'Slim taper in a brass candlestick', f: makeTaper },
  { id: 'candle6',  icon: '🕯', name: 'Pillar Trio',    desc: 'Three pillars on a stoneware plate', f: makePillarTrio },
  { id: 'player',   icon: '🎵', name: 'Vinyl Player',   desc: 'Retro vinyl record player',  f: makePlayer },
  { id: 'clock',    icon: '⏰', name: 'Clock',          desc: 'Brass desk clock',           f: makeClock },
  { id: 'plant2',   icon: '🌿', name: 'Plant B',        desc: 'Snake plant in terracotta',          f: () => makePlant(.85, 'snake') },
  { id: 'glasses',  icon: '👓', name: 'Glasses',        desc: 'Round tortoiseshell glasses',        f: makeGlasses },
  { id: 'teapot',   icon: '🫖', name: 'Teapot',         desc: 'Ceramic teapot',             f: makeTeapot },
  { id: 'cat9',     icon: '🐈', name: 'Cat',            desc: 'Mysterious nine-lives cat',  f: make9Cat },
  { id: 'charm',    icon: '✨', name: 'Room Charm',     desc: 'A small object that belongs to this room', f: makeCharm },
  { id: 'pomo',     icon: '🍅', name: 'Pomodoro',       desc: 'Focus timer',                f: makePomodoro },
];

// Merge metadata with positions from config
export const DEFS = ITEM_META.map(m => ({ ...m, ...pos(m.id) }));

export { DEFAULT_ITEMS };
export const placed = {};
export let meshes = [];

// --- localStorage persistence ---
const STORAGE_KEY = 'chilldesk_state';

export function saveState(extra) {
  try {
    // Merge with existing saved state to preserve fields like bg
    const prev = loadState() || {};
    const items = {};
    Object.keys(placed).forEach(id => {
      const g = placed[id].g;
      items[id] = { x: g.position.x, y: g.position.y, z: g.position.z, ry: g.rotation.y };
    });
    const state = { ...prev, items, ...extra, v: LAYOUT_VERSION };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) { /* storage full or unavailable */ }
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const st = JSON.parse(raw);
    // Layouts saved on the old, larger desk are re-fitted onto the new top
    if (st && st.items && st.v !== LAYOUT_VERSION) {
      const cx = (DESK_BOUNDS.xMax - DESK_BOUNDS.xMin) / 2, mz = (DESK_BOUNDS.zMax + DESK_BOUNDS.zMin) / 2, cz = (DESK_BOUNDS.zMax - DESK_BOUNDS.zMin) / 2;
      Object.keys(st.items).forEach(id => {
        const it = st.items[id];
        it.x = Math.max(DESK_BOUNDS.xMin, Math.min(DESK_BOUNDS.xMax, it.x / OLD_DESK_BOUNDS.x * cx));
        it.z = Math.max(DESK_BOUNDS.zMin, Math.min(DESK_BOUNDS.zMax, mz + it.z / OLD_DESK_BOUNDS.z * cz));
      });
      st.v = LAYOUT_VERSION;
    }
    return st;
  } catch (e) { return null; }
}

export function collectMeshes() {
  meshes = [];
  Object.keys(placed).forEach(id => {
    placed[id].g.traverse(c => {
      if (c.isMesh) { c.userData.pg = placed[id].g; meshes.push(c); }
    });
  });
}
// Re-collect meshes when GLB models finish async loading
setOnGLBReady(() => collectMeshes());

export function placeItem(id, pos) {
  if (placed[id]) return;
  const d = DEFS.find(x => x.id === id);
  if (!d) return;
  const g = d.f();
  if (pos) {
    g.position.set(pos.x, d.p[1], pos.z);   // height always comes from the item definition
    if (pos.ry !== undefined) g.rotation.y = pos.ry;
  } else {
    g.position.set(d.p[0], d.p[1], d.p[2]);
    if (d.ry) g.rotation.y = d.ry;
  }
  g.userData.id = id;
  scene.add(g);
  placed[id] = { g, d };
  collectMeshes();
}

export function removeItem(id) {
  if (!placed[id]) return;
  const g = placed[id].g;
  // Dispose textures and materials to prevent memory leaks
  g.traverse(c => {
    if (c.isMesh) {
      if (c.geometry) c.geometry.dispose();
      const mats = Array.isArray(c.material) ? c.material : [c.material];
      // Wood textures are shared between items and the room — never dispose those
      mats.forEach(m => { if (m.map && !m.map._shared) m.map.dispose(); m.dispose(); });
    }
  });
  // Dispose canvas texture (e.g. digital clock)
  if (g.userData.tex) g.userData.tex.dispose();
  scene.remove(g);
  delete placed[id];
  collectMeshes();
}

// Rebuild every placed item with a new skin (same positions) — used when the room changes
export function restyleItems(skin) {
  setItemSkin(skin);
  Object.keys(placed).forEach(id => {
    const g = placed[id].g, p = { x: g.position.x, z: g.position.z, ry: g.rotation.y };
    removeItem(id); placeItem(id, p);
  });
}
export { setItemSkin };
