// 현장을 돌아다니며 알아서 작게 파는 두더지들
import { GAME } from '../config/game';
import type { Point } from './field';
import { terrainAt, type Session } from './session';

export interface CrewMole {
  x: number;
  y: number;
  tx: number;
  ty: number;
  state: 'wait' | 'walk' | 'dig' | 'rest';
  timer: number;
  /** 왼쪽을 보면 -1 */
  face: 1 | -1;
  costume: string;
}

/** 파도 되는 자리인지: 막히지 않고, 고양이 없고, 아직 안 판 곳 */
function diggable(s: Session, x: number, y: number): boolean {
  if (x < 3 || y < 3 || x >= s.field.width - 3 || y >= s.field.height - 3) return false;
  if (s.revealed[y * s.field.width + x]) return false;
  const t = terrainAt(s, x, y);
  return t === null || t === 'costly';
}

/** 다음에 팔 자리. 젖은 흙이 나온 곳 근처를 조금 더 좋아한다 */
export function pickTarget(s: Session, from: Point, rand: () => number): Point {
  const wet = s.digs.filter((d) => d.stage >= 2);
  for (let t = 0; t < 200; t++) {
    let p: Point;
    if (wet.length && rand() < GAME.mole.wetBias) {
      const c = wet[Math.floor(rand() * wet.length)];
      p = { x: Math.round(c.x + (rand() - 0.5) * 30), y: Math.round(c.y + (rand() - 0.5) * 30) };
    } else {
      // 지금 자리에서 너무 멀지 않게
      p = { x: Math.round(from.x + (rand() - 0.5) * 90), y: Math.round(from.y + (rand() - 0.5) * 90) };
    }
    if (diggable(s, p.x, p.y)) return p;
  }
  return { x: Math.floor(rand() * s.field.width), y: Math.floor(rand() * s.field.height) };
}

export function spawnCrew(s: Session, costumes: string[], rand: () => number): CrewMole[] {
  const n = Math.min(costumes.length, GAME.mole.maxOnField);
  return Array.from({ length: n }, (_, i) => {
    const x = Math.round(((i + 1) * s.field.width) / (n + 1));
    const y = s.field.height - 6;
    const t = pickTarget(s, { x, y: y - 40 }, rand);
    return { x, y, tx: t.x, ty: t.y, state: 'wait', timer: GAME.mole.startDelay + i * 0.5, face: 1, costume: costumes[i] };
  });
}

/**
 * 한 프레임 진행. 도착해서 다 파면 onDig를 부른다 (true를 돌려주면 판 것).
 * 현장당 횟수(uses.mole)를 다 쓰면 그냥 어슬렁거린다.
 */
export function stepCrew(
  s: Session,
  crew: CrewMole[],
  dt: number,
  rand: () => number,
  onDig: (m: CrewMole) => void,
): void {
  const M = GAME.mole;
  for (const m of crew) {
    if (m.state === 'wait' || m.state === 'rest' || m.state === 'dig') {
      m.timer -= dt;
      if (m.timer > 0) continue;
      if (m.state === 'dig') {
        if (s.status === 'playing' && s.uses.mole > 0 && diggable(s, m.x, m.y)) onDig(m);
        m.state = 'rest';
        m.timer = M.restSeconds;
        continue;
      }
      const t = pickTarget(s, m, rand);
      m.tx = t.x;
      m.ty = t.y;
      m.state = 'walk';
      continue;
    }
    // 걷기
    const dx = m.tx - m.x;
    const dy = m.ty - m.y;
    const d = Math.hypot(dx, dy);
    const step = M.walkSpeed * (s.uses.mole > 0 ? 1 : 0.5) * dt;
    if (Math.abs(dx) > 0.5) m.face = dx < 0 ? -1 : 1;
    if (d <= step) {
      m.x = m.tx;
      m.y = m.ty;
      const working = s.status === 'playing' && s.uses.mole > 0;
      m.state = working && diggable(s, Math.round(m.x), Math.round(m.y)) ? 'dig' : 'rest';
      m.timer = m.state === 'dig' ? M.digSeconds : M.restSeconds * 2;
    } else {
      m.x += (dx / d) * step;
      m.y += (dy / d) * step;
    }
  }
}
