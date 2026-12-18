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

export type VehicleId = 'cart' | 'bike' | 'truck' | 'bigTruck';
export type EquipmentId = 'probe' | 'listener' | 'thermal' | 'gas';
export type OfferKind = 'yard' | 'bigYard' | 'villa' | 'bath' | 'shops';
export type SiteKind = 'villa' | 'bath' | 'shops';
export type Urgency = 'urgent' | 'today' | 'relaxed';
export type FeatureId = 'doghouse' | 'veg' | 'poles' | 'cats' | 'bench' | 'jars' | 'flowers' | 'tree';
export interface HouseDef {
  kind: OfferKind;
  features: Partial<Record<FeatureId, number>>;
}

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
    /** 능력: 현장을 돌아다니며 알아서 작게 판다. 한 마리가 현장당 몇 번 (삽질 소모 없음) */
    digsPerSite: 2,
    /** [제안] 두더지가 많아도 현장당 이 횟수까지만 */
    maxDigsPerSite: 6,
    /** 두더지 구멍 반지름 (삽보다 작다) */
    digRadius: 4,
    /** 걷는 속도 (픽셀/초) */
    walkSpeed: 12,
    /** 한 번 파는 데 걸리는 시간(초) */
    digSeconds: 1.1,
    /** 다 파고 잠깐 쉬는 시간(초) */
    restSeconds: 0.8,
    /** 현장에 들어가고 이만큼 지나서 일을 시작 */
    startDelay: 1.5,
    /** 다음 자리를 젖은 흙 근처로 고를 확률 */
    wetBias: 0.5,
    /** 현장에서 보이는 두더지 수 상한 */
    maxOnField: 4,
    /** 못 찾은 누수가 이 거리 안이면 코를 킁킁거린다 */
    sniffRadius: 12,
    /** 첫 두더지 이후, 마른 흙만 나온 삽질에서 새 두더지가 나올 확률 */
    extraChance: 0.015,
    /** [제안] 두더지가 늘수록 더 드물게: 확률 = extraChance × extraDecay^(마리 수 - 1) */
    extraDecay: 0.7,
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
    /** [제안] 탐침봉: 쇠막대를 꽂아 아주 좁은 곳의 흙만 본다. 삽질 소모 없음, 누수는 못 찾는다 */
    probe: {
      radius: 3,
      usesPerSite: 3,
    },
    /** [제안] 추적 가스 탐지기: 관에 넣은 가스가 새는 쪽을 8방향 화살표로. 거리는 몰라요 */
    gas: {
      usesPerSite: 1,
      arrowLength: 14,
    },
  },

  /** PLAN 6.2 초반 경제 */
  economy: {
    /** 튜토리얼 의뢰 보수 */
    successBase: 60,
    perDigLeft: 3,
    failPerLeak: 0,
  },

  /** [제안] 방치 수입: 두더지들이 동네 일을 하고 코인을 벌어 온다 */
  idle: {
    /** 두더지 한 마리가 한 시간에 버는 코인 */
    perMolePerHour: 8,
    /** 이 시간만큼 쌓이면 더 안 쌓인다 (받으러 와야 함) */
    capHours: 4,
    /** 받기 버튼이 켜지는 최소 코인 */
    minCollect: 1,
  },

  /** [제안] 두더지 고용. 값 = hireBase × hireGrowth^(지금 마리 수 - 1) */
  hire: {
    hireBase: 250,
    hireGrowth: 1.8,
    maxMoles: 8,
  },

  /** PLAN 7: 실패 직후 광고 보고 삽질 3번 추가, 판당 1회. 지금은 광고 자리만 (실제 광고 연동 전) */
  ads: { extraDigs: 3, placeholderSeconds: 3 },

  /** [제안] 사무실: 사면 두더지 파견이 열린다 */
  office: { price: 1500 },

  /** [제안] 두더지 파견: 다른 현장에 두더지를 보내 두면 시간이 지나 보수를 받아 온다. 대장은 남는다 */
  dispatch: {
    jobs: [
      { id: 'check', minutes: 15, moles: 1, reward: 30 },
      { id: 'repair', minutes: 45, moles: 2, reward: 110 },
      { id: 'contract', minutes: 120, moles: 3, reward: 380 },
    ] as { id: string; minutes: number; moles: number; reward: number }[],
  },

  /** 이동수단. 순서대로만 살 수 있다 */
  vehicles: [
    { id: 'cart', price: 0, slots: 1 },
    { id: 'bike', price: 250, slots: 2 },
    { id: 'truck', price: 700, slots: 3 },
    /** [제안] PLAN 6.1의 4단계 */
    { id: 'bigTruck', price: 2200, slots: 4 },
  ] as VehicleDef[],

  equipment: [
    { id: 'probe', price: 180 },
    { id: 'listener', price: 250 },
    { id: 'thermal', price: 600 },
    { id: 'gas', price: 900 },
  ] as EquipmentDef[],

  /** 튜토리얼 4건이 끝난 뒤 의뢰 목록에 뜨는 의뢰 종류 */
  offers: {
    yard: { leaks: 1, rains: 2, digs: 12, base: 70, needs: 'cart' },
    bigYard: { leaks: 1, rains: 3, digs: 12, base: 110, needs: 'bike' },
    /** [제안] 빌라: 벽, 계량기→입구 수도관, 보도블록 */
    villa: { leaks: 1, rains: 1, digs: 12, base: 160, needs: 'truck' },
    /** [제안] 목욕탕: 타일 바닥(삽질 2번), 보일러실, 온수관이라 누수가 뜨겁다 */
    bath: { leaks: 1, rains: 2, digs: 14, base: 260, needs: 'bigTruck' },
    /** [제안] 상가: 가게 셋, 인도와 아스팔트(삽질 2번), 주차된 차, 큰 관에서 가게마다 갈라지는 관 */
    shops: { leaks: 1, rains: 1, digs: 14, base: 300, needs: 'bigTruck' },
  } as Record<OfferKind, OfferDef>,
  /** [제안] 의뢰 게시판: 동시에 뜨는 수, 마감 시간과 보수 배율 */
  board: {
    counts: { yard: 3, bigYard: 1, villa: 1, bath: 1, shops: 1 } as Record<OfferKind, number>,
    urgency: {
      urgent: { minutes: 20, mult: 1.8, digsDelta: -1, weight: 1 },
      today: { minutes: 90, mult: 1.3, digsDelta: 0, weight: 2 },
      relaxed: { minutes: 360, mult: 1.0, digsDelta: 1, weight: 2 },
    } as Record<Urgency, { minutes: number; mult: number; digsDelta: number; weight: number }>,
  },

  /** [제안] 집마다 마당에 있는 것들. 팔 수 없는 것(장독대, 평상, 개집, 나무, 빨랫줄 기둥)과 밟으면 삽질 2번인 것(꽃밭, 텃밭), 탭하면 비키는 고양이 */
  houses: {
    alley: { kind: 'yard', features: {} },
    dog: { kind: 'yard', features: { doghouse: 1 } },
    veg: { kind: 'yard', features: { veg: 1 } },
    laundry: { kind: 'yard', features: { poles: 1 } },
    cats: { kind: 'yard', features: { cats: 4 } },
    bench: { kind: 'yard', features: { bench: 1 } },
    jars: { kind: 'yard', features: { jars: 1 } },
    flowers: { kind: 'yard', features: { flowers: 2 } },
    persimmon: { kind: 'yard', features: { tree: 1 } },
    lawn: { kind: 'bigYard', features: { tree: 1, flowers: 1 } },
    hanok: { kind: 'bigYard', features: { jars: 1, bench: 1, cats: 1 } },
    farm: { kind: 'bigYard', features: { veg: 2 } },
    garden: { kind: 'bigYard', features: { tree: 2, flowers: 1, cats: 2 } },
    villa: { kind: 'villa', features: {} },
    bath: { kind: 'bath', features: {} },
    shops: { kind: 'shops', features: {} },
  } as Record<string, HouseDef>,
  /** 튜토리얼 의뢰의 집 (없으면 빈 마당) */
  storyHouses: [null, 'persimmon', null, 'jars'] as (string | null)[],

  props: {
    jars: { w: 26, h: 15 },
    bench: { w: 34, h: 18 },
    doghouse: { w: 17, h: 15 },
    /** 나무 줄기 반지름 (팔 수 없음) */
    treeTrunk: 6,
    pole: { w: 3, h: 3, gap: 56 },
    flowers: { w: 34, h: 13 },
    veg: { w: 44, h: 22 },
    /** 꽃밭·텃밭 삽질 비용 */
    bedDigCost: 2,
    /** 고양이가 막는 반지름 */
    catRadius: 5,
    /** 고양이 하나가 누수 위에 앉아 있을 확률 */
    catOnLeakChance: 0.5,
    /** 팔 수 없는 것과 누수·빗물 사이 최소 거리 */
    sourceGap: 6,
    /** 물건끼리 최소 간격 */
    propGap: 4,
    margin: 6,
  },

  /** [제안] 목욕탕 현장 */
  bath: {
    /** 보일러실 (팔 수 없음) */
    boilerW: 40,
    boilerH: 30,
    /** 바닥 배수구 수 (배수구 자리는 타일이 없어 삽질 1번) */
    drains: 3,
    drainRadius: 4,
    tileDigCost: 2,
    /** 누수는 보일러실에서 이만큼 떨어진다 */
    leakFromBoiler: 20,
    margin: 14,
  },

  /** [제안] 상가 현장 */
  shops: {
    /** 위쪽 가게 건물 높이 (팔 수 없음) */
    buildingHeight: 32,
    shopCount: 3,
    /** 인도 아래쪽 끝 (그 아래는 아스팔트) */
    sidewalkBottom: 58,
    asphaltDigCost: 2,
    /** 큰 관이 지나는 높이 범위 */
    mainMinY: 80,
    mainMaxY: 150,
    cars: 2,
    car: { w: 26, h: 13 },
    leakMarginTop: 8,
    leakMarginBottom: 16,
    sourceGap: 6,
  },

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

export type PropParams = typeof GAME.props;

export type BathParams = typeof GAME.bath;
export type ShopParams = typeof GAME.shops;
