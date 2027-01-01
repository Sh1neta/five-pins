// Lock 0 is the tutorial. gaps = lifts where a split sits on the shear line.
// spool = spool driver, two gaps = master wafer. hint = show which chamber binds.
const pin = (gaps, spool = false) => ({ gaps: [].concat(gaps), spool });

export const LEVELS = [
  { name: 'Practice Latch', hint: true, order: [1, 0], pins: [pin(4), pin(6)],
    intro: 'Your first lock. Follow the steps in the box below.' },
  { name: 'Garden Gate', hint: true, order: [0, 2, 1], pins: [pin(5), pin(3), pin(6)],
    intro: 'Three pins. The glowing chamber is the one that binds.' },
  { name: 'Bike Shed', hint: true, order: [2, 0, 1], pins: [pin(3), pin(7), pin(5)] },
  { name: 'Post Box', hint: true, order: [1, 3, 0, 2], pins: [pin(6), pin(4), pin(2), pin(7)] },
  { name: 'Locker 12', hint: false, order: [3, 1, 2, 0], pins: [pin(5), pin(3), pin(6), pin(4)],
    intro: 'No glow from now on. Push each pin once: stiff means binding, springy means not yet.' },
  { name: 'Old Cabinet', hint: true, order: [1, 0, 2], pins: [pin(4), pin(6, true), pin(3)],
    intro: 'New: a spool pin. Its driver has a thin waist. When the waist reaches the shear line the plug turns a little more: a false set. Push on and it pushes back. Ease to light tension, push past, then go firm again before you let go.' },
  { name: 'Tool Chest', hint: true, order: [2, 0, 3, 1], pins: [pin(5), pin(3), pin(7, true), pin(4)] },
  { name: 'Shop Door', hint: false, order: [0, 3, 1, 2], pins: [pin(6, true), pin(4), pin(7, true), pin(3)] },
  { name: 'Bank Drawer', hint: false, order: [4, 1, 3, 0, 2], pins: [pin(3), pin(6), pin(4), pin(7, true), pin(5)] },
  { name: 'Office Key', hint: true, order: [1, 2, 0], pins: [pin(5), pin([3, 6]), pin(4)],
    intro: 'New: a master wafer. A thin extra disc sits between key pin and driver, so this stack has two gaps. Either one opens it, which is how one master key and one normal key can fit the same lock. Past the upper gap it still oversets.' },
  { name: 'School Hall', hint: false, order: [3, 0, 2, 1], pins: [pin([2, 5]), pin(6, true), pin(3), pin(7, true)] },
  { name: 'Clock Tower', hint: false, order: [2, 4, 0, 3, 1], pins: [pin(4), pin([3, 7]), pin(6, true), pin(5, true), pin(3)] },
  { name: 'Five Pin Vault', hint: false, order: [4, 2, 0, 3, 1], pins: [pin(7, true), pin([2, 6]), pin(5, true), pin([3, 5]), pin(8, true)],
    intro: 'The last lock. Everything you learned, all at once.' },
];
