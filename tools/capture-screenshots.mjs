// Development tool, not part of the game: plays the real game in Chromium with real key presses
// and saves the frames in screenshots/. Nothing is drawn or edited here; each frame is the page.
//
//   python -m http.server 8765 --directory game
//   node tools/capture-screenshots.mjs <path to playwright-core> <path to chrome.exe> [seed]
import { createRequire } from 'node:module';
import { statSync } from 'node:fs';
import { isWord, wordsStartingWith } from '../game/src/dictionary.js';
import { pointsFor, tailsOf } from '../game/src/rules.js';

const [playwrightPath, chromePath, seedText = '1'] = process.argv.slice(2);
const { chromium } = createRequire(import.meta.url)(playwrightPath);
const ADDRESS = `http://127.0.0.1:8765/index.html?seed=${seedText}`;
const MAX_BYTES = 256 * 1024;

/** Every legal join from `last`, best points first. */
function listMoves(last, used, supply) {
  const moves = [];
  for (const tail of tailsOf(last)) {
    for (const word of wordsStartingWith(tail)) {
      const cost = word.length - tail.length;
      if (!used.has(word) && cost <= supply) moves.push({ word, cost, points: pointsFor(word, tail.length) });
    }
  }
  return moves.sort((a, b) => b.points - a.points || a.word.localeCompare(b.word));
}

/** A line of play from `last` that spends the supply exactly, found by a small depth-first search. */
function planCleanFinish(last, used, supply, depth = 0) {
  if (supply === 0) return [];
  if (depth > 12) return null;
  for (const move of listMoves(last, used, supply).slice(0, 5)) {
    used.add(move.word);
    const rest = planCleanFinish(move.word, used, supply - move.cost, depth + 1);
    used.delete(move.word);
    if (rest) return [move.word, ...rest];
  }
  return null;
}

async function readRun(page) {
  return page.evaluate(() => ({
    words: [...document.querySelectorAll('.row.settled')].map((row) => [...row.querySelectorAll('.tile')].map((tile) => tile.textContent).join('')),
    supply: Number(document.querySelector('#supply-count').textContent),
    score: Number(document.querySelector('#score').textContent),
    message: document.querySelector('#message').textContent,
  }));
}

/** Refuse to save a frame whose board is empty or whose pixels are all one colour. */
async function assertBoardDrawn(page, label) {
  const facts = await page.evaluate(() => {
    const tiles = [...document.querySelectorAll('#board .row.settled .tile')];
    const colours = new Set(tiles.map((tile) => getComputedStyle(tile).backgroundColor));
    colours.add(getComputedStyle(document.body).backgroundColor);
    const box = document.querySelector('#board').getBoundingClientRect();
    return { tiles: tiles.length, letters: tiles.filter((tile) => /^[A-Z]$/.test(tile.textContent)).length, colours: colours.size, width: box.width, height: box.height };
  });
  if (facts.tiles < 3 || facts.letters !== facts.tiles || facts.colours < 2 || facts.width < 300 || facts.height < 150) {
    throw new Error(`${label}: the board looks blank: ${JSON.stringify(facts)}`);
  }
}

async function saveFrame(page, name) {
  await page.waitForTimeout(700);
  const path = new URL(`../screenshots/${name}`, import.meta.url);
  for (const quality of [90, 80, 70]) {
    const bytes = await page.screenshot({ path: path.pathname.slice(1), type: 'jpeg', quality });
    if (new Set(bytes.subarray(bytes.length >> 1, (bytes.length >> 1) + 4096)).size < 16) throw new Error(`${name}: the frame is one flat colour`);
    if (statSync(path).size <= MAX_BYTES) {
      console.log(`${name}: ${statSync(path).size} bytes at quality ${quality}`);
      return;
    }
  }
  throw new Error(`${name} is over ${MAX_BYTES} bytes`);
}

async function playWord(page, word) {
  await page.keyboard.type(word, { delay: 15 });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(350);
}

const browser = await chromium.launch({ executablePath: chromePath, headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const problems = [];
page.on('pageerror', (error) => problems.push(String(error)));
page.on('console', (entry) => entry.type() === 'error' && problems.push(entry.text()));
page.on('request', (request) => !request.url().startsWith('http://127.0.0.1:8765/') && !request.url().startsWith('data:') && problems.push(`network: ${request.url()}`));
await page.goto(ADDRESS);
await page.waitForSelector('.row.settled');

// Opening: the first word of the run, and the player's first word typed but not yet joined.
let run = await readRun(page);
const used = new Set(run.words);
const plan = planCleanFinish(run.words.at(-1), used, run.supply);
if (!plan) throw new Error(`seed ${seedText}: no clean finish found from ${run.words[0]}`);
console.log(`plan from ${run.words[0]}: ${plan.join(' ')}`);
await page.keyboard.type(plan[0], { delay: 15 });
await assertBoardDrawn(page, 'opening');
await saveFrame(page, '2-opening.jpg');
await page.keyboard.press('Enter');
await page.waitForTimeout(350);

// A refused word, to check the game answers it: nothing joins and the message says why.
await page.keyboard.type('ZZZ');
await page.keyboard.press('Enter');
run = await readRun(page);
if (run.words.length !== 2 || !run.message.includes('ZZZ')) throw new Error(`refusal not reported: ${JSON.stringify(run)}`);
for (let index = 0; index < 3; index += 1) await page.keyboard.press('Backspace');

// Mid-game: all but the last two words joined, the next one typed and lined up.
for (const word of plan.slice(1, -2)) await playWord(page, word);
await page.keyboard.type(plan.at(-2), { delay: 15 });
await assertBoardDrawn(page, 'mid-game');
await saveFrame(page, '1-midgame.jpg');
await page.keyboard.press('Enter');
await page.waitForTimeout(350);

// The end: the last word spends the supply exactly and the summary appears.
await playWord(page, plan.at(-1));
await page.waitForSelector('#summary .summary-card');
run = await readRun(page);
if (run.supply !== 0) throw new Error(`expected a clean finish, supply is ${run.supply}`);
if (!plan.every((word) => isWord(word))) throw new Error('the plan holds a word the game would refuse');
await assertBoardDrawn(page, 'end');
await saveFrame(page, '3-clean-finish.jpg');
console.log(`final score ${run.score}`);

// Enter starts the next run.
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
run = await readRun(page);
if (run.words.length !== 1 || run.supply !== 30 || run.score !== 0) throw new Error(`next run did not start: ${JSON.stringify(run)}`);

await browser.close();
if (problems.length > 0) throw new Error(`page problems:\n${problems.join('\n')}`);
console.log('ok: no page errors, no network requests outside game/');
