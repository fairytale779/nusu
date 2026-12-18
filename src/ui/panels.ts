// 장비 싣기, 트럭 연출, 자랑 카드 창
import type { EquipmentId } from '../config/game';
import { setLoadout, slotsOf } from '../core/economy';
import type { SaveData } from '../core/save';
import { drawListenerIcon, drawThermalIcon } from '../render/art';
import { drawGarage, makeShareCard, type CardText, type LookFull } from '../render/card';
import { pixelCanvas } from '../render/pixel';
import { TEXT } from '../text/ko';
import { h } from './dom';
import { closeModal, openModal, toast } from './modal';

const icon = (id: EquipmentId) =>
  pixelCanvas(9, 9, 2, (c) => (id === 'listener' ? drawListenerIcon(c, 0, 0) : drawThermalIcon(c, 0, 0)));

/** 장비 싣기 창. 출발을 누르면 onStart */
export function openLoadout(save: SaveData, title: string, onChange: () => void, onStart: () => void): void {
  const L = TEXT.loadout;
  const root = h('div');
  const render = () => {
    const slots = slotsOf(save);
    const chosen = save.loadout;
    const toggle = (id: EquipmentId) => {
      if (chosen.includes(id)) setLoadout(save, chosen.filter((x) => x !== id));
      else if (chosen.length >= slots) toast(L.full);
      else setLoadout(save, [...chosen, id]);
      onChange();
      render();
    };
    root.replaceChildren(
      h('h2', {}, L.title),
      h('p', { class: 'note' }, title),
      h(
        'div',
        { class: 'slot-row' },
        ...Array.from({ length: slots }, (_, i) => {
          const id = chosen[i];
          return id
            ? h('div', { class: 'slot filled' }, icon(id), TEXT.equipment[id].name)
            : h('div', { class: 'slot' }, '+');
        }),
      ),
      h('p', { class: 'note' }, L.slots(chosen.length, slots)),
      save.equipment.length === 0
        ? h('p', { class: 'note' }, L.empty)
        : h(
            'div',
            {},
            ...save.equipment.map((id) =>
              h(
                'button',
                { class: `card${chosen.includes(id) ? ' highlight' : ''}`, onclick: () => toggle(id) },
                icon(id),
                h(
                  'div',
                  { class: 'grow' },
                  h('div', { class: 'name' }, TEXT.equipment[id].name),
                  h('div', { class: 'desc' }, TEXT.equipment[id].desc),
                ),
                h('div', { class: 'side' }, chosen.includes(id) ? '✓' : ''),
              ),
            ),
          ),
      h('p', { class: 'note' }, L.always),
      save.moleJoined ? h('p', { class: 'note' }, L.moleAlways) : '',
      h(
        'div',
        { class: 'modal-actions' },
        h('button', { class: 'btn', onclick: () => closeModal() }, TEXT.buttons.close),
        h(
          'button',
          {
            class: 'btn primary',
            onclick: () => {
              closeModal();
              onStart();
            },
          },
          TEXT.start,
        ),
      ),
    );
  };
  render();
  openModal(root);
}

/** 트럭을 산 순간. 트럭이 달려 들어오고 꽃가루가 날린다. */
export function openTruckCelebration(look: LookFull, onDone: () => void): void {
  const W = 110;
  const H = 70;
  const canvas = pixelCanvas(W, H, 3, () => undefined);
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  const confetti = Array.from({ length: 50 }, () => ({
    x: Math.random() * W,
    y: -Math.random() * H,
    v: 10 + Math.random() * 20,
    c: ['#FFE08A', '#FF7FB0', '#7FD4FF', '#8EE0C0', '#FFFFFF'][Math.floor(Math.random() * 5)],
  }));
  const start = performance.now();
  let raf = 0;
  const frame = () => {
    const t = (performance.now() - start) / 1000;
    // 트럭이 왼쪽에서 들어온다: 0.9초 동안 그림 전체를 밀어 넣는다
    const slide = Math.max(0, 1 - t / 0.9);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    drawGarage(ctx, W, H, look, t);
    ctx.restore();
    if (slide > 0) {
      // 들어오는 동안 덮개를 걷는다
      ctx.fillStyle = '#FBEED5';
      ctx.fillRect(W * (1 - slide), 0, W * slide + 1, H);
    }
    for (const p of confetti) {
      const y = ((p.y + p.v * t) % (H + 10)) - 5;
      ctx.fillStyle = p.c;
      ctx.fillRect(Math.round(p.x + Math.sin(t * 3 + p.x) * 2), Math.round(y), 1, 2);
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  const T = TEXT.truck;
  openModal(
    h(
      'div',
      { class: 'celebrate' },
      h('h2', {}, T.title),
      canvas,
      h('p', {}, T.line1),
      h('p', {}, T.line2),
      h('div', { class: 'modal-actions' }, h('button', { class: 'btn primary', onclick: () => closeModal() }, T.ok)),
    ),
    {
      dismissable: false,
      onClose: () => {
        cancelAnimationFrame(raf);
        onDone();
      },
    },
  );
}

/** 자랑 카드를 만들어 보여 주고, 저장/공유 버튼을 준다 */
export async function openShareCard(look: LookFull, text: CardText): Promise<void> {
  const canvas = await makeShareCard(look, text);
  const url = canvas.toDataURL('image/png');
  const fileName = `mole-leak-${Date.now()}.png`;
  const saveImage = () => {
    const a = h('a', { href: url, download: fileName });
    document.body.append(a);
    a.click();
    a.remove();
    toast(TEXT.card.saved);
  };
  const shareImage = async () => {
    try {
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
      if (!blob) return saveImage();
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else saveImage();
    } catch {
      // 사용자가 공유를 취소함
    }
  };
  const canShareFiles = typeof navigator.canShare === 'function';
  openModal(
    h(
      'div',
      {},
      h('h2', {}, TEXT.card.title),
      h('img', { class: 'share-img', src: url, alt: TEXT.card.title }),
      h(
        'div',
        { class: 'modal-actions' },
        h('button', { class: 'btn', onclick: () => closeModal() }, TEXT.buttons.close),
        canShareFiles && h('button', { class: 'btn', onclick: () => void shareImage() }, TEXT.buttons.shareNative),
        h('button', { class: 'btn primary', onclick: saveImage }, TEXT.buttons.save),
      ),
    ),
  );
}
