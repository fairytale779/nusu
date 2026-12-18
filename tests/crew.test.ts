import { describe, expect, it } from 'vitest';
import { GAME } from '../src/config/game';
import { spawnCrew, stepCrew } from '../src/core/crew';
import { mulberry32 } from '../src/core/rng';
import { buildRunConfig } from '../src/core/runConfig';
import { createSession, dig, foundCount } from '../src/core/session';

describe('돌아다니며 알아서 파는 두더지', () => {
  it('정해진 횟수만큼 작게 파고, 삽질은 줄지 않는다', () => {
    const s = createSession(3, 11, buildRunConfig(3, {}, { moleJoined: true, moles: 2 }));
    const rand = mulberry32(5);
    const crew = spawnCrew(s, ['costume.none', 'costume.none'], rand);
    expect(crew).toHaveLength(2);
    const left = s.digsLeft;
    let digs = 0;
    for (let i = 0; i < 60 * 120 && s.status === 'playing'; i++) {
      stepCrew(s, crew, 1 / 60, rand, (m) => {
        if (dig(s, Math.round(m.x), Math.round(m.y), true).kind === 'dug') digs++;
      });
    }
    expect(digs).toBe(s.status === 'won' ? digs : 2 * GAME.mole.digsPerSite);
    expect(s.uses.mole).toBe(s.status === 'won' ? s.uses.mole : 0);
    expect(s.digsLeft).toBe(left);
  });

  it('두더지 구멍은 삽보다 작다', () => {
    const s = createSession(3, 11, buildRunConfig(3, {}, { moleJoined: true }));
    const l = s.field.leaks[0];
    // 삽 범위 안이지만 두더지 범위 밖
    const r = dig(s, l.x + GAME.mole.digRadius + 2, l.y, true);
    expect(r.kind === 'dug' && r.newlyFound.length).toBe(0);
    expect(foundCount(s)).toBe(0);
  });

  it('두더지가 없으면 아무도 안 돌아다닌다', () => {
    const s = createSession(3, 11, buildRunConfig(3));
    expect(s.uses.mole).toBe(0);
  });
});
