import type { Point } from './field';

/** 원 안의 픽셀을 하나씩 돈다. 화면 밖은 건너뛴다. */
export function forEachInCircle(
  cx: number,
  cy: number,
  r: number,
  width: number,
  height: number,
  fn: (i: number, x: number, y: number) => void,
): void {
  const r2 = r * r;
  const y0 = Math.max(0, Math.ceil(cy - r));
  const y1 = Math.min(height - 1, Math.floor(cy + r));
  const x0 = Math.max(0, Math.ceil(cx - r));
  const x1 = Math.min(width - 1, Math.floor(cx + r));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) fn(y * width + x, x, y);
    }
  }
}

export interface CircleStats {
  count: number;
  revealedCount: number;
  maxStage: number;
}

export function circleStats(
  revealed: Uint8Array,
  stages: Uint8Array,
  cx: number,
  cy: number,
  r: number,
  width: number,
  height: number,
): CircleStats {
  let count = 0;
  let revealedCount = 0;
  let maxStage = 0;
  forEachInCircle(cx, cy, r, width, height, (i) => {
    count++;
    if (revealed[i]) revealedCount++;
    if (stages[i] > maxStage) maxStage = stages[i];
  });
  return { count, revealedCount, maxStage };
}

export function revealCircle(
  revealed: Uint8Array,
  cx: number,
  cy: number,
  r: number,
  width: number,
  height: number,
): number {
  let fresh = 0;
  forEachInCircle(cx, cy, r, width, height, (i) => {
    if (!revealed[i]) {
      revealed[i] = 1;
      fresh++;
    }
  });
  return fresh;
}

/** 아직 못 찾은 누수 중 삽 범위 안에 든 것의 번호 */
export function leaksInRange(
  leaks: Point[],
  found: boolean[],
  cx: number,
  cy: number,
  r: number,
): number[] {
  const hits: number[] = [];
  leaks.forEach((l, i) => {
    if (!found[i] && Math.hypot(l.x - cx, l.y - cy) <= r) hits.push(i);
  });
  return hits;
}
