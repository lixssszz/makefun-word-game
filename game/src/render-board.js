// Draws the staircase: each word sits one row down and slides left until the letters it shares
// with the word above line up in the same columns. The typed word is the last row.

const VISIBLE_ROWS = 5;
const TILE_GAP = 6;
/** Room kept to the right of a word for its points. */
const GAIN_COLUMNS = 1.4;

function makeTile(letter, className = '') {
  const tile = document.createElement('span');
  tile.className = `tile ${className}`.trim();
  tile.textContent = letter;
  return tile;
}

/** Returns the board's drawing functions for the element holding the strip of rows. */
export function createBoard(boardElement) {
  const strip = boardElement.querySelector('.strip');
  let rows = [];
  let inputRow = null;

  const lastRow = () => rows[rows.length - 1];
  const endColumnOf = (row) => row.column + row.word.length;

  function placeRow(element, column, rowIndex) {
    element.style.setProperty('--col', column);
    element.style.setProperty('--row', rowIndex);
  }

  /**
   * Scroll the strip so the typed row and the rows above it are in view: centred when they fit
   * the board's width, otherwise held to the right edge so the newest letters are never cut.
   */
  function scrollToInput(typedEndColumn = 0) {
    const firstVisible = Math.max(0, rows.length - (VISIBLE_ROWS - 1));
    const visible = rows.slice(firstVisible);
    const step = visible[0].tiles[0].offsetWidth + TILE_GAP;
    const columns = boardElement.clientWidth / step;
    const left = Math.min(...visible.map((row) => row.column));
    const right = Math.max(typedEndColumn, ...visible.map((row) => endColumnOf(row) + GAIN_COLUMNS));
    const offset = right - left <= columns - 1 ? (columns - (right - left)) / 2 - left : columns - 0.6 - right;
    strip.style.setProperty('--x', `${Math.round(offset * step)}px`);
    strip.style.setProperty('--shift', Math.min(0, VISIBLE_ROWS - 1 - rows.length));
  }

  function markLentTiles(shared) {
    for (const row of rows) for (const tile of row.tiles) tile.classList.remove('lent-now');
    const row = lastRow();
    for (let index = row.word.length - shared; index < row.word.length; index += 1) row.tiles[index].classList.add('lent-now');
  }

  /** Add a word of the chain as a settled row. */
  function addWord(link, animate) {
    const previous = lastRow();
    const column = !previous ? 0 : link.fresh ? endColumnOf(previous) - link.word.length : endColumnOf(previous) - link.shared;
    const element = document.createElement('div');
    element.className = `row settled${link.fresh && previous ? ' fresh' : ''}${animate ? ' landing' : ''}`;
    const tiles = [...link.word].map((letter, index) => makeTile(letter, index < link.shared ? 'joint' : ''));
    element.append(...tiles);
    if (link.points > 0) {
      const gain = document.createElement('span');
      gain.className = 'gain';
      gain.textContent = `+${link.points}`;
      element.append(gain);
    }
    if (previous && !link.fresh) {
      for (let index = previous.word.length - link.shared; index < previous.word.length; index += 1) previous.tiles[index].classList.add('lent');
    }
    placeRow(element, column, rows.length);
    strip.insertBefore(element, inputRow);
    rows.push({ element, tiles, word: link.word, column });
    scrollToInput();
  }

  /** Clear the board and draw a chain from its first word. */
  function reset(chain) {
    strip.textContent = '';
    rows = [];
    inputRow = document.createElement('div');
    inputRow.className = 'row input-row';
    strip.append(inputRow);
    for (const link of chain) addWord(link, false);
  }

  /** Draw the typed letters under the last word, `aligned` letters back from its end. */
  function showTyped(typed, aligned, { ready, hidden }) {
    const end = endColumnOf(lastRow());
    const adrift = typed !== '' && aligned === 0;
    inputRow.className = `row input-row${adrift ? ' adrift' : ''}${ready ? ' ready' : ''}`;
    inputRow.hidden = hidden;
    inputRow.textContent = '';
    [...typed].forEach((letter, index) => inputRow.append(makeTile(letter, index < aligned ? 'joint' : '')));
    inputRow.append(makeTile('', 'caret'));
    placeRow(inputRow, typed === '' ? end - 1 : adrift ? end : end - aligned, rows.length);
    markLentTiles(hidden ? 0 : aligned);
    scrollToInput(hidden ? 0 : (adrift ? end : end - aligned) + typed.length + 1);
  }

  /** A refused word shakes. */
  function shakeTyped() {
    inputRow.classList.remove('shake');
    void inputRow.offsetWidth;
    inputRow.classList.add('shake');
  }

  window.addEventListener('resize', () => scrollToInput());

  return { reset, addWord, showTyped, shakeTyped };
}
