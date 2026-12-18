import './style.css';
import { GAME } from './config/game';
import { randomSeed } from './core/rng';
import { buildRunConfig, type Overrides } from './core/runConfig';
import { createSession, dig, foundCount, type Session } from './core/session';
import { FieldRenderer, type MoleShow } from './render/scene';
import { TEXT } from './text/ko';
import { setupDev } from './ui/dev';
import { Hud } from './ui/hud';

const W = GAME.field.width;
const H = GAME.field.height;

const hud = new Hud(W, H);
const renderer = new FieldRenderer(hud.canvas, W, H);

let missionIndex = 0;
let session: Session;
let overrides: Overrides = {};
let moleJoined = false;
let xray = false;
let endAt: number | null = null;
let moleShow: MoleShow | null = null;
let pending: number[] = [];

const now = () => performance.now() / 1000;
const later = (sec: number, fn: () => void) => pending.push(window.setTimeout(fn, sec * 1000));

function missionText(index: number) {
  const m = TEXT.missions[index];
  return m ?? { name: TEXT.missionName(index), intro: TEXT.missionIntro };
}

function start(index: number): void {
  pending.forEach(clearTimeout);
  pending = [];
  missionIndex = index;
  const seed = overrides.seed ?? randomSeed();
  session = createSession(index, seed, buildRunConfig(index, overrides, moleJoined));
  endAt = null;
  moleShow = null;
  renderer.clearEffects();

  const mt = missionText(index);
  hud.hideResult();
  hud.hideBubble();
  hud.setMission(mt.name);
  hud.setMessage(mt.intro);
  hud.showHint(session.digs.length === 0 && index === 0);
  hud.showMoleBadge(moleJoined);
  updateCounts();
  dev?.refresh();
}

function updateCounts(): void {
  hud.setCounts(foundCount(session), session.field.leaks.length, session.digsLeft);
}

function stageMessage(stage: number, trend: 1 | 0 | -1 | null): string {
  let text = TEXT.stage[stage];
  if (missionIndex === 0) text += TEXT.tutorial[stage];
  else if (trend === 1) text += ' ' + TEXT.trendWetter;
  else if (trend === -1) text += ' ' + TEXT.trendDrier;
  return text;
}

function onTap(clientX: number, clientY: number): void {
  if (!session || session.status !== 'playing') return;
  const p = hud.toField(clientX, clientY);
  if (p.x < 0 || p.y < 0 || p.x >= W || p.y >= H) return;
  const out = dig(session, p.x, p.y);
  if (out.kind === 'ignored') return;
  hud.showHint(false);
  if (out.kind === 'already') {
    hud.setMessage(TEXT.already, 'warn');
    return;
  }

  renderer.spawnDirt(out.x, out.y, out.stage);
  out.newlyFound.forEach((i) => {
    const l = session.field.leaks[i];
    renderer.spawnWater(l.x, l.y);
  });
  updateCounts();

  const total = session.field.leaks.length;
  const msg =
    out.newlyFound.length > 0
      ? TEXT.found(foundCount(session), total)
      : stageMessage(out.stage, out.trend);
  const tone = out.newlyFound.length > 0 ? 'good' : 'normal';

  let endDelay = 0;
  if (out.moleAppeared) {
    const dur = GAME.mole.showSeconds;
    moleShow = { x: out.x, y: out.y, start: now(), duration: dur };
    hud.setMessage(TEXT.mole.appear, 'good');
    hud.showBubble(TEXT.mole.bubble, out.x, out.y - 10);
    moleJoined = true;
    later(dur, () => {
      hud.hideBubble();
      hud.showMoleBadge(true);
      if (session.status === 'playing') hud.setMessage(`${TEXT.mole.joined} ${msg}`, tone);
    });
    endDelay = dur;
  } else {
    hud.setMessage(msg, tone);
  }

  if (out.status !== 'playing') {
    later(endDelay, () => finish(out.status === 'won'));
  }
}

function finish(won: boolean): void {
  endAt = now();
  const total = session.field.leaks.length;
  later(GAME.resultDelay, () =>
    hud.showResult({
      won,
      title: won ? TEXT.result.winTitle : TEXT.result.loseTitle,
      summary: won
        ? TEXT.result.winSummary(total, session.digsLeft)
        : TEXT.result.loseSummary(foundCount(session), total),
      hasRain: session.field.rains.length > 0,
      showNext: won,
    }),
  );
}

hud.onRetry(() => start(missionIndex));
hud.onNext(() => start(missionIndex + 1));

hud.canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  onTap(e.clientX, e.clientY);
});

const dev = setupDev({
  current: () => ({
    mission: missionIndex,
    seed: session.field.seed,
    radius: session.cfg.shovelRadius,
    digs: session.cfg.digs,
    leaks: session.cfg.leaks,
    rains: session.cfg.rains,
  }),
  apply: (mission, o) => {
    overrides = o;
    moleJoined = false;
    start(mission);
  },
  reset: () => {
    overrides = {};
    moleJoined = false;
    start(missionIndex);
  },
  setXray: (on) => {
    xray = on;
  },
});

window.addEventListener('resize', () => hud.fitField());
window.visualViewport?.addEventListener('resize', () => hud.fitField());

function frame(): void {
  renderer.render(
    { session, xray, endAt, revealSpeed: GAME.revealSpeed, mole: moleShow },
    now(),
  );
  requestAnimationFrame(frame);
}

start(0);
hud.fitField();
requestAnimationFrame(frame);
