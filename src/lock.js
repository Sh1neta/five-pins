// Pin tumbler lock model. Pure logic, no DOM, so it runs in the browser and in node.
//
// Every pin stack sits in a chamber that crosses the shear line (the thin gap between
// the fixed housing and the plug that turns). "lift" is how many steps the pick has
// pushed the key pin up. A pin stack has one or more "gaps": lifts at which a split
// between two pin parts sits exactly on the shear line.

export const H = 10; // highest lift the chamber allows
export const CHAMBER = 13; // chamber height above the shear line, in lift steps

// Where the driver sits, in steps below the shear line (negative = above it), when the
// stack under it has risen by `rise` steps. It always reaches 2 steps past the lowest gap,
// so at rest it crosses the shear line and blocks the plug, as in a real lock.
export function driverSpan(p, rise) {
  const bottom = p.gaps[0] - rise;
  return { bottom, top: bottom - Math.max(3, p.gaps[0] + 2) };
}

export const TENSION = { OFF: 0, LIGHT: 1, FIRM: 2 };

export function createLock(level) {
  return {
    pins: level.pins.map((p) => ({
      gaps: p.gaps.slice().sort((a, b) => a - b),
      spool: !!p.spool,
      lift: 0,
      set: false,
      setAt: 0,
    })),
    order: level.order.slice(), // binding order: the machining error of this lock
    tension: TENSION.OFF,
    pick: 0,
    jammed: false,
    open: false,
    pushes: 0,
  };
}

const top = (p) => p.gaps[p.gaps.length - 1];

// The pin that binds is the first unset pin in the binding order.
export function bindingPin(s) {
  if (s.tension === TENSION.OFF) return -1;
  const i = s.order.find((k) => !s.pins[k].set);
  return i === undefined ? -1 : i;
}

// Spool driver: its narrow waist crosses the shear line at lift top-2 (a false set),
// and its lower flange at top-1 pushes the plug back. Under firm tension that blocks the
// pick; easing to light tension lets the plug rotate back so the spool can pass.
export function inSpoolZone(p) {
  return p.spool && p.lift >= top(p) - 2 && p.lift < top(p);
}

export function push(s) {
  if (s.open) return 'none';
  const p = s.pins[s.pick];
  if (s.jammed) return 'jammed';
  if (p.lift >= H) return 'stuck';
  if (s.tension === TENSION.OFF) { p.lift++; s.pushes++; return 'free'; }
  if (p.set) {
    p.lift++; s.pushes++;
    if (p.lift > p.setAt) { s.jammed = true; return 'overset'; }
    return 'free';
  }
  if (s.pick !== bindingPin(s)) { p.lift++; s.pushes++; return 'springy'; }
  if (inSpoolZone(p) && s.tension === TENSION.FIRM) { s.pushes++; return 'counter'; }
  p.lift++; s.pushes++;
  if (p.lift > top(p)) { s.jammed = true; return 'overset'; }
  if (p.gaps.includes(p.lift)) return 'click';
  if (p.spool && p.lift === top(p) - 2) return 'falseset';
  return 'stiff';
}

// Take the pick pressure off the current pin.
export function letGo(s) {
  if (s.open) return 'none';
  const p = s.pins[s.pick];
  if (s.jammed) return 'jammed';
  if (s.tension === TENSION.OFF || p.set || s.pick !== bindingPin(s)) {
    const was = p.lift; p.lift = 0; return was ? 'fall' : 'none';
  }
  if (!p.gaps.includes(p.lift)) return 'hold'; // friction keeps the binding pin up
  p.set = true; p.setAt = p.lift; p.lift = 0;
  if (s.pins.every((q) => q.set)) { s.open = true; return 'open'; }
  return 'set';
}

export function selectPin(s, i) {
  if (i < 0 || i >= s.pins.length || i === s.pick) return 'none';
  const ev = letGo(s);
  s.pick = i;
  return ev;
}

export function setTension(s, t) {
  if (s.open || t === s.tension) return 'none';
  if (t === TENSION.OFF) {
    const had = s.jammed || s.pins.some((p) => p.set || p.lift);
    s.tension = t; s.jammed = false;
    for (const p of s.pins) { p.lift = 0; p.set = false; p.setAt = 0; }
    return had ? 'drop' : 'none';
  }
  const from = s.tension;
  s.tension = t;
  // Turning the plug while a pin is already past the shear line traps it there.
  if (from === TENSION.OFF) {
    const p = s.pins[s.pick];
    if (s.pick === bindingPin(s) && p.lift > top(p)) { s.jammed = true; return 'overset'; }
  }
  return 'tension';
}
