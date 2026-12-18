// 메인 화면 장면: 길을 달리는 이동수단과 뒤따르는 두더지들.
import type { VehicleId } from '../config/game';
import { drawHappyMole, drawShovel, drawVehicle, VEHICLE_SIZE } from './art';
import { px, rect, type Ctx } from './pixel';
import { hash2 } from './soil';

export const HOME_W = 160;
export const HOME_H = 104;

export interface HomeLook {
  vehicle: VehicleId;
  paint: string;
  deco: string;
  costume: string;
  shovel: string;
  /** 같이 다니는 두더지 수 (대장 포함). 0이면 아직 없음 */
  moles: number;
  /** 두더지마다 의상 (0번 = 대장) */
  costumes: string[];
  /** 사무실이 있으면 동네에 간판 달린 건물이 보인다 */
  office?: boolean;
  /** 벌어 온 코인이 쌓였는지 */
  hasCoins: boolean;
}

const ROAD_Y = 78;

function sky(ctx: Ctx): void {
  const bands = ['#8FD0F2', '#A3D9F4', '#B8E2F6', '#CBEAF7', '#DDF1F8'];
  const bh = Math.ceil(56 / bands.length);
  bands.forEach((c, i) => rect(ctx, 0, i * bh, HOME_W, bh, c));
  // 해
  rect(ctx, 16, 9, 10, 10, '#FFE9A0');
  rect(ctx, 15, 11, 12, 6, '#FFE9A0');
  rect(ctx, 18, 11, 6, 6, '#FFF6D0');
}

function cloud(ctx: Ctx, x: number, y: number, w: number): void {
  rect(ctx, x, y, w, 3, '#FFFFFF');
  rect(ctx, x + 3, y - 2, w - 7, 2, '#FFFFFF');
  rect(ctx, x + 1, y + 3, w - 2, 1, '#E4F2FA');
}

/** 멀리 보이는 동네 (천천히 흘러간다) */
function town(ctx: Ctx, off: number, office = false): void {
  const span = 220;
  for (let i = -1; i < 3; i++) {
    const bx = Math.floor(i * span - (off % span));
    // 언덕
    for (let x = 0; x < span; x++) {
      const hgt = 6 + Math.round(4 * Math.sin((x / span) * Math.PI * 2) + 2 * Math.sin((x / span) * Math.PI * 6));
      rect(ctx, bx + x, 56 - hgt, 1, hgt, '#9CC48A');
    }
    // 집들
    const houses: [number, number, number, string][] = [
      [14, 14, 11, '#E8C9A0'],
      [40, 24, 16, '#D9B8D9'],
      [92, 16, 12, office ? '#8A5A3A' : '#F2D28A'],
      [130, 30, 22, '#C9D6E8'],
      [176, 12, 10, '#EFB8A8'],
    ];
    for (const [hx, hw, hh, c] of houses) {
      const x0 = bx + hx;
      rect(ctx, x0, 56 - hh, hw, hh, c);
      rect(ctx, x0 - 1, 56 - hh - 2, hw + 2, 2, '#A85C4A');
      for (let wy = 56 - hh + 3; wy < 53; wy += 5) {
        for (let wx = x0 + 2; wx < x0 + hw - 2; wx += 5) rect(ctx, wx, wy, 2, 2, '#7FA7C9');
      }
    }
    if (office) {
      // 사무실 간판: 노란 판에 두더지 얼굴
      const sx = bx + 88;
      const sy = 56 - 12 - 9;
      rect(ctx, sx - 1, sy - 1, 26, 8, '#1A110B');
      rect(ctx, sx, sy, 24, 6, '#FFD23F');
      rect(ctx, sx + 2, sy + 1, 4, 4, '#7A5A48');
      px(ctx, sx + 3, sy + 3, '#F2A0A8');
      for (let k = 0; k < 4; k++) rect(ctx, sx + 8 + k * 4, sy + 2, 3, 2, '#5A3A22');
    }
  }
}

function grassAndRoad(ctx: Ctx, off: number): void {
  // 잔디 (앞쪽은 빨리 흐른다)
  for (let y = 56; y < ROAD_Y; y++) {
    for (let x = 0; x < HOME_W; x++) {
      const v = hash2(x + Math.floor(off), y, 9);
      ctx.fillStyle = v > 0.9 ? '#8DB85A' : v < 0.12 ? '#5C843A' : '#6F9A45';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // 울타리
  const fo = Math.floor(off) % 8;
  for (let x = -fo; x < HOME_W; x += 8) rect(ctx, x, 60, 2, 8, '#E8D6B4');
  rect(ctx, 0, 62, HOME_W, 1, '#C5AD84');
  rect(ctx, 0, 65, HOME_W, 1, '#C5AD84');
  // 길
  rect(ctx, 0, ROAD_Y, HOME_W, HOME_H - ROAD_Y, '#7A6A5C');
  rect(ctx, 0, ROAD_Y, HOME_W, 1, '#5E5046');
  for (let y = ROAD_Y + 1; y < HOME_H; y++) {
    for (let x = 0; x < HOME_W; x++) {
      if (hash2(x + Math.floor(off), y, 4) > 0.93) px(ctx, x, y, '#8C7C6E');
    }
  }
  const lo = Math.floor(off) % 20;
  for (let x = -lo; x < HOME_W; x += 20) rect(ctx, x, ROAD_Y + 15, 10, 1, '#E8DCC0');
  // 앞쪽 풀포기
  const to = Math.floor(off * 1.2) % 37;
  for (let x = -to; x < HOME_W; x += 37) {
    px(ctx, x, HOME_H - 2, '#6F9A45');
    px(ctx, x + 1, HOME_H - 3, '#6F9A45');
    px(ctx, x + 2, HOME_H - 2, '#6F9A45');
  }
}

/** 손수레는 손잡이가 왼쪽에 오도록 뒤집어 그린다 (오른쪽으로 간다) */
function vehicleFacingRight(ctx: Ctx, look: HomeLook, x: number, y: number): void {
  if (look.vehicle !== 'cart') {
    drawVehicle(ctx, look.vehicle, x, y, look.paint, look.deco);
    return;
  }
  const s = VEHICLE_SIZE.cart;
  ctx.save();
  ctx.translate(x + s.w, y);
  ctx.scale(-1, 1);
  drawVehicle(ctx, 'cart', 0, 0, look.paint, look.deco);
  ctx.restore();
}

function coinBag(ctx: Ctx, x: number, y: number): void {
  rect(ctx, x + 1, y, 3, 1, '#9A6B1F');
  rect(ctx, x, y + 1, 5, 4, '#E0A92A');
  rect(ctx, x + 1, y + 2, 3, 2, '#FFD23F');
  px(ctx, x + 2, y + 2, '#FFF6C8');
}

/** t: 초 */
export function drawHome(ctx: Ctx, look: HomeLook, t: number): void {
  const speed = 18; // 픽셀/초
  const off = t * speed;
  sky(ctx);
  const c1 = HOME_W + 20 - ((t * 3) % (HOME_W + 40));
  const c2 = HOME_W + 20 - ((t * 2 + 90) % (HOME_W + 40));
  cloud(ctx, Math.floor(c1), 14, 18);
  cloud(ctx, Math.floor(c2), 26, 13);
  town(ctx, off * 0.25, !!look.office);
  grassAndRoad(ctx, off);

  const vs = VEHICLE_SIZE[look.vehicle];
  const vx = Math.floor(HOME_W / 2 - vs.w / 2 + 18);
  const bounce = Math.floor(t * 8) % 2;
  const baseY = ROAD_Y + 14;
  const vy = baseY - vs.h - bounce;

  // 먼지
  for (let i = 0; i < 3; i++) {
    const p = (t * 2 + i / 3) % 1;
    const dx = Math.floor(vx - 2 - p * 14);
    const dy = Math.floor(baseY - 3 - p * 4);
    const c = p < 0.5 ? '#C9B9A6' : '#B0A090';
    rect(ctx, dx, dy, 2 + Math.floor(p * 2), 2, c);
  }

  // 뒤따르는 두더지들 (대장 제외): 뒷줄, 앞줄 번갈아
  const followers = Math.max(0, Math.min(look.moles - 1, 7));
  const behindX = vx - (look.vehicle === 'cart' ? 14 : 4);
  for (let i = followers - 1; i >= 0; i--) {
    // 4마리까지는 한 줄, 그 뒤로는 뒷줄(풀밭 쪽)
    const row = i < 4 ? 0 : 1;
    const col = i < 4 ? i : i - 4;
    const mx = behindX - 14 - col * 14 - row * 7;
    const hop = Math.floor(t * 6 + i * 1.7) % 2;
    const my = baseY - 10 - row * 9 - hop;
    if (look.hasCoins && i % 2 === 0) coinBag(ctx, mx + 3, my - 6);
    else drawShovel(ctx, mx + 9, my - 5, look.shovel);
    drawHappyMole(ctx, mx, my, look.costumes[i + 1] ?? 'costume.none');
  }

  vehicleFacingRight(ctx, look, vx, vy);

  // 대장 두더지: 손수레는 뒤에서 밀고, 자전거·트럭은 올라탄다
  if (look.moles > 0) {
    const hop = Math.floor(t * 6) % 2;
    if (look.vehicle === 'cart') {
      drawHappyMole(ctx, vx - 12, baseY - 10 - hop, look.costume);
    } else if (look.vehicle === 'bike') {
      drawHappyMole(ctx, vx + 10, vy - 4, look.costume);
    } else {
      drawHappyMole(ctx, vx + 10, vy + 1, look.costume);
    }
  }
}
