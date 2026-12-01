// 인쇄 전 점검 — 업체 작업 가이드(메가프린트 공통유의사항 등) 기준
//  · 색상: CMYK, 검정은 K100 권장(혼합 검정은 핀 어긋남), 잉크 총량 250% 초과 시 뒷묻음, 농도 10% 미만은 흐림
//  · 오버프린트: 색 위의 K100 은 접수 시 자동 오버프린트 → K99 권장
//  · 선: 0.5pt 미만은 인쇄되지 않을 수 있음
//  · 이미지: 300dpi 이상
//  · 효과: 투명도/그림자 등은 의도대로 인쇄되지 않을 수 있음
//  · 재단: 잘리면 안 되는 내용은 재단선 안쪽 2mm 이상(앱은 3mm 안전영역), 배경은 작업선까지,
//          작업선 밖 편집은 파일 오류, 재단선 근처 테두리는 오차가 도드라짐
import { cmykOf, registerCmyk, cmykToHex, hexToRgb } from './color.js';
import { SPEC, MM } from './spec.js';
import { t } from './i18n.js';
import { MIN_PRINT_PT } from './presets.js';

const TRIM = SPEC.trimInset, SAFE = SPEC.safeInset;
const isText = (o) => o.type === 'textbox';
const box = (o) => { const b = o.getBoundingRect(true, true); return { l: b.left, t: b.top, r: b.left + b.width, b: b.top + b.height }; };
const overlap = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
const sum = (c) => c.reduce((a, v) => a + v, 0);
const eq = (c, d) => c && d && c.every((v, i) => Math.abs(v - d[i]) < 0.5);
const K100 = [0, 0, 0, 100];

/** 객체(그룹 포함)의 단색 채우기/선 색상 목록 */
function paintsOf(o) {
  const out = [];
  const walk = (x) => {
    if (typeof x.fill === 'string' && x.fill && x.fill !== 'transparent') out.push({ cmyk: cmykOf(x.fill), obj: x, prop: 'fill' });
    if (typeof x.stroke === 'string' && x.stroke && x.strokeWidth > 0) out.push({ cmyk: cmykOf(x.stroke), obj: x, prop: 'stroke' });
    (x._objects || []).forEach(walk);
  };
  walk(o);
  return out.filter((p) => p.cmyk);
}
const isColored = (cmyk) => cmyk && sum(cmyk) > 0.5;

/**
 * @returns [{ side, name, msg, fix?: () => void }]
 */
export function runPreflight(canvases, sideLabel, helpers = {}) {
  const issues = [];
  for (const [side, c] of Object.entries(canvases)) {
    const W = c.cardW, H = c.cardH;
    const S = sideLabel(side);
    const objs = c.getObjects().filter((o) => o.visible !== false);
    const bg = cmykOf(c.backgroundColor || '#ffffff');
    const push = (o, key, params = {}, fix) => issues.push({ side, name: o ? o.name : '', msg: t(key, { side: S, name: o ? o.name : t('props.background'), ...params }), fix });

    // 배경색 점검
    if (bg && sum(bg) > 250) push(null, 'pf.tac', { v: Math.round(sum(bg)) });
    if (bg && isColored(bg) && Math.max(...bg) < 10) push(null, 'pf.lightTint');

    objs.forEach((o, idx) => {
      const b = box(o);
      const paints = paintsOf(o);

      // 안전 영역
      if ((isText(o) || o.kind === 'qr') && (b.l < SAFE - 0.5 || b.t < SAFE - 0.5 || b.r > W - SAFE + 0.5 || b.b > H - SAFE + 0.5)) push(o, 'pf.outside');

      // ---- QR 코드 (업체 가이드: 래스터화 금지 / 일반 권장: 12mm 이상, 어두운 코드+밝은 바탕, 여백 4칸)
      if (o.type === 'image' && o.qrDetected) push(o, 'pf.qrRaster', {}, helpers.vectorizeQr ? () => helpers.vectorizeQr(o) : null);
      if (o.kind === 'qr') {
        const size = Math.min(b.r - b.l, b.b - b.t);
        if (size < 12 * MM - 0.5) push(o, 'pf.qrSmall', { v: (size / MM).toFixed(1) });
        const under = [...objs.slice(0, idx)].reverse().find((x) => { const xb = box(x); return xb.l <= b.l && xb.t <= b.t && xb.r >= b.r && xb.b >= b.b && paintsOf(x).some((q) => q.prop === 'fill'); });
        const underCmyk = under ? paintsOf(under).find((q) => q.prop === 'fill').cmyk : bg || [0, 0, 0, 0];
        const qrCmyk = cmykOf(o.fill);
        if (qrCmyk) {
          const lq = lum(qrCmyk), lb = lum(underCmyk);
          if (lq > lb) push(o, 'pf.qrInverted');
          else if ((lb + 0.05) / (lq + 0.05) < 4) push(o, 'pf.qrContrast');
        }
        const mod = (b.r - b.l) / (o.qrModules || 25);
        const q = { l: b.l - 4 * mod, t: b.t - 4 * mod, r: b.r + 4 * mod, b: b.b + 4 * mod };
        const intruder = objs.some((x, j) => {
          if (x === o) return false;
          const xb = box(x);
          if (!overlap(xb, q)) return false;
          // QR 아래 깔린 바탕(영역 전체를 덮는 것)은 괜찮음
          return !(j < idx && xb.l <= q.l && xb.t <= q.t && xb.r >= q.r && xb.b >= q.b);
        });
        if (intruder) push(o, 'pf.qrQuiet');
      }

      // 작은 글자
      if (isText(o) && o.fontSize < MIN_PRINT_PT) push(o, 'pf.small', { size: o.fontSize });

      // 이미지 해상도 (300dpi 권장)
      if (o.type === 'image') {
        const dpi = Math.round(o.width / (o.getScaledWidth() / 72));
        if (dpi < 300) push(o, 'pf.lowres', { dpi });
      }

      // 투명도/그림자 효과
      if ((o.opacity ?? 1) < 0.999) {
        const p = paints[0];
        // 단색 객체가 배경 위에만 있으면 투명도를 색 농도로 바꿔서 해결 가능
        const below = objs.slice(0, idx).some((x) => overlap(box(x), b));
        const fix = !below && paints.length && paints.every((q) => q.cmyk) && bg
          ? () => {
            const a = o.opacity;
            for (const q of paintsOf(o)) q.obj.set(q.prop, registerCmyk(q.cmyk.map((v, i) => Math.round(v * a + bg[i] * (1 - a)))));
            o.set('opacity', 1);
            o.dirty = true;
          }
          : null;
        void p;
        push(o, 'pf.opacity', { v: Math.round(o.opacity * 100) }, fix);
      }
      if (o.shadow) push(o, 'pf.shadow', {}, () => o.set('shadow', null));

      for (const p of paints) {
        // 잉크 총량
        if (sum(p.cmyk) > 250) { push(o, 'pf.tac', { v: Math.round(sum(p.cmyk)) }); break; }
      }
      for (const p of paints) {
        if (isColored(p.cmyk) && Math.max(...p.cmyk) < 10) { push(o, 'pf.lightTint'); break; }
      }

      // 0.5pt 미만 선 (가이드: 0.5pt 이하 라인은 인쇄되지 않을 수 있음)
      {
        const thin = [];
        const walk = (x, k) => {
          const sc = x.strokeUniform ? 1 : k * Math.sqrt(Math.abs((x.scaleX || 1) * (x.scaleY || 1)));
          if (typeof x.stroke === 'string' && x.stroke && x.strokeWidth > 0 && x.strokeWidth * sc < 0.5 - 1e-6) thin.push([x, sc]);
          (x._objects || []).forEach((ch) => walk(ch, x.strokeUniform ? 1 : sc));
        };
        walk(o, 1);
        if (thin.length) push(o, 'pf.thinLine', { v: Math.round(Math.min(...thin.map(([x, sc]) => x.strokeWidth * sc)) * 100) / 100 }, () => {
          for (const [x, sc] of thin) x.set('strokeWidth', 0.5 / sc);
          o.dirty = true;
        });
      }

      // 혼합 검정 글자 (작은 글자는 K100 단색 권장)
      if (isText(o)) {
        const f = cmykOf(o.fill);
        if (f && f[3] >= 60 && f[0] + f[1] + f[2] > 0 && o.fontSize < 14) push(o, 'pf.richBlack', {}, () => o.set('fill', registerCmyk(K100)));
      }

      // 색 위의 K100 (글자 제외) → 자동 오버프린트 위험
      if (!isText(o)) {
        const k100 = paints.filter((p) => eq(p.cmyk, K100));
        if (k100.length) {
          const onColor = (bg && isColored(bg) && sum(bg) > 0) ||
            objs.slice(0, idx).some((x) => overlap(box(x), b) && (x.type === 'image' || paintsOf(x).some((q) => isColored(q.cmyk))));
          if (onColor) push(o, 'pf.k100', {}, () => { for (const p of k100) p.obj.set(p.prop, registerCmyk([0, 0, 0, 99])); o.dirty = true; });
        }
      }

      // 작업선 밖으로 나간 요소
      const eps = 1;
      const beyond = b.l < -eps || b.t < -eps || b.r > W + eps || b.b > H + eps;
      const simpleRect = o.type === 'rect' && !(o.angle % 360) && !(o.stroke && o.strokeWidth);
      if (beyond) {
        push(o, 'pf.beyond', {}, simpleRect ? () => clampRect(o, Math.max(0, b.l), Math.max(0, b.t), Math.min(W, b.r), Math.min(H, b.b)) : null);
      }

      // 재단선 근처에서 끝나는 배경/이미지 → 흰 여백 위험
      if (!isText(o) && o.kind !== 'qr' && o.type !== 'line' && (o.type === 'image' || paints.some((p) => p.prop === 'fill'))) {
        const near = (v, edge) => Math.abs(v - edge) <= TRIM + 1.5 * MM && Math.abs(v - edge) > eps;
        const gaps = { l: near(b.l, 0), t: near(b.t, 0), r: near(b.r, W), b: near(b.b, H) };
        if (Object.values(gaps).some(Boolean)) {
          push(o, 'pf.gap', {}, simpleRect ? () => clampRect(o, gaps.l ? 0 : b.l, gaps.t ? 0 : b.t, gaps.r ? W : b.r, gaps.b ? H : b.b) : null);
        }
      }

      // 재단선 근처 테두리
      if ((o.type === 'rect' || o.type === 'ellipse') && o.stroke && o.strokeWidth > 0 &&
        b.l < SAFE && b.t < SAFE && b.r > W - SAFE && b.b > H - SAFE && o.strokeWidth < 2 * MM) {
        push(o, 'pf.border');
      }
    });

    if (side === 'back' && !objs.length && (!bg || !isColored(bg))) issues.push({ side, name: '', msg: t('pf.backEmpty') });
  }
  return issues;
}

/** CMYK(0~100) → 상대 휘도 */
function lum(cmyk) {
  const [r, g, b] = hexToRgb(cmykToHex(cmyk)).map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function clampRect(o, l, t, r, b) {
  if (!o.stroke) o.set('strokeWidth', 0);
  o.set({ left: l, top: t, width: (r - l) / (o.scaleX || 1), height: (b - t) / (o.scaleY || 1), originX: 'left', originY: 'top' });
  o.setCoords();
}
