import type { PlacementParams, SoilParams } from '../config/game';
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
}

export interface FieldSpec {
  width: number;
  height: number;
  leaks: number;
  rains: number;
  soil: SoilParams;
  placement: PlacementParams;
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
  const { leaks, rains } = placeSources(seed, spec);
  const { width, height } = spec;
  const stages = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      stages[y * width + x] = soilStage(x, y, leaks, rains, seed, spec.soil);
    }
  }
  return { width, height, seed, leaks, rains, stages };
}
