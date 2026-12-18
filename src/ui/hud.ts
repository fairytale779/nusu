import type { ToolId } from '../core/session';
import { drawListenerIcon, drawShovel, drawThermalIcon } from '../render/art';
import { pixelCanvas } from '../render/pixel';
import { drawMoleIcon } from '../render/scene';
import { TEXT } from '../text/ko';
import { h } from './dom';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export type MessageTone = 'normal' | 'good' | 'warn';

export interface ToolButton {
  id: ToolId;
  /** 남은 횟수. 삽은 null */
  count: number | null;
}

export interface ResultButton {
  label: string;
  primary?: boolean;
  onClick: () => void;
}

export interface ResultInfo {
  won: boolean;
  title: string;
  summary: string;
  reward: string;
  hasRain: boolean;
  buttons: [ResultButton, ResultButton];
}

/** 현장 화면: 상단 표시, 메시지, 장비 버튼, 결과 카드 */
export class Hud {
  readonly canvas = $<HTMLCanvasElement>('field');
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
  private tools = $('tools');
  private btnA = $<HTMLButtonElement>('btn-result-a');
  private btnB = $<HTMLButtonElement>('btn-result-b');
  private sniffTimer = 0;

  constructor(private fieldW: number, private fieldH: number) {
    $('leak-label').textContent = TEXT.hud.leaks;
    $('dig-label').textContent = TEXT.hud.digs;
    this.hint.textContent = TEXT.tapHint;
  }

  onLeave(fn: () => void): void {
    $('btn-leave').onclick = fn;
  }
  onHelp(fn: () => void): void {
    $('btn-help').onclick = fn;
  }

  /** 장비 버튼을 다시 만든다 */
  setTools(
    list: ToolButton[],
    selected: ToolId,
    look: { shovel: string; costume: string },
    onPick: (id: ToolId) => void,
  ): void {
    this.tools.classList.toggle('many', list.length >= 4);
    this.tools.replaceChildren(
      ...list.map((t) => {
        let icon: HTMLCanvasElement;
        if (t.id === 'shovel') icon = pixelCanvas(7, 12, 2, (c) => drawShovel(c, 0, 0, look.shovel));
        else if (t.id === 'listener') icon = pixelCanvas(9, 9, 2, (c) => drawListenerIcon(c, 0, 0));
        else if (t.id === 'thermal') icon = pixelCanvas(9, 9, 2, (c) => drawThermalIcon(c, 0, 0));
        else icon = pixelCanvas(14, 13, 2, (c) => drawMoleIcon(c.canvas, look.costume));
        return h(
          'button',
          {
            class: `tool${t.id === selected ? ' selected' : ''}`,
            disabled: t.count !== null && t.count <= 0,
            onclick: () => onPick(t.id),
          },
          icon,
          TEXT.tools[t.id],
          t.count !== null && h('span', { class: 'count' }, String(t.count)),
        );
      }),
    );
  }

  /** 현장 크기를 화면에 맞춘다. 정수배를 우선하고, 너무 작아지면 실수배. */
  fitField(): void {
    const app = $('app');
    app.style.height = `${window.innerHeight}px`;
    const border = 6;
    const availW = this.stage.clientWidth - border;
    const availH = this.stage.clientHeight - border;
    if (availW <= 0 || availH <= 0) return;
    const s = Math.max(0.5, Math.min(availW / this.fieldW, availH / this.fieldH));
    const whole = Math.floor(s);
    const scale = whole >= 1 && whole / s >= 0.85 ? whole : s;
    this.canvas.style.width = `${Math.floor(this.fieldW * scale)}px`;
    this.canvas.style.height = `${Math.floor(this.fieldH * scale)}px`;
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

  showMoleBadge(show: boolean, costume = 'costume.none'): void {
    this.moleBadge.hidden = !show;
    if (show) drawMoleIcon($<HTMLCanvasElement>('mole-icon'), costume);
  }

  sniff(): void {
    this.moleBadge.classList.remove('sniff');
    void this.moleBadge.offsetWidth;
    this.moleBadge.classList.add('sniff');
    clearTimeout(this.sniffTimer);
    this.sniffTimer = window.setTimeout(() => this.moleBadge.classList.remove('sniff'), 1200);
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
    $('result-reward').textContent = info.reward;
    const legend: [string, string][] = [
      ['#FFE08A', TEXT.result.legendFound],
      ['#D8423A', TEXT.result.legendMissed],
    ];
    if (info.hasRain) legend.push(['#FFFFFF', TEXT.result.legendRain]);
    legend.push(['#FFF6D8', TEXT.result.legendDug]);
    $('result-legend').innerHTML = legend
      .map(([c, label]) => `<span><i style="background:${c}"></i>${label}</span>`)
      .join('');
    const [a, b] = info.buttons;
    this.btnA.textContent = a.label;
    this.btnA.className = a.primary ? 'btn primary' : 'btn';
    this.btnA.onclick = a.onClick;
    this.btnB.textContent = b.label;
    this.btnB.className = b.primary ? 'btn primary' : 'btn';
    this.btnB.onclick = b.onClick;
  }

  hideResult(): void {
    this.result.hidden = true;
    this.playPanel.hidden = false;
  }
}
