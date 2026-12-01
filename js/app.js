import { SPEC, SIDES, pt2mm, mm2pt, MM } from './spec.js';
import { registerCmyk, cmykOf, rgbToCmyk, hexToRgb, SWATCHES, exportRegistry, importRegistry } from './color.js';
import {
  FAMILIES, WEIGHT_LABEL, FALLBACK_ID, loadFont, fontInfo, familyOf, cssFamily, addCustomFont,
  serializeCustomFonts, restoreCustomFonts,
} from './fonts.js';
import { recordCanvas, transformGroups } from './recorder.js';
import { buildPrintFile } from './export-print.js';
import { STARTERS } from './starters.js';
import { t, setLang, getLang, LANGS, onLangChange, applyStatic } from './i18n.js';
import { TEXT_PRESETS, SIZE_PRESETS, MIN_PRINT_PT } from './presets.js';
import { runPreflight } from './preflight.js';

const TRIM = SPEC.trimInset, SAFE = SPEC.safeInset;
const PROPS = ['name', 'fontId', 'kind', 'qrText', 'uid', 'role', 'layerLocked', 'qrModules', 'qrDetected'];
const CLIP_MARK = 'bizcard-objects:';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 10);
const round1 = (v) => Math.round(v * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

// ---------------------------------------------------------------- icons
const I = {
  text: '<path d="M3 3.5h10M8 3.5v9.5M6 13h4"/>',
  rect: '<rect x="2.5" y="3.5" width="11" height="9" rx="1"/>',
  ellipse: '<circle cx="8" cy="8" r="5.5"/>',
  line: '<path d="M3 13L13 3"/>',
  image: '<rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><circle cx="6" cy="6" r="1.2"/><path d="M2.5 11l3.5-3.5 3 3 2-2 2.5 2.5"/>',
  qr: '<rect x="2.5" y="2.5" width="4" height="4"/><rect x="9.5" y="2.5" width="4" height="4"/><rect x="2.5" y="9.5" width="4" height="4"/><path d="M9.5 9.5h1.8v1.8H9.5zM11.7 11.7h1.8v1.8h-1.8z"/>',
  group: '<rect x="2.5" y="2.5" width="11" height="11" rx="1" stroke-dasharray="2 1.6"/>',
  vector: '<path d="M3 13L8 3l5 10z"/>',
  eye: '<path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/>',
  eyeOff: '<path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><path d="M2.5 13.5l11-11"/>',
  lock: '<rect x="3.5" y="7" width="9" height="6.5" rx="1"/><path d="M5.5 7V5a2.5 2.5 0 015 0v2"/>',
  unlock: '<rect x="3.5" y="7" width="9" height="6.5" rx="1"/><path d="M5.5 7V5a2.5 2.5 0 014.9-.7"/>',
  page: '<rect x="3.5" y="2.5" width="9" height="11" rx="1"/>',
  check: '<path d="M3.5 8.5l3 3 6-7"/>',
  plus: '<path d="M8 3v10M3 8h10"/>',
  minus: '<path d="M3 8h10"/>',
  sun: '<circle cx="8" cy="8" r="3"/><path d="M8 1.5V3M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1"/>',
  moon: '<path d="M13.5 9.6A5.8 5.8 0 016.4 2.5a5.8 5.8 0 107.1 7.1z"/>',
  system: '<rect x="2" y="3" width="12" height="8.5" rx="1"/><path d="M6 14h4M8 11.5V14"/>',
  aL: '<path d="M2.5 2v12"/><rect x="5" y="4" width="8" height="3" rx=".5"/><rect x="5" y="9" width="5" height="3" rx=".5"/>',
  aH: '<path d="M8 2v12"/><rect x="3" y="4" width="10" height="3" rx=".5"/><rect x="5" y="9" width="6" height="3" rx=".5"/>',
  aR: '<path d="M13.5 2v12"/><rect x="3" y="4" width="8" height="3" rx=".5"/><rect x="6" y="9" width="5" height="3" rx=".5"/>',
  aT: '<path d="M2 2.5h12"/><rect x="4" y="5" width="3" height="8" rx=".5"/><rect x="9" y="5" width="3" height="5" rx=".5"/>',
  aV: '<path d="M2 8h12"/><rect x="4" y="3" width="3" height="10" rx=".5"/><rect x="9" y="5" width="3" height="6" rx=".5"/>',
  aB: '<path d="M2 13.5h12"/><rect x="4" y="3" width="3" height="8" rx=".5"/><rect x="9" y="6" width="3" height="5" rx=".5"/>',
  dH: '<path d="M2 2.5v11M14 2.5v11"/><rect x="6.5" y="4.5" width="3" height="7" rx=".5"/>',
  dV: '<path d="M2.5 2h11M2.5 14h11"/><rect x="4.5" y="6.5" width="7" height="3" rx=".5"/>',
  tL: '<path d="M2.5 4h11M2.5 8h7M2.5 12h9"/>',
  tC: '<path d="M2.5 4h11M4.5 8h7M3.5 12h9"/>',
  tR: '<path d="M2.5 4h11M6.5 8h7M4.5 12h9"/>',
  underline: '<path d="M5 2.5v4.5a3 3 0 006 0V2.5M4 13.5h8"/>',
  front: '<path d="M8 13V5M4.5 8.5L8 5l3.5 3.5M3 2.5h10"/>',
  forward: '<path d="M8 13V4M4.5 7.5L8 4l3.5 3.5"/>',
  backward: '<path d="M8 3v9M4.5 8.5L8 12l3.5-3.5"/>',
  back: '<path d="M8 3v8M4.5 7.5L8 11l3.5-3.5M3 13.5h13"/>',
  rotate: '<path d="M12.5 8A4.5 4.5 0 114 5.5"/><path d="M4 2.5v3h3"/>',
  radius: '<path d="M3 13V8a5 5 0 015-5h5"/>',
  opacity: '<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5v11" /><path d="M8 4h3M8 6.5h4.5M8 9h4.5M8 11.5h3" opacity=".6"/>',
  strokeW: '<path d="M2.5 4h11" stroke-width="1"/><path d="M2.5 8h11" stroke-width="2"/><path d="M2.5 12.5h11" stroke-width="3"/>',
  lineH: '<path d="M2.5 2.5h11M2.5 13.5h11M8 5v6M6 7l2-2 2 2M6 9l2 2 2-2"/>',
  letterS: '<path d="M2.5 3v10M13.5 3v10M5.5 11l2.5-6 2.5 6M6.3 9h3.4"/>',
  fontSize: '<path d="M2 12l3-8 3 8M3 9.5h4M9.5 12l2.2-5.5L14 12M10.3 10.3h2.8"/>',
};
const svg = (name, extra = '') => `<svg viewBox="0 0 16 16" ${extra}>${I[name] || ''}</svg>`;

fabric.Object.prototype.set({
  transparentCorners: false, cornerColor: '#ffffff', cornerStrokeColor: '#0d99ff', borderColor: '#0d99ff',
  cornerSize: 8, cornerStyle: 'rect', padding: 0, borderScaleFactor: 1.2,
});
fabric.Object.NUM_FRACTION_DIGITS = 4;

// ---------------------------------------------------------------- state
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
};
const state = {
  side: 'front',
  orientation: 'landscape',
  zoom: 2.4,
  snap: store.get('bizcard-snap', true),
  guides: { bleed: true, trim: true, safe: true, shade: true, ...store.get('bizcard-guides', {}) },
  theme: store.get('bizcard-theme-mode', 'system'),
  canvases: {},
  history: { front: { stack: [], idx: -1 }, back: { stack: [], idx: -1 } },
  suspend: 0,
  exporting: false,
  clipboard: null,
  refs: { front: null, back: null },
  people: [], // 여러 명 내보내기 명단 [{ id, values: { role: text } }]
};
const cv = () => state.canvases[state.side];
const dims = () => (state.orientation === 'portrait' ? { W: SPEC.bleedH, H: SPEC.bleedW } : { W: SPEC.bleedW, H: SPEC.bleedH });
const sideLabel = (s) => t(s === 'front' ? 'side.front' : 'side.back');

// ---------------------------------------------------------------- theme
const media = window.matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const dark = state.theme === 'dark' || (state.theme === 'system' && media.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  try { localStorage.setItem('bizcard-theme', state.theme); } catch (e) { /* ignore */ }
  const icon = { system: 'system', light: 'sun', dark: 'moon' }[state.theme];
  const btn = $('#btnTheme');
  btn.innerHTML = svg(icon);
  btn.title = `${t('tb.theme')}: ${t('theme.' + state.theme)}`;
  btn.setAttribute('aria-label', btn.title);
}
media.addEventListener('change', () => state.theme === 'system' && applyTheme());

// ---------------------------------------------------------------- canvas
function createCanvas(side) {
  const { W, H } = dims();
  const c = new fabric.Canvas('cv-' + side, {
    width: W, height: H, backgroundColor: '#ffffff', preserveObjectStacking: true,
    selectionColor: 'rgba(13,153,255,.08)', selectionBorderColor: '#0d99ff', selectionLineWidth: 1, stopContextMenu: false, fireRightClick: false,
  });
  c.cardW = W; c.cardH = H;
  c.side = side;
  c.on('after:render', ({ ctx }) => drawGuides(c, ctx));
  c.on('selection:created', onSelection);
  c.on('selection:updated', onSelection);
  c.on('selection:cleared', onSelection);
  c.on('object:moving', (e) => { smartSnap(e.target, e.e); renderPropsLive(); });
  c.on('object:scaling', () => renderPropsLive());
  c.on('object:rotating', () => renderPropsLive());
  c.on('object:modified', (e) => { normalizeScale(e.target); commit(); renderProps(); });
  c.on('mouse:up', () => { if (c._snapLines) { c._snapLines = null; c.requestRenderAll(); } });
  c.on('mouse:down', (e) => altDragDuplicate(c, e));
  c.on('mouse:dblclick', (e) => {
    const o = e.target;
    if (o && o.type === 'textbox' && !o.isEditing) { o.enterEditing(); o.selectAll(); }
  });
  c.on('object:added', () => { if (!state.suspend) { renderLayers(); renderPages(); } });
  c.on('object:removed', () => { if (!state.suspend) { renderLayers(); renderPages(); } });
  c.on('text:changed', () => renderLayers());
  c.on('text:editing:exited', () => { commit(); renderProps(); });
  return c;
}

function drawGuides(c, ctx) {
  if (state.exporting) return;
  const g = state.guides;
  const W = c.cardW, H = c.cardH;
  const v = c.viewportTransform;
  const z = c.getZoom();
  ctx.save();
  ctx.transform(v[0], v[1], v[2], v[3], v[4], v[5]);
  if (g.shade) {
    ctx.fillStyle = 'rgba(30,40,70,0.10)';
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.rect(TRIM, TRIM, W - 2 * TRIM, H - 2 * TRIM);
    ctx.fill('evenodd');
  }
  ctx.lineWidth = 1 / z;
  if (g.trim) {
    ctx.setLineDash([5 / z, 3 / z]);
    ctx.strokeStyle = '#00b4d8';
    ctx.strokeRect(TRIM, TRIM, W - 2 * TRIM, H - 2 * TRIM);
  }
  if (g.safe) {
    ctx.setLineDash([3 / z, 3 / z]);
    ctx.strokeStyle = '#e0218a';
    ctx.strokeRect(SAFE, SAFE, W - 2 * SAFE, H - 2 * SAFE);
  }
  ctx.setLineDash([]);
  if (g.bleed) {
    ctx.strokeStyle = '#e5484d';
    ctx.lineWidth = 1.5 / z;
    ctx.strokeRect(0.75 / z, 0.75 / z, W - 1.5 / z, H - 1.5 / z);
  }
  if (c._snapLines) {
    ctx.strokeStyle = '#f24822';
    ctx.fillStyle = '#f24822';
    ctx.lineWidth = 1 / z;
    for (const l of c._snapLines) {
      ctx.beginPath();
      if (l.x != null) { ctx.moveTo(l.x, l.a); ctx.lineTo(l.x, l.b); } else { ctx.moveTo(l.a, l.y); ctx.lineTo(l.b, l.y); }
      ctx.stroke();
      // 끝점 표시 (Figma 스타일 x 마커)
      const s = 2.5 / z;
      for (const p of l.x != null ? [[l.x, l.a], [l.x, l.b]] : [[l.a, l.y], [l.b, l.y]]) {
        ctx.beginPath();
        ctx.moveTo(p[0] - s, p[1] - s); ctx.lineTo(p[0] + s, p[1] + s);
        ctx.moveTo(p[0] + s, p[1] - s); ctx.lineTo(p[0] - s, p[1] + s);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- smart snapping
function boundsOf(o) {
  const b = o.getBoundingRect(true, true);
  return { l: b.left, t: b.top, r: b.left + b.width, b: b.top + b.height, cx: b.left + b.width / 2, cy: b.top + b.height / 2 };
}
function smartSnap(o, evt) {
  const c = o.canvas;
  c._snapLines = null;
  if (!state.snap || (evt && (evt.metaKey || evt.ctrlKey))) return;
  const W = c.cardW, H = c.cardH;
  const th = 5 / c.getZoom();
  const skip = new Set(o.type === 'activeSelection' ? o.getObjects() : [o]);
  const others = c.getObjects().filter((x) => !skip.has(x) && x.visible !== false).map(boundsOf);
  const card = { l: 0, t: 0, r: W, b: H, cx: W / 2, cy: H / 2 };
  const cardX = [0, TRIM, SAFE, W / 2, W - SAFE, W - TRIM, W];
  const cardY = [0, TRIM, SAFE, H / 2, H - SAFE, H - TRIM, H];
  const tx = [...cardX.map((v) => ({ v, card: true })), ...others.flatMap((r) => [r.l, r.cx, r.r].map((v) => ({ v, r })))];
  const ty = [...cardY.map((v) => ({ v, card: true })), ...others.flatMap((r) => [r.t, r.cy, r.b].map((v) => ({ v, r })))];
  let b = boundsOf(o);
  const best = (cands, targets) => {
    let m = null;
    for (const cv0 of cands) for (const tg of targets) {
      const d = tg.v - cv0;
      if (Math.abs(d) < th && (!m || Math.abs(d) < Math.abs(m.d))) m = { d, v: tg.v };
    }
    return m;
  };
  const mx = best([b.l, b.cx, b.r], tx);
  const my = best([b.t, b.cy, b.b], ty);
  if (mx) o.left += mx.d;
  if (my) o.top += my.d;
  if (!mx && !my) return;
  o.setCoords();
  b = boundsOf(o);
  const lines = [];
  const near = (a, v) => Math.abs(a - v) < 0.01;
  if (mx) {
    const hits = tx.filter((tg) => near(tg.v, mx.v));
    let a = b.t, z = b.b;
    for (const h of hits) {
      if (h.card) { a = Math.min(a, 0); z = Math.max(z, H); } else { a = Math.min(a, h.r.t); z = Math.max(z, h.r.b); }
    }
    lines.push({ x: mx.v, a, b: z });
  }
  if (my) {
    const hits = ty.filter((tg) => near(tg.v, my.v));
    let a = b.l, z = b.r;
    for (const h of hits) {
      if (h.card) { a = Math.min(a, 0); z = Math.max(z, W); } else { a = Math.min(a, h.r.l); z = Math.max(z, h.r.r); }
    }
    lines.push({ y: my.v, a, b: z });
  }
  c._snapLines = lines;
  void card;
}

// ⌥ + 드래그: 제자리에 복사본을 남기고 원본을 끌기 (Figma 방식)
function altDragDuplicate(c, e) {
  const o = e.target;
  if (!e.e || !e.e.altKey || !o || o.isEditing || o.type === 'activeSelection') return;
  const idx = c.getObjects().indexOf(o);
  o.clone((cl) => {
    cl.set({ uid: uid() });
    if (cl.kind === 'qr') cl.setControlsVisibility({ mt: false, mb: false, ml: false, mr: false });
    state.suspend++;
    c.insertAt(cl, idx);
    state.suspend--;
    // 끌고 있는 쪽(원본)을 새 이름으로 — 레이어 목록에서 복사본처럼 보이게
    const keepName = o.name;
    o.name = nextName(keepName || o.type);
    cl.name = keepName;
    renderLayers();
  }, PROPS);
}

function normalizeScale(o) {
  if (o && o.type === 'textbox' && (o.scaleX !== 1 || o.scaleY !== 1)) {
    o.set({ fontSize: round1(o.fontSize * o.scaleY), width: o.width * o.scaleX, scaleX: 1, scaleY: 1 });
    o.setCoords();
  }
}

// ---------------------------------------------------------------- zoom / view
function setZoom(z) {
  state.zoom = Math.max(0.25, Math.min(16, z));
  for (const s of SIDES) {
    const c = state.canvases[s];
    c.setZoom(state.zoom);
    c.setDimensions({ width: Math.round(c.cardW * state.zoom), height: Math.round(c.cardH * state.zoom) });
  }
  $('#zoomFit').textContent = Math.round(state.zoom * 100) + '%';
}
function fitZoom() {
  const el = $('#stageScroll');
  const { W, H } = dims();
  return Math.max(0.25, Math.min((el.clientWidth - 80) / W, (el.clientHeight - 100) / H, 8));
}
function zoomToSelection() {
  const o = cv().getActiveObject();
  if (!o) return setZoom(fitZoom());
  const b = o.getBoundingRect(true, true);
  const el = $('#stageScroll');
  setZoom(Math.min((el.clientWidth - 120) / Math.max(b.width, 4), (el.clientHeight - 120) / Math.max(b.height, 4)));
  requestAnimationFrame(() => {
    const wrap = $('#wrap-' + state.side);
    const r = wrap.getBoundingClientRect(), sr = el.getBoundingClientRect();
    el.scrollLeft += r.left - sr.left + (b.left + b.width / 2) * state.zoom - el.clientWidth / 2;
    el.scrollTop += r.top - sr.top + (b.top + b.height / 2) * state.zoom - el.clientHeight / 2;
  });
}

function switchSide(side) {
  if (side === state.side) return;
  cv().discardActiveObject().requestRenderAll();
  state.side = side;
  for (const s of SIDES) $('#wrap-' + s).hidden = s !== side;
  renderPages(); renderLayers(); renderProps();
}

function setOrientation(o) {
  state.orientation = o;
  const { W, H } = dims();
  for (const s of SIDES) {
    const c = state.canvases[s];
    c.cardW = W; c.cardH = H;
    c.getObjects().forEach((x) => x.setCoords());
  }
  setZoom(fitZoom());
  renderChrome();
  SIDES.forEach((s) => state.canvases[s].requestRenderAll());
  autosave();
}

// ---------------------------------------------------------------- history
function cleanJSON(c) {
  const j = c.toJSON(PROPS);
  delete j.backgroundImage; delete j.overlayImage;
  return j;
}
function snapshot(c) { return JSON.stringify(cleanJSON(c)); }
function commit(side = state.side) {
  if (state.suspend) return;
  const h = state.history[side];
  const snap = snapshot(state.canvases[side]);
  if (h.stack[h.idx] === snap) return;
  h.stack = h.stack.slice(0, h.idx + 1);
  h.stack.push(snap);
  if (h.stack.length > 100) h.stack.shift();
  h.idx = h.stack.length - 1;
  renderLayers(); renderPages();
  autosave();
}
async function loadJSON(c, json) {
  state.suspend++;
  try {
    await ensureFonts(typeof json === 'string' ? JSON.parse(json) : json);
    await new Promise((res) => c.loadFromJSON(json, res));
    c.getObjects().forEach(applyLockState);
    c.getObjects().forEach((o) => { if (o.kind === 'qr') o.setControlsVisibility({ mt: false, mb: false, ml: false, mr: false }); });
    applyRef(c.side);
    c.renderAll();
  } finally {
    state.suspend--;
  }
}
async function undo() {
  const h = state.history[state.side];
  if (h.idx <= 0) return;
  h.idx--;
  await loadJSON(cv(), h.stack[h.idx]);
  renderLayers(); renderPages(); renderProps(); autosave();
}
async function redo() {
  const h = state.history[state.side];
  if (h.idx >= h.stack.length - 1) return;
  h.idx++;
  await loadJSON(cv(), h.stack[h.idx]);
  renderLayers(); renderPages(); renderProps(); autosave();
}

// ---------------------------------------------------------------- fonts
function collectFontIds(json) {
  const ids = new Set();
  const walk = (o) => { if (o.fontId) ids.add(o.fontId); (o.objects || []).forEach(walk); };
  (json.objects || []).forEach(walk);
  return ids;
}
async function ensureFonts(json) {
  const ids = collectFontIds(json);
  ids.add(FALLBACK_ID);
  await Promise.all([...ids].map((id) => loadFont(id).catch(() => toast(t('font.loadFail', { id })))));
}
async function applyFont(o, id) {
  toast(t('font.loading'), 800);
  await loadFont(id);
  fabric.util.clearFabricFontCache();
  o.set({ fontId: id, fontFamily: cssFamily(id) });
  if (o.initDimensions) o.initDimensions();
  o.setCoords();
  if (o.canvas) o.canvas.requestRenderAll();
}

// ---------------------------------------------------------------- objects
function centerIn(o) {
  const c = cv();
  o.set({ left: (c.cardW - o.getScaledWidth()) / 2, top: (c.cardH - o.getScaledHeight()) / 2 });
}
function nextName(base, c = cv()) {
  const names = new Set(c.getObjects().map((o) => o.name));
  if (!names.has(base)) return base;
  let i = 2;
  while (names.has(`${base} ${i}`)) i++;
  return `${base} ${i}`;
}
function add(o, { center = true, select = true } = {}) {
  o.set({ uid: o.uid || uid() });
  if (center) centerIn(o);
  cv().add(o);
  if (select) cv().setActiveObject(o);
  cv().requestRenderAll();
  commit();
}

async function makeText(text, opts = {}) {
  const fontId = opts.fontId || 'f-pretendard-400';
  await loadFont(fontId);
  const hex = registerCmyk(opts.cmyk || [0, 0, 0, 100]);
  return new fabric.Textbox(text, {
    fontFamily: cssFamily(fontId), fontId, fontSize: opts.size || 9, fill: hex,
    width: opts.width || mm2pt(50), textAlign: opts.align || 'left', lineHeight: opts.lineHeight || 1.25,
    charSpacing: opts.charSpacing || 0, editingBorderColor: '#0d99ff', cursorColor: '#0d99ff',
    left: opts.left ?? 0, top: opts.top ?? 0, name: opts.name || nextName(t('obj.text')), role: opts.role, uid: uid(),
  });
}

function makeQrPath(text, size, hex) {
  const qr = qrcode(0, 'M');
  qr.addData(unescape(encodeURIComponent(text)));
  qr.make();
  const n = qr.getModuleCount();
  const m = size / n;
  let d = '';
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (qr.isDark(r, c)) {
        let e = c;
        while (e < n && qr.isDark(r, e)) e++;
        d += `M${c * m} ${r * m}H${e * m}V${(r + 1) * m}H${c * m}Z`;
        c = e;
      } else c++;
    }
  }
  const p = new fabric.Path(d, { fill: hex, stroke: null });
  p.qrModules = n;
  return p;
}
function makeQr(text, opts = {}) {
  const hex = registerCmyk(opts.cmyk || [0, 0, 0, 100]);
  const p = makeQrPath(text, opts.size || mm2pt(16), hex);
  p.set({ kind: 'qr', qrText: text, name: opts.name || nextName(t('obj.qr')), left: opts.left ?? 0, top: opts.top ?? 0, lockUniScaling: true });
  p.setControlsVisibility({ mt: false, mb: false, ml: false, mr: false });
  return p;
}
function updateQr(o, text) {
  const c = o.canvas;
  const np = makeQr(text, { size: o.getScaledWidth(), cmyk: cmykOf(o.fill), name: o.name, left: o.left, top: o.top });
  np.set({ uid: o.uid, angle: o.angle, opacity: o.opacity });
  const idx = c.getObjects().indexOf(o);
  state.suspend++;
  c.remove(o);
  c.insertAt(np, idx);
  state.suspend--;
  c.setActiveObject(np);
  c.requestRenderAll();
  commit();
}

async function addByType(type) {
  if (type === 'text') {
    const o = await makeText(t('defaultText'), { size: 9 });
    add(o);
    o.enterEditing(); o.selectAll();
    return;
  }
  if (type === 'rect') return add(new fabric.Rect({ width: mm2pt(30), height: mm2pt(15), fill: registerCmyk([0, 0, 0, 20]), strokeWidth: 0, rx: 0, ry: 0, name: nextName(t('obj.rect')), strokeUniform: true }));
  if (type === 'circle') return add(new fabric.Ellipse({ rx: mm2pt(8), ry: mm2pt(8), fill: registerCmyk([0, 0, 0, 20]), strokeWidth: 0, name: nextName(t('obj.ellipse')), strokeUniform: true }));
  if (type === 'line') return add(new fabric.Line([0, 0, mm2pt(40), 0], { stroke: registerCmyk([0, 0, 0, 100]), strokeWidth: 0.5, name: nextName(t('obj.line')), strokeUniform: true }));
  if (type === 'image') return $('#fileImage').click();
  if (type === 'qr') {
    const v = await prompt2(t('qr.title'), [{ key: 'text', label: t('qr.label'), value: 'https://' }], [{ label: t('qr.vcard'), value: 'vcard' }]);
    if (!v) return;
    return add(makeQr(v._action === 'vcard' ? buildVCard() : v.text));
  }
}

/** 명함 크기 비율이면 카드에 꽉 맞추고, 아니면 25mm 크기로 가운데 배치. true = 카드에 맞춤 */
function placeNew(o, w, h) {
  const c = cv();
  const W = c.cardW, H = c.cardH;
  const r = w / h;
  const near = (a, b, tol) => Math.abs(a - b) / b < tol;
  if (near(r, W / H, 0.012)) { o.set({ left: 0, top: 0, scaleX: W / w, scaleY: H / h }); return true; }
  const tw = W - 2 * TRIM, th = H - 2 * TRIM;
  if (near(r, tw / th, 0.02)) { o.set({ left: TRIM, top: TRIM, scaleX: tw / w, scaleY: th / h }); return true; }
  const s = mm2pt(25) / Math.max(w, h);
  o.set({ scaleX: s, scaleY: s });
  return false;
}
function addSvgString(txt, base) {
  return new Promise((resolve) => {
    fabric.loadSVGFromString(txt, (objs, opts) => {
      if (!objs || !objs.length) { resolve(false); return; }
      const g = fabric.util.groupSVGElements(objs, opts);
      g.set({ name: nextName(`${t('obj.logo')} ${base}`.trim()), kind: 'svg' });
      const fitted = placeNew(g, g.width, g.height);
      add(g, { center: !fitted });
      resolve(true);
    });
  });
}
async function addImageFile(file) {
  const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name || '');
  const base = (file.name || '').replace(/\.[^.]+$/, '').replace(/^image$/, '');
  if (isSvg) return addSvgString(await file.text(), base);
  const url = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(file); });
  const img = await new Promise((resolve) => fabric.Image.fromURL(url, resolve));
  if (!img || !img.width || !img.height) {
    toast(t('paste.unsupported'), 3500);
    return false;
  }
  img.set({ name: nextName(`${t('obj.image')} ${base}`.trim()) });
  const fitted = placeNew(img, img.width, img.height);
  add(img, { center: !fitted });
  detectQrInImage(img);
  return true;
}

// ---- QR 이미지 감지 → 인쇄용 벡터 QR로 바꾸기 (업체 가이드: QR은 래스터화하지 말 것)
async function decodeQr(el) {
  if (!('BarcodeDetector' in window)) return null;
  try {
    const det = new window.BarcodeDetector({ formats: ['qr_code'] });
    const res = await det.detect(el);
    if (!res.length) return null;
    const bb = res[0].boundingBox;
    const w = el.naturalWidth || el.width, h = el.naturalHeight || el.height;
    return { text: res[0].rawValue, box: bb && w ? [bb.x / w, bb.y / h, bb.width / w, bb.height / h] : null };
  } catch (e) { return null; }
}
async function detectQrInImage(img) {
  const found = await decodeQr(img.getElement());
  if (!found) return;
  const text = found.text;
  img.qrDetected = text;
  img.qrBox = found.box;
  commit();
  renderProps();
  const ok = await confirm2(t('qr.detectedTitle'), esc(t('qr.detectedBody', { text: text.length > 80 ? text.slice(0, 80) + '…' : text })), t('props.qrVectorize'));
  if (ok) vectorizeQr(img);
}
function vectorizeQr(o) {
  const c = o.canvas || cv();
  const text = o.qrDetected;
  if (!text) return null;
  let b = o.getBoundingRect(true, true);
  // 이미지 안의 실제 코드 영역(흰 여백 제외)에 맞추기 — 회전 없는 이미지일 때
  if (o.qrBox && !(o.angle % 360)) {
    const [fx, fy, fw, fh] = o.qrBox;
    b = { left: b.left + fx * b.width, top: b.top + fy * b.height, width: fw * b.width, height: fh * b.height };
  }
  const size = Math.min(b.width, b.height);
  const q = makeQr(text, { size, left: b.left + (b.width - size) / 2, top: b.top + (b.height - size) / 2, name: o.name.startsWith(t('obj.image')) ? nextName(t('obj.qr'), c) : o.name });
  q.set({ uid: uid() });
  const idx = c.getObjects().indexOf(o);
  state.suspend++;
  c.remove(o);
  c.insertAt(q, idx);
  state.suspend--;
  if (c === cv()) c.setActiveObject(q);
  c.requestRenderAll();
  commit(c.side);
  renderProps();
  return q;
}

function applyLockState(o) {
  if (!o) return;
  const locked = !!o.layerLocked;
  o.set({ selectable: !locked, evented: !locked });
}

// ---------------------------------------------------------------- selection ops
function selected() { return cv().getActiveObjects(); }
function reselect(objs) {
  const c = cv();
  if (!objs.length) return;
  if (objs.length === 1) c.setActiveObject(objs[0]);
  else c.setActiveObject(new fabric.ActiveSelection(objs, { canvas: c }));
  c.requestRenderAll();
}
/** 선택을 풀고 절대 좌표에서 작업한 뒤 다시 선택 */
function withAbsolute(fn) {
  const c = cv();
  const objs = selected();
  if (!objs.length) return;
  c.discardActiveObject();
  fn(objs);
  objs.forEach((o) => o.setCoords());
  reselect(objs);
  commit(); renderProps();
}
function alignTo(kind) {
  withAbsolute((objs) => {
    const c = cv();
    const W = c.cardW, H = c.cardH;
    let ref;
    if (objs.length === 1) ref = { l: SAFE, t: SAFE, r: W - SAFE, b: H - SAFE, cx: W / 2, cy: H / 2 };
    else {
      const bs = objs.map(boundsOf);
      ref = { l: Math.min(...bs.map((b) => b.l)), t: Math.min(...bs.map((b) => b.t)), r: Math.max(...bs.map((b) => b.r)), b: Math.max(...bs.map((b) => b.b)) };
      ref.cx = (ref.l + ref.r) / 2; ref.cy = (ref.t + ref.b) / 2;
    }
    for (const o of objs) {
      const b = boundsOf(o);
      if (kind === 'left') o.left += ref.l - b.l;
      if (kind === 'hcenter') o.left += ref.cx - b.cx;
      if (kind === 'right') o.left += ref.r - b.r;
      if (kind === 'top') o.top += ref.t - b.t;
      if (kind === 'vcenter') o.top += ref.cy - b.cy;
      if (kind === 'bottom') o.top += ref.b - b.b;
    }
  });
}
function distribute(axis) {
  if (selected().length < 3) return;
  withAbsolute((objs) => {
    const k = axis === 'h' ? ['l', 'r', 'left'] : ['t', 'b', 'top'];
    const items = objs.map((o) => ({ o, b: boundsOf(o) })).sort((a, b) => a.b[k[0]] - b.b[k[0]]);
    const start = items[0].b[k[0]], end = Math.max(...items.map((i) => i.b[k[1]]));
    const total = items.reduce((s, i) => s + (i.b[k[1]] - i.b[k[0]]), 0);
    const gap = (end - start - total) / (items.length - 1);
    let cur = start;
    for (const i of items) {
      i.o[k[2]] += cur - i.b[k[0]];
      cur += i.b[k[1]] - i.b[k[0]] + gap;
    }
  });
}
function flip(axis) {
  const objs = selected();
  if (!objs.length) return;
  objs.forEach((o) => o.set(axis === 'h' ? { flipX: !o.flipX } : { flipY: !o.flipY }));
  cv().requestRenderAll(); commit();
}
function groupSel() {
  const c = cv();
  const o = c.getActiveObject();
  if (!o || o.type !== 'activeSelection') return;
  const g = o.toGroup();
  g.set({ name: nextName(t('obj.group')), uid: uid() });
  c.requestRenderAll(); commit(); renderProps();
}
function ungroupSel() {
  const c = cv();
  const o = c.getActiveObject();
  if (!o || o.type !== 'group' || o.kind === 'svg' && false) return;
  o.toActiveSelection();
  c.getActiveObjects().forEach((x) => x.set({ uid: x.uid || uid(), name: x.name || nextName(x.type) }));
  c.requestRenderAll(); commit(); renderProps();
}
function arrange(kind) {
  const c = cv();
  const o = c.getActiveObject();
  if (!o) return;
  if (kind === 'front') o.bringToFront();
  if (kind === 'forward') o.bringForward();
  if (kind === 'backward') o.sendBackwards();
  if (kind === 'back') o.sendToBack();
  c.requestRenderAll(); commit();
}
function toggleHidden() {
  const c = cv();
  const objs = selected();
  if (!objs.length) return;
  c.discardActiveObject();
  objs.forEach((o) => (o.visible = o.visible === false));
  c.requestRenderAll(); commit(); renderProps();
}
function toggleLock() {
  const c = cv();
  const objs = selected();
  if (!objs.length) return;
  c.discardActiveObject();
  objs.forEach((o) => { o.layerLocked = !o.layerLocked; applyLockState(o); });
  c.requestRenderAll(); commit(); renderProps();
}
function removeSelected() {
  const c = cv();
  const objs = selected();
  if (!objs.length) return;
  c.discardActiveObject();
  state.suspend++;
  objs.forEach((o) => c.remove(o));
  state.suspend--;
  c.requestRenderAll();
  commit(); renderProps();
}
function cloneObj(o) { return new Promise((res) => o.clone((cl) => res(cl), PROPS)); }
async function duplicate() {
  const c = cv();
  const objs = selected();
  if (!objs.length) return;
  c.discardActiveObject();
  const copies = [];
  for (const o of objs) {
    const cl = await cloneObj(o);
    cl.set({ left: o.left + mm2pt(2), top: o.top + mm2pt(2), uid: uid(), name: nextName(o.name || o.type) });
    if (cl.kind === 'qr') cl.setControlsVisibility({ mt: false, mb: false, ml: false, mr: false });
    state.suspend++;
    c.add(cl);
    state.suspend--;
    copies.push(cl);
  }
  reselect(copies);
  commit(); renderProps();
}
async function copyToOtherSide() {
  const objs = selected();
  if (!objs.length) return;
  const other = state.side === 'front' ? 'back' : 'front';
  const c = cv();
  c.discardActiveObject();
  for (const o of objs) {
    const cl = await cloneObj(o);
    cl.set({ uid: uid() });
    state.canvases[other].add(cl);
  }
  reselect(objs);
  commit(other);
  toast(t('props.copied', { side: sideLabel(other) }));
}
function selectAll() {
  const c = cv();
  const objs = c.getObjects().filter((o) => o.visible !== false && !o.layerLocked);
  c.discardActiveObject();
  reselect(objs);
}

// ---------------------------------------------------------------- clipboard
function serializeSelection() {
  const c = cv();
  const objs = selected();
  if (!objs.length) return null;
  c.discardActiveObject();
  const data = objs.map((o) => o.toObject(PROPS));
  reselect(objs);
  return { side: state.side, objects: data };
}
const clipEvent = { fired: false, timer: 0 };
function onCopy(e, cut = false) {
  clipEvent.fired = true;
  if (isTextEntry() || cv().getActiveObject()?.isEditing) return;
  const data = serializeSelection();
  if (!data) return;
  state.clipboard = data;
  try { e.clipboardData.setData('text/plain', CLIP_MARK + JSON.stringify(data)); } catch (err) { /* ignore */ }
  e.preventDefault();
  if (cut) removeSelected();
}
async function pasteObjects(data, at = null) {
  const c = cv();
  await ensureFonts({ objects: data.objects });
  const objs = await new Promise((res) => fabric.util.enlivenObjects(data.objects, res));
  const offset = data.side === state.side ? mm2pt(2) : 0;
  c.discardActiveObject();
  state.suspend++;
  for (const o of objs) {
    o.set({ left: o.left + offset, top: o.top + offset, uid: uid(), name: nextName(o.name || o.type) });
    if (o.kind === 'qr') o.setControlsVisibility({ mt: false, mb: false, ml: false, mr: false });
    applyLockState(o);
    c.add(o);
  }
  state.suspend--;
  reselect(objs);
  data.side = state.side; // 연속 붙여넣기 시 계속 어긋나게
  data.objects = objs.map((o) => o.toObject(PROPS));
  if (at) { const bs = objs.map(boundsOf); const dx = at.x - Math.min(...bs.map((b) => b.l)), dy = at.y - Math.min(...bs.map((b) => b.t)); c.discardActiveObject(); objs.forEach((o) => { o.left += dx; o.top += dy; o.setCoords(); }); reselect(objs); }
  commit(); renderProps();
}
function clipboardImages(cd) {
  // files 와 items 양쪽에서 이미지 찾기 (브라우저·복사 출처마다 다름)
  const out = [...(cd.files || [])].filter((f) => f.type.startsWith('image/'));
  if (!out.length) {
    for (const it of cd.items || []) {
      if (it.kind === 'file' && it.type.startsWith('image/')) { const f = it.getAsFile(); if (f) out.push(f); }
    }
  }
  // 같은 이미지가 여러 형식(TIFF+PNG 등)으로 올 때는 브라우저가 그릴 수 있는 것 하나만
  const good = out.filter((f) => /png|jpe?g|gif|webp|svg|bmp|avif/i.test(f.type));
  return good.length ? [good[0]] : out.slice(0, 1);
}
async function onPaste(e) {
  clipEvent.fired = true;
  if (cv().getActiveObject()?.isEditing) return;
  const cd = e.clipboardData;
  if (!cd) return;
  const files = clipboardImages(cd);
  // 입력칸에서 글자를 붙여넣는 경우는 브라우저 기본 동작 (이미지는 입력칸에 포커스가 있어도 캔버스로)
  if (!files.length && isTextEntry()) return;
  e.preventDefault();
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  await handlePaste({ files, text: cd.getData('text/plain') || '', html: cd.getData('text/html') || '' });
}
/** 붙여넣기 공통 처리. at = {x,y} 이면 그 위치(좌상단)에 놓기 */
async function handlePaste({ files = [], text = '', html = '' }, at = null) {
  const before = new Set(cv().getObjects());
  if (files.length) {
    for (const f of files) await addImageFile(f);
    toast(t('paste.done'));
  } else if (/\(fig(meta|ma)\)|data-buffer=|figma/i.test(html) && !/<svg[\s>]/i.test(text)) {
    // Figma 기본 복사(⌘C)는 Figma 전용 형식 → 다른 앱에서 읽을 수 없음. 복사 방법 안내
    const v = await modal(t('figma.title'), t('figma.body'), [
      ...(text.trim() ? [{ label: t('figma.pasteText'), value: 'text' }] : []),
      { label: t('modal.ok'), value: null, primary: true },
    ]);
    if (v === 'text') add(await makeText(text.trim(), { size: 9 }));
    return;
  } else if (text.startsWith(CLIP_MARK)) {
    try { await pasteObjects(JSON.parse(text.slice(CLIP_MARK.length)), at); } catch (err) { console.warn(err); }
    return;
  } else {
    const svgSrc = /^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(text) ? text : (html.match(/<svg[\s\S]*<\/svg>/i) || [])[0];
    const imgSrc = (html.match(/<img[^>]+src=["']([^"']+)["']/i) || [])[1];
    if (svgSrc) await addSvgString(svgSrc, '');
    else if (imgSrc) {
      try {
        const blob = await (await fetch(imgSrc.replace(/&amp;/g, '&'))).blob();
        if (!blob.type.startsWith('image/')) throw new Error('not image');
        await addImageFile(new File([blob], 'image', { type: blob.type }));
      } catch (err) {
        toast(t('paste.remoteFail'), 4500);
      }
    } else if (text.trim()) add(await makeText(text.trim(), { size: 9 }));
    else if (state.clipboard) { await pasteObjects(state.clipboard, at); return; }
    else { toast(t('paste.empty'), 3000); return; }
  }
  if (at) moveNewTo(before, at);
}
function moveNewTo(before, at) {
  const c = cv();
  const added = c.getObjects().filter((o) => !before.has(o));
  if (!added.length) return;
  c.discardActiveObject();
  const bs = added.map(boundsOf);
  const dx = at.x - Math.min(...bs.map((b) => b.l)), dy = at.y - Math.min(...bs.map((b) => b.t));
  added.forEach((o) => { o.left += dx; o.top += dy; o.setCoords(); });
  reselect(added);
  commit(); renderProps();
}
/** 메뉴에서 복사: 시스템 클립보드 + 내부 클립보드 */
function copySelection(cut = false) {
  const data = serializeSelection();
  if (!data) return;
  state.clipboard = data;
  try { navigator.clipboard?.writeText(CLIP_MARK + JSON.stringify(data)).catch(() => {}); } catch (e) { /* ignore */ }
  if (cut) removeSelected();
}
/** 메뉴에서 붙여넣기: 시스템 클립보드를 읽고(권한 필요), 실패하면 내부 클립보드 */
async function pasteFromMenu(at) {
  try {
    if (navigator.clipboard?.read) {
      const items = await navigator.clipboard.read();
      const files = [];
      let text = '', html = '';
      for (const it of items) {
        const img = it.types.find((ty) => ty.startsWith('image/'));
        if (img) { const b = await it.getType(img); files.push(new File([b], 'image', { type: img })); }
        if (it.types.includes('text/plain')) text = await (await it.getType('text/plain')).text();
        if (it.types.includes('text/html')) html = await (await it.getType('text/html')).text();
      }
      if (files.length || text || html) return handlePaste({ files, text, html }, at);
    }
  } catch (e) {
    // 권한 거부 등 → 내부 클립보드로
    if (!state.clipboard) { toast(t('paste.denied'), 5000); return; }
  }
  if (state.clipboard) {
    const before = new Set(cv().getObjects());
    await pasteObjects(state.clipboard);
    if (at) moveNewTo(before, at);
  }
}

// ---------------------------------------------------------------- left: pages & layers
function renderPages() {
  const ul = $('#pageList');
  ul.innerHTML = '';
  for (const s of SIDES) {
    const li = document.createElement('li');
    li.className = s === state.side ? 'active' : '';
    li.innerHTML = `<span class="check">${s === state.side ? svg('check') : ''}</span><span>${sideLabel(s)}</span><span class="count">${state.canvases[s].getObjects().length}</span>`;
    li.onclick = () => switchSide(s);
    ul.appendChild(li);
  }
}

function iconFor(o) {
  if (o.kind === 'qr') return 'qr';
  if (o.kind === 'svg') return 'vector';
  return { textbox: 'text', 'i-text': 'text', text: 'text', rect: 'rect', ellipse: 'ellipse', circle: 'ellipse', line: 'line', image: 'image', group: 'group', path: 'vector' }[o.type] || 'rect';
}
let dragUid = null;
function renderLayers() {
  const c = cv();
  const ul = $('#layerList');
  const objs = c.getObjects().slice().reverse();
  const active = new Set(c.getActiveObjects());
  ul.innerHTML = '';
  if (!objs.length) {
    ul.innerHTML = `<li class="empty">${t('layers.empty')}</li>`;
    return;
  }
  for (const o of objs) {
    const li = document.createElement('li');
    li.draggable = true;
    li.className = [active.has(o) ? 'sel' : '', o.visible === false ? 'hidden' : '', o.layerLocked ? 'locked' : ''].join(' ');
    const hidden = o.visible === false;
    li.innerHTML = `<span class="ico">${svg(iconFor(o))}</span><span class="nm"></span>
      <button class="icon-btn lock ${o.layerLocked ? 'pinned' : ''}" title="${t('layers.lock')}">${svg(o.layerLocked ? 'lock' : 'unlock')}</button>
      <button class="icon-btn vis ${hidden ? 'pinned' : ''}" title="${t('layers.vis')}">${svg(hidden ? 'eyeOff' : 'eye')}</button>`;
    $('.nm', li).textContent = o.name || o.type;
    li.onclick = (e) => {
      if (e.target.closest('button') || o.layerLocked || hidden) return;
      const cur = c.getActiveObjects();
      if (e.shiftKey || e.metaKey || e.ctrlKey) {
        const set = cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o];
        c.discardActiveObject();
        reselect(set);
      } else {
        c.discardActiveObject();
        c.setActiveObject(o);
      }
      c.requestRenderAll(); renderLayers(); renderProps();
    };
    li.oncontextmenu = (e) => openLayerMenu(e, o, li);
    $('.nm', li).ondblclick = (e) => {
      const el = e.target;
      const before = o.name;
      el.contentEditable = 'true'; el.focus();
      document.getSelection().selectAllChildren(el);
      const done = () => { el.contentEditable = 'false'; o.name = el.textContent.trim() || before; commit(); renderLayers(); renderProps(); };
      el.onblur = done;
      el.onkeydown = (ev) => {
        ev.stopPropagation();
        if (ev.key === 'Enter') { ev.preventDefault(); el.blur(); }
        if (ev.key === 'Escape') { el.textContent = before; el.blur(); }
      };
    };
    $('.vis', li).onclick = () => { o.visible = hidden; if (!o.visible) c.discardActiveObject(); c.requestRenderAll(); commit(); renderProps(); };
    $('.lock', li).onclick = () => { o.layerLocked = !o.layerLocked; applyLockState(o); if (o.layerLocked) c.discardActiveObject(); c.requestRenderAll(); commit(); renderProps(); };
    li.ondragstart = (e) => { dragUid = o.uid; e.dataTransfer.effectAllowed = 'move'; };
    li.ondragover = (e) => {
      e.preventDefault();
      const r = li.getBoundingClientRect();
      const above = e.clientY < r.top + r.height / 2;
      li.classList.toggle('drop-above', above);
      li.classList.toggle('drop-below', !above);
    };
    li.ondragleave = () => li.classList.remove('drop-above', 'drop-below');
    li.ondrop = (e) => {
      e.preventDefault();
      const above = li.classList.contains('drop-above');
      li.classList.remove('drop-above', 'drop-below');
      const src = c.getObjects().find((x) => x.uid === dragUid);
      if (!src || src === o) return;
      // 목록 위 = 캔버스 앞. "위에 놓기" = 대상보다 한 칸 앞
      const all = c.getObjects();
      const from = all.indexOf(src);
      let to = all.indexOf(o) + (above ? 1 : 0);
      if (from < to) to -= 1;
      c.moveTo(src, Math.max(0, Math.min(to, all.length - 1)));
      c.requestRenderAll(); commit();
    };
    ul.appendChild(li);
  }
}

// ---------------------------------------------------------------- color popover & paint rows
let popClose = null;
function openColorPop(anchor, hex, onPick) {
  const pop = $('#colorPop');
  const cur = hex ? cmykOf(hex) : null;
  pop.innerHTML = `
    <div class="label">${t('color.presets')}</div>
    <div class="swatches">${SWATCHES.map((s, i) => `<button data-sw="${i}" title="C${s.cmyk[0]} M${s.cmyk[1]} Y${s.cmyk[2]} K${s.cmyk[3]}"></button>`).join('')}</div>
    <div class="picker"><input type="color" value="${hex || '#ffffff'}"/><span class="hint" style="margin:0">${t('color.picker')}</span></div>`;
  $$('[data-sw]', pop).forEach((b) => {
    b.style.background = registerCmyk(SWATCHES[b.dataset.sw].cmyk);
    b.onclick = () => onPick(SWATCHES[b.dataset.sw].cmyk);
  });
  $('input[type=color]', pop).addEventListener('input', (e) => {
    const [r, g, b] = hexToRgb(e.target.value);
    onPick(rgbToCmyk(r, g, b).map(Math.round));
  });
  void cur;
  pop.hidden = false;
  const r = anchor.getBoundingClientRect();
  const pw = 232, ph = pop.offsetHeight;
  pop.style.left = Math.max(8, r.left - pw - 12) + 'px';
  pop.style.top = Math.min(window.innerHeight - ph - 8, Math.max(8, r.top - 20)) + 'px';
  if (popClose) document.removeEventListener('mousedown', popClose, true);
  popClose = (e) => {
    if (pop.contains(e.target) || e.target === anchor) return;
    closeColorPop();
  };
  setTimeout(() => document.addEventListener('mousedown', popClose, true));
}
function closeColorPop() {
  $('#colorPop').hidden = true;
  if (popClose) document.removeEventListener('mousedown', popClose, true);
  popClose = null;
}

function paintRow(hex, onChange, { onRemove } = {}) {
  const row = document.createElement('div');
  row.className = 'paint';
  const cmyk = cmykOf(hex) || [0, 0, 0, 0];
  row.innerHTML = `<button class="chip" title="${t('color.presets')}"></button><div class="cmyk">${['C', 'M', 'Y', 'K'].map((k, i) => `<label class="fx"><span class="k">${k}</span><input type="number" min="0" max="100" step="1" data-i="${i}" value="${Math.round(cmyk[i])}"/></label>`).join('')}</div>`;
  const chip = $('.chip', row);
  chip.style.background = hex;
  const inputs = $$('input', row);
  const emit = (c) => {
    const h = registerCmyk(c);
    chip.style.background = h;
    inputs.forEach((inp, i) => (inp.value = Math.round(c[i])));
    onChange(h, c);
  };
  inputs.forEach((inp) => inp.addEventListener('change', () => emit(inputs.map((x) => Math.max(0, Math.min(100, Number(x.value) || 0))))));
  chip.onclick = () => openColorPop(chip, hex, emit);
  if (onRemove) {
    const rm = document.createElement('button');
    rm.className = 'icon-btn';
    rm.title = t('props.remove');
    rm.innerHTML = svg('minus');
    rm.onclick = onRemove;
    row.appendChild(rm);
  }
  return row;
}

// ---------------------------------------------------------------- right: design panel
function sec(title, actions) {
  const s = document.createElement('div');
  s.className = 'p-sec';
  if (title != null) {
    const h = document.createElement('div');
    h.className = 'p-head';
    h.innerHTML = `<span>${title}</span>`;
    if (actions) {
      const a = document.createElement('div');
      a.className = 'actions';
      actions.forEach((x) => a.appendChild(x));
      h.appendChild(a);
    }
    s.appendChild(h);
  }
  return s;
}
function iconBtn(icon, title, fn, on = false) {
  const b = document.createElement('button');
  b.className = 'icon-btn' + (on ? ' on' : '');
  b.title = title;
  b.setAttribute('aria-label', title);
  b.innerHTML = svg(icon);
  b.onclick = fn;
  return b;
}
function fx(label, value, onChange, { unit, step = 0.1, min, max, key, disabled, icon, list } = {}) {
  const l = document.createElement('label');
  l.className = 'fx' + (disabled ? ' disabled' : '');
  l.innerHTML = `<span class="k">${icon ? svg(icon) : label}</span><input type="number" step="${step}" ${min != null ? `min="${min}"` : ''} ${max != null ? `max="${max}"` : ''} ${disabled ? 'disabled' : ''}/>${unit ? `<span class="u">${unit}</span>` : ''}`;
  if (icon) l.title = label;
  const i = $('input', l);
  i.value = value;
  if (key) i.dataset.k = key;
  if (list) {
    const id = 'dl-' + Math.random().toString(36).slice(2, 7);
    const dl = document.createElement('datalist');
    dl.id = id;
    dl.innerHTML = list.map((v) => `<option value="${v}"></option>`).join('');
    l.appendChild(dl);
    i.setAttribute('list', id);
  }
  i.addEventListener('change', () => onChange(Number(i.value)));
  i.addEventListener('keydown', (e) => { if (e.key === 'Enter') i.blur(); });
  return l;
}
function grid(cls, ...kids) {
  const d = document.createElement('div');
  d.className = cls;
  kids.forEach((k) => d.appendChild(k));
  return d;
}
function warn(text) {
  const d = document.createElement('div');
  d.className = 'warn';
  d.textContent = text;
  return d;
}

let liveT = 0;
function renderPropsLive() {
  cancelAnimationFrame(liveT);
  liveT = requestAnimationFrame(() => {
    const o = cv().getActiveObject();
    if (!o) return;
    const set = (k, v) => { const el = $(`#props [data-k=${k}]`); if (el && document.activeElement !== el) el.value = v; };
    const b = o.getBoundingRect(true, true);
    set('x', round1(pt2mm(o.type === 'activeSelection' ? b.left : o.left)));
    set('y', round1(pt2mm(o.type === 'activeSelection' ? b.top : o.top)));
    set('w', round1(pt2mm(o.getScaledWidth())));
    set('h', round1(pt2mm(o.getScaledHeight())));
    set('a', Math.round(o.angle || 0));
  });
}
function onSelection() {
  closeColorPop();
  renderProps();
  renderLayers();
}

function alignSection(multi) {
  const s = sec(null);
  const row = document.createElement('div');
  row.className = 'icon-row';
  [['aL', 'left'], ['aH', 'hcenter'], ['aR', 'right'], ['aT', 'top'], ['aV', 'vcenter'], ['aB', 'bottom']].forEach(([ic, k]) => {
    row.appendChild(iconBtn(ic, t('align.' + k) + ` (${shortcutAlign[k]})`, () => alignTo(k)));
  });
  if (multi) {
    row.appendChild(iconBtn('dH', t('props.distH') + ' (⌃⌥H)', () => distribute('h')));
    row.appendChild(iconBtn('dV', t('props.distV') + ' (⌃⌥V)', () => distribute('v')));
  }
  s.appendChild(row);
  const hint = document.createElement('div');
  hint.className = 'info';
  hint.textContent = t(multi ? 'align.hintMulti' : 'align.hintSingle');
  s.appendChild(hint);
  return s;
}
const shortcutAlign = { left: '⌥A', hcenter: '⌥H', right: '⌥D', top: '⌥W', vcenter: '⌥V', bottom: '⌥S' };

function renderPagePanel(box) {
  const c = cv();
  const head = sec(null);
  head.firstChild?.remove();
  const h = document.createElement('div');
  h.className = 'p-head title';
  h.innerHTML = `<span>${t('props.page')}<small>${sideLabel(state.side)}</small></span>`;
  head.appendChild(h);
  box.appendChild(head);

  const bg = sec(t('props.background'));
  bg.appendChild(paintRow(c.backgroundColor || '#ffffff', (hex) => { c.backgroundColor = hex; c.requestRenderAll(); commit(); }));
  box.appendChild(bg);

  const or = sec(t('props.orientation'));
  const seg = document.createElement('div');
  seg.className = 'seg';
  seg.style.margin = '0 8px';
  for (const o of ['landscape', 'portrait']) {
    const b = document.createElement('button');
    b.className = state.orientation === o ? 'on' : '';
    b.innerHTML = `<svg viewBox="0 0 16 16">${o === 'landscape' ? '<rect x="2" y="4.5" width="12" height="7" rx="1"/>' : '<rect x="4.5" y="2" width="7" height="12" rx="1"/>'}</svg>${t('orient.' + o)}`;
    b.onclick = async () => {
      if (state.orientation === o) return;
      const hasContent = SIDES.some((s) => state.canvases[s].getObjects().length);
      if (hasContent && !(await confirm2(t('orient.confirmTitle'), t('orient.confirmBody')))) return;
      setOrientation(o);
      renderProps();
    };
    seg.appendChild(b);
  }
  or.appendChild(seg);
  if (state.orientation === 'portrait') {
    const n = document.createElement('div');
    n.className = 'info';
    n.style.marginTop = '6px';
    n.textContent = t('orient.note');
    or.appendChild(n);
  }
  box.appendChild(or);

  const view = sec(t('props.view'));
  for (const k of ['bleed', 'trim', 'safe', 'shade']) {
    const l = document.createElement('label');
    l.className = 'check-row';
    l.innerHTML = `<input type="checkbox" ${state.guides[k] ? 'checked' : ''}/><i class="lg ${k}"></i><span>${t('guide.' + k)}</span>`;
    $('input', l).onchange = (e) => setGuide(k, e.target.checked);
    view.appendChild(l);
  }
  const sl = document.createElement('label');
  sl.className = 'check-row';
  sl.innerHTML = `<input type="checkbox" ${state.snap ? 'checked' : ''}/><span>${t('tb.snap')}</span>`;
  $('input', sl).onchange = (e) => setSnap(e.target.checked);
  view.appendChild(sl);
  box.appendChild(view);

  const spec = sec(t('props.spec'));
  const { W, H } = dims();
  const mm = (w, h) => `${round1(pt2mm(w))} × ${round1(pt2mm(h))} mm`;
  spec.insertAdjacentHTML('beforeend', `<div class="spec-table">
    <span>${t('spec.bleed')}</span><b>${mm(W, H)}</b>
    <span>${t('spec.trim')}</span><b>${mm(W - 2 * TRIM, H - 2 * TRIM)}</b>
    <span>${t('spec.safe')}</span><b>${mm(W - 2 * SAFE, H - 2 * SAFE)}</b></div>`);
  box.appendChild(spec);

  box.appendChild(refSection());

  const tips = sec(null);
  const tb = document.createElement('div');
  tb.className = 'btn-list';
  const b = document.createElement('button');
  b.textContent = t('sc.open');
  b.onclick = showShortcuts;
  const pfb = document.createElement('button');
  pfb.textContent = t('pf.run');
  pfb.onclick = () => preflightDialog({ forExport: false });
  tb.appendChild(pfb);
  tb.appendChild(b);
  tips.appendChild(tb);
  box.appendChild(tips);
}

function renderProps() {
  const box = $('#props');
  box.innerHTML = '';
  const c = cv();
  const o = c.getActiveObject();
  if (!o) return renderPagePanel(box);
  const upd = (props) => { o.set(props); o.setCoords(); c.requestRenderAll(); commit(); };

  const head = sec(null);
  const h = document.createElement('div');
  h.className = 'p-head title';
  head.appendChild(h);
  box.appendChild(head);

  if (o.type === 'activeSelection') {
    h.innerHTML = `<span>${t('props.selected', { n: o.size() })}</span>`;
    box.appendChild(alignSection(true));
    const s = sec(null);
    const bl = document.createElement('div');
    bl.className = 'btn-list';
    [[t('props.group') + ' ⌘G', groupSel], [t('props.duplicate'), duplicate], [t('props.copyTo', { side: sideLabel(state.side === 'front' ? 'back' : 'front') }), copyToOtherSide], [t('props.delete'), removeSelected, 'danger']].forEach(([l, fn, cls]) => {
      const b = document.createElement('button'); b.textContent = l; b.onclick = fn; if (cls) b.className = cls; bl.appendChild(b);
    });
    s.appendChild(bl);
    box.appendChild(s);
    return;
  }

  h.innerHTML = `<span></span>`;
  h.firstChild.textContent = o.name || o.type;
  box.appendChild(alignSection(false));

  // 프레임
  const isText = o.type === 'textbox';
  const uniform = o.kind === 'qr' || o.type === 'image' || o.kind === 'svg' || o.type === 'group';
  const frame = sec(t('props.frame'));
  frame.appendChild(grid('grid2',
    fx('X', round1(pt2mm(o.left)), (v) => upd({ left: mm2pt(v) }), { key: 'x' }),
    fx('Y', round1(pt2mm(o.top)), (v) => upd({ top: mm2pt(v) }), { key: 'y' }),
    fx('W', round1(pt2mm(o.getScaledWidth())), (v) => {
      if (isText) upd({ width: mm2pt(v) / o.scaleX });
      else if (uniform) { const s = mm2pt(v) / o.width; upd({ scaleX: s, scaleY: s }); }
      else upd({ scaleX: mm2pt(v) / o.width });
    }, { key: 'w', min: 0.1 }),
    fx('H', round1(pt2mm(o.getScaledHeight())), (v) => {
      if (uniform) { const s = mm2pt(v) / o.height; upd({ scaleX: s, scaleY: s }); }
      else upd({ scaleY: mm2pt(v) / o.height });
    }, { key: 'h', disabled: isText, min: 0.1 }),
    fx(t('props.rotation'), Math.round(o.angle || 0), (v) => { o.rotate(v); o.setCoords(); c.requestRenderAll(); commit(); }, { key: 'a', step: 1, icon: 'rotate', unit: '°' }),
    o.type === 'rect'
      ? fx(t('props.corner'), round1(pt2mm(o.rx || 0)), (v) => upd({ rx: mm2pt(v), ry: mm2pt(v) }), { step: 0.5, min: 0, icon: 'radius', unit: 'mm' })
      : document.createElement('span'),
  ));
  box.appendChild(frame);

  // 레이어
  const layer = sec(t('props.layer'));
  layer.appendChild(grid('grid2', fx(t('props.opacity'), Math.round((o.opacity ?? 1) * 100), (v) => upd({ opacity: Math.max(0, Math.min(100, v)) / 100 }), { step: 5, min: 0, max: 100, icon: 'opacity', unit: '%' })));
  box.appendChild(layer);

  if (isText) renderTextSection(box, o, upd);

  // 채우기
  if (o.kind === 'qr' || isText) {
    const f = sec(t('props.fill'));
    f.appendChild(paintRow(o.fill, (hex) => upd({ fill: hex })));
    box.appendChild(f);
  } else if (o.type === 'group') {
    const f = sec(t('props.recolor'));
    f.appendChild(paintRow(null, (hex) => {
      o.getObjects().forEach((ch) => {
        if (ch.fill && typeof ch.fill === 'string') ch.set('fill', hex);
        if (ch.stroke && typeof ch.stroke === 'string') ch.set('stroke', hex);
      });
      o.dirty = true; c.requestRenderAll(); commit();
    }));
    box.appendChild(f);
  } else if (o.type !== 'line' && o.type !== 'image') {
    const has = !!o.fill && o.fill !== 'transparent';
    const f = sec(t('props.fill'), has ? [] : [iconBtn('plus', t('props.add'), () => { upd({ fill: registerCmyk([0, 0, 0, 20]) }); renderProps(); })]);
    if (has) f.appendChild(paintRow(o.fill, (hex) => upd({ fill: hex }), { onRemove: () => { upd({ fill: '' }); renderProps(); } }));
    box.appendChild(f);
  }

  // 선
  if (o.type !== 'image' && o.type !== 'group' && o.kind !== 'qr' && !isText) {
    const has = !!o.stroke && o.strokeWidth > 0;
    const isLine = o.type === 'line';
    const s = sec(t('props.stroke'), has ? [] : [iconBtn('plus', t('props.add'), () => { upd({ stroke: registerCmyk([0, 0, 0, 100]), strokeWidth: 0.5 }); renderProps(); })]);
    if (has) {
      s.appendChild(paintRow(o.stroke, (hex) => upd({ stroke: hex }), isLine ? {} : { onRemove: () => { upd({ stroke: null, strokeWidth: 0 }); renderProps(); } }));
      s.appendChild(grid('grid2', fx(t('props.stroke'), o.strokeWidth, (v) => upd({ strokeWidth: Math.max(0.1, v) }), { step: 0.25, min: 0.1, icon: 'strokeW', unit: 'pt' })));
    }
    box.appendChild(s);
  }

  if (o.kind === 'qr') {
    const s = sec(t('props.qr'));
    const ta = document.createElement('textarea');
    ta.rows = 3; ta.value = o.qrText;
    ta.title = t('props.qrContent');
    ta.addEventListener('change', () => updateQr(o, ta.value));
    s.appendChild(grid('grid1', ta));
    const bl = document.createElement('div');
    bl.className = 'btn-list';
    const b = document.createElement('button');
    b.textContent = t('props.qrVcard');
    b.onclick = () => updateQr(o, buildVCard());
    bl.appendChild(b);
    s.appendChild(bl);
    if (o.getScaledWidth() < mm2pt(12)) s.appendChild(warn(t('props.qrSmall')));
    box.appendChild(s);
  }
  if (o.type === 'image') {
    const s = sec(t('props.image'));
    const dpi = Math.round(o.width / (o.getScaledWidth() / 72));
    const txt = t('props.imageInfo', { w: o.width, h: o.height, dpi }) + (dpi < 300 ? t('props.imageLow') : '');
    if (dpi < 300) s.appendChild(warn(txt));
    else { const d = document.createElement('div'); d.className = 'info'; d.textContent = txt; s.appendChild(d); }
    if (o.qrDetected) {
      s.appendChild(warn(t('pf.qrRaster', { side: sideLabel(state.side), name: o.name })));
      const bl = document.createElement('div');
      bl.className = 'btn-list';
      bl.style.marginTop = '6px';
      const b = document.createElement('button');
      b.textContent = t('props.qrVectorize');
      b.onclick = () => vectorizeQr(o);
      bl.appendChild(b);
      s.appendChild(bl);
    }
    box.appendChild(s);
  }

  // 배치 & 동작
  const ar = sec(t('props.arrange'));
  const row = document.createElement('div');
  row.className = 'icon-row';
  row.appendChild(iconBtn('front', t('arr.front') + ' (⌥⌘])', () => arrange('front')));
  row.appendChild(iconBtn('forward', t('arr.forward') + ' (⌘])', () => arrange('forward')));
  row.appendChild(iconBtn('backward', t('arr.backward') + ' (⌘[)', () => arrange('backward')));
  row.appendChild(iconBtn('back', t('arr.back') + ' (⌥⌘[)', () => arrange('back')));
  ar.appendChild(row);
  const bl = document.createElement('div');
  bl.className = 'btn-list';
  bl.style.marginTop = '6px';
  const acts = [[t('props.duplicate') + ' ⌘D', duplicate], [t('props.copyTo', { side: sideLabel(state.side === 'front' ? 'back' : 'front') }), copyToOtherSide]];
  if (o.type === 'group' && o.kind !== 'svg') acts.push([t('props.ungroup') + ' ⇧⌘G', ungroupSel]);
  acts.push([t('props.delete'), removeSelected, 'danger']);
  acts.forEach(([l, fn, cls]) => { const b = document.createElement('button'); b.textContent = l; b.onclick = fn; if (cls) b.className = cls; bl.appendChild(b); });
  ar.appendChild(bl);
  const bad = outsideSafe(o);
  if (bad) ar.appendChild(warn(bad));
  box.appendChild(ar);
}

function renderTextSection(box, o, upd) {
  const c = cv();
  const s = sec(t('props.text'));
  const ta = document.createElement('textarea');
  ta.rows = 2; ta.value = o.text;
  ta.addEventListener('input', () => { o.set({ text: ta.value }); c.requestRenderAll(); renderLayers(); });
  ta.addEventListener('change', () => commit());
  s.appendChild(grid('grid1', ta));

  // 텍스트 스타일(프리셋)
  const stSel = document.createElement('select');
  const match = TEXT_PRESETS.find((p) => p.key === o.role && p.size === o.fontSize && p.fontId === o.fontId);
  stSel.innerHTML = `<option value="">${t('style.custom')}</option>` + TEXT_PRESETS.map((p) => `<option value="${p.key}">${t('qt.' + p.key)} · ${p.size}pt ${WEIGHT_LABEL[fontInfo(p.fontId)?.weight] || ''}</option>`).join('');
  stSel.value = match ? match.key : '';
  stSel.onchange = async () => {
    const p = TEXT_PRESETS.find((x) => x.key === stSel.value);
    if (!p) return;
    await loadFont(p.fontId);
    fabric.util.clearFabricFontCache();
    o.set({ fontId: p.fontId, fontFamily: cssFamily(p.fontId), fontSize: p.size, charSpacing: p.charSpacing, fill: registerCmyk(p.cmyk), role: p.key });
    if (o.initDimensions) o.initDimensions();
    o.setCoords(); c.requestRenderAll(); commit(); renderProps();
  };
  const stWrap = document.createElement('label');
  stWrap.className = 'fx';
  stWrap.innerHTML = `<span class="k">${t('props.style')}</span>`;
  stWrap.appendChild(stSel);
  s.appendChild(grid('grid1', stWrap));

  // 역할 (여러 명 내보내기·vCard 에 사용)
  const roleSel = document.createElement('select');
  roleSel.innerHTML = `<option value="">${t('role.none')}</option>` + ROLE_KEYS.map((k) => `<option value="${k}">${t('qt.' + k)}</option>`).join('');
  roleSel.value = ROLE_KEYS.includes(o.role) ? o.role : '';
  roleSel.onchange = () => { o.set('role', roleSel.value || undefined); commit(); };
  const roleWrap = document.createElement('label');
  roleWrap.className = 'fx';
  roleWrap.title = t('role.hint');
  roleWrap.innerHTML = `<span class="k">${t('props.role')}</span>`;
  roleWrap.appendChild(roleSel);
  s.appendChild(grid('grid1', roleWrap));

  const famSel = document.createElement('select');
  const kinds = [...new Set(FAMILIES.map((f) => f.kind))];
  famSel.innerHTML = kinds.map((k) => `<optgroup label="${t('kind.' + k)}">${FAMILIES.filter((f) => f.kind === k).map((f) => `<option value="${f.family}">${f.label}</option>`).join('')}</optgroup>`).join('');
  const fam = familyOf(o.fontId) || FAMILIES[0];
  famSel.value = fam.family;
  const wSel = document.createElement('select');
  const fillW = (f) => { wSel.innerHTML = f.weights.map((x) => `<option value="${x.id}">${WEIGHT_LABEL[x.weight] || x.weight}</option>`).join(''); };
  fillW(fam);
  wSel.value = o.fontId;
  famSel.onchange = async () => {
    const f = FAMILIES.find((x) => x.family === famSel.value);
    fillW(f);
    const cur = fontInfo(o.fontId)?.weight || 400;
    const best = f.weights.reduce((p, q) => (Math.abs(q.weight - cur) < Math.abs(p.weight - cur) ? q : p));
    wSel.value = best.id;
    await applyFont(o, best.id); commit(); renderPropsLive();
  };
  wSel.onchange = async () => { await applyFont(o, wSel.value); commit(); };
  const wrapSel = (el) => { const l = document.createElement('label'); l.className = 'fx'; l.style.paddingLeft = '0'; l.appendChild(el); return l; };
  s.appendChild(grid('grid1', wrapSel(famSel)));
  s.appendChild(grid('grid2',
    wrapSel(wSel),
    fx(t('props.size'), o.fontSize, (v) => { upd({ fontSize: Math.max(2, v) }); renderProps(); }, { step: 0.5, min: 2, icon: 'fontSize', unit: 'pt', list: SIZE_PRESETS }),
    fx(t('props.lineHeight'), o.lineHeight, (v) => upd({ lineHeight: v }), { step: 0.05, min: 0.5, icon: 'lineH' }),
    fx(t('props.letterSpacing'), o.charSpacing, (v) => upd({ charSpacing: v }), { step: 10, icon: 'letterS' }),
  ));
  const row = document.createElement('div');
  row.className = 'icon-row';
  const seg = document.createElement('div');
  seg.className = 'seg';
  seg.style.flex = '1';
  [['tL', 'left', 'props.alignL'], ['tC', 'center', 'props.alignC'], ['tR', 'right', 'props.alignR']].forEach(([ic, v, k]) => {
    const b = document.createElement('button');
    b.className = o.textAlign === v ? 'on' : '';
    b.title = t(k);
    b.innerHTML = svg(ic);
    b.onclick = () => { upd({ textAlign: v }); renderProps(); };
    seg.appendChild(b);
  });
  row.appendChild(seg);
  const ub = iconBtn('underline', t('props.underline'), () => { upd({ underline: !o.underline }); renderProps(); }, o.underline);
  ub.style.flex = '0 0 32px';
  row.appendChild(ub);
  s.appendChild(row);
  if (o.fontSize < MIN_PRINT_PT) s.appendChild(warn(t('props.smallText')));
  box.appendChild(s);
}

function outsideSafe(o, c = cv()) {
  const b = o.getBoundingRect(true, true);
  const isContent = o.type === 'textbox' || o.kind === 'qr';
  const W = c.cardW, H = c.cardH;
  const out = b.left < SAFE - 0.5 || b.top < SAFE - 0.5 || b.left + b.width > W - SAFE + 0.5 || b.top + b.height > H - SAFE + 0.5;
  return isContent && out ? t('props.outside') : '';
}

// ---------------------------------------------------------------- guides / snap toggles
function setGuide(k, on) {
  state.guides[k] = on;
  store.set('bizcard-guides', state.guides);
  syncGuideUI();
  SIDES.forEach((s) => state.canvases[s].requestRenderAll());
}
function setSnap(on) {
  state.snap = on;
  store.set('bizcard-snap', on);
  $('#btnSnap').classList.toggle('on', on);
  if (!cv().getActiveObject()) renderProps();
}
function syncGuideUI() {
  $$('[data-guide]').forEach((i) => (i.checked = !!state.guides[i.dataset.guide]));
  $$('[data-legend]').forEach((b) => b.classList.toggle('off', !state.guides[b.dataset.legend]));
  $('#btnGuides').classList.toggle('on', Object.values(state.guides).some(Boolean));
  if (!cv().getActiveObject()) renderProps();
}

// ---------------------------------------------------------------- vCard
function roleText(role) {
  for (const s of SIDES) {
    const o = state.canvases[s].getObjects().find((x) => x.role === role && x.visible !== false);
    if (o) return o.text.trim();
  }
  return '';
}
function buildVCard() {
  const name = roleText('name'), org = roleText('company'), title = roleText('title');
  const tel = roleText('phone'), email = roleText('email'), url = roleText('web'), adr = roleText('address');
  const clean = (s) => s.replace(/^(T|M|P|E|TEL|MOBILE|EMAIL|E-MAIL|W|WEB)\s*[.:]?\s*/i, '').replace(/\n/g, ' ');
  const L = ['BEGIN:VCARD', 'VERSION:3.0'];
  if (name) L.push(`FN:${clean(name.split('\n')[0])}`, `N:${clean(name.split('\n')[0])};;;;`);
  if (org) L.push(`ORG:${clean(org)}`);
  if (title) L.push(`TITLE:${clean(title)}`);
  if (tel) tel.split(/\n|·/).map((x) => x.trim()).filter(Boolean).forEach((x) => L.push(`TEL;TYPE=CELL:${clean(x)}`));
  if (email) L.push(`EMAIL:${clean(email)}`);
  if (url) L.push(`URL:${clean(url)}`);
  if (adr) L.push(`ADR:;;${clean(adr)};;;;`);
  L.push('END:VCARD');
  return L.join('\n');
}

// ---------------------------------------------------------------- starters
async function applyStarter(st, { ask = true } = {}) {
  const hasContent = SIDES.some((s) => state.canvases[s].getObjects().length);
  if (ask && hasContent && !(await confirm2(t('starter.confirmTitle'), t('starter.confirmBody')))) return;
  const orient = st.orientation || 'landscape';
  if (orient !== state.orientation) setOrientation(orient);
  for (const s of SIDES) {
    const c = state.canvases[s];
    state.suspend++;
    c.discardActiveObject();
    c.clear();
    c.backgroundColor = registerCmyk(st[s].bg || [0, 0, 0, 0]);
    for (const spec of st[s].items) {
      let o;
      const left = mm2pt(spec.x), top = mm2pt(spec.y);
      if (spec.t === 'text') o = await makeText(spec.text, { ...spec, left, top, width: mm2pt(spec.w || 50) });
      else if (spec.t === 'rect') o = new fabric.Rect({ left, top, width: mm2pt(spec.w), height: mm2pt(spec.h), fill: registerCmyk(spec.cmyk), strokeWidth: 0, name: spec.name, strokeUniform: true, rx: mm2pt(spec.r || 0), ry: mm2pt(spec.r || 0) });
      else if (spec.t === 'circle') o = new fabric.Ellipse({ left, top, rx: mm2pt(spec.d / 2), ry: mm2pt(spec.d / 2), fill: registerCmyk(spec.cmyk), strokeWidth: 0, name: spec.name, strokeUniform: true });
      else if (spec.t === 'line') o = new fabric.Line([0, 0, mm2pt(spec.w), 0], { left, top, stroke: registerCmyk(spec.cmyk), strokeWidth: spec.sw || 0.5, name: spec.name, strokeUniform: true });
      else if (spec.t === 'qr') o = makeQr(vcardFromSpec(st), { left, top, size: mm2pt(spec.size), cmyk: spec.cmyk, name: spec.name });
      o.set({ uid: uid() });
      c.add(o);
    }
    state.suspend--;
    c.requestRenderAll();
    commit(s);
  }
  renderPages(); renderLayers(); renderProps();
}
function vcardFromSpec(st) {
  const pick = (role) => {
    for (const s of SIDES) { const it = st[s].items.find((i) => i.role === role); if (it) return it.text; }
    return '';
  };
  const strip = (x) => x.replace(/^[A-Z]+\.?\s*/, '');
  const L = ['BEGIN:VCARD', 'VERSION:3.0'];
  const nm = pick('name').split('\n')[0];
  if (nm) L.push(`FN:${nm}`, `N:${nm};;;;`);
  if (pick('company')) L.push(`ORG:${pick('company')}`);
  if (pick('title')) L.push(`TITLE:${pick('title')}`);
  if (pick('phone')) L.push(`TEL;TYPE=CELL:${strip(pick('phone'))}`);
  if (pick('email')) L.push(`EMAIL:${strip(pick('email'))}`);
  L.push('END:VCARD');
  return L.join('\n');
}

// ---------------------------------------------------------------- export
function download(data, filename, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function preflight() { return runPreflight(state.canvases, sideLabel, { vectorizeQr }); }

/** 점검 결과 창. 반환: 'export' | null */
async function preflightDialog({ forExport = true } = {}) {
  for (;;) {
    SIDES.forEach((x) => state.canvases[x].discardActiveObject());
    const issues = preflight();
    if (!issues.length) {
      if (!forExport) await alert2(t('pf.run'), esc(t('pf.ok')));
      return 'export';
    }
    const body = document.createElement('div');
    const ul = document.createElement('ul');
    ul.className = 'pf-list';
    for (const it of issues) {
      const li = document.createElement('li');
      li.innerHTML = '<span></span>';
      li.firstChild.textContent = it.msg;
      if (it.fix) {
        const b = document.createElement('button');
        b.className = 'ghost pf-fix';
        b.textContent = t('pf.fix');
        b.onclick = () => { it.fix(); afterFix([it.side]); b.disabled = true; li.classList.add('done'); };
        li.appendChild(b);
      }
      ul.appendChild(li);
    }
    body.appendChild(ul);
    if (forExport) body.insertAdjacentHTML('beforeend', `<p>${esc(t('pf.continue'))}</p>`);
    const fixable = issues.filter((i) => i.fix);
    const actions = [{ label: t('modal.cancel'), value: null }];
    if (fixable.length) actions.push({ label: t('pf.fixAll'), value: 'fixall' });
    actions.push(forExport ? { label: t('pf.export'), value: 'export', primary: true } : { label: t('modal.ok'), value: null, primary: true });
    const v = await modal(t('pf.title'), body, actions);
    if (v === 'fixall') {
      fixable.forEach((i) => i.fix());
      afterFix([...new Set(fixable.map((i) => i.side))]);
      toast(t('pf.fixed', { n: fixable.length }));
      continue;
    }
    return v;
  }
}
function afterFix(sides) {
  for (const x of sides) { state.canvases[x].requestRenderAll(); commit(x); }
  renderProps();
}

/** 현재 앞·뒷면을 인쇄용 벡터로 기록 */
function recordCard(warnings) {
  return SIDES.map((s) => {
    const c = state.canvases[s];
    const r = recordCanvas(c);
    r.warnings.forEach((w) => warnings && warnings.add(w));
    const bg = cmykOf(c.backgroundColor || '#ffffff') || [0, 0, 0, 0];
    return { key: s, groups: r.groups, bg: bg.map((v) => v / 100) };
  });
}

// ---------------------------------------------------------------- 여러 명 (명단)
const ROLE_KEYS = ['company', 'name', 'english', 'title', 'phone', 'email', 'address', 'web', 'slogan'];
function usedRoles() {
  const set = new Set();
  for (const x of SIDES) state.canvases[x].getObjects().forEach((o) => { if (o.type === 'textbox' && o.role && ROLE_KEYS.includes(o.role)) set.add(o.role); });
  return ROLE_KEYS.filter((k) => set.has(k));
}
function currentValues() {
  const v = {};
  for (const k of usedRoles()) v[k] = roleText(k);
  return v;
}
/** 명단 한 사람의 값으로 잠깐 바꿔서 fn 실행 후 원래대로 */
async function withPerson(values, fn) {
  const saved = [];
  const swappedQr = [];
  state.suspend++;
  try {
    for (const x of SIDES) {
      const c = state.canvases[x];
      for (const o of c.getObjects()) {
        if (o.type === 'textbox' && o.role && values[o.role] != null) {
          saved.push([o, o.text]);
          o.set('text', values[o.role]);
          o.initDimensions(); o.setCoords();
        }
      }
    }
    // vCard QR은 그 사람 정보로 다시 만들기
    for (const x of SIDES) {
      const c = state.canvases[x];
      for (const o of c.getObjects().slice()) {
        if (o.kind === 'qr' && /^BEGIN:VCARD/.test(o.qrText || '')) {
          const q = makeQr(buildVCard(), { size: o.getScaledWidth(), cmyk: cmykOf(o.fill), left: o.left, top: o.top, name: o.name });
          q.set({ angle: o.angle, opacity: o.opacity, visible: o.visible });
          const idx = c.getObjects().indexOf(o);
          c.remove(o); c.insertAt(q, idx);
          swappedQr.push([c, o, q, idx]);
        }
      }
    }
    return await fn();
  } finally {
    for (const [c, o, q, idx] of swappedQr.reverse()) { c.remove(q); c.insertAt(o, idx); }
    for (const [o, txt] of saved.reverse()) { o.set('text', txt); o.initDimensions(); o.setCoords(); }
    state.suspend--;
    SIDES.forEach((x) => state.canvases[x].requestRenderAll());
  }
}
function personLabel(p, i) {
  return (p.values.name || '').split('\n')[0] || t('roster.person', { n: i + 1 });
}
async function exportRoster(format) {
  const people = state.people.filter((p) => Object.values(p.values).some((v) => String(v).trim()));
  if (!people.length) return;
  if ((await preflightDialog()) !== 'export') return;
  toast(t('exp.working'), 60000);
  try {
    SIDES.forEach((x) => state.canvases[x].discardActiveObject());
    const warnings = new Set();
    const cards = [];
    for (const [i, p] of people.entries()) {
      await withPerson(p.values, () => {
        // 사람마다 글자 길이가 달라 안전 영역을 넘는지 확인
        for (const x of SIDES) {
          for (const o of state.canvases[x].getObjects()) {
            if (o.visible !== false && outsideSafe(o, state.canvases[x])) warnings.add(t('roster.issue', { who: personLabel(p, i), side: sideLabel(x), name: o.name }));
          }
        }
        cards.push(recordCard(warnings));
      });
    }
    const { bytes } = await buildPrintFile(cards, { format, orientation: state.orientation, title: `${t('file.card')} ${people.length}` });
    const portrait = state.orientation === 'portrait';
    download(bytes, `${t('file.card')}_${people.length}${t('roster.unit')}_${portrait ? '52x92' : '92x52'}_${new Date().toISOString().slice(0, 10)}.${format}`, format === 'ai' ? 'application/illustrator' : 'application/pdf');
    hideToast();
    if (warnings.size) await alert2(t('exp.doneTitle'), `<ul>${[...warnings].map((w) => `<li>${esc(w)}</li>`).join('')}</ul>`);
    else toast(t('exp.saved', { fmt: format.toUpperCase() }));
  } catch (e) {
    console.error(e);
    hideToast();
    alert2(t('exp.failTitle'), esc(e.message || e));
  }
}
async function openRoster() {
  const roles = usedRoles();
  const body = document.createElement('div');
  body.className = 'roster';
  if (!roles.length) {
    body.innerHTML = `<p>${esc(t('roster.noRoles'))}</p>`;
    await modal(t('roster.title'), body, [{ label: t('modal.ok'), value: null, primary: true }]);
    return;
  }
  if (!state.people.length) state.people = [{ id: uid(), values: currentValues() }];
  const render = () => {
    body.innerHTML = `<p class="hint" style="margin:0 0 10px">${esc(t('roster.hint'))}</p>
      <div class="roster-wrap"><table><thead><tr><th>#</th>${roles.map((r) => `<th>${esc(t('qt.' + r))}</th>`).join('')}<th></th></tr></thead><tbody></tbody></table></div>
      <div class="roster-bar"><button class="ghost" data-act="add">${esc(t('roster.add'))}</button><span class="hint" style="margin:0">${esc(t('roster.pasteHint'))}</span></div>`;
    const tb = $('tbody', body);
    state.people.forEach((p, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td class="num"><button class="icon-btn" title="${esc(t('roster.preview'))}" data-act="preview">${i + 1}</button></td>`;
      for (const r of roles) {
        const td = document.createElement('td');
        const ta = document.createElement('textarea');
        ta.rows = 1;
        ta.value = p.values[r] ?? '';
        ta.dataset.row = i; ta.dataset.role = r;
        ta.addEventListener('input', () => { p.values[r] = ta.value; autosave(); });
        td.appendChild(ta);
        tr.appendChild(td);
      }
      const del = document.createElement('td');
      del.innerHTML = `<button class="icon-btn" title="${esc(t('props.delete'))}" data-act="del">${svg('minus')}</button>`;
      tr.appendChild(del);
      $('[data-act=del]', tr).onclick = () => { state.people.splice(i, 1); if (!state.people.length) state.people.push({ id: uid(), values: {} }); autosave(); render(); };
      $('[data-act=preview]', tr).onclick = () => applyPerson(p);
      tb.appendChild(tr);
    });
    $('[data-act=add]', body).onclick = () => {
      const last = state.people[state.people.length - 1];
      // 회사명·주소·웹사이트처럼 보통 같은 값은 이어받기
      const keep = {};
      for (const r of ['company', 'address', 'web', 'slogan']) if (last && last.values[r]) keep[r] = last.values[r];
      state.people.push({ id: uid(), values: keep });
      autosave(); render();
      const tas = $$('textarea', body);
      tas[tas.length - roles.length]?.focus();
    };
  };
  const onTablePaste = (e) => {
    const ta = e.target.closest('textarea');
    if (!ta) return;
    const text = e.clipboardData.getData('text/plain');
    if (!/\t|\n/.test(text.trim())) return;
    e.preventDefault();
    e.stopPropagation();
    const rows = text.replace(/\r/g, '').replace(/\n$/, '').split('\n').map((l) => l.split('\t'));
    const r0 = Number(ta.dataset.row), c0 = roles.indexOf(ta.dataset.role);
    rows.forEach((cells, dr) => {
      const ri = r0 + dr;
      while (state.people.length <= ri) state.people.push({ id: uid(), values: {} });
      cells.forEach((v, dc) => { const role = roles[c0 + dc]; if (role) state.people[ri].values[role] = v.trim(); });
    });
    autosave(); render();
  };
  // 엑셀·구글 시트에서 여러 칸 붙여넣기
  body.addEventListener('paste', onTablePaste);
  render();
  const v = await modal(t('roster.title'), body, [
    { label: t('modal.cancel'), value: null },
    { label: t('roster.exportPdf'), value: 'pdf' },
    { label: t('roster.exportAi'), value: 'ai', primary: true },
  ]);
  if (v) exportRoster(v);
}
function applyPerson(p) {
  $('#modal').hidden = true;
  for (const x of SIDES) {
    for (const o of state.canvases[x].getObjects()) {
      if (o.type === 'textbox' && o.role && p.values[o.role] != null) { o.set('text', p.values[o.role]); o.initDimensions(); o.setCoords(); }
    }
    state.canvases[x].requestRenderAll();
    commit(x);
  }
  renderProps();
  toast(t('roster.applied'));
}

async function exportPrint(format) {
  if ((await preflightDialog()) !== 'export') return;
  toast(t('exp.working'), 60000);
  try {
    SIDES.forEach((s) => state.canvases[s].discardActiveObject());
    const warnings = new Set();
    const portrait = state.orientation === 'portrait';
    const sides = recordCard(warnings);
    const nameText = roleText('name').split('\n')[0];
    const { bytes, warnings: w2 } = await buildPrintFile([sides], { format, orientation: state.orientation, title: [t('file.card'), nameText].filter(Boolean).join(' ') });
    w2.forEach((w) => warnings.add(w));
    const base = `${t('file.card')}_${portrait ? '52x92' : '92x52'}_${new Date().toISOString().slice(0, 10)}`;
    download(bytes, `${base}.${format}`, format === 'ai' ? 'application/illustrator' : 'application/pdf');
    hideToast();
    if (warnings.size) await alert2(t('exp.doneTitle'), `<ul>${[...warnings].map((w) => `<li>${esc(w)}</li>`).join('')}</ul>`);
    else toast(t('exp.saved', { fmt: format.toUpperCase() }));
  } catch (e) {
    console.error(e);
    hideToast();
    alert2(t('exp.failTitle'), esc(e.message || e));
  } finally {
    renderProps();
  }
}
function exportPng(side) {
  const c = state.canvases[side];
  const z = c.getZoom();
  state.exporting = true;
  c.discardActiveObject();
  const bgi = c.backgroundImage, ovi = c.overlayImage;
  c.backgroundImage = null; c.overlayImage = null;
  c.setZoom(1);
  c.setDimensions({ width: c.cardW, height: c.cardH });
  const url = c.toDataURL({ format: 'png', left: TRIM, top: TRIM, width: c.cardW - 2 * TRIM, height: c.cardH - 2 * TRIM, multiplier: 600 / 72 });
  c.setZoom(z);
  c.setDimensions({ width: Math.round(c.cardW * z), height: Math.round(c.cardH * z) });
  state.exporting = false;
  c.backgroundImage = bgi; c.overlayImage = ovi;
  c.requestRenderAll();
  fetch(url).then((r) => r.blob()).then((b) => download(b, `${t('file.card')}_${sideLabel(side)}.png`));
}

// ---------------------------------------------------------------- project
function projectData() {
  return {
    app: 'bizcard-maker', version: 2, orientation: state.orientation,
    colors: exportRegistry(), fonts: serializeCustomFonts(),
    sides: Object.fromEntries(SIDES.map((s) => [s, cleanJSON(state.canvases[s])])),
    refs: refsData(),
    people: state.people,
  };
}
async function loadProject(data) {
  state.people = Array.isArray(data.people) ? data.people : [];
  importRegistry(data.colors);
  await restoreCustomFonts(data.fonts);
  if ((data.orientation || 'landscape') !== state.orientation) setOrientation(data.orientation || 'landscape');
  for (const s of SIDES) {
    await loadJSON(state.canvases[s], data.sides[s]);
    state.history[s] = { stack: [], idx: -1 };
    commit(s);
  }
  for (const x of SIDES) {
    const r = data.refs && data.refs[x];
    if (r && r.src) await setRef(x, r.src, r); else { state.refs[x] = null; applyRef(x); }
  }
  renderPages(); renderLayers(); renderProps();
}
let saveT = 0;
function autosave() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const data = projectData();
    try { localStorage.setItem('bizcard-autosave', JSON.stringify(data)); } catch (e) {
      // 참고 이미지가 커서 저장 용량을 넘으면 그것만 빼고 저장
      try { delete data.refs; localStorage.setItem('bizcard-autosave', JSON.stringify(data)); } catch (e2) { /* ignore */ }
    }
  }, 800);
}

// ---------------------------------------------------------------- modal / toast
function modal(title, body, actions) {
  return new Promise((resolve) => {
    $('#modalTitle').textContent = title;
    const b = $('#modalBody');
    b.innerHTML = '';
    if (typeof body === 'string') b.innerHTML = body; else b.appendChild(body);
    const act = $('#modalActions');
    act.innerHTML = '';
    const close = (v) => { $('#modal').hidden = true; document.removeEventListener('keydown', onKey, true); resolve(v); };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); close(actions[0].value); }
      if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { e.stopPropagation(); e.preventDefault(); close(actions[actions.length - 1].value); }
    };
    for (const a of actions) {
      const btn = document.createElement('button');
      btn.textContent = a.label;
      if (a.primary) btn.className = 'primary';
      btn.onclick = () => close(a.value);
      act.appendChild(btn);
    }
    document.addEventListener('keydown', onKey, true);
    $('#modal').hidden = false;
    setTimeout(() => ($('input, textarea', b) || $('.primary', act))?.focus(), 30);
  });
}
const confirm2 = (title, body, ok = t('modal.ok')) => modal(title, body, [{ label: t('modal.cancel'), value: false }, { label: ok, value: true, primary: true }]);
const alert2 = (title, body) => modal(title, body, [{ label: t('modal.ok'), value: true, primary: true }]);
async function prompt2(title, fields, extra = []) {
  const form = document.createElement('div');
  for (const f of fields) {
    const l = document.createElement('label');
    l.className = 'field';
    l.innerHTML = `<span></span><input/>`;
    l.firstChild.textContent = f.label;
    $('input', l).value = f.value || '';
    $('input', l).dataset.key = f.key;
    form.appendChild(l);
  }
  const v = await modal(title, form, [{ label: t('modal.cancel'), value: null }, ...extra.map((e) => ({ label: e.label, value: e.value })), { label: t('modal.ok'), value: 'ok', primary: true }]);
  if (!v) return null;
  const out = { _action: v };
  $$('input', form).forEach((i) => (out[i.dataset.key] = i.value));
  return out;
}
let toastT = 0;
function toast(msg, ms = 2200) {
  const el = $('#toast');
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (el.hidden = true), ms);
}
function hideToast() { $('#toast').hidden = true; }

function showShortcuts() {
  const mod = isMac ? '⌘' : 'Ctrl+';
  const alt = isMac ? '⌥' : 'Alt+';
  const fmt = (s) => (isMac ? s : s.replace(/⌘/g, 'Ctrl+').replace(/⌥/g, 'Alt+').replace(/⇧/g, 'Shift+').replace(/⌃/g, 'Ctrl+'));
  void mod; void alt;
  const groups = [
    ['sc.sectionEdit', [['⌘Z', 'undo'], ['⇧⌘Z', 'redo'], ['⌘C', 'copy'], ['⌘X', 'cut'], ['⌘V', 'paste'], ['⌘D', 'duplicate'], ['⌥ + drag', 'altDrag'], ['⌘A', 'selectAll'], ['⌫', 'delete'], ['⌘G', 'group'], ['⇧⌘G', 'ungroup'], ['⇧⌘H', 'hide'], ['⇧⌘L', 'lock'], ['Enter', 'editText'], ['Esc', 'deselect']]],
    ['sc.sectionArrange', [['⌥A', 'alignL'], ['⌥H', 'alignH'], ['⌥D', 'alignR'], ['⌥W', 'alignT'], ['⌥V', 'alignV'], ['⌥S', 'alignB'], ['⌃⌥H', 'distH'], ['⌃⌥V', 'distV'], ['⌘]', 'forward'], ['⌘[', 'backward'], ['⌥⌘]', 'front'], ['⌥⌘[', 'back'], ['⇧H', 'flipH'], ['⇧V', 'flipV'], ['← ↑ → ↓', 'nudge']]],
    ['sc.sectionView', [['T  R  O  L  Q', 'tools'], ['⇧⌘K', 'image'], ['⌘ (drag)', 'noSnap'], ['⌘ +', 'zoomIn'], ['⌘ −', 'zoomOut'], ['⇧0', 'zoom100'], ['⇧1', 'zoomFit'], ['⇧2', 'zoomSel'], ['PageUp / PageDown', 'page']]],
  ];
  const html = groups.map(([title, rows]) => `<div class="label" style="font-size:11px;color:var(--text-3);margin:12px 0 4px">${t(title)}</div>
    <div class="spec-table" style="padding:0">${rows.map(([k, d]) => `<span>${t('sc.' + d)}</span><b>${fmt(k)}</b>`).join('')}</div>`).join('');
  alert2(t('sc.title'), html);
}

// ---------------------------------------------------------------- chrome (lists, labels)
function renderChrome() {
  const { W, H } = dims();
  const d = (w, h) => `${round1(pt2mm(w))}×${round1(pt2mm(h))}`;
  $('#specLabel').textContent = t('app.spec', { d: `${d(W, H)} (${t('spec.trim')} ${d(W - 2 * TRIM, H - 2 * TRIM)})` });
  $('#lgBleed').textContent = t('legend.bleed', { d: d(W, H) });
  $('#lgTrim').textContent = t('legend.trim', { d: d(W - 2 * TRIM, H - 2 * TRIM) });
  $('#lgSafe').textContent = t('legend.safe', { d: d(W - 2 * SAFE, H - 2 * SAFE) });
}
function renderAssets() {
  const ul = $('#presetList');
  ul.innerHTML = '';
  for (const p of TEXT_PRESETS) {
    const li = document.createElement('li');
    const w = fontInfo(p.fontId)?.weight || 400;
    li.title = `${t('props.sizePreset')}: ${p.range}`;
    li.innerHTML = `<span class="pv"></span><span class="ps">${p.size}pt · ${WEIGHT_LABEL[w]}</span>`;
    const pv = li.firstChild;
    pv.textContent = t('qt.' + p.key);
    pv.style.fontWeight = w;
    pv.style.fontSize = Math.min(15, 9 + p.size * 0.35) + 'px';
    li.onclick = () => addPreset(p);
    ul.appendChild(li);
  }
  const tl = $('#tplList');
  tl.innerHTML = '';
  for (const st of STARTERS) {
    const b = document.createElement('button');
    b.innerHTML = `<b></b><span></span>`;
    b.firstChild.textContent = t('starter.' + st.key);
    b.lastChild.textContent = t(`starter.${st.key}.desc`);
    b.onclick = () => applyStarter(st);
    tl.appendChild(b);
  }
}
async function addPreset(p) {
  const o = await makeText(t('qtv.' + p.key), {
    size: p.size, fontId: p.fontId, cmyk: p.cmyk, charSpacing: p.charSpacing, width: mm2pt(p.width), role: p.key, name: nextName(t('qt.' + p.key)),
  });
  add(o);
}
function renderLangSel() {
  const sel = $('#langSel');
  sel.innerHTML = LANGS.map((l) => `<option value="${l.code}">${l.label}</option>`).join('');
  sel.value = getLang();
}

// ---------------------------------------------------------------- reference overlay (기존 명함 겹쳐 보기)
const REF_DEFAULT = { opacity: 0.5, over: true, visible: true, fit: 'bleed' };
function applyRef(side) {
  const c = state.canvases[side];
  if (!c) return;
  const r = state.refs[side];
  c.backgroundImage = null;
  c.overlayImage = null;
  if (r && r.img && r.visible) {
    const W = c.cardW, H = c.cardH;
    const b = r.fit === 'trim' ? { x: TRIM, y: TRIM, w: W - 2 * TRIM, h: H - 2 * TRIM } : { x: 0, y: 0, w: W, h: H };
    r.img.set({ left: b.x, top: b.y, originX: 'left', originY: 'top', scaleX: b.w / r.img.width, scaleY: b.h / r.img.height, opacity: r.opacity });
    if (r.over) c.overlayImage = r.img; else c.backgroundImage = r.img;
  }
  c.requestRenderAll();
}
function setRef(side, src, opts = {}) {
  return new Promise((resolve) => fabric.Image.fromURL(src, (img) => {
    state.refs[side] = { ...REF_DEFAULT, ...(state.refs[side] || {}), ...opts, src, img };
    applyRef(side);
    resolve();
  }));
}
function rotateCW(canvas) {
  const o = document.createElement('canvas');
  o.width = canvas.height; o.height = canvas.width;
  const x = o.getContext('2d');
  x.translate(o.width, 0);
  x.rotate(Math.PI / 2);
  x.drawImage(canvas, 0, 0);
  return o;
}
function rotateCCW(canvas) {
  const o = document.createElement('canvas');
  o.width = canvas.height; o.height = canvas.width;
  const x = o.getContext('2d');
  x.translate(0, o.height);
  x.rotate(-Math.PI / 2);
  x.drawImage(canvas, 0, 0);
  return o;
}
async function renderPdfPage(pdf, n, scale) {
  const page = await pdf.getPage(n);
  const vp = page.getViewport({ scale });
  const cnv = document.createElement('canvas');
  cnv.width = Math.round(vp.width); cnv.height = Math.round(vp.height);
  const ctx = cnv.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, cnv.width, cnv.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  return { cnv, w: page.getViewport({ scale: 1 }).width, h: page.getViewport({ scale: 1 }).height };
}
async function loadRefFile(file) {
  try {
    const isPdf = file.type === 'application/pdf' || /\.(pdf|ai)$/i.test(file.name);
    if (!isPdf) {
      const url = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(file); });
      await setRef(state.side, url);
      toast(t('ref.loaded', { side: sideLabel(state.side) }));
      renderProps();
      return;
    }
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const scale = 4; // ≈ 288dpi
    const first = await renderPdfPage(pdf, 1, scale);
    const isTemplate = Math.abs(first.w - SPEC.pageW) < 3 && Math.abs(first.h - SPEC.pageH) < 3;
    const portrait = state.orientation === 'portrait';
    if (isTemplate) {
      // 업체 템플릿 형식(앞면 왼쪽 · 뒷면 오른쪽)이면 각 면을 잘라서 넣기
      for (const side of SIDES) {
        const o = SPEC.sides[side];
        const crop = document.createElement('canvas');
        crop.width = Math.round(SPEC.bleedW * scale); crop.height = Math.round(SPEC.bleedH * scale);
        crop.getContext('2d').drawImage(first.cnv, o.x * scale, (SPEC.pageH - o.top) * scale, crop.width, crop.height, 0, 0, crop.width, crop.height);
        const upright = !portrait ? crop : side === 'front' ? rotateCW(crop) : rotateCCW(crop);
        await setRef(side, upright.toDataURL('image/png'), { fit: 'bleed' });
      }
      toast(t('ref.loadedBoth'));
    } else if (pdf.numPages >= 2) {
      const second = await renderPdfPage(pdf, 2, scale);
      await setRef('front', first.cnv.toDataURL('image/png'));
      await setRef('back', second.cnv.toDataURL('image/png'));
      toast(t('ref.loadedBoth'));
    } else {
      await setRef(state.side, first.cnv.toDataURL('image/png'));
      toast(t('ref.loaded', { side: sideLabel(state.side) }));
    }
    renderProps();
    autosave();
  } catch (e) {
    console.warn(e);
    alert2(t('ref.fail'), `${esc(t('ref.failBody'))}<br/><small>${esc(e.message || e)}</small>`);
  }
}
function refSection() {
  const side = state.side;
  const r = state.refs[side];
  const s = sec(t('ref.title'), r ? [iconBtn(r.visible ? 'eye' : 'eyeOff', t('ref.toggle'), () => { r.visible = !r.visible; applyRef(side); renderProps(); })] : []);
  if (!r) {
    const bl = document.createElement('div');
    bl.className = 'btn-list';
    const b = document.createElement('button');
    b.textContent = t('ref.load');
    b.onclick = () => $('#fileRef').click();
    bl.appendChild(b);
    s.appendChild(bl);
    const h = document.createElement('div');
    h.className = 'info';
    h.style.marginTop = '6px';
    h.textContent = t('ref.hint');
    s.appendChild(h);
    return s;
  }
  const segOf = (opts, cur, fn) => {
    const g = document.createElement('div');
    g.className = 'seg';
    g.style.margin = '0 8px 6px';
    for (const [v, label] of opts) {
      const b = document.createElement('button');
      b.className = cur === v ? 'on' : '';
      b.textContent = label;
      b.onclick = () => { fn(v); applyRef(side); renderProps(); autosave(); };
      g.appendChild(b);
    }
    return g;
  };
  s.appendChild(segOf([[true, t('ref.over')], [false, t('ref.under')]], r.over, (v) => (r.over = v)));
  s.appendChild(segOf([['bleed', t('ref.fitBleed')], ['trim', t('ref.fitTrim')]], r.fit, (v) => (r.fit = v)));
  s.appendChild(grid('grid2', fx(t('ref.opacity'), Math.round(r.opacity * 100), (v) => { r.opacity = Math.max(5, Math.min(100, v)) / 100; applyRef(side); autosave(); }, { step: 10, min: 5, max: 100, icon: 'opacity', unit: '%' })));
  const bl = document.createElement('div');
  bl.className = 'btn-list';
  const re = document.createElement('button');
  re.textContent = t('ref.load');
  re.onclick = () => $('#fileRef').click();
  const rm = document.createElement('button');
  rm.textContent = t('ref.remove');
  rm.className = 'danger';
  rm.onclick = () => { state.refs[side] = null; applyRef(side); renderProps(); autosave(); };
  bl.append(re, rm);
  s.appendChild(bl);
  return s;
}
function refsData() {
  return Object.fromEntries(SIDES.map((x) => {
    const r = state.refs[x];
    return [x, r ? { src: r.src, opacity: r.opacity, over: r.over, visible: r.visible, fit: r.fit } : null];
  }));
}

// ---------------------------------------------------------------- context menu (Figma 스타일)
const kb = (s) => (isMac ? s : s.replace(/⇧⌘/g, 'Ctrl+Shift+').replace(/⌥⌘/g, 'Ctrl+Alt+').replace(/⌘/g, 'Ctrl+').replace(/⌥/g, 'Alt+').replace(/⇧/g, 'Shift+'));
function openCtxMenu(x, y, items) {
  const m = $('#ctxMenu');
  m.innerHTML = '';
  for (const it of items) {
    if (it === 'sep') { if (m.lastChild && !m.lastChild.classList.contains('sep')) m.insertAdjacentHTML('beforeend', '<div class="sep"></div>'); continue; }
    if (!it) continue;
    const b = document.createElement('button');
    b.setAttribute('role', 'menuitem');
    b.innerHTML = `<span></span>${it.kbd ? `<kbd>${kb(it.kbd)}</kbd>` : ''}`;
    b.firstChild.textContent = it.label;
    b.disabled = !!it.disabled;
    b.onclick = () => { closeCtxMenu(); it.fn(); };
    m.appendChild(b);
  }
  if (m.lastChild?.classList.contains('sep')) m.lastChild.remove();
  m.hidden = false;
  const w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.min(x, window.innerWidth - w - 4) + 'px';
  m.style.top = (y + h > window.innerHeight - 4 ? Math.max(4, y - h) : y) + 'px';
  setTimeout(() => {
    document.addEventListener('mousedown', ctxOutside, true);
    window.addEventListener('blur', closeCtxMenu, { once: true });
  });
}
function ctxOutside(e) { if (!$('#ctxMenu').contains(e.target)) closeCtxMenu(); }
function closeCtxMenu() {
  $('#ctxMenu').hidden = true;
  document.removeEventListener('mousedown', ctxOutside, true);
}
function ctxOpen() { return !$('#ctxMenu').hidden; }

function selectionMenuItems({ at, fromLayer } = {}) {
  const c = cv();
  const objs = selected();
  const one = objs.length === 1 ? objs[0] : null;
  const other = sideLabel(state.side === 'front' ? 'back' : 'front');
  const isGroup = one && one.type === 'group' && one.kind !== 'svg';
  return [
    { label: t('sc.copy'), kbd: '⌘C', fn: () => copySelection() },
    { label: t('sc.cut'), kbd: '⌘X', fn: () => copySelection(true) },
    { label: at ? t('ctx.pasteHere') : t('ctx.paste'), kbd: '⌘V', fn: () => pasteFromMenu(at) },
    { label: t('props.duplicate'), kbd: '⌘D', fn: duplicate },
    { label: t('props.delete'), kbd: '⌫', fn: removeSelected },
    'sep',
    { label: t('arr.front'), kbd: '⌥⌘]', fn: () => arrange('front'), disabled: !one },
    { label: t('arr.forward'), kbd: '⌘]', fn: () => arrange('forward'), disabled: !one },
    { label: t('arr.backward'), kbd: '⌘[', fn: () => arrange('backward'), disabled: !one },
    { label: t('arr.back'), kbd: '⌥⌘[', fn: () => arrange('back'), disabled: !one },
    'sep',
    objs.length > 1 && { label: t('props.group'), kbd: '⌘G', fn: () => { if (c.getActiveObject()?.type !== 'activeSelection') reselect(objs); groupSel(); } },
    isGroup && { label: t('props.ungroup'), kbd: '⇧⌘G', fn: ungroupSel },
    { label: t('sc.flipH'), kbd: '⇧H', fn: () => flip('h') },
    { label: t('sc.flipV'), kbd: '⇧V', fn: () => flip('v') },
    'sep',
    one && one.type === 'textbox' && { label: t('sc.editText'), kbd: 'Enter', fn: () => { c.setActiveObject(one); one.enterEditing(); one.selectAll(); } },
    { label: t('props.copyTo', { side: other }), fn: copyToOtherSide },
    fromLayer && one && { label: t('ctx.rename'), fn: fromLayer },
    { label: t('ctx.hide'), kbd: '⇧⌘H', fn: toggleHidden },
    { label: t('ctx.lock'), kbd: '⇧⌘L', fn: toggleLock },
  ];
}
function emptyMenuItems(at) {
  return [
    { label: at ? t('ctx.pasteHere') : t('ctx.paste'), kbd: '⌘V', fn: () => pasteFromMenu(at), disabled: false },
    { label: t('sc.selectAll'), kbd: '⌘A', fn: selectAll, disabled: !cv().getObjects().length },
    'sep',
    { label: t('sc.zoomFit'), kbd: '⇧1', fn: () => setZoom(fitZoom()) },
    { label: t('sc.zoom100'), kbd: '⇧0', fn: () => setZoom(1) },
    'sep',
    { label: t('sc.title'), kbd: '?', fn: showShortcuts },
  ];
}
function onCanvasContextMenu(e) {
  e.preventDefault();
  const c = cv();
  const o = c.getActiveObject();
  if (o && o.isEditing) o.exitEditing();
  const inCanvas = e.target === c.upperCanvasEl;
  let at = null;
  if (inCanvas) {
    const p = c.getPointer(e);
    at = { x: p.x, y: p.y };
    const target = c.findTarget(e, false);
    if (target && !c.getActiveObjects().includes(target)) { c.discardActiveObject(); c.setActiveObject(target); }
    else if (!target) c.discardActiveObject();
    c.requestRenderAll();
  }
  openCtxMenu(e.clientX, e.clientY, selected().length ? selectionMenuItems({ at }) : emptyMenuItems(at));
}
function openLayerMenu(e, o, li) {
  e.preventDefault();
  const c = cv();
  const rename = () => $('.nm', li).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  // 숨김/잠금 레이어는 선택이 안 되므로 그 레이어만 다루는 메뉴
  if (o.visible === false || o.layerLocked) {
    const del = () => { state.suspend++; c.remove(o); state.suspend--; commit(); renderProps(); };
    openCtxMenu(e.clientX, e.clientY, [
      o.visible === false && { label: t('ctx.show'), kbd: '⇧⌘H', fn: () => { o.visible = true; c.requestRenderAll(); commit(); } },
      o.layerLocked && { label: t('ctx.unlock'), kbd: '⇧⌘L', fn: () => { o.layerLocked = false; applyLockState(o); c.requestRenderAll(); commit(); } },
      { label: t('ctx.rename'), fn: rename },
      'sep',
      { label: t('props.delete'), fn: del },
    ]);
    return;
  }
  if (!c.getActiveObjects().includes(o)) { c.discardActiveObject(); c.setActiveObject(o); c.requestRenderAll(); }
  openCtxMenu(e.clientX, e.clientY, selectionMenuItems({ fromLayer: rename }));
}

// ---------------------------------------------------------------- keyboard
function isTyping() {
  return isTextEntry() || document.activeElement?.tagName === 'SELECT';
}
/** 글자 입력 중인지 (붙여넣기·복사 판단용) */
function isTextEntry() {
  const el = document.activeElement;
  if (!el || el.id === 'clipSink') return false;
  if (el.tagName === 'TEXTAREA' || el.isContentEditable) return true;
  if (el.tagName === 'INPUT') return !['checkbox', 'radio', 'button', 'color', 'file', 'range'].includes(el.type);
  return false;
}
function onKey(e) {
  if (!$('#modal').hidden) return;
  if (ctxOpen()) { if (e.key === 'Escape') { e.preventDefault(); closeCtxMenu(); } return; }
  const c = cv();
  const o = c.getActiveObject();
  if (o && o.isEditing) {
    if (e.key === 'Escape') { o.exitEditing(); c.setActiveObject(o); c.requestRenderAll(); }
    return;
  }
  if (isTyping()) {
    if (e.key === 'Escape') document.activeElement.blur();
    return;
  }
  const mod = e.metaKey || e.ctrlKey;
  const code = e.code;
  const k = e.key.toLowerCase();

  // 클립보드: 브라우저 copy/cut/paste 이벤트로 처리하고, 이벤트가 안 오는 환경(Safari 등)에선 Clipboard API로 대체
  const ck = code || ('Key' + k.toUpperCase());
  if (mod && !e.altKey && ['KeyC', 'KeyX', 'KeyV'].includes(ck)) {
    // 포커스를 숨은 입력칸으로 옮겨서 브라우저가 copy/paste 이벤트(이미지 데이터 포함)를 확실히 보내게 함
    const sink = $('#clipSink');
    sink.value = ' ';
    sink.focus({ preventScroll: true });
    sink.select();
    clipEvent.fired = false;
    clearTimeout(clipEvent.timer);
    clipEvent.timer = setTimeout(() => {
      if (clipEvent.fired || isTextEntry()) return;
      if (ck === 'KeyV') pasteFromMenu(null);
      else copySelection(ck === 'KeyX');
    }, 120);
    return;
  }

  const run = (fn) => { e.preventDefault(); fn(); };
  if (mod && code === 'KeyZ') return run(() => (e.shiftKey ? redo() : undo()));
  if (mod && code === 'KeyY') return run(redo);
  if (mod && code === 'KeyD') return run(duplicate);
  if (mod && code === 'KeyA') return run(selectAll);
  if (mod && code === 'KeyG') return run(() => (e.shiftKey ? ungroupSel() : groupSel()));
  if (mod && e.shiftKey && code === 'KeyH') return run(toggleHidden);
  if (mod && e.shiftKey && code === 'KeyL') return run(toggleLock);
  if (mod && e.shiftKey && code === 'KeyK') return run(() => $('#fileImage').click());
  if (mod && code === 'BracketRight') return run(() => arrange(e.altKey ? 'front' : 'forward'));
  if (mod && code === 'BracketLeft') return run(() => arrange(e.altKey ? 'back' : 'backward'));
  if (mod && (k === '=' || k === '+' || code === 'Equal')) return run(() => setZoom(state.zoom * 1.25));
  if (mod && (k === '-' || code === 'Minus')) return run(() => setZoom(state.zoom / 1.25));
  if (mod && code === 'KeyS') return run(() => download(JSON.stringify(projectData()), `${t('file.project')}.json`, 'application/json'));
  if (mod && code === 'KeyO') return run(() => $('#fileProject').click());
  if (mod) return;

  if (e.ctrlKey && e.altKey && code === 'KeyH') return run(() => distribute('h'));
  if (e.ctrlKey && e.altKey && code === 'KeyV') return run(() => distribute('v'));
  if (e.altKey) {
    const map = { KeyA: 'left', KeyH: 'hcenter', KeyD: 'right', KeyW: 'top', KeyV: 'vcenter', KeyS: 'bottom' };
    if (map[code]) return run(() => alignTo(map[code]));
    return;
  }
  if (e.shiftKey && code === 'Digit0') return run(() => setZoom(1));
  if (e.shiftKey && code === 'Digit1') return run(() => setZoom(fitZoom()));
  if (e.shiftKey && code === 'Digit2') return run(zoomToSelection);
  if (e.shiftKey && code === 'KeyH') return run(() => flip('h'));
  if (e.shiftKey && code === 'KeyV') return run(() => flip('v'));
  if (e.key === '?' || (e.shiftKey && code === 'Slash')) return run(showShortcuts);
  if (e.key === 'PageDown') return run(() => switchSide('back'));
  if (e.key === 'PageUp') return run(() => switchSide('front'));
  if (e.key === 'Escape') return run(() => { c.discardActiveObject(); c.requestRenderAll(); closeColorPop(); });
  if (e.key === 'Enter' && o && o.type === 'textbox') return run(() => { o.enterEditing(); o.selectAll(); });
  if ((e.key === 'Delete' || e.key === 'Backspace') && o) return run(removeSelected);
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (arrows[e.key] && o) {
    e.preventDefault();
    const step = e.shiftKey ? MM : MM * 0.1;
    o.left += arrows[e.key][0] * step; o.top += arrows[e.key][1] * step;
    o.setCoords(); c.requestRenderAll(); renderPropsLive();
    clearTimeout(o._nudgeT); o._nudgeT = setTimeout(commit, 400);
    return;
  }
  if (!e.shiftKey) {
    const tools = { KeyT: 'text', KeyR: 'rect', KeyO: 'circle', KeyL: 'line', KeyQ: 'qr', KeyI: 'image' };
    if (tools[code]) return run(() => addByType(tools[code]));
  }
}

// ---------------------------------------------------------------- wiring
function wire() {
  $$('[data-add]').forEach((b) => (b.onclick = () => addByType(b.dataset.add)));
  $('#fileImage').onchange = (e) => { const f = e.target.files[0]; if (f) addImageFile(f); e.target.value = ''; };
  $('#zoomIn').onclick = () => setZoom(state.zoom * 1.25);
  $('#zoomOut').onclick = () => setZoom(state.zoom / 1.25);
  $('#zoomFit').onclick = () => setZoom(fitZoom());
  $('#btnUndo').onclick = undo;
  $('#btnRedo').onclick = redo;
  $('#btnSnap').onclick = () => setSnap(!state.snap);
  $('#btnSnap').classList.toggle('on', state.snap);
  $('#btnTheme').onclick = () => {
    state.theme = { system: 'light', light: 'dark', dark: 'system' }[state.theme];
    store.set('bizcard-theme-mode', state.theme);
    applyTheme();
    toast(`${t('tb.theme')}: ${t('theme.' + state.theme)}`, 1200);
  };
  $('#langSel').onchange = (e) => setLang(e.target.value);

  // 드롭다운 메뉴들
  const menus = [['#btnMenu', '#mainMenu'], ['#btnExport', '#exportMenu'], ['#btnGuides', '#guideMenu']];
  for (const [b, m] of menus) {
    $(b).onclick = (e) => {
      e.stopPropagation();
      const open = !$(m).classList.contains('open');
      menus.forEach(([, mm]) => $(mm).classList.remove('open'));
      $(m).classList.toggle('open', open);
    };
    $(m).addEventListener('click', (e) => e.stopPropagation());
  }
  document.addEventListener('click', () => menus.forEach(([, m]) => $(m).classList.remove('open')));
  $$('[data-guide]').forEach((i) => (i.onchange = () => setGuide(i.dataset.guide, i.checked)));
  $$('[data-legend]').forEach((b) => (b.onclick = () => setGuide(b.dataset.legend, !state.guides[b.dataset.legend])));

  $$('[data-menu]').forEach((b) => (b.onclick = async () => {
    $('#mainMenu').classList.remove('open');
    const k = b.dataset.menu;
    if (k === 'save') download(JSON.stringify(projectData()), `${t('file.project')}.json`, 'application/json');
    if (k === 'open') $('#fileProject').click();
    if (k === 'new') {
      if (!(await confirm2(t('new.title'), t('new.body')))) return;
      for (const s of SIDES) {
        const c = state.canvases[s];
        state.suspend++; c.discardActiveObject(); c.clear(); c.backgroundColor = '#ffffff'; state.suspend--;
        c.requestRenderAll(); commit(s);
      }
      renderPages(); renderLayers(); renderProps();
    }
  }));
  $('#fileProject').onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { await loadProject(JSON.parse(await f.text())); toast(t('proj.opened')); } catch (err) { alert2(t('proj.openFail'), esc(err.message)); }
  };

  $('#fileRef').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) loadRefFile(f); };
  $('#btnFont').onclick = () => $('#fileFont').click();
  $('#fileFont').onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const id = await addCustomFont(f.name, await f.arrayBuffer());
      toast(t('font.added'));
      const o = cv().getActiveObject();
      if (o && o.type === 'textbox') { await applyFont(o, id); commit(); }
      renderProps();
    } catch (err) {
      alert2(t('font.readFail'), `${t('font.readFailBody')}<br/><small>${esc(err.message)}</small>`);
    }
  };

  $$('[data-export]').forEach((b) => (b.onclick = () => {
    const x = b.dataset.export;
    $('#exportMenu').classList.remove('open');
    if (x === 'ai' || x === 'pdf') exportPrint(x);
    else if (x === 'png-front') exportPng('front');
    else if (x === 'png-back') exportPng('back');
    else if (x === 'roster') openRoster();
    else if (x === 'vcf') download(buildVCard(), `${roleText('name').split('\n')[0] || t('file.contact')}.vcf`, 'text/vcard');
  }));

  document.addEventListener('keydown', onKey);
  $('#stageScroll').addEventListener('contextmenu', onCanvasContextMenu);
  document.addEventListener('contextmenu', (e) => { if (!e.target.closest('input, textarea')) e.preventDefault(); });
  window.addEventListener('resize', closeCtxMenu);
  $('#stageScroll').addEventListener('scroll', closeCtxMenu);
  document.addEventListener('copy', (e) => onCopy(e));
  document.addEventListener('cut', (e) => onCopy(e, true));
  document.addEventListener('paste', onPaste);

  // 이미지 파일 끌어다 놓기
  const stage = $('#stage');
  stage.addEventListener('dragover', (e) => {
    if (![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault();
    stage.classList.add('drop-hint');
  });
  stage.addEventListener('dragleave', (e) => { if (!stage.contains(e.relatedTarget)) stage.classList.remove('drop-hint'); });
  stage.addEventListener('drop', async (e) => {
    stage.classList.remove('drop-hint');
    const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/') || /\.svg$/i.test(f.name));
    if (!files.length) return;
    e.preventDefault();
    for (const f of files) await addImageFile(f);
  });
  // ⌘/Ctrl + 휠 확대·축소
  $('#stageScroll').addEventListener('wheel', (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    setZoom(state.zoom * Math.exp(-e.deltaY * 0.01));
  }, { passive: false });
  // 빈 캔버스 영역 클릭 시 선택 해제
  $('#stageScroll').addEventListener('mousedown', (e) => {
    if (e.target.id === 'stageScroll') { cv().discardActiveObject(); cv().requestRenderAll(); }
  });
  window.addEventListener('resize', () => setZoom(fitZoom()));

  onLangChange(() => {
    $('#langSel').value = getLang();
    applyTheme(); renderChrome(); renderAssets(); renderPages(); renderLayers(); renderProps();
  });
}

// ---------------------------------------------------------------- boot
async function boot() {
  applyStatic();
  renderLangSel();
  applyTheme();
  for (const s of SIDES) state.canvases[s] = createCanvas(s);
  wire();
  renderChrome(); renderAssets(); syncGuideUI();
  setZoom(fitZoom());
  toast(t('font.prepare'), 4000);
  await loadFont(FALLBACK_ID).catch(() => toast(t('font.baseFail')));
  let restored = false;
  try {
    const saved = localStorage.getItem('bizcard-autosave');
    if (saved) {
      await loadProject(JSON.parse(saved));
      restored = SIDES.some((s) => state.canvases[s].getObjects().length);
    }
  } catch (e) { console.warn(e); }
  if (!restored) await applyStarter(STARTERS[0], { ask: false });
  SIDES.forEach((s) => { state.history[s] = { stack: [], idx: -1 }; commit(s); });
  setZoom(fitZoom());
  hideToast();
  renderPages(); renderLayers(); renderProps();
  window.__app = { state, recordCanvas, transformGroups, buildPrintFile, SIDES, setOrientation, alignTo, distribute, setLang };
}
boot();
