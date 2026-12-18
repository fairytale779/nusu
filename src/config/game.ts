// [임시] 숫자는 전부 여기 모은다. PLAN.md 4.5 ~ 4.7 참고.

export interface SoilParams {
  /** 물길을 구불구불하게 만드는 흔들림 세기 */
  wiggleAmp: number;
  wiggleFreqX: number;
  wiggleFreqY: number;
  /** 누수 위쪽(dy < 0)은 세로로 이만큼 압축해서 거리 계산 → 위로는 짧게 번짐 */
  leakUpScaleY: number;
  /** 누수 아래쪽은 가로 배율, 세로 배율 → 아래로 길게 늘어짐 */
  leakDownScaleX: number;
  leakDownScaleY: number;
  /** 이 거리보다 멀 때만 흔들림을 더함 */
  leakWiggleMinDist: number;
  /** 누수 물기가 닿는 거리 */
  leakReach: number;
  /** 빗물 물기가 닿는 거리 */
  rainReach: number;
  /** 빗물 값 상한. 0.75면 최대 4단계까지만 나온다 */
  rainCap: number;
  /** 가장 높은 흙 단계 (솟는 물) */
  maxStage: number;
}

export interface PlacementParams {
  leakMinDist: number;
  rainMinDist: number;
  /** 누수는 가장자리에 붙지 않게. 아래쪽은 물길이 보이도록 여유를 더 둔다 */
  leakMarginX: number;
  leakMarginTop: number;
  leakMarginBottom: number;
  rainMargin: number;
  /** 한 지점을 놓을 때 시도 횟수 */
  maxTries: number;
}

export interface MissionParams {
  leaks: number;
  rains: number;
  digs: number;
}

export type VehicleId = 'cart' | 'bike' | 'truck';
export type EquipmentId = 'listener' | 'thermal';
export type OfferKind = 'yard' | 'bigYard' | 'villa';

export interface VehicleDef {
  id: VehicleId;
  price: number;
  slots: number;
}
export interface EquipmentDef {
  id: EquipmentId;
  price: number;
}
export interface OfferDef extends MissionParams {
  base: number;
  needs: VehicleId;
}

export const GAME = {
  field: { width: 160, height: 180 },

  soil: {
    wiggleAmp: 1.5,
    wiggleFreqX: 0.17,
    wiggleFreqY: 0.13,
    leakUpScaleY: 1.6,
    leakDownScaleX: 1.25,
    leakDownScaleY: 0.5,
    leakWiggleMinDist: 5,
    leakReach: 14,
    rainReach: 11,
    rainCap: 0.75,
    maxStage: 5,
  } satisfies SoilParams,

  placement: {
    leakMinDist: 48,
    rainMinDist: 36,
    leakMarginX: 14,
    leakMarginTop: 14,
    leakMarginBottom: 22,
    rainMargin: 12,
    maxTries: 2000,
  } satisfies PlacementParams,

  shovel: {
    radius: 9,
    /** 원의 이만큼이 이미 파여 있으면 삽질을 쓰지 않고 "이미 판 자리" 처리 */
    alreadyDugRatio: 0.85,
  },

  /** 1번째 ~ 4번째 의뢰. 5번째부터는 마지막 값을 반복 */
  missions: [
    { leaks: 1, rains: 0, digs: 12 },
    { leaks: 1, rains: 0, digs: 10 },
    { leaks: 1, rains: 1, digs: 12 },
    { leaks: 1, rains: 2, digs: 12 },
  ] satisfies MissionParams[],

  mole: {
    /** 첫 두더지가 나오는 의뢰 (0 = 1번째) */
    missionIndex: 0,
    /** 마른 흙 삽질이 없어도 이 번째 삽질에는 반드시 나온다 */
    forceOnDig: 3,
    /** 등장 연출 길이(초) */
    showSeconds: 2.6,
    /** 능력: 두더지 한 마리가 현장당 몇 번 대신 파 주는지 (삽질 소모 없음) */
    digsPerSite: 1,
    /** [제안] 두더지가 많아도 현장당 이 횟수까지만 */
    maxDigsPerSite: 4,
    /** 못 찾은 누수가 이 거리 안이면 코를 킁킁거린다 */
    sniffRadius: 12,
    /** 첫 두더지 이후, 마른 흙만 나온 삽질에서 새 두더지가 나올 확률 */
    extraChance: 0.04,
  },

  /** 장비. 범위는 반지름(픽셀) */
  tools: {
    listener: {
      radius: 30,
      usesPerSite: 2,
      /** 가장 가까운 못 찾은 누수까지 거리 → 소리 3(큼) / 2 / 1 / 0(조용) */
      bands: [10, 20, 30],
    },
    thermal: {
      radius: 24,
      usesPerSite: 1,
      /** 이 거리에서 가장 따뜻하고(빨강), 0에서 가장 차갑다(파랑) */
      range: 70,
    },
  },

  /** PLAN 6.2 초반 경제 */
  economy: {
    successBase: 100,
    perDigLeft: 5,
    failPerLeak: 20,
  },

  /** [제안] 방치 수입: 두더지들이 동네 일을 하고 코인을 벌어 온다 */
  idle: {
    /** 두더지 한 마리가 한 시간에 버는 코인 */
    perMolePerHour: 40,
    /** 이 시간만큼 쌓이면 더 안 쌓인다 (받으러 와야 함) */
    capHours: 3,
    /** 받기 버튼이 켜지는 최소 코인 */
    minCollect: 1,
  },

  /** [제안] 두더지 고용. 값 = hireBase × hireGrowth^(지금 마리 수 - 1) */
  hire: {
    hireBase: 120,
    hireGrowth: 1.6,
    maxMoles: 8,
  },

  /** 이동수단. 순서대로만 살 수 있다 */
  vehicles: [
    { id: 'cart', price: 0, slots: 1 },
    { id: 'bike', price: 150, slots: 2 },
    { id: 'truck', price: 350, slots: 3 },
  ] as VehicleDef[],

  equipment: [
    { id: 'listener', price: 200 },
    { id: 'thermal', price: 600 },
  ] as EquipmentDef[],

  /** 튜토리얼 4건이 끝난 뒤 의뢰 목록에 뜨는 의뢰 종류 */
  offers: {
    yard: { leaks: 1, rains: 2, digs: 12, base: 100, needs: 'cart' },
    bigYard: { leaks: 1, rains: 3, digs: 12, base: 160, needs: 'bike' },
    /** [제안] 빌라: 벽, 계량기→입구 수도관, 보도블록 */
    villa: { leaks: 1, rains: 1, digs: 12, base: 220, needs: 'truck' },
  } as Record<OfferKind, OfferDef>,
  /** 목록에 동시에 뜨는 마당 의뢰 수 */
  yardOffers: 2,
  bigYardOffers: 1,
  villaOffers: 1,

  /** [제안] 빌라 현장 규칙 */
  villa: {
    /** 위쪽 건물 벽 높이. 팔 수 없다 */
    buildingHeight: 30,
    /** 입구와 계량기는 좌우 가장자리에서 이만큼 떨어진다 */
    entranceMarginX: 28,
    meterMarginX: 16,
    /** 계량기는 바닥에서 이만큼 위 */
    meterFromBottom: 14,
    /** 입구와 계량기의 최소 가로 거리 */
    meterEntranceMinDx: 50,
    /** 수도관이 가로로 꺾이는 높이 범위 */
    bendMinY: 62,
    bendMaxY: 135,
    /** 입구 앞 보도블록 폭 */
    walkwayWidth: 22,
    /** 보도블록 깨기 삽질 비용 */
    pavedDigCost: 2,
    /** 수도관 위 누수끼리 최소 거리 */
    leakMinDist: 40,
    /** 누수는 벽과 바닥에서 이만큼 떨어진다 */
    leakMarginTop: 8,
    leakMarginBottom: 20,
  },

  /** 끝났을 때 땅속이 열리는 속도 (픽셀/초) */
  revealSpeed: 260,
  /** 끝난 뒤 결과 카드가 뜨기까지(초) */
  resultDelay: 0.7,
};

export function missionParams(index: number): MissionParams {
  const list = GAME.missions;
  return list[Math.min(index, list.length - 1)];
}

export type VillaParams = typeof GAME.villa;
