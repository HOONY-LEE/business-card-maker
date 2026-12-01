// 글꼴 카탈로그 & 로더
// 각 굵기 파일 = 하나의 font id (CSS family 이름으로 그대로 사용). 화면(FontFace)과
// 인쇄 출력(opentype.js 윤곽선 변환)이 같은 파일을 쓰므로 결과가 일치합니다.

const GF = 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl';
const FS = (pkg, w) => `https://cdn.jsdelivr.net/npm/@fontsource/${pkg}@5.0.8/files/${pkg}-latin-${w}-normal.woff`;
const PRET = (w) => `https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/public/static/Pretendard-${w}.otf`;

const W = { 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black' };

function fam(family, label, kind, weights) {
  return { family, label, kind, weights: weights.map(([w, url]) => ({ weight: w, url, id: `f-${family}-${w}` })) };
}
/** Google Fonts 저장소(static TTF): 파일명 규칙 Name-Weight.ttf */
const gf = (dir, base, weights) => weights.map((w) => [w, `${GF}/${dir}/${base}-${W[w]}.ttf`]);
/** Fontsource(라틴 서브셋 WOFF) */
const fs = (pkg, weights) => weights.map((w) => [w, FS(pkg, w)]);

// kind: ko 한글 본문 · koDisplay 한글 개성/손글씨 · sans 영문 산세리프 · serif 영문 세리프 · display 영문 디스플레이/손글씨
export const FAMILIES = [
  // ---- 한글 본문
  fam('pretendard', 'Pretendard (프리텐다드)', 'ko', [300, 400, 500, 600, 700, 800].map((w) => [w, PRET(W[w])])),
  fam('nanumgothic', '나눔고딕', 'ko', gf('nanumgothic', 'NanumGothic', [400, 700, 800])),
  fam('gothica1', 'Gothic A1 (고딕 A1)', 'ko', gf('gothica1', 'GothicA1', [300, 400, 500, 600, 700, 800, 900])),
  fam('ibmplexsanskr', 'IBM Plex Sans KR', 'ko', gf('ibmplexsanskr', 'IBMPlexSansKR', [300, 400, 500, 600, 700])),
  fam('gowundodum', '고운돋움', 'ko', gf('gowundodum', 'GowunDodum', [400])),
  fam('sunflower', '해바라기 (Sunflower)', 'ko', gf('sunflower', 'Sunflower', [300, 500, 700])),
  fam('nanummyeongjo', '나눔명조', 'ko', gf('nanummyeongjo', 'NanumMyeongjo', [400, 700, 800])),
  fam('gowunbatang', '고운바탕', 'ko', gf('gowunbatang', 'GowunBatang', [400, 700])),
  fam('songmyung', '송명 (Song Myung)', 'ko', gf('songmyung', 'SongMyung', [400])),
  fam('diphylleia', '디필레이아 (Diphylleia)', 'ko', gf('diphylleia', 'Diphylleia', [400])),
  fam('orbit', '오르빗 (Orbit)', 'ko', gf('orbit', 'Orbit', [400])),
  fam('nanumgothiccoding', '나눔고딕코딩', 'ko', gf('nanumgothiccoding', 'NanumGothicCoding', [400])),
  // ---- 한글 개성·손글씨
  fam('blackhansans', '검은고딕 (Black Han Sans)', 'koDisplay', gf('blackhansans', 'BlackHanSans', [400])),
  fam('dohyeon', '도현체', 'koDisplay', gf('dohyeon', 'DoHyeon', [400])),
  fam('jua', '주아체', 'koDisplay', gf('jua', 'Jua', [400])),
  fam('gugi', '구기 (Gugi)', 'koDisplay', gf('gugi', 'Gugi', [400])),
  fam('bagelfatone', '베이글 (Bagel Fat One)', 'koDisplay', gf('bagelfatone', 'BagelFatOne', [400])),
  fam('yeonsung', '연성 (Yeon Sung)', 'koDisplay', gf('yeonsung', 'YeonSung', [400])),
  fam('dongle', '동글 (Dongle)', 'koDisplay', gf('dongle', 'Dongle', [400, 700])),
  fam('gaegu', '개구 (Gaegu)', 'koDisplay', gf('gaegu', 'Gaegu', [400, 700])),
  fam('nanumpenscript', '나눔손글씨 펜', 'koDisplay', gf('nanumpenscript', 'NanumPenScript', [400])),
  fam('nanumbrushscript', '나눔손글씨 붓', 'koDisplay', gf('nanumbrushscript', 'NanumBrushScript', [400])),
  fam('eastseadokdo', '동해독도 (East Sea Dokdo)', 'koDisplay', gf('eastseadokdo', 'EastSeaDokdo', [400])),
  // ---- 영문 산세리프
  fam('poppins', 'Poppins', 'sans', fs('poppins', [300, 400, 500, 600, 700, 800])),
  fam('inter', 'Inter', 'sans', fs('inter', [300, 400, 500, 600, 700, 800])),
  fam('montserrat', 'Montserrat', 'sans', fs('montserrat', [300, 400, 600, 700])),
  fam('roboto', 'Roboto', 'sans', fs('roboto', [300, 400, 700])),
  fam('opensans', 'Open Sans', 'sans', fs('open-sans', [300, 400, 600, 700, 800])),
  fam('lato', 'Lato', 'sans', fs('lato', [300, 400, 700])),
  fam('manrope', 'Manrope', 'sans', fs('manrope', [300, 400, 500, 600, 700, 800])),
  fam('plusjakarta', 'Plus Jakarta Sans', 'sans', fs('plus-jakarta-sans', [300, 400, 500, 600, 700, 800])),
  fam('dmsans', 'DM Sans', 'sans', fs('dm-sans', [400, 500, 700])),
  fam('outfit', 'Outfit', 'sans', fs('outfit', [300, 400, 500, 600, 700])),
  fam('worksans', 'Work Sans', 'sans', fs('work-sans', [300, 400, 500, 600, 700])),
  fam('nunito', 'Nunito', 'sans', fs('nunito', [300, 400, 600, 700, 800])),
  fam('raleway', 'Raleway', 'sans', fs('raleway', [300, 400, 600, 700])),
  fam('rubik', 'Rubik', 'sans', fs('rubik', [300, 400, 500, 700])),
  fam('barlow', 'Barlow', 'sans', fs('barlow', [300, 400, 500, 600, 700])),
  fam('archivo', 'Archivo', 'sans', fs('archivo', [400, 600, 700])),
  fam('josefinsans', 'Josefin Sans', 'sans', fs('josefin-sans', [300, 400, 600, 700])),
  fam('spacegrotesk', 'Space Grotesk', 'sans', fs('space-grotesk', [300, 400, 500, 600, 700])),
  fam('oswald', 'Oswald', 'sans', fs('oswald', [300, 400, 500, 600, 700])),
  // ---- 영문 세리프
  fam('playfair', 'Playfair Display', 'serif', fs('playfair-display', [400, 700])),
  fam('cormorant', 'Cormorant Garamond', 'serif', fs('cormorant-garamond', [400, 600])),
  fam('ebgaramond', 'EB Garamond', 'serif', fs('eb-garamond', [400, 500, 600, 700])),
  fam('lora', 'Lora', 'serif', fs('lora', [400, 500, 600, 700])),
  fam('merriweather', 'Merriweather', 'serif', fs('merriweather', [300, 400, 700])),
  fam('librebaskerville', 'Libre Baskerville', 'serif', fs('libre-baskerville', [400, 700])),
  fam('sourceserif', 'Source Serif 4', 'serif', fs('source-serif-4', [400, 600, 700])),
  fam('notoserif', 'Noto Serif', 'serif', fs('noto-serif', [400, 700])),
  fam('dmserif', 'DM Serif Display', 'serif', fs('dm-serif-display', [400])),
  // ---- 영문 디스플레이·손글씨
  fam('bebas', 'Bebas Neue', 'display', fs('bebas-neue', [400])),
  fam('abril', 'Abril Fatface', 'display', fs('abril-fatface', [400])),
  fam('greatvibes', 'Great Vibes', 'display', fs('great-vibes', [400])),
  fam('dancingscript', 'Dancing Script', 'display', fs('dancing-script', [400, 700])),
  fam('pacifico', 'Pacifico', 'display', fs('pacifico', [400])),
  fam('caveat', 'Caveat', 'display', fs('caveat', [400, 700])),
];

export const FALLBACK_ID = 'f-pretendard-400';
export const WEIGHT_LABEL = { 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black' };

const byId = new Map();
for (const f of FAMILIES) for (const w of f.weights) byId.set(w.id, { ...w, family: f.family, label: f.label });

const loaded = new Map(); // id -> { otFont, buffer }
const pending = new Map();

export function fontInfo(id) {
  return byId.get(id);
}
export function familyOf(id) {
  const info = byId.get(id);
  return info ? FAMILIES.find((f) => f.family === info.family) : null;
}
export function isLoaded(id) {
  return loaded.has(id);
}
export function getOtFont(id) {
  return loaded.get(id)?.otFont || null;
}
export function customFonts() {
  return [...byId.values()].filter((f) => f.custom);
}

async function registerBuffer(id, buffer) {
  const face = new FontFace(id, buffer);
  await face.load();
  document.fonts.add(face);
  const otFont = opentype.parse(buffer);
  loaded.set(id, { otFont, buffer });
}

export function loadFont(id) {
  if (loaded.has(id)) return Promise.resolve();
  if (pending.has(id)) return pending.get(id);
  const info = byId.get(id);
  if (!info) return Promise.reject(new Error('알 수 없는 글꼴: ' + id));
  const p = (async () => {
    const buf = info.buffer || (await (await fetch(info.url)).arrayBuffer());
    await registerBuffer(id, buf);
  })();
  pending.set(id, p);
  p.catch(() => pending.delete(id));
  return p;
}

/** 사용자가 올린 TTF/OTF/WOFF 등록 */
export async function addCustomFont(name, buffer) {
  const safe = name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9가-힣_-]/g, '');
  const id = `f-custom-${safe || 'font'}-${Math.random().toString(36).slice(2, 7)}`;
  const otFont = opentype.parse(buffer); // 유효성 검사 (woff2는 미지원)
  const label = otFont.names?.fullName?.en || otFont.names?.fullName?.ko || name;
  const family = id;
  byId.set(id, { id, weight: 400, url: null, buffer, family, label: `${label}`, custom: true });
  FAMILIES.push({ family, label: `${label}`, kind: 'upload', weights: [byId.get(id)] });
  await registerBuffer(id, buffer);
  return id;
}

/** 프로젝트 저장용: 업로드 글꼴 base64 */
export function serializeCustomFonts() {
  return customFonts().map((f) => ({ id: f.id, label: f.label, data: bufToB64(f.buffer) }));
}
export async function restoreCustomFonts(list) {
  for (const f of list || []) {
    if (byId.has(f.id)) continue;
    const buffer = b64ToBuf(f.data);
    byId.set(f.id, { id: f.id, weight: 400, url: null, buffer, family: f.id, label: f.label, custom: true });
    FAMILIES.push({ family: f.id, label: f.label, kind: 'upload', weights: [byId.get(f.id)] });
    await registerBuffer(f.id, buffer);
  }
}

function bufToB64(buf) {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function b64ToBuf(b64) {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out.buffer;
}

/** fabric fontFamily 값 (대체 글꼴 포함) */
export function cssFamily(id) {
  return id === FALLBACK_ID ? id : `${id}, ${FALLBACK_ID}`;
}
