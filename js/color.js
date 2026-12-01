// CMYK <-> RGB 변환 및 화면색(hex) → 인쇄색(CMYK) 매핑 레지스트리
// 정밀 ICC 변환이 아닌 단순 공식입니다. 인쇄물의 기준값은 사용자가 입력한 CMYK 값입니다.

const registry = new Map(); // '#rrggbb' -> [c,m,y,k] (0~100)

export function cmykToHex([c, m, y, k]) {
  const C = c / 100, M = m / 100, Y = y / 100, K = k / 100;
  const r = Math.round(255 * (1 - C) * (1 - K));
  const g = Math.round(255 * (1 - M) * (1 - K));
  const b = Math.round(255 * (1 - Y) * (1 - K));
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function rgbToCmyk(r, g, b) {
  const R = r / 255, G = g / 255, B = b / 255;
  const k = 1 - Math.max(R, G, B);
  if (k >= 0.999) return [0, 0, 0, 100];
  const c = (1 - R - k) / (1 - k);
  const m = (1 - G - k) / (1 - k);
  const y = (1 - B - k) / (1 - k);
  return [c, m, y, k].map((v) => Math.round(v * 1000) / 10);
}

export function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** CMYK를 등록하고 화면용 hex를 돌려줍니다 */
export function registerCmyk(cmyk) {
  const hex = cmykToHex(cmyk);
  registry.set(hex, cmyk.map(Number));
  return hex;
}

export function exportRegistry() {
  return Object.fromEntries(registry);
}
export function importRegistry(obj) {
  if (!obj) return;
  for (const [k, v] of Object.entries(obj)) registry.set(k, v);
}

/**
 * 캔버스 색 문자열 → { cmyk:[0..1 x4], alpha } | null(투명)
 */
export function parseCssColor(str) {
  if (str == null || str === '' || str === 'none' || str === 'transparent') return null;
  if (typeof str !== 'string') return null; // gradient/pattern 미지원
  const col = new fabric.Color(str);
  const src = col.getSource(); // [r,g,b,a]
  if (!src || src[3] === 0) return null;
  const hex = '#' + col.toHex().toLowerCase();
  const cmyk = registry.get(hex) || rgbToCmyk(src[0], src[1], src[2]);
  return { cmyk: cmyk.map((v) => v / 100), alpha: src[3], hex };
}

export function cmykOf(hex) {
  if (!hex) return null;
  const h = hex.toLowerCase();
  if (registry.has(h)) return registry.get(h);
  const [r, g, b] = hexToRgb(h);
  return rgbToCmyk(r, g, b);
}

/** RGBA 픽셀 → CMYK(인터리브) + 알파 바이트 (이미지 인쇄용) */
export function rgbaToCmykBytes(rgba, w, h) {
  const n = w * h;
  const cmyk = new Uint8Array(n * 4);
  const alpha = new Uint8Array(n);
  let hasAlpha = false;
  for (let i = 0; i < n; i++) {
    const r = rgba[i * 4] / 255, g = rgba[i * 4 + 1] / 255, b = rgba[i * 4 + 2] / 255;
    const a = rgba[i * 4 + 3];
    alpha[i] = a;
    if (a < 255) hasAlpha = true;
    const k = 1 - Math.max(r, g, b);
    let c = 0, m = 0, y = 0;
    if (k < 0.999) {
      c = (1 - r - k) / (1 - k);
      m = (1 - g - k) / (1 - k);
      y = (1 - b - k) / (1 - k);
    }
    cmyk[i * 4] = Math.round(c * 255);
    cmyk[i * 4 + 1] = Math.round(m * 255);
    cmyk[i * 4 + 2] = Math.round(y * 255);
    cmyk[i * 4 + 3] = Math.round(k * 255);
  }
  return { cmyk, alpha, hasAlpha };
}

// 자주 쓰는 인쇄 색상
export const SWATCHES = [
  { name: '먹 100', cmyk: [0, 0, 0, 100] },
  { name: '먹 70', cmyk: [0, 0, 0, 70] },
  { name: '먹 40', cmyk: [0, 0, 0, 40] },
  { name: '먹 10', cmyk: [0, 0, 0, 10] },
  { name: '흰색', cmyk: [0, 0, 0, 0] },
  { name: '네이비', cmyk: [100, 80, 30, 20] },
  { name: '블루', cmyk: [100, 60, 0, 0] },
  { name: '스카이', cmyk: [60, 10, 0, 0] },
  { name: '그린', cmyk: [80, 10, 90, 0] },
  { name: '레드', cmyk: [0, 100, 100, 0] },
  { name: '오렌지', cmyk: [0, 60, 100, 0] },
  { name: '옐로', cmyk: [0, 10, 100, 0] },
  { name: '버건디', cmyk: [30, 100, 70, 30] },
  { name: '골드', cmyk: [20, 30, 70, 10] },
  { name: '베이지', cmyk: [5, 8, 20, 0] },
];
