import { describe, expect, it } from 'vitest';
import { GAME } from '../src/config/game';
import { buyOffice, checkDispatch, collectDispatch, startDispatch } from '../src/core/dispatch';
import { buyVehicle, slotsOf } from '../src/core/economy';
import { polylinePoints } from '../src/core/field';
import { homeMoles, idleRate, startIdleClock } from '../src/core/idle';
import { buildRunConfig } from '../src/core/runConfig';
import { newSave } from '../src/core/save';
import { continueWithExtraDigs, createSession, dig, terrainAt } from '../src/core/session';

const T0 = 1_000_000_000_000;
const MIN = 60_000;

describe('새 트럭', () => {
  it('트럭 다음에 살 수 있고 장비 4칸', () => {
    const s = newSave();
    s.coins = 10_000;
    buyVehicle(s, 'bike');
    buyVehicle(s, 'truck');
    expect(buyVehicle(s, 'bigTruck')).toBe(true);
    expect(slotsOf(s)).toBe(4);
  });
});

describe('목욕탕 (시드 500개)', () => {
  const cfg = () => buildRunConfig(99, {}, { params: GAME.offers.bath, site: 'bath' });
  it('누수는 보일러실 밖, 보일러실은 못 판다', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const s = createSession(99, seed, cfg());
      expect(s.field.site?.kind).toBe('bath');
      expect(s.field.leaks).toHaveLength(1);
      const l = s.field.leaks[0];
      expect(terrainAt(s, l.x, l.y)).not.toBe('blocked');
    }
    const s = createSession(99, 7, cfg());
    const b = s.field.site?.kind === 'bath' ? s.field.site.boiler : null;
    if (!b) throw new Error('no boiler');
    expect(dig(s, b.x + 5, b.y + 5).kind).toBe('blocked');
  });
});

describe('상가 (시드 500개)', () => {
  const cfg = () => buildRunConfig(99, {}, { params: GAME.offers.shops, site: 'shops' });
  it('누수는 관 위, 차와 건물에 가리지 않는다', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const s = createSession(99, seed, cfg());
      const site = s.field.site;
      if (site?.kind !== 'shops') throw new Error('not shops');
      const l = s.field.leaks[0];
      const on = site.pipes.some((pp) => polylinePoints(pp).some((p) => p.x === l.x && p.y === l.y));
      expect(on).toBe(true);
      expect(terrainAt(s, l.x, l.y)).not.toBe('blocked');
      for (const r of s.field.rains) expect(site.blocked[r.y * s.field.width + r.x]).toBe(0);
    }
  });

  it('아스팔트는 삽질 2번, 인도는 1번', () => {
    const s = createSession(99, 3, cfg());
    const site = s.field.site;
    if (site?.kind !== 'shops') throw new Error('not shops');
    expect(terrainAt(s, 80, site.buildingHeight + 5)).toBeNull();
    let y = site.sidewalkBottom + 2;
    while (terrainAt(s, 2, y) !== 'costly') y++;
    const left = s.digsLeft;
    const r = dig(s, 2, y);
    if (r.kind === 'dug') expect(s.digsLeft).toBe(left - GAME.shops.asphaltDigCost);
  });
});

describe('사무실과 파견', () => {
  const ready = (moles: number) => {
    const s = newSave();
    s.moleJoined = true;
    s.moles = moles;
    s.coins = GAME.office.price;
    startIdleClock(s, T0);
    return s;
  };

  it('사무실이 있어야 보낼 수 있고, 대장은 남는다', () => {
    const s = ready(2);
    expect(checkDispatch(s, 'check')).toEqual({ ok: false, reason: 'noOffice' });
    expect(buyOffice(s)).toBe(true);
    expect(s.coins).toBe(0);
    expect(checkDispatch(s, 'check').ok).toBe(true);
    expect(checkDispatch(s, 'repair')).toEqual({ ok: false, reason: 'moles' });
  });

  it('보낸 두더지는 동네 일을 안 하고, 시간이 지나면 보수를 받는다', () => {
    const s = ready(4);
    buyOffice(s);
    const before = idleRate(s);
    expect(startDispatch(s, 'repair', T0)).toBe(true);
    expect(homeMoles(s)).toBe(2);
    expect(idleRate(s)).toBeLessThan(before);
    expect(checkDispatch(s, 'repair')).toEqual({ ok: false, reason: 'busy' });
    expect(collectDispatch(s, 'repair', T0 + 10 * MIN)).toBe(0);
    const job = GAME.dispatch.jobs.find((j) => j.id === 'repair');
    const got = collectDispatch(s, 'repair', T0 + (job?.minutes ?? 0) * MIN);
    expect(got).toBe(job?.reward);
    expect(homeMoles(s)).toBe(4);
  });
});

describe('광고 보고 이어 하기', () => {
  it('실패한 판에서 한 번만 삽질 3번 더', () => {
    const s = createSession(3, 5, buildRunConfig(3, { digs: 1 }));
    dig(s, 3, 3);
    if (s.status === 'won') return;
    expect(s.status).toBe('lost');
    expect(continueWithExtraDigs(s, GAME.ads.extraDigs)).toBe(true);
    expect(s.status).toBe('playing');
    expect(s.digsLeft).toBe(GAME.ads.extraDigs);
    s.status = 'lost';
    expect(continueWithExtraDigs(s, GAME.ads.extraDigs)).toBe(false);
  });
});

describe('두 번째 두더지부터는 드물게', () => {
  it('두더지가 많을수록 확률이 줄어든다', () => {
    const c = (moles: number) => buildRunConfig(3, {}, { moleJoined: true, moles }).extraMoleChance;
    expect(c(1)).toBe(GAME.mole.extraChance);
    expect(c(3)).toBeLessThan(c(2));
    expect(c(2)).toBeLessThan(c(1));
  });
});
