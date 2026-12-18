import { describe, expect, it } from 'vitest';
import { GAME } from '../src/config/game';
import { buyCosmetic, moleCostumeOf, setMoleCostume } from '../src/core/economy';
import { listOffers, refreshBoard } from '../src/core/offers';
import { buildRunConfig } from '../src/core/runConfig';
import { newSave } from '../src/core/save';
import { costAt, createSession, dig, probe, terrainAt, traceGas } from '../src/core/session';

const cfgFor = (house: string, extra: Parameters<typeof buildRunConfig>[2] = {}) =>
  buildRunConfig(99, {}, { params: GAME.offers[GAME.houses[house].kind], house, ...extra });

describe('마당 물건 (집마다 시드 200개)', () => {
  const houses = Object.keys(GAME.houses).filter((k) => !['villa', 'bath', 'shops'].includes(k));
  for (const house of houses) {
    it(`${house}: 팔 수 없는 물건이 누수·빗물을 덮지 않는다`, () => {
      for (let seed = 1; seed <= 200; seed++) {
        const s = createSession(99, seed, cfgFor(house));
        const yard = s.field.yard;
        expect(yard).not.toBeNull();
        if (!yard) continue;
        const W = s.field.width;
        for (const p of [...s.field.leaks, ...s.field.rains]) {
          expect(yard.blocked[p.y * W + p.x]).toBe(0);
        }
        // 누수 자리는 고양이만 비키면 팔 수 있다
        const l = s.field.leaks[0];
        expect(terrainAt(s, l.x, l.y)).not.toBe('blocked');
      }
    });
  }
});

describe('고양이', () => {
  it('고양이를 탭하면 삽질 없이 비킨다', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const s = createSession(99, seed, cfgFor('cats'));
      expect(s.cats.length).toBeGreaterThan(0);
      const c = { ...s.cats[0] };
      const left = s.digsLeft;
      const r = dig(s, c.x, c.y);
      expect(r.kind).toBe('cat');
      expect(s.digsLeft).toBe(left);
      expect(Math.hypot(s.cats[0].x - c.x, s.cats[0].y - c.y)).toBeGreaterThan(GAME.props.catRadius);
    }
  });
});

describe('꽃밭·텃밭', () => {
  it('밟으면 삽질 2번', () => {
    let checked = 0;
    for (let seed = 1; seed <= 50 && checked < 10; seed++) {
      const s = createSession(99, seed, cfgFor('veg'));
      const bed = s.field.yard?.props.find((p) => p.kind === 'veg');
      if (!bed) continue;
      const x = bed.x + Math.floor(bed.w / 2);
      const y = bed.y + Math.floor(bed.h / 2);
      if (terrainAt(s, x, y) !== 'costly') continue;
      expect(costAt(s, x, y)).toBe(GAME.props.bedDigCost);
      const left = s.digsLeft;
      const r = dig(s, x, y);
      if (r.kind === 'dug') expect(s.digsLeft).toBe(left - GAME.props.bedDigCost);
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe('새 장비', () => {
  const withGear = (gear: ('probe' | 'gas')[]) => buildRunConfig(3, {}, { loadout: gear });

  it('탐침봉: 삽질을 안 쓰고, 누수를 찾은 걸로 치지 않는다', () => {
    const s = createSession(3, 5, withGear(['probe']));
    const l = s.field.leaks[0];
    const left = s.digsLeft;
    const r = probe(s, l.x, l.y);
    expect(r?.stage).toBe(GAME.soil.maxStage);
    expect(s.digsLeft).toBe(left);
    expect(s.found[0]).toBe(false);
    expect(s.uses.probe).toBe(GAME.tools.probe.usesPerSite - 1);
  });

  it('가스: 누수 쪽 화살표, 한 번만', () => {
    const s = createSession(3, 5, withGear(['gas']));
    const l = s.field.leaks[0];
    // 누수 바로 왼쪽에서 쓰면 오른쪽(0)
    const r = traceGas(s, l.x - 30, l.y);
    expect(r?.dir).toBe(0);
    expect(traceGas(s, 10, 10)).toBeNull();
  });

  it('싣지 않은 장비는 못 쓴다', () => {
    const s = createSession(3, 5, buildRunConfig(3));
    expect(probe(s, 10, 10)).toBeNull();
    expect(traceGas(s, 10, 10)).toBeNull();
  });
});

describe('의뢰 게시판', () => {
  const ready = () => {
    const s = newSave();
    s.storyIndex = 4;
    return s;
  };

  it('마감이 지나면 빠지고 새 의뢰가 채워진다', () => {
    const s = ready();
    refreshBoard(s, 0);
    const first = s.board.map((o) => o.key);
    const latest = Math.max(...s.board.map((o) => o.expiresAt));
    refreshBoard(s, latest + 1);
    expect(s.board.some((o) => first.includes(o.key))).toBe(false);
    expect(s.board).toHaveLength(Object.values(GAME.board.counts).reduce((a, b) => a + b, 0));
  });

  it('급한 의뢰는 보수가 크고 마감이 짧다', () => {
    const s = ready();
    const all: import('../src/core/offers').BoardOffer[] = [];
    for (let i = 0; i < 40; i++) {
      s.board = [];
      refreshBoard(s, 0);
      all.push(...s.board.filter((o) => o.kind === 'yard'));
    }
    const avg = (u: string, f: (o: (typeof all)[0]) => number) => {
      const xs = all.filter((o) => o.urgency === u).map(f);
      return xs.reduce((a, b) => a + b, 0) / xs.length;
    };
    expect(avg('urgent', (o) => o.base)).toBeGreaterThan(avg('relaxed', (o) => o.base));
    expect(avg('urgent', (o) => o.expiresAt)).toBeLessThan(avg('relaxed', (o) => o.expiresAt));
  });

  it('목록은 열린 의뢰부터, 마감 빠른 순', () => {
    const s = ready();
    const list = listOffers(s, 0).filter((o) => !o.locked);
    for (let i = 1; i < list.length; i++) {
      expect(list[i].expiresAt ?? 0).toBeGreaterThanOrEqual(list[i - 1].expiresAt ?? 0);
    }
  });
});

describe('두더지마다 꾸미기', () => {
  it('두더지마다 다른 의상, 가진 것만', () => {
    const s = newSave();
    s.moleJoined = true;
    s.moles = 3;
    s.coins = 1000;
    expect(setMoleCostume(s, 2, 'costume.helmet')).toBe(false);
    buyCosmetic(s, 'costume.helmet');
    buyCosmetic(s, 'costume.straw');
    expect(setMoleCostume(s, 0, 'costume.helmet')).toBe(true);
    expect(setMoleCostume(s, 2, 'costume.straw')).toBe(true);
    expect(moleCostumeOf(s, 0)).toBe('costume.helmet');
    expect(moleCostumeOf(s, 1)).toBe('costume.none');
    expect(moleCostumeOf(s, 2)).toBe('costume.straw');
    // 같은 의상을 여러 마리가 입어도 된다
    expect(setMoleCostume(s, 1, 'costume.straw')).toBe(true);
  });
});
