// 한국어 문구는 전부 여기.

export const TEXT = {
  title: '두더지 누수공사',
  defaultCompany: '두더지 누수공사',
  coin: '코인',

  missions: [
    { name: '의뢰 1 · 옆집 마당', intro: '마당 어딘가에서 물이 새요. 땅을 탭해서 파보세요.' },
    { name: '의뢰 2 · 감나무 집', intro: '삽질이 10번뿐! 물은 아래로 흘러요. 젖은 자국의 위쪽을 노려보세요.' },
    { name: '의뢰 3 · 비 온 다음 날', intro: '어젯밤 비가 왔어요. 빗물 웅덩이에선 물이 솟지 않아요.' },
    { name: '의뢰 4 · 동네 마당', intro: '빗물 웅덩이가 두 곳. 진짜는 하나뿐이에요!' },
  ],
  storyTag: '튜토리얼',

  /** 의뢰 목록 이름. 번호로 고른다 */
  offerNames: {
    yard: ['골목 끝 마당', '강아지 집 마당', '텃밭 있는 집', '빨랫줄 마당', '고양이 많은 집', '평상 있는 마당', '장독대 집', '꽃밭 집'],
    bigYard: ['넓은 앞마당', '잔디 깔린 주택', '마당 넓은 한옥', '주말농장', '큰 정원 집'],
    villa: ['햇살빌라 화단'],
  } as Record<string, string[]>,
  villa: {
    blocked: '건물 벽이에요. 여긴 못 파요.',
    paved: '보도블록을 깨느라 삽질 2번!',
    meter: '계량기',
  },
  offerIntro: {
    yard: '빗물 웅덩이 두 곳 사이에 진짜 누수가 숨어 있어요.',
    bigYard: '넓은 마당에 빗물 웅덩이가 셋. 헷갈리지 마세요!',
    villa: '수도관은 계량기에서 건물 입구로 가요. 관 어딘가가 샌대요. 보도블록은 삽질 2번!',
  } as Record<string, string>,
  offerMeta: (leaks: number, rains: number, digs: number) => `누수 ${leaks} · 빗물 ${rains} · 삽질 ${digs}`,
  offerReward: (base: number) => `보수 ${base}`,
  needs: (vehicle: string) => `${vehicle} 필요`,
  comingSoon: '곧 열려요',
  start: '출발',

  hud: {
    leaks: '누수',
    digs: '삽질',
    back: '나가기',
    help: '?',
  },
  leaveConfirm: '현장을 나갈까요? 이번 의뢰 보수는 받지 못해요.',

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
    sniff: '두더지가 킁킁거려요.',
    digBubble: '여기요?',
    dug: '두더지가 대신 파 줬어요. (삽질 그대로)',
    digsLeft: (n: number) => `두더지가 ${n}군데 더 파 줄 수 있어요.`,
    extra: (n: number) => `또 두더지가 나왔다! 이제 ${n}마리예요.`,
    extraBubble: '…같이 가도 돼요?',
  },

  tools: {
    shovel: '삽',
    listener: '청음기',
    thermal: '열화상',
    mole: '두더지',
    pickListener: '들어볼 곳을 탭하세요.',
    pickThermal: '찍어볼 곳을 탭하세요.',
    pickMole: '두더지가 팔 곳을 탭하세요.',
    listen: [
      '조용해요. 이 근처엔 누수가 없어요.',
      '쉬익… 아주 작게 들려요.',
      '쉬이익! 꽤 또렷하게 들려요.',
      '쏴아아! 바로 이 근처예요!',
    ],
    thermalResult: (cold: number) =>
      cold > 0.75
        ? '새파란 곳이 있어요! 차가운 물이 가까워요.'
        : cold > 0.35
          ? '한쪽이 덜 뜨거워요. 노란 쪽이 더 가까워요.'
          : '전부 따뜻해요. 누수는 멀리 있어요.',
    usedUp: '이 장비는 다 썼어요.',
  },

  result: {
    winTitle: '의뢰 성공!',
    winSummary: (total: number, left: number) => `누수 ${total}곳 모두 발견 · 남은 삽질 ${left}`,
    loseTitle: '삽질을 다 썼어요',
    loseSummary: (found: number, total: number) => `누수 ${found}/${total} 발견 · 어디서 헷갈렸을까요?`,
    reward: (total: number, base: number, bonus: number, won: boolean) =>
      won ? `+${total} 코인 (보수 ${base} + 남은 삽질 ${bonus})` : `+${total} 코인 (찾은 누수만큼)`,
    legendFound: '찾은 누수',
    legendMissed: '놓친 누수',
    legendRain: '빗물',
    legendDug: '판 자리',
  },

  buttons: {
    retry: '다시 하기',
    list: '의뢰 목록',
    share: '자랑 카드',
    shovel: '삽',
    close: '닫기',
    buy: '사기',
    owned: '보유',
    equip: '입히기',
    equipped: '착용 중',
    save: '이미지 저장',
    shareNative: '공유하기',
  },

  rules: {
    title: '누수 찾는 법',
    goal: '현장마다 누수는 딱 한 곳. 삽질 횟수 안에 물이 솟는 그 자리를 파내면 성공이에요. 땅은 판 자리만 보여요.',
    soilTitle: '흙을 보면 거리가 보여요',
    soil: [
      ['마른 흙', '근처에 물이 없어요'],
      ['눅눅한 흙', '물길 끝자락'],
      ['젖은 흙', '물길 안쪽'],
      ['질척한 진흙', '가까워요'],
      ['물웅덩이', '바로 근처 · 또는 빗물'],
      ['솟는 물', '진짜 누수 바로 옆!'],
    ],
    flowTitle: '물은 아래로 흘러요',
    flow: '젖은 자국은 누수에서 아래로 길게 늘어져요. 그러니 누수는 젖은 자국의 위쪽 끝에 있어요.',
    leakCap: '진짜 누수',
    rainTitle: '빗물 웅덩이는 가짜',
    rain: '빗물은 둥글게 고이고, 물웅덩이까지만 생겨요. 물이 솟지 않으면 빗물이에요.',
    rainCap: '빗물',
    toolsTitle: '장비',
    tools: [
      ['청음기', '누수까지 거리를 소리로 (조용함 · 작게 · 또렷 · 크게). 방향은 몰라요. 현장당 2번.'],
      ['열화상', '원 안의 온도. 파랄수록 누수에 가까워요. 빗물은 차갑지 않아요. 현장당 1번.'],
      ['두더지', '고른 자리를 삽질 소모 없이 대신 파 줘요. 두더지 한 마리당 현장에서 1번 (최대 4번). 누수 근처에선 킁킁거려요.'],
    ],
    villaTitle: '빌라 현장',
    villa: '위쪽 건물 벽은 못 파요. 수도관은 마당의 계량기에서 출발해 위로 올라가다 한 번 옆으로 꺾여 건물 입구로 들어가요. 누수는 그 관 위에 있어요. 입구 앞 보도블록은 깨는 데 삽질 2번이 들어요.',
    ok: '알겠어요',
  },

  loadout: {
    title: '장비 싣기',
    slots: (used: number, total: number) => `실은 장비 ${used}/${total}칸`,
    always: '삽 · 항상 들고 가요',
    moleAlways: '두더지 · 항상 따라와요',
    empty: '실을 장비가 없어요. 상점에서 사 보세요.',
    full: '칸이 꽉 찼어요. 하나를 빼고 실어요.',
  },

  home: {
    logoTop: '땅속 물길 전문',
    logo: '두더지 누수공사',
    offers: '오늘의 의뢰',
    noMole: '첫 의뢰에서 두더지를 만나면, 쉬는 동안 동네 일을 해서 코인을 벌어 와요.',
    working: (n: number) => `두더지 ${n}마리가 동네 일하는 중`,
    rate: (r: number) => `시간당 ${r}`,
    cap: (h: number) => ` · 최대 ${h}시간치`,
    collect: '받기',
    collected: (n: number) => `두더지들이 ${n}코인을 벌어 왔어요!`,
  },
  shop: {
    moles: '두더지',
    hire: '두더지 고용',
    hireDesc: (r: number) => `한 마리 늘 때마다 시간당 ${r}코인 더. 현장에도 따라와요.`,
    hireMax: '가득',
    hireNoMole: '첫 두더지 먼저',
    hired: (n: number) => `새 두더지가 왔어요! 이제 ${n}마리`,
    vehicles: '이동수단',
    equipment: '장비',
    order: '앞 단계 먼저',
    coins: '코인 부족',
    bought: (name: string) => `${name}을(를) 샀어요!`,
  },

  vehicles: {
    cart: { name: '손수레', desc: '장비 1칸 · 동네 마당' },
    bike: { name: '중고 자전거', desc: '장비 2칸 · 넓은 마당 의뢰' },
    truck: { name: '낡은 소형 트럭', desc: '장비 3칸 · 빌라 의뢰' },
  } as Record<string, { name: string; desc: string }>,

  equipment: {
    listener: { name: '청음기', desc: '누수까지 거리를 소리로 · 현장당 2번' },
    thermal: { name: '열화상 카메라', desc: '파랄수록 누수에 가까움 · 현장당 1번' },
  } as Record<string, { name: string; desc: string }>,

  style: {
    preview: '미리보기',
    slots: {
      costume: '두더지 의상',
      shovel: '삽 스킨',
      paint: '도색',
      deco: '장식',
      effect: '발굴 이펙트',
    } as Record<string, string>,
    names: {
      'costume.none': '그냥 두더지',
      'costume.helmet': '안전모',
      'costume.straw': '밀짚모자',
      'costume.ribbon': '리본',
      'costume.sunglasses': '선글라스',
      'costume.scarf': '목도리',
      'shovel.wood': '나무 삽',
      'shovel.gold': '황금 삽',
      'shovel.sakura': '벚꽃 삽',
      'shovel.mint': '민트 삽',
      'paint.default': '기본색',
      'paint.sky': '하늘',
      'paint.mint': '민트',
      'paint.pink': '분홍',
      'paint.yellow': '노랑',
      'paint.black': '까망',
      'deco.none': '없음',
      'deco.stripe': '줄무늬',
      'deco.flower': '꽃 스티커',
      'deco.logo': '두더지 로고',
      'deco.star': '별 스티커',
      'effect.dirt': '흙',
      'effect.sparkle': '반짝반짝',
      'effect.heart': '하트',
      'effect.bubble': '물방울',
    } as Record<string, string>,
  },

  my: {
    companyPlaceholder: '회사 이름',
    boss: '사장 두더지',
    moles: (n: number) => `두더지 직원 ${n}마리`,
    vehicle: '이동수단',
    equipment: '장비',
    noEquipment: '아직 없어요',
    stats: '기록',
    missions: '성공한 의뢰',
    fails: '실패',
    leaks: '찾은 누수',
    earned: '번 코인',
    best: '최고 남은 삽질',
    cosmetics: (owned: number, total: number) => `모은 꾸미기 ${owned}/${total}`,
    share: '자랑 카드 만들기',
    reset: '처음부터 다시 하기',
    resetConfirm: '저장된 코인, 장비, 꾸미기가 모두 사라져요. 처음부터 다시 할까요?',
    noMole: '아직 두더지를 못 만났어요',
  },

  truck: {
    title: '드디어 트럭!',
    line1: '손수레 시절은 끝!',
    line2: '이제 진짜 누수공사 회사예요.',
    ok: '부릉부릉!',
  },

  card: {
    title: '자랑 카드',
    winTitle: (name: string) => `${name} 해결!`,
    profileTitle: '우리 회사를 소개해요',
    line1: (found: number, left: number) => `누수 ${found}곳 발견 · 삽질 ${left}번 남김`,
    line2: (missions: number, leaks: number) => `지금까지 의뢰 ${missions}건 · 누수 ${leaks}곳`,
    footer: '두더지 누수공사',
    saved: '이미지를 저장했어요.',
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
    coins: '코인 +500',
  },
};
