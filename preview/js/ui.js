// ============================================================
// UI — toolbar, panels, keyboard shortcuts, accessibility
// ============================================================
import { DEFS, placed, placeItem, removeItem, saveState, DEFAULT_ITEMS, restyleItems } from './items-registry.js';
import { BG_LIST, curBg, setCurBg } from './backgrounds.js';
import { t, tItem, tBg, toggleLang, getLang } from './i18n.js';
import { applyBr, setCeiling, setRoom, curRoom, setPaint, curPaint, roomPaintable, setLook, curLook } from './scene.js';
import { PAINTS, CANDLE_IDS } from './config.js';
import { ROOM_LIST } from './rooms.js';
import { icon, hydrateIcons, ITEM_ICONS } from './icons.js';

hydrateIcons();
import { bindLofiControls, startRain, stopRain, rOn, startFire, stopFire, fireOn, startWaves, stopWaves, waveOn, startBirds, stopBirds, birdOn, startWind, stopWind, windOn, setSoundVolume } from './audio.js';

// Sound toggle map for the ambient panel
const AMBIENT_SOUNDS = {
  rain: { start: startRain, stop: stopRain, get on() { return rOn; } },
  fire: { start: startFire, stop: stopFire, get on() { return fireOn; } },
  wave: { start: startWaves, stop: stopWaves, get on() { return waveOn; } },
  bird: { start: startBirds, stop: stopBirds, get on() { return birdOn; } },
  wind: { start: startWind, stop: stopWind, get on() { return windOn; } },
};
import { editMode, locked, setEditMode, setLocked, setOnItemClick, clearHoverHighlight } from './drag.js';

// --- Helpers ---
function $(id) { return document.getElementById(id); }
function ariaToggle(btn, on) { btn.setAttribute('aria-checked', on ? 'true' : 'false'); }

// --- Panel overlay (click outside to close) ---
function closePanels() {
  $('shelf').classList.remove('open');
  $('bgp').classList.remove('open');
  $('panel-overlay').classList.remove('show');
}
function openPanel(id) {
  closePanels();
  $(id).classList.add('open');
  $('panel-overlay').classList.add('show');
}

// --- Music source management ---
const MUSIC_SOURCES = ['bandcamp', 'spotify'];
let currentMusicSource = 'bandcamp';
let musicOn = false;

// Restore saved source preference
try {
  const saved = localStorage.getItem('chilldesk_music_source');
  if (saved && MUSIC_SOURCES.includes(saved)) currentMusicSource = saved;
} catch (e) { /* noop */ }

function setMusicSource(src) {
  currentMusicSource = src;
  try { localStorage.setItem('chilldesk_music_source', src); } catch (e) { /* noop */ }
  // Update tabs
  document.querySelectorAll('.mtab').forEach(t => t.classList.toggle('on', t.dataset.src === src));
  // Show correct pane
  document.querySelectorAll('.msrc').forEach(s => s.classList.toggle('on', s.dataset.src === src));
  // Lazy-load iframe on first select
  const pane = document.querySelector('.msrc[data-src="' + src + '"]');
  if (pane) {
    const iframe = pane.querySelector('.music-iframe');
    if (iframe && !iframe.src && iframe.dataset.lazySrc) iframe.src = iframe.dataset.lazySrc;
  }
}

// Toggle music panel visibility (does NOT affect playback)
function toggleMusicPanel() {
  $('music-panel').classList.toggle('show');
  if ($('music-panel').classList.contains('show')) setMusicSource(currentMusicSource);
}

// Start/stop music playback
function setMusicPlaying(on) {
  musicOn = on;
  const btn = $('b-music');
  btn.classList.toggle('on', musicOn); ariaToggle(btn, musicOn);
  $('sp').classList.toggle('on', musicOn);
  if (placed['player']) placed['player'].g.userData.ldm.emissiveIntensity = musicOn ? 2 : 0;
}

// Legacy toggle for 3D item click (opens panel + starts playing)
function toggleMusic() {
  if (!musicOn) {
    setMusicPlaying(true);
    if (!$('music-panel').classList.contains('show')) toggleMusicPanel();
  } else {
    setMusicPlaying(false);
  }
}

let _syncLights = null;

// --- Shelf (items panel) ---
export function buildShelf() {
  const el = $('shelf-list'); el.innerHTML = '';
  DEFS.forEach(d => {
    const on = !!placed[d.id];
    const row = document.createElement('div'); row.className = 'si'; row.setAttribute('role', 'listitem');
    const tog = document.createElement('div');
    tog.className = 'si-tog' + (on ? ' on' : '');
    tog.dataset.id = d.id;
    tog.setAttribute('role', 'switch');
    tog.setAttribute('aria-checked', on ? 'true' : 'false');
    const tr = tItem(d.id);
    tog.setAttribute('aria-label', tr[0]);
    tog.setAttribute('tabindex', '0');
    row.innerHTML = '<div class="si-icon">' + icon(ITEM_ICONS[d.id] || 'items', 17) + '</div>'
      + '<div class="si-info"><span class="si-name">' + tr[0] + '</span>'
      + '<span class="si-desc">' + tr[1] + '</span></div>';
    row.appendChild(tog);
    function toggle(e) {
      e.stopPropagation();
      const id = tog.dataset.id;
      if (placed[id]) removeItem(id); else placeItem(id);
      if (_syncLights) _syncLights();
      saveState({ bg: curBg });
      buildShelf();
    }
    tog.addEventListener('click', toggle);
    tog.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(e); } });
    el.appendChild(row);
  });
}

// --- Background panel ---
function markRoom() {
  document.querySelectorAll('.room-chip').forEach(b => { const on = b.dataset.room === curRoom; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = getLang() === 'zh' ? b.dataset.zh : b.dataset.en; });
  document.querySelectorAll('.room-sw').forEach(b => { const on = b.dataset.paint === curPaint; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  const p = roomPaintable(); $('paint-title').style.display = p ? '' : 'none'; $('paint-list').style.display = p ? '' : 'none';
}
// Swap the whole room with a short dip so the change doesn't pop
function changeRoom(id) {
  if (id === curRoom) return;
  const cv = $('c3d'); cv.classList.remove('roomfade'); void cv.offsetWidth; cv.classList.add('roomfade');
  setRoom(id); markRoom();
  restyleItems((ROOM_LIST.find(r => r.id === id) || ROOM_LIST[0]).skin);   // same objects, dressed for the new room
  if (_syncLights) _syncLights();
}
export function buildBgPanel() {
  const rl = $('room-list');
  ROOM_LIST.forEach(r => {
    const b = document.createElement('button'); b.className = 'room-chip'; b.dataset.room = r.id; b.dataset.zh = r.zh; b.dataset.en = r.en;
    b.addEventListener('click', () => { changeRoom(r.id); saveState({ room: r.id }); });
    rl.appendChild(b);
  });
  const pl = $('paint-list');
  const none = document.createElement('button'); none.className = 'room-sw none'; none.dataset.paint = ''; none.title = 'Original'; none.setAttribute('aria-label', 'Original wall');
  none.addEventListener('click', () => { setPaint(''); markRoom(); saveState({ paint: '' }); }); pl.appendChild(none);
  PAINTS.forEach(r => {
    const b = document.createElement('button'); b.className = 'room-sw'; b.dataset.paint = r.id;
    b.style.background = '#' + r.wall.toString(16).padStart(6, '0');
    b.title = getLang() === 'zh' ? r.zh : r.en; b.setAttribute('aria-label', r.en);
    b.addEventListener('click', () => { setPaint(r.id); markRoom(); saveState({ paint: r.id }); });
    pl.appendChild(b);
  });
  markRoom();
  const bl = $('bg-list');
  BG_LIST.forEach(b => {
    const row = document.createElement('div');
    row.className = 'bgo' + (b.id === curBg ? ' on' : ''); row.dataset.bg = b.id;
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', b.id === curBg ? 'true' : 'false');
    const sw = document.createElement('div'); sw.className = 'bgo-sw';
    sw.style.background = 'linear-gradient(135deg,' + b.c1 + ',' + b.c2 + ')';
    row.appendChild(sw);
    const nm = document.createElement('span'); nm.className = 'bgo-nm';
    nm.textContent = tBg(b.id); nm.dataset.bgId = b.id; row.appendChild(nm);
    row.addEventListener('click', () => {
      document.querySelectorAll('.bgo').forEach(r => { r.classList.remove('on'); r.setAttribute('aria-selected', 'false'); });
      row.classList.add('on'); row.setAttribute('aria-selected', 'true'); setCurBg(b.id);
      saveState({ bg: b.id });
    });
    bl.appendChild(row);
  });
}

// --- Toolbar button bindings ---
export function bindToolbar() {
  // Panel buttons
  $('b-items').addEventListener('click', () => {
    if ($('shelf').classList.contains('open')) closePanels();
    else openPanel('shelf');
  });
  $('b-bg').addEventListener('click', () => {
    if ($('bgp').classList.contains('open')) closePanels();
    else openPanel('bgp');
  });
  $('panel-overlay').addEventListener('click', closePanels);

  // --- Shuffle: a random room — wall colour, view outside and lighting all at once ---
  let toastTimer = null;
  function toast(text) {
    const el = $('toast'); el.textContent = text; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  function setSwitch(id, on) { const el = $(id); if (el.classList.contains('on') !== on) el.click(); }
  $('b-shuffle').addEventListener('click', function () {
    const room = pick(ROOM_LIST.filter(r => r.id !== curRoom));
    changeRoom(room.id);
    // Usually a view that suits the room, sometimes anything at all
    const rows = Array.from(document.querySelectorAll('.bgo')).filter(r => !r.classList.contains('on'));
    const fit = rows.filter(r => room.bgs.includes(r.dataset.bg));
    const row = pick(fit.length && Math.random() < .75 ? fit : rows);
    if (row) row.click();                          // goes through the normal background handler (selection + save)
    setPaint(roomPaintable() && Math.random() < .5 ? pick(PAINTS).id : ''); markRoom();
    let lamp = Math.random() < .7, candle = Math.random() < .6;
    const ceil = Math.random() < .4;
    if (!lamp && !candle && !ceil) lamp = true;    // never leave the room with every light off
    setSwitch('b-lamp', lamp); setSwitch('b-candle', candle); setSwitch('b-ceil', ceil);
    saveState({ room: room.id, paint: curPaint });
    const nm = document.querySelector('.bgo.on .bgo-nm');
    toast((getLang() === 'zh' ? room.zh : room.en) + ' · ' + (nm ? nm.textContent : ''));
    this.classList.remove('spin'); void this.offsetWidth; this.classList.add('spin');
  });

  // Edit mode — single toggle button
  $('b-edit').addEventListener('click', function () {
    const entering = !editMode;
    setEditMode(entering);
    setLocked(!entering);
    if (!entering) clearHoverHighlight();
    this.classList.toggle('eon', entering); ariaToggle(this, entering);
    this.innerHTML = icon(entering ? 'lock' : 'move');
    this.title = entering ? t('editLock') : t('editUnlock');
    $('ebadge').classList.toggle('show', entering);
    document.body.style.cursor = entering ? 'default' : '';
  });

  // --- Lights panel ---
  $('b-lights').addEventListener('click', () => {
    $('lights-panel').classList.toggle('show');
  });
  document.addEventListener('click', e => {
    const lp = $('lights-panel');
    if (lp && !lp.contains(e.target) && e.target.id !== 'b-lights') lp.classList.remove('show');
  });

  // Lamp / candle state lives on the buttons; items read it whenever they are (re)placed
  function syncLights() {
    const lampOn = $('b-lamp').classList.contains('on'), candleOn = $('b-candle').classList.contains('on');
    if (placed['lamp'] && placed['lamp'].g.userData.setOn) placed['lamp'].g.userData.setOn(lampOn);
    CANDLE_IDS.forEach(id => { if (placed[id] && placed[id].g.userData.setOn) placed[id].g.userData.setOn(candleOn); });
    setCeiling($('b-ceil').classList.contains('on'));
  }
  _syncLights = syncLights;

  // Lamp toggle
  $('b-lamp').addEventListener('click', function () {
    const on = this.classList.toggle('on'); ariaToggle(this, on);
    syncLights(); updateLightsBtn();
  });

  // Candles toggle
  $('b-candle').addEventListener('click', function () {
    const on = this.classList.toggle('on'); ariaToggle(this, on);
    syncLights(); updateLightsBtn();
  });

  // Music
  $('b-music').addEventListener('click', () => toggleMusicPanel());
  $('music-close').addEventListener('click', () => $('music-panel').classList.remove('show'));
  // Music source tabs
  document.querySelectorAll('.mtab').forEach(tab => {
    tab.addEventListener('click', () => setMusicSource(tab.dataset.src));
  });
  // Lo-fi player controls
  bindLofiControls();

  // --- Custom playlist URL input ---
  function parseAndLoadURL(url) {
    url = url.trim();
    if (!url) return;
    // Spotify: playlist, album, or track URL
    const spMatch = url.match(/open\.spotify\.com\/(playlist|album|track)\/([a-zA-Z0-9]+)/);
    if (spMatch) {
      const type = spMatch[1], id = spMatch[2];
      const iframe = $('spotify-iframe');
      if (iframe) iframe.src = 'https://open.spotify.com/embed/' + type + '/' + id + '?utm_source=generator&theme=0';
      setMusicSource('spotify');
      try { localStorage.setItem('chilldesk_custom_spotify', url); } catch (e) {}
      return;
    }
    // Bandcamp: album or track URL
    // Can't easily get album ID from URL without fetching page, so embed using link directly
    const bcMatch = url.match(/([a-z0-9-]+\.bandcamp\.com\/(album|track)\/[a-z0-9-]+)/);
    if (bcMatch) {
      // Use Bandcamp's link-based embed
      const iframe = $('bandcamp-iframe');
      if (iframe) iframe.src = 'https://bandcamp.com/EmbeddedPlayer/size=large/bgcol=0a0806/linkcol=dca864/tracklist=true/transparent=true/linkcol=dca864/' + (url.includes('/track/') ? 'track' : 'album') + '=0/';
      // Bandcamp embed needs album ID, link-based won't work easily
      // Fallback: open in new tab
      window.open(url, '_blank');
      return;
    }
    // Unknown URL — try opening in new tab
    window.open(url, '_blank');
  }
  $('music-url-go').addEventListener('click', () => parseAndLoadURL($('music-url').value));
  $('music-url').addEventListener('keydown', e => { if (e.key === 'Enter') parseAndLoadURL($('music-url').value); });
  // Restore saved custom URLs
  try {
    const savedSp = localStorage.getItem('chilldesk_custom_spotify');
    if (savedSp) {
      const m = savedSp.match(/open\.spotify\.com\/(playlist|album|track)\/([a-zA-Z0-9]+)/);
      if (m) { const iframe = $('spotify-iframe'); if (iframe) iframe.setAttribute('data-lazy-src', 'https://open.spotify.com/embed/' + m[1] + '/' + m[2] + '?utm_source=generator&theme=0'); }
    }
  } catch (e) {}

  // --- 3D item click handlers (non-edit mode) ---
  setOnItemClick('player', () => toggleMusic());
  setOnItemClick('lamp', () => $('b-lamp').click());
  CANDLE_IDS.forEach(id => setOnItemClick(id, () => $('b-candle').click()));

  // Rain
  // (handled by ambient panel below)

  // --- Ambient sounds panel ---
  $('b-ambient').addEventListener('click', () => {
    $('ambient-panel').classList.toggle('show');
  });
  // Close ambient panel when clicking outside
  document.addEventListener('click', e => {
    const ap = $('ambient-panel');
    if (ap && !ap.contains(e.target) && e.target.id !== 'b-ambient') ap.classList.remove('show');
  });
  // Wire up each toggle + volume slider in the ambient panel
  const SOUND_NAME_MAP = { rain: 'rain', fire: 'fire', wave: 'wave', bird: 'bird', wind: 'wind' };
  document.querySelectorAll('.amb-row').forEach(row => {
    const sound = row.dataset.sound;
    const tog = row.querySelector('.amb-tog');
    const vol = row.querySelector('.amb-vol');
    if (!sound || !AMBIENT_SOUNDS[sound]) return;
    function toggle() {
      const s = AMBIENT_SOUNDS[sound];
      const isOn = !s.on;
      if (isOn) s.start(); else s.stop();
      tog.classList.toggle('on', isOn);
      tog.setAttribute('aria-checked', isOn ? 'true' : 'false');
      const anyOn = Object.values(AMBIENT_SOUNDS).some(x => x.on);
      $('b-ambient').classList.toggle('on', anyOn);
    }
    tog.addEventListener('click', e => { e.stopPropagation(); toggle(); saveAmbientState(); });
    tog.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); saveAmbientState(); } });
    // Volume slider
    if (vol) {
      vol.addEventListener('input', e => {
        e.stopPropagation();
        setSoundVolume(SOUND_NAME_MAP[sound], parseFloat(vol.value) / 100);
        saveAmbientState();
      });
    }
  });

  // Save/restore ambient sound state
  function saveAmbientState() {
    const state = {};
    document.querySelectorAll('.amb-row').forEach(row => {
      const s = row.dataset.sound, tog = row.querySelector('.amb-tog'), vol = row.querySelector('.amb-vol');
      if (s) state[s] = { on: tog.classList.contains('on'), vol: vol ? parseInt(vol.value) : 70 };
    });
    try { localStorage.setItem('chilldesk_ambient', JSON.stringify(state)); } catch (e) { /* noop */ }
  }
  // Restore ambient state on load
  try {
    const ambState = JSON.parse(localStorage.getItem('chilldesk_ambient'));
    if (ambState) {
      document.querySelectorAll('.amb-row').forEach(row => {
        const s = row.dataset.sound, saved = ambState[s];
        if (!saved || !AMBIENT_SOUNDS[s]) return;
        const tog = row.querySelector('.amb-tog'), vol = row.querySelector('.amb-vol');
        if (vol && saved.vol !== undefined) { vol.value = saved.vol; setSoundVolume(SOUND_NAME_MAP[s], saved.vol / 100); }
        if (saved.on) { AMBIENT_SOUNDS[s].start(); tog.classList.add('on'); tog.setAttribute('aria-checked', 'true'); }
      });
      const anyOn = Object.values(AMBIENT_SOUNDS).some(x => x.on);
      $('b-ambient').classList.toggle('on', anyOn);
    }
  } catch (e) { /* noop */ }

  // Ceiling lantern
  $('b-ceil').addEventListener('click', function () {
    const on = this.classList.toggle('on'); ariaToggle(this, on);
    syncLights(); updateLightsBtn();
  });

  // Highlight lights button when any light is on
  function updateLightsBtn() {
    const anyOn = $('b-lamp').classList.contains('on') || $('b-ceil').classList.contains('on') || $('b-candle').classList.contains('on');
    $('b-lights').classList.toggle('on', anyOn);
  }

  // Brightness
  $('b-bright').addEventListener('click', () => $('brpop').classList.toggle('show'));
  document.addEventListener('click', e => {
    const pp = $('brpop');
    if (!pp.contains(e.target) && e.target.id !== 'b-bright') pp.classList.remove('show');
  });
  $('brs').addEventListener('input', function () {
    $('brv').textContent = this.value;
    applyBr(parseInt(this.value));
  });

  // --- Fullscreen toggle (hide if not supported, e.g. iOS Safari) ---
  if (!document.documentElement.requestFullscreen) {
    $('b-fs').style.display = 'none';
  } else {
    $('b-fs').addEventListener('click', function () {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
        this.classList.add('on');
      } else {
        document.exitFullscreen();
        this.classList.remove('on');
      }
    });
    document.addEventListener('fullscreenchange', () => {
      $('b-fs').classList.toggle('on', !!document.fullscreenElement);
    });
  }

  // --- Reset layout ---
  $('shelf-reset').addEventListener('click', () => {
    Object.keys(placed).forEach(id => removeItem(id));
    DEFAULT_ITEMS.forEach(id => placeItem(id));
    syncLights();
    try { localStorage.removeItem('chilldesk_state'); } catch (e) { /* noop */ }
    buildShelf();
  });

  // --- Toolbar auto-hide ---
  let hideTimer = null;
  function panelIsOpen() {
    return $('shelf').classList.contains('open') || $('bgp').classList.contains('open')
      || $('brpop').classList.contains('show') || $('ambient-panel').classList.contains('show')
      || $('music-panel').classList.contains('show') || $('lights-panel').classList.contains('show')
      || $('help-panel').classList.contains('show') || $('settings-panel').classList.contains('show');
  }
  function resetToolbarHide() {
    $('bar').classList.remove('autohide');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!panelIsOpen()) $('bar').classList.add('autohide');
    }, 4000);
  }
  document.addEventListener('mousemove', resetToolbarHide);
  document.addEventListener('touchstart', resetToolbarHide);
  resetToolbarHide();

  // --- Draggable panels (Spotify & Ambient) ---
  function makeDraggable(panelId, handleId) {
    const panel = $(panelId), handle = $(handleId);
    if (!panel || !handle) return;
    let dx = 0, dy = 0, startX = 0, startY = 0, isDragging = false;
    handle.addEventListener('mousedown', e => {
      if (e.target.tagName === 'BUTTON') return;
      isDragging = true;
      const rect = panel.getBoundingClientRect();
      startX = e.clientX; startY = e.clientY;
      dx = rect.left; dy = rect.top;
      panel.classList.add('dragging');
      e.preventDefault();
    });
    document.addEventListener('mousemove', e => {
      if (!isDragging) return;
      const nx = dx + (e.clientX - startX), ny = dy + (e.clientY - startY);
      panel.style.left = nx + 'px'; panel.style.top = ny + 'px';
      panel.style.right = 'auto'; panel.style.bottom = 'auto';
      panel.style.transform = 'none';
    });
    document.addEventListener('mouseup', () => {
      isDragging = false;
      panel.classList.remove('dragging');
    });
  }
  makeDraggable('music-panel', 'music-header');
  makeDraggable('ambient-panel', 'ambient-header');
  makeDraggable('todo-panel', 'todo-header');

  // --- Todo list ---
  let todos = [];
  try {
    const saved = JSON.parse(localStorage.getItem('chilldesk_todos'));
    if (Array.isArray(saved)) todos = saved;
  } catch (e) {}

  function saveTodos() {
    try { localStorage.setItem('chilldesk_todos', JSON.stringify(todos)); } catch (e) {}
  }

  function renderTodos() {
    const list = $('todo-list');
    list.innerHTML = '';
    todos.forEach((t, i) => {
      const row = document.createElement('div');
      row.className = 'todo-item' + (t.done ? ' done' : '');
      const check = document.createElement('button');
      check.className = 'todo-check' + (t.done ? ' done' : '');
      check.innerHTML = t.done ? icon('check', 11) : ''; check.setAttribute('aria-label', t.done ? 'Mark as not done' : 'Mark as done');
      check.addEventListener('click', () => { todos[i].done = !todos[i].done; saveTodos(); renderTodos(); });
      const text = document.createElement('span');
      text.className = 'todo-text';
      text.textContent = t.text;
      const del = document.createElement('button');
      del.className = 'todo-del';
      del.innerHTML = icon('close', 12); del.setAttribute('aria-label', 'Delete');
      del.addEventListener('click', () => { todos.splice(i, 1); saveTodos(); renderTodos(); });
      row.appendChild(check); row.appendChild(text); row.appendChild(del);
      list.appendChild(row);
    });
    const doneCount = todos.filter(t => t.done).length;
    $('todo-done-count').textContent = doneCount;
    $('todo-clear-row').classList.toggle('show', doneCount > 0);
  }

  function addTodo() {
    const input = $('todo-input');
    const text = input.value.trim();
    if (!text) return;
    todos.push({ text, done: false });
    input.value = '';
    saveTodos(); renderTodos();
  }

  $('todo-add-btn').addEventListener('click', addTodo);
  $('todo-clear').addEventListener('click', e => { e.preventDefault(); todos = todos.filter(t => !t.done); saveTodos(); renderTodos(); });
  $('todo-input').addEventListener('keydown', e => { if (e.key === 'Enter') addTodo(); });
  $('b-todo').addEventListener('click', () => $('todo-panel').classList.toggle('show'));
  $('todo-close').addEventListener('click', () => $('todo-panel').classList.remove('show'));
  renderTodos();

  // --- Help panel ---
  $('b-help').addEventListener('click', () => $('help-panel').classList.toggle('show'));
  document.addEventListener('click', e => {
    const hp = $('help-panel');
    if (hp && !hp.contains(e.target) && e.target.id !== 'b-help') hp.classList.remove('show');
  });

  // --- Settings panel ---
  $('b-settings').addEventListener('click', () => $('settings-panel').classList.toggle('show'));
  // Look: soft / moody
  function updateLookButtons() { document.querySelectorAll('.look-opt').forEach(b => { b.classList.toggle('active', b.dataset.look === curLook); b.textContent = t(b.dataset.look === 'moody' ? 'lookMoody' : 'lookSoft'); }); }
  document.querySelectorAll('.look-opt').forEach(b => b.addEventListener('click', () => { setLook(b.dataset.look); updateLookButtons(); saveState({ look: curLook }); }));
  updateLookButtons();
  // Language option buttons
  function updateLangButtons() {
    document.querySelectorAll('.settings-opt').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.lang === getLang());
    });
  }
  document.querySelectorAll('.settings-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.lang === getLang()) return;
      toggleLang();
      buildShelf();
      document.querySelectorAll('.bgo-nm').forEach(nm => {
        if (nm.dataset.bgId) nm.textContent = tBg(nm.dataset.bgId);
      });
      updateLangButtons(); markRoom(); updateLookButtons();
    });
  });
  updateLangButtons();
  document.addEventListener('click', e => {
    const sp = $('settings-panel');
    if (sp && !sp.contains(e.target) && e.target.id !== 'b-settings') sp.classList.remove('show');
  });

  // --- Keyboard shortcuts ---
  document.addEventListener('keydown', e => {
    // Skip if typing in an input
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    const key = e.key.toLowerCase();
    switch (key) {
      case 'l': $('b-lamp').click(); break;
      case 'c': $('b-ceil').click(); break;
      case 'k': $('b-candle').click(); break;
      case 'm': $('b-music').click(); break;
      case 'a': $('b-ambient').click(); break;
      case 'e': $('b-edit').click(); break;
      case 'i': $('b-items').click(); break;
      case 'b': $('b-bg').click(); break;
      case 'r': $('b-shuffle').click(); break;
      case '.': $('b-bright').click(); break;
      case 'f': $('b-fs').click(); break;
      case 't': $('b-todo').click(); break;
      case 'h': $('b-help').click(); break;
      case 'escape':
        closePanels();
        $('brpop').classList.remove('show');
        $('ambient-panel').classList.remove('show');
        $('lights-panel').classList.remove('show');
        $('help-panel').classList.remove('show');
        $('settings-panel').classList.remove('show');
        if (editMode) $('b-edit').click();
        break;
    }
  });

  // --- Keyboard hint (show briefly on load) ---
  const hint = $('keyhint');
  if (hint) {
    setTimeout(() => hint.classList.add('show'), 1500);
    setTimeout(() => hint.classList.remove('show'), 6000);
  }
}
