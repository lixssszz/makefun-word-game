// The one sentence the game says about the letters typed so far, and about a refused word.
// Every keystroke and every Enter gets a plain answer: what is shared, what it scores, what it costs.
import { DEEP_JOINT, FRESH_WORD_COST, REFUSAL } from './rules.js';

const plural = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;

/** Why a word was refused, as a sentence. */
export function describeRefusal(preview, supply) {
  const { typed, previous } = preview;
  switch (preview.refusal) {
    case REFUSAL.SHORT:
      return 'Words need at least 3 letters.';
    case REFUSAL.NO_JOINT:
      return `${typed} does not start with the end of ${previous}.`;
    case REFUSAL.UNKNOWN:
      return `${typed} is not in the word list.`;
    case REFUSAL.WHOLE_WORD:
      return `${typed} must add a new letter and leave part of ${previous} outside the joint.`;
    case REFUSAL.USED:
      return `${typed} is already in this run.`;
    case REFUSAL.SUPPLY:
      return `${typed} needs ${plural(preview.cost, 'new letter')} and only ${supply} ${supply === 1 ? 'is' : 'are'} left.`;
    default:
      return '';
  }
}

/** What to say while typing. Returns { text, tone } with tone 'plain', 'good' or 'bad'. */
export function describeTyping(preview, run, { stuck, canSwap }) {
  const { typed, previous } = preview;
  if (typed === '') {
    if (stuck) return { text: canSwap ? `Nothing left fits ${previous}. Press Tab for a fresh word (−${FRESH_WORD_COST}).` : `Nothing left fits ${previous}.`, tone: 'bad' };
    return { text: `Type a word that starts with the end of ${previous}.`, tone: 'plain' };
  }
  if (preview.ok) {
    const sharedLetters = typed.slice(0, preview.shared);
    const doubled = preview.shared >= DEEP_JOINT ? ' (doubled)' : '';
    return { text: `${typed} shares ${sharedLetters} · +${preview.points} points${doubled} · uses ${plural(preview.cost, 'new letter')} · Enter to join`, tone: 'good' };
  }
  if (preview.aligned === 0) return { text: `${typed} does not start with the end of ${previous}.`, tone: 'bad' };
  if (preview.refusal === REFUSAL.USED || preview.refusal === REFUSAL.SUPPLY) return { text: describeRefusal(preview, run.supply), tone: 'bad' };
  const tail = previous.slice(-preview.aligned);
  return { text: `Lining up on ${tail} — keep typing.`, tone: 'plain' };
}
