import { describe, expect, it } from 'vitest';
import { buildRunConfig } from '../src/core/runConfig';
import { createSession, dig, foundCount } from '../src/core/session';

/** 누수와 빗물에서 먼 마른 자리 하나 */
function dryPoint(s: ReturnType<typeof createSession>) {
  const { width, height, stages } = s.field;
  for (let y = 5; y < height - 5; y += 3) {
    for (let x = 5; x < width - 5; x += 3) {
      if (stages[y * width + x] === 0) return { x, y };
    }
  }
  throw new Error('no dry point');
}

describe('삽질 판정', () => {
  it('누수 자리를 파면 발견, 다 찾으면 성공', () => {
    // 개발용으로 누수를 2곳 둔 현장
    const s = createSession(1, 42, buildRunConfig(1, { leaks: 2 }));
    const [a, b] = s.field.leaks;
    const r1 = dig(s, a.x, a.y);
    expect(r1.kind === 'dug' && r1.newlyFound).toEqual([0]);
    expect(s.status).toBe('playing');
    dig(s, b.x + 5, b.y - 3); // 범위 9 안
    expect(foundCount(s)).toBe(2);
    expect(s.status).toBe('won');
    expect(s.digsLeft).toBe(s.cfg.digs - 2);
  });

  it('의뢰마다 누수는 한 곳', () => {
    for (let m = 0; m < 6; m++) expect(createSession(m, m + 1, buildRunConfig(m)).field.leaks).toHaveLength(1);
  });

  it('삽 범위 밖이면 못 찾는다', () => {
    const s = createSession(1, 7, buildRunConfig(1));
    const l = s.field.leaks[0];
    const r = dig(s, l.x, l.y + 10 < s.field.height ? l.y + 10 : l.y - 10);
    expect(r.kind === 'dug' && r.newlyFound.length).toBe(0);
  });

  it('이미 판 자리는 삽질을 쓰지 않는다', () => {
    const s = createSession(3, 5, buildRunConfig(3));
    const p = dryPoint(s);
    dig(s, p.x, p.y);
    const left = s.digsLeft;
    expect(dig(s, p.x, p.y).kind).toBe('already');
    expect(s.digsLeft).toBe(left);
  });

  it('삽질을 다 쓰면 실패, 이후 탭은 무시', () => {
    const cfg = buildRunConfig(3, { digs: 2 });
    const s = createSession(3, 11, cfg);
    let x = 4;
    while (s.status === 'playing') {
      dig(s, x, 4);
      x += 30;
    }
    expect(s.status === 'lost' || s.status === 'won').toBe(true);
    if (s.status === 'lost') {
      expect(s.digsLeft).toBe(0);
      expect(dig(s, 80, 90).kind).toBe('ignored');
    }
  });

  it('같은 시드면 같은 결과', () => {
    const a = createSession(3, 99, buildRunConfig(3));
    const b = createSession(3, 99, buildRunConfig(3));
    expect(a.field.leaks).toEqual(b.field.leaks);
  });
});

describe('첫 두더지', () => {
  it('1번째 의뢰의 마른 흙 삽질에서 나오고, 삽질은 줄지 않는다', () => {
    const s = createSession(0, 3, buildRunConfig(0));
    const p = dryPoint(s);
    const r = dig(s, p.x, p.y);
    expect(r.kind === 'dug' && r.moleAppeared).toBe(true);
    expect(s.digsLeft).toBe(s.cfg.digs);
    // 두 번째는 안 나온다
    const q = { x: (p.x + 60) % s.field.width, y: p.y };
    const r2 = dig(s, q.x, q.y);
    expect(r2.kind === 'dug' && r2.moleAppeared).toBe(false);
  });

  it('젖은 곳만 파도 3번째 삽질에는 반드시 나온다', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const s = createSession(0, seed, buildRunConfig(0));
      const l = s.field.leaks[0];
      // 누수 둘레의 젖은 자리들 (삽 범위 밖)
      const spots = [
        { x: l.x - 10, y: l.y + 4 },
        { x: l.x + 10, y: l.y + 4 },
        { x: l.x, y: l.y + 14 },
      ];
      let appearedAt = -1;
      spots.forEach((p, i) => {
        const r = dig(s, p.x, p.y);
        if (r.kind === 'dug' && r.moleAppeared && appearedAt < 0) appearedAt = i + 1;
      });
      expect(appearedAt).toBeGreaterThan(0);
      expect(appearedAt).toBeLessThanOrEqual(3);
    }
  });

  it('2번째 의뢰부터, 또는 이미 합류했으면 나오지 않는다', () => {
    expect(buildRunConfig(1).moleEnabled).toBe(false);
    expect(buildRunConfig(0, {}, { moleJoined: true }).moleEnabled).toBe(false);
  });
});
