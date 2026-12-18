import { GAME, missionParams, type EquipmentId, type MissionParams , type SiteKind } from '../config/game';
import type { RunConfig } from './session';

/** 개발용 화면에서 덮어쓸 수 있는 값 */
export interface Overrides {
  seed?: number;
  shovelRadius?: number;
  digs?: number;
  leaks?: number;
  rains?: number;
}

export interface RunContext {
  /** 첫 두더지가 이미 합류했는지 */
  moleJoined?: boolean;
  /** 두더지 마리 수 (대장 포함) */
  moles?: number;
  /** 실은 장비 */
  loadout?: EquipmentId[];
  /** 의뢰 목록에서 고른 의뢰의 난이도. 없으면 튜토리얼 표를 쓴다 */
  params?: MissionParams;
  /** 빌라 현장이면 'villa' */
  site?: SiteKind | null;
  /** GAME.houses 키 */
  house?: string | null;
}

export function buildRunConfig(
  missionIndex: number,
  overrides: Overrides = {},
  ctx: RunContext = {},
): RunConfig {
  const m = ctx.params ?? missionParams(missionIndex);
  const loadout = ctx.loadout ?? [];
  const joined = ctx.moleJoined ?? false;
  const t = GAME.tools;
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
    moleEnabled: missionIndex === GAME.mole.missionIndex && !joined,
    moleForceOnDig: GAME.mole.forceOnDig,
    moleWithYou: joined,
    moleDigs: moleDigsFor(Math.max(1, ctx.moles ?? 1)),
    moleDigRadius: GAME.mole.digRadius,
    moleSniffRadius: GAME.mole.sniffRadius,
    extraMoleChance: GAME.mole.extraChance * GAME.mole.extraDecay ** (Math.max(1, ctx.moles ?? 1) - 1),
    listenerUses: loadout.includes('listener') ? t.listener.usesPerSite : 0,
    listenerRadius: t.listener.radius,
    listenerBands: [...t.listener.bands],
    thermalUses: loadout.includes('thermal') ? t.thermal.usesPerSite : 0,
    thermalRadius: t.thermal.radius,
    thermalRange: t.thermal.range,
    probeUses: loadout.includes('probe') ? t.probe.usesPerSite : 0,
    probeRadius: t.probe.radius,
    gasArrow: t.gas.arrowLength,
    gasUses: loadout.includes('gas') ? t.gas.usesPerSite : 0,
    villa: ctx.site === 'villa' ? { ...GAME.villa } : undefined,
    bath: ctx.site === 'bath' ? { ...GAME.bath } : undefined,
    shops: ctx.site === 'shops' ? { ...GAME.shops } : undefined,
    house:
      ctx.house && GAME.houses[ctx.house] && ctx.site !== 'villa'
        ? { features: GAME.houses[ctx.house].features, props: GAME.props }
        : undefined,
  };
}

/** 두더지 n마리가 현장에서 대신 파 줄 수 있는 횟수 */
export function moleDigsFor(moles: number): number {
  return Math.min(moles * GAME.mole.digsPerSite, GAME.mole.maxDigsPerSite);
}
