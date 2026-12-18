// 흙 단계별 질감. 색만으로 구분하지 않도록 단계마다 무늬가 다르다.
// 0 갈라짐 / 1 드문 물기 점 / 2 촘촘한 물기 점 / 3 진흙 거품 / 4 물결 / 5 솟는 물줄기
// 돌려주는 값: 0 기본, 1 어두움, 2 밝음

export function hash2(x: number, y: number, s = 0): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

export function soilTone(stage: number, x: number, y: number, t: number): 0 | 1 | 2 {
  const h = hash2(x, y, 7);
  switch (stage) {
    case 0: {
      // 갈라진 마른 흙
      const crackA = mod(x + Math.floor(3 * Math.sin(y * 0.5)), 11) === 0;
      const crackB = mod(y + Math.floor(3 * Math.sin(x * 0.45)), 13) === 0;
      if ((crackA || crackB) && h < 0.75) return 1;
      return h > 0.94 ? 2 : 0;
    }
    case 1:
      // 드문드문 물기 점
      if (h < 0.07) return 1;
      return h > 0.9 ? 2 : 0;
    case 2:
      // 촘촘한 물기 점, 반짝임
      if (h < 0.2) return 1;
      return h > 0.84 && ((x + y) & 1) === 0 ? 2 : 0;
    case 3: {
      // 진흙 거품: 4×4 칸마다 거품이 올라왔다 꺼진다
      const cx = x >> 2;
      const cy = y >> 2;
      const ch = hash2(cx, cy, 3);
      if (ch < 0.45 && Math.sin(t * 2.2 + ch * 40) > -0.1) {
        const lx = x & 3;
        const ly = y & 3;
        if (lx === 1 && ly === 1) return 2;
        if ((lx === 2 && ly === 1) || (lx === 1 && ly === 2) || (lx === 2 && ly === 2)) return 1;
      }
      return h < 0.22 ? 1 : 0;
    }
    case 4: {
      // 물결
      const wave = mod(y * 2 + Math.floor(2 * Math.sin(x * 0.35 + t * 2.5)), 9) === 0;
      if (wave) return 2;
      return h < 0.08 ? 1 : 0;
    }
    default: {
      // 솟는 물줄기: 위로 올라가는 빛줄기 + 반짝임
      const col = hash2(x, 0, 11);
      if (col < 0.55 && mod(y + Math.floor(t * 18) + Math.floor(col * 40), 6) < 2) return 2;
      if (hash2(x, y, Math.floor(t * 6)) > 0.97) return 2;
      return h < 0.12 ? 1 : 0;
    }
  }
}

/** 안 판 마당. 0 기본, 1 어두움, 2 밝음, 3 자갈. 단서를 주지 않도록 현장과 무관한 무늬. */
export function coverTone(x: number, y: number): 0 | 1 | 2 | 3 {
  const h = hash2(x, y, 101);
  if (h > 0.994) return 3;
  // 풀잎: 세로로 짧게 이어지는 밝은 점
  if (hash2(x, y >> 1, 55) > 0.9) return 2;
  if (h < 0.16) return 1;
  return 0;
}
