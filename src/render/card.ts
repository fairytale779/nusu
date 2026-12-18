// 마이페이지 대표 그림, 트럭 연출, 자랑 카드.
import type { VehicleId } from '../config/game';
import { drawHappyMole, drawVehicle, VEHICLE_SIZE } from './art';
import { rect, type Ctx } from './pixel';
import { hash2 } from './soil';

export interface LookFull {
  vehicle: VehicleId;
  paint: string;
  deco: string;
  costume: string;
  moles: number;
  /** 두더지마다 의상 (0번 = 대장). 없으면 대장만 꾸밈 */
  costumes?: string[];
}

/** 하늘 + 마당 + 이동수단 + 그 앞에 선 두더지 */
export function drawGarage(ctx: Ctx, w: number, h: number, look: LookFull, t = 0): void {
  const ground = Math.floor(h * 0.68);
  // 하늘 띠
  const sky = ['#9ED8F5', '#B5E2F7', '#CBEBF8', '#E0F3FA'];
  for (let i = 0; i < sky.length; i++) {
    rect(ctx, 0, Math.floor((ground * i) / sky.length), w, Math.ceil(ground / sky.length) + 1, sky[i]);
  }
  // 구름
  const cx = Math.floor((t * 4) % (w + 30)) - 20;
  rect(ctx, cx, 8, 14, 3, '#FFFFFF');
  rect(ctx, cx + 3, 6, 7, 2, '#FFFFFF');
  rect(ctx, w - 40, 14, 12, 3, '#FFFFFF');
  rect(ctx, w - 37, 12, 6, 2, '#FFFFFF');
  // 울타리
  for (let x = 2; x < w; x += 7) rect(ctx, x, ground - 9, 2, 9, '#E8D6B4');
  rect(ctx, 0, ground - 7, w, 1, '#C5AD84');
  rect(ctx, 0, ground - 3, w, 1, '#C5AD84');
  // 잔디
  for (let y = ground; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = hash2(x, y, 9);
      ctx.fillStyle = v > 0.88 ? '#86B055' : v < 0.15 ? '#5C843A' : '#6F9A45';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // 이동수단
  const vs = VEHICLE_SIZE[look.vehicle];
  const vx = Math.floor(w / 2 - vs.w / 2 + 6);
  const vy = ground + 6 - vs.h;
  drawVehicle(ctx, look.vehicle, vx, vy, look.paint, look.deco);
  // 대장 두더지 + 동료들
  const hop = Math.floor(t * 3) % 2;
  drawHappyMole(ctx, vx - 12, ground - 2 - hop, look.costume);
  for (let i = 1; i < Math.min(look.moles, 4); i++) {
    drawHappyMole(ctx, vx + vs.w - 4 + (i - 1) * 9, ground + 2 + (i % 2), look.costumes?.[i] ?? 'costume.none');
  }
}

export interface CardText {
  company: string;
  title: string;
  lines: string[];
  footer: string;
}

/** 자랑 카드 이미지 (540×720). 그림은 픽셀로 그려 3배 확대, 글자는 큰 해상도로 쓴다. */
export async function makeShareCard(look: LookFull, text: CardText): Promise<HTMLCanvasElement> {

  const PW = 104;
  const PH = 70;
  const small = document.createElement('canvas');
  small.width = PW;
  small.height = PH;
  const sctx = small.getContext('2d') as Ctx;
  drawGarage(sctx, PW, PH, look, 1);

  const card = document.createElement('canvas');
  card.width = 540;
  card.height = 720;
  const ctx = card.getContext('2d') as Ctx;
  ctx.imageSmoothingEnabled = false;

  try {
    await Promise.all([
      document.fonts.load('bold 33px Galmuri11'),
      document.fonts.load('22px Galmuri11'),
    ]);
  } catch {
    // 글꼴이 없어도 카드는 만든다
  }

  ctx.fillStyle = '#2B1D14';
  ctx.fillRect(0, 0, card.width, card.height);
  ctx.fillStyle = '#5A3F2C';
  ctx.fillRect(9, 9, card.width - 18, card.height - 18);
  ctx.fillStyle = '#FBEED5';
  ctx.fillRect(15, 15, card.width - 30, card.height - 30);

  // 회사 이름
  ctx.fillStyle = '#2A1E16';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 33px Galmuri11, sans-serif';
  ctx.fillText(text.company, card.width / 2, 52);

  // 그림
  const top = 84;
  ctx.drawImage(small, 30, top, card.width - 60, ((card.width - 60) * PH) / PW);
  const picBottom = top + ((card.width - 60) * PH) / PW;
  ctx.strokeStyle = '#2A1E16';
  ctx.lineWidth = 6;
  ctx.strokeRect(27, top - 3, card.width - 54, picBottom - top + 6);

  // 글
  ctx.fillStyle = '#1E6AA0';
  ctx.font = 'bold 33px Galmuri11, sans-serif';
  ctx.fillText(text.title, card.width / 2, picBottom + 48);
  ctx.fillStyle = '#2A1E16';
  ctx.font = '22px Galmuri11, sans-serif';
  text.lines.forEach((l, i) => ctx.fillText(l, card.width / 2, picBottom + 96 + i * 34));
  ctx.fillStyle = '#9A6D45';
  ctx.fillText(text.footer, card.width / 2, card.height - 40);
  return card;
}
