// 사무실과 두더지 파견
import { GAME } from '../config/game';
import { collectIdle, homeMoles } from './idle';
import type { SaveData } from './save';

export type JobDef = (typeof GAME.dispatch.jobs)[number];

export function jobDef(id: string): JobDef | undefined {
  return GAME.dispatch.jobs.find((j) => j.id === id);
}

export type DispatchCheck = { ok: true } | { ok: false; reason: 'noOffice' | 'busy' | 'moles' };

/** 보낼 수 있는지. 대장은 항상 집에 남는다 */
export function checkDispatch(save: SaveData, id: string): DispatchCheck {
  const job = jobDef(id);
  if (!save.office || !job) return { ok: false, reason: 'noOffice' };
  if (save.dispatches.some((d) => d.job === id)) return { ok: false, reason: 'busy' };
  if (homeMoles(save) - 1 < job.moles) return { ok: false, reason: 'moles' };
  return { ok: true };
}

export function startDispatch(save: SaveData, id: string, now: number): boolean {
  const job = jobDef(id);
  if (!job || !checkDispatch(save, id).ok) return false;
  // 두더지 수가 바뀌기 전 동네 일 몫을 받아 둔다
  collectIdle(save, now);
  save.idleSince = now;
  save.dispatches.push({ job: id, moles: job.moles, endsAt: now + job.minutes * 60_000, reward: job.reward });
  return true;
}

/** 끝난 파견의 보수를 받는다. 받은 코인 */
export function collectDispatch(save: SaveData, id: string, now: number): number {
  const d = save.dispatches.find((x) => x.job === id);
  if (!d || d.endsAt > now) return 0;
  collectIdle(save, now);
  save.idleSince = now;
  save.dispatches = save.dispatches.filter((x) => x !== d);
  save.coins += d.reward;
  save.stats.earned += d.reward;
  return d.reward;
}

export function buyOffice(save: SaveData): boolean {
  if (save.office || save.coins < GAME.office.price) return false;
  save.coins -= GAME.office.price;
  save.office = true;
  return true;
}
