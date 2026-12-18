import type { BathParams, FeatureId, PlacementParams, PropParams, ShopParams, SoilParams, VillaParams } from '../config/game';
import { circleStats, forEachInCircle, leaksInRange, revealCircle } from './dig';
import { generateField, type Field, type Point } from './field';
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
  moleDigRadius: number;
  moleSniffRadius: number;
  extraMoleChance: number;
  listenerUses: number;
  listenerRadius: number;
  listenerBands: number[];
  thermalUses: number;
  thermalRadius: number;
  thermalRange: number;
  probeUses: number;
  probeRadius: number;
  gasArrow: number;
  gasUses: number;
  /** 있으면 빌라 현장 */
  villa?: VillaParams;
  bath?: BathParams;
  shops?: ShopParams;
  /** 있으면 마당 물건 */
  house?: { features: Partial<Record<FeatureId, number>>; props: PropParams };
}

export type Status = 'playing' | 'won' | 'lost';
export type ToolId = 'shovel' | 'probe' | 'listener' | 'thermal' | 'gas' | 'mole';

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

export interface ProbeRecord {
  x: number;
  y: number;
  stage: number;
}

export interface GasRecord {
  x: number;
  y: number;
  /** 0 = 오른쪽, 1 = 오른쪽 아래 … 7 = 오른쪽 위 (45도씩, 시계 방향) */
  dir: number;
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
  probes: ProbeRecord[];
  gases: GasRecord[];
  /** 지금 고양이 자리 (탭하면 옮긴다) */
  cats: Point[];
  uses: { listener: number; thermal: number; mole: number; probe: number; gas: number };
  lastStage: number | null;
  status: Status;
  mole: { enabled: boolean; appeared: boolean; x: number; y: number };
  rand: () => number;
  /** 광고로 삽질을 더 받았는지 (판당 1회) */
  adUsed: boolean;
}

export type DigOutcome =
  | { kind: 'ignored' }
  | { kind: 'already' }
  /** 건물 벽, 장독대처럼 팔 수 없음 */
  | { kind: 'blocked' }
  /** 고양이를 탭함: 고양이가 자리를 옮긴다 */
  | { kind: 'cat'; index: number; from: Point; to: Point }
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
    probes: [],
    gases: [],
    cats: field.yard ? field.yard.cats.map((c) => ({ ...c })) : [],
    uses: {
      probe: cfg.probeUses,
      gas: cfg.gasUses,
      listener: cfg.listenerUses,
      thermal: cfg.thermalUses,
      mole: cfg.moleWithYou ? cfg.moleDigs : 0,
    },
    lastStage: null,
    status: field.leaks.length === 0 ? 'won' : 'playing',
    mole: { enabled: cfg.moleEnabled, appeared: false, x: 0, y: 0 },
    rand,
    adUsed: false,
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
  const r = byMole ? s.cfg.moleDigRadius : s.cfg.shovelRadius;
  const terrain = terrainAt(s, x, y);
  if (terrain === 'blocked') return { kind: 'blocked' };
  if (typeof terrain === 'number') return shooCat(s, terrain, x, y);
  const baseCost = costAt(s, x, y);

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

/** 탐침봉: 아주 좁은 곳의 흙을 본다. 삽질 소모 없음, 누수를 찾은 걸로 치지 않는다. */
export function probe(s: Session, rawX: number, rawY: number): ProbeRecord | null {
  if (s.status !== 'playing' || s.uses.probe <= 0) return null;
  const { x, y } = clampPoint(s, rawX, rawY);
  const { width, height } = s.field;
  const tr = terrainAt(s, x, y);
  if (tr === 'blocked' || typeof tr === 'number') return null;
  const stats = circleStats(s.revealed, s.field.stages, x, y, s.cfg.probeRadius, width, height);
  revealCircle(s.revealed, x, y, s.cfg.probeRadius, width, height);
  const rec = { x, y, stage: stats.maxStage };
  s.uses.probe--;
  s.probes.push(rec);
  return rec;
}

/** 추적 가스: 가장 가까운 못 찾은 누수 쪽을 8방향으로. 빗물엔 가스가 없다. */
export function traceGas(s: Session, rawX: number, rawY: number): GasRecord | null {
  if (s.status !== 'playing' || s.uses.gas <= 0) return null;
  const { x, y } = clampPoint(s, rawX, rawY);
  let best = -1;
  let bd = Infinity;
  s.field.leaks.forEach((l, i) => {
    const d = Math.hypot(l.x - x, l.y - y);
    if (!s.found[i] && d < bd) {
      bd = d;
      best = i;
    }
  });
  if (best < 0) return null;
  const l = s.field.leaks[best];
  const ang = Math.atan2(l.y - y, l.x - x);
  const dir = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
  const rec = { x, y, dir };
  s.uses.gas--;
  s.gases.push(rec);
  return rec;
}

/** 그 자리가 어떤 땅인지: 'blocked' / 고양이 번호 / 'costly' / null */
export function terrainAt(s: Session, x: number, y: number): 'blocked' | 'costly' | number | null {
  const i = y * s.field.width + x;
  const site = s.field.site;
  const yard = s.field.yard;
  if (site?.blocked[i] || yard?.blocked[i]) return 'blocked';
  if (yard) {
    const c = s.cats.findIndex((p) => Math.hypot(p.x - x, p.y - y) <= yard.catRadius);
    if (c >= 0) return c;
  }
  if (site?.paved[i] || yard?.costly[i]) return 'costly';
  return null;
}

/** 그 자리 삽질 비용 */
export function costAt(s: Session, x: number, y: number): number {
  const i = y * s.field.width + x;
  if (s.field.site?.paved[i]) return s.field.site.pavedDigCost;
  if (s.field.yard?.costly[i]) return s.field.yard.costlyDigCost;
  return 1;
}

/** 고양이를 비키게 한다: 판 적 없고 막히지 않은 곳, 탭한 곳에서 떨어진 곳으로 */
function shooCat(s: Session, index: number, tx: number, ty: number): DigOutcome {
  const yard = s.field.yard;
  const { width: W, height: H } = s.field;
  const from = { ...s.cats[index] };
  let to = from;
  for (let t = 0; t < 400; t++) {
    const c = { x: 8 + Math.floor(s.rand() * (W - 16)), y: 8 + Math.floor(s.rand() * (H - 16)) };
    const i = c.y * W + c.x;
    if (yard?.blocked[i] || s.field.site?.blocked[i] || s.revealed[i]) continue;
    if (Math.hypot(c.x - tx, c.y - ty) < 40) continue;
    if (s.cats.some((o, j) => j !== index && Math.hypot(o.x - c.x, o.y - c.y) < 16)) continue;
    to = c;
    break;
  }
  s.cats[index] = to;
  return { kind: 'cat', index, from, to };
}

/** 실패한 판을 삽질 몇 번 더 해서 이어간다 (판당 1회) */
export function continueWithExtraDigs(s: Session, n: number): boolean {
  if (s.status !== 'lost' || s.adUsed) return false;
  s.adUsed = true;
  s.digsLeft += n;
  s.status = 'playing';
  return true;
}
