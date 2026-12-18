import { TEXT } from '../text/ko';
import { drawMoleIcon } from '../render/scene';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export type MessageTone = 'normal' | 'good' | 'warn';

export interface ResultInfo {
  won: boolean;
  title: string;
  summary: string;
  hasRain: boolean;
  showNext: boolean;
}

/** 버튼, 상단 표시, 메시지, 결과 카드 */
export class Hud {
  readonly canvas = $<HTMLCanvasElement>('field');
  private wrap = $('field-wrap');
  private stage = $('stage');
  private missionName = $('mission-name');
  private leakCount = $('leak-count');
  private digCount = $('dig-count');
  private moleBadge = $('mole-badge');
  private message = $('message');
  private hint = $('tap-hint');
  private bubble = $('bubble');
  private playPanel = $('play-panel');
  private result = $('result');
  private btnRetry = $<HTMLButtonElement>('btn-retry');
  private btnNext = $<HTMLButtonElement>('btn-next');

  constructor(private fieldW: number, private fieldH: number) {
    $('leak-label').textContent = TEXT.hud.leaks;
    $('dig-label').textContent = TEXT.hud.digs;
    this.hint.textContent = TEXT.tapHint;
    this.btnRetry.textContent = TEXT.buttons.retry;
    this.btnNext.textContent = TEXT.buttons.next;
    drawMoleIcon($<HTMLCanvasElement>('mole-icon'));

    // M1은 삽만. 나머지 칸은 잠김으로 보여 준다.
    const tools = $('tools');
    tools.innerHTML = '';
    const shovel = document.createElement('button');
    shovel.className = 'tool selected';
    shovel.textContent = TEXT.buttons.shovel;
    tools.appendChild(shovel);
    for (let i = 0; i < 2; i++) {
      const b = document.createElement('button');
      b.className = 'tool locked';
      b.textContent = TEXT.buttons.locked;
      b.disabled = true;
      tools.appendChild(b);
    }
  }

  onRetry(fn: () => void): void {
    this.btnRetry.onclick = fn;
  }
  onNext(fn: () => void): void {
    this.btnNext.onclick = fn;
  }

  /** 현장 크기를 화면에 맞춘다. 정수배를 우선하고, 너무 작아지면 실수배. */
  fitField(): void {
    const app = $('app');
    app.style.height = `${window.innerHeight}px`;
    const border = 6;
    const availW = this.stage.clientWidth - border;
    const availH = this.stage.clientHeight - border;
    const s = Math.max(0.5, Math.min(availW / this.fieldW, availH / this.fieldH));
    const whole = Math.floor(s);
    const scale = whole >= 1 && whole / s >= 0.85 ? whole : s;
    const w = Math.floor(this.fieldW * scale);
    const h = Math.floor(this.fieldH * scale);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
  }

  /** 화면 좌표 → 현장 픽셀 좌표 */
  toField(clientX: number, clientY: number): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * this.fieldW,
      y: ((clientY - r.top) / r.height) * this.fieldH,
    };
  }

  setMission(name: string): void {
    this.missionName.textContent = name;
  }

  setCounts(found: number, total: number, digsLeft: number): void {
    const leakText = `${found}/${total}`;
    const digText = `${digsLeft}`;
    if (this.leakCount.textContent !== leakText) this.bump(this.leakCount);
    if (this.digCount.textContent !== digText) this.bump(this.digCount);
    this.leakCount.textContent = leakText;
    this.digCount.textContent = digText;
  }

  private bump(el: HTMLElement): void {
    const stat = el.parentElement;
    if (!stat) return;
    stat.classList.remove('bump');
    void stat.offsetWidth;
    stat.classList.add('bump');
  }

  setMessage(text: string, tone: MessageTone = 'normal'): void {
    this.message.textContent = text;
    this.message.className = tone === 'normal' ? '' : tone;
    void this.message.offsetWidth;
    this.message.classList.add('flash');
  }

  showMoleBadge(show: boolean): void {
    this.moleBadge.hidden = !show;
  }

  showHint(show: boolean): void {
    this.hint.hidden = !show;
  }

  showBubble(text: string, fx: number, fy: number): void {
    const xPct = Math.max(18, Math.min(82, (fx / this.fieldW) * 100));
    const yPct = Math.max(8, ((fy - 12) / this.fieldH) * 100);
    this.bubble.textContent = text;
    this.bubble.style.left = `${xPct}%`;
    this.bubble.style.top = `${yPct}%`;
    this.bubble.hidden = false;
  }

  hideBubble(): void {
    this.bubble.hidden = true;
  }

  showResult(info: ResultInfo): void {
    this.playPanel.hidden = true;
    this.result.hidden = false;
    this.result.className = info.won ? 'won' : 'lost';
    $('result-title').textContent = info.title;
    $('result-summary').textContent = info.summary;
    const legend: [string, string][] = [
      ['#FFE08A', TEXT.result.legendFound],
      ['#D8423A', TEXT.result.legendMissed],
    ];
    if (info.hasRain) legend.push(['#FFFFFF', TEXT.result.legendRain]);
    legend.push(['#FFF6D8', TEXT.result.legendDug]);
    $('result-legend').innerHTML = legend
      .map(([c, label]) => `<span><i style="background:${c}"></i>${label}</span>`)
      .join('');
    this.btnNext.hidden = !info.showNext;
    this.btnRetry.className = info.showNext ? 'btn' : 'btn primary';
  }

  hideResult(): void {
    this.result.hidden = true;
    this.playPanel.hidden = false;
  }

  get fieldElement(): HTMLElement {
    return this.wrap;
  }
}
