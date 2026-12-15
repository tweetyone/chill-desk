// ============================================================
// KIT — material / mesh helpers shared by the scene, rooms and items
// ============================================================
/* global THREE */
import { woodTextures } from './textures.js';

// Room box (1 unit ≈ 20 cm)
export const DIM = { FLOOR_Y: -1.4, BACK_Z: -2.7, CEIL_Y: 9.4, ROOM_W: 18, ROOM_D: 18, WALL_T: .34 };

const ENV_DEFAULT = .14;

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

// Unlit, un-tone-mapped colour — for things that are themselves light sources
export function lit(c, ex) { return new THREE.MeshBasicMaterial(Object.assign({ color: c, toneMapped: false }, ex || {})); }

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

// Wood sets are generated on first use (each is a per-pixel canvas, so only pay for what a room needs)
const WOOD_SPEC = {
  walnut:     { light: 0x7c5a42, dark: 0x40291c, seed: 7, grain: 1, rough: [.36, .6] },
  oak:        { light: 0xb98f5e, dark: 0x8a6238, seed: 21, grain: .8, rough: [.45, .7] },
  top:        { w: 2048, h: 1024, light: 0x79583f, dark: 0x35241a, planks: 4, butt: false, seed: 13, grain: .3, rough: [.3, .55] },
  oakTop:     { w: 2048, h: 1024, light: 0xd6b48a, dark: 0xa07a4e, planks: 4, butt: false, seed: 17, grain: .3, rough: [.34, .58] },
  floor:      { w: 1024, h: 1024, light: 0x5e4a3a, dark: 0x33261d, planks: 8, seed: 4, grain: .35, rough: [.4, .68] },
  floorLight: { w: 1024, h: 1024, light: 0xd2b890, dark: 0xa88a62, planks: 8, seed: 5, grain: .35, rough: [.35, .6] },
  floorDark:  { w: 1024, h: 1024, light: 0x503624, dark: 0x2a1a10, planks: 6, seed: 6, grain: .35, rough: [.45, .72] },
  logs:       { w: 1024, h: 512, light: 0xa8703e, dark: 0x5a361c, planks: 4, round: 1, seed: 8, grain: .5, rough: [.6, .85] },
  whitePlank: { w: 1024, h: 512, light: 0xf2f4f2, dark: 0xcfd8d8, planks: 6, seed: 10, grain: .4, rough: [.55, .75] },
};
const _wood = {};
export function wood(kind) { if (!_wood[kind]) _wood[kind] = woodTextures(WOOD_SPEC[kind] || WOOD_SPEC.walnut); return _wood[kind]; }
const _woodTexCache = {};
function woodTex(kind, repX, repY) {
  const key = kind + '|' + repX + '|' + repY;
  if (_woodTexCache[key]) return _woodTexCache[key];
  const t = wood(kind);
  const map = t.map.clone(); map.needsUpdate = true; map.repeat.set(repX, repY);
  const rm = t.roughnessMap.clone(); rm.needsUpdate = true; rm.repeat.set(repX, repY);
  map._shared = rm._shared = true;
  return (_woodTexCache[key] = { map, rm });
}
export function woodMat(kind, repX, repY, tint) {
  const t = woodTex(kind, repX || 1, repY || 1);
  return new THREE.MeshStandardMaterial({ map: t.map, roughnessMap: t.rm, roughness: 1, metalness: 0, color: tint ? col(tint) : 0xffffff, envMapIntensity: .35 });
}
