// 의뢰 · 상점 · 꾸미기 · 마이
import { COSMETIC_SLOTS, COSMETICS, cosmeticById, type CosmeticSlot } from '../config/cosmetics';
import { GAME, type EquipmentId, type VehicleId } from '../config/game';
import {
  buyCosmetic,
  buyEquipment,
  buyVehicle,
  checkCosmetic,
  checkEquipment,
  checkVehicle,
  equipCosmetic,
  type BuyCheck,
} from '../core/economy';
import { listOffers, type Offer } from '../core/offers';
import type { SaveData } from '../core/save';
import {
  drawHappyMole,
  drawListenerIcon,
  drawShovel,
  drawThermalIcon,
  drawVehicle,
  VEHICLE_SIZE,
} from '../render/art';
import { drawGarage } from '../render/card';
import { pixelCanvas, type Ctx } from '../render/pixel';
import { TEXT } from '../text/ko';
import { coinPrice, h } from './dom';
import { toast } from './modal';

export type Tab = 'offers' | 'shop' | 'style' | 'my';

export interface HubApi {
  save: SaveData;
  persist(): void;
  chooseOffer(o: Offer): void;
  onTruckBought(): void;
  openProfileCard(): void;
  showRules(): void;
  resetAll(): void;
}

const TAB_LABELS: Record<Tab, string> = { offers: '의뢰', shop: '상점', style: '꾸미기', my: '마이' };

export function offerName(o: Offer): string {
  if (o.kind === 'story') return TEXT.missions[o.storyIndex ?? 0].name;
  const list = TEXT.offerNames[o.kind];
  return list[o.nameIndex % list.length];
}

export function offerIntro(o: Offer): string {
  if (o.kind === 'story') return TEXT.missions[o.storyIndex ?? 0].intro;
  return TEXT.offerIntro[o.kind];
}

const vehicleName = (id: VehicleId) => TEXT.vehicles[id].name;

function vehicleThumb(id: VehicleId, paint: string, deco: string, scale = 2): HTMLCanvasElement {
  const s = VEHICLE_SIZE[id];
  return pixelCanvas(s.w + 2, s.h + 2, scale, (c) => drawVehicle(c, id, 1, 1, paint, deco));
}

function equipmentIcon(id: EquipmentId): HTMLCanvasElement {
  return pixelCanvas(9, 9, 3, (c) => (id === 'listener' ? drawListenerIcon(c, 0, 0) : drawThermalIcon(c, 0, 0)));
}

function buyButton(check: BuyCheck, price: number, onBuy: () => void): HTMLElement {
  if (!check.ok && check.reason === 'owned') {
    return h('button', { class: 'mini-btn ghost', disabled: true }, TEXT.buttons.owned);
  }
  const label = !check.ok && check.reason === 'order' ? TEXT.shop.order : null;
  return h(
    'button',
    { class: 'mini-btn', disabled: !check.ok, onclick: onBuy },
    label ?? coinPrice(price),
  );
}

export class Hub {
  private tab: Tab = 'offers';
  private styleSlot: CosmeticSlot = 'costume';
  private body = document.getElementById('hub-body') as HTMLElement;
  private coins = document.getElementById('hub-coins') as HTMLElement;
  private company = document.getElementById('hub-company') as HTMLElement;

  constructor(private api: HubApi) {
    document.querySelectorAll<HTMLButtonElement>('#tabbar button').forEach((b) => {
      const t = b.dataset.tab as Tab;
      b.textContent = TAB_LABELS[t];
      b.onclick = () => this.show(t);
    });
    (document.getElementById('hub-help') as HTMLElement).onclick = () => api.showRules();
  }

  show(tab: Tab = this.tab): void {
    this.tab = tab;
    document.querySelectorAll<HTMLButtonElement>('#tabbar button').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    this.render();
  }

  render(): void {
    const s = this.api.save;
    if (this.coins.textContent !== String(s.coins)) {
      const pill = this.coins.parentElement;
      pill?.classList.remove('bump');
      void pill?.offsetWidth;
      pill?.classList.add('bump');
    }
    this.coins.textContent = String(s.coins);
    this.company.textContent = s.companyName || TEXT.defaultCompany;
    const scroll = this.body.scrollTop;
    const content =
      this.tab === 'offers'
        ? this.renderOffers()
        : this.tab === 'shop'
          ? this.renderShop()
          : this.tab === 'style'
            ? this.renderStyle()
            : this.renderMy();
    this.body.replaceChildren(content);
    this.body.scrollTop = scroll;
  }

  private changed(): void {
    this.api.persist();
    this.render();
  }

  // ---------- 의뢰 ----------
  private renderOffers(): HTMLElement {
    const s = this.api.save;
    const offers = listOffers(s);
    const eq = s.cosmetics.equipped;
    return h(
      'div',
      {},
      h(
        'div',
        { class: 'card' },
        vehicleThumb(s.vehicle, eq.paint, eq.deco),
        h(
          'div',
          { class: 'grow' },
          h('div', { class: 'name' }, vehicleName(s.vehicle)),
          h('div', { class: 'desc' }, TEXT.vehicles[s.vehicle].desc),
        ),
      ),
      h('div', { class: 'section-title' }, TAB_LABELS.offers),
      ...offers.map((o) => {
        const p = o.params;
        const disabled = o.locked || o.comingSoon;
        return h(
          'button',
          {
            class: `card${disabled ? ' locked' : ''}${o.kind === 'story' ? ' highlight' : ''}`,
            disabled,
            onclick: () => this.api.chooseOffer(o),
          },
          h(
            'div',
            { class: 'grow' },
            h(
              'div',
              { class: 'name' },
              offerName(o),
              o.kind === 'story' && h('span', { class: 'tag' }, TEXT.storyTag),
            ),
            h(
              'div',
              { class: 'desc' },
              o.comingSoon ? TEXT.comingSoon : TEXT.offerMeta(p.leaks, p.rains, p.digs),
            ),
          ),
          h(
            'div',
            { class: 'side' },
            o.locked
              ? TEXT.needs(vehicleName(o.needs))
              : o.comingSoon
                ? ''
                : coinPrice(o.base),
          ),
        );
      }),
    );
  }

  // ---------- 상점 ----------
  private renderShop(): HTMLElement {
    const s = this.api.save;
    const eq = s.cosmetics.equipped;
    return h(
      'div',
      {},
      h('div', { class: 'section-title' }, TEXT.shop.vehicles),
      ...GAME.vehicles.map((v) =>
        h(
          'div',
          { class: 'card' },
          vehicleThumb(v.id, eq.paint, eq.deco),
          h(
            'div',
            { class: 'grow' },
            h('div', { class: 'name' }, vehicleName(v.id)),
            h('div', { class: 'desc' }, TEXT.vehicles[v.id].desc),
          ),
          buyButton(checkVehicle(s, v.id), v.price, () => {
            if (buyVehicle(s, v.id)) {
              this.changed();
              if (v.id === 'truck') this.api.onTruckBought();
              else toast(TEXT.shop.bought(vehicleName(v.id)));
            }
          }),
        ),
      ),
      h('div', { class: 'section-title' }, TEXT.shop.equipment),
      ...GAME.equipment.map((e) =>
        h(
          'div',
          { class: 'card' },
          equipmentIcon(e.id),
          h(
            'div',
            { class: 'grow' },
            h('div', { class: 'name' }, TEXT.equipment[e.id].name),
            h('div', { class: 'desc' }, TEXT.equipment[e.id].desc),
          ),
          buyButton(checkEquipment(s, e.id), e.price, () => {
            if (buyEquipment(s, e.id)) {
              toast(TEXT.shop.bought(TEXT.equipment[e.id].name));
              this.changed();
            }
          }),
        ),
      ),
    );
  }

  // ---------- 꾸미기 ----------
  private renderStyle(): HTMLElement {
    const s = this.api.save;
    const eq = s.cosmetics.equipped;
    const preview = pixelCanvas(110, 62, 3, (c) =>
      drawGarage(c, 110, 62, {
        vehicle: s.vehicle,
        paint: eq.paint,
        deco: eq.deco,
        costume: eq.costume,
        moles: Math.max(1, s.moles),
      }),
    );
    const items = COSMETICS.filter((c) => c.slot === this.styleSlot);
    return h(
      'div',
      {},
      h('div', { class: 'preview-box' }, preview),
      h(
        'div',
        { class: 'chips' },
        ...COSMETIC_SLOTS.map((slot) =>
          h(
            'button',
            {
              class: `chip${slot === this.styleSlot ? ' active' : ''}`,
              onclick: () => {
                this.styleSlot = slot;
                this.render();
              },
            },
            TEXT.style.slots[slot],
          ),
        ),
      ),
      h(
        'div',
        { class: 'grid' },
        ...items.map((item) => {
          const owned = s.cosmetics.owned.includes(item.id);
          const on = eq[item.slot] === item.id;
          const check = checkCosmetic(s, item.id);
          const action = on
            ? h('button', { class: 'mini-btn ghost', disabled: true }, TEXT.buttons.equipped)
            : owned
              ? h(
                  'button',
                  {
                    class: 'mini-btn ghost',
                    onclick: () => {
                      equipCosmetic(s, item.id);
                      this.changed();
                    },
                  },
                  TEXT.buttons.equip,
                )
              : h(
                  'button',
                  {
                    class: 'mini-btn',
                    disabled: !check.ok,
                    onclick: () => {
                      if (buyCosmetic(s, item.id)) this.changed();
                    },
                  },
                  coinPrice(item.price),
                );
          return h(
            'div',
            { class: `item${on ? ' on' : ''}` },
            h('div', { class: 'thumb' }, this.cosmeticThumb(item.id)),
            TEXT.style.names[item.id] ?? item.id,
            action,
          );
        }),
      ),
    );
  }

  private cosmeticThumb(id: string): HTMLCanvasElement {
    const s = this.api.save;
    const eq = s.cosmetics.equipped;
    const def = cosmeticById(id);
    switch (def?.slot) {
      case 'costume':
        return pixelCanvas(16, 15, 3, (c) => drawHappyMole(c, 2, 4, id));
      case 'shovel':
        return pixelCanvas(7, 12, 3, (c) => drawShovel(c, 0, 0, id));
      case 'paint':
        return vehicleThumb(s.vehicle, id, eq.deco, 2);
      case 'deco':
        return vehicleThumb(s.vehicle, eq.paint, id, 2);
      default:
        return pixelCanvas(20, 14, 2, (c) => drawEffectThumb(c, id));
    }
  }

  // ---------- 마이 ----------
  private renderMy(): HTMLElement {
    const s = this.api.save;
    const eq = s.cosmetics.equipped;
    const st = s.stats;
    const garage = pixelCanvas(110, 62, 3, (c) =>
      drawGarage(c, 110, 62, {
        vehicle: s.vehicle,
        paint: eq.paint,
        deco: eq.deco,
        costume: s.moleJoined ? eq.costume : 'costume.none',
        moles: s.moleJoined ? Math.max(1, s.moles) : 0,
      }),
    );
    const input = h('input', {
      class: 'company-input',
      value: s.companyName,
      placeholder: TEXT.my.companyPlaceholder,
      maxLength: 14,
    }) as HTMLInputElement;
    input.addEventListener('change', () => {
      s.companyName = input.value.trim();
      this.changed();
    });
    const ownedCosmetics = s.cosmetics.owned.filter((id) => (cosmeticById(id)?.price ?? 0) > 0).length;
    const paidTotal = COSMETICS.filter((c) => c.price > 0).length;
    const stat = (label: string, value: string | number) =>
      h('div', { class: 'stat-box' }, label, h('b', {}, String(value)));
    return h(
      'div',
      {},
      input,
      h('div', { class: 'preview-box' }, garage),
      h(
        'div',
        { class: 'card', style: 'margin-top:8px' },
        h(
          'div',
          { class: 'grow' },
          h('div', { class: 'name' }, s.moleJoined ? TEXT.my.boss : TEXT.my.noMole),
          h('div', { class: 'desc' }, s.moleJoined ? TEXT.my.moles(Math.max(1, s.moles)) : ''),
          h(
            'div',
            { class: 'desc' },
            `${TEXT.my.vehicle}: ${vehicleName(s.vehicle)} · ${TEXT.my.equipment}: ${
              s.equipment.length ? s.equipment.map((e) => TEXT.equipment[e].name).join(', ') : TEXT.my.noEquipment
            }`,
          ),
          h('div', { class: 'desc' }, TEXT.my.cosmetics(ownedCosmetics, paidTotal)),
        ),
      ),
      h('div', { class: 'section-title' }, TEXT.my.stats),
      h(
        'div',
        { class: 'stats' },
        stat(TEXT.my.missions, st.missions),
        stat(TEXT.my.leaks, st.leaksFound),
        stat(TEXT.my.earned, st.earned),
        stat(TEXT.my.best, st.bestDigsLeft),
      ),
      h(
        'div',
        { class: 'row-btns' },
        h('button', { class: 'btn primary', onclick: () => this.api.openProfileCard() }, TEXT.my.share),
      ),
      h('button', { class: 'link-btn', onclick: () => this.api.resetAll() }, TEXT.my.reset),
    );
  }
}

/** 발굴 이펙트 견본 */
function drawEffectThumb(c: Ctx, id: string): void {
  c.fillStyle = '#C99C66';
  c.fillRect(0, 9, 20, 5);
  c.fillStyle = '#3B2A1C';
  c.fillRect(6, 10, 8, 2);
  const dots: [number, number][] = [
    [3, 4],
    [8, 2],
    [14, 3],
    [17, 6],
    [11, 6],
  ];
  for (const [x, y] of dots) {
    if (id === 'effect.sparkle') {
      c.fillStyle = '#FFE08A';
      c.fillRect(x, y - 1, 1, 3);
      c.fillRect(x - 1, y, 3, 1);
    } else if (id === 'effect.heart') {
      c.fillStyle = '#FF7FB0';
      c.fillRect(x - 1, y - 1, 1, 1);
      c.fillRect(x + 1, y - 1, 1, 1);
      c.fillRect(x - 1, y, 3, 1);
      c.fillRect(x, y + 1, 1, 1);
    } else if (id === 'effect.bubble') {
      c.fillStyle = '#7FD4FF';
      c.fillRect(x, y - 1, 1, 1);
      c.fillRect(x - 1, y, 1, 1);
      c.fillRect(x + 1, y, 1, 1);
      c.fillRect(x, y + 1, 1, 1);
    } else {
      c.fillStyle = '#7A5230';
      c.fillRect(x, y, 1, 1);
      c.fillRect(x + 1, y + 2, 1, 1);
    }
  }
}
