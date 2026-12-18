// 흙 단계 색. PLAN.md 4.3 표. [기본, 어두움, 밝음]
export const SOIL_COLORS: [string, string, string][] = [
  ['#C99C66', '#B98B56', '#DDB680'], // 0 마른 흙
  ['#A87A50', '#9A6D45', '#B5875C'], // 1 눅눅한 흙
  ['#80563A', '#744C32', '#8E6345'], // 2 젖은 흙
  ['#573A2B', '#4B3124', '#6B4A38'], // 3 질척한 진흙
  ['#3A739E', '#336891', '#5C9AC4'], // 4 물웅덩이
  ['#4FB0E0', '#3F9DD0', '#C8EEFF'], // 5 솟는 물
];

/** 아직 안 판 땅(마당 잔디) [기본, 어두움, 밝음, 자갈] */
export const COVER_COLORS = ['#6F9A45', '#5C843A', '#86B055', '#B8A890'];

/** 판 구덩이 테두리 */
export const RIM_COLOR = '#3B2A1C';
/** 결과 화면에서 내가 판 자리 표시 */
export const RIM_REVEAL_COLOR = '#FFF6D8';

/** 열화상 색. 앞쪽이 따뜻함(누수에서 멂), 뒤쪽이 차가움(누수에 가까움) */
export const THERMAL_COLORS = ['#C8402E', '#E8802E', '#E8C547', '#5FB0D8', '#2C5FA8'];

/** 청음기 소리 세기 0(조용) ~ 3(큼) 표시 색 */
export const LISTENER_COLORS = ['#D9E2E8', '#FFE08A', '#FFA347', '#FF5A4A'];

/** 빌라 벽 [벽돌, 줄눈, 지붕] */
export const WALL_COLORS = ['#C9B8A6', '#9C8A78', '#8A4B3A'];
/** 보도블록 [기본, 줄눈, 밝음] */
export const PAVED_COLORS = ['#B8B0A4', '#8E867A', '#CCC4B8'];
/** 결과 화면에서 보여 주는 수도관 */
export const PIPE_COLOR = '#DDF2FF';
