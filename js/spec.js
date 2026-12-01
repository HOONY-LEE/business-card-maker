// 인쇄 규격 — 업체 스마트 템플릿(일반명함-92x52(90x50)-2p) 분석값
// 모든 내부 좌표 단위는 pt (1pt = 1/72 inch). 캔버스 1 unit = 1pt.
export const MM = 72 / 25.4; // 1mm = 2.83465pt

export const SPEC = {
  name: '일반명함 92x52 (재단 90x50) 양면',
  // 작업 사이즈(도련 포함)
  bleedW: 92 * MM, // 260.787
  bleedH: 52 * MM, // 147.402
  // 재단선 (안쪽 1mm)
  trimInset: 1 * MM,
  // 안전 영역 (재단선 안쪽 3mm → 84x44)
  safeInset: 4 * MM,
  // 템플릿 대지(페이지): 324 x 172mm
  pageW: 918.425,
  pageH: 487.559,
  // 각 면(작업사이즈) 좌상단 위치 — PDF 좌표계(y 위쪽)에서의 x, top-y
  sides: {
    front: { x: 170.0787, top: 317.4803 },
    back: { x: 487.5591, top: 317.4803 },
  },
};

export const SIDES = ['front', 'back'];
export const SIDE_LABEL = { front: '앞면', back: '뒷면' };

export const pt2mm = (v) => v / MM;
export const mm2pt = (v) => v * MM;
