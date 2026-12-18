# 두더지 누수공사 (가제)

기획은 [PLAN.md](PLAN.md). M1(탐지 한 판), M2(벌고 사는 재미)와 꾸미기·마이페이지가 들어가 있다.

## 실행

```bash
npm install
npm run dev      # http://localhost:5173  (같은 와이파이의 휴대폰은 터미널에 뜨는 Network 주소로)
npm test         # 자동 테스트 (시드 1,000개 검사 포함, 1분 남짓)
npm run build    # dist/ 에 배포용 파일
```

- 개발용 패널: 주소 뒤에 `?dev` → 오른쪽 위 DEV 버튼 (현장 숫자 바꾸기, 땅속 미리보기, 코인 +500)
- 저장은 브라우저 localStorage (`mole-leak-save-v1`). 마이 → "처음부터 다시 하기"로 지운다.

## 숫자와 문구 위치

| 무엇 | 파일 |
|---|---|
| [임시] 숫자: 흙 계산식, 배치, 삽 범위, 의뢰 난이도, 두더지, 장비, 보수, 가격, 의뢰 목록 | `src/config/game.ts` |
| 꾸미기 목록, 가격, 색 | `src/config/cosmetics.ts` |
| 흙·열화상·청음기 색 | `src/config/palette.ts` |
| 한국어 문구 | `src/text/ko.ts` |

## 구조

- `src/core/` 화면 없이 테스트하는 로직: 현장 생성, 삽질·장비 판정, 경제, 의뢰 목록, 저장
- `src/render/` 캔버스 그림: 현장, 이동수단·의상·삽, 자랑 카드
- `src/ui/` 화면: 현장 HUD, 의뢰·상점·꾸미기·마이, 장비 싣기, 규칙 설명, 개발용 패널
- Node 16에서 돌아가도록 Vite 4 / Vitest 0.34를 쓴다.
