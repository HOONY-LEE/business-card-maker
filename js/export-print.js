// 인쇄용 AI / PDF 출력 (메가프린트 작업 가이드 기준)
//
// · AI: 업체 템플릿과 같은 대지(324×172mm)에 앞면 왼쪽 · 뒷면 오른쪽 배치.
//   PDF 호환 형식의 .ai 로 저장합니다(일러스트레이터가 PDF 내용으로 바로 엽니다).
//   - 가이드: "다중 레이어 사용 금지" → 레이어 하나(design)
//   - 세로형: "앞면은 90°, 뒷면은 -90° 회전시켜 배열"
//   - 예전 방식(일러스트 원본 데이터 직접 기록)은 업체에서 열 때 오류가 나서 쓰지 않습니다.
// · PDF: 가이드 "양면일 경우 작업사이즈 두 페이지로" → 1쪽 앞면, 2쪽 뒷면 (각 92×52mm, 재단선은 TrimBox)
import { SPEC } from './spec.js';
import { rgbaToCmykBytes } from './color.js';
import { transformGroups } from './recorder.js';

const { PDFDocument, PDFName } = PDFLib;
const MAX_IMG = 2400; // 이미지 최대 픽셀 (긴 변)

const n = (v) => {
  const s = (Math.round(v * 10000) / 10000).toFixed(4);
  return s.replace(/\.?0+$/, '') || '0';
};

// ---------- 이미지 준비 (CMYK) ----------
// 가이드: 투명도는 인쇄 전 병합(래스터화)해야 함 → PDF 투명도(SMask)를 쓰지 않음.
//  · 반투명 가장자리는 바탕색과 미리 합성하고
//  · 완전히 투명한 부분만 1비트 마스크(/Mask, 투명도 아님)로 잘라냄
const imgCache = new Map();
function prepareImage(item, bg = [0, 0, 0, 0]) {
  const key = item.source;
  let byBg = imgCache.get(key);
  if (!byBg) { byBg = new Map(); imgCache.set(key, byBg); }
  const bgKey = bg.join(',');
  if (byBg.has(bgKey)) return byBg.get(bgKey);
  let w = item.width, h = item.height;
  const s = Math.min(1, MAX_IMG / Math.max(w, h));
  w = Math.max(1, Math.round(w * s)); h = Math.max(1, Math.round(h * s));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.drawImage(item.source, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const { cmyk, alpha, hasAlpha } = rgbaToCmykBytes(data, w, h);
  let mask = null;
  if (hasAlpha) {
    const bg255 = bg.map((v) => Math.round(v * 255));
    const rowBytes = Math.ceil(w / 8);
    mask = new Uint8Array(rowBytes * h); // 1 = 가림(칠하지 않음)
    for (let i = 0; i < w * h; i++) {
      const a = alpha[i] / 255;
      if (a < 1) for (let k = 0; k < 4; k++) cmyk[i * 4 + k] = Math.round(cmyk[i * 4 + k] * a + bg255[k] * (1 - a));
      if (alpha[i] < 8) {
        const x = i % w, y = (i - x) / w;
        mask[y * rowBytes + (x >> 3)] |= 0x80 >> (x & 7);
      }
    }
  }
  const out = { w, h, scale: item.width / w, cmyk, mask };
  byBg.set(bgKey, out);
  return out;
}

// ---------- 페이지 리소스 (이미지 · 투명도) ----------
function pageResources(doc) {
  const context = doc.context;
  const xobj = context.obj({});
  const gsd = context.obj({});
  let imgN = 0, gsN = 0;
  const gsMap = new Map();
  const imgMap = new Map();
  return {
    xobj, gsd,
    gstate(a) {
      const key = n(a);
      if (!gsMap.has(key)) {
        const name = `GSa${gsN++}`;
        gsd.set(PDFName.of(name), context.register(context.obj({ Type: 'ExtGState', ca: a, CA: a })));
        gsMap.set(key, name);
      }
      return gsMap.get(key);
    },
    image(img) {
      if (imgMap.has(img)) return imgMap.get(img);
      const name = `Im${imgN++}`;
      const dict = { Type: 'XObject', Subtype: 'Image', Width: img.w, Height: img.h, ColorSpace: 'DeviceCMYK', BitsPerComponent: 8 };
      if (img.mask) {
        // 명시적 마스크(1비트 ImageMask): 1인 곳은 칠하지 않음 — 투명도 그룹이 아님
        dict.Mask = context.register(context.flateStream(img.mask, { Type: 'XObject', Subtype: 'Image', Width: img.w, Height: img.h, ImageMask: true, BitsPerComponent: 1, Decode: [1, 0] }));
      }
      xobj.set(PDFName.of(name), context.register(context.flateStream(img.cmyk, dict)));
      imgMap.set(img, name);
      return name;
    },
  };
}

// ---------- 콘텐츠 스트림 ----------
function pathOps(subpaths, X, Y) {
  let s = '';
  for (const sp of subpaths) {
    for (const p of sp.pts) {
      if (p.op === 'M') s += `${n(X(p.x))} ${n(Y(p.y))} m\n`;
      else if (p.op === 'L') s += `${n(X(p.x))} ${n(Y(p.y))} l\n`;
      else s += `${n(X(p.x1))} ${n(Y(p.y1))} ${n(X(p.x2))} ${n(Y(p.y2))} ${n(X(p.x))} ${n(Y(p.y))} c\n`;
    }
    if (sp.closed) s += 'h\n';
  }
  return s;
}

/**
 * 한 면을 그리기. box = 이 면이 놓일 영역 (PDF 좌표: x, top=위쪽 y, w, h)
 * groups 좌표는 box 좌상단 기준 (y 아래쪽)
 */
function drawSide(groups, box, res, bg) {
  const X = (x) => box.x + x;
  const Y = (y) => box.top - y;
  let s = `q\n${n(box.x)} ${n(box.top - box.h)} ${n(box.w)} ${n(box.h)} re W n\n`;
  for (const g of groups) {
    for (const it of g.items) {
      const gs = it.alpha != null && it.alpha < 0.999 ? `/${res.gstate(it.alpha)} gs\n` : '';
      if (it.type === 'path') {
        const { fill, stroke } = it;
        s += 'q\n' + gs;
        if (fill) s += `${fill.map(n).join(' ')} k\n`;
        if (stroke) {
          s += `${stroke.map(n).join(' ')} K\n${n(it.lineWidth)} w\n`;
          s += `${{ butt: 0, round: 1, square: 2 }[it.lineCap] ?? 0} J ${{ miter: 0, round: 1, bevel: 2 }[it.lineJoin] ?? 0} j\n`;
          s += `[${(it.dash || []).map(n).join(' ')}] 0 d\n`;
        }
        s += pathOps(it.subpaths, X, Y);
        const eo = it.fillRule === 'evenodd';
        s += (fill && stroke ? (eo ? 'B*' : 'B') : fill ? (eo ? 'f*' : 'f') : 'S') + '\nQ\n';
      } else if (it.type === 'image') {
        const img = prepareImage(it, bg);
        const name = res.image(img);
        const m = it.matrix;
        const W = img.w * img.scale, H = img.h * img.scale; // 원본 픽셀 기준
        const cm = [m[0] * W, -m[1] * W, -m[2] * H, m[3] * H, box.x + m[2] * H + m[4], box.top - m[3] * H - m[5]];
        s += 'q\n' + gs;
        if (it.clip) s += it.clip.map((p, i) => `${n(X(p[0]))} ${n(Y(p[1]))} ${i ? 'l' : 'm'}`).join('\n') + '\nh W n\n';
        s += `${cm.map(n).join(' ')} cm\n/${name} Do\nQ\n`;
      }
    }
  }
  return s + 'Q\n';
}

function addPage(doc, w, h, content, res, { trim = null, ocg = null } = {}) {
  const page = doc.addPage([w, h]);
  const node = page.node;
  const resources = { XObject: res.xobj, ExtGState: res.gsd };
  if (ocg) resources.Properties = doc.context.obj({ MC0: ocg });
  node.set(PDFName.of('Resources'), doc.context.obj(resources));
  node.set(PDFName.of('BleedBox'), doc.context.obj([0, 0, w, h]));
  node.set(PDFName.of('TrimBox'), doc.context.obj(trim || [0, 0, w, h]));
  node.set(PDFName.of('Contents'), doc.context.register(doc.context.flateStream(content)));
  return page;
}

function setInfo(doc, title) {
  doc.setTitle(title);
  doc.setCreator('명함 생성기');
  doc.setProducer('명함 생성기 (pdf-lib)');
  doc.setCreationDate(new Date());
  doc.setModificationDate(new Date());
}

/**
 * @param cards  [[{ key:'front'|'back', groups, bg:[c,m,y,k](0~1) }, ...], ...] — 명함 1장 = 앞/뒤 면 배열
 *               (한 장만 보낼 땐 [sides])
 * @param opts { format: 'ai' | 'pdf', orientation: 'landscape' | 'portrait', title }
 * AI: 명함마다 대지(페이지) 1개 — 통과된 업체 파일과 같은 방식
 * PDF: 명함마다 앞면·뒷면 2페이지씩
 */
export async function buildPrintFile(cards, { format = 'ai', orientation = 'landscape', title = 'business card' } = {}) {
  if (cards.length && !Array.isArray(cards[0])) cards = [cards]; // 예전 호출(면 배열 하나) 호환
  const doc = await PDFDocument.create();
  setInfo(doc, title);
  const portrait = orientation === 'portrait';
  const BW = SPEC.bleedW, BH = SPEC.bleedH; // 가로 기준 작업 사이즈 (92×52)
  const T = SPEC.trimInset;

  if (format === 'pdf') {
    const [w, h] = portrait ? [BH, BW] : [BW, BH];
    for (const sides of cards) {
      for (const side of sides) {
        const res = pageResources(doc);
        const content = drawSide(side.groups, { x: 0, top: h, w, h }, res, side.bg);
        addPage(doc, w, h, content, res, { trim: [T, T, w - T, h - T] });
      }
    }
  } else {
    const ocg = doc.context.register(doc.context.obj({ Type: 'OCG', Name: 'design' }));
    doc.catalog.set(PDFName.of('OCProperties'), doc.context.obj({ OCGs: [ocg], D: { ON: [ocg], Order: [ocg], RBGroups: [] } }));
    for (const sides of cards) {
      const res = pageResources(doc);
      let content = '/OC /MC0 BDC\n';
      for (const side of sides) {
        let groups = side.groups;
        if (portrait) {
          // 앞면 +90°(반시계), 뒷면 -90°(시계) — 세로 카드(BH×BW) → 가로 칸(BW×BH)
          groups = transformGroups(groups, side.key === 'front' ? [0, -1, 1, 0, 0, BH] : [0, 1, -1, 0, BW, 0]);
        }
        const o = SPEC.sides[side.key];
        content += drawSide(groups, { x: o.x, top: o.top, w: BW, h: BH }, res, side.bg);
      }
      content += 'EMC\n';
      addPage(doc, SPEC.pageW, SPEC.pageH, content, res, { ocg });
    }
  }

  const bytes = await doc.save({ useObjectStreams: false });
  return { bytes, warnings: [] };
}
