// Draws everything around the board: score, the supply of new letters as pips, the best score,
// the ending chips under the board, and the feedback sentence.
import { START_SUPPLY } from './rules.js';

/** Returns the HUD's drawing functions. `onTailChosen(tail)` is called when an ending chip is clicked. */
export function createHud(root, { onTailChosen }) {
  const scoreElement = root.querySelector('#score');
  const bestElement = root.querySelector('#best');
  const supplyCount = root.querySelector('#supply-count');
  const supplyPips = root.querySelector('#supply-pips');
  const tailList = root.querySelector('#tails');
  const message = root.querySelector('#message');

  const pips = [];
  for (let index = 0; index < START_SUPPLY; index += 1) {
    const pip = document.createElement('i');
    pip.className = 'pip';
    supplyPips.append(pip);
    pips.push(pip);
  }

  tailList.addEventListener('pointerdown', (event) => {
    const chip = event.target.closest('button[data-tail]');
    if (!chip) return;
    event.preventDefault();
    onTailChosen(chip.dataset.tail);
  });

  function showScore(score, best) {
    scoreElement.textContent = String(score);
    bestElement.textContent = String(best);
  }

  /** Pips: full while in hand, hollow once spent, accent for the letters the typed word would use. */
  function showSupply(supply, pendingCost) {
    supplyCount.textContent = String(supply);
    pips.forEach((pip, index) => {
      pip.className = index >= supply ? 'pip spent' : index >= supply - pendingCost ? 'pip pending' : 'pip';
    });
  }

  /** One chip per ending of the last word, with how many words fit it; the one being typed is lit. */
  function showTailChoices(choices, alignedTail) {
    tailList.textContent = '';
    const label = document.createElement('span');
    label.className = 'tails-label';
    label.textContent = 'Start with';
    tailList.append(label);
    for (const choice of choices.slice(-6)) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.tabIndex = -1;
      chip.dataset.tail = choice.tail;
      chip.className = `chip${choice.fits === 0 ? ' empty' : ''}${choice.tail === alignedTail ? ' lit' : ''}`;
      chip.innerHTML = `<b>${choice.tail}</b><small>${choice.fits} ${choice.fits === 1 ? 'word' : 'words'}</small>`;
      tailList.append(chip);
    }
  }

  function showMessage(text, tone) {
    message.textContent = text;
    message.dataset.tone = tone;
  }

  return { showScore, showSupply, showTailChoices, showMessage };
}
