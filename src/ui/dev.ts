import { GAME } from '../config/game';
import type { Overrides } from '../core/runConfig';
import { TEXT } from '../text/ko';

export interface DevHooks {
  /** 지금 판의 값 (패널에 채워 넣을 값) */
  current(): { mission: number; seed: number; radius: number; digs: number; leaks: number; rains: number };
  apply(mission: number, overrides: Overrides): void;
  reset(): void;
  setXray(on: boolean): void;
  addCoins(): void;
}

/** 주소에 ?dev 가 있으면 개발용 패널을 붙인다. */
export function setupDev(hooks: DevHooks): { refresh: () => void } | null {
  if (!new URLSearchParams(location.search).has('dev')) return null;
  const T = TEXT.dev;

  const toggle = document.createElement('button');
  toggle.id = 'dev-toggle';
  toggle.textContent = T.open;
  const panel = document.createElement('div');
  panel.id = 'dev-panel';
  panel.hidden = true;
  panel.innerHTML = `
    <b>${T.title}</b>
    <label>${T.mission}<input id="dv-mission" type="number" min="1" max="20" /></label>
    <label>${T.seed}<input id="dv-seed" type="text" inputmode="numeric" /></label>
    <label>${T.radius}<input id="dv-radius" type="number" min="2" max="40" /></label>
    <label>${T.digs}<input id="dv-digs" type="number" min="1" max="99" /></label>
    <label>${T.leaks}<input id="dv-leaks" type="number" min="0" max="8" /></label>
    <label>${T.rains}<input id="dv-rains" type="number" min="0" max="8" /></label>
    <label>${T.xray}<input id="dv-xray" type="checkbox" /></label>
    <div class="row"><button id="dv-apply">${T.apply}</button></div>
    <div class="row"><button id="dv-reset">${T.reset}</button><button id="dv-coins">${T.coins}</button></div>
    <div class="muted">${T.current}: <span id="dv-current"></span></div>
    <div class="muted">기본 삽 범위 ${GAME.shovel.radius}px · 현장 ${GAME.field.width}×${GAME.field.height}</div>
  `;
  document.body.append(toggle, panel);

  const input = (id: string) => panel.querySelector<HTMLInputElement>(`#${id}`) as HTMLInputElement;
  const num = (id: string) => {
    const v = parseInt(input(id).value, 10);
    return Number.isFinite(v) ? v : undefined;
  };

  const refresh = () => {
    const c = hooks.current();
    input('dv-mission').value = String(c.mission + 1);
    input('dv-radius').value = String(c.radius);
    input('dv-digs').value = String(c.digs);
    input('dv-leaks').value = String(c.leaks);
    input('dv-rains').value = String(c.rains);
    (panel.querySelector('#dv-current') as HTMLElement).textContent = String(c.seed);
  };

  toggle.onclick = () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) refresh();
  };
  input('dv-xray').onchange = () => hooks.setXray(input('dv-xray').checked);
  (panel.querySelector('#dv-apply') as HTMLButtonElement).onclick = () => {
    const mission = Math.max(0, (num('dv-mission') ?? 1) - 1);
    hooks.apply(mission, {
      seed: num('dv-seed'),
      shovelRadius: num('dv-radius'),
      digs: num('dv-digs'),
      leaks: num('dv-leaks'),
      rains: num('dv-rains'),
    });
    refresh();
  };
  (panel.querySelector('#dv-reset') as HTMLButtonElement).onclick = () => {
    input('dv-seed').value = '';
    hooks.reset();
    refresh();
  };

  (panel.querySelector('#dv-coins') as HTMLButtonElement).onclick = () => hooks.addCoins();

  return { refresh };
}
