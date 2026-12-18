import type { PlacementParams, SoilParams, VillaParams } from '../config/game';
import { circleStats, forEachInCircle, leaksInRange, revealCircle } from './dig';
import { generateField, type Field } from './field';
import { listenerLevel, nearestLeakDist, thermalValue } from './tools';

/** 한 판에 필요한 숫자 전부 (config + 장비 + 개발용 덮어쓰기를 합친 값) */
export interface RunConfig {
  width: number;
  height: number;
  soil: SoilParams;
  placement: PlacementParams;
  leaks: number;
  rains: number;
  digs: number;
  shovelRadius: number;
  alreadyDugRatio: number;
  /** 이 판에서 첫 두더지가 나올 수 있는지 */
  moleEnabled: boolean;
  moleForceOnDig: number;
  /** 이미 합류한 두더지가 따라왔는지 (능력, 킁킁, 새 두더지) */
  moleWithYou: boolean;
  moleDigs: number;
  moleSniffRadius: number;
  extraMoleChance: number;
  listenerUses: number;
  listenerRadius: number;
  listenerBands: number[];
  thermalUses: number;
  thermalRadius: number;
  thermalRange: number;
  /** 있으면 빌라 현장 */
  villa?: VillaParams;
}

export type Status = 'playing' | 'won' | 'lost';
export type ToolId = 'shovel' | 'listener' | 'thermal' | 'mole';

export interface DigRecord {
  x: number;
  y: number;
  stage: number;
}

export interface ListenRecord {
  x: number;
  y: number;
  level: number;
}

export interface Session {
  missionIndex: number;
  cfg: RunConfig;
  field: Field;
  revealed: Uint8Array;
  /** 열화상으로 본 픽셀. 0 = 안 봄, 1~255 = 1 + 차가움 * 254 */
  thermal: Uint8Array;
  found: boolean[];
  digsLeft: number;
  digsUsed: number;
  digs: DigRecord[];
  listens: ListenRecord[];
  uses: { listener: number; thermal: number; mole: number };
  lastStage: number | null;
  status: Status;
  mole: { enabled: boolean; appeared: boolean; x: number; y: number };
  rand: () => number;
}

export type DigOutcome =
  | { kind: 'ignored' }
  | { kind: 'already' }
  /** 건물 벽이라 팔 수 없음 */
  | { kind: 'blocked' }
  | {
      kind: 'dug';
      x: number;
      y: number;
      stage: number;
      /** 직전 삽질보다 젖었으면 1, 말랐으면 -1, 같으면 0, 첫 삽질이면 null */
      trend: 1 | 0 | -1 | null;
      newlyFound: number[];
      moleAppeared: boolean;
      /** 첫 두더지 이후 새로 캔 두더지 */
      extraMole: boolean;
      /** 따라온 두더지가 코를 킁킁거림 (못 찾은 누수가 가까움) */
      sniff: boolean;
      consumed: boolean;
      /** 이번 삽질에 쓴 횟수 (보도블록은 2) */
      cost: number;
      /** 두더지가 대신 판 자리 */
      byMole: boolean;
      status: Status;
    };

export function createSession(
  missionIndex: number,
  seed: number,
  cfg: RunConfig,
  rand: () => number = Math.random,
): Session {
  const field = generateField(seed, cfg);
  return {
    missionIndex,
    cfg,
    field,
    revealed: new Uint8Array(cfg.width * cfg.height),
    thermal: new Uint8Array(cfg.width * cfg.height),
    found: field.leaks.map(() => false),
    digsLeft: cfg.digs,
    digsUsed: 0,
    digs: [],
    listens: [],
    uses: {
      listener: cfg.listenerUses,
      thermal: cfg.thermalUses,
      mole: cfg.moleWithYou ? cfg.moleDigs : 0,
    },
    lastStage: null,
    status: field.leaks.length === 0 ? 'won' : 'playing',
    mole: { enabled: cfg.moleEnabled, appeared: false, x: 0, y: 0 },
    rand,
  };
}

export function foundCount(s: Session): number {
  return s.found.filter(Boolean).length;
}

function clampPoint(s: Session, rawX: number, rawY: number) {
  const { width, height } = s.field;
  return {
    x: Math.max(0, Math.min(width - 1, Math.floor(rawX))),
    y: Math.max(0, Math.min(height - 1, Math.floor(rawY))),
  };
}

/** 삽질. byMole이면 두더지가 대신 판다 (삽질 소모 없음, 현장당 정해진 횟수). */
export function dig(s: Session, rawX: number, rawY: number, byMole = false): DigOutcome {
  if (s.status !== 'playing') return { kind: 'ignored' };
  if (byMole && s.uses.mole <= 0) return { kind: 'ignored' };
  const { width, height } = s.field;
  const { x, y } = clampPoint(s, rawX, rawY);
  const r = s.cfg.shovelRadius;
  const site = s.field.site;
  const ci = y * width + x;
  if (site?.blocked[ci]) return { kind: 'blocked' };
  const baseCost = site?.paved[ci] ? site.pavedDigCost : 1;

  const hits = leaksInRange(s.field.leaks, s.found, x, y, r);
  const stats = circleStats(s.revealed, s.field.stages, x, y, r, width, height);
  if (
    hits.length === 0 &&
    stats.count > 0 &&
    stats.revealedCount / stats.count >= s.cfg.alreadyDugRatio
  ) {
    return { kind: 'already' };
  }

  revealCircle(s.revealed, x, y, r, width, height);
  for (const i of hits) s.found[i] = true;
  const allFound = s.found.every(Boolean);

  let consumed = !byMole;
  let moleAppeared = false;
  let extraMole = false;
  if (byMole) {
    s.uses.mole--;
  } else {
    s.digsUsed++;
    if (s.mole.enabled && !s.mole.appeared) {
      const dryOrForced = stats.maxStage === 0 || s.digsUsed >= s.cfg.moleForceOnDig;
      if (allFound || (hits.length === 0 && dryOrForced)) {
        moleAppeared = true;
        s.mole = { ...s.mole, appeared: true, x, y };
        // 두더지를 캔 삽질은 세지 않는다 (누수를 찾은 삽질은 그대로 센다)
        if (hits.length === 0) consumed = false;
      }
    } else if (
      s.cfg.moleWithYou &&
      stats.maxStage === 0 &&
      hits.length === 0 &&
      s.rand() < s.cfg.extraMoleChance
    ) {
      // 헛삽질의 위로상
      extraMole = true;
    }
  }
  const cost = consumed ? Math.min(baseCost, s.digsLeft) : 0;
  s.digsLeft -= cost;

  const sniff =
    (s.cfg.moleWithYou || s.mole.appeared) &&
    !allFound &&
    nearestLeakDist(s.field.leaks, s.found, x, y) <= s.cfg.moleSniffRadius;

  const stage = stats.maxStage;
  const trend: 1 | 0 | -1 | null =
    s.lastStage === null ? null : stage > s.lastStage ? 1 : stage < s.lastStage ? -1 : 0;
  s.lastStage = stage;
  s.digs.push({ x, y, stage });

  if (allFound) s.status = 'won';
  else if (s.digsLeft <= 0) s.status = 'lost';

  return {
    kind: 'dug',
    x,
    y,
    stage,
    trend,
    newlyFound: hits,
    moleAppeared,
    extraMole,
    sniff,
    consumed,
    cost,
    byMole,
    status: s.status,
  };
}

/** 청음기: 가장 가까운 못 찾은 누수까지의 거리를 소리 세기로. 빗물은 반응 없음. */
export function listen(s: Session, rawX: number, rawY: number): ListenRecord | null {
  if (s.status !== 'playing' || s.uses.listener <= 0) return null;
  const { x, y } = clampPoint(s, rawX, rawY);
  const d = nearestLeakDist(s.field.leaks, s.found, x, y);
  const rec = { x, y, level: listenerLevel(d, s.cfg.listenerBands) };
  s.uses.listener--;
  s.listens.push(rec);
  return rec;
}

/** 열화상: 원 안의 온도를 기록한다. 가장 차가운(파란) 정도를 돌려준다. */
export function scanThermal(s: Session, rawX: number, rawY: number): number | null {
  if (s.status !== 'playing' || s.uses.thermal <= 0) return null;
  const { x, y } = clampPoint(s, rawX, rawY);
  const { width, height, leaks } = s.field;
  let coldest = 0;
  forEachInCircle(x, y, s.cfg.thermalRadius, width, height, (i, px, py) => {
    const v = thermalValue(nearestLeakDist(leaks, s.found, px, py), s.cfg.thermalRange);
    s.thermal[i] = 1 + Math.round(v * 254);
    coldest = Math.max(coldest, v);
  });
  s.uses.thermal--;
  return coldest;
}
