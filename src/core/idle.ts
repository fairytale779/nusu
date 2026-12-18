// 방치 수입과 두더지 고용
import { GAME } from '../config/game';
import type { SaveData } from './save';

const HOUR = 3_600_000;

/** 일하는 두더지 수 (첫 두더지가 합류하기 전엔 0) */
export function workingMoles(save: SaveData): number {
  return save.moleJoined ? Math.max(1, save.moles) : 0;
}

/** 파견 나간 두더지 수 */
export function busyMoles(save: SaveData): number {
  return save.dispatches.reduce((a, d) => a + d.moles, 0);
}

/** 집에 있는 두더지 수 (동네 일, 현장에 같이 가는 두더지) */
export function homeMoles(save: SaveData): number {
  return Math.max(0, workingMoles(save) - busyMoles(save));
}

/** 한 시간 수입 */
export function idleRate(save: SaveData): number {
  return homeMoles(save) * GAME.idle.perMolePerHour;
}

/** 지금까지 쌓인 코인 (상한 있음) */
export function idlePending(save: SaveData, now: number): number {
  const n = homeMoles(save);
  if (n === 0 || !save.idleSince) return 0;
  const hours = Math.min(Math.max(0, now - save.idleSince) / HOUR, GAME.idle.capHours);
  return Math.floor(hours * idleRate(save));
}

/** 다 찼는지 (0~1) */
export function idleFill(save: SaveData, now: number): number {
  if (workingMoles(save) === 0 || !save.idleSince) return 0;
  return Math.min(1, Math.max(0, now - save.idleSince) / (GAME.idle.capHours * HOUR));
}

/** 쌓인 코인을 받는다. 받은 양을 돌려준다 */
export function collectIdle(save: SaveData, now: number): number {
  const got = idlePending(save, now);
  if (got < GAME.idle.minCollect) return 0;
  save.coins += got;
  save.stats.earned += got;
  save.idleSince = now;
  return got;
}

/** 두더지가 처음 합류하거나 마리 수가 바뀌기 전에 부른다: 지금까지 몫은 그대로 두고 시계를 맞춘다 */
export function startIdleClock(save: SaveData, now: number): void {
  if (!save.idleSince) save.idleSince = now;
}

export function hirePrice(save: SaveData): number {
  const n = Math.max(1, save.moles);
  return Math.round(GAME.hire.hireBase * GAME.hire.hireGrowth ** (n - 1));
}

export type HireCheck = { ok: true } | { ok: false; reason: 'noMole' | 'max' | 'coins' };

export function checkHire(save: SaveData): HireCheck {
  if (!save.moleJoined) return { ok: false, reason: 'noMole' };
  if (save.moles >= GAME.hire.maxMoles) return { ok: false, reason: 'max' };
  if (save.coins < hirePrice(save)) return { ok: false, reason: 'coins' };
  return { ok: true };
}

export function hireMole(save: SaveData, now: number): boolean {
  if (!checkHire(save).ok) return false;
  // 지금까지 쌓인 몫을 먼저 받아 두고 새 마리 수로 다시 센다
  collectIdle(save, now);
  save.coins -= hirePrice(save);
  save.moles = Math.max(1, save.moles) + 1;
  save.idleSince = now;
  return true;
}
