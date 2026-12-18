import './style.css';
import { GAME } from './config/game';
import { applyResult, hasVehicle } from './core/economy';
import { listOffers, type Offer } from './core/offers';
import { randomSeed } from './core/rng';
import { buildRunConfig, type Overrides } from './core/runConfig';
import { loadSave, newSave, writeSave, type SaveData } from './core/save';
import { homeMoles, startIdleClock, workingMoles } from './core/idle';
import { pickTarget, spawnCrew, stepCrew, type CrewMole } from './core/crew';
import {
  createSession,
  dig,
  foundCount,
  listen,
  probe,
  traceGas,
  continueWithExtraDigs,
  scanThermal,
  type DigOutcome,
  type Session,
  type ToolId,
} from './core/session';
import type { LookFull } from './render/card';
import { FieldRenderer, type MoleShow } from './render/scene';
import { TEXT } from './text/ko';
import { setupDev } from './ui/dev';
import { Hub, offerIntro, offerName } from './ui/hub';
import { Hud, type ToolButton } from './ui/hud';
import { closeModal, isModalOpen, openModal } from './ui/modal';
import { openLoadout, openShareCard, openTruckCelebration } from './ui/panels';
import { buildRules } from './ui/rules';
import { h } from './ui/dom';

const W = GAME.field.width;
const H = GAME.field.height;

let save: SaveData = loadSave();
if (save.moleJoined) startIdleClock(save, Date.now());
const persist = () => writeSave(save);

const hud = new Hud(W, H);
const renderer = new FieldRenderer(hud.canvas, W, H);

const screenHub = document.getElementById('screen-hub') as HTMLElement;
const screenGame = document.getElementById('screen-game') as HTMLElement;

let offer: Offer | null = null;
let session: Session | null = null;
let overrides: Overrides = {};
let tool: ToolId = 'shovel';
let xray = false;
let endAt: number | null = null;
let moleShow: MoleShow | null = null;
/** 현장을 돌아다니는 두더지들 */
let crew: CrewMole[] = [];
let lastFrame = 0;
let pending: number[] = [];
let lastReward = { total: 0 };

const now = () => performance.now() / 1000;
const later = (sec: number, fn: () => void) => pending.push(window.setTimeout(fn, sec * 1000));
const look = () => save.cosmetics.equipped;
/** i번째 두더지 의상. 0번은 대장 */
const moleCostume = (i: number) => (i === 0 ? look().costume : save.moleCostumes[i] ?? 'costume.none');
const lookFull = (): LookFull => ({
  vehicle: save.vehicle,
  paint: look().paint,
  deco: look().deco,
  costume: save.moleJoined ? look().costume : 'costume.none',
  moles: save.moleJoined ? Math.max(1, save.moles) : 0,
  costumes: Array.from({ length: workingMoles(save) }, (_, i) => moleCostume(i)),
});

// ---------- 규칙 ----------

function showRules(onClose?: () => void): void {
  const body = buildRules({ tools: save.equipment.length > 0 || save.moleJoined, villa: hasVehicle(save, 'truck'), big: hasVehicle(save, 'bigTruck') });
  body.append(
    h(
      'div',
      { class: 'modal-actions' },
      h('button', { class: 'btn primary', onclick: () => closeModal() }, TEXT.rules.ok),
    ),
  );
  openModal(body, {
    onClose: () => {
      if (!save.seenRules) {
        save.seenRules = true;
        persist();
      }
      onClose?.();
    },
  });
}

// ---------- 허브 ----------

const hub = new Hub({
  get save() {
    return save;
  },
  persist,
  chooseOffer,
  onTruckBought: () => {
    save.truckCelebrated = true;
    persist();
    openTruckCelebration(lookFull(), () => hub.render());
  },
  openProfileCard: () =>
    void openShareCard(lookFull(), {
      company: save.companyName || TEXT.defaultCompany,
      title: TEXT.card.profileTitle,
      lines: [
        TEXT.card.line2(save.stats.missions, save.stats.leaksFound),
        `${TEXT.vehicles[save.vehicle].name} · ${TEXT.my.moles(Math.max(save.moleJoined ? 1 : 0, save.moles))}`,
      ],
      footer: TEXT.card.footer,
    }),
  showRules: () => showRules(),
  resetAll: () => {
    if (!confirm(TEXT.my.resetConfirm)) return;
    save = newSave();
    persist();
    hub.show('offers');
  },
});

function showHub(tab?: Parameters<Hub['show']>[0]): void {
  pending.forEach(clearTimeout);
  pending = [];
  session = null;
  screenGame.hidden = true;
  screenHub.hidden = false;
  hub.show(tab);
}

function chooseOffer(o: Offer): void {
  if (o.locked || o.comingSoon) return;
  if (save.equipment.length === 0) startGame(o);
  else openLoadout(save, offerName(o), persist, () => startGame(o));
}

// ---------- 현장 ----------

function toolButtons(s: Session): ToolButton[] {
  const list: ToolButton[] = [{ id: 'shovel', count: null }];
  if (s.cfg.probeUses > 0) list.push({ id: 'probe', count: s.uses.probe });
  if (s.cfg.listenerUses > 0) list.push({ id: 'listener', count: s.uses.listener });
  if (s.cfg.thermalUses > 0) list.push({ id: 'thermal', count: s.uses.thermal });
  if (s.cfg.gasUses > 0) list.push({ id: 'gas', count: s.uses.gas });
  return list;
}

function refreshTools(): void {
  if (!session) return;
  hud.setTools(toolButtons(session), tool, look(), pickTool);
}

function pickTool(id: ToolId): void {
  if (!session || session.status !== 'playing') return;
  tool = id;
  refreshTools();
  if (id === 'listener') hud.setMessage(TEXT.tools.pickListener);
  if (id === 'thermal') hud.setMessage(TEXT.tools.pickThermal);
  if (id === 'probe') hud.setMessage(TEXT.tools.pickProbe);
  if (id === 'gas') hud.setMessage(TEXT.tools.pickGas);
}

function startGame(o: Offer): void {
  pending.forEach(clearTimeout);
  pending = [];
  offer = o;
  const missionIndex = o.storyIndex ?? 99;
  const seed = overrides.seed ?? randomSeed();
  const cfg = buildRunConfig(missionIndex, overrides, {
    moleJoined: save.moleJoined,
    moles: save.moles,
    loadout: save.loadout,
    params: o.params,
    site: o.site,
    house: o.house,
  });
  session = createSession(missionIndex, seed, cfg);
  nextChat = 0;
  bubbleUntil = 0;
  crew = cfg.moleWithYou
    ? spawnCrew(session, Array.from({ length: Math.max(1, homeMoles(save)) }, (_, i) => moleCostume(i)), Math.random)
    : [];
  tool = 'shovel';
  endAt = null;
  moleShow = null;
  renderer.clearEffects();

  screenHub.hidden = true;
  screenGame.hidden = false;
  hud.hideResult();
  hud.hideBubble();
  hud.setMission(offerName(o));
  hud.setMessage(offerIntro(o));
  hud.showHint(o.storyIndex === 0);
  hud.showMoleBadge(save.moleJoined, look().costume);
  refreshTools();
  updateCounts();
  hud.fitField();
  dev?.refresh();

  // 첫 의뢰에서는 규칙 설명을 한 번 먼저 보여 준다
  if (!save.seenRules) showRules();
}

function updateCounts(): void {
  if (!session) return;
  hud.setCounts(foundCount(session), session.field.leaks.length, session.digsLeft);
}

function stageMessage(stage: number, trend: 1 | 0 | -1 | null): string {
  let text = TEXT.stage[stage];
  if (session?.missionIndex === 0) text += TEXT.tutorial[stage];
  else if (trend === 1) text += ' ' + TEXT.trendWetter;
  else if (trend === -1) text += ' ' + TEXT.trendDrier;
  return text;
}

function onTap(clientX: number, clientY: number): void {
  const s = session;
  if (!s || s.status !== 'playing' || isModalOpen()) return;
  const p = hud.toField(clientX, clientY);
  if (p.x < 0 || p.y < 0 || p.x >= W || p.y >= H) return;
  hud.showHint(false);

  if (tool === 'listener') {
    const r = listen(s, p.x, p.y);
    if (!r) return;
    renderer.ping(r.x, r.y, s.cfg.listenerRadius, r.level, now());
    hud.setMessage(TEXT.tools.listen[r.level], r.level >= 2 ? 'good' : 'normal');
    tool = 'shovel';
    refreshTools();
    return;
  }
  if (tool === 'probe') {
    const r = probe(s, p.x, p.y);
    if (!r) {
      hud.setMessage(TEXT.yard.blocked, 'warn');
      return;
    }
    hud.setMessage(TEXT.tools.probeResult(TEXT.stage[r.stage]), r.stage >= 3 ? 'good' : 'normal');
    renderer.spawnDig(r.x, r.y, r.stage, 'effect.dirt');
    tool = 'shovel';
    refreshTools();
    return;
  }
  if (tool === 'gas') {
    const r = traceGas(s, p.x, p.y);
    if (!r) return;
    hud.setMessage(TEXT.tools.gasResult(TEXT.tools.dirs[r.dir]), 'good');
    tool = 'shovel';
    refreshTools();
    return;
  }
  if (tool === 'thermal') {
    const cold = scanThermal(s, p.x, p.y);
    if (cold === null) return;
    const hot = s.field.site?.kind === 'bath';
    hud.setMessage(hot ? TEXT.tools.thermalHot(cold) : TEXT.tools.thermalResult(cold), cold > 0.35 ? 'good' : 'normal');
    tool = 'shovel';
    refreshTools();
    return;
  }

  const out = dig(s, p.x, p.y);
  if (out.kind === 'ignored') return;
  if (out.kind === 'blocked') {
    hud.setMessage(s.field.site ? TEXT.villa.blocked : TEXT.yard.blocked, 'warn');
    return;
  }
  if (out.kind === 'cat') {
    hud.setMessage(TEXT.yard.cat, 'normal');
    say([TEXT.yard.catBubble], out.to.x, out.to.y - 8, 1, true);
    const m = crew[0];
    if (m && Math.random() < 0.5) later(1.1, () => say(TEXT.moleTalk.cat, m.x, m.y - 8));
    return;
  }
  if (out.kind === 'already') {
    hud.setMessage(TEXT.already, 'warn');
    return;
  }
  renderer.swing(out.x, out.y, now());
  afterDig(out);
}

function afterDig(out: Extract<DigOutcome, { kind: 'dug' }>): void {
  const s = session;
  if (!s) return;
  renderer.spawnDig(out.x, out.y, out.stage, look().effect);
  out.newlyFound.forEach((i) => {
    const l = s.field.leaks[i];
    renderer.spawnWater(l.x, l.y);
  });
  updateCounts();
  refreshTools();

  const total = s.field.leaks.length;
  let msg =
    out.newlyFound.length > 0 ? TEXT.found(foundCount(s), total) : stageMessage(out.stage, out.trend);
  if (out.cost > 1) {
    const k = s.field.site?.kind;
    const why = k === 'bath' ? TEXT.villa.tile : k === 'shops' ? TEXT.villa.asphalt : k === 'villa' ? TEXT.villa.paved : TEXT.yard.costly;
    msg = `${why} ${msg}`;
  }
  if (out.sniff) {
    msg += ` ${TEXT.mole.sniff}`;
    hud.sniff();
  }
  const tone = out.newlyFound.length > 0 ? 'good' : 'normal';

  let endDelay = 0;
  if (out.moleAppeared) {
    const dur = GAME.mole.showSeconds;
    moleShow = { x: out.x, y: out.y, start: now(), duration: dur };
    hud.setMessage(TEXT.mole.appear, 'good');
    say(TEXT.moleTalk.wake, out.x, out.y - 10, GAME.mole.showSeconds * 0.55, true);
    later(GAME.mole.showSeconds * 0.55, () => say(TEXT.moleTalk.join, out.x, out.y - 10, GAME.mole.showSeconds * 0.45, true));
    save.moleJoined = true;
    save.moles = Math.max(1, save.moles);
    startIdleClock(save, Date.now());
    persist();
    later(dur, () => {
      hud.hideBubble();
      hud.showMoleBadge(true, look().costume);
      addCrewMole(out.x, out.y);
      if (session?.status === 'playing') hud.setMessage(`${TEXT.mole.joined} ${msg}`, tone);
    });
    endDelay = dur;
  } else if (out.extraMole) {
    save.moles = Math.max(1, save.moles) + 1;
    persist();
    // 새 두더지도 이번 현장에서 바로 한 번 거든다
    later(2, () => addCrewMole(out.x, out.y));
    moleShow = { x: out.x, y: out.y, start: now(), duration: 2 };
    say(Math.random() < 0.5 ? TEXT.moleTalk.wake : TEXT.moleTalk.join, out.x, out.y - 10, 2, true);
    hud.setMessage(TEXT.mole.extra(save.moles), 'good');
    later(2, () => hud.hideBubble());
    endDelay = 1;
  } else {
    hud.setMessage(msg, tone);
  }

  if (out.status !== 'playing') later(endDelay, () => endOrOfferAd(out.status === 'won'));
}

/** 두더지 한 마리가 현장에 합류: 그 몫만큼 팔 횟수가 늘고 돌아다니기 시작 */
function addCrewMole(x: number, y: number): void {
  const s = session;
  if (!s || s.status !== 'playing') return;
  s.uses.mole = Math.min(GAME.mole.maxDigsPerSite, s.uses.mole + GAME.mole.digsPerSite);
  if (crew.length >= GAME.mole.maxOnField) return;
  const t = pickTarget(s, { x, y }, Math.random);
  crew.push({ x, y, tx: t.x, ty: t.y, state: 'rest', timer: 0.3, face: 1, costume: moleCostume(crew.length) });
}

// ---------- 두더지 말풍선 ----------

let lastLine = '';
let nextChat = 0;
let bubbleUntil = 0;

/** 목록에서 하나 (바로 전 대사는 피한다) */
function pickLine(list: string[]): string {
  const pool = list.length > 1 ? list.filter((l) => l !== lastLine) : list;
  lastLine = pool[Math.floor(Math.random() * pool.length)];
  return lastLine;
}

/** 두더지가 한마디. 다른 말풍선이 떠 있으면 force일 때만 덮는다 */
function say(list: string[], x: number, y: number, seconds = 1.8, force = false): void {
  const t = now();
  if (!force && t < bubbleUntil) return;
  bubbleUntil = t + seconds;
  hud.showBubble(pickLine(list), x, y);
  later(seconds, () => {
    if (now() >= bubbleUntil - 0.01) hud.hideBubble();
  });
}

/** 현장에서 가끔 아무 두더지나 수다 */
function crewChatter(): void {
  const s = session;
  if (!s || s.status !== 'playing' || crew.length === 0) return;
  const t = now();
  if (nextChat === 0) nextChat = t + 6 + Math.random() * 4;
  if (t < nextChat) return;
  nextChat = t + 9 + Math.random() * 7;
  const m = crew[Math.floor(Math.random() * crew.length)];
  say(TEXT.moleTalk.chatter, m.x, m.y - 8);
}

/** 돌아다니던 두더지가 알아서 판 자리 */
function crewDig(m: CrewMole): void {
  const s = session;
  if (!s) return;
  const out = dig(s, Math.round(m.x), Math.round(m.y), true);
  if (out.kind !== 'dug') return;
  renderer.spawnDig(out.x, out.y, out.stage, look().effect);
  updateCounts();
  if (out.newlyFound.length > 0) {
    out.newlyFound.forEach((i) => renderer.spawnWater(s.field.leaks[i].x, s.field.leaks[i].y));
    hud.setMessage(TEXT.mole.crewFound, 'good');
    say(TEXT.moleTalk.found, out.x, out.y - 8, 1.8, true);
  } else if (out.sniff) {
    hud.setMessage(TEXT.mole.crewSniff, 'good');
    hud.sniff();
    say(TEXT.moleTalk.sniff, out.x, out.y - 8, 1.6, true);
  } else if (out.stage >= 2) {
    hud.setMessage(TEXT.mole.crewWet(TEXT.stage[out.stage]), 'normal');
    say(TEXT.moleTalk.wet, out.x, out.y - 8);
  } else if (Math.random() < 0.5) {
    say(TEXT.moleTalk.dry, out.x, out.y - 8, 1.4);
  }
  if (out.status !== 'playing') later(0.6, () => finish(out.status === 'won'));
}

/** 실패했으면 한 번은 광고 보고 이어 하기를 권한다 */
function endOrOfferAd(won: boolean): void {
  const s = session;
  if (won || !s || s.adUsed) return finish(won);
  const A = TEXT.ad;
  const body = h(
    'div',
    {},
    h('h2', {}, A.title),
    h('p', {}, A.ask(GAME.ads.extraDigs)),
    h(
      'div',
      { class: 'modal-actions' },
      h('button', { class: 'btn', onclick: () => { closeModal(); finish(false); } }, A.giveUp),
      h('button', { class: 'btn primary', onclick: () => playAd() }, A.watch),
    ),
  );
  openModal(body, { dismissable: false });
}

/** 광고 자리: 실제 광고를 붙이기 전까지는 몇 초 기다리기만 한다 */
function playAd(): void {
  const A = TEXT.ad;
  let left = GAME.ads.placeholderSeconds;
  const label = h('p', { class: 'ad-box' }, A.playing(left));
  openModal(h('div', {}, label), { dismissable: false });
  const tick = window.setInterval(() => {
    left--;
    label.textContent = A.playing(Math.max(0, left));
    if (left > 0) return;
    clearInterval(tick);
    closeModal();
    const s = session;
    if (!s || !continueWithExtraDigs(s, GAME.ads.extraDigs)) return;
    updateCounts();
    refreshTools();
    hud.setMessage(A.done(GAME.ads.extraDigs), 'good');
  }, 1000);
}

function finish(won: boolean): void {
  const s = session;
  const o = offer;
  if (!s || !o) return;
  endAt = now();
  const total = s.field.leaks.length;
  const found = foundCount(s);
  const reward = applyResult(save, {
    won,
    digsLeft: s.digsLeft,
    found,
    base: o.base,
    storyIndex: o.storyIndex,
    key: o.storyIndex === null ? o.key : undefined,
  });
  lastReward = reward;
  persist();

  const share = () =>
    void openShareCard(lookFull(), {
      company: save.companyName || TEXT.defaultCompany,
      title: TEXT.card.winTitle(offerName(o)),
      lines: [
        TEXT.card.line1(total, s.digsLeft),
        `+${lastReward.total} ${TEXT.coin}`,
        TEXT.card.line2(save.stats.missions, save.stats.leaksFound),
      ],
      footer: `${TEXT.card.footer} · ${new Date().toLocaleDateString('ko-KR')}`,
    });

  // 끝나면 두더지 한 마리가 한마디
  const m = crew[0];
  if (m) say(won ? TEXT.moleTalk.win : TEXT.moleTalk.lose, m.x, m.y - 8, GAME.resultDelay + 1.5, true);
  later(GAME.resultDelay, () =>
    hud.showResult({
      won,
      title: won ? TEXT.result.winTitle : TEXT.result.loseTitle,
      summary: won ? TEXT.result.winSummary(total, s.digsLeft) : TEXT.result.loseSummary(found, total),
      reward: TEXT.result.reward(reward.total, reward.base, reward.bonus, won),
      hasRain: s.field.rains.length > 0,
      buttons: won
        ? [
            { label: TEXT.buttons.share, onClick: share },
            { label: TEXT.buttons.list, primary: true, onClick: () => showHub('offers') },
          ]
        : [
            { label: TEXT.buttons.list, onClick: () => showHub('offers') },
            { label: TEXT.buttons.retry, primary: true, onClick: () => startGame(o) },
          ],
    }),
  );
}

hud.onLeave(() => {
  if (session?.status === 'playing' && !confirm(TEXT.leaveConfirm)) return;
  showHub('offers');
});
hud.onHelp(() => showRules());

hud.canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  onTap(e.clientX, e.clientY);
});

// ---------- 개발용 ----------

const dev = setupDev({
  current: () => ({
    mission: offer?.storyIndex ?? Math.min(save.storyIndex, GAME.missions.length - 1),
    seed: session?.field.seed ?? 0,
    radius: session?.cfg.shovelRadius ?? GAME.shovel.radius,
    digs: session?.cfg.digs ?? 0,
    leaks: session?.cfg.leaks ?? 0,
    rains: session?.cfg.rains ?? 0,
  }),
  apply: (mission, o) => {
    overrides = o;
    const story = Math.min(mission, GAME.missions.length - 1);
    const base = listOffers({ ...save, storyIndex: story })[0];
    const isStory = mission < GAME.missions.length;
    startGame({ ...base, kind: isStory ? 'story' : 'yard', storyIndex: isStory ? mission : null });
  },
  reset: () => {
    overrides = {};
    if (offer) startGame(offer);
  },
  setXray: (on) => {
    xray = on;
  },
  addCoins: () => {
    save.coins += 500;
    persist();
    hub.render();
  },
});

// ---------- 루프 ----------

window.addEventListener('resize', () => hud.fitField());
window.visualViewport?.addEventListener('resize', () => hud.fitField());

function frame(): void {
  const tNow = now();
  const dt = Math.min(0.1, Math.max(0, tNow - lastFrame));
  lastFrame = tNow;
  if (session && !screenGame.hidden && !isModalOpen()) {
    stepCrew(session, crew, dt, Math.random, crewDig);
    crewChatter();
  }
  if (session && !screenGame.hidden) {
    renderer.render(
      {
        session,
        xray,
        endAt,
        revealSpeed: GAME.revealSpeed,
        mole: moleShow,
        crew,
        look: { costume: look().costume, shovel: look().shovel, effect: look().effect },
      },
      now(),
    );
  }
  requestAnimationFrame(frame);
}

// 처음 켰을 때는 항상 메인 화면
showHub('offers');
hud.fitField();
requestAnimationFrame(frame);
