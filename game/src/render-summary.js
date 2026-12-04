// Draws the end of a run: why it ended, the score and rank, the deepest joint, and the whole
// chain welded into one train of letters with the shared ones in the accent colour.
import { ENDING } from './game-state.js';
import { CLEAN_FINISH_BONUS } from './rules.js';

const RANKS = [
  { from: 0, title: 'Loose Splinter' },
  { from: 60, title: 'Apprentice' },
  { from: 120, title: 'Joiner' },
  { from: 190, title: 'Cabinetmaker' },
  { from: 270, title: 'Master Joiner' },
];

const HEADLINES = {
  [ENDING.CLEAN]: { title: 'Clean finish', note: `Every letter used · +${CLEAN_FINISH_BONUS} bonus` },
  [ENDING.STRANDED]: { title: 'Dead end', note: 'No word fits the letters you have left' },
  [ENDING.STOPPED]: { title: 'Run ended', note: 'You stopped with letters in hand' },
};

/** The rank a score earns, and the next one up (or null at the top). */
export function rankFor(score) {
  let index = 0;
  while (index + 1 < RANKS.length && score >= RANKS[index + 1].from) index += 1;
  return { title: RANKS[index].title, next: RANKS[index + 1] ?? null };
}

function trainMarkup(train) {
  return train
    .map((car) => `${car.breakBefore ? '<span class="train-break">/</span>' : ''}<span class="${car.shared ? 'car shared' : 'car'}">${car.letter}</span>`)
    .join('');
}

/** Each word of the run with its shared letters marked and the points it scored. */
function wordListMarkup(chain) {
  return chain
    .map((link) => `<span><b>${link.word.slice(0, link.shared)}</b>${link.word.slice(link.shared)}${link.points > 0 ? ` <i>+${link.points}</i>` : ''}</span>`)
    .join('');
}

/** Returns show(summary, chain, train, best) and hide() for the summary panel. */
export function createSummary(panel, { onPlayAgain }) {
  panel.addEventListener('click', (event) => {
    if (event.target.closest('button[data-again]')) onPlayAgain();
  });

  function show(summary, chain, train, { best, isNewBest }) {
    const headline = HEADLINES[summary.ending];
    const rank = rankFor(summary.score);
    const deepest = summary.deepest
      ? `${summary.deepest.previous} + ${summary.deepest.word} <em>(${summary.deepest.word.slice(0, summary.deepest.shared)})</em>`
      : 'none yet';
    const nextRank = rank.next ? `${rank.next.from - summary.score} more for ${rank.next.title}` : 'Top rank';
    panel.innerHTML = `
      <div class="summary-card">
        <p class="summary-kicker">${headline.note}</p>
        <h2>${headline.title}</h2>
        <div class="summary-score"><strong>${summary.score}</strong><span>points · ${rank.title}</span></div>
        <p class="summary-best">${isNewBest ? 'New best!' : `Best ${best}`} · ${nextRank}</p>
        <dl class="summary-facts">
          <div><dt>Words joined</dt><dd>${summary.wordsJoined}</dd></div>
          <div><dt>Letters shared</dt><dd>${summary.lettersShared}</dd></div>
          <div><dt>Letters left</dt><dd>${summary.lettersLeft}</dd></div>
          <div class="wide"><dt>Deepest joint</dt><dd>${deepest}</dd></div>
        </dl>
        <p class="train-label">Your run, welded into one word</p>
        <p class="train">${trainMarkup(train)}</p>
        <p class="train-label">Word by word</p>
        <p class="summary-words">${wordListMarkup(chain)}</p>
        <button type="button" class="again" data-again>Play again <kbd>Enter</kbd></button>
      </div>`;
    panel.hidden = false;
  }

  function hide() {
    panel.hidden = true;
    panel.textContent = '';
  }

  return { show, hide };
}
