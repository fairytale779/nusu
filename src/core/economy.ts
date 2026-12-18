import { COSMETICS } from '../config/cosmetics';
import { GAME, type EquipmentId, type VehicleId } from '../config/game';
import type { SaveData } from './save';
import { removeFromBoard } from './offers';

export interface Reward {
  total: number;
  base: number;
  bonus: number;
}

/** 성공: 기본 보수 + 남은 삽질 보너스. 실패: 찾은 누수당 일부. */
export function missionReward(
  won: boolean,
  digsLeft: number,
  found: number,
  base: number = GAME.economy.successBase,
): Reward {
  const e = GAME.economy;
  if (won) {
    const bonus = Math.max(0, digsLeft) * e.perDigLeft;
    return { total: base + bonus, base, bonus };
  }
  const partial = found * e.failPerLeak;
  return { total: partial, base: partial, bonus: 0 };
}

export interface MissionResult {
  won: boolean;
  digsLeft: number;
  found: number;
  base: number;
  /** 튜토리얼 의뢰였으면 그 번호 */
  storyIndex: number | null;
  /** 게시판 의뢰였으면 그 키 */
  key?: string;
}

/** 결과를 저장본에 반영하고 받은 보수를 돌려준다. */
export function applyResult(save: SaveData, r: MissionResult): Reward {
  const reward = missionReward(r.won, r.digsLeft, r.found, r.base);
  save.coins += reward.total;
  save.stats.earned += reward.total;
  save.stats.leaksFound += r.found;
  if (r.won) {
    save.stats.missions++;
    save.stats.bestDigsLeft = Math.max(save.stats.bestDigsLeft, r.digsLeft);
    if (r.storyIndex !== null && r.storyIndex === save.storyIndex) save.storyIndex++;
    if (r.storyIndex === null && r.key) removeFromBoard(save, r.key);
  } else {
    save.stats.fails++;
  }
  return reward;
}

export const vehicleIndex = (id: VehicleId) => GAME.vehicles.findIndex((v) => v.id === id);
export const vehicleDef = (id: VehicleId) => GAME.vehicles[vehicleIndex(id)];
export const slotsOf = (save: SaveData) => vehicleDef(save.vehicle).slots;
export const hasVehicle = (save: SaveData, id: VehicleId) =>
  vehicleIndex(save.vehicle) >= vehicleIndex(id);

export type BuyCheck = { ok: true } | { ok: false; reason: 'owned' | 'order' | 'coins' };

export function checkVehicle(save: SaveData, id: VehicleId): BuyCheck {
  const cur = vehicleIndex(save.vehicle);
  const want = vehicleIndex(id);
  if (want <= cur) return { ok: false, reason: 'owned' };
  if (want !== cur + 1) return { ok: false, reason: 'order' };
  if (save.coins < GAME.vehicles[want].price) return { ok: false, reason: 'coins' };
  return { ok: true };
}

export function buyVehicle(save: SaveData, id: VehicleId): boolean {
  if (!checkVehicle(save, id).ok) return false;
  save.coins -= vehicleDef(id).price;
  save.vehicle = id;
  return true;
}

export function checkEquipment(save: SaveData, id: EquipmentId): BuyCheck {
  if (save.equipment.includes(id)) return { ok: false, reason: 'owned' };
  const def = GAME.equipment.find((e) => e.id === id);
  if (!def || save.coins < def.price) return { ok: false, reason: 'coins' };
  return { ok: true };
}

export function buyEquipment(save: SaveData, id: EquipmentId): boolean {
  if (!checkEquipment(save, id).ok) return false;
  const def = GAME.equipment.find((e) => e.id === id);
  save.coins -= def ? def.price : 0;
  save.equipment.push(id);
  // 빈 칸이 있으면 바로 실어 둔다
  if (save.loadout.length < slotsOf(save)) save.loadout.push(id);
  return true;
}

/** 실을 장비를 정한다. 가진 것만, 칸 수만큼만. */
export function setLoadout(save: SaveData, ids: EquipmentId[]): void {
  save.loadout = Array.from(new Set(ids))
    .filter((id) => save.equipment.includes(id))
    .slice(0, slotsOf(save));
}

export function checkCosmetic(save: SaveData, id: string): BuyCheck {
  const def = COSMETICS.find((c) => c.id === id);
  if (!def) return { ok: false, reason: 'coins' };
  if (save.cosmetics.owned.includes(id)) return { ok: false, reason: 'owned' };
  if (save.coins < def.price) return { ok: false, reason: 'coins' };
  return { ok: true };
}

export function buyCosmetic(save: SaveData, id: string): boolean {
  if (!checkCosmetic(save, id).ok) return false;
  const def = COSMETICS.find((c) => c.id === id);
  if (!def) return false;
  save.coins -= def.price;
  save.cosmetics.owned.push(id);
  save.cosmetics.equipped[def.slot] = id;
  return true;
}

export function equipCosmetic(save: SaveData, id: string): boolean {
  const def = COSMETICS.find((c) => c.id === id);
  if (!def || !save.cosmetics.owned.includes(id)) return false;
  save.cosmetics.equipped[def.slot] = id;
  return true;
}

/** i번째 두더지 의상. 0번은 대장 (cosmetics.equipped.costume) */
export function moleCostumeOf(save: SaveData, i: number): string {
  if (i === 0) return save.cosmetics.equipped.costume;
  return save.moleCostumes[i] ?? 'costume.none';
}

/** i번째 두더지에게 가진 의상을 입힌다. 의상 하나를 여러 마리가 같이 입어도 된다. */
export function setMoleCostume(save: SaveData, i: number, id: string): boolean {
  const def = COSMETICS.find((c) => c.id === id);
  if (!def || def.slot !== 'costume' || !save.cosmetics.owned.includes(id)) return false;
  if (i === 0) save.cosmetics.equipped.costume = id;
  else {
    while (save.moleCostumes.length <= i) save.moleCostumes.push('costume.none');
    save.moleCostumes[i] = id;
  }
  return true;
}
