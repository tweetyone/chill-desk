// ============================================================
// ICONS — one small line-icon set (24px grid, 1.6 stroke) so the
// interface no longer depends on platform emoji.
// ============================================================
const P = {
  items:    '<path d="M12 3 4 7v10l8 4 8-4V7z"/><path d="m4 7 8 4 8-4M12 11v10"/>',
  scene:    '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="m3.5 16 4.6-4.6a1.5 1.5 0 0 1 2.1 0L15 16.2M13.4 14.6l1.5-1.5a1.5 1.5 0 0 1 2.1 0l3.5 3.5"/><circle cx="15.8" cy="9" r="1.3"/>',
  light:    '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  music:    '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  ambient:  '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
  sun:      '<circle cx="12" cy="12" r="3.6"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
  expand:   '<path d="M9 4H5.5A1.5 1.5 0 0 0 4 5.5V9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15M15 20h3.5a1.5 1.5 0 0 0 1.5-1.5V15"/>',
  move:     '<path d="M12 3v18M3 12h18M12 3 9.5 5.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>',
  lock:     '<rect x="5" y="11" width="14" height="9" rx="2.2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  todo:     '<path d="m4 6.5 1.6 1.6L8.4 5M4 12.5l1.6 1.6 2.8-3.1M4 18.5l1.6 1.6 2.8-3.1M12 7h8M12 13h8M12 19h8"/>',
  help:     '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.9.7c0 1.7-2.5 2.1-2.5 3.8"/><path d="M12 17h.01"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  dice:     '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.6 8.6h.01M15.4 8.6h.01M12 12h.01M8.6 15.4h.01M15.4 15.4h.01" stroke-width="2.2"/>',
  close:    '<path d="m6 6 12 12M18 6 6 18"/>',
  plus:     '<path d="M12 5v14M5 12h14"/>',
  play:     '<path d="M8 5.5v13l10.5-6.5z"/>',
  check:    '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  rain:     '<path d="M7 15a4 4 0 0 1 .6-8 5.5 5.5 0 0 1 10.5 1.4A3.4 3.4 0 0 1 17.5 15z"/><path d="m9 18-1 2.5M13 18l-1 2.5M17 18l-1 2.5"/>',
  fire:     '<path d="M12 21c3.6 0 6-2.6 6-6 0-3-2-4.6-3-7-.6 1.6-1.6 2.5-2.6 3C12.6 8 12 5 9.5 3c.2 3-3.5 5.6-3.5 9.6C6 18.4 8.4 21 12 21z"/>',
  wave:     '<path d="M3 8c2 0 2-1.6 4.5-1.6S10 8 12 8s2-1.6 4.5-1.6S19 8 21 8M3 13c2 0 2-1.6 4.5-1.6S10 13 12 13s2-1.6 4.5-1.6S19 13 21 13M3 18c2 0 2-1.6 4.5-1.6S10 18 12 18s2-1.6 4.5-1.6S19 18 21 18"/>',
  bird:     '<path d="M3 10c2.5-2.2 5-2.2 7 0 1.2 1.3 1.6 2.6 2 4 .4-1.4.8-2.7 2-4 2-2.2 4.5-2.2 7 0"/><path d="M12 14v4"/>',
  wind:     '<path d="M3 9h10.5a2.5 2.5 0 1 0-2.4-3.2M3 13h15a2.5 2.5 0 1 1-2.4 3.2M3 17h7"/>',
  lamp:     '<path d="M8 4h8l3 8H5z"/><path d="M12 12v8M8.5 20h7"/>',
  lantern:  '<path d="M12 3v3"/><ellipse cx="12" cy="13" rx="6" ry="6.5"/><path d="M6.3 11h11.4M6.3 15h11.4M10 19.5V21h4v-1.5"/>',
  candle:   '<path d="M12 3c1.3 1.5 2 2.6 2 3.7a2 2 0 0 1-4 0C10 5.6 10.7 4.5 12 3z"/><rect x="9" y="10" width="6" height="11" rx="1.2"/>',
  tap:      '<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11l5 1.2c1 .3 1.6 1.2 1.4 2.2l-.9 4.4A2.5 2.5 0 0 1 15 21h-3.2a3 3 0 0 1-2.3-1.1L5.5 15a1.4 1.4 0 0 1 2.1-1.8L9 14.5"/>',
  orbit:    '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4.5h-4.5"/>',
  zoom:     '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2M8.5 11h5M11 8.5v5"/>',
  pan:      '<path d="M4 12h16M4 12l3-3M4 12l3 3M20 12l-3-3M20 12l-3 3"/>',
  timer:    '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10M10 3h4M12 3v3.5"/>',
  keyboard: '<rect x="3" y="6.5" width="18" height="11" rx="2.2"/><path d="M7 10.5h.01M10.3 10.5h.01M13.7 10.5h.01M17 10.5h.01M8 14h8"/>',
  leaf:     '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14"/><path d="M5 19c2.5-4.5 5.5-7.5 9-9.5"/>',
  book:     '<path d="M5 4.5h10.5A2.5 2.5 0 0 1 18 7v12.5H7.5A2.5 2.5 0 0 1 5 17z"/><path d="M5 17a2.5 2.5 0 0 1 2.5-2.5H18"/>',
  cup:      '<path d="M5 8h11v5.5a5.5 5.5 0 0 1-11 0z"/><path d="M16 9.5h1.5a2.5 2.5 0 0 1 0 5H16M4 21h13"/>',
  clock:    '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  disc:     '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/>',
  glasses:  '<circle cx="7" cy="14" r="3.5"/><circle cx="17" cy="14" r="3.5"/><path d="M10.5 14a1.5 1.5 0 0 1 3 0M3.5 13l1.5-6M20.5 13 19 7"/>',
  cat:      '<path d="M5 20V9L4 4l4.5 3a8 8 0 0 1 7 0L20 4l-1 5v11z"/><path d="M9.5 13h.01M14.5 13h.01M11 16.5h2"/>',
  github:   '<path d="M9 19c-4 1.3-4-2-5.5-2.5M15 21v-3.2c0-.9-.2-1.5-.7-2 2.8-.3 5.2-1.3 5.2-5.6a4.3 4.3 0 0 0-1.2-3 4 4 0 0 0-.1-3s-1-.3-3.2 1.2a11 11 0 0 0-6 0C6.8 3.9 5.8 4.2 5.8 4.2a4 4 0 0 0-.1 3 4.3 4.3 0 0 0-1.2 3c0 4.3 2.4 5.3 5.2 5.6-.5.5-.7 1.1-.7 2V21"/>',
};

export function icon(name, size) {
  const s = size || 18;
  return '<svg class="ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
}

// Fill every element that declares data-icon="name" (optionally data-icon-size)
export function hydrateIcons(root) {
  (root || document).querySelectorAll('[data-icon]').forEach(el => {
    el.innerHTML = icon(el.dataset.icon, el.dataset.iconSize ? parseInt(el.dataset.iconSize) : undefined);
  });
}

export const ITEM_ICONS = {
  lamp: 'lamp', plant1: 'leaf', plant2: 'leaf', notebook: 'book', books: 'book', cup: 'cup', dclock: 'clock', clock: 'clock',
  candle1: 'candle', candle2: 'candle', candle3: 'candle', candle4: 'candle', candle5: 'candle', candle6: 'candle', player: 'disc', glasses: 'glasses', teapot: 'cup', cat9: 'cat', pomo: 'timer', charm: 'dice',
};
