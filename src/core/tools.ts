import type { Point } from './field';

/** 못 찾은 누수 중 가장 가까운 것까지 거리. 없으면 Infinity. 빗물은 보지 않는다. */
export function nearestLeakDist(leaks: Point[], found: boolean[], x: number, y: number): number {
  let best = Infinity;
  leaks.forEach((l, i) => {
    if (!found[i]) best = Math.min(best, Math.hypot(l.x - x, l.y - y));
  });
  return best;
}

/** 청음기: 소리 세기 3(큼) ~ 0(조용). 방향은 알려주지 않는다. */
export function listenerLevel(dist: number, bands: number[]): number {
  for (let i = 0; i < bands.length; i++) {
    if (dist <= bands[i]) return bands.length - i;
  }
  return 0;
}

/** 열화상: 0(따뜻함, 멀다) ~ 1(차가움, 가깝다) */
export function thermalValue(dist: number, range: number): number {
  return Math.max(0, Math.min(1, 1 - dist / range));
}
