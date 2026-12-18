// 마당 물건과 고양이
import type { Prop } from '../core/field';
import { box, disc, line, px, rect, type Ctx } from './pixel';
import { drawSprite } from './sprites';

const K = '#2A1E16';

function jar(ctx: Ctx, x: number, y: number, big: boolean): void {
  const w = big ? 8 : 6;
  const h = big ? 9 : 7;
  rect(ctx, x + 1, y + 1, w - 2, h - 1, '#6B3A22');
  rect(ctx, x, y + 2, w, h - 3, '#6B3A22');
  rect(ctx, x + 1, y + 2, 1, h - 4, '#9A5A36');
  rect(ctx, x + 1, y, w - 2, 1, K);
  rect(ctx, x + 2, y - 1, w - 4, 1, '#4A2614');
  rect(ctx, x, y + h - 1, w, 1, K);
  px(ctx, x - 1 + 0, y + 2, K);
  px(ctx, x + w, y + 2, K);
}

function jars(ctx: Ctx, p: Prop): void {
  // 돌 받침
  box(ctx, p.x, p.y + p.h - 5, p.w, 5, '#B0A898', K);
  rect(ctx, p.x + 1, p.y + p.h - 2, p.w - 2, 1, '#8E867A');
  jar(ctx, p.x + 2, p.y + 2, true);
  jar(ctx, p.x + 11, p.y + 1, true);
  jar(ctx, p.x + 20, p.y + 4, false);
  jar(ctx, p.x + 7, p.y + 6, false);
}

function bench(ctx: Ctx, p: Prop): void {
  // 다리
  rect(ctx, p.x + 1, p.y + p.h - 4, 2, 4, '#5A3A22');
  rect(ctx, p.x + p.w - 3, p.y + p.h - 4, 2, 4, '#5A3A22');
  box(ctx, p.x, p.y, p.w, p.h - 3, '#C99C66', K);
  for (let y = p.y + 3; y < p.y + p.h - 4; y += 3) rect(ctx, p.x + 1, y, p.w - 2, 1, '#A87C4A');
  // 수박 한 조각
  rect(ctx, p.x + 6, p.y + 4, 6, 3, '#E0483E');
  rect(ctx, p.x + 6, p.y + 7, 6, 1, '#4F8A3A');
  px(ctx, p.x + 8, p.y + 5, K);
  px(ctx, p.x + 10, p.y + 5, K);
}

function doghouse(ctx: Ctx, p: Prop): void {
  const { x, y, w, h } = p;
  // 지붕
  for (let i = 0; i < 6; i++) rect(ctx, x + 6 - i, y + i, w - 12 + i * 2 + 1, 1, i === 0 ? K : '#C8402E');
  rect(ctx, x, y + 6, w, 1, K);
  box(ctx, x + 1, y + 6, w - 2, h - 6, '#E8C66A', K);
  rect(ctx, x + Math.floor(w / 2) - 3, y + 9, 6, h - 9, '#2A1E16');
  // 강아지 얼굴
  drawSprite(
    ctx,
    {
      rows: ['W.W', 'WWW', 'KPK'],
      colors: { W: '#FFF6E8', K, P: '#F2A0A8' },
    },
    x + Math.floor(w / 2) - 1,
    y + 11,
  );
}

function tree(ctx: Ctx, p: Prop, t = 0): void {
  // 줄기 (팔 수 없는 곳)
  disc(ctx, p.x, p.y, p.w, '#6B4A2A');
  disc(ctx, p.x, p.y, p.w - 2, '#8A6238');
  // 나이테
  disc(ctx, p.x, p.y, 2, '#6B4A2A');
  px(ctx, p.x, p.y, '#A87C4A');
  // 잎 그늘: 바둑판으로 땅이 비친다
  const r = p.w + 9;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y);
      if (d > r || d <= p.w + 1) continue;
      if (((x + y) & 1) === 0) px(ctx, p.x + x, p.y + y, d > r - 2 ? '#3E7030' : '#4F8A3A');
    }
  }
  // 감 몇 개
  const fruits: [number, number][] = [
    [-7, -5],
    [6, -8],
    [9, 4],
    [-5, 8],
  ];
  for (const [fx, fy] of fruits) {
    rect(ctx, p.x + fx, p.y + fy, 2, 2, '#F08A2A');
    px(ctx, p.x + fx, p.y + fy - 1, '#3E7030');
  }
  void t;
}

function pole(ctx: Ctx, p: Prop): void {
  box(ctx, p.x, p.y, p.w, p.h, '#B8B0A4', K);
  px(ctx, p.x + 1, p.y + 1, '#E8E0D4');
}

function bedBorder(ctx: Ctx, p: Prop): void {
  // 벽돌 테두리
  for (let x = p.x - 1; x <= p.x + p.w; x += 2) {
    px(ctx, x, p.y - 1, '#A85C4A');
    px(ctx, x, p.y + p.h, '#A85C4A');
  }
  for (let y = p.y - 1; y <= p.y + p.h; y += 2) {
    px(ctx, p.x - 1, y, '#A85C4A');
    px(ctx, p.x + p.w, y, '#A85C4A');
  }
}

/** 물건 하나. 꽃밭·텃밭은 흙 그림이 버퍼에 이미 있어서 테두리만 */
export function drawProp(ctx: Ctx, p: Prop, _revealed: Uint8Array, _w: number): void {
  switch (p.kind) {
    case 'jars':
      return jars(ctx, p);
    case 'bench':
      return bench(ctx, p);
    case 'doghouse':
      return doghouse(ctx, p);
    case 'tree':
      return tree(ctx, p);
    case 'pole':
      return pole(ctx, p);
    case 'flowers':
    case 'veg':
      return bedBorder(ctx, p);
  }
}

/** 빨랫줄: 같은 높이의 기둥 둘 사이 */
export function drawLaundry(ctx: Ctx, props: Prop[], t: number): void {
  const poles = props.filter((p) => p.kind === 'pole');
  for (let i = 0; i + 1 < poles.length; i += 2) {
    const a = poles[i];
    const b = poles[i + 1];
    const y = a.y + 1;
    line(ctx, a.x + 1, y, b.x + 1, y, '#E8E0D4');
    const colors = ['#4FB0E0', '#FF7FB0', '#FFFFFF', '#FFD23F'];
    const span = b.x - a.x;
    for (let k = 0; k < 4; k++) {
      const cx = a.x + Math.round(((k + 1) * span) / 5) - 2;
      const sway = Math.round(Math.sin(t * 2 + k) * 0.6);
      rect(ctx, cx + sway, y + 1, 5, 4 + (k % 2), colors[k]);
    }
  }
}

const CAT_COATS = [
  { B: '#F0A050', D: '#C87830' },
  { B: '#9A9AA4', D: '#6E6E78' },
  { B: '#3A3A42', D: '#24242A' },
  { B: '#FFF6E8', D: '#E8B070' },
];

/** 고양이 (가운데 기준, 11×8). 꼬리를 흔들고 가끔 눈을 감는다 */
export function drawCat(ctx: Ctx, cx: number, cy: number, t: number, i: number): void {
  const coat = CAT_COATS[i % CAT_COATS.length];
  const blink = (t + i * 1.3) % 4 < 0.2;
  const tail = Math.floor(t * 2 + i) % 2;
  drawSprite(
    ctx,
    {
      rows: [
        'K.K........',
        'KBKK.......',
        'BEBEB......',
        'BBPBBBBBB..',
        '.BBBDBBDBB' + (tail ? 'K' : '.'),
        '.BBBBBBBBBK',
        '.KK.KK.KK' + (tail ? '..' : 'K.'),
      ],
      colors: { K, B: coat.B, D: coat.D, E: blink ? coat.D : K, P: '#F2A0A8' },
    },
    cx - 5,
    cy - 4,
  );
}
