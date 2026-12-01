// 시작 템플릿 (좌표 mm, 작업영역 92x52 기준 / 안전영역 x 4~88, y 4~48)
const NAVY = [100, 80, 30, 25];
const K = [0, 0, 0, 100];
const K60 = [0, 0, 0, 60];
const WHITE = [0, 0, 0, 0];

export const STARTERS = [
  {
    key: 'minimal',
    front: {
      bg: WHITE,
      items: [
        { t: 'text', name: '회사명', role: 'company', text: 'COMPANY', x: 9, y: 9, w: 40, size: 9, fontId: 'f-montserrat-700', cmyk: NAVY, charSpacing: 150 },
        { t: 'text', name: '이름', role: 'name', text: '홍길동', x: 9, y: 20, w: 40, size: 15, fontId: 'f-pretendard-700', cmyk: K },
        { t: 'text', name: '직함', role: 'title', text: '대표이사 / CEO', x: 9, y: 28.5, w: 40, size: 7.5, fontId: 'f-pretendard-400', cmyk: K60 },
        { t: 'line', name: '구분선', x: 9, y: 34.5, w: 74, cmyk: [0, 0, 0, 30], sw: 0.5 },
        { t: 'text', name: '전화', role: 'phone', text: 'M. 010-1234-5678', x: 9, y: 37.5, w: 37, size: 6.5, fontId: 'f-pretendard-400', cmyk: K },
        { t: 'text', name: '이메일', role: 'email', text: 'E. hello@company.com', x: 46, y: 37.5, w: 37, size: 6.5, fontId: 'f-pretendard-400', cmyk: K, align: 'right' },
        { t: 'text', name: '주소', role: 'address', text: '서울특별시 강남구 테헤란로 123, 10층', x: 9, y: 41.5, w: 74, size: 6.5, fontId: 'f-pretendard-400', cmyk: K60 },
      ],
    },
    back: {
      bg: NAVY,
      items: [
        { t: 'text', name: '회사명', text: 'COMPANY', x: 16, y: 21, w: 60, size: 16, fontId: 'f-montserrat-700', cmyk: WHITE, align: 'center', charSpacing: 250 },
        { t: 'text', name: '웹사이트', role: 'web', text: 'www.company.com', x: 16, y: 30, w: 60, size: 6.5, fontId: 'f-montserrat-400', cmyk: [20, 10, 0, 0], align: 'center', charSpacing: 100 },
      ],
    },
  },
  {
    key: 'colorbar',
    front: {
      bg: WHITE,
      items: [
        { t: 'rect', name: '포인트 바', x: 0, y: 0, w: 13, h: 52, cmyk: [0, 60, 100, 0] },
        { t: 'text', name: '이름', role: 'name', text: '김민지', x: 20, y: 11, w: 50, size: 14, fontId: 'f-nanumgothic-800', cmyk: K },
        { t: 'text', name: '직함', role: 'title', text: '디자인팀 · 팀장', x: 20, y: 18.5, w: 50, size: 7.5, fontId: 'f-nanumgothic-400', cmyk: [0, 60, 100, 0] },
        { t: 'text', name: '전화', role: 'phone', text: 'T. 02-123-4567', x: 20, y: 31, w: 64, size: 6.5, fontId: 'f-nanumgothic-400', cmyk: K },
        { t: 'text', name: '이메일', role: 'email', text: 'E. minji@studio.kr', x: 20, y: 35, w: 64, size: 6.5, fontId: 'f-nanumgothic-400', cmyk: K },
        { t: 'text', name: '주소', role: 'address', text: '부산광역시 해운대구 센텀로 45', x: 20, y: 39, w: 64, size: 6.5, fontId: 'f-nanumgothic-400', cmyk: K60 },
      ],
    },
    back: {
      bg: WHITE,
      items: [
        { t: 'text', name: '회사명', role: 'company', text: 'STUDIO NAME', x: 10, y: 21, w: 50, size: 13, fontId: 'f-montserrat-700', cmyk: K },
        { t: 'text', name: '슬로건', text: '좋은 디자인을 만듭니다', x: 10, y: 28, w: 50, size: 7, fontId: 'f-nanumgothic-400', cmyk: K60 },
        { t: 'qr', name: 'QR 코드', x: 66, y: 16, size: 18, cmyk: K },
      ],
    },
  },
  {
    key: 'classic',
    front: {
      bg: [3, 5, 12, 0],
      items: [
        { t: 'text', name: '회사명', role: 'company', text: '한빛 법률사무소', x: 16, y: 9, w: 60, size: 7.5, fontId: 'f-nanummyeongjo-700', cmyk: [30, 100, 70, 30], align: 'center', charSpacing: 200 },
        { t: 'text', name: '이름', role: 'name', text: '이 정 훈', x: 16, y: 17.5, w: 60, size: 15, fontId: 'f-nanummyeongjo-800', cmyk: K, align: 'center' },
        { t: 'text', name: '직함', role: 'title', text: '대표 변호사', x: 16, y: 26, w: 60, size: 7.5, fontId: 'f-nanummyeongjo-400', cmyk: K60, align: 'center' },
        { t: 'line', name: '구분선', x: 41, y: 32, w: 10, cmyk: [30, 100, 70, 30], sw: 0.6 },
        { t: 'text', name: '연락처', role: 'phone', text: 'T. 02-555-0101  ·  M. 010-9876-5432', x: 11, y: 35, w: 70, size: 6.2, fontId: 'f-nanummyeongjo-400', cmyk: K, align: 'center' },
        { t: 'text', name: '이메일', role: 'email', text: 'E. jh.lee@hanbit-law.kr', x: 11, y: 39, w: 70, size: 6.2, fontId: 'f-nanummyeongjo-400', cmyk: K, align: 'center' },
      ],
    },
    back: {
      bg: [30, 100, 70, 30],
      items: [
        { t: 'circle', name: '엠블럼', x: 40, y: 14, d: 12, cmyk: [3, 5, 12, 0] },
        { t: 'text', name: '엠블럼 글자', text: '빛', x: 40, y: 16.2, w: 12, size: 15, fontId: 'f-nanummyeongjo-800', cmyk: [30, 100, 70, 30], align: 'center' },
        { t: 'text', name: '영문 회사명', text: 'HANBIT LAW OFFICE', x: 16, y: 31, w: 60, size: 7, fontId: 'f-cormorant-600', cmyk: [3, 5, 12, 0], align: 'center', charSpacing: 250 },
      ],
    },
  },
  {
    key: 'vertical',
    orientation: 'portrait',
    // 세로형: 작업영역 52x92 / 안전영역 x 4~48, y 4~88
    front: {
      bg: WHITE,
      items: [
        { t: 'circle', name: '로고 자리', x: 19, y: 14, d: 14, cmyk: NAVY },
        { t: 'text', name: '로고 글자', text: 'C', x: 19, y: 17.2, w: 14, size: 17, fontId: 'f-montserrat-700', cmyk: WHITE, align: 'center' },
        { t: 'text', name: '이름', role: 'name', text: '홍길동', x: 6, y: 40, w: 40, size: 15, fontId: 'f-pretendard-700', cmyk: K, align: 'center' },
        { t: 'text', name: '직함', role: 'title', text: '브랜드 디자이너', x: 6, y: 48.5, w: 40, size: 7.5, fontId: 'f-pretendard-400', cmyk: K60, align: 'center' },
        { t: 'line', name: '구분선', x: 21, y: 57, w: 10, cmyk: NAVY, sw: 0.6 },
        { t: 'text', name: '전화', role: 'phone', text: 'M. 010-1234-5678', x: 6, y: 63, w: 40, size: 6.5, fontId: 'f-pretendard-400', cmyk: K, align: 'center' },
        { t: 'text', name: '이메일', role: 'email', text: 'E. hello@company.com', x: 6, y: 67.5, w: 40, size: 6.5, fontId: 'f-pretendard-400', cmyk: K, align: 'center' },
        { t: 'text', name: '웹사이트', role: 'web', text: 'www.company.com', x: 6, y: 72, w: 40, size: 6.5, fontId: 'f-pretendard-400', cmyk: K60, align: 'center' },
      ],
    },
    back: {
      bg: NAVY,
      items: [
        { t: 'text', name: '회사명', role: 'company', text: 'COMPANY', x: 6, y: 42, w: 40, size: 13, fontId: 'f-montserrat-700', cmyk: WHITE, align: 'center', charSpacing: 250 },
      ],
    },
  },
];
