# Five Pins

A small browser game that teaches how a pin tumbler lock works. You look at the lock in a
clear cutaway, hold tension on the plug, and lift each pin to the shear line with a pick.
Feel which pin binds, stop at the click, and do not push too far.

Plain HTML, CSS and JavaScript. No dependencies, no build step. It runs on GitHub Pages as is.

![The tutorial lock under light tension: pin 2 has just reached the shear line](docs/screenshot-tutorial.png)

![Lock 5: a spool pin pushing back against firm tension; the other drivers cross the shear line](docs/screenshot-spool.png)

Both pictures are real screenshots taken from the game in a headless browser.

## What you learn

- **Shear line**: the thin gap between the fixed housing and the plug that turns. The lock
  opens when every split between pin parts sits exactly on it.
- **Binding order**: no lock is drilled perfectly, so under tension one pin binds first. It feels
  stiff. The others feel springy. Set the stiff one, then the next one binds.
- **Overset**: push a pin past the shear line and the key pin gets stuck there. Only letting off
  tension resets it.
- **Tension matters**: light tension is how real pickers work, and pins set under it. Too much
  tension is what causes trouble: a spool pin cannot get past while you press firm.
- **Spool pins** (new from lock 5): a driver with a thin waist gives a false set and pushes the
  plug back. Ease to light tension, push past to the click, then let go.
- **Master wafers** (new from lock 9): a thin extra disc gives a pin two gaps, so two different
  keys can open the same lock.

There is a short playable tutorial and 12 locks after it, from 3 to 5 pins. Early locks show the
binding chamber with a glow. Later ones leave you to feel it.

## How to start it

Open `index.html` through any small local web server (browsers block ES modules from `file://`).
For example, in this folder:

```
python -m http.server 8000
```

then open http://localhost:8000 . Any other static file server works too. On GitHub Pages, serve the
repository root.

## How to play

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Tension off / light / firm | buttons | `Z` / `X` / `C`, `Space` toggles firm and off |
| Pick a pin | tap its column | `Left` `Right` or `1`-`5` |
| Push the pin up | press and hold on the pin or on Push | hold `Up` |
| Let go of the pin | Let go | `Down` |
| Restart the lock | | `R` |
| Sound on or off | Sound button | `M` |

Holding push repeats it, so holding too long oversets. That is on purpose.

## How it works inside

```
index.html, style.css   page and layout
src/lock.js             the lock rules: pure functions, no DOM
src/levels.js           the tutorial and 12 locks as data
src/game.js             canvas drawing, input, tutorial steps, saving
src/audio.js            every sound, made live with WebAudio
tests/                  node --test
```

- `src/lock.js` holds the whole model. Each pin has a lift (0 to 10 steps) and a list of gaps,
  the lifts where a split sits on the shear line. A normal pin has one gap, a master pin two.
  The lock has a binding order and a tension level. Four moves change it: `push`, `letGo`,
  `selectPin` and `setTension`. Each returns a short event name (`stiff`, `springy`, `click`,
  `set`, `overset`, `counter`, `open` ...) that the page turns into sound and text.
- `src/game.js` draws the lock on a canvas each frame, easing pins to their new place. With
  "reduce motion" switched on in the system, pins jump instead and nothing floats.
- Progress (unlocked locks and best push counts) is saved in `localStorage`.
- A screen reader hears the status line through an `aria-live` region, and all controls are
  real buttons.

## Tests

```
npm test        (same as: node --test)
```

The tests check every rule (binding, friction, overset, setting under light tension, spool
counter-rotation, master wafers). `tests/solvable.test.js` is the proof that every lock can be
opened: it searches every state the real rules can reach, using only the moves a player has,
until it finds one where the lock is open, then replays that path on a fresh lock. It also checks
that the last locks need more moves than the first ones.

Real output on the current code:

```
✔ lock 0 "Practice Latch" can be opened
✔ lock 1 "Garden Gate" can be opened
...
✔ lock 12 "Five Pin Vault" can be opened
✔ locks get harder: the last locks need more moves than the first ones
ℹ tests 28
ℹ pass 28
ℹ fail 0
```

## Licence

MIT, see [LICENSE](LICENSE).
