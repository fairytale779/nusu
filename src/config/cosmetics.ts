// 꾸미기 목록과 가격 [임시]. 첫 버전은 게임 코인으로만 판다 (PLAN 7장).
// 장비와 달리 능력은 없다. "귀여움은 돈으로, 강함은 플레이로".

export type CosmeticSlot = 'costume' | 'shovel' | 'paint' | 'deco' | 'effect';

export interface CosmeticDef {
  id: string;
  slot: CosmeticSlot;
  price: number;
}

export const COSMETICS: CosmeticDef[] = [
  // 두더지 의상 5개
  { id: 'costume.none', slot: 'costume', price: 0 },
  { id: 'costume.helmet', slot: 'costume', price: 80 },
  { id: 'costume.straw', slot: 'costume', price: 100 },
  { id: 'costume.ribbon', slot: 'costume', price: 100 },
  { id: 'costume.sunglasses', slot: 'costume', price: 150 },
  { id: 'costume.scarf', slot: 'costume', price: 120 },

  // 삽 스킨
  { id: 'shovel.wood', slot: 'shovel', price: 0 },
  { id: 'shovel.gold', slot: 'shovel', price: 200 },
  { id: 'shovel.sakura', slot: 'shovel', price: 120 },
  { id: 'shovel.mint', slot: 'shovel', price: 120 },

  // 이동수단 도색
  { id: 'paint.default', slot: 'paint', price: 0 },
  { id: 'paint.sky', slot: 'paint', price: 60 },
  { id: 'paint.mint', slot: 'paint', price: 60 },
  { id: 'paint.pink', slot: 'paint', price: 60 },
  { id: 'paint.yellow', slot: 'paint', price: 60 },
  { id: 'paint.black', slot: 'paint', price: 90 },

  // 이동수단 장식
  { id: 'deco.none', slot: 'deco', price: 0 },
  { id: 'deco.stripe', slot: 'deco', price: 50 },
  { id: 'deco.flower', slot: 'deco', price: 80 },
  { id: 'deco.logo', slot: 'deco', price: 100 },
  { id: 'deco.star', slot: 'deco', price: 80 },

  // 발굴 이펙트
  { id: 'effect.dirt', slot: 'effect', price: 0 },
  { id: 'effect.sparkle', slot: 'effect', price: 100 },
  { id: 'effect.heart', slot: 'effect', price: 100 },
  { id: 'effect.bubble', slot: 'effect', price: 100 },
];

export const COSMETIC_SLOTS: CosmeticSlot[] = ['costume', 'shovel', 'paint', 'deco', 'effect'];

export const DEFAULT_EQUIPPED: Record<CosmeticSlot, string> = {
  costume: 'costume.none',
  shovel: 'shovel.wood',
  paint: 'paint.default',
  deco: 'deco.none',
  effect: 'effect.dirt',
};

/** 도색 색 [밝은 면, 어두운 면]. default는 이동수단 기본색 */
export const PAINT_COLORS: Record<string, [string, string] | null> = {
  'paint.default': null,
  'paint.sky': ['#7CC6F0', '#4A93C2'],
  'paint.mint': ['#8EE0C0', '#55AD8E'],
  'paint.pink': ['#F7A8C8', '#D06E98'],
  'paint.yellow': ['#FFD966', '#D9A82E'],
  'paint.black': ['#4A4A55', '#2A2A33'],
};

/** 삽 스킨 색 [날, 날 그림자, 자루] */
export const SHOVEL_COLORS: Record<string, [string, string, string]> = {
  'shovel.wood': ['#B8C4CC', '#7D8B96', '#9A6B3F'],
  'shovel.gold': ['#FFE08A', '#D9A82E', '#7A4E2A'],
  'shovel.sakura': ['#FFC4DA', '#E58AAF', '#FFFFFF'],
  'shovel.mint': ['#A8F0D8', '#5DBE9F', '#3B6E8F'],
};

export const cosmeticById = (id: string) => COSMETICS.find((c) => c.id === id);
