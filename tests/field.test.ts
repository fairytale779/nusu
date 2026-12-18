import { describe, expect, it } from 'vitest';
import { GAME } from '../src/config/game';
import {
  generateField,
  leakValue,
  soilParts,
  stageFromValue,
  wiggle,
  type Point,
} from '../src/core/field';
import { buildRunConfig } from '../src/core/runConfig';

const SEEDS = 1000;
const MAX = GAME.soil.maxStage;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

describe('현장 배치 규칙 (시드 1,000개 × 의뢰 1~4)', () => {
  for (let mission = 0; mission < GAME.missions.length; mission++) {
    it(`의뢰 ${mission + 1}`, () => {
      const cfg = buildRunConfig(mission);
      const pl = cfg.placement;
      for (let seed = 1; seed <= SEEDS; seed++) {
        const f = generateField(seed, cfg);
        expect(f.leaks.length).toBe(cfg.leaks);
        expect(f.rains.length).toBe(cfg.rains);

        f.leaks.forEach((a, i) => {
          expect(a.x).toBeGreaterThanOrEqual(0);
          expect(a.x).toBeLessThan(cfg.width);
          expect(a.y).toBeGreaterThanOrEqual(0);
          expect(a.y).toBeLessThan(cfg.height);
          f.leaks.slice(i + 1).forEach((b) => expect(dist(a, b)).toBeGreaterThanOrEqual(pl.leakMinDist));
        });
        f.rains.forEach((a, i) => {
          f.leaks.forEach((l) => expect(dist(a, l)).toBeGreaterThanOrEqual(pl.rainMinDist));
          f.rains.slice(i + 1).forEach((b) => expect(dist(a, b)).toBeGreaterThanOrEqual(pl.rainMinDist));
        });
      }
    });
  }

  it('같은 시드면 같은 현장', () => {
    const cfg = buildRunConfig(3);
    for (let seed = 1; seed <= 50; seed++) {
      const a = generateField(seed, cfg);
      const b = generateField(seed, cfg);
      expect(a.leaks).toEqual(b.leaks);
      expect(a.rains).toEqual(b.rains);
      expect(Buffer.from(a.stages).equals(Buffer.from(b.stages))).toBe(true);
    }
  });
});

describe('흙 단계 (시드 1,000개, 의뢰 4 기본형)', () => {
  const cfg = buildRunConfig(3);

  it('5단계 흙은 빗물 때문에 나오지 않는다', () => {
    let rainOver4 = 0;
    let stage5NotFromLeak = 0;
    let stage5Count = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const f = generateField(seed, cfg);
      for (let y = 0; y < f.height; y++) {
        for (let x = 0; x < f.width; x++) {
          const parts = soilParts(x, y, f.leaks, f.rains, seed, cfg.soil);
          // 빗물만으로는 4단계까지
          if (stageFromValue(parts.rain, MAX) > 4) rainOver4++;
          // 5단계 자리는 반드시 누수가 만든 것
          if (f.stages[y * f.width + x] === MAX) {
            stage5Count++;
            if (stageFromValue(parts.leak, MAX) !== MAX) stage5NotFromLeak++;
          }
        }
      }
    }
    expect(rainOver4).toBe(0);
    expect(stage5NotFromLeak).toBe(0);
    expect(stage5Count).toBeGreaterThan(0);
  });

  it('누수 지점은 항상 5단계', () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const f = generateField(seed, cfg);
      for (const l of f.leaks) expect(f.stages[l.y * f.width + l.x]).toBe(MAX);
    }
  });

  it('물은 아래로 흐른다: 누수 아래쪽이 위쪽보다 멀리까지 젖는다', () => {
    let below = 0;
    let above = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const f = generateField(seed, cfg);
      for (const l of f.leaks) {
        for (let d = 1; d < 60; d++) {
          // 이 누수 하나의 물기만 본다
          const wet = (y: number) =>
            leakValue(l.x, y, l, wiggle(l.x, y, seed, cfg.soil), cfg.soil) > 0;
          if (wet(l.y + d)) below++;
          if (wet(l.y - d)) above++;
        }
      }
    }
    expect(below).toBeGreaterThan(above * 2);
  });
});
