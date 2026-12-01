// Canvas2D 흉내 컨텍스트: fabric 객체의 render()를 가로채 인쇄용 벡터 "디스플레이 리스트"로 기록.
// - 텍스트는 opentype.js로 글자 윤곽선(아웃라인)으로 변환
// - 좌표는 카드 좌표(pt, y 아래쪽)로 기록됨
import { parseCssColor } from './color.js';
import { getOtFont, FALLBACK_ID } from './fonts.js';
import { t } from './i18n.js';

const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

const measureCtx = document.createElement('canvas').getContext('2d');

function parseFont(font) {
  // 예: 'normal normal 12px "f-pretendard-400"' / 'normal 400 12px f-a-400, f-b-400'
  const m = font.match(/([\d.]+)px\s+(.*)$/);
  if (!m) return { size: 10, ids: [FALLBACK_ID] };
  const ids = m[2].split(',').map((s) => s.trim().replace(/^["']|["']$/g, ''));
  return { size: parseFloat(m[1]), ids };
}

export class RecorderContext {
  constructor() {
    this.items = [];
    this.warnings = new Set();
    this.state = {
      ctm: [1, 0, 0, 1, 0, 0],
      fillStyle: '#000000',
      strokeStyle: '#000000',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      miterLimit: 10,
      globalAlpha: 1,
      font: '10px sans-serif',
      dash: [],
      textAlign: 'start',
      textBaseline: 'alphabetic',
    };
    this.stack = [];
    this.path = []; // [{pts:[{op,x..}], closed}]
    this.canvas = { setAttribute() {}, getAttribute() { return null; }, removeAttribute() {}, width: 1, height: 1, style: {} };
    this.direction = 'ltr';
    // 무시해도 되는 속성들
    this.globalCompositeOperation = 'source-over';
    this.imageSmoothingEnabled = true;
    this.shadowColor = '';
    this.shadowBlur = 0;
    this.shadowOffsetX = 0;
    this.shadowOffsetY = 0;
    this.letterSpacing = '0px';
  }
  // ---- state ----
  get fillStyle() { return this.state.fillStyle; }
  set fillStyle(v) { this.state.fillStyle = v; }
  get strokeStyle() { return this.state.strokeStyle; }
  set strokeStyle(v) { this.state.strokeStyle = v; }
  get lineWidth() { return this.state.lineWidth; }
  set lineWidth(v) { this.state.lineWidth = v; }
  get lineCap() { return this.state.lineCap; }
  set lineCap(v) { this.state.lineCap = v; }
  get lineJoin() { return this.state.lineJoin; }
  set lineJoin(v) { this.state.lineJoin = v; }
  get miterLimit() { return this.state.miterLimit; }
  set miterLimit(v) { this.state.miterLimit = v; }
  get globalAlpha() { return this.state.globalAlpha; }
  set globalAlpha(v) { this.state.globalAlpha = v; }
  get font() { return this.state.font; }
  set font(v) { this.state.font = v; }
  get textAlign() { return this.state.textAlign; }
  set textAlign(v) { this.state.textAlign = v; }
  get textBaseline() { return this.state.textBaseline; }
  set textBaseline(v) { this.state.textBaseline = v; }

  save() {
    this.stack.push({ ...this.state, ctm: [...this.state.ctm], dash: [...this.state.dash] });
  }
  restore() {
    if (this.stack.length) this.state = this.stack.pop();
  }
  setLineDash(d) { this.state.dash = d || []; }
  getLineDash() { return this.state.dash; }
  transform(a, b, c, d, e, f) { this.state.ctm = mul(this.state.ctm, [a, b, c, d, e, f]); }
  setTransform(a, b, c, d, e, f) {
    if (typeof a === 'object' && a) ({ a, b, c, d, e, f } = a);
    this.state.ctm = [a, b, c, d, e, f];
  }
  resetTransform() { this.state.ctm = [1, 0, 0, 1, 0, 0]; }
  getTransform() { const [a, b, c, d, e, f] = this.state.ctm; return new DOMMatrix([a, b, c, d, e, f]); }
  translate(x, y) { this.transform(1, 0, 0, 1, x, y); }
  scale(x, y) { this.transform(x, 0, 0, y, 0, 0); }
  rotate(t) { const c = Math.cos(t), s = Math.sin(t); this.transform(c, s, -s, c, 0, 0); }
  measureText(t) { measureCtx.font = this.state.font; return measureCtx.measureText(t); }
  createLinearGradient() { this.warnings.add(t('w.gradient')); return { addColorStop() {} }; }
  createRadialGradient() { return this.createLinearGradient(); }
  createPattern() { return null; }
  clip() { /* fabric clipPath 미사용 */ }
  clearRect() {}
  drawFocusIfNeeded() {}
  isPointInPath() { return false; }

  // ---- path ----
  _pt(x, y) { return apply(this.state.ctm, x, y); }
  _cur() { return this.path[this.path.length - 1]; }
  beginPath() { this.path = []; }
  moveTo(x, y) { const [X, Y] = this._pt(x, y); this.path.push({ pts: [{ op: 'M', x: X, y: Y }], closed: false }); this._last = [x, y]; }
  lineTo(x, y) {
    if (!this._cur()) return this.moveTo(x, y);
    const [X, Y] = this._pt(x, y);
    this._cur().pts.push({ op: 'L', x: X, y: Y });
    this._last = [x, y];
  }
  bezierCurveTo(x1, y1, x2, y2, x, y) {
    if (!this._cur()) this.moveTo(x1, y1);
    const a = this._pt(x1, y1), b = this._pt(x2, y2), c = this._pt(x, y);
    this._cur().pts.push({ op: 'C', x1: a[0], y1: a[1], x2: b[0], y2: b[1], x: c[0], y: c[1] });
    this._last = [x, y];
  }
  quadraticCurveTo(cx, cy, x, y) {
    const [x0, y0] = this._last || [cx, cy];
    this.bezierCurveTo(x0 + (2 / 3) * (cx - x0), y0 + (2 / 3) * (cy - y0), x + (2 / 3) * (cx - x), y + (2 / 3) * (cy - y), x, y);
  }
  closePath() {
    const c = this._cur();
    if (c) {
      c.closed = true;
      const m = c.pts[0];
      this._last = null;
      // 다음 그리기를 위해 시작점으로 (캔버스 규칙)
      this.path.push({ pts: [{ op: 'M', x: m.x, y: m.y }], closed: false, _implicit: true });
    }
  }
  rect(x, y, w, h) {
    this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath();
  }
  roundRect(x, y, w, h) { this.rect(x, y, w, h); }
  arc(cx, cy, r, a0, a1, ccw) { this.ellipse(cx, cy, r, r, 0, a0, a1, ccw); }
  ellipse(cx, cy, rx, ry, rot, a0, a1, ccw) {
    let sweep = a1 - a0;
    if (!ccw && sweep < 0) sweep += Math.PI * 2 * Math.ceil(-sweep / (Math.PI * 2));
    if (ccw && sweep > 0) sweep -= Math.PI * 2 * Math.ceil(sweep / (Math.PI * 2));
    if (Math.abs(a1 - a0) >= Math.PI * 2 - 1e-9) sweep = ccw ? -Math.PI * 2 : Math.PI * 2;
    const segs = Math.max(1, Math.ceil(Math.abs(sweep) / (Math.PI / 2)));
    const da = sweep / segs;
    const k = (4 / 3) * Math.tan(da / 4);
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const P = (ux, uy) => [cx + ux * cr - uy * sr, cy + ux * sr + uy * cr];
    let a = a0;
    const s = P(rx * Math.cos(a), ry * Math.sin(a));
    if (this._cur() && this._cur().pts.length && !this._cur()._implicit) this.lineTo(s[0], s[1]);
    else this.moveTo(s[0], s[1]);
    for (let i = 0; i < segs; i++) {
      const b = a + da;
      const p1 = P(rx * (Math.cos(a) - k * Math.sin(a)), ry * (Math.sin(a) + k * Math.cos(a)));
      const p2 = P(rx * (Math.cos(b) + k * Math.sin(b)), ry * (Math.sin(b) - k * Math.cos(b)));
      const p3 = P(rx * Math.cos(b), ry * Math.sin(b));
      this.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
      a = b;
    }
  }

  _subpaths() {
    return this.path.filter((s) => s.pts.length > 1).map((s) => ({ pts: s.pts, closed: s.closed }));
  }
  _scale() {
    const m = this.state.ctm;
    return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
  }
  fill(a, b) {
    const rule = typeof a === 'string' ? a : typeof b === 'string' ? b : 'nonzero';
    const col = parseCssColor(this.state.fillStyle);
    const subs = this._subpaths();
    if (!col || !subs.length) return;
    this.items.push({ type: 'path', subpaths: subs, fill: col.cmyk, fillRule: rule, alpha: this.state.globalAlpha * col.alpha });
  }
  stroke() {
    const col = parseCssColor(this.state.strokeStyle);
    const subs = this._subpaths();
    if (!col || !subs.length || this.state.lineWidth <= 0) return;
    this.items.push({
      type: 'path', subpaths: subs, stroke: col.cmyk,
      lineWidth: this.state.lineWidth * this._scale(),
      lineCap: this.state.lineCap, lineJoin: this.state.lineJoin,
      dash: this.state.dash.map((d) => d * this._scale()),
      alpha: this.state.globalAlpha * col.alpha,
    });
  }
  fillRect(x, y, w, h) {
    const saved = this.path;
    this.path = [];
    this.rect(x, y, w, h);
    this.fill();
    this.path = saved;
  }
  strokeRect(x, y, w, h) {
    const saved = this.path;
    this.path = [];
    this.rect(x, y, w, h);
    this.stroke();
    this.path = saved;
  }

  // ---- text → outlines ----
  _textPath(str, x, y) {
    const { size, ids } = parseFont(this.state.font);
    const fonts = ids.map((id) => getOtFont(id)).filter(Boolean);
    if (!fonts.length) { this.warnings.add(t('w.fontNotLoaded')); return []; }
    measureCtx.font = this.state.font;
    const chars = Array.from(str);
    let dx = 0;
    if (this.state.textAlign === 'center') dx = -measureCtx.measureText(str).width / 2;
    else if (this.state.textAlign === 'right' || this.state.textAlign === 'end') dx = -measureCtx.measureText(str).width;
    const subs = [];
    let prefix = '';
    for (const ch of chars) {
      const cx = x + dx + measureCtx.measureText(prefix).width;
      prefix += ch;
      if (/\s/.test(ch)) continue;
      let font = fonts.find((f) => f.charToGlyphIndex(ch) > 0);
      if (!font) { font = fonts[0]; this.warnings.add(t('w.missingGlyph', { ch })); }
      const p = font.charToGlyph(ch).getPath(cx, y, size);
      let cur = null;
      let last = [cx, y];
      for (const c of p.commands) {
        if (c.type === 'M') { cur = { pts: [], closed: false }; subs.push(cur); const [X, Y] = this._pt(c.x, c.y); cur.pts.push({ op: 'M', x: X, y: Y }); last = [c.x, c.y]; }
        else if (c.type === 'L') { const [X, Y] = this._pt(c.x, c.y); cur.pts.push({ op: 'L', x: X, y: Y }); last = [c.x, c.y]; }
        else if (c.type === 'C') {
          const a = this._pt(c.x1, c.y1), b = this._pt(c.x2, c.y2), e = this._pt(c.x, c.y);
          cur.pts.push({ op: 'C', x1: a[0], y1: a[1], x2: b[0], y2: b[1], x: e[0], y: e[1] }); last = [c.x, c.y];
        } else if (c.type === 'Q') {
          const [x0, y0] = last;
          const a = this._pt(x0 + (2 / 3) * (c.x1 - x0), y0 + (2 / 3) * (c.y1 - y0));
          const b = this._pt(c.x + (2 / 3) * (c.x1 - c.x), c.y + (2 / 3) * (c.y1 - c.y));
          const e = this._pt(c.x, c.y);
          cur.pts.push({ op: 'C', x1: a[0], y1: a[1], x2: b[0], y2: b[1], x: e[0], y: e[1] }); last = [c.x, c.y];
        } else if (c.type === 'Z') { if (cur) cur.closed = true; }
      }
    }
    return subs.filter((s) => s.pts.length > 1);
  }
  fillText(str, x, y) {
    const col = parseCssColor(this.state.fillStyle);
    if (!col) return;
    const subs = this._textPath(String(str), x, y);
    if (!subs.length) return;
    this.items.push({ type: 'path', subpaths: subs, fill: col.cmyk, fillRule: 'nonzero', alpha: this.state.globalAlpha * col.alpha, glyphs: true });
  }
  strokeText(str, x, y) {
    const col = parseCssColor(this.state.strokeStyle);
    if (!col) return;
    const subs = this._textPath(String(str), x, y);
    if (!subs.length) return;
    this.items.push({ type: 'path', subpaths: subs, stroke: col.cmyk, lineWidth: this.state.lineWidth * this._scale(), lineCap: 'round', lineJoin: 'round', dash: [], alpha: this.state.globalAlpha * col.alpha });
  }

  // ---- images ----
  drawImage(img, ...a) {
    let sx = 0, sy = 0, sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height, dx, dy, dw, dh;
    if (a.length === 2) [dx, dy] = a, (dw = sw), (dh = sh);
    else if (a.length === 4) [dx, dy, dw, dh] = a;
    else [sx, sy, sw, sh, dx, dy, dw, dh] = a;
    // 원본 전체 이미지가 놓일 행렬 (픽셀 공간 → 카드 좌표)
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const kx = dw / sw, ky = dh / sh;
    const m = mul(this.state.ctm, [kx, 0, 0, ky, dx - sx * kx, dy - sy * ky]);
    const cropped = sx > 0 || sy > 0 || sw < iw || sh < ih;
    const clip = cropped ? [this._pt(dx, dy), this._pt(dx + dw, dy), this._pt(dx + dw, dy + dh), this._pt(dx, dy + dh)] : null;
    this.items.push({ type: 'image', source: img, width: iw, height: ih, matrix: m, clip, alpha: this.state.globalAlpha });
  }
}

/** 한 면(side)의 fabric 캔버스를 디스플레이 리스트로 변환 */
export function recordCanvas(canvas) {
  const ctx = new RecorderContext();
  const objs = canvas.getObjects().filter((o) => o.visible !== false && !o.excludeFromExport);
  const walk = (o, fn) => { fn(o); if (o._objects) o._objects.forEach((c) => walk(c, fn)); };
  const groups = [];
  if (canvas.backgroundColor && typeof canvas.backgroundColor === 'string') {
    // 배경색은 맨 아래에 도련 전체 채움
    const col = parseCssColor(canvas.backgroundColor);
    if (col) {
      const w = canvas.cardW, h = canvas.cardH;
      groups.push({ name: 'background', items: [{
        type: 'path', fill: col.cmyk, fillRule: 'nonzero', alpha: col.alpha,
        subpaths: [{ closed: true, pts: [{ op: 'M', x: 0, y: 0 }, { op: 'L', x: w, y: 0 }, { op: 'L', x: w, y: h }, { op: 'L', x: 0, y: h }] }],
      }] });
    }
  }
  for (const o of objs) {
    const saved = [];
    walk(o, (x) => { saved.push([x, x.objectCaching]); x.objectCaching = false; });
    if (o.shadow) ctx.warnings.add(t('w.shadow'));
    const start = ctx.items.length;
    try {
      ctx.stack = [];
      ctx.resetTransform();
      ctx.globalAlpha = 1;
      o.render(ctx);
    } finally {
      saved.forEach(([x, v]) => (x.objectCaching = v));
    }
    const items = ctx.items.slice(start);
    if (items.length) groups.push({ name: o.name || o.type, items });
  }
  return { groups, warnings: [...ctx.warnings] };
}

/** 디스플레이 리스트 전체에 아핀 변환 적용 (세로형 → 가로 템플릿 회전 등) */
export function transformGroups(groups, m) {
  const P = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const tp = (p) => {
    if (p.op === 'C') {
      const a = P(p.x1, p.y1), b = P(p.x2, p.y2), c = P(p.x, p.y);
      return { op: 'C', x1: a[0], y1: a[1], x2: b[0], y2: b[1], x: c[0], y: c[1] };
    }
    const [x, y] = P(p.x, p.y);
    return { op: p.op, x, y };
  };
  return groups.map((g) => ({
    ...g,
    items: g.items.map((it) => {
      if (it.type === 'path') return { ...it, subpaths: it.subpaths.map((sp) => ({ ...sp, pts: sp.pts.map(tp) })) };
      if (it.type === 'image') return { ...it, matrix: mul(m, it.matrix), clip: it.clip && it.clip.map(([x, y]) => P(x, y)) };
      return it;
    }),
  }));
}
