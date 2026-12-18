// 이동수단, 두더지 의상, 삽, 장비 아이콘.
import { PAINT_COLORS, SHOVEL_COLORS } from '../config/cosmetics';
import type { VehicleId } from '../config/game';
import { box, disc, line, px, rect, type Ctx } from './pixel';
import { drawSprite, MOLE, type Sprite } from './sprites';

const K = '#2A1E16';

// ---------- 두더지 + 의상 ----------

interface Overlay {
  dx: number;
  dy: number;
  sprite: Sprite;
}

const COSTUMES: Record<string, Overlay[]> = {
  'costume.none': [],
  'costume.helmet': [
    {
      dx: 0,
      dy: -3,
      sprite: {
        rows: ['...KKKKKK...', '..KYYWYYYK..', '.KYYWYYYYYK.', 'KKKKKKKKKKKK'],
        colors: { K, Y: '#FFD23F', W: '#FFF6C8' },
      },
    },
  ],
  'costume.straw': [
    {
      dx: -1,
      dy: -3,
      sprite: {
        rows: ['....KKKKKK....', '...KSSSSSSK...', '...KRRRRRRK...', 'KKSSSSSSSSSSKK'],
        colors: { K, S: '#E8C66A', R: '#D8423A' },
      },
    },
  ],
  'costume.ribbon': [
    {
      dx: 7,
      dy: -2,
      sprite: {
        rows: ['PP.PP', 'PPKPP', '.P.P.'],
        colors: { P: '#FF7FB0', K: '#C03E7A' },
      },
    },
  ],
  'costume.sunglasses': [
    {
      dx: 1,
      dy: 2,
      sprite: {
        rows: ['KKKKKKKKKK', 'KGWK..KGWK', '.KK....KK.'],
        colors: { K: '#111111', G: '#334', W: '#8AB' },
      },
    },
  ],
  'costume.scarf': [
    {
      dx: 0,
      dy: 6,
      sprite: {
        rows: ['RRRRRRRRRRRR', '.RRWRRRRWRR.', '........RR..', '........RW..'],
        colors: { R: '#E0483E', W: '#FFFFFF' },
      },
    },
  ],
};

/** 두더지(12×10)를 (x, y)에 그리고 의상을 입힌다 */
export function drawMole(ctx: Ctx, x: number, y: number, costume = 'costume.none'): void {
  drawSprite(ctx, MOLE, x, y);
  for (const o of COSTUMES[costume] ?? []) drawSprite(ctx, o.sprite, x + o.dx, y + o.dy);
}

/** 웃는 두더지 (눈을 뜸). 마이페이지와 카드용 */
export const MOLE_HAPPY: Sprite = {
  rows: [
    '....KKKK....',
    '..KKbbbbKK..',
    '.KbbBBBBbbK.',
    '.KBWKBBWKBK.',
    'KBBBBPPBBBBK',
    'KBRBBPPBBRBK',
    '.KBBBKKBBBK.',
    'KHHKBBBBKHHK',
    'KHHKBBBBKHHK',
    '.KK.KKKK.KK.',
  ],
  colors: { ...MOLE.colors, W: '#FFFFFF', R: '#F2A0A8' },
};

export function drawHappyMole(ctx: Ctx, x: number, y: number, costume = 'costume.none'): void {
  drawSprite(ctx, MOLE_HAPPY, x, y);
  for (const o of COSTUMES[costume] ?? []) drawSprite(ctx, o.sprite, x + o.dx, y + o.dy);
}

// ---------- 삽 ----------

/** 삽 (7×12) */
export function drawShovel(ctx: Ctx, x: number, y: number, skin = 'shovel.wood'): void {
  const [blade, shade, handle] = SHOVEL_COLORS[skin] ?? SHOVEL_COLORS['shovel.wood'];
  drawSprite(
    ctx,
    {
      rows: [
        '.KKKKK.',
        '.KHHHK.',
        '..KHK..',
        '..KHK..',
        '..KHK..',
        '..KHK..',
        '.KKHKK.',
        'KBBBBBK',
        'KBBBBbK',
        'KBBBbbK',
        '.KBbbK.',
        '..KKK..',
      ],
      colors: { K, H: handle, B: blade, b: shade },
    },
    x,
    y,
  );
}

// ---------- 장비 아이콘 (9×9) ----------

export function drawListenerIcon(ctx: Ctx, x: number, y: number): void {
  drawSprite(
    ctx,
    {
      rows: [
        '..KKKKK..',
        '.K.....K.',
        'K.......K',
        'K.......K',
        'KK.....KK',
        'RRK...KRR',
        'RRK...KRR',
        'RRK...KRR',
        '.K.....K.',
      ],
      colors: { K, R: '#4FB0E0' },
    },
    x,
    y,
  );
}

export function drawThermalIcon(ctx: Ctx, x: number, y: number): void {
  drawSprite(
    ctx,
    {
      rows: [
        '..KKK....',
        'KKKKKKKKK',
        'KGGGGGGGK',
        'KGKKKKKGK',
        'KGKBRYKGK',
        'KGKBBRKGK',
        'KGKKKKKGK',
        'KGGGGGGGK',
        'KKKKKKKKK',
      ],
      colors: { K, G: '#8C96A0', B: '#2C5FA8', R: '#C8402E', Y: '#E8C547' },
    },
    x,
    y,
  );
}

/** 탐침봉: 손잡이 달린 긴 쇠막대 */
export function drawProbeIcon(ctx: Ctx, x: number, y: number): void {
  drawSprite(
    ctx,
    {
      rows: [
        'KKKKKKK..',
        'KYYYYYK..',
        'KKKSKKK..',
        '...SK....',
        '...SK....',
        '...SK....',
        '...SK....',
        '...SK....',
        '....K....',
      ],
      colors: { K, Y: '#E0A92A', S: '#C8D0D8' },
    },
    x,
    y,
  );
}

/** 추적 가스 탐지기: 통 + 화살표 */
export function drawGasIcon(ctx: Ctx, x: number, y: number): void {
  drawSprite(
    ctx,
    {
      rows: [
        '.KKK.....',
        'KGGGK..A.',
        'KGWGK.AAA',
        'KGGGK..A.',
        'KGGGK..A.',
        'KGGGK..A.',
        'KGGGKKKA.',
        'KGGGK....',
        '.KKK.....',
      ],
      colors: { K, G: '#6FBF73', W: '#E8FFE8', A: '#E0483E' },
    },
    x,
    y,
  );
}

/** 장비 아이콘 (9×9) */
export function drawEquipmentIcon(ctx: Ctx, id: string, x = 0, y = 0): void {
  if (id === 'listener') drawListenerIcon(ctx, x, y);
  else if (id === 'thermal') drawThermalIcon(ctx, x, y);
  else if (id === 'probe') drawProbeIcon(ctx, x, y);
  else drawGasIcon(ctx, x, y);
}

// ---------- 이동수단 ----------

const DEFAULT_PAINT: Record<VehicleId, [string, string]> = {
  cart: ['#B07A48', '#7A5230'],
  bike: ['#D8423A', '#9E2C26'],
  truck: ['#8FB07A', '#5F7E4D'],
  bigTruck: ['#F2F2EC', '#B8B8B0'],
};

export const VEHICLE_SIZE: Record<VehicleId, { w: number; h: number }> = {
  cart: { w: 32, h: 20 },
  bike: { w: 34, h: 22 },
  truck: { w: 52, h: 30 },
  bigTruck: { w: 62, h: 34 },
};

interface Panel {
  x: number;
  y: number;
  w: number;
  h: number;
}

function drawDeco(ctx: Ctx, p: Panel, deco: string): void {
  switch (deco) {
    case 'deco.stripe':
      rect(ctx, p.x, p.y + Math.floor(p.h / 2), p.w, 1, '#FFFFFF');
      rect(ctx, p.x, p.y + Math.floor(p.h / 2) + 2, p.w, 1, '#FFFFFF');
      break;
    case 'deco.flower':
      for (let i = 0; i < Math.max(1, Math.floor(p.w / 9)); i++) {
        const cx = p.x + 3 + i * 9;
        const cy = p.y + Math.floor(p.h / 2);
        px(ctx, cx, cy - 1, '#FFFFFF');
        px(ctx, cx - 1, cy, '#FFFFFF');
        px(ctx, cx + 1, cy, '#FFFFFF');
        px(ctx, cx, cy + 1, '#FFFFFF');
        px(ctx, cx, cy, '#FFD23F');
      }
      break;
    case 'deco.logo': {
      // 두더지 얼굴 로고
      const cx = p.x + Math.floor(p.w / 2) - 3;
      const cy = p.y + Math.floor(p.h / 2) - 2;
      drawSprite(
        ctx,
        {
          rows: ['.KKKK.', 'KBKKBK', 'KBPPBK', '.KKKK.'],
          colors: { K: '#2A1E16', B: '#8A6A55', P: '#F2A0A8' },
        },
        cx,
        cy,
      );
      break;
    }
    case 'deco.star':
      for (let i = 0; i < Math.max(1, Math.floor(p.w / 8)); i++) {
        const cx = p.x + 3 + i * 8;
        const cy = p.y + 2 + (i % 2) * 3;
        px(ctx, cx, cy - 1, '#FFE08A');
        px(ctx, cx - 1, cy, '#FFE08A');
        px(ctx, cx, cy, '#FFFFFF');
        px(ctx, cx + 1, cy, '#FFE08A');
        px(ctx, cx, cy + 1, '#FFE08A');
      }
      break;
  }
}

function wheel(ctx: Ctx, cx: number, cy: number, r: number): void {
  disc(ctx, cx, cy, r, K);
  disc(ctx, cx, cy, r - 1.6, '#8C8C8C');
  px(ctx, cx, cy, '#DDDDDD');
}

/** 이동수단을 (x, y) 왼쪽 위 기준으로 그린다 */
export function drawVehicle(
  ctx: Ctx,
  id: VehicleId,
  x: number,
  y: number,
  paintId = 'paint.default',
  deco = 'deco.none',
): void {
  const [light, dark] = PAINT_COLORS[paintId] ?? DEFAULT_PAINT[id];
  if (id === 'cart') {
    // 손수레: 통 + 바퀴 하나 + 손잡이
    line(ctx, x + 22, y + 9, x + 31, y + 6, K);
    line(ctx, x + 22, y + 10, x + 31, y + 7, K);
    rect(ctx, x + 4, y + 13, 1, 6, K);
    box(ctx, x + 1, y + 4, 23, 11, light, K);
    rect(ctx, x + 2, y + 11, 21, 3, dark);
    rect(ctx, x + 2, y + 5, 21, 1, dark);
    // 통에 꽂힌 삽 자루
    line(ctx, x + 6, y + 0, x + 9, y + 4, '#9A6B3F');
    drawDeco(ctx, { x: x + 2, y: y + 6, w: 21, h: 5 }, deco);
    wheel(ctx, x + 14, y + 16, 3.6);
  } else if (id === 'bike') {
    // 자전거: 바퀴 둘, 짐받이 상자, 앞 바구니
    wheel(ctx, x + 7, y + 15, 6);
    wheel(ctx, x + 26, y + 15, 6);
    line(ctx, x + 7, y + 15, x + 15, y + 15, dark);
    line(ctx, x + 15, y + 15, x + 22, y + 8, light);
    line(ctx, x + 22, y + 8, x + 12, y + 8, light);
    line(ctx, x + 12, y + 8, x + 7, y + 15, light);
    line(ctx, x + 12, y + 8, x + 15, y + 15, light);
    line(ctx, x + 22, y + 8, x + 26, y + 15, dark);
    line(ctx, x + 22, y + 8, x + 23, y + 4, K);
    rect(ctx, x + 21, y + 3, 4, 1, K);
    rect(ctx, x + 10, y + 6, 5, 1, K);
    // 짐받이 상자
    box(ctx, x + 0, y + 1, 10, 7, light, K);
    rect(ctx, x + 1, y + 6, 8, 1, dark);
    drawDeco(ctx, { x: x + 1, y: y + 2, w: 8, h: 4 }, deco);
    // 앞 바구니
    box(ctx, x + 24, y + 4, 8, 5, '#C9A060', K);
    rect(ctx, x + 25, y + 6, 6, 1, '#9A7A40');
  } else if (id === 'bigTruck') {
    // 새 트럭: 탑차 + 운전석, 옆면에 큰 장식 칸
    rect(ctx, x + 1, y + 26, 60, 2, '#333333');
    box(ctx, x + 1, y + 2, 40, 25, light, K);
    rect(ctx, x + 2, y + 23, 38, 3, dark);
    rect(ctx, x + 2, y + 3, 38, 1, '#FFFFFF');
    // 옆면 띠와 물방울 마크
    rect(ctx, x + 2, y + 18, 38, 2, '#4FB0E0');
    drawDeco(ctx, { x: x + 4, y: y + 6, w: 34, h: 10 }, deco);
    if (deco === 'deco.none') {
      px(ctx, x + 21, y + 8, '#4FB0E0');
      rect(ctx, x + 20, y + 9, 3, 2, '#4FB0E0');
      rect(ctx, x + 19, y + 11, 5, 3, '#4FB0E0');
      rect(ctx, x + 20, y + 14, 3, 1, '#4FB0E0');
    }
    box(ctx, x + 40, y + 9, 20, 18, light, K);
    rect(ctx, x + 41, y + 23, 18, 3, dark);
    box(ctx, x + 47, y + 11, 11, 7, '#BFE6FF', K);
    px(ctx, x + 49, y + 13, '#FFFFFF');
    rect(ctx, x + 58, y + 22, 3, 3, K);
    rect(ctx, x + 58, y + 19, 2, 2, '#FFE08A');
    // 지붕 경광등
    rect(ctx, x + 48, y + 7, 6, 2, '#E0483E');
    wheel(ctx, x + 12, y + 29, 4.8);
    wheel(ctx, x + 30, y + 29, 4.8);
    wheel(ctx, x + 51, y + 29, 4.8);
  } else {
    // 트럭: 짐칸 + 운전석
    rect(ctx, x + 1, y + 22, 50, 2, '#333333');
    box(ctx, x + 1, y + 9, 32, 14, light, K);
    rect(ctx, x + 2, y + 20, 30, 2, dark);
    rect(ctx, x + 2, y + 10, 30, 1, dark);
    drawDeco(ctx, { x: x + 3, y: y + 12, w: 28, h: 7 }, deco);
    box(ctx, x + 32, y + 5, 17, 18, light, K);
    rect(ctx, x + 33, y + 20, 15, 2, dark);
    box(ctx, x + 38, y + 7, 9, 7, '#BFE6FF', K);
    px(ctx, x + 40, y + 9, '#FFFFFF');
    rect(ctx, x + 48, y + 18, 3, 3, K);
    rect(ctx, x + 48, y + 15, 2, 2, '#FFE08A');
    // 짐칸 위 사다리와 공구
    rect(ctx, x + 4, y + 7, 22, 1, '#B8C4CC');
    rect(ctx, x + 4, y + 6, 1, 2, '#7D8B96');
    rect(ctx, x + 25, y + 6, 1, 2, '#7D8B96');
    wheel(ctx, x + 11, y + 25, 4.6);
    wheel(ctx, x + 41, y + 25, 4.6);
  }
}
