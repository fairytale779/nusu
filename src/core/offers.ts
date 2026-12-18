import { GAME, missionParams, type MissionParams, type OfferKind, type VehicleId } from '../config/game';
import { hasVehicle } from './economy';
import { mulberry32 } from './rng';
import type { SaveData } from './save';

export interface Offer {
  key: string;
  kind: OfferKind | 'story';
  /** 튜토리얼 의뢰 번호 */
  storyIndex: number | null;
  /** 이름 목록에서 몇 번째 이름을 쓸지 (문구는 text/ko.ts) */
  nameIndex: number;
  params: MissionParams;
  base: number;
  needs: VehicleId;
  locked: boolean;
  /** 고유 규칙이 아직 없는 현장 */
  comingSoon: boolean;
  /** 특별한 현장 */
  site: 'villa' | null;
}

export const STORY_COUNT = GAME.missions.length;

/** 지금 의뢰 목록. 튜토리얼 4건은 순서대로 하나씩, 그 뒤로는 마당 의뢰 여러 개. */
export function listOffers(save: SaveData): Offer[] {
  if (save.storyIndex < STORY_COUNT) {
    return [
      {
        key: `story-${save.storyIndex}`,
        kind: 'story',
        storyIndex: save.storyIndex,
        nameIndex: save.storyIndex,
        params: missionParams(save.storyIndex),
        base: GAME.economy.successBase,
        needs: 'cart',
        locked: false,
        comingSoon: false,
        site: null,
      },
    ];
  }

  const rng = mulberry32(save.offerSeed);
  const offers: Offer[] = [];
  const add = (kind: OfferKind, n: number) => {
    const def = GAME.offers[kind];
    for (let i = 0; i < n; i++) {
      offers.push({
        key: `${kind}-${save.offerSeed}-${i}`,
        kind,
        storyIndex: null,
        nameIndex: Math.floor(rng() * 1000),
        params: { leaks: def.leaks, rains: def.rains, digs: def.digs },
        base: def.base,
        needs: def.needs,
        locked: !hasVehicle(save, def.needs),
        comingSoon: false,
        site: kind === 'villa' ? 'villa' : null,
      });
    }
  };
  add('yard', GAME.yardOffers);
  add('bigYard', GAME.bigYardOffers);
  add('villa', GAME.villaOffers);
  return offers;
}
