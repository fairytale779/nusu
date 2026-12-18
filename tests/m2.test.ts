import { describe, expect, it } from 'vitest';
import { GAME } from '../src/config/game';
import {
  applyResult,
  buyCosmetic,
  buyEquipment,
  buyVehicle,
  checkVehicle,
  equipCosmetic,
  missionReward,
  setLoadout,
  slotsOf,
} from '../src/core/economy';
import { listOffers, STORY_COUNT } from '../src/core/offers';
import { buildRunConfig } from '../src/core/runConfig';
import { loadSave, newSave, SAVE_KEY, writeSave } from '../src/core/save';
import { createSession, dig, foundCount, listen, scanThermal } from '../src/core/session';
import { listenerLevel } from '../src/core/tools';

describe('보수', () => {
  it('성공: 기본 보수 + 남은 삽질당 보너스', () => {
    const e = GAME.economy;
    expect(missionReward(true, 6, 1).total).toBe(e.successBase + 6 * e.perDigLeft);
    expect(missionReward(true, 6, 1, 90).total).toBe(90 + 6 * e.perDigLeft);
  });
  it('실패하면 거의 못 받는다', () => {
    expect(missionReward(false, 0, 0).total).toBe(0);
  });
});

// 처음엔 5~7건이었는데 '너무 쉽다'는 피드백으로 늘렸다
describe('경제: 새로 시작해서 의뢰 9~16건쯤에 트럭을 산다', () => {
  // 자전거 → 청음기 → 트럭 순서로 산다고 보고, 매번 성공했을 때 남은 삽질을 바꿔 본다
  for (const digsLeft of [2, 4, 6, 8]) {
    it(`매번 삽질 ${digsLeft}번 남기고 성공`, () => {
      const save = newSave();
      let missions = 0;
      const wishlist: (() => boolean)[] = [
        () => buyVehicle(save, 'bike'),
        () => buyEquipment(save, 'listener'),
        () => buyVehicle(save, 'truck'),
      ];
      while (save.vehicle !== 'truck' && missions < 20) {
        // 보수가 가장 큰 열린 의뢰를 고른다
        const offer = listOffers(save, 0)
          .filter((o) => !o.locked)
          .sort((a, b) => b.base - a.base)[0];
        applyResult(save, {
          won: true,
          digsLeft,
          found: offer.params.leaks,
          base: offer.base,
          storyIndex: offer.storyIndex,
          key: offer.key,
        });
        missions++;
        while (wishlist.length && wishlist[0]()) wishlist.shift();
      }
      expect(save.vehicle).toBe('truck');
      expect(missions).toBeGreaterThanOrEqual(9);
      expect(missions).toBeLessThanOrEqual(16);
    });
  }
});

describe('상점', () => {
  it('이동수단은 순서대로만', () => {
    const s = newSave();
    s.coins = 2000;
    expect(checkVehicle(s, 'truck')).toEqual({ ok: false, reason: 'order' });
    expect(buyVehicle(s, 'bike')).toBe(true);
    expect(buyVehicle(s, 'truck')).toBe(true);
    expect(s.coins).toBe(2000 - GAME.vehicles[1].price - GAME.vehicles[2].price);
    expect(slotsOf(s)).toBe(3);
  });

  it('돈이 모자라면 못 산다', () => {
    const s = newSave();
    s.coins = 100;
    expect(buyVehicle(s, 'bike')).toBe(false);
    expect(buyEquipment(s, 'listener')).toBe(false);
    expect(s.coins).toBe(100);
  });

  it('장비는 칸 수만큼만 싣는다', () => {
    const s = newSave();
    s.coins = 5000;
    buyEquipment(s, 'listener');
    buyEquipment(s, 'thermal');
    expect(s.loadout).toEqual(['listener']); // 손수레 1칸
    setLoadout(s, ['thermal', 'listener']);
    expect(s.loadout).toEqual(['thermal']);
    buyVehicle(s, 'bike');
    setLoadout(s, ['thermal', 'listener']);
    expect(s.loadout).toEqual(['thermal', 'listener']);
  });

  it('꾸미기는 사면 바로 입고, 가진 것만 갈아입는다', () => {
    const s = newSave();
    s.coins = 100;
    expect(equipCosmetic(s, 'costume.helmet')).toBe(false);
    expect(buyCosmetic(s, 'costume.helmet')).toBe(true);
    expect(s.cosmetics.equipped.costume).toBe('costume.helmet');
    expect(equipCosmetic(s, 'costume.none')).toBe(true);
  });
});

describe('의뢰 목록', () => {
  it('튜토리얼 4건은 순서대로 하나씩', () => {
    const s = newSave();
    for (let i = 0; i < STORY_COUNT; i++) {
      const list = listOffers(s);
      expect(list).toHaveLength(1);
      expect(list[0].storyIndex).toBe(i);
      // 실패하면 다음으로 안 넘어간다
      applyResult(s, { won: false, digsLeft: 0, found: 0, base: 100, storyIndex: i });
      expect(s.storyIndex).toBe(i);
      applyResult(s, { won: true, digsLeft: 3, found: 1, base: 100, storyIndex: i });
    }
    const list = listOffers(s, 0);
    expect(list.map((o) => o.kind).sort()).toEqual(['bath', 'bigYard', 'shops', 'villa', 'yard', 'yard', 'yard']);
    expect(list.find((o) => o.kind === 'bigYard')?.locked).toBe(true);
    const villa = list.find((o) => o.kind === 'villa');
    expect(villa?.locked).toBe(true);
    expect(villa?.site).toBe('villa');
  });
});

describe('저장', () => {
  it('저장했다가 다시 읽으면 같다', () => {
    const mem = new Map<string, string>();
    const storage = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
    };
    const s = newSave();
    s.coins = 321;
    s.moleJoined = true;
    s.cosmetics.owned.push('costume.helmet');
    writeSave(s, storage);
    expect(mem.has(SAVE_KEY)).toBe(true);
    expect(loadSave(storage)).toEqual(s);
  });

  it('깨진 저장본이면 새로 시작', () => {
    const storage = { getItem: () => '{oops' };
    expect(loadSave(storage).coins).toBe(0);
  });
});

describe('장비와 두더지 능력', () => {
  const ctx = { moleJoined: true, loadout: ['listener', 'thermal'] as const };
  const cfg = () => buildRunConfig(3, {}, { ...ctx, loadout: [...ctx.loadout] });

  it('청음기: 거리 4단계, 2회', () => {
    expect([0, 10, 11, 20, 30, 31].map((d) => listenerLevel(d, GAME.tools.listener.bands))).toEqual([
      3, 3, 2, 2, 1, 0,
    ]);
    const s = createSession(3, 77, cfg());
    const l = s.field.leaks[0];
    expect(listen(s, l.x, l.y)?.level).toBe(3);
    expect(listen(s, l.x, l.y)).not.toBeNull();
    expect(listen(s, l.x, l.y)).toBeNull();
  });

  it('청음기와 열화상은 빗물에 반응하지 않는다', () => {
    let checked = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const s = createSession(3, seed, cfg());
      for (const r of s.field.rains) {
        const near = s.field.leaks.some((l) => Math.hypot(l.x - r.x, l.y - r.y) < 50);
        if (near) continue;
        checked++;
        expect(listen(s, r.x, r.y)?.level).toBe(0);
      }
      // 열화상: 빗물을 지운 같은 현장과 결과가 완전히 같다
      const noRain = createSession(3, seed, cfg());
      noRain.field = { ...noRain.field, rains: [] };
      const p = s.field.rains[0] ?? { x: 80, y: 90 };
      scanThermal(s, p.x, p.y);
      scanThermal(noRain, p.x, p.y);
      expect(Buffer.from(s.thermal).equals(Buffer.from(noRain.thermal))).toBe(true);
    }
    expect(checked).toBeGreaterThan(50);
  });

  it('열화상: 누수 위는 가장 차갑고 1회만', () => {
    const s = createSession(3, 5, cfg());
    const l = s.field.leaks[0];
    expect(scanThermal(s, l.x, l.y)).toBe(1);
    expect(s.thermal[l.y * s.field.width + l.x]).toBe(255);
    expect(scanThermal(s, l.x, l.y)).toBeNull();
  });

  it('장비를 안 실으면 못 쓴다', () => {
    const s = createSession(3, 5, buildRunConfig(3, {}, { moleJoined: true }));
    expect(listen(s, 10, 10)).toBeNull();
    expect(scanThermal(s, 10, 10)).toBeNull();
  });

  it('두더지 1마리: 현장당 1회, 삽질 소모 없이 파 주고 누수도 찾는다', () => {
    const s = createSession(3, 9, cfg());
    const l = s.field.leaks[0];
    const left = s.digsLeft;
    const r = dig(s, l.x, l.y, true);
    expect(r.kind === 'dug' && r.byMole).toBe(true);
    expect(foundCount(s)).toBe(1);
    expect(s.digsLeft).toBe(left);
    expect(dig(s, 5, 5, true).kind).toBe('ignored');
  });

  it('두더지가 여러 마리면 마리 수만큼, 최대치까지 파 준다', () => {
    const run = (moles: number) =>
      createSession(3, 9, buildRunConfig(3, {}, { moleJoined: true, moles })).uses.mole;
    expect(run(1)).toBe(GAME.mole.digsPerSite);
    expect(run(2)).toBe(2 * GAME.mole.digsPerSite);
    expect(run(20)).toBe(GAME.mole.maxDigsPerSite);
    const s = createSession(3, 9, buildRunConfig(3, {}, { moleJoined: true, moles: 3 }));
    const left = s.digsLeft;
    let dug = 0;
    for (const [x, y] of [[20, 30], [80, 30], [140, 30], [80, 100]]) {
      if (dig(s, x, y, true).kind === 'dug') dug++;
    }
    expect(dug).toBe(Math.min(4, 3 * GAME.mole.digsPerSite));
    expect(s.digsLeft).toBe(left);
  });

  it('두더지가 없으면 능력도 없다', () => {
    const s = createSession(3, 9, buildRunConfig(3));
    expect(dig(s, 5, 5, true).kind).toBe('ignored');
  });

  it('킁킁: 못 찾은 누수 근처에서만', () => {
    const s = createSession(3, 21, cfg());
    const l = s.field.leaks[0];
    const near = dig(s, l.x + 8, l.y + 8);
    expect(near.kind === 'dug' && near.sniff).toBe(true);
  });

  it('새 두더지는 마른 흙 삽질에서만, 확률로', () => {
    const s = createSession(3, 21, cfg(), () => 0); // 항상 당첨
    const { width, height, stages } = s.field;
    let p = { x: 0, y: 0 };
    for (let i = 0; i < width * height; i += 97) {
      if (stages[i] === 0) {
        p = { x: i % width, y: Math.floor(i / width) };
        break;
      }
    }
    const r = dig(s, p.x, p.y);
    expect(r.kind === 'dug' && (r.stage > 0 || r.extraMole)).toBe(true);
  });
});
