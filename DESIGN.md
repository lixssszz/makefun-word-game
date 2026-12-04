# Dovetail — design

**The rule, in one sentence.** Every word you type must begin with the end of the
word before it; the letters the two words share are free and score, and only the
new letters come out of your supply of 30.

**Why it is fun, in one sentence.** Every word is a small trade-off between a
safe one-letter join and a greedy three-letter one (which doubles), and the run
ends with a puzzle of its own: land on exactly zero letters for a bonus.

**The first 15 seconds.** The page opens straight onto the board: one word
(say `PLANT`) in big tiles, chips under it listing the endings you may start
from (`T`, `NT`, `ANT`, `LANT`) with how many words fit each, and a three-line
how-to-play panel beside it. The player types `ANTLER`; while they type, the
word slides under `PLANT` so the shared `ANT` lines up in the accent colour and
the message reads "shares ANT · +36 points · uses 3 new letters". Enter joins it.

**How a session ends.** A run is about ten words and two or three minutes. It
ends when the supply reaches exactly 0 (a clean finish, +25), when no word fits
the letters that are left, or when the player presses Esc twice. The summary
shows the score, a rank, the deepest joint, and the whole run welded into one
long "train" of letters. Enter starts the next run; the best score is kept.

## Decisions

- **Tight constraint.** The start of your word is dictated by the last word.
  Whole-word joins (`STONE` → `STONES`) are not allowed: a join must leave at
  least one letter of each word outside it.
- **Fast read.** The staircase of tiles shows the joints in the one accent
  colour. The chips show the usable endings and how many words fit each.
- **Clear payoff.** Points = word length × shared letters, doubled at 3+ shared.
  The number appears beside the word the moment it lands.
- **Never stuck.** Tab swaps in a fresh word for 3 letters; Esc ends the run.
- **Keyboard first.** A–Z, Backspace, Enter, Tab, Esc. Everything is also
  clickable (on-screen keys, ending chips, buttons).
- **Look.** Warm paper, dark ink, one vermilion accent that only ever means
  "shared letters / points". Motion only for: a word sliding into alignment,
  a word landing, a rejected word shaking.

## Files

- `game/index.html`, `game/styles.css` — the page and its look.
- `game/src/rules.js` — overlap, scoring and move judging (pure functions).
- `game/src/dictionary.js`, `game/src/words.js` — the embedded word list and lookups.
- `game/src/game-state.js` — one run: chain, supply, score, end conditions.
- `game/src/render-board.js`, `render-hud.js`, `render-summary.js` — drawing.
- `game/src/move-feedback.js` — the sentence shown for every keystroke and rejection.
- `game/src/keyboard-input.js`, `sound.js`, `best-score.js`, `random.js`, `main.js`.
- `tools/capture-screenshots.mjs` — plays the real game in Chromium and saves the frames.
