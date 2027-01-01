import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLock, push, letGo, selectPin, setTension, bindingPin, driverSpan, CHAMBER, H, TENSION } from '../src/lock.js';
import { LEVELS } from '../src/levels.js';

const lock = (pins, order) => createLock({ pins, order });
const pushN = (s, n) => { let e; for (let k = 0; k < n; k++) e = push(s); return e; };

test('without tension pins just spring back and nothing sets', () => {
  const s = lock([{ gaps: [3] }], [0]);
  assert.equal(pushN(s, 3), 'free');
  assert.equal(letGo(s), 'fall');
  assert.equal(s.pins[0].set, false);
  assert.equal(s.pins[0].lift, 0);
});

test('only the binding pin feels stiff; others are springy', () => {
  const s = lock([{ gaps: [3] }, { gaps: [4] }], [1, 0]);
  setTension(s, TENSION.FIRM);
  assert.equal(bindingPin(s), 1);
  assert.equal(push(s), 'springy');
  selectPin(s, 1);
  assert.equal(push(s), 'stiff');
});

test('binding pin sets at the shear line and the next pin binds', () => {
  const s = lock([{ gaps: [3] }, { gaps: [2] }], [1, 0]);
  setTension(s, TENSION.FIRM);
  selectPin(s, 1);
  assert.equal(pushN(s, 2), 'click');
  assert.equal(letGo(s), 'set');
  assert.equal(bindingPin(s), 0);
  selectPin(s, 0);
  pushN(s, 3);
  assert.equal(letGo(s), 'open');
  assert.equal(s.open, true);
});

test('friction holds a binding pin that is short of the shear line', () => {
  const s = lock([{ gaps: [5] }], [0]);
  setTension(s, TENSION.FIRM);
  pushN(s, 2);
  assert.equal(letGo(s), 'hold');
  assert.equal(s.pins[0].lift, 2);
});

test('pushing past the click oversets and only dropping tension clears it', () => {
  const s = lock([{ gaps: [3] }, { gaps: [4] }], [0, 1]);
  setTension(s, TENSION.FIRM);
  pushN(s, 3);
  assert.equal(push(s), 'overset');
  assert.equal(push(s), 'jammed');
  assert.equal(letGo(s), 'jammed');
  assert.equal(setTension(s, TENSION.OFF), 'drop');
  assert.equal(s.jammed, false);
  assert.equal(s.pins[0].lift, 0);
});

test('a set pin can be overset by pushing its key pin through', () => {
  const s = lock([{ gaps: [2] }, { gaps: [4] }], [0, 1]);
  setTension(s, TENSION.FIRM);
  pushN(s, 2); letGo(s);
  assert.equal(pushN(s, 2), 'free');
  assert.equal(push(s), 'overset');
});

test('light tension sets pins just like firm tension (real picking uses light tension)', () => {
  const s = lock([{ gaps: [2] }, { gaps: [3] }], [0, 1]);
  setTension(s, TENSION.LIGHT);
  assert.equal(pushN(s, 2), 'click');
  assert.equal(letGo(s), 'set');
  assert.equal(s.pins[0].set, true);
  selectPin(s, 1);
  pushN(s, 3);
  assert.equal(letGo(s), 'open');
});

test('tutorial repro: light tension, pin 2 to its click, let go sets it', () => {
  const s = createLock(LEVELS[0]);
  setTension(s, TENSION.LIGHT); selectPin(s, 1);
  assert.equal(pushN(s, 6), 'click');
  assert.equal(letGo(s), 'set');
});

test('cutaway: at rest every driver crosses the shear line in every level', () => {
  for (const lv of LEVELS) lv.pins.forEach((q, i) => {
    const p = createLock(lv).pins[i];
    const { top, bottom } = driverSpan(p, 0);
    assert.ok(top < 0 && bottom > 0, `${lv.name} pin ${i + 1}: driver ${top}..${bottom}`);
    // fully lifted it still fits below the chamber top
    assert.ok(driverSpan(p, H).top >= -CHAMBER, `${lv.name} pin ${i + 1} hits the ceiling`);
    // at its gap the driver bottom sits on the shear line
    assert.equal(driverSpan(p, p.gaps[0]).bottom, 0);
  });
});

test('spool: false set, counter-rotation under firm, passes under light', () => {
  const s = lock([{ gaps: [5], spool: true }], [0]);
  setTension(s, TENSION.FIRM);
  assert.equal(pushN(s, 3), 'falseset');
  assert.equal(push(s), 'counter');
  assert.equal(s.pins[0].lift, 3);
  setTension(s, TENSION.LIGHT);
  assert.equal(pushN(s, 2), 'click');
  assert.equal(letGo(s), 'open');
});

test('master wafer: either gap sets the pin', () => {
  for (const n of [2, 5]) {
    const s = lock([{ gaps: [2, 5] }], [0]);
    setTension(s, TENSION.FIRM);
    assert.equal(pushN(s, n), 'click');
    assert.equal(letGo(s), 'open');
  }
  const s = lock([{ gaps: [2, 5] }], [0]);
  setTension(s, TENSION.FIRM);
  assert.equal(pushN(s, 3), 'stiff');
  assert.equal(letGo(s), 'hold');
  pushN(s, 2);
  assert.equal(push(s), 'overset');
});

test('applying tension with the binding pin already too high traps it', () => {
  const s = lock([{ gaps: [2] }], [0]);
  pushN(s, 4);
  assert.equal(setTension(s, TENSION.FIRM), 'overset');
});

test('the chamber has a ceiling', () => {
  const s = lock([{ gaps: [3] }, { gaps: [3] }], [0, 1]);
  setTension(s, TENSION.FIRM);
  selectPin(s, 1);
  pushN(s, H);
  assert.equal(push(s), 'stuck');
});

test('every level is well formed', () => {
  assert.ok(LEVELS.length >= 13, 'tutorial plus at least 12 locks');
  for (const lv of LEVELS) {
    const n = lv.pins.length;
    assert.deepEqual(lv.order.slice().sort(), [...Array(n).keys()], lv.name);
    for (const p of lv.pins) {
      for (const g of p.gaps) assert.ok(g >= 1 && g < H, lv.name);
      if (p.spool) assert.ok(Math.max(...p.gaps) >= 3, lv.name);
    }
  }
  assert.ok(LEVELS.some((l) => l.pins.some((p) => p.spool)));
  assert.ok(LEVELS.some((l) => l.pins.some((p) => p.gaps.length > 1)));
});
