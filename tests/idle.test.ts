import { describe, expect, it } from 'vitest';
import { GAME } from '../src/config/game';
import { checkHire, collectIdle, hireMole, hirePrice, idlePending, startIdleClock } from '../src/core/idle';
import { newSave } from '../src/core/save';

const HOUR = 3_600_000;
const T0 = 1_000_000_000_000;

function withMole(moles = 1) {
  const s = newSave();
  s.moleJoined = true;
  s.moles = moles;
  startIdleClock(s, T0);
  return s;
}

describe('방치 수입', () => {
  it('두더지가 없으면 0', () => {
    const s = newSave();
    startIdleClock(s, T0);
    expect(idlePending(s, T0 + HOUR)).toBe(0);
  });

  it('마리 수 × 시간만큼, 상한까지만 쌓인다', () => {
    const s = withMole(3);
    expect(idlePending(s, T0 + HOUR)).toBe(3 * GAME.idle.perMolePerHour);
    const cap = Math.floor(GAME.idle.capHours * 3 * GAME.idle.perMolePerHour);
    expect(idlePending(s, T0 + 100 * HOUR)).toBe(cap);
  });

  it('받으면 코인이 늘고 시계가 다시 시작', () => {
    const s = withMole(2);
    const got = collectIdle(s, T0 + 2 * HOUR);
    expect(got).toBe(2 * 2 * GAME.idle.perMolePerHour);
    expect(s.coins).toBe(got);
    expect(s.stats.earned).toBe(got);
    expect(idlePending(s, T0 + 2 * HOUR)).toBe(0);
  });

  it('시계가 거꾸로 가도 음수가 되지 않는다', () => {
    const s = withMole(1);
    expect(idlePending(s, T0 - HOUR)).toBe(0);
  });
});

describe('두더지 고용', () => {
  it('첫 두더지 전엔 못 하고, 값은 점점 오른다', () => {
    const s = newSave();
    s.coins = 10_000;
    expect(checkHire(s)).toEqual({ ok: false, reason: 'noMole' });
    s.moleJoined = true;
    s.moles = 1;
    const p1 = hirePrice(s);
    expect(hireMole(s, T0)).toBe(true);
    expect(s.moles).toBe(2);
    expect(s.coins).toBe(10_000 - p1);
    expect(hirePrice(s)).toBeGreaterThan(p1);
  });

  it('고용 전에 쌓인 몫은 받아 둔다', () => {
    const s = withMole(1);
    s.coins = 1_000;
    const price = hirePrice(s);
    hireMole(s, T0 + HOUR);
    expect(s.coins).toBe(1_000 + GAME.idle.perMolePerHour - price);
  });

  it('최대 마리 수와 코인 부족', () => {
    const s = withMole(GAME.hire.maxMoles);
    s.coins = 1e9;
    expect(checkHire(s)).toEqual({ ok: false, reason: 'max' });
    const t = withMole(1);
    expect(checkHire(t)).toEqual({ ok: false, reason: 'coins' });
  });
});
