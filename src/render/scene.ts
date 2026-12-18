import { COVER_COLORS, RIM_COLOR, RIM_REVEAL_COLOR, SOIL_COLORS } from '../config/palette';
import type { Session } from '../core/session';
import { coverTone, soilTone } from './soil';
import { drawSprite, FOUNTAIN, MISSED, MOLE, RAIN, spriteSize } from './sprites';

function pack(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  // ImageData는 RGBA 바이트 순서. 리틀엔디언 Uint32로는 ABGR.
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
}

export interface MoleShow {
  x: number;
  y: number;
  start: number;
  duration: number;
}

export interface SceneState {
  session: Session;
  /** 개발용: 땅속 전부 보기 */
  xray: boolean;
  /** 끝난 시각(초). 이때부터 마지막 삽질 자리에서 땅속이 퍼지며 열린다 */
  endAt: number | null;
  revealSpeed: number;
  mole: MoleShow | null;
}

export class FieldRenderer {
  private ctx: CanvasRenderingContext2D;
  private img: ImageData;
  private buf: Uint32Array;
  private soil = SOIL_COLORS.map((c) => c.map(pack));
  private cover = COVER_COLORS.map(pack);
  private rim = pack(RIM_COLOR);
  private rimReveal = pack(RIM_REVEAL_COLOR);
  private coverCache: Uint8Array;
  private particles: Particle[] = [];
  private lastT = 0;

  constructor(canvas: HTMLCanvasElement, private width: number, private height: number) {
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas 2d not supported');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;
    this.img = ctx.createImageData(width, height);
    this.buf = new Uint32Array(this.img.data.buffer);
    this.coverCache = new Uint8Array(width * height);
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) this.coverCache[y * width + x] = coverTone(x, y);
  }

  clearEffects(): void {
    this.particles = [];
  }

  /** 삽질할 때 흙이 튄다 */
  spawnDirt(x: number, y: number, stage: number): void {
    const colors = [...COVER_COLORS.slice(0, 3), SOIL_COLORS[Math.min(stage, 3)][0]];
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * (1.1 + Math.random() * 0.8);
      const sp = 30 + Math.random() * 50;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0,
        max: 0.35 + Math.random() * 0.25,
        color: colors[i % colors.length],
      });
    }
  }

  /** 누수를 찾으면 물이 솟는다 */
  spawnWater(x: number, y: number): void {
    for (let i = 0; i < 28; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 4,
        y,
        vx: (Math.random() - 0.5) * 40,
        vy: -60 - Math.random() * 60,
        life: 0,
        max: 0.6 + Math.random() * 0.6,
        color: i % 3 === 0 ? '#E8F8FF' : '#4FB0E0',
      });
    }
  }

  render(st: SceneState, t: number): void {
    const dt = Math.min(0.05, Math.max(0, t - this.lastT));
    this.lastT = t;
    const s = st.session;
    const { width: W, height: H, buf } = this;
    const stages = s.field.stages;
    const revealed = s.revealed;
    const ended = st.endAt !== null;
    const last = s.digs[s.digs.length - 1];
    const ox = last ? last.x : W / 2;
    const oy = last ? last.y : H / 2;
    const revealR = ended ? (t - (st.endAt as number)) * st.revealSpeed : -1;
    const revealR2 = revealR * revealR;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const dug = revealed[i] === 1;
        let show = dug || st.xray;
        if (!show && ended) {
          const dx = x - ox;
          const dy = y - oy;
          show = dx * dx + dy * dy <= revealR2;
        }
        if (show) {
          const stage = stages[i];
          buf[i] = this.soil[stage][soilTone(stage, x, y, t)];
          if (dug && this.isRim(revealed, x, y)) {
            buf[i] = ended ? (((x + y) & 1) === 0 ? this.rimReveal : buf[i]) : this.rim;
          }
        } else {
          buf[i] = this.cover[this.coverCache[i]];
        }
      }
    }
    this.ctx.putImageData(this.img, 0, 0);

    // 찾은 누수
    const frame = FOUNTAIN[Math.floor(t * 4) % 2];
    s.field.leaks.forEach((l, i) => {
      if (s.found[i]) this.drawCentered(frame, l.x, l.y - 2);
    });

    // 끝났거나 개발용 미리보기면 정답 표시
    if (ended || st.xray) {
      const shown = (p: { x: number; y: number }) =>
        st.xray || Math.hypot(p.x - ox, p.y - oy) <= revealR;
      s.field.rains.forEach((r) => shown(r) && this.drawCentered(RAIN, r.x, r.y));
      s.field.leaks.forEach((l, i) => {
        if (!s.found[i] && shown(l)) this.drawCentered(MISSED, l.x, l.y);
      });
    }

    if (st.mole) this.drawMole(st.mole, t);
    this.drawParticles(dt);
  }

  private isRim(revealed: Uint8Array, x: number, y: number): boolean {
    const W = this.width;
    const i = y * W + x;
    return (
      (x > 0 && !revealed[i - 1]) ||
      (x < W - 1 && !revealed[i + 1]) ||
      (y > 0 && !revealed[i - W]) ||
      (y < this.height - 1 && !revealed[i + W])
    );
  }

  private drawCentered(sp: Parameters<typeof drawSprite>[1], x: number, y: number): void {
    const { w, h } = spriteSize(sp);
    drawSprite(this.ctx, sp, x - Math.floor(w / 2), y - Math.floor(h / 2));
  }

  private drawMole(m: MoleShow, t: number): void {
    const e = t - m.start;
    if (e < 0 || e > m.duration) return;
    const { w, h } = spriteSize(MOLE);
    // 구덩이에서 쏙 올라왔다가, 끝날 때 다시 쏙 들어간다
    const up = Math.min(1, e / 0.18) * Math.min(1, (m.duration - e) / 0.25);
    const bob = e > 0.18 ? Math.round(Math.sin(e * 6) * 0.6) : 0;
    const baseY = m.y + 3;
    const top = baseY - Math.round(h * up) + bob;
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.rect(0, 0, this.width, baseY);
    this.ctx.clip();
    drawSprite(this.ctx, MOLE, m.x - Math.floor(w / 2), top);
    this.ctx.restore();
    // 졸린 z
    if (up >= 1 && Math.floor(e * 2) % 2 === 0) {
      this.ctx.fillStyle = '#FFFFFF';
      const zx = m.x + 6;
      const zy = top - 3;
      this.ctx.fillRect(zx, zy, 3, 1);
      this.ctx.fillRect(zx + 1, zy + 1, 1, 1);
      this.ctx.fillRect(zx, zy + 2, 3, 1);
    }
  }

  private drawParticles(dt: number): void {
    const ctx = this.ctx;
    this.particles = this.particles.filter((p) => {
      p.life += dt;
      p.vy += 160 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life >= p.max) return false;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      return true;
    });
  }
}

/** HUD용 작은 두더지 그림 */
export function drawMoleIcon(canvas: HTMLCanvasElement): void {
  const { w, h } = spriteSize(MOLE);
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) drawSprite(ctx, MOLE, 0, 0);
}
