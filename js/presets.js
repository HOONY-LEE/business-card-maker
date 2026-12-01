// 명함 텍스트 프리셋 — 일반적인 명함 인쇄 권장값
//  · 이름 12–16pt (굵게) · 회사명 9–12pt · 직함 7–9pt · 연락처/주소 6–8pt · 최소 6pt
export const TEXT_PRESETS = [
  { key: 'company', size: 10, fontId: 'f-pretendard-700', cmyk: [0, 0, 0, 100], charSpacing: 40, width: 50, range: '9–12pt' },
  { key: 'name', size: 14, fontId: 'f-pretendard-700', cmyk: [0, 0, 0, 100], charSpacing: 0, width: 40, range: '12–16pt' },
  { key: 'english', size: 8, fontId: 'f-pretendard-500', cmyk: [0, 0, 0, 70], charSpacing: 30, width: 40, range: '7–9pt' },
  { key: 'title', size: 8, fontId: 'f-pretendard-400', cmyk: [0, 0, 0, 70], charSpacing: 0, width: 40, range: '7–9pt' },
  { key: 'phone', size: 7, fontId: 'f-pretendard-400', cmyk: [0, 0, 0, 100], charSpacing: 0, width: 45, range: '6–8pt' },
  { key: 'email', size: 7, fontId: 'f-pretendard-400', cmyk: [0, 0, 0, 100], charSpacing: 0, width: 45, range: '6–8pt' },
  { key: 'address', size: 6.5, fontId: 'f-pretendard-400', cmyk: [0, 0, 0, 70], charSpacing: 0, width: 70, range: '6–7.5pt' },
  { key: 'web', size: 7, fontId: 'f-pretendard-400', cmyk: [0, 0, 0, 100], charSpacing: 0, width: 45, range: '6–8pt' },
  { key: 'slogan', size: 7.5, fontId: 'f-pretendard-300', cmyk: [0, 0, 0, 70], charSpacing: 0, width: 60, range: '7–9pt' },
];

// 속성 패널 글자 크기 드롭다운 (pt)
export const SIZE_PRESETS = [6, 6.5, 7, 7.5, 8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 24, 28];
export const MIN_PRINT_PT = 6;
