// 작은 픽셀 그림. '.'은 투명.

export interface Sprite {
  rows: string[];
  colors: Record<string, string>;
}

export function drawSprite(ctx: CanvasRenderingContext2D, s: Sprite, x: number, y: number): void {
  for (let r = 0; r < s.rows.length; r++) {
    const row = s.rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      ctx.fillStyle = s.colors[ch];
      ctx.fillRect(Math.round(x) + c, Math.round(y) + r, 1, 1);
    }
  }
}

export const spriteSize = (s: Sprite) => ({ w: s.rows[0].length, h: s.rows.length });

const MOLE_COLORS = {
  K: '#2A1E16', // 윤곽
  B: '#6B5040', // 털
  b: '#8A6A55', // 밝은 털
  P: '#F2A0A8', // 코
  H: '#F0B894', // 손
  W: '#FFFFFF',
};

/** 졸린 두더지 (눈 감음) */
export const MOLE: Sprite = {
  rows: [
    '....KKKK....',
    '..KKbbbbKK..',
    '.KbbBBBBbbK.',
    '.KBKKBBKKBK.',
    'KBBBBPPBBBBK',
    'KBBBBPPBBBBK',
    '.KBBBBBBBBK.',
    'KHHKBBBBKHHK',
    'KHHKBBBBKHHK',
    '.KK.KKKK.KK.',
  ],
  colors: MOLE_COLORS,
};

const WATER = { W: '#FFFFFF', L: '#7FD4FF', K: '#0E2A40', Y: '#FFE08A' };

/** 찾은 누수: 노란 테두리 안에서 물이 솟는다 (2프레임). 물웅덩이 위에서도 잘 보이게 진한 윤곽. */
export const FOUNTAIN: Sprite[] = [
  {
    rows: [
      '..KKKKK..',
      '.KW.W.WK.',
      'KK.WWW.KK',
      'KYKWWWKYK',
      'KYYKWKYYK',
      'KYYKLKYYK',
      '.KYYYYYK.',
      '..KKKKK..',
    ],
    colors: WATER,
  },
  {
    rows: [
      '.KK.K.KK.',
      'KW.KWK.WK',
      'K.KWWWK.K',
      'KYKWWWKYK',
      'KYYKWKYYK',
      'KYYKLKYYK',
      '.KYYYYYK.',
      '..KKKKK..',
    ],
    colors: WATER,
  },
];

/** 놓친 누수 */
export const MISSED: Sprite = {
  rows: ['.RRRRR.', 'RWWRWWR', 'RWWRWWR', 'RWWRWWR', 'RWWWWWR', 'RWWRWWR', '.RRRRR.'],
  colors: { R: '#D8423A', W: '#FFF4EC' },
};

/** 빗물 웅덩이 표시 (구름) */
export const RAIN: Sprite = {
  rows: [
    '...KKK.....',
    '..KWWWKKK..',
    '.KWWWWWWWK.',
    'KWWWWWWWWWK',
    'KGWWWWWWWGK',
    '.KKKKKKKKK.',
    '..L..L..L..',
    '.L..L..L...',
  ],
  colors: { K: '#1A2430', G: '#B8C6D2', W: '#FFFFFF', L: '#DDF2FF' },
};
