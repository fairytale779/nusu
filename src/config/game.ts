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

export const GAME = {
  field: { width: 160, height: 180 },

  soil: {
    wiggleAmp: 3,
    wiggleFreqX: 0.17,
    wiggleFreqY: 0.13,
    leakUpScaleY: 1.6,
    leakDownScaleX: 1.25,
    leakDownScaleY: 0.5,
    leakWiggleMinDist: 10,
    leakReach: 36,
    rainReach: 27,
    rainCap: 0.75,
    maxStage: 5,
  } satisfies SoilParams,

  placement: {
    leakMinDist: 48,
    rainMinDist: 36,
    leakMarginX: 14,
    leakMarginTop: 14,
    leakMarginBottom: 40,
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
    { leaks: 2, rains: 0, digs: 14 },
    { leaks: 2, rains: 1, digs: 15 },
    { leaks: 3, rains: 2, digs: 16 },
  ] satisfies MissionParams[],

  mole: {
    /** 첫 두더지가 나오는 의뢰 (0 = 1번째) */
    missionIndex: 0,
    /** 마른 흙 삽질이 없어도 이 번째 삽질에는 반드시 나온다 */
    forceOnDig: 3,
    /** 등장 연출 길이(초) */
    showSeconds: 2.6,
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
