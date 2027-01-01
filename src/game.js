import { createLock, push, letGo, selectPin, setTension, bindingPin, inSpoolZone, driverSpan, CHAMBER, H, TENSION } from './lock.js';
import { LEVELS } from './levels.js';
import { play, setMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const g = canvas.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

// ---- saved progress ----
const SAVE_KEY = 'five-pins.save.v1';
let save = { unlocked: 0, best: {}, muted: false, level: 0 };
try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { /* private mode: play unsaved */ }
const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ } };

const MSG = {
  free: 'No tension: the pin rides up freely and will fall back when you let go.',
  springy: 'Springy: this pin moves freely. It is not binding yet.',
  stiff: 'Stiff: this pin binds against the plug. Push it slowly.',
  click: 'Click! The gap is on the shear line. Let go now.',
  falseset: 'The plug turned a little more: a false set. A spool waist sits in the shear line.',
  counter: 'The plug pushes back at you. Ease to light tension to get the spool past.',
  overset: 'Overset! A key pin is stuck above the shear line. Turn tension off and start again.',
  jammed: 'Jammed by an overset pin. Turn tension off to reset.',
  set: 'Pin set: its driver rests on the plug. The next pin binds now.',
  hold: 'Friction holds the binding pin where you left it.',
  fall: 'The spring pushes the pin back down.',
  drop: 'Tension off: every pin falls back down.',
  open: 'Open! The plug turns.',
  stuck: 'That is the top of the chamber.',
};

// Tutorial: each step is done when its test passes.
const STEPS = [
  ['Press Light (X) or Firm (C). The wrench now tries to turn the plug.', (s) => s.tension !== TENSION.OFF],
  ['Push pin 1 (tap it or press Up). It is springy: not binding.', (s, e, seen) => seen.springy || s.pins[1].lift > 0 || s.pins[1].set],
  ['Pick pin 2 (tap it or press Right) and push. It feels stiff: it binds.', (s) => s.pins[1].lift > 0 || s.pins[1].set],
  ['Push pin 2 step by step until the gold and silver split meets the green shear line. Click!', (s, e, seen) => seen.click || s.pins[1].set],
  ['Stop. Let go (Down key or Let go). The driver stays up: the pin is set.', (s) => s.pins[1].set],
  ['Now pin 1 binds. Push it to its click and let go. Too far oversets it: then press Off and retry.', (s) => s.open],
];

let idx = Math.min(save.level || 0, save.unlocked);
let s, tut, seen, floater, shown;

function load(i) {
  idx = i; save.level = i; store();
  const lv = LEVELS[i];
  s = createLock(lv);
  tut = 0; seen = {}; floater = null;
  shown = s.pins.map(() => ({ key: 0, drv: 0 }));
  $('lock-name').textContent = i === 0 ? 'Tutorial: ' + lv.name : `Lock ${i} of ${LEVELS.length - 1}: ${lv.name}`;
  $('intro').textContent = lv.intro || '';
  $('steps').hidden = i !== 0;
  $('status').textContent = 'Put tension on the plug to begin.';
  update('none');
}

// ---- actions ----
function act(ev) {
  if (ev === 'none') return update(ev);
  play(ev);
  if (ev === 'tension') $('status').textContent = s.tension === TENSION.FIRM
    ? 'Firm tension: the plug turns a hair and the first pin binds.'
    : 'Light tension: how real pickers work. Pins set, and spool pins can get past.';
  else if (MSG[ev]) $('status').textContent = MSG[ev];
  seen[ev] = true;
  const PIN_WORDS = ['springy', 'stiff', 'click', 'falseset', 'counter', 'overset', 'set'];
  floater = { text: PIN_WORDS.includes(ev) ? ev.replace('falseset', 'false set') : '', pin: s.pick, t: performance.now() };
  update(ev);
  if (ev === 'open') win();
}

const doPush = () => act(push(s));
const doLetGo = () => act(letGo(s));
const doSelect = (i) => act(selectPin(s, (i + s.pins.length) % s.pins.length));
const doTension = (t) => act(setTension(s, t));

function win() {
  const best = save.best[idx];
  if (best === undefined || s.pushes < best) save.best[idx] = s.pushes;
  save.unlocked = Math.max(save.unlocked, Math.min(idx + 1, LEVELS.length - 1));
  store();
  const last = idx === LEVELS.length - 1;
  $('win-text').textContent = `Opened with ${s.pushes} pushes. Best: ${save.best[idx]}.` +
    (last ? ' That was the last lock. You now know how a pin tumbler lock works.' : '');
  $('nextlock-btn').hidden = last;
  setTimeout(() => { $('win').showModal(); $(last ? 'again-btn' : 'nextlock-btn').focus(); }, reduce.matches ? 0 : 700);
}

// ---- hold-to-push repeat ----
let repeat = null;
function startPush() { stopPush(); doPush(); repeat = setTimeout(function tick() { doPush(); repeat = setTimeout(tick, 170); }, 380); }
function stopPush() { clearTimeout(repeat); repeat = null; }

// ---- UI state ----
function update() {
  while (STEPS[tut] && STEPS[tut][1](s, null, seen)) tut++;
  if (idx === 0) {
    $('steps').innerHTML = STEPS.map(([t], k) => `<li class="${k < tut ? 'done' : k === tut ? 'now' : ''}">${t}</li>`).join('');
  }
  document.querySelectorAll('.tension button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.t === s.tension)));
  $('pushes').textContent = s.pushes;
  $('best').textContent = save.best[idx] !== undefined ? `(best ${save.best[idx]})` : '';
  $('pins-text').textContent = s.pins.map((p, i) =>
    `Pin ${i + 1}${i === s.pick ? ' (picked)' : ''}: ${p.set ? 'set' : 'lifted ' + p.lift}`).join('. ');
  $('mute-btn').textContent = save.muted ? 'Sound off' : 'Sound on';
  $('mute-btn').setAttribute('aria-pressed', String(save.muted));
  setMuted(save.muted);
}

// ---- drawing ----
const W = 760, HT = 440, STEP = 14, SHEAR = 215, KEYWAY = SHEAR + 150, PW = 30;
const colX = (i) => W / 2 + (i - (s.pins.length - 1) / 2) * 105 - 40;
const CH_TOP = SHEAR - CHAMBER * STEP;

function fit() {
  const r = devicePixelRatio || 1;
  canvas.width = W * r; canvas.height = HT * r;
  g.setTransform(r, 0, 0, r, 0, 0);
}

function rotation() {
  if (s.open) return 90;
  if (s.tension === TENSION.OFF) return 0;
  const b = bindingPin(s);
  const sets = s.pins.filter((p) => p.set).length;
  const fs = b >= 0 && inSpoolZone(s.pins[b]) ? 4 : 0;
  return (s.tension === TENSION.FIRM ? 2 : 1) + sets * 1.5 + fs;
}

function spring(x, y0, y1) {
  g.strokeStyle = '#8a94a3'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y0);
  const n = 9;
  for (let k = 1; k <= n; k++) g.lineTo(x + (k % 2 ? -10 : 10) * (k === n ? 0 : 1), y0 + (y1 - y0) * k / n);
  g.stroke();
}

function driver(x, yBottom, len, isSpool) {
  g.fillStyle = '#c9d1db';
  if (!isSpool) { g.fillRect(x - PW / 2, yBottom - len, PW, len); return; }
  const f1 = STEP * 1.5, waist = STEP * 1.8;
  g.fillRect(x - PW / 2, yBottom - f1, PW, f1);
  g.fillRect(x - PW / 4, yBottom - f1 - waist, PW / 2, waist);
  g.fillRect(x - PW / 2, yBottom - len, PW, len - f1 - waist);
}

function draw(now) {
  const ease = reduce.matches ? 1 : 0.35;
  g.clearRect(0, 0, W, HT);
  const rot = rotation();
  const shift = Math.min(rot, 12) * 0.8; // plug shown nudged sideways as it starts to turn

  // housing and plug
  g.fillStyle = '#39424f'; g.fillRect(40, 10, 580, SHEAR - 10);
  g.fillStyle = '#4a5666'; g.fillRect(40 + shift, SHEAR, 580, KEYWAY - SHEAR + 10);
  g.fillStyle = '#0e1116'; g.fillRect(40, KEYWAY + 10, 580, 14); // keyway slot
  const b = bindingPin(s);
  s.pins.forEach((p, i) => {
    const x = colX(i);
    const gaps = p.gaps, hi = gaps[gaps.length - 1], lo = gaps[0];
    g.fillStyle = '#12161c';
    g.fillRect(x - PW / 2 - 2, CH_TOP, PW + 4, SHEAR - CH_TOP);
    g.fillRect(x - PW / 2 - 2 + shift, SHEAR, PW + 4, KEYWAY - SHEAR + 10);
    if (LEVELS[idx].hint && i === b && !s.jammed) {
      g.strokeStyle = '#f6ad55'; g.lineWidth = 3;
      g.strokeRect(x - PW / 2 - 4, CH_TOP, PW + 8, SHEAR - CH_TOP);
    }
    // where each part wants to be, in pixels of rise
    const keyRise = p.lift * STEP;
    const drvRise = p.set ? (p.setAt === hi ? hi : lo) * STEP : keyRise;
    const sh = shown[i];
    sh.key += (keyRise - sh.key) * ease; sh.drv += (drvRise - sh.drv) * ease;
    if (Math.abs(keyRise - sh.key) < 0.3) sh.key = keyRise;
    if (Math.abs(drvRise - sh.drv) < 0.3) sh.drv = drvRise;

    const keyTop = SHEAR + hi * STEP - sh.key;
    const wafer = hi - lo;
    const waferWithDriver = p.set && p.setAt === hi;
    const span = driverSpan(p, sh.drv / STEP);
    const drvBottom = SHEAR + span.bottom * STEP, drvTop = SHEAR + span.top * STEP;
    spring(x, CH_TOP + 2, drvTop);
    driver(x, drvBottom, drvBottom - drvTop, p.spool);
    // key pin: pointed tip at the bottom
    g.fillStyle = '#d9a441';
    const keyBottom = KEYWAY + 6 - sh.key;
    g.beginPath();
    g.moveTo(x - PW / 2, keyTop); g.lineTo(x + PW / 2, keyTop);
    g.lineTo(x + PW / 2, keyBottom - 8); g.lineTo(x, keyBottom); g.lineTo(x - PW / 2, keyBottom - 8);
    g.fill();
    if (wafer) {
      g.fillStyle = '#c27b4a';
      const wTop = waferWithDriver ? drvBottom : keyTop - wafer * STEP;
      g.fillRect(x - PW / 2, wTop, PW, wafer * STEP - 1);
    }
    // labels
    g.fillStyle = i === s.pick ? '#4fd1c5' : '#9aa5b3';
    g.font = '600 15px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText(String(i + 1), x, HT - 20);
    if (p.set) { g.fillStyle = '#68d391'; g.fillText('set', x, HT - 40); }
  });

  // shear line
  g.strokeStyle = '#68d391'; g.lineWidth = 2; g.setLineDash([8, 6]);
  g.beginPath(); g.moveTo(40, SHEAR); g.lineTo(620, SHEAR); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#68d391'; g.font = '12px system-ui, sans-serif'; g.textAlign = 'left';
  g.fillText('shear line', 44, SHEAR - 6);
  g.fillStyle = '#9aa5b3';
  g.fillText('housing', 44, 26); g.fillText('plug', 44 + shift, SHEAR + 18);

  // pick under the chosen pin
  const px = colX(s.pick), tip = KEYWAY + 6 - shown[s.pick].key;
  g.strokeStyle = '#4fd1c5'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, KEYWAY + 18); g.lineTo(px - 24, KEYWAY + 18); g.lineTo(px, tip + 2); g.stroke();
  // tension wrench at the front of the keyway
  g.strokeStyle = s.tension ? '#f6ad55' : '#6b7684'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(8, HT - 30); g.lineTo(28, KEYWAY + 24); g.lineTo(60, KEYWAY + 24); g.stroke();

  // front view of the plug turning
  const cx = 690, cy = 90;
  g.fillStyle = '#39424f'; g.beginPath(); g.arc(cx, cy, 52, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(cx, cy); g.rotate(rot * Math.PI / 180);
  g.fillStyle = '#4a5666'; g.beginPath(); g.arc(0, 0, 36, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#0e1116'; g.fillRect(-4, -8, 8, 30);
  g.restore();
  g.fillStyle = '#9aa5b3'; g.textAlign = 'center'; g.fillText('front view', cx, cy + 70);
  g.fillText(s.open ? 'turned' : rot ? `turned ${rot.toFixed(1)}\u00b0` : 'at rest', cx, cy + 86);
  g.fillText('tension: ' + ['off', 'light', 'firm'][s.tension], cx, cy + 102);

  // short word above the pin that just reacted
  if (floater && floater.text) {
    const age = (now - floater.t) / 900;
    if (age < 1 || reduce.matches) {
      g.globalAlpha = reduce.matches ? 1 : 1 - age;
      g.fillStyle = floater.text === 'overset' ? '#fc8181' : floater.text === 'click' || floater.text === 'set' ? '#68d391' : '#e8ecf1';
      g.font = '600 15px system-ui, sans-serif';
      g.fillText(floater.text, colX(floater.pin), CH_TOP - 6 + (reduce.matches ? 0 : 12 - age * 12) + 14);
      g.globalAlpha = 1;
    }
  }
  if (s.jammed) { g.fillStyle = '#fc8181'; g.font = '600 18px system-ui, sans-serif'; g.fillText('OVERSET - tension off to reset', 330, HT - 60); }
  requestAnimationFrame(draw);
}

// ---- input ----
function pinAt(ev) {
  const r = canvas.getBoundingClientRect();
  const x = (ev.clientX - r.left) * W / r.width;
  let best = -1, d = 60;
  s.pins.forEach((_, i) => { const dd = Math.abs(colX(i) - x); if (dd < d) { d = dd; best = i; } });
  return best;
}
canvas.addEventListener('pointerdown', (ev) => {
  const i = pinAt(ev);
  if (i < 0) return;
  ev.preventDefault();
  canvas.setPointerCapture(ev.pointerId);
  if (i !== s.pick) doSelect(i);
  startPush();
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => canvas.addEventListener(t, stopPush));

const pushBtn = $('push-btn');
pushBtn.addEventListener('pointerdown', (ev) => { ev.preventDefault(); pushBtn.setPointerCapture(ev.pointerId); startPush(); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => pushBtn.addEventListener(t, stopPush));
pushBtn.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); doPush(); } });
$('letgo-btn').addEventListener('click', doLetGo);
$('prev-btn').addEventListener('click', () => doSelect(s.pick - 1));
$('next-btn').addEventListener('click', () => doSelect(s.pick + 1));
document.querySelectorAll('.tension button').forEach((b) => b.addEventListener('click', () => doTension(+b.dataset.t)));

let upHeld = false;
addEventListener('keydown', (ev) => {
  if (document.querySelector('dialog[open]') || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const k = ev.key.toLowerCase();
  if (k === 'arrowup' || k === 'w') { if (!upHeld) { upHeld = true; startPush(); } }
  else if (k === 'arrowdown' || k === 's') doLetGo();
  else if (k === 'arrowleft' || k === 'a') doSelect(s.pick - 1);
  else if (k === 'arrowright' || k === 'd') doSelect(s.pick + 1);
  else if (k >= '1' && k <= '5') { if (+k <= s.pins.length) doSelect(+k - 1); }
  else if (k === 'z') doTension(TENSION.OFF);
  else if (k === 'x') doTension(TENSION.LIGHT);
  else if (k === 'c') doTension(TENSION.FIRM);
  else if (k === ' ') { if (ev.target.tagName === 'BUTTON') return; doTension(s.tension ? TENSION.OFF : TENSION.FIRM); }
  else if (k === 'r') load(idx);
  else if (k === 'm') { save.muted = !save.muted; store(); update(); }
  else return;
  ev.preventDefault();
});
addEventListener('keyup', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'arrowup' || k === 'w') { upHeld = false; stopPush(); }
});
addEventListener('blur', () => { upHeld = false; stopPush(); });

$('mute-btn').addEventListener('click', () => { save.muted = !save.muted; store(); update(); });

function openMenu() {
  $('lock-list').innerHTML = LEVELS.map((lv, i) => {
    const best = save.best[i] !== undefined ? `best ${save.best[i]}` : i <= save.unlocked ? 'not opened' : 'locked';
    return `<button type="button" data-i="${i}" ${i > save.unlocked ? 'disabled' : ''}>${i === 0 ? 'Tutorial' : i + '. ' + lv.name}<span class="best">${best}</span></button>`;
  }).join('');
  $('menu').showModal();
}
$('menu-btn').addEventListener('click', openMenu);
$('lock-list').addEventListener('click', (ev) => {
  const btn = ev.target.closest('button[data-i]');
  if (btn) { $('menu').close(); load(+btn.dataset.i); }
});
$('again-btn').addEventListener('click', () => { $('win').close(); load(idx); });
$('nextlock-btn').addEventListener('click', () => { $('win').close(); load(idx + 1); });

fit();
load(idx);
requestAnimationFrame(draw);
// For automated checks only: read-only view of the current lock.
window.fivePins = { get state() { return s; }, get level() { return idx; } };
