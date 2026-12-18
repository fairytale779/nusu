import {
  COVER_COLORS,
  LISTENER_COLORS,
  PAVED_COLORS,
  PIPE_COLOR,
  WALL_COLORS,
  RIM_COLOR,
  RIM_REVEAL_COLOR,
  SOIL_COLORS,
  THERMAL_COLORS,
} from '../config/palette';
import type { CrewMole } from '../core/crew';
import type { BathSite, ShopSite, Site, VillaSite } from '../core/field';
import type { Session } from '../core/session';
import { drawMole, drawShovel } from './art';
import { drawCat, drawLaundry, drawProp } from './props';
import { box, dottedRing, px, rect } from './pixel';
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

type Shape = 'dot' | 'star' | 'heart' | 'ring';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  shape: Shape;
  gravity: number;
}

export interface MoleShow {
  x: number;
  y: number;
  start: number;
  duration: number;
  /** 이 두더지의 의상 (없으면 대장 의상) */
  costume?: string;
}

export interface Look {
  costume: string;
  shovel: string;
  effect: string;
}

export interface SceneState {
  session: Session;
  /** 개발용: 땅속 전부 보기 */
  xray: boolean;
  /** 끝난 시각(초). 이때부터 마지막 삽질 자리에서 땅속이 퍼지며 열린다 */
  endAt: number | null;
  revealSpeed: number;
  mole: MoleShow | null;
  /** 돌아다니는 두더지들 */
  crew?: CrewMole[];
  look: Look;
}

const BAYER = [0, 0.5, 0.75, 0.25];

/** 작은 두더지 머리 위에 보이는 의상 색 */
const HAT_COLORS: Record<string, string> = {
  'costume.helmet': '#FFD23F',
  'costume.straw': '#E8C66A',
  'costume.ribbon': '#FF7FB0',
  'costume.sunglasses': '#111111',
  'costume.scarf': '#E0483E',
};

export class FieldRenderer {
  private ctx: CanvasRenderingContext2D;
  private img: ImageData;
  private buf: Uint32Array;
  private soil = SOIL_COLORS.map((c) => c.map(pack));
  private cover = COVER_COLORS.map(pack);
  private thermal = THERMAL_COLORS.map(pack);
  private wall = WALL_COLORS.map(pack);
  private tileC = ['#E8F2F4', '#9FB8C0', '#D8EAEE'].map(pack);
  private asphaltC = ['#55524E', '#4A4744', '#6E6A64'].map(pack);
  private boilerC = ['#7D7468', '#6A6258'].map(pack);
  private bed = ['#5A3A22', '#4F8A3A', '#3E7030', '#FF7FB0', '#FFE08A'].map(pack);
  private pavedC = PAVED_COLORS.map(pack);
  private rim = pack(RIM_COLOR);
  private rimReveal = pack(RIM_REVEAL_COLOR);
  private coverCache: Uint8Array;
  private particles: Particle[] = [];
  private swings: { x: number; y: number; start: number }[] = [];
  private pings: { x: number; y: number; r: number; level: number; start: number }[] = [];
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
    this.swings = [];
    this.pings = [];
  }

  /** 삽이 푹 꽂히는 모습 */
  swing(x: number, y: number, t: number): void {
    this.swings.push({ x, y, start: t });
  }

  /** 청음기 소리 퍼짐 */
  ping(x: number, y: number, r: number, level: number, t: number): void {
    this.pings.push({ x, y, r, level, start: t });
  }

  /** 삽질할 때 튀는 것. 발굴 이펙트에 따라 다르다. */
  spawnDig(x: number, y: number, stage: number, effect: string): void {
    const add = (n: number, colors: string[], shape: Shape, speed: number, gravity: number) => {
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (1.1 + Math.random() * 0.8);
        const sp = speed * (0.6 + Math.random() * 0.8);
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0,
          max: 0.4 + Math.random() * 0.35,
          color: colors[i % colors.length],
          shape,
          gravity,
        });
      }
    };
    // 흙은 언제나 조금 튄다
    add(8, [...COVER_COLORS.slice(0, 3), SOIL_COLORS[Math.min(stage, 3)][0]], 'dot', 55, 160);
    if (effect === 'effect.sparkle') add(7, ['#FFE08A', '#FFFFFF', '#FFF6C8'], 'star', 45, 40);
    if (effect === 'effect.heart') add(6, ['#FF7FB0', '#FF9EC4', '#E8508A'], 'heart', 40, 20);
    if (effect === 'effect.bubble') add(7, ['#C8EEFF', '#7FD4FF', '#FFFFFF'], 'ring', 35, -30);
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
        shape: 'dot',
        gravity: 160,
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
    const therm = s.thermal;
    const ended = st.endAt !== null;
    const last = s.digs[s.digs.length - 1];
    const ox = last ? last.x : W / 2;
    const oy = last ? last.y : H / 2;
    const revealR = ended ? (t - (st.endAt as number)) * st.revealSpeed : -1;
    const revealR2 = revealR * revealR;
    const tn = this.thermal.length - 1;
    const site = s.field.site;
    const yard = s.field.yard;
    const hotLeak = site?.kind === 'bath';

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (site?.blocked[i]) {
          buf[i] = site.kind === 'bath' ? this.boilerPixel(x, y) : this.wallPixel(x, y);
          continue;
        }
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
        } else if (therm[i] > 0) {
          // 열화상으로 본 자리: 5단계 색 사이를 디더링
          const v = ((therm[i] - 1) / 254) * tn;
          const lo = Math.floor(v);
          const step = v - lo > BAYER[(x & 1) + ((y & 1) << 1)] ? 1 : 0;
          const ti = Math.min(tn, lo + step);
          // 목욕탕은 온수관: 가까울수록 빨갛다
          buf[i] = this.thermal[hotLeak ? tn - ti : ti];
        } else if (site?.paved[i]) {
          buf[i] = site.kind === 'bath' ? this.tilePixel(x, y) : site.kind === 'shops' ? this.asphaltPixel(x, y) : this.pavedPixel(x, y);
        } else if (site?.kind === 'shops') {
          buf[i] = this.pavedPixel(x, y);
        } else if (yard?.costly[i]) {
          buf[i] = this.bedPixel(x, y);
        } else {
          buf[i] = this.cover[this.coverCache[i]];
        }
      }
    }
    this.ctx.putImageData(this.img, 0, 0);

    if (site) this.drawSiteProps(site, ended || st.xray, t);
    if (yard) {
      for (const pr of yard.props) drawProp(this.ctx, pr, revealed, W);
      drawLaundry(this.ctx, yard.props, t);
    }
    // 탐침봉 자국
    for (const pr of s.probes) this.drawProbeMark(pr.x, pr.y);
    // 가스 화살표
    for (const g of s.gases) this.drawGasArrow(g.x, g.y, g.dir, s.cfg.gasArrow, t);

    // 청음기 자국
    for (const l of s.listens) this.drawListenMark(l.x, l.y, l.level, s.cfg.listenerRadius);
    this.drawPings(t);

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

    // 고양이는 맨 위 (판 자리에도 앉는다)
    if (st.crew) for (const m of st.crew) this.drawCrewMole(m, t);
    s.cats.forEach((c, i) => drawCat(this.ctx, c.x, c.y, t, i));
    this.drawSwings(t, st.look.shovel);
    if (st.mole) this.drawMoleShow(st.mole, t, st.mole.costume ?? st.look.costume);
    this.drawParticles(dt);
  }

  /** 작은 두더지 (7×6). 걸을 땐 통통, 팔 땐 흙을 튀기며 들썩인다 */
  private drawCrewMole(m: CrewMole, t: number): void {
    const ctx = this.ctx;
    const x = Math.round(m.x);
    const y = Math.round(m.y);
    const walking = m.state === 'walk';
    const digging = m.state === 'dig';
    const bob = walking ? Math.floor(t * 8) % 2 : digging ? Math.floor(t * 12) % 2 : 0;
    const hat = HAT_COLORS[m.costume];
    const rows = [
      '..KKK..',
      '.KBBBK.',
      'KBEBEBK',
      'KBBPBBK',
      '.KBBBK.',
      walking && Math.floor(t * 8) % 2 ? 'K.....K' : '.K...K.',
    ];
    const ox = x - 3;
    const oy = y - 6 - bob;
    // 그림자
    rect(ctx, x - 3, y, 7, 1, 'rgba(0,0,0,0.25)');
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < 7; c++) {
        const ch = rows[r][m.face === 1 ? c : 6 - c];
        if (ch === '.') continue;
        ctx.fillStyle = ch === 'K' ? '#1A110B' : ch === 'B' ? '#7A5A48' : ch === 'P' ? '#F2A0A8' : '#FFFFFF';
        ctx.fillRect(ox + c, oy + r, 1, 1);
      }
    }
    if (hat) rect(ctx, ox + 2, oy - 1, 3, 1, hat);
    if (digging) {
      // 튀는 흙
      const k = Math.floor(t * 10) % 3;
      px(ctx, x - 4 + k, y - 2 - k, '#7A5230');
      px(ctx, x + 4 - k, y - 1 - k, '#7A5230');
    }
  }

  private bedPixel(x: number, y: number): number {
    // 꽃밭·텃밭: 진한 흙 위에 줄지어 난 잎과 꽃
    const row = y % 5;
    if (row === 0) return this.bed[0];
    const v = (x * 13 + y * 7) % 11;
    if (row === 2 && v < 2) return this.bed[3];
    if (row === 2 && v < 4) return this.bed[4];
    return v < 6 ? this.bed[1] : this.bed[2];
  }

  private drawProbeMark(x: number, y: number): void {
    const ctx = this.ctx;
    rect(ctx, x, y - 7, 1, 6, '#C8D0D8');
    rect(ctx, x - 2, y - 8, 5, 2, '#E0A92A');
    rect(ctx, x - 2, y - 9, 5, 1, '#1A110B');
  }

  private drawGasArrow(x: number, y: number, dir: number, len: number, t: number): void {
    const ctx = this.ctx;
    const a = (dir * Math.PI) / 4;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const pulse = Math.floor(t * 4) % 2;
    // 통
    box(ctx, x - 2, y - 2, 5, 5, '#6FBF73', '#1A110B');
    for (let k = 4; k <= len + pulse; k++) {
      const px0 = Math.round(x + dx * k);
      const py0 = Math.round(y + dy * k);
      rect(ctx, px0, py0, 1, 1, '#1A110B');
      rect(ctx, px0 + 1, py0, 1, 1, '#E0483E');
    }
    // 화살촉
    const tx = x + dx * (len + pulse + 1);
    const ty = y + dy * (len + pulse + 1);
    for (const side of [-1, 1]) {
      const b = a + Math.PI + side * 0.6;
      for (let k = 0; k <= 3; k++) {
        px(ctx, Math.round(tx + Math.cos(b) * k), Math.round(ty + Math.sin(b) * k), '#E0483E');
      }
    }
  }

  private tilePixel(x: number, y: number): number {
    if (x % 8 === 0 || y % 8 === 0) return this.tileC[1];
    return (x + y) % 16 < 8 ? this.tileC[0] : this.tileC[2];
  }

  private asphaltPixel(x: number, y: number): number {
    const v = (x * 31 + y * 17) % 23;
    return v === 0 ? this.asphaltC[2] : v < 3 ? this.asphaltC[1] : this.asphaltC[0];
  }

  private boilerPixel(x: number, y: number): number {
    return (x + y) % 6 === 0 ? this.boilerC[1] : this.boilerC[0];
  }

  private drawSiteProps(site: Site, showPipe: boolean, t: number): void {
    if (site.kind === 'villa') this.drawVillaProps(site, showPipe);
    else if (site.kind === 'bath') this.drawBathProps(site, t);
    else this.drawShopProps(site, showPipe);
  }

  private drawBathProps(site: BathSite, t: number): void {
    const ctx = this.ctx;
    const b = site.boiler;
    // 보일러실 테두리, 문, 보일러 통, 김
    rect(ctx, b.x, b.y + b.h, b.w, 1, '#1A110B');
    rect(ctx, b.x === 0 ? b.x + b.w : b.x - 1, b.y, 1, b.h + 1, '#1A110B');
    box(ctx, b.x + 6, b.y + 6, 12, 18, '#C8402E', '#1A110B');
    rect(ctx, b.x + 8, b.y + 9, 8, 2, '#FFE08A');
    box(ctx, b.x + 24, b.y + 12, 10, b.h - 12, '#8E867A', '#1A110B');
    const puff = Math.floor(t * 2) % 3;
    for (let k = 0; k < 3; k++) px(ctx, b.x + 12 + ((k + puff) % 2), b.y + 4 - k, '#FFFFFF');
    // 배수구
    for (const d of site.drains) {
      box(ctx, d.x - 3, d.y - 3, 7, 7, '#B8B0A4', '#5A5048');
      for (let k = -2; k <= 2; k += 2) rect(ctx, d.x + k, d.y - 2, 1, 5, '#5A5048');
    }
  }

  private drawShopProps(site: ShopSite, showPipe: boolean): void {
    const ctx = this.ctx;
    const H = site.buildingHeight;
    const n = site.doors.length;
    const w = Math.floor(this.width / n);
    const signs = ['#E0483E', '#4FB0E0', '#6FBF73', '#E0A92A'];
    for (let i = 0; i < n; i++) {
      const x0 = i * w;
      rect(ctx, x0, 0, w, H, i % 2 ? '#E8D6B4' : '#D9C5A0');
      rect(ctx, x0, 0, 1, H, '#1A110B');
      // 간판과 차양
      box(ctx, x0 + 3, 3, w - 6, 7, signs[i % signs.length], '#1A110B');
      rect(ctx, x0 + 6, 5, w - 12, 1, '#FFFFFF');
      for (let k = 0; k < w; k += 4) rect(ctx, x0 + k, 12, 2, 3, signs[i % signs.length]);
      rect(ctx, x0, 15, w, 1, '#1A110B');
      // 유리창
      box(ctx, x0 + 3, 17, 12, 10, '#BFE6FF', '#1A110B');
      px(ctx, x0 + 5, 19, '#FFFFFF');
      // 문
      const dx = site.doors[i];
      box(ctx, dx - 4, H - 13, 9, 13, '#8A5A3A', '#1A110B');
      px(ctx, dx + 2, H - 7, '#FFE08A');
    }
    rect(ctx, 0, H - 1, this.width, 1, '#5A4636');
    // 인도 끝 연석
    rect(ctx, 0, site.sidewalkBottom - 1, this.width, 1, '#8E867A');
    // 차선
    for (let x = 4; x < this.width; x += 16) rect(ctx, x, site.sidewalkBottom + 40, 8, 1, '#E8DCC0');
    if (showPipe) {
      for (const pp of site.pipes) {
        for (let i = 0; i < pp.length - 1; i++) {
          const a = pp[i];
          const b = pp[i + 1];
          const len = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
          for (let k = 0; k <= len; k += 2) {
            px(ctx, Math.round(a.x + ((b.x - a.x) * k) / len), Math.round(a.y + ((b.y - a.y) * k) / len), PIPE_COLOR);
          }
        }
      }
    }
    // 주차된 차
    const carColors = ['#4F7EC0', '#E8E8E0', '#C8402E'];
    site.cars.forEach((c, i) => {
      const col = carColors[i % carColors.length];
      box(ctx, c.x, c.y + 2, c.w, c.h - 4, col, '#1A110B');
      box(ctx, c.x + 6, c.y, c.w - 12, c.h, col, '#1A110B');
      rect(ctx, c.x + 8, c.y + 2, c.w - 16, 3, '#BFE6FF');
      rect(ctx, c.x + 8, c.y + c.h - 5, c.w - 16, 3, '#BFE6FF');
      rect(ctx, c.x + 2, c.y + 1, 3, 2, '#1A110B');
      rect(ctx, c.x + c.w - 5, c.y + 1, 3, 2, '#1A110B');
      rect(ctx, c.x + 2, c.y + c.h - 3, 3, 2, '#1A110B');
      rect(ctx, c.x + c.w - 5, c.y + c.h - 3, 3, 2, '#1A110B');
    });
  }

  private wallPixel(x: number, y: number): number {
    if (y < 4) return this.wall[2];
    const row = Math.floor((y - 4) / 5);
    if ((y - 4) % 5 === 4) return this.wall[1];
    if ((x + (row % 2) * 5) % 10 === 0) return this.wall[1];
    return this.wall[0];
  }

  private pavedPixel(x: number, y: number): number {
    if (x % 6 === 0 || y % 6 === 0) return this.pavedC[1];
    return ((x * 7 + y * 13) % 17) === 0 ? this.pavedC[2] : this.pavedC[0];
  }

  /** 빌라: 창문, 입구, 계량기. 끝나면 수도관도 보여 준다 */
  private drawVillaProps(site: VillaSite, showPipe: boolean): void {
    const ctx = this.ctx;
    const H = site.buildingHeight;
    for (let x = 8; x < this.width - 8; x += 26) {
      if (Math.abs(x + 5 - site.entrance.x) < 16) continue;
      box(ctx, x, 8, 11, 10, '#BFE6FF', '#5A4636');
      rect(ctx, x + 5, 9, 1, 8, '#5A4636');
      px(ctx, x + 2, 10, '#FFFFFF');
    }
    const ex = site.entrance.x;
    box(ctx, ex - 6, H - 15, 13, 15, '#8A5A3A', '#3B2A1C');
    rect(ctx, ex, H - 14, 1, 14, '#3B2A1C');
    px(ctx, ex - 2, H - 8, '#FFE08A');
    px(ctx, ex + 2, H - 8, '#FFE08A');
    rect(ctx, 0, H - 1, this.width, 1, '#5A4636');
    if (showPipe) {
      for (let i = 0; i < site.pipe.length - 1; i++) {
        const a = site.pipe[i];
        const b = site.pipe[i + 1];
        const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
        for (let k = 0; k <= n; k += 2) {
          px(ctx, Math.round(a.x + ((b.x - a.x) * k) / n), Math.round(a.y + ((b.y - a.y) * k) / n), PIPE_COLOR);
        }
      }
    }
    // 계량기
    const m = site.meter;
    box(ctx, m.x - 4, m.y - 3, 9, 7, '#5C7EA0', '#1A2430');
    box(ctx, m.x - 2, m.y - 2, 5, 4, '#FFFFFF', '#1A2430');
    px(ctx, m.x, m.y - 1, '#D8423A');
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

  /** 청음기를 쓴 자리: 범위 점선 원 + 가운데 소리 표시(호 개수 = 세기) */
  private drawListenMark(x: number, y: number, level: number, r: number): void {
    const c = LISTENER_COLORS[level];
    dottedRing(this.ctx, x, y, r, c, 3);
    const ctx = this.ctx;
    // 스피커
    ctx.fillStyle = '#1A110B';
    ctx.fillRect(x - 4, y - 3, 5, 7);
    ctx.fillStyle = c;
    ctx.fillRect(x - 3, y - 1, 2, 3);
    ctx.fillRect(x - 1, y - 2, 1, 5);
    if (level === 0) {
      // 조용함: X
      px(ctx, x + 2, y - 1, c);
      px(ctx, x + 4, y - 1, c);
      px(ctx, x + 3, y, c);
      px(ctx, x + 2, y + 1, c);
      px(ctx, x + 4, y + 1, c);
    }
    for (let k = 1; k <= level; k++) {
      const rx = 1 + k * 2;
      for (let dy = -k; dy <= k; dy++) px(ctx, x + rx - (Math.abs(dy) === k ? 1 : 0), y + dy, c);
    }
  }

  private drawPings(t: number): void {
    this.pings = this.pings.filter((p) => {
      const e = t - p.start;
      if (e > 1.2) return false;
      for (let k = 0; k < 3; k++) {
        const rr = ((e * 1.6 + k / 3) % 1) * p.r;
        if (rr > 1) dottedRing(this.ctx, p.x, p.y, rr, LISTENER_COLORS[p.level], 4);
      }
      return true;
    });
  }

  private drawSwings(t: number, skin: string): void {
    this.swings = this.swings.filter((s) => {
      const e = t - s.start;
      if (e > 0.35) return false;
      const drop = Math.min(1, e / 0.12);
      drawShovel(this.ctx, s.x - 3, s.y - 16 + drop * 6, skin);
      return true;
    });
  }

  private drawMoleShow(m: MoleShow, t: number, costume: string): void {
    const e = t - m.start;
    if (e < 0 || e > m.duration) return;
    const { w, h } = spriteSize(MOLE);
    // 구덩이에서 쏙 올라왔다가, 끝날 때 다시 쏙 들어간다
    const up = Math.min(1, e / 0.18) * Math.min(1, (m.duration - e) / 0.25);
    const bob = e > 0.18 ? Math.round(Math.sin(e * 6) * 0.6) : 0;
    const baseY = m.y + 3;
    const top = baseY - Math.round((h + 3) * up) + 3 + bob;
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.rect(0, 0, this.width, baseY);
    this.ctx.clip();
    drawMole(this.ctx, m.x - Math.floor(w / 2), top, costume);
    this.ctx.restore();
  }

  private drawParticles(dt: number): void {
    const ctx = this.ctx;
    this.particles = this.particles.filter((p) => {
      p.life += dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life >= p.max) return false;
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      ctx.fillStyle = p.color;
      if (p.shape === 'dot') {
        ctx.fillRect(x, y, 1, 1);
      } else if (p.shape === 'star') {
        ctx.fillRect(x, y - 1, 1, 3);
        ctx.fillRect(x - 1, y, 3, 1);
      } else if (p.shape === 'heart') {
        ctx.fillRect(x - 1, y - 1, 1, 1);
        ctx.fillRect(x + 1, y - 1, 1, 1);
        ctx.fillRect(x - 1, y, 3, 1);
        ctx.fillRect(x, y + 1, 1, 1);
      } else {
        ctx.fillRect(x, y - 1, 1, 1);
        ctx.fillRect(x - 1, y, 1, 1);
        ctx.fillRect(x + 1, y, 1, 1);
        ctx.fillRect(x, y + 1, 1, 1);
      }
      return true;
    });
  }
}

/** HUD용 작은 두더지 그림 */
export function drawMoleIcon(canvas: HTMLCanvasElement, costume = 'costume.none'): void {
  const { w, h } = spriteSize(MOLE);
  canvas.width = w + 2;
  canvas.height = h + 3;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawMole(ctx, 1, 3, costume);
}
