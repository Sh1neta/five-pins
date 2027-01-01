# Five Pins

Browser game that teaches how a pin tumbler lock works. Plain HTML, CSS and JS modules, no build step.

- Run: `python -m http.server 8000`, then open http://localhost:8000 (modules do not load from `file://`).
- Test: `npm test`.
- `src/lock.js`: all lock rules, no DOM. `src/levels.js`: the locks. `src/game.js`: drawing and input. `src/audio.js`: sounds.
- `tests/solvable.test.js` proves that every lock can be opened. Run it after every change to rules or levels.
- The game must not teach anything false about real locks.

## Rules
- Work on a branch and open a pull request. Never push straight to `main`.
- No new dependencies. Every change to the logic gets a test.
- Simple English in texts for users. Claim only what you ran; write down what you did not check.
- Never commit keys, e-mail addresses or paths of your own computer.
