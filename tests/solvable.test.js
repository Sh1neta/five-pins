// Proof that every lock can be opened: breadth-first search over every state the
// real rules can reach, using only the moves a player has.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLock, push, letGo, selectPin, setTension } from '../src/lock.js';
import { LEVELS } from '../src/levels.js';

const key = (s) => [s.tension, s.pick, s.jammed ? 1 : 0,
  ...s.pins.map((p) => `${p.lift}.${p.set ? p.setAt : '-'}`)].join('|');

function moves(n) {
  const m = [['push'], ['letGo'], ['tension', 0], ['tension', 1], ['tension', 2]];
  for (let i = 0; i < n; i++) m.push(['select', i]);
  return m;
}

function apply(s, [m, a]) {
  if (m === 'push') return push(s);
  if (m === 'letGo') return letGo(s);
  if (m === 'tension') return setTension(s, a);
  return selectPin(s, a);
}

export function solve(level) {
  const start = createLock(level);
  const seen = new Set([key(start)]);
  let frontier = [{ s: start, path: [] }];
  const all = moves(level.pins.length);
  while (frontier.length) {
    const next = [];
    for (const { s, path } of frontier) {
      for (const mv of all) {
        const t = structuredClone(s);
        apply(t, mv);
        if (t.open) return path.concat([mv]);
        const k = key(t);
        if (!seen.has(k)) { seen.add(k); next.push({ s: t, path: path.concat([mv]) }); }
      }
    }
    frontier = next;
  }
  return null;
}

for (const [i, lv] of LEVELS.entries()) {
  test(`lock ${i} "${lv.name}" can be opened`, () => {
    const path = solve(lv);
    assert.ok(path, 'no sequence of moves opens this lock');
    // Replay the found path on a fresh lock to be sure it really opens it.
    const s = createLock(lv);
    for (const mv of path) apply(s, mv);
    assert.equal(s.open, true);
  });
}

test('locks get harder: the last locks need more moves than the first ones', () => {
  const len = LEVELS.map((lv) => solve(lv).length);
  assert.ok(len[len.length - 1] > len[1], `shortest solutions: ${len.join(', ')}`);
  assert.ok(Math.max(...len.slice(1, 5)) < Math.max(...len.slice(9)), `shortest solutions: ${len.join(', ')}`);
});
