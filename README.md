# 두더지 누수공사 (가제)

기획은 [PLAN.md](PLAN.md). 지금은 M1(탐지 한 판)까지 만들어져 있다.

## 실행

```bash
npm install
npm run dev      # http://localhost:5173  (같은 와이파이의 휴대폰은 터미널에 뜨는 Network 주소로)
npm test         # 자동 테스트 (시드 1,000개 검사, 1~2분)
npm run build    # dist/ 에 배포용 파일
```

- 개발용 패널: 주소 뒤에 `?dev` (예: `http://localhost:5173/?dev`) → 오른쪽 위 DEV 버튼
- [임시] 숫자: `src/config/game.ts`, 흙 색: `src/config/palette.ts`, 문구: `src/text/ko.ts`
- Node 16에서 돌아가도록 Vite 4 / Vitest 0.34를 쓴다.
