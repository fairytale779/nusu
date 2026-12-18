// 규칙 설명: 흙 단계 견본, 실제 현장에서 잘라 온 누수/빗물 예시, 장비 설명.
import { GAME } from '../config/game';
import { SOIL_COLORS } from '../config/palette';
import { generateField, type Field, type Point } from '../core/field';
import { drawSprite, FOUNTAIN, RAIN, spriteSize } from '../render/sprites';
import { soilTone } from '../render/soil';
import { pixelCanvas } from '../render/pixel';
import { TEXT } from '../text/ko';
import { h } from './dom';

function soilSwatch(stage: number): HTMLCanvasElement {
  const w = 26;
  const hh = 12;
  return pixelCanvas(w, hh, 2, (ctx) => {
    for (let y = 0; y < hh; y++)
      for (let x = 0; x < w; x++) {
        ctx.fillStyle = SOIL_COLORS[stage][soilTone(stage, x + stage * 40, y, 0.3)];
        ctx.fillRect(x, y, 1, 1);
      }
  });
}

/** 실제 계산식으로 만든 현장의 일부를 잘라서 보여 준다 */
function crop(field: Field, center: Point, w: number, hh: number, dy: number, mark: 'leak' | 'rain') {
  const x0 = Math.max(0, Math.min(field.width - w, center.x - Math.floor(w / 2)));
  const y0 = Math.max(0, Math.min(field.height - hh, center.y - dy));
  return pixelCanvas(w, hh, 3, (ctx) => {
    for (let y = 0; y < hh; y++)
      for (let x = 0; x < w; x++) {
        const st = field.stages[(y0 + y) * field.width + (x0 + x)];
        ctx.fillStyle = SOIL_COLORS[st][soilTone(st, x0 + x, y0 + y, 0.3)];
        ctx.fillRect(x, y, 1, 1);
      }
    const sp = mark === 'leak' ? FOUNTAIN[0] : RAIN;
    const s = spriteSize(sp);
    drawSprite(ctx, sp, center.x - x0 - Math.floor(s.w / 2), center.y - y0 - Math.floor(s.h / 2));
  });
}

let sample: Field | null = null;
/** 누수 하나, 빗물 하나가 화면 안쪽에 잘 놓인 예시 현장 */
function sampleField(): Field {
  if (sample) return sample;
  const spec = { width: GAME.field.width, height: GAME.field.height, leaks: 1, rains: 1, soil: GAME.soil, placement: GAME.placement };
  for (let seed = 1; seed < 500; seed++) {
    const f = generateField(seed, spec);
    const l = f.leaks[0];
    const r = f.rains[0];
    if (l && r && l.y > 25 && l.y < 90 && Math.hypot(l.x - r.x, l.y - r.y) > 70 && r.y > 25 && r.y < 150) {
      sample = f;
      return f;
    }
  }
  sample = generateField(1, spec);
  return sample;
}

export function buildRules(opts: { tools: boolean; villa?: boolean; big?: boolean }): HTMLElement {
  const R = TEXT.rules;
  const f = sampleField();
  return h(
    'div',
    {},
    h('h2', {}, R.title),
    h('p', {}, R.goal),
    h('h3', {}, R.soilTitle),
    h(
      'div',
      { class: 'soil-list' },
      ...R.soil.map(([name, desc], i) => h('div', { class: 'soil-row' }, soilSwatch(i), h('b', {}, name), desc)),
    ),
    h('h3', {}, R.flowTitle),
    h('p', {}, R.flow),
    h('h3', {}, R.rainTitle),
    h('p', {}, R.rain),
    h(
      'div',
      { class: 'samples' },
      h('div', { class: 'sample' }, crop(f, f.leaks[0], 40, 52, 12, 'leak'), R.leakCap),
      h('div', { class: 'sample' }, crop(f, f.rains[0], 40, 52, 26, 'rain'), R.rainCap),
    ),
    opts.tools && h('h3', {}, R.toolsTitle),
    ...(opts.tools ? R.tools.map(([n, d]) => h('div', { class: 'tool-row' }, h('b', {}, n), d)) : []),
    opts.villa && h('h3', {}, R.villaTitle),
    opts.villa && h('p', {}, R.villa),
    opts.big && h('h3', {}, R.bigTitle),
    opts.big && h('p', {}, R.big),
  );
}
