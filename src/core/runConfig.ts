import { GAME, missionParams } from '../config/game';
import type { RunConfig } from './session';

/** 개발용 화면에서 덮어쓸 수 있는 값 */
export interface Overrides {
  seed?: number;
  shovelRadius?: number;
  digs?: number;
  leaks?: number;
  rains?: number;
}

export function buildRunConfig(
  missionIndex: number,
  overrides: Overrides = {},
  moleAlreadyJoined = false,
): RunConfig {
  const m = missionParams(missionIndex);
  return {
    width: GAME.field.width,
    height: GAME.field.height,
    soil: { ...GAME.soil },
    placement: { ...GAME.placement },
    leaks: overrides.leaks ?? m.leaks,
    rains: overrides.rains ?? m.rains,
    digs: overrides.digs ?? m.digs,
    shovelRadius: overrides.shovelRadius ?? GAME.shovel.radius,
    alreadyDugRatio: GAME.shovel.alreadyDugRatio,
    moleEnabled: missionIndex === GAME.mole.missionIndex && !moleAlreadyJoined,
    moleForceOnDig: GAME.mole.forceOnDig,
  };
}
