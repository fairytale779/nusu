import { GAME, missionParams, type MissionParams, type OfferKind, type SiteKind, type Urgency, type VehicleId } from '../config/game';
import { hasVehicle } from './economy';
import { mulberry32 } from './rng';
import type { SaveData } from './save';

/** 저장되는 의뢰 (게시판) */
export interface BoardOffer {
  key: string;
  kind: OfferKind;
  /** GAME.houses 키 */
  house: string;
  /** 같은 집 종류 안에서 몇 번째 이름 */
  nameIndex: number;
  urgency: Urgency;
  /** 마감 시각 (ms) */
  expiresAt: number;
  base: number;
  params: MissionParams;
}

export interface Offer {
  key: string;
  kind: OfferKind | 'story';
  /** 튜토리얼 의뢰 번호 */
  storyIndex: number | null;
  house: string | null;
  nameIndex: number;
  params: MissionParams;
  base: number;
  needs: VehicleId;
  locked: boolean;
  /** 고유 규칙이 아직 없는 현장 */
  comingSoon: boolean;
  /** 특별한 현장 */
  site: SiteKind | null;
  urgency: Urgency | null;
  expiresAt: number | null;
}

export const STORY_COUNT = GAME.missions.length;

const HOUSES_BY_KIND = (kind: OfferKind) =>
  Object.entries(GAME.houses)
    .filter(([, d]) => d.kind === kind)
    .map(([id]) => id);

function pickUrgency(r: number): Urgency {
  const entries = Object.entries(GAME.board.urgency) as [Urgency, { weight: number }][];
  const total = entries.reduce((a, [, u]) => a + u.weight, 0);
  let x = r * total;
  for (const [id, u] of entries) {
    x -= u.weight;
    if (x < 0) return id;
  }
  return entries[entries.length - 1][0];
}

/** 새 의뢰 하나. offerSeed를 하나 쓴다 */
export function makeBoardOffer(save: SaveData, kind: OfferKind, now: number): BoardOffer {
  const seed = save.offerSeed++;
  const rng = mulberry32(seed * 7919 + 13);
  const houses = HOUSES_BY_KIND(kind);
  const house = houses[Math.floor(rng() * houses.length)];
  const urgency = pickUrgency(rng());
  const u = GAME.board.urgency[urgency];
  const def = GAME.offers[kind];
  // 같은 종류라도 보수를 조금씩 다르게 (±15%)
  const wobble = 0.85 + rng() * 0.3;
  return {
    key: `${kind}-${seed}`,
    kind,
    house,
    nameIndex: Math.floor(rng() * 1000),
    urgency,
    // 마감도 조금씩 다르게 (70~100%)
    expiresAt: now + Math.round(u.minutes * (0.7 + rng() * 0.3)) * 60_000,
    base: Math.round((def.base * u.mult * wobble) / 5) * 5,
    params: { leaks: def.leaks, rains: def.rains, digs: Math.max(6, def.digs + u.digsDelta) },
  };
}

/** 마감 지난 의뢰를 빼고 빈 자리를 채운다 */
export function refreshBoard(save: SaveData, now: number): void {
  save.board = save.board.filter((o) => o.expiresAt > now);
  for (const kind of Object.keys(GAME.board.counts) as OfferKind[]) {
    const want = GAME.board.counts[kind];
    while (save.board.filter((o) => o.kind === kind).length < want) {
      save.board.push(makeBoardOffer(save, kind, now));
    }
  }
}

/** 끝낸 의뢰를 게시판에서 뺀다 */
export function removeFromBoard(save: SaveData, key: string): void {
  save.board = save.board.filter((o) => o.key !== key);
}

/** 지금 의뢰 목록. 튜토리얼 4건은 순서대로 하나씩, 그 뒤로는 게시판 (마감 빠른 순). */
export function listOffers(save: SaveData, now: number = Date.now()): Offer[] {
  if (save.storyIndex < STORY_COUNT) {
    return [
      {
        key: `story-${save.storyIndex}`,
        kind: 'story',
        storyIndex: save.storyIndex,
        house: GAME.storyHouses[save.storyIndex] ?? null,
        nameIndex: save.storyIndex,
        params: missionParams(save.storyIndex),
        base: GAME.economy.successBase,
        needs: 'cart',
        locked: false,
        comingSoon: false,
        site: null,
        urgency: null,
        expiresAt: null,
      },
    ];
  }
  refreshBoard(save, now);
  return save.board
    .map((b) => ({
      key: b.key,
      kind: b.kind,
      storyIndex: null,
      house: b.house,
      nameIndex: b.nameIndex,
      params: b.params,
      base: b.base,
      needs: GAME.offers[b.kind].needs,
      locked: !hasVehicle(save, GAME.offers[b.kind].needs),
      comingSoon: false,
      site: b.kind === 'villa' || b.kind === 'bath' || b.kind === 'shops' ? b.kind : null,
      urgency: b.urgency,
      expiresAt: b.expiresAt,
    }))
    .sort((a, b) => Number(a.locked) - Number(b.locked) || a.expiresAt - b.expiresAt);
}
