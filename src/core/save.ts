import {
  COSMETICS,
  DEFAULT_EQUIPPED,
  type CosmeticSlot,
} from '../config/cosmetics';
import type { EquipmentId, VehicleId } from '../config/game';
import type { BoardOffer } from './offers';

export interface Stats {
  missions: number;
  fails: number;
  leaksFound: number;
  earned: number;
  bestDigsLeft: number;
}

export interface SaveData {
  version: 1;
  companyName: string;
  coins: number;
  /** 다음에 할 튜토리얼 의뢰 번호. 4 이상이면 의뢰 목록 */
  storyIndex: number;
  vehicle: VehicleId;
  equipment: EquipmentId[];
  /** 다음 현장에 실을 장비 */
  loadout: EquipmentId[];
  moleJoined: boolean;
  moles: number;
  cosmetics: { owned: string[]; equipped: Record<CosmeticSlot, string> };
  offerSeed: number;
  stats: Stats;
  seenRules: boolean;
  truckCelebrated: boolean;
  /** 방치 수입을 마지막으로 받은 때 (ms). 0이면 아직 시작 안 함 */
  idleSince: number;
  /** 의뢰 게시판 */
  board: BoardOffer[];
  /** 두더지마다 입은 의상. 0번은 대장 (cosmetics.equipped.costume과 같다) */
  moleCostumes: string[];
  office: boolean;
  /** 파견 중인 일 */
  dispatches: { job: string; moles: number; endsAt: number; reward: number }[];
}

export const SAVE_KEY = 'mole-leak-save-v1';

export function newSave(): SaveData {
  return {
    version: 1,
    companyName: '',
    coins: 0,
    storyIndex: 0,
    vehicle: 'cart',
    equipment: [],
    loadout: [],
    moleJoined: false,
    moles: 0,
    cosmetics: {
      owned: COSMETICS.filter((c) => c.price === 0).map((c) => c.id),
      equipped: { ...DEFAULT_EQUIPPED },
    },
    offerSeed: Math.floor(Math.random() * 1_000_000),
    stats: { missions: 0, fails: 0, leaksFound: 0, earned: 0, bestDigsLeft: 0 },
    seenRules: false,
    truckCelebrated: false,
    idleSince: 0,
    board: [],
    moleCostumes: [],
    office: false,
    dispatches: [],
  };
}

/** 저장본을 읽는다. 없거나 깨졌으면 새로 시작. 빠진 값은 기본값으로 채운다. */
export function loadSave(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): SaveData {
  const fresh = newSave();
  try {
    const raw = storage?.getItem(SAVE_KEY);
    if (!raw) return fresh;
    const data = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...fresh,
      ...data,
      cosmetics: {
        owned: Array.from(new Set([...fresh.cosmetics.owned, ...(data.cosmetics?.owned ?? [])])),
        equipped: { ...fresh.cosmetics.equipped, ...(data.cosmetics?.equipped ?? {}) },
      },
      stats: { ...fresh.stats, ...(data.stats ?? {}) },
    };
  } catch {
    return fresh;
  }
}

export function writeSave(
  data: SaveData,
  storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage,
): void {
  try {
    storage?.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // 저장 공간이 없으면 조용히 넘어간다
  }
}
