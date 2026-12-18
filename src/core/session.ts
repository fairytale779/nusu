import type { PlacementParams, SoilParams } from '../config/game';
import { circleStats, leaksInRange, revealCircle } from './dig';
import { generateField, type Field } from './field';

/** 한 판에 필요한 숫자 전부 (config + 개발용 덮어쓰기를 합친 값) */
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
}

export type Status = 'playing' | 'won' | 'lost';

export interface DigRecord {
  x: number;
  y: number;
  stage: number;
}

export interface Session {
  missionIndex: number;
  cfg: RunConfig;
  field: Field;
  revealed: Uint8Array;
  found: boolean[];
  digsLeft: number;
  digsUsed: number;
  digs: DigRecord[];
  lastStage: number | null;
  status: Status;
  mole: { enabled: boolean; appeared: boolean; x: number; y: number };
}

export type DigOutcome =
  | { kind: 'ignored' }
  | { kind: 'already' }
  | {
      kind: 'dug';
      x: number;
      y: number;
      stage: number;
      /** 직전 삽질보다 젖었으면 1, 말랐으면 -1, 같으면 0, 첫 삽질이면 null */
      trend: 1 | 0 | -1 | null;
      newlyFound: number[];
      moleAppeared: boolean;
      consumed: boolean;
      status: Status;
    };

export function createSession(missionIndex: number, seed: number, cfg: RunConfig): Session {
  const field = generateField(seed, cfg);
  return {
    missionIndex,
    cfg,
    field,
    revealed: new Uint8Array(cfg.width * cfg.height),
    found: field.leaks.map(() => false),
    digsLeft: cfg.digs,
    digsUsed: 0,
    digs: [],
    lastStage: null,
    status: field.leaks.length === 0 ? 'won' : 'playing',
    mole: { enabled: cfg.moleEnabled, appeared: false, x: 0, y: 0 },
  };
}

export function foundCount(s: Session): number {
  return s.found.filter(Boolean).length;
}

export function dig(s: Session, rawX: number, rawY: number): DigOutcome {
  if (s.status !== 'playing') return { kind: 'ignored' };
  const { width, height } = s.field;
  const x = Math.max(0, Math.min(width - 1, Math.floor(rawX)));
  const y = Math.max(0, Math.min(height - 1, Math.floor(rawY)));
  const r = s.cfg.shovelRadius;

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
  s.digsUsed++;
  const allFound = s.found.every(Boolean);

  let consumed = true;
  let moleAppeared = false;
  if (s.mole.enabled && !s.mole.appeared) {
    const dryOrForced = stats.maxStage === 0 || s.digsUsed >= s.cfg.moleForceOnDig;
    if (allFound || (hits.length === 0 && dryOrForced)) {
      moleAppeared = true;
      s.mole = { ...s.mole, appeared: true, x, y };
      // 두더지를 캔 삽질은 세지 않는다 (누수를 찾은 삽질은 그대로 센다)
      if (hits.length === 0) consumed = false;
    }
  }
  if (consumed) s.digsLeft--;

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
    consumed,
    status: s.status,
  };
}
