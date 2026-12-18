// 한국어 문구는 전부 여기.

export const TEXT = {
  title: '두더지 누수공사',

  missions: [
    { name: '의뢰 1 · 옆집 마당', intro: '마당 어딘가에서 물이 새요. 땅을 탭해서 파보세요.' },
    { name: '의뢰 2 · 감나무 집', intro: '누수가 두 곳! 물은 아래로 흘러요. 젖은 자국의 위쪽을 노려보세요.' },
    { name: '의뢰 3 · 비 온 다음 날', intro: '어젯밤 비가 왔어요. 빗물 웅덩이에선 물이 솟지 않아요.' },
    { name: '의뢰 4 · 동네 마당', intro: '누수 세 곳, 빗물 두 곳. 실력 발휘할 때!' },
  ],
  missionName: (index: number) => `의뢰 ${index + 1} · 동네 마당`,
  missionIntro: '누수 세 곳, 빗물 두 곳. 오늘도 힘내요!',

  hud: {
    leaks: '누수',
    digs: '삽질',
  },

  tapHint: '탭해서 파기',

  /** 파낸 자리에서 가장 젖은 단계로 말해준다 */
  stage: [
    '바싹 마른 흙. 근처엔 물이 없어요.',
    '살짝 눅눅해요. 물길 끝자락이에요.',
    '축축한 흙. 물길 안쪽이에요.',
    '질척질척함. 꽤 가까워졌어요.',
    '물웅덩이! 바로 근처거나… 빗물?',
    '물이 솟아요! 누수가 바로 옆이에요!',
  ],
  /** 1번째 의뢰에서만 덧붙이는 안내 */
  tutorial: [
    ' 멀리 떨어진 곳을 파보세요.',
    ' 더 젖은 쪽으로 가보세요.',
    ' 더 젖은 쪽으로 가보세요.',
    ' 거의 다 왔어요!',
    ' 솟는 물을 찾아보세요.',
    ' 그 근처를 정확히 파세요!',
  ],
  trendWetter: '아까보다 젖었어요.',
  trendDrier: '아까보다 말랐어요.',

  found: (found: number, total: number) => `콸콸! 누수 발견! (${found}/${total})`,
  already: '이미 판 자리예요. 다른 곳을 파보세요.',

  mole: {
    appear: '앗, 두더지를 캐버렸다! (삽질은 안 줄었어요)',
    bubble: '아 왜 깨워요',
    joined: '두더지가 따라오기로 했어요.',
  },

  result: {
    winTitle: '의뢰 성공!',
    winSummary: (total: number, left: number) => `누수 ${total}곳 모두 발견 · 남은 삽질 ${left}`,
    loseTitle: '삽질을 다 썼어요',
    loseSummary: (found: number, total: number) => `누수 ${found}/${total} 발견 · 어디서 헷갈렸을까요?`,
    legendFound: '찾은 누수',
    legendMissed: '놓친 누수',
    legendRain: '빗물',
    legendDug: '판 자리',
  },

  buttons: {
    retry: '다시 하기',
    next: '다음 의뢰',
    shovel: '삽',
    locked: '잠김',
  },

  dev: {
    open: 'DEV',
    title: '개발용 설정',
    mission: '의뢰 번호',
    seed: '시드 (비우면 랜덤)',
    radius: '삽 범위(px)',
    digs: '삽질 횟수',
    leaks: '누수 수',
    rains: '빗물 수',
    xray: '땅속 미리보기',
    apply: '적용하고 새 판',
    reset: '기본값으로',
    current: '현재 시드',
  },
};
