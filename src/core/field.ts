import type { BathParams, FeatureId, PlacementParams, PropParams, ShopParams, SoilParams, VillaParams } from '../config/game';
import { mulberry32 } from './rng';

export interface Point {
  x: number;
  y: number;
}

export interface Field {
  width: number;
  height: number;
  seed: number;
  leaks: Point[];
  rains: Point[];
  /** 픽셀마다 흙 단계 (0~maxStage). index = y * width + x */
  stages: Uint8Array;
  /** 빌라처럼 특별한 현장의 지형. 마당이면 null */
  site: Site | null;
  /** 마당에 놓인 것들. 없으면 null */
  yard: YardSite | null;
}

export type PropKind = 'jars' | 'bench' | 'doghouse' | 'tree' | 'pole' | 'flowers' | 'veg';

/** 마당 물건. 나무는 (x, y)가 줄기 중심, 나머지는 왼쪽 위 */
export interface Prop {
  kind: PropKind;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface YardSite {
  props: Prop[];
  /** 처음 고양이 자리 */
  cats: Point[];
  /** 1 = 팔 수 없음 */
  blocked: Uint8Array;
  /** 1 = 꽃밭·텃밭 (삽질 비용이 더 든다) */
  costly: Uint8Array;
  costlyDigCost: number;
  catRadius: number;
}

export type Site = VillaSite | BathSite | ShopSite;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 목욕탕: 타일 바닥 전체, 보일러실, 배수구. 온수관이라 누수가 뜨겁다 */
export interface BathSite {
  kind: 'bath';
  boiler: Rect;
  drains: Point[];
  /** 1 = 팔 수 없음 (보일러실) */
  blocked: Uint8Array;
  /** 1 = 타일 */
  paved: Uint8Array;
  pavedDigCost: number;
}

/** 상가: 위쪽 가게, 인도, 아스팔트 도로, 주차된 차. 큰 관에서 가게마다 관이 갈라진다 */
export interface ShopSite {
  kind: 'shops';
  buildingHeight: number;
  sidewalkBottom: number;
  /** 가게 문 x 좌표 */
  doors: number[];
  /** 관들 (꺾은선 여러 개) */
  pipes: Point[][];
  cars: Rect[];
  blocked: Uint8Array;
  /** 1 = 아스팔트 */
  paved: Uint8Array;
  pavedDigCost: number;
}

export interface VillaSite {
  kind: 'villa';
  buildingHeight: number;
  meter: Point;
  entrance: Point;
  /** 수도관 꺾은선: 계량기 → 꺾이는 곳 → 입구 */
  pipe: Point[];
  /** 1 = 팔 수 없음 (건물 벽) */
  blocked: Uint8Array;
  /** 1 = 보도블록 */
  paved: Uint8Array;
  pavedDigCost: number;
}

export interface FieldSpec {
  width: number;
  height: number;
  leaks: number;
  rains: number;
  soil: SoilParams;
  placement: PlacementParams;
  /** 있으면 빌라 현장 */
  villa?: VillaParams;
  /** 있으면 목욕탕 현장 */
  bath?: BathParams;
  /** 있으면 상가 현장 */
  shops?: ShopParams;
  /** 있으면 마당 물건 */
  house?: { features: Partial<Record<FeatureId, number>>; props: PropParams };
}

/** 물길을 구불구불하게 만드는 흔들림 */
export function wiggle(x: number, y: number, seed: number, p: SoilParams): number {
  return (
    p.wiggleAmp * Math.sin(x * p.wiggleFreqX + seed) +
    p.wiggleAmp * Math.sin(y * p.wiggleFreqY + seed * 2)
  );
}

/** 누수 하나가 만드는 물기. 아래로 길게, 위로 짧게. */
export function leakValue(x: number, y: number, leak: Point, w: number, p: SoilParams): number {
  const dx = x - leak.x;
  const dy = y - leak.y;
  const d =
    dy < 0
      ? Math.hypot(dx, dy * p.leakUpScaleY)
      : Math.hypot(dx * p.leakDownScaleX, dy * p.leakDownScaleY);
  return 1 - (d + (d > p.leakWiggleMinDist ? w : 0)) / p.leakReach;
}

/** 빗물 하나가 만드는 물기. 둥글고 상한이 있다. */
export function rainValue(x: number, y: number, rain: Point, w: number, p: SoilParams): number {
  const d = Math.hypot(x - rain.x, y - rain.y);
  return Math.min(p.rainCap, 1 - (d + w) / p.rainReach);
}

export function stageFromValue(v: number, maxStage: number): number {
  return v <= 0 ? 0 : Math.min(maxStage, 1 + Math.floor(v * maxStage));
}

/** 한 픽셀의 물기를 누수 쪽, 빗물 쪽으로 나눠서 돌려준다 (테스트용으로도 씀). */
export function soilParts(
  x: number,
  y: number,
  leaks: Point[],
  rains: Point[],
  seed: number,
  p: SoilParams,
): { leak: number; rain: number } {
  const w = wiggle(x, y, seed, p);
  let leak = -Infinity;
  let rain = -Infinity;
  for (const l of leaks) leak = Math.max(leak, leakValue(x, y, l, w, p));
  for (const r of rains) rain = Math.max(rain, rainValue(x, y, r, w, p));
  return { leak, rain };
}

export function soilStage(
  x: number,
  y: number,
  leaks: Point[],
  rains: Point[],
  seed: number,
  p: SoilParams,
): number {
  const { leak, rain } = soilParts(x, y, leaks, rains, seed, p);
  return stageFromValue(Math.max(leak, rain), p.maxStage);
}

function farEnough(pt: Point, others: Point[], minDist: number): boolean {
  return others.every((o) => Math.hypot(pt.x - o.x, pt.y - o.y) >= minDist);
}

/**
 * 누수와 빗물을 배치한다. 간격 규칙을 못 지키면 그 지점은 빼고 넘어간다
 * (개발용 화면에서 무리한 숫자를 넣었을 때만 생긴다).
 */
export function placeSources(
  seed: number,
  spec: Pick<FieldSpec, 'width' | 'height' | 'leaks' | 'rains' | 'placement'>,
): { leaks: Point[]; rains: Point[] } {
  const rng = mulberry32(seed);
  const pl = spec.placement;
  const pick = (minX: number, maxX: number, minY: number, maxY: number): Point => ({
    x: Math.floor(minX + rng() * (maxX - minX + 1)),
    y: Math.floor(minY + rng() * (maxY - minY + 1)),
  });

  const leaks: Point[] = [];
  for (let i = 0; i < spec.leaks; i++) {
    for (let t = 0; t < pl.maxTries; t++) {
      const p = pick(
        pl.leakMarginX,
        spec.width - 1 - pl.leakMarginX,
        pl.leakMarginTop,
        spec.height - 1 - pl.leakMarginBottom,
      );
      if (farEnough(p, leaks, pl.leakMinDist)) {
        leaks.push(p);
        break;
      }
    }
  }

  const rains: Point[] = [];
  for (let i = 0; i < spec.rains; i++) {
    for (let t = 0; t < pl.maxTries; t++) {
      const p = pick(
        pl.rainMargin,
        spec.width - 1 - pl.rainMargin,
        pl.rainMargin,
        spec.height - 1 - pl.rainMargin,
      );
      if (farEnough(p, leaks, pl.rainMinDist) && farEnough(p, rains, pl.rainMinDist)) {
        rains.push(p);
        break;
      }
    }
  }
  return { leaks, rains };
}

export function generateField(seed: number, spec: FieldSpec): Field {
  const villa = spec.villa
    ? placeVilla(seed, spec, spec.villa)
    : spec.bath
      ? placeBath(seed, spec, spec.bath)
      : spec.shops
        ? placeShops(seed, spec, spec.shops)
        : null;
  const { leaks, rains } = villa ?? placeSources(seed, spec);
  const { width, height } = spec;
  const stages = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      stages[y * width + x] = soilStage(x, y, leaks, rains, seed, spec.soil);
    }
  }
  const yard = spec.house ? placeYard(seed, width, height, leaks, rains, spec.house.features, spec.house.props) : null;
  return { width, height, seed, leaks, rains, stages, site: villa?.site ?? null, yard };
}

/** 꺾은선 위의 점들을 1픽셀 간격으로 */
export function polylinePoints(pts: Point[]): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    for (let k = 0; k < n; k++) {
      out.push({ x: Math.round(a.x + ((b.x - a.x) * k) / n), y: Math.round(a.y + ((b.y - a.y) * k) / n) });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/**
 * 빌라 현장: 위쪽은 건물 벽, 바닥 근처에 수도 계량기, 벽에 입구.
 * 수도관은 계량기에서 위로 → 가로로 꺾여 → 입구로 들어간다. 누수는 관 위에만 생긴다.
 * 입구 앞에는 보도블록 길이 있다.
 */
export function placeVilla(
  seed: number,
  spec: Pick<FieldSpec, 'width' | 'height' | 'leaks' | 'rains' | 'placement'>,
  v: VillaParams,
): { leaks: Point[]; rains: Point[]; site: VillaSite } {
  const rng = mulberry32((seed ^ 0x5bd1e995) >>> 0);
  const { width: W, height: H } = spec;
  const int = (a: number, b: number) => Math.floor(a + rng() * (b - a + 1));

  let ex = 0;
  let mx = 0;
  for (let t = 0; t < 200; t++) {
    ex = int(v.entranceMarginX, W - 1 - v.entranceMarginX);
    mx = int(v.meterMarginX, W - 1 - v.meterMarginX);
    if (Math.abs(ex - mx) >= v.meterEntranceMinDx) break;
  }
  const meter = { x: mx, y: H - 1 - v.meterFromBottom };
  const entrance = { x: ex, y: v.buildingHeight };
  const bendY = int(v.bendMinY, v.bendMaxY);
  const pipe = [meter, { x: mx, y: bendY }, { x: ex, y: bendY }, entrance];

  const blocked = new Uint8Array(W * H);
  const paved = new Uint8Array(W * H);
  const half = Math.floor(v.walkwayWidth / 2);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (y < v.buildingHeight) blocked[i] = 1;
      else if (Math.abs(x - ex) <= half) paved[i] = 1;
    }
  }

  // 누수: 관 위, 벽과 바닥에서 떨어진 곳
  const along = polylinePoints(pipe).filter(
    (p) => p.y >= v.buildingHeight + v.leakMarginTop && p.y <= H - 1 - v.leakMarginBottom,
  );
  const leaks: Point[] = [];
  for (let i = 0; i < spec.leaks; i++) {
    for (let t = 0; t < spec.placement.maxTries; t++) {
      const p = along[Math.floor(rng() * along.length)];
      if (p && farEnough(p, leaks, v.leakMinDist)) {
        leaks.push({ ...p });
        break;
      }
    }
  }

  // 빗물: 벽 아래 아무 데나
  const pl = spec.placement;
  const rains: Point[] = [];
  for (let i = 0; i < spec.rains; i++) {
    for (let t = 0; t < pl.maxTries; t++) {
      const p = {
        x: int(pl.rainMargin, W - 1 - pl.rainMargin),
        y: int(v.buildingHeight + pl.rainMargin, H - 1 - pl.rainMargin),
      };
      if (farEnough(p, leaks, pl.rainMinDist) && farEnough(p, rains, pl.rainMinDist)) {
        rains.push(p);
        break;
      }
    }
  }

  return {
    leaks,
    rains,
    site: {
      kind: 'villa',
      buildingHeight: v.buildingHeight,
      meter,
      entrance,
      pipe,
      blocked,
      paved,
      pavedDigCost: v.pavedDigCost,
    },
  };
}

/**
 * 마당 물건을 놓는다. 팔 수 없는 물건은 누수·빗물을 덮지 않는다.
 * 꽃밭·텃밭은 누수 위에 있어도 된다 (삽질이 비쌀 뿐).
 */
export function placeYard(
  seed: number,
  W: number,
  H: number,
  leaks: Point[],
  rains: Point[],
  features: Partial<Record<FeatureId, number>>,
  pp: PropParams,
): YardSite {
  const rng = mulberry32((seed ^ 0x2c1b3c6d) >>> 0);
  const int = (a: number, b: number) => Math.floor(a + rng() * (b - a + 1));
  const props: Prop[] = [];
  const blocked = new Uint8Array(W * H);
  const costly = new Uint8Array(W * H);
  const sources = [...leaks, ...rains];

  const rectDist = (p: Point, r: { x: number; y: number; w: number; h: number }) => {
    const dx = Math.max(r.x - p.x, 0, p.x - (r.x + r.w - 1));
    const dy = Math.max(r.y - p.y, 0, p.y - (r.y + r.h - 1));
    return Math.hypot(dx, dy);
  };
  const boxOf = (p: Prop) =>
    p.kind === 'tree' ? { x: p.x - p.w, y: p.y - p.w, w: p.w * 2 + 1, h: p.w * 2 + 1 } : p;
  const overlaps = (r: { x: number; y: number; w: number; h: number }) =>
    props.some((o) => {
      const b = boxOf(o);
      return !(
        r.x + r.w + pp.propGap <= b.x ||
        b.x + b.w + pp.propGap <= r.x ||
        r.y + r.h + pp.propGap <= b.y ||
        b.y + b.h + pp.propGap <= r.y
      );
    });

  const tryPlace = (kind: PropKind, w: number, h: number, solid: boolean): Prop | null => {
    for (let t = 0; t < 300; t++) {
      const p: Prop =
        kind === 'tree'
          ? { kind, x: int(pp.margin + w, W - 1 - pp.margin - w), y: int(pp.margin + w, H - 1 - pp.margin - w), w, h: w }
          : { kind, x: int(pp.margin, W - w - pp.margin), y: int(pp.margin, H - h - pp.margin), w, h };
      const b = boxOf(p);
      if (overlaps(b)) continue;
      if (solid && sources.some((q) => rectDist(q, b) < pp.sourceGap)) continue;
      props.push(p);
      return p;
    }
    return null;
  };

  const n = (k: FeatureId) => features[k] ?? 0;
  // 큰 것부터
  for (let i = 0; i < n('veg'); i++) tryPlace('veg', pp.veg.w, pp.veg.h, false);
  for (let i = 0; i < n('flowers'); i++) tryPlace('flowers', pp.flowers.w, pp.flowers.h, false);
  for (let i = 0; i < n('bench'); i++) tryPlace('bench', pp.bench.w, pp.bench.h, true);
  for (let i = 0; i < n('jars'); i++) tryPlace('jars', pp.jars.w, pp.jars.h, true);
  for (let i = 0; i < n('doghouse'); i++) tryPlace('doghouse', pp.doghouse.w, pp.doghouse.h, true);
  for (let i = 0; i < n('tree'); i++) tryPlace('tree', pp.treeTrunk, pp.treeTrunk, true);
  for (let i = 0; i < n('poles'); i++) {
    const a = tryPlace('pole', pp.pole.w, pp.pole.h, true);
    if (a) {
      const b: Prop = { kind: 'pole', x: Math.min(W - pp.margin - pp.pole.w, a.x + pp.pole.gap), y: a.y, w: pp.pole.w, h: pp.pole.h };
      if (!overlaps(b) && !sources.some((q) => rectDist(q, b) < pp.sourceGap)) props.push(b);
    }
  }

  for (const p of props) {
    const solid = p.kind !== 'flowers' && p.kind !== 'veg';
    if (p.kind === 'tree') {
      for (let y = p.y - p.w; y <= p.y + p.w; y++)
        for (let x = p.x - p.w; x <= p.x + p.w; x++)
          if (x >= 0 && y >= 0 && x < W && y < H && Math.hypot(x - p.x, y - p.y) <= p.w) blocked[y * W + x] = 1;
      continue;
    }
    for (let y = p.y; y < p.y + p.h; y++)
      for (let x = p.x; x < p.x + p.w; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        if (solid) blocked[y * W + x] = 1;
        else costly[y * W + x] = 1;
      }
  }

  // 고양이: 하나는 누수 위에 앉아 있을 수 있다
  const cats: Point[] = [];
  for (let i = 0; i < n('cats'); i++) {
    if (i === 0 && leaks.length > 0 && rng() < pp.catOnLeakChance) {
      cats.push({ ...leaks[0] });
      continue;
    }
    for (let t = 0; t < 300; t++) {
      const c = { x: int(pp.margin + 4, W - 5 - pp.margin), y: int(pp.margin + 4, H - 5 - pp.margin) };
      if (blocked[c.y * W + c.x]) continue;
      if (cats.some((o) => Math.hypot(o.x - c.x, o.y - c.y) < pp.catRadius * 4)) continue;
      cats.push(c);
      break;
    }
  }

  return { props, cats, blocked, costly, costlyDigCost: pp.bedDigCost, catRadius: pp.catRadius };
}

type SiteSpec = Pick<FieldSpec, 'width' | 'height' | 'leaks' | 'rains' | 'placement'>;

export function placeBath(seed: number, spec: SiteSpec, b: BathParams): { leaks: Point[]; rains: Point[]; site: BathSite } {
  const rng = mulberry32((seed ^ 0x1b873593) >>> 0);
  const { width: W, height: H } = spec;
  const int = (a: number, c: number) => Math.floor(a + rng() * (c - a + 1));
  const left = rng() < 0.5;
  const boiler = { x: left ? 0 : W - b.boilerW, y: 0, w: b.boilerW, h: b.boilerH };
  const blocked = new Uint8Array(W * H);
  const paved = new Uint8Array(W * H);
  const drains: Point[] = [];
  for (let i = 0; i < b.drains; i++) {
    for (let t = 0; t < 200; t++) {
      const d = { x: int(b.margin, W - 1 - b.margin), y: int(boiler.h + b.margin, H - 1 - b.margin) };
      if (farEnough(d, drains, 30)) {
        drains.push(d);
        break;
      }
    }
  }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (x >= boiler.x && x < boiler.x + boiler.w && y < boiler.y + boiler.h) blocked[i] = 1;
      else if (!drains.some((d) => Math.hypot(d.x - x, d.y - y) <= b.drainRadius)) paved[i] = 1;
    }
  const inBoilerGap = (p: Point) =>
    p.x > boiler.x - b.leakFromBoiler && p.x < boiler.x + boiler.w + b.leakFromBoiler && p.y < boiler.h + b.leakFromBoiler;
  const pl = spec.placement;
  const leaks: Point[] = [];
  for (let i = 0; i < spec.leaks; i++) {
    for (let t = 0; t < pl.maxTries; t++) {
      const p = { x: int(b.margin, W - 1 - b.margin), y: int(b.margin, H - 1 - pl.leakMarginBottom) };
      if (!inBoilerGap(p) && farEnough(p, leaks, pl.leakMinDist)) {
        leaks.push(p);
        break;
      }
    }
  }
  // 청소하다 뿌린 물웅덩이 (빗물처럼 솟지 않는다)
  const rains: Point[] = [];
  for (let i = 0; i < spec.rains; i++) {
    for (let t = 0; t < pl.maxTries; t++) {
      const p = { x: int(pl.rainMargin, W - 1 - pl.rainMargin), y: int(boiler.h + pl.rainMargin, H - 1 - pl.rainMargin) };
      if (farEnough(p, leaks, pl.rainMinDist) && farEnough(p, rains, pl.rainMinDist)) {
        rains.push(p);
        break;
      }
    }
  }
  return { leaks, rains, site: { kind: 'bath', boiler, drains, blocked, paved, pavedDigCost: b.tileDigCost } };
}

export function placeShops(seed: number, spec: SiteSpec, sp: ShopParams): { leaks: Point[]; rains: Point[]; site: ShopSite } {
  const rng = mulberry32((seed ^ 0x85ebca6b) >>> 0);
  const { width: W, height: H } = spec;
  const int = (a: number, c: number) => Math.floor(a + rng() * (c - a + 1));
  const shopW = Math.floor(W / sp.shopCount);
  const doors = Array.from({ length: sp.shopCount }, (_, i) => i * shopW + int(8, shopW - 8));
  const mainY = int(sp.mainMinY, sp.mainMaxY);
  const fromLeft = rng() < 0.5;
  const pipes: Point[][] = [
    [
      { x: fromLeft ? 0 : W - 1, y: mainY },
      { x: fromLeft ? W - 1 : 0, y: mainY },
    ],
    ...doors.map((dx) => [
      { x: dx, y: mainY },
      { x: dx, y: sp.buildingHeight },
    ]),
  ];
  // 관 위 점들 (누수 후보)
  const along = pipes
    .flatMap((pp) => polylinePoints(pp))
    .filter((p) => p.y >= sp.buildingHeight + sp.leakMarginTop && p.y <= H - 1 - sp.leakMarginBottom);
  const leaks: Point[] = [];
  for (let i = 0; i < spec.leaks; i++) {
    const p = along[Math.floor(rng() * along.length)];
    if (p && farEnough(p, leaks, spec.placement.leakMinDist)) leaks.push({ ...p });
  }
  const blocked = new Uint8Array(W * H);
  const paved = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (y < sp.buildingHeight) blocked[i] = 1;
      else if (y >= sp.sidewalkBottom) paved[i] = 1;
    }
  // 주차된 차: 도로 위, 누수를 덮지 않게
  const cars: Rect[] = [];
  for (let c = 0; c < sp.cars; c++) {
    for (let t = 0; t < 300; t++) {
      const r = { x: int(4, W - sp.car.w - 4), y: int(sp.sidewalkBottom + 4, H - sp.car.h - 4), w: sp.car.w, h: sp.car.h };
      const near = (p: Point) =>
        Math.hypot(Math.max(r.x - p.x, 0, p.x - (r.x + r.w)), Math.max(r.y - p.y, 0, p.y - (r.y + r.h))) < sp.sourceGap;
      if (leaks.some(near)) continue;
      if (cars.some((o) => !(r.x + r.w + 4 <= o.x || o.x + o.w + 4 <= r.x || r.y + r.h + 4 <= o.y || o.y + o.h + 4 <= r.y)))
        continue;
      cars.push(r);
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) blocked[y * W + x] = 1;
      break;
    }
  }
  const pl = spec.placement;
  const rains: Point[] = [];
  for (let i = 0; i < spec.rains; i++) {
    for (let t = 0; t < pl.maxTries; t++) {
      const p = { x: int(pl.rainMargin, W - 1 - pl.rainMargin), y: int(sp.buildingHeight + pl.rainMargin, H - 1 - pl.rainMargin) };
      if (blocked[p.y * W + p.x]) continue;
      if (farEnough(p, leaks, pl.rainMinDist) && farEnough(p, rains, pl.rainMinDist)) {
        rains.push(p);
        break;
      }
    }
  }
  return {
    leaks,
    rains,
    site: {
      kind: 'shops',
      buildingHeight: sp.buildingHeight,
      sidewalkBottom: sp.sidewalkBottom,
      doors,
      pipes,
      cars,
      blocked,
      paved,
      pavedDigCost: sp.asphaltDigCost,
    },
  };
}
