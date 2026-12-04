// Remembers the best score between visits, in this browser only. Works without storage too.

const STORAGE_KEY = 'dovetail.best-score';
let remembered = 0;

export function loadBestScore() {
  try {
    remembered = Math.max(remembered, Number(window.localStorage.getItem(STORAGE_KEY)) || 0);
  } catch {
    // Storage is blocked: keep the best score for this visit only.
  }
  return remembered;
}

/** Record `score` if it beats the best. Returns true when it is a new best. */
export function saveBestScore(score) {
  if (score <= loadBestScore()) return false;
  remembered = score;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    // Kept in memory only.
  }
  return true;
}
