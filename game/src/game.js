// Letterlink game logic: the last-letter chain, scoring, streaks, timer and hints.
// Pure state machine — main.js owns the DOM, this file owns the rules.

import { BONUS_BAG, LETTER_VALUES, STARTERS, WORDS } from './words.js';

export const ROUNDS_TO_WIN = 10;
export const SECONDS_PER_WORD = 30;
export const HINT_COST = 15;
export const START_HEARTS = 3;

export function newGame(random = Math.random) {
  const start = STARTERS[Math.floor(random() * STARTERS.length)];
  return {
    screen: 'play',
    round: 1,
    hearts: START_HEARTS,
    score: 0,
    streak: 0,
    bestStreak: 0,
    chain: [start],
    played: [],
    current: start,
    bonus: pickBonus(random),
    timeLeft: SECONDS_PER_WORD,
    feedback: 'Good luck — link your first word!',
    feedbackKind: '',
    hint: '',
    over: null, // { won: boolean, reason: string }
    random,
  };
}

export function needLetter(state) {
  return state.current[state.current.length - 1];
}

export function streakMultiplier(state) {
  return 1 + Math.min(state.streak, 5) * 0.2;
}

export function wordBaseScore(word) {
  let total = 0;
  for (const ch of word) total += LETTER_VALUES[ch] ?? 1;
  return total;
}

/** Score for `word` in this state, before it is applied. */
export function scoreWord(state, word) {
  const base = wordBaseScore(word);
  const mult = streakMultiplier(state);
  const bonusHit = word.includes(state.bonus);
  const points = Math.round(base * mult * (bonusHit ? 1.5 : 1));
  return { base, mult, bonusHit, points };
}

function pickBonus(random) {
  return BONUS_BAG[Math.floor(random() * BONUS_BAG.length)];
}

function nextRound(state) {
  state.round += 1;
  state.bonus = pickBonus(state.random);
  state.timeLeft = SECONDS_PER_WORD;
  state.hint = '';
}

/**
 * Submit a word. Returns { ok, message, kind } and mutates the state:
 * a good word links the chain, scores and advances the round; a bad word
 * only explains itself and costs the streak (the timer keeps running).
 */
export function submitWord(state, raw) {
  const word = raw.trim().toLowerCase();
  const need = needLetter(state);
  if (word.length < 3) {
    state.streak = 0;
    return fail(state, `Too short — words need at least 3 letters.`);
  }
  if (word[0] !== need) {
    state.streak = 0;
    return fail(state, `Must start with “${need.toUpperCase()}” — the last letter of ${state.current.toUpperCase()}.`);
  }
  if (state.played.includes(word) || state.chain.includes(word)) {
    state.streak = 0;
    return fail(state, `“${word.toUpperCase()}” is already in the chain — find a fresh one!`);
  }
  if (!WORDS.has(word)) {
    state.streak = 0;
    return fail(state, `“${word.toUpperCase()}” is not in this game's wordbook — try a more common word.`);
  }
  const scored = scoreWord(state, word);
  state.score += scored.points;
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.chain.push(word);
  state.played.push(word);
  state.current = word;
  const bonusText = scored.bonusHit ? ` Bonus letter ${state.bonus.toUpperCase()} — ×1.5!` : '';
  const msg = `+${scored.points} for ${word.toUpperCase()} (${scored.base} × ${scored.mult.toFixed(1)})!${bonusText}`;
  if (state.round >= ROUNDS_TO_WIN) {
    state.screen = 'over';
    state.over = { won: true, reason: `You linked ${ROUNDS_TO_WIN} words in a row — the chain is complete!` };
    state.feedback = msg;
    state.feedbackKind = 'good';
    return { ok: true, message: msg, kind: 'good' };
  }
  nextRound(state);
  state.feedback = msg;
  state.feedbackKind = 'good';
  return { ok: true, message: msg, kind: 'good' };
}

function fail(state, message) {
  state.feedback = message;
  state.feedbackKind = 'bad';
  return { ok: false, message, kind: 'bad' };
}

/** The timer ran out: lose a heart, and a fresh starter keeps the chain going. */
export function timeOut(state) {
  state.hearts -= 1;
  state.streak = 0;
  state.hint = '';
  if (state.hearts <= 0) {
    state.screen = 'over';
    state.over = { won: false, reason: 'Out of hearts — the clock beat the chain.' };
    state.feedback = 'Time! No hearts left.';
    state.feedbackKind = 'bad';
    return;
  }
  const start = STARTERS[Math.floor(state.random() * STARTERS.length)];
  state.chain.push('✕');
  state.current = start;
  state.chain.push(start);
  nextRound(state);
  state.feedback = `Time! You lost a heart — fresh start: ${start.toUpperCase()}.`;
  state.feedbackKind = 'bad';
}

/** Reveal a valid next word for HINT_COST points. Returns the hint text or ''. */
export function useHint(state) {
  const need = needLetter(state);
  const options = [];
  for (const w of WORDS) {
    if (w[0] === need && !state.played.includes(w) && !state.chain.includes(w)) options.push(w);
  }
  if (options.length === 0) return '';
  const pick = options[Math.floor(state.random() * options.length)];
  state.score = Math.max(0, state.score - HINT_COST);
  state.hint = `Hint: try ${pick.toUpperCase()} (−${HINT_COST} points)`;
  return state.hint;
}

export function longestPlayed(state) {
  let best = state.chain[0] ?? '–';
  for (const w of state.chain) if (w.length > best.length) best = w;
  return best.toUpperCase();
}
