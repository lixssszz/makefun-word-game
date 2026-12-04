// Dovetail: wires the run, the board, the HUD, the summary and the input together.
import { loadBestScore, saveBestScore } from './best-score.js';
import { canTakeFreshWord, createRun, eraseLetter, hasAnyMove, listTailChoices, previewTyped, stopRun, submitTyped, summarizeRun, takeFreshWord, typeLetter, typeTail, weldChain, ENDING } from './game-state.js';
import { bindKeyboard, bindRunButtons, buildScreenKeys } from './keyboard-input.js';
import { describeRefusal, describeTyping } from './move-feedback.js';
import { seedFromAddress } from './random.js';
import { createBoard } from './render-board.js';
import { createHud } from './render-hud.js';
import { createSummary } from './render-summary.js';
import { FRESH_WORD_COST } from './rules.js';
import { playJoint, playLetterTick, playRefusal, playRunEnd, setSoundEnabled } from './sound.js';

const SUMMARY_DELAY_MS = 650;

const app = document.querySelector('#app');
const freshButton = document.querySelector('#fresh-word');
const stopButton = document.querySelector('#stop-run');
const soundButton = document.querySelector('#sound-toggle');

let seed = seedFromAddress();
let run = null;
let summaryShown = false;
let stopArmed = false;
let soundOn = true;

const board = createBoard(document.querySelector('#board'));
const hud = createHud(app, { onTailChosen: chooseTail });
const summary = createSummary(document.querySelector('#summary'), { onPlayAgain: startNextRun });

function startRun() {
  run = createRun(seed);
  summaryShown = false;
  stopArmed = false;
  summary.hide();
  board.reset(run.chain);
  drawRun();
}

function startNextRun() {
  seed += 1;
  startRun();
}

/** Redraw everything that depends on the run and the typed letters. */
function drawRun(override = null) {
  const preview = previewTyped(run);
  const stuck = !run.over && !hasAnyMove(run);
  const canSwap = canTakeFreshWord(run);
  board.showTyped(run.typed, preview.aligned, { ready: preview.ok, hidden: run.over });
  hud.showScore(run.score, Math.max(loadBestScore(), run.over ? run.score : 0));
  hud.showSupply(run.supply, preview.ok ? preview.cost : 0);
  hud.showTailChoices(listTailChoices(run), preview.aligned > 0 ? preview.previous.slice(-preview.aligned) : '');
  const said = override ?? describeTyping(preview, run, { stuck, canSwap });
  hud.showMessage(said.text, said.tone);
  freshButton.disabled = !canSwap;
  stopButton.disabled = run.over;
  stopButton.classList.toggle('armed', stopArmed);
}

function finishRun() {
  const isNewBest = saveBestScore(run.score);
  playRunEnd(run.ending === ENDING.CLEAN);
  drawRun({ text: run.ending === ENDING.CLEAN ? 'Every letter used — clean finish!' : 'Run over.', tone: 'good' });
  window.setTimeout(() => {
    summary.show(summarizeRun(run), run.chain, weldChain(run.chain), { best: loadBestScore(), isNewBest });
    summaryShown = true;
  }, SUMMARY_DELAY_MS);
}

function pressLetter(letter) {
  if (run.over) return;
  stopArmed = false;
  if (typeLetter(run, letter)) playLetterTick();
  drawRun();
}

function pressErase() {
  if (run.over) return;
  stopArmed = false;
  eraseLetter(run);
  drawRun();
}

function chooseTail(tail) {
  if (run.over) return;
  typeTail(run, tail);
  drawRun();
}

function pressEnter() {
  if (run.over) {
    if (summaryShown) startNextRun();
    return;
  }
  stopArmed = false;
  if (run.typed === '') return;
  const before = run.chain.length;
  const supplyBefore = run.supply;
  const verdict = submitTyped(run);
  if (run.chain.length === before) {
    playRefusal();
    drawRun({ text: describeRefusal(verdict, supplyBefore), tone: 'bad' });
    board.shakeTyped();
    return;
  }
  playJoint(verdict.shared);
  board.addWord(run.chain[run.chain.length - 1], true);
  if (run.over) finishRun();
  else drawRun();
}

function pressFresh() {
  if (run.over) return;
  stopArmed = false;
  if (!canTakeFreshWord(run)) {
    drawRun({ text: `A fresh word costs ${FRESH_WORD_COST} letters and must leave at least 1.`, tone: 'bad' });
    return;
  }
  takeFreshWord(run);
  board.addWord(run.chain[run.chain.length - 1], true);
  if (run.over) finishRun();
  else drawRun();
}

/** Esc asks once, then ends the run. */
function pressStop() {
  if (run.over) return;
  if (!stopArmed) {
    stopArmed = true;
    drawRun({ text: 'Press Esc again to end this run.', tone: 'plain' });
    return;
  }
  stopRun(run);
  finishRun();
}

const actions = { letter: pressLetter, erase: pressErase, enter: pressEnter, fresh: pressFresh, stop: pressStop };
bindKeyboard(actions);
buildScreenKeys(document.querySelector('#keys'), actions);
bindRunButtons(freshButton, stopButton, actions);

soundButton.addEventListener('click', () => {
  soundOn = !soundOn;
  setSoundEnabled(soundOn);
  soundButton.textContent = soundOn ? 'Sound on' : 'Sound off';
  soundButton.blur();
});

startRun();
