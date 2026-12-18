import { describe, expect, it } from 'vitest';
import { GAME } from '../src/config/game';
import { polylinePoints } from '../src/core/field';
import { buildRunConfig } from '../src/core/runConfig';
import { createSession, dig } from '../src/core/session';

const villaCfg = () => buildRunConfig(99, {}, { params: GAME.offers.villa, site: 'villa' });
const V = GAME.villa;

describe('빌라 현장 (시드 1,000개)', () => {
  it('누수는 수도관 위, 벽 아래. 빗물은 벽 밖. 입구는 벽에, 계량기는 바닥에', () => {
    let offPipe = 0;
    let inWall = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      const s = createSession(99, seed, villaCfg());
      const f = s.field;
      const site = f.site;
      expect(site?.kind).toBe('villa');
      if (!site || site.kind !== 'villa') continue;
      expect(f.leaks).toHaveLength(1);
      const onPipe = polylinePoints(site.pipe);
      for (const l of f.leaks) {
        if (!onPipe.some((p) => p.x === l.x && p.y === l.y)) offPipe++;
        if (l.y < V.buildingHeight + V.leakMarginTop) inWall++;
      }
      for (const r of f.rains) if (site.blocked[r.y * f.width + r.x]) inWall++;
      expect(site.entrance.y).toBe(V.buildingHeight);
      expect(site.meter.y).toBe(f.height - 1 - V.meterFromBottom);
      expect(Math.abs(site.entrance.x - site.meter.x)).toBeGreaterThanOrEqual(V.meterEntranceMinDx);
    }
    expect(offPipe).toBe(0);
    expect(inWall).toBe(0);
  });

  it('건물 벽은 못 판다 (삽질도 안 줄어든다)', () => {
    const s = createSession(99, 3, villaCfg());
    const left = s.digsLeft;
    expect(dig(s, 80, 5).kind).toBe('blocked');
    expect(s.digsLeft).toBe(left);
  });

  it('보도블록은 삽질 2번, 두더지는 공짜', () => {
    const s = createSession(99, 3, buildRunConfig(99, {}, { params: GAME.offers.villa, site: 'villa', moleJoined: true }));
    const site = s.field.site;
    if (!site || site.kind !== 'villa') throw new Error('no site');
    const x = site.entrance.x;
    const y = s.field.height - 4; // 입구 앞 길 아래쪽
    expect(site.paved[y * s.field.width + x]).toBe(1);
    const left = s.digsLeft;
    const r = dig(s, x, y);
    expect(r.kind === 'dug' && r.cost).toBe(V.pavedDigCost);
    expect(s.digsLeft).toBe(left - V.pavedDigCost);
    const m = dig(s, x, y - 30, true);
    expect(m.kind === 'dug' && m.cost).toBe(0);
  });

  it('마당은 지형이 없다', () => {
    expect(createSession(3, 1, buildRunConfig(3)).field.site).toBeNull();
  });
});
