// Input: the physical keyboard and the on-screen keys both call the same five actions,
// so the game is fully playable by typing or by clicking.

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/** Listen for A–Z, Backspace, Enter, Tab and Escape. `actions` = { letter, erase, enter, fresh, stop }. */
export function bindKeyboard(actions) {
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) actions.letter(key.toUpperCase());
    else if (key === 'Backspace') actions.erase();
    else if (key === 'Enter') actions.enter();
    else if (key === 'Tab') actions.fresh();
    else if (key === 'Escape') actions.stop();
    else return;
    event.preventDefault();
  });
}

function makeKey(label, className, onPress) {
  const key = document.createElement('button');
  key.type = 'button';
  key.tabIndex = -1;
  key.className = `key ${className}`.trim();
  key.innerHTML = label;
  key.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    onPress();
  });
  return key;
}

/** Build the clickable keys into `container`: three letter rows, Enter and erase, fresh word and end run. */
export function buildScreenKeys(container, actions) {
  KEY_ROWS.forEach((letters, rowIndex) => {
    const row = document.createElement('div');
    row.className = 'key-row';
    if (rowIndex === 2) row.append(makeKey('Enter', 'wide accent', actions.enter));
    for (const letter of letters) row.append(makeKey(letter, '', () => actions.letter(letter)));
    if (rowIndex === 2) row.append(makeKey('⌫', 'wide', actions.erase));
    container.append(row);
  });
}

/** Wire the two run buttons beside the keys. */
export function bindRunButtons(freshButton, stopButton, actions) {
  for (const [button, action] of [[freshButton, actions.fresh], [stopButton, actions.stop]]) {
    button.tabIndex = -1;
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      action();
    });
  }
}
