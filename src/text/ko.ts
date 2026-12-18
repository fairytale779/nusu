// 한국어 문구는 전부 여기.

export const TEXT = {
  title: '두더지 누수공사',
  defaultCompany: '두더지 누수공사',
  coin: '코인',

  missions: [
    { name: '의뢰 1 · 옆집 마당', intro: '마당 어딘가에서 물이 새요. 땅을 탭해서 파보세요.' },
    { name: '의뢰 2 · 감나무 집', intro: '삽질이 10번뿐! 물은 아래로 흘러요. 젖은 자국의 위쪽을 노려보세요. 감나무 밑동은 못 파요.' },
    { name: '의뢰 3 · 비 온 다음 날', intro: '어젯밤 비가 왔어요. 빗물 웅덩이에선 물이 솟지 않아요.' },
    { name: '의뢰 4 · 장독대 집', intro: '빗물 웅덩이가 두 곳. 진짜는 하나뿐! 장독대는 못 파요.' },
  ],
  storyTag: '튜토리얼',

  /** 의뢰 목록 이름. 번호로 고른다 */
  /** 집마다 이름 후보와 사장님이 들은 이야기 */
  houses: {
    alley: { names: ['골목 끝 마당', '파란 대문 집', '빌라 옆 단독'], intro: '아무것도 없는 마당. 빗물만 조심하면 돼요.' },
    dog: { names: ['강아지 집 마당', '진돗개 사는 집', '바둑이네'], intro: '개집이 있어요. 개집 자리는 못 파요. 멍!' },
    veg: { names: ['텃밭 있는 집', '상추 키우는 집', '고추밭 마당'], intro: '텃밭을 파면 할머니가 속상해해요. 텃밭은 삽질 2번!' },
    laundry: { names: ['빨랫줄 마당', '이불 너는 집'], intro: '빨랫줄 기둥 두 개는 못 파요.' },
    cats: { names: ['고양이 많은 집', '길냥이 밥 주는 집', '고양이 할머니 댁'], intro: '고양이들이 마당에 누워 있어요. 고양이를 탭하면 비켜 줘요. 따뜻한 자리를 좋아한대요…' },
    bench: { names: ['평상 있는 마당', '수박 먹는 집'], intro: '커다란 평상은 못 파요. 평상 밑일 수도…?' },
    jars: { names: ['장독대 집', '된장 맛집', '항아리 많은 집'], intro: '장독대는 절대 못 파요! 주변을 살살.' },
    flowers: { names: ['꽃밭 집', '장미 울타리 집', '해바라기 집'], intro: '꽃밭이 둘. 꽃을 밟으면 삽질 2번!' },
    persimmon: { names: ['감나무 집', '대추나무 집'], intro: '나무 밑동은 못 파요.' },
    lawn: { names: ['넓은 앞마당', '잔디 깔린 주택'], intro: '넓은 잔디. 나무 한 그루와 꽃밭이 있어요.' },
    hanok: { names: ['마당 넓은 한옥', '기와집'], intro: '장독대, 평상, 그리고 고양이 한 마리.' },
    farm: { names: ['주말농장', '배추밭 집'], intro: '텃밭이 두 개. 밭을 파면 삽질 2번!' },
    garden: { names: ['큰 정원 집', '정원사 할아버지 댁'], intro: '나무 둘, 꽃밭, 고양이 둘. 정신없어요!' },
    bath: { names: ['동네 목욕탕', '행복탕', '온천 사우나'], intro: '타일 바닥은 삽질 2번! 온수관이라 누수가 뜨거워요. 열화상은 빨갈수록 가까워요. 바닥 물웅덩이는 청소한 물이에요.' },
    shops: { names: ['시장 골목 상가', '먹자골목', '역 앞 상가'], intro: '큰 관이 도로 밑을 지나 가게마다 갈라져요. 아스팔트는 삽질 2번, 인도는 1번. 주차된 차는 못 파요.' },
    villa: { names: ['햇살빌라 화단', '행복빌라 주차장', '새싹빌라 입구'], intro: '수도관은 계량기에서 건물 입구로 가요. 관 어딘가가 샌대요. 보도블록은 삽질 2번!' },
  } as Record<string, { names: string[]; intro: string }>,
  features: {
    cats: '고양이',
    jars: '장독대',
    bench: '평상',
    doghouse: '개집',
    tree: '나무',
    poles: '빨랫줄',
    flowers: '꽃밭',
    veg: '텃밭',
  } as Record<string, string>,
  urgency: {
    urgent: '급해요!',
    today: '오늘 안에',
    relaxed: '여유',
  } as Record<string, string>,
  timeLeft: (ms: number) => {
    const m = Math.max(0, Math.ceil(ms / 60_000));
    return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60 ? `${m % 60}분` : ''}`.trim() : `${m}분`;
  },
  expired: '마감됐어요. 다른 집에서 불렀나 봐요.',
  yard: {
    blocked: '여긴 못 파요.',
    costly: '밭을 밟느라 삽질 2번!',
    cat: '냥! 고양이가 자리를 옮겼어요.',
    catBubble: '냥',
  },
  offerNames: {
    yard: ['골목 끝 마당', '강아지 집 마당', '텃밭 있는 집', '빨랫줄 마당', '고양이 많은 집', '평상 있는 마당', '장독대 집', '꽃밭 집'],
    bigYard: ['넓은 앞마당', '잔디 깔린 주택', '마당 넓은 한옥', '주말농장', '큰 정원 집'],
    villa: ['햇살빌라 화단'],
  } as Record<string, string[]>,
  villa: {
    blocked: '건물 벽이에요. 여긴 못 파요.',
    paved: '보도블록을 깨느라 삽질 2번!',
    tile: '타일을 깨느라 삽질 2번!',
    asphalt: '아스팔트를 깨느라 삽질 2번!',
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
    crewFound: '두더지가 누수를 찾았어요!',
    crewFoundBubble: '찾았다!',
    crewSniff: '두더지가 뭔가 냄새를 맡았어요. 킁킁.',
    crewWet: (stage: string) => `두더지가 판 곳: ${stage}`,
    extra: (n: number) => `또 두더지가 나왔다! 이제 ${n}마리예요.`,
    extraBubble: '…같이 가도 돼요?',
  },

  /** 두더지 말풍선. 상황마다 하나를 무작위로 고른다 */
  moleTalk: {
    /** 삽에 캐였을 때 */
    wake: [
      '아 왜 깨워요',
      '자고 있었는데 왜 건드려!!',
      '지금 몇 시예요…?',
      '꿈에서 지렁이 먹고 있었는데!',
      '노크 좀 하고 파세요',
      '여기 제 방인데요?',
      '아 눈부셔…',
      '5분만 더…',
    ],
    /** 따라가기로 하면서 */
    join: [
      '월급은 얼마나 주나요?',
      '점심은 줘요?',
      '…같이 가도 돼요?',
      '삽은 회사 거 쓰는 거죠?',
      '주 4일 근무 되나요?',
      '저 땅 파는 건 자신 있어요',
      '사장님 트럭 있어요?',
      '4대 보험 돼요?',
    ],
    /** 현장에 돌아다니다 아무 때나 */
    chatter: [
      '흙냄새 좋다~',
      '오늘 점심 뭐예요?',
      '사장님 저기도 파 봐요',
      '퇴근 언제 해요?',
      '어제 판 데 또 파고 싶다',
      '삽 말고 손톱이 최고예요',
      '물 냄새가 나는 것 같기도…',
      '쉬엄쉬엄 해요',
      '여기 지렁이 많네',
      '야근은 싫어요',
      '저 열심히 하는 거 보여요?',
      '흙이 촉촉하면 기분 좋아요',
    ],
    /** 작게 팠는데 말랐을 때 */
    dry: ['여긴 바싹 말랐어요', '꽝!', '흙만 나와요', '여기 아닌가 봐요', '퉤퉤, 모래 먹었다'],
    /** 젖은 흙이 나왔을 때 */
    wet: ['어? 축축해요!', '여기 좀 젖었어요', '물 냄새 나요!', '발이 시려요', '이 근처 같은데…'],
    /** 누수 근처에서 킁킁 */
    sniff: ['킁킁… 가까워요!', '킁킁킁!!', '코가 근질근질해요', '이 냄새는…!'],
    /** 두더지가 누수를 찾았을 때 */
    found: ['찾았다!', '여기요 여기!!', '보너스 주세요!', '제가 찾았어요!', '물이다 물!'],
    /** 의뢰 성공 */
    win: ['퇴근이다!', '오늘 회식해요?', '역시 우리 회사', '사장님 최고!', '간식 사 주세요'],
    /** 의뢰 실패 */
    lose: ['다음엔 잘할 수 있어요', '괜찮아요 사장님…', '저 땅이 이상한 거예요', '내일 또 와요'],
    /** 사장님이 고양이를 쫓았을 때 */
    cat: ['고양이 무서워요…', '휴, 갔다', '냥이한테 인사했어요'],
    /** 메인 화면에서 */
    home: [
      '오늘은 어디로 가요?',
      '트럭 세차 좀 해요',
      '사장님 커피 드실래요?',
      '급한 의뢰부터 가요!',
      '동네 일 다녀올게요~',
      '월급날은 언제예요?',
      '새 모자 사 주세요',
      '어제 판 구멍이 그리워요',
      '저 오늘 컨디션 좋아요',
    ],
  },

  tools: {
    shovel: '삽',
    listener: '청음기',
    thermal: '열화상',
    mole: '두더지',
    pickListener: '들어볼 곳을 탭하세요.',
    pickThermal: '찍어볼 곳을 탭하세요.',
    pickMole: '두더지가 팔 곳을 탭하세요.',
    probe: '탐침봉',
    gas: '가스',
    pickProbe: '쇠막대를 꽂을 곳을 탭하세요.',
    pickGas: '가스를 넣을 곳을 탭하세요.',
    probeResult: (stage: string) => `쇠막대 끝: ${stage}`,
    gasResult: (dir: string) => `가스 냄새가 ${dir}에서 나요!`,
    dirs: ['오른쪽', '오른쪽 아래', '아래쪽', '왼쪽 아래', '왼쪽', '왼쪽 위', '위쪽', '오른쪽 위'],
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
    thermalHot: (hot: number) =>
      hot > 0.75
        ? '새빨간 곳이 있어요! 뜨거운 물이 가까워요.'
        : hot > 0.35
          ? '한쪽이 조금 더 따뜻해요. 빨간 쪽이 더 가까워요.'
          : '전부 미지근해요. 누수는 멀리 있어요.',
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
      ['탐침봉', '쇠막대를 꽂아 아주 좁은 곳의 흙만 봐요. 삽질을 안 쓰지만 누수를 찾은 걸로 치진 않아요. 현장당 3번.'],
      ['추적 가스', '관에 넣은 가스가 새는 쪽을 화살표로 알려 줘요. 거리는 몰라요. 현장당 1번.'],
      ['청음기', '누수까지 거리를 소리로 (조용함 · 작게 · 또렷 · 크게). 방향은 몰라요. 현장당 2번.'],
      ['열화상', '원 안의 온도. 파랄수록 누수에 가까워요. 빗물은 차갑지 않아요. 현장당 1번.'],
      ['두더지', '현장을 돌아다니며 알아서 작은 구멍을 파요. 한 마리당 2번 (최대 6번), 삽질은 안 써요. 젖은 흙 근처를 좋아하고, 누수 근처에선 킁킁거려요.'],
    ],
    bigTitle: '목욕탕과 상가',
    big: '목욕탕은 바닥 전체가 타일(삽질 2번)이고, 온수관이라 열화상에서 누수 쪽이 빨개요. 배수구 자리는 타일이 없어요. 상가는 도로 밑 큰 관에서 가게 문마다 관이 갈라져요. 아스팔트는 삽질 2번, 인도는 1번이에요.',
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
  ad: {
    title: '삽질이 모자라요!',
    ask: (n: number) => `광고를 보면 삽질 ${n}번을 더 할 수 있어요. 한 판에 한 번.`,
    watch: '광고 보고 계속',
    giveUp: '그만할래요',
    playing: (sec: number) => `광고 자리 (준비 중) · ${sec}`,
    done: (n: number) => `삽질 ${n}번 추가! 마저 찾아봐요.`,
  },
  office: {
    title: '사무실',
    buy: '사무실 열기',
    buyDesc: '두더지 파견이 열려요. 다른 현장에 두더지를 보내 두면 시간이 지나 보수를 받아 와요.',
    owned: '두더지 누수공사 사무실',
    dispatch: '두더지 파견',
    free: (n: number) => `집에 있는 두더지 ${n}마리 (대장은 남아요)`,
    jobs: {
      check: '옆 동네 수도 점검',
      repair: '아파트 배관 수리',
      contract: '구청 하수도 공사',
    } as Record<string, string>,
    jobMeta: (moles: number, minutes: number) => `두더지 ${moles}마리 · ${minutes >= 60 ? `${minutes / 60}시간` : `${minutes}분`}`,
    send: '보내기',
    sent: '두더지들이 출발했어요!',
    working: '일하는 중',
    collect: '받기',
    collected: (n: number) => `파견 보수 ${n}코인!`,
    needMoles: '두더지 부족',
    needOffice: '사무실이 있어야 해요',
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
    bigTruck: { name: '새 탑차 트럭', desc: '장비 4칸 · 목욕탕, 상가 의뢰' },
  } as Record<string, { name: string; desc: string }>,

  equipment: {
    probe: { name: '탐침봉', desc: '쇠막대로 아주 좁은 곳의 흙만 확인 · 삽질 안 씀 · 현장당 3번' },
    listener: { name: '청음기', desc: '누수까지 거리를 소리로 · 현장당 2번' },
    gas: { name: '추적 가스 탐지기', desc: '누수가 있는 방향을 화살표로 · 거리는 몰라요 · 현장당 1번' },
    thermal: { name: '열화상 카메라', desc: '파랄수록 누수에 가까움 · 현장당 1번' },
  } as Record<string, { name: string; desc: string }>,

  style: {
    preview: '미리보기',
    whichMole: '누구를 꾸밀까요?',
    moleName: (i: number) => (i === 0 ? '대장' : `${i + 1}호`),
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
