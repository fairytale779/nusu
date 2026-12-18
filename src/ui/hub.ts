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
  moleCostumeOf,
  setMoleCostume,
  type BuyCheck,
} from '../core/economy';
import { buyOffice, checkDispatch, collectDispatch, startDispatch } from '../core/dispatch';
import { homeMoles } from '../core/idle';
import { checkHire, collectIdle, hireMole, hirePrice, idleFill, idlePending, idleRate, workingMoles } from '../core/idle';
import { listOffers, type Offer } from '../core/offers';
import type { SaveData } from '../core/save';
import {
  drawHappyMole,
  drawEquipmentIcon,
  drawShovel,
  drawVehicle,
  VEHICLE_SIZE,
} from '../render/art';
import { drawGarage } from '../render/card';
import { drawHome, HOME_H, HOME_W } from '../render/home';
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

const TAB_LABELS: Record<Tab, string> = { offers: '메인', shop: '상점', style: '꾸미기', my: '마이' };

export function offerName(o: Offer): string {
  if (o.kind === 'story') return TEXT.missions[o.storyIndex ?? 0].name;
  const list = TEXT.houses[o.house ?? 'alley']?.names ?? TEXT.offerNames[o.kind];
  return list[o.nameIndex % list.length];
}

/** 마당에 뭐가 있는지 한 줄로 */
export function offerFeatures(o: Offer): string {
  const f = o.house ? GAME.houses[o.house]?.features : undefined;
  if (!f) return '';
  return (Object.entries(f) as [string, number][])
    .filter(([, n]) => n > 0)
    .map(([k, n]) => (k === 'cats' && n > 1 ? `${TEXT.features[k]} ${n}` : TEXT.features[k]))
    .join(' · ');
}

export function offerIntro(o: Offer): string {
  if (o.kind === 'story') return TEXT.missions[o.storyIndex ?? 0].intro;
  return TEXT.houses[o.house ?? '']?.intro ?? TEXT.offerIntro[o.kind];
}

const vehicleName = (id: VehicleId) => TEXT.vehicles[id].name;

function vehicleThumb(id: VehicleId, paint: string, deco: string, scale = 2): HTMLCanvasElement {
  const s = VEHICLE_SIZE[id];
  return pixelCanvas(s.w + 2, s.h + 2, scale, (c) => drawVehicle(c, id, 1, 1, paint, deco));
}

function equipmentIcon(id: EquipmentId): HTMLCanvasElement {
  return pixelCanvas(9, 9, 3, (c) => drawEquipmentIcon(c, id));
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

let lastHomeLine = '';
/** 메인 화면 두더지 한마디 (바로 전 대사는 피한다) */
function pickHomeLine(): string {
  const pool = TEXT.moleTalk.home.filter((l) => l !== lastHomeLine);
  lastHomeLine = pool[Math.floor(Math.random() * pool.length)];
  return lastHomeLine;
}

export class Hub {
  private tab: Tab = 'offers';
  private styleSlot: CosmeticSlot = 'costume';
  /** 꾸미기에서 고른 두더지 (0 = 대장) */
  private styleMole = 0;
  private body = document.getElementById('hub-body') as HTMLElement;
  private coins = document.getElementById('hub-coins') as HTMLElement;
  private company = document.getElementById('hub-company') as HTMLElement;
  /** 메인 장면. 다시 그려도 같은 캔버스를 쓴다 */
  private homeCanvas = Object.assign(document.createElement('canvas'), { width: HOME_W, height: HOME_H, className: 'home-scene' });
  private homeLoop = 0;
  private idleTick = 0;
  /** 의뢰 마감 시계들 */
  private timers: { el: HTMLElement; at: number }[] = [];
  private idleView: { amount: HTMLElement; fill: HTMLElement; btn: HTMLButtonElement } | null = null;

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
    // 메인에선 큰 제목이 있으니 위쪽엔 사장님이 정한 회사 이름만
    this.company.textContent = this.tab === 'offers' ? s.companyName : s.companyName || TEXT.defaultCompany;
    const scroll = this.body.scrollTop;
    this.timers = [];
    const content =
      this.tab === 'offers'
        ? this.renderOffers()
        : this.tab === 'shop'
          ? this.renderShop()
          : this.tab === 'style'
            ? this.renderStyle()
            : this.renderMy();
    this.body.replaceChildren(content);
    this.syncHomeLoop();
    this.body.scrollTop = scroll;
  }

  private changed(): void {
    this.api.persist();
    this.render();
  }

  // ---------- 메인 ----------
  /** 메인 탭이 보이는 동안만 장면을 움직이고 수입을 센다 */
  private syncHomeLoop(): void {
    const on = this.tab === 'offers' && this.homeCanvas.isConnected;
    if (on && !this.homeLoop) {
      const ctx = this.homeCanvas.getContext('2d') as CanvasRenderingContext2D;
      ctx.imageSmoothingEnabled = false;
      const t0 = performance.now();
      const frame = (now: number) => {
        if (!this.homeCanvas.isConnected || this.tab !== 'offers' || document.getElementById('screen-hub')?.hidden) {
          this.homeLoop = 0;
          return;
        }
        const s = this.api.save;
        const eq = s.cosmetics.equipped;
        drawHome(
          ctx,
          {
            vehicle: s.vehicle,
            paint: eq.paint,
            deco: eq.deco,
            costume: eq.costume,
            shovel: eq.shovel,
            moles: workingMoles(s),
            costumes: Array.from({ length: workingMoles(s) }, (_, i) => moleCostumeOf(s, i)),
            hasCoins: idlePending(s, Date.now()) > 0,
            office: s.office,
          },
          (now - t0) / 1000,
        );
        this.homeLoop = requestAnimationFrame(frame);
      };
      this.homeLoop = requestAnimationFrame(frame);
    }
    clearInterval(this.idleTick);
    if (on)
      this.idleTick = window.setInterval(() => {
        this.updateIdle();
        this.updateTimers();
      }, 1000);
    this.updateIdle();
    this.updateTimers();
  }

  private updateIdle(): void {
    const v = this.idleView;
    if (!v || !v.btn.isConnected) return;
    const s = this.api.save;
    const now = Date.now();
    const got = idlePending(s, now);
    v.amount.textContent = String(got);
    v.fill.style.width = `${Math.round(idleFill(s, now) * 100)}%`;
    v.btn.disabled = got < GAME.idle.minCollect;
    v.btn.classList.toggle('full', idleFill(s, now) >= 1);
  }

  private updateTimers(): void {
    const now = Date.now();
    let expired = false;
    for (const t of this.timers) {
      if (!t.el.isConnected) continue;
      const left = t.at - now;
      if (left <= 0) expired = true;
      t.el.textContent = `⏱ ${TEXT.timeLeft(left)}`;
      t.el.classList.toggle('soon', left < 10 * 60_000);
    }
    // 마감된 의뢰가 있으면 목록을 새로 (새 의뢰가 들어온다)
    if (expired && this.tab === 'offers') this.render();
  }

  private renderDispatch(): HTMLElement | string {
    const s = this.api.save;
    if (!s.office) return '';
    const now = Date.now();
    const O = TEXT.office;
    return h(
      'div',
      {},
      h('div', { class: 'section-title' }, `${O.dispatch} · ${O.free(homeMoles(s))}`),
      ...GAME.dispatch.jobs.map((j) => {
        const d = s.dispatches.find((x) => x.job === j.id);
        let side: HTMLElement;
        if (d && d.endsAt <= now) {
          side = h(
            'button',
            {
              class: 'mini-btn',
              onclick: () => {
                const got = collectDispatch(s, j.id, Date.now());
                if (got) toast(O.collected(got));
                this.changed();
              },
            },
            O.collect,
          );
        } else if (d) {
          side = h('span', { class: 'time' }, '');
          this.timers.push({ el: side, at: d.endsAt });
        } else {
          const ok = checkDispatch(s, j.id).ok;
          side = h(
            'button',
            {
              class: 'mini-btn',
              disabled: !ok,
              onclick: () => {
                if (startDispatch(s, j.id, Date.now())) {
                  toast(O.sent);
                  this.changed();
                }
              },
            },
            ok ? O.send : O.needMoles,
          );
        }
        return h(
          'div',
          { class: 'card' },
          h(
            'div',
            { class: 'grow' },
            h('div', { class: 'name' }, O.jobs[j.id] ?? j.id, d && d.endsAt > now ? h('span', { class: 'tag' }, O.working) : ''),
            h('div', { class: 'desc' }, O.jobMeta(j.moles, j.minutes)),
          ),
          h('div', { class: 'side' }, coinPrice(j.reward), h('div', {}, side)),
        );
      }),
    );
  }

  private renderIdle(): HTMLElement {
    const s = this.api.save;
    const n = workingMoles(s);
    if (n === 0) {
      this.idleView = null;
      return h('div', { class: 'idle-box' }, h('div', { class: 'idle-text' }, TEXT.home.noMole));
    }
    const amount = h('b', {}, '0');
    const fill = h('i', {});
    const btn = h(
      'button',
      {
        class: 'btn primary collect-btn',
        onclick: () => {
          const got = collectIdle(s, Date.now());
          if (got > 0) {
            toast(TEXT.home.collected(got));
            this.changed();
          }
        },
      },
      TEXT.home.collect,
    ) as HTMLButtonElement;
    this.idleView = { amount, fill, btn };
    return h(
      'div',
      { class: 'idle-box' },
      h(
        'div',
        { class: 'grow' },
        h('div', { class: 'idle-text' }, TEXT.home.working(n), ' ', h('span', { class: 'idle-rate' }, TEXT.home.rate(idleRate(s)))),
        h('div', { class: 'idle-bar' }, fill),
        h('div', { class: 'idle-amount' }, h('i', { class: 'coin' }), amount, h('span', {}, TEXT.home.cap(GAME.idle.capHours))),
      ),
      btn,
    );
  }

  private renderOffers(): HTMLElement {
    const s = this.api.save;
    const offers = listOffers(s, Date.now());
    // 게시판이 바뀌었을 수 있으니 저장
    this.api.persist();
    return h(
      'div',
      {},
      h(
        'div',
        { class: 'home-hero' },
        h('h1', { class: 'logo' }, h('span', {}, TEXT.home.logoTop), TEXT.home.logo),
        h('div', { class: 'home-company' }, s.companyName ? `${s.companyName} · ${vehicleName(s.vehicle)}` : vehicleName(s.vehicle)),
        h(
          'div',
          { class: 'home-frame' },
          this.homeCanvas,
          s.moleJoined
            ? h(
                'button',
                {
                  class: 'home-talk',
                  title: '두더지한테 말 걸기',
                  onclick: (e: Event) => {
                    const el = e.currentTarget as HTMLElement;
                    el.textContent = pickHomeLine();
                    el.classList.remove('pop');
                    void el.offsetWidth;
                    el.classList.add('pop');
                  },
                },
                pickHomeLine(),
              )
            : '',
        ),
      ),
      this.renderIdle(),
      this.renderDispatch(),
      h('div', { class: 'section-title' }, TEXT.home.offers),
      ...offers.map((o) => {
        const p = o.params;
        const disabled = o.locked || o.comingSoon;
        const feats = offerFeatures(o);
        let timer: HTMLElement | null = null;
        if (o.expiresAt !== null && !o.locked) {
          timer = h('span', { class: 'time' }, '');
          this.timers.push({ el: timer, at: o.expiresAt });
        }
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
              o.urgency && !o.locked && h('span', { class: `due ${o.urgency}` }, TEXT.urgency[o.urgency]),
            ),
            h(
              'div',
              { class: 'desc' },
              o.comingSoon ? TEXT.comingSoon : TEXT.offerMeta(p.leaks, p.rains, p.digs),
              feats && ` · ${feats}`,
            ),
            timer,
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
      h('div', { class: 'section-title' }, TEXT.office.title),
      h(
        'div',
        { class: 'card' },
        h(
          'div',
          { class: 'grow' },
          h('div', { class: 'name' }, s.office ? TEXT.office.owned : TEXT.office.buy),
          h('div', { class: 'desc' }, TEXT.office.buyDesc),
        ),
        s.office
          ? h('button', { class: 'mini-btn ghost', disabled: true }, TEXT.buttons.owned)
          : h(
              'button',
              {
                class: 'mini-btn',
                disabled: s.coins < GAME.office.price,
                onclick: () => {
                  if (buyOffice(s)) {
                    toast(TEXT.office.owned);
                    this.changed();
                  }
                },
              },
              coinPrice(GAME.office.price),
            ),
      ),
      h('div', { class: 'section-title' }, TEXT.shop.moles),
      this.hireCard(),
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

  private hireCard(): HTMLElement {
    const s = this.api.save;
    const check = checkHire(s);
    const label = check.ok || check.reason === 'coins' ? coinPrice(hirePrice(s)) : check.reason === 'max' ? TEXT.shop.hireMax : TEXT.shop.hireNoMole;
    return h(
      'div',
      { class: 'card' },
      pixelCanvas(14, 12, 3, (c) => drawHappyMole(c, 1, 1, 'costume.none')),
      h(
        'div',
        { class: 'grow' },
        h('div', { class: 'name' }, TEXT.shop.hire, ' ', h('span', { class: 'tag' }, TEXT.my.moles(workingMoles(s)))),
        h('div', { class: 'desc' }, TEXT.shop.hireDesc(GAME.idle.perMolePerHour)),
      ),
      h(
        'button',
        {
          class: 'mini-btn',
          disabled: !check.ok,
          onclick: () => {
            if (hireMole(s, Date.now())) {
              toast(TEXT.shop.hired(s.moles));
              this.changed();
            }
          },
        },
        label,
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
        costumes: Array.from({ length: Math.max(1, s.moles) }, (_, i) => moleCostumeOf(s, i)),
      }),
    );
    const items = COSMETICS.filter((c) => c.slot === this.styleSlot);
    const moleCount = workingMoles(s);
    if (this.styleMole >= Math.max(1, moleCount)) this.styleMole = 0;
    const mi = this.styleMole;
    const isCostume = this.styleSlot === 'costume';
    const picker =
      isCostume && moleCount > 1
        ? h(
            'div',
            {},
            h('div', { class: 'section-title' }, TEXT.style.whichMole),
            h(
              'div',
              { class: 'mole-pick' },
              ...Array.from({ length: moleCount }, (_, i) =>
                h(
                  'button',
                  {
                    class: i === mi ? 'active' : '',
                    onclick: () => {
                      this.styleMole = i;
                      this.render();
                    },
                  },
                  pixelCanvas(14, 13, 2, (c) => drawHappyMole(c, 1, 3, moleCostumeOf(s, i))),
                  TEXT.style.moleName(i),
                ),
              ),
            ),
          )
        : '';
    return h(
      'div',
      {},
      h('div', { class: 'preview-box' }, preview),
      picker,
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
          const on = isCostume ? moleCostumeOf(s, mi) === item.id : eq[item.slot] === item.id;
          const check = checkCosmetic(s, item.id);
          const action = on
            ? h('button', { class: 'mini-btn ghost', disabled: true }, TEXT.buttons.equipped)
            : owned
              ? h(
                  'button',
                  {
                    class: 'mini-btn ghost',
                    onclick: () => {
                      if (isCostume) setMoleCostume(s, mi, item.id);
                      else equipCosmetic(s, item.id);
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
                      const boss = eq.costume;
                      if (buyCosmetic(s, item.id)) {
                        // 고른 두더지가 입는다 (대장 의상은 그대로)
                        if (isCostume && mi > 0) {
                          eq.costume = boss;
                          setMoleCostume(s, mi, item.id);
                        }
                        this.changed();
                      }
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
        costumes: Array.from({ length: workingMoles(s) }, (_, i) => moleCostumeOf(s, i)),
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
