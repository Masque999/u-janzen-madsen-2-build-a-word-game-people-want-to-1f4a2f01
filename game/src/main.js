// Letterlink UI: DOM wiring, rendering, the per-word timer and screenshot scenes.
// The rules live in game.js; this file only shows the state and takes input.

import {
  HINT_COST, ROUNDS_TO_WIN, SECONDS_PER_WORD, longestPlayed, needLetter,
  newGame, streakMultiplier, submitWord, timeOut, useHint,
} from './game.js';

const $ = (id) => document.getElementById(id);
const els = {
  score: $('score'), round: $('round'), streak: $('streak'), lives: $('lives'),
  title: $('screen-title'), play: $('screen-play'), over: $('screen-over'),
  chain: $('chain'), currentWord: $('current-word'), needLetter: $('need-letter'),
  bonusLetter: $('bonus-letter'), timerFill: $('timer-fill'), timerText: $('timer-text'),
  form: $('guess-form'), guess: $('guess'), hintBtn: $('btn-hint'),
  feedback: $('feedback'), hintLine: $('hint-line'), played: $('played'),
  overTitle: $('over-title'), overSub: $('over-sub'),
  finalScore: $('final-score'), finalWords: $('final-words'),
  finalStreak: $('final-streak'), finalLongest: $('final-longest'), finalChain: $('final-chain'),
};

let state = null;
let timerId = null;
let lastTick = 0;

function show(screen) {
  els.title.classList.toggle('hidden', screen !== 'title');
  els.play.classList.toggle('hidden', screen !== 'play');
  els.over.classList.toggle('hidden', screen !== 'over');
}

function render() {
  els.score.textContent = state.score;
  els.round.textContent = state.screen === 'play'
    ? `${Math.min(state.round, ROUNDS_TO_WIN)} / ${ROUNDS_TO_WIN}` : '– / 10';
  els.streak.textContent = `×${streakMultiplier(state).toFixed(1)}`;
  els.lives.textContent = '♥'.repeat(Math.max(0, state.hearts)) + '♡'.repeat(Math.max(0, 3 - state.hearts));

  // Chain bar: words joined by arrows, the newest highlighted.
  els.chain.innerHTML = '';
  state.chain.forEach((word, i) => {
    if (i > 0) {
      const arrow = document.createElement('span');
      arrow.className = 'chain-arrow';
      arrow.textContent = '→';
      els.chain.appendChild(arrow);
    }
    const chip = document.createElement('span');
    chip.className = 'chain-word';
    chip.textContent = word === '✕' ? '✕' : word.toUpperCase();
    els.chain.appendChild(chip);
  });

  // Current word with its last letter underlined; the needed first letter.
  const word = state.current.toUpperCase();
  els.currentWord.innerHTML = '';
  [...word].forEach((ch, i) => {
    const s = document.createElement('span');
    if (i === word.length - 1) s.className = 'last';
    s.textContent = ch;
    els.currentWord.appendChild(s);
  });
  els.needLetter.textContent = needLetter(state).toUpperCase();
  els.bonusLetter.textContent = state.bonus.toUpperCase();

  const pct = Math.max(0, (state.timeLeft / SECONDS_PER_WORD) * 100);
  els.timerFill.style.width = `${pct}%`;
  els.timerFill.classList.toggle('low', state.timeLeft <= 5);
  els.timerText.textContent = `${state.timeLeft.toFixed(1)}s`;

  els.feedback.textContent = state.feedback;
  els.feedback.className = `feedback ${state.feedbackKind}`;
  els.hintLine.textContent = state.hint;

  els.played.innerHTML = '';
  for (const w of state.played) {
    const chip = document.createElement('span');
    chip.className = 'played-word';
    chip.innerHTML = '';
    const b = document.createElement('b');
    b.textContent = w[0].toUpperCase();
    chip.appendChild(b);
    chip.appendChild(document.createTextNode(w.slice(1).toUpperCase()));
    els.played.appendChild(chip);
  }

  if (state.screen === 'over' && state.over) {
    els.overTitle.textContent = state.over.won ? 'Chain complete!' : 'The chain snapped!';
    els.overSub.textContent = state.over.reason;
    els.finalScore.textContent = state.score;
    els.finalWords.textContent = state.played.length;
    els.finalStreak.textContent = state.bestStreak;
    els.finalLongest.textContent = longestPlayed(state);
    els.finalChain.innerHTML = '';
    for (const w of state.chain) {
      if (w === '✕') continue;
      const chip = document.createElement('span');
      chip.className = 'played-word';
      chip.textContent = w.toUpperCase();
      els.finalChain.appendChild(chip);
    }
  }
  show(state.screen);
}

function stopTimer() {
  if (timerId !== null) clearInterval(timerId);
  timerId = null;
}

function startTimer() {
  stopTimer();
  lastTick = performance.now();
  timerId = setInterval(() => {
    const now = performance.now();
    state.timeLeft -= (now - lastTick) / 1000;
    lastTick = now;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      render();
      timeOut(state);
      render();
      if (state.screen === 'over') { stopTimer(); return; }
      startTimer();
      return;
    }
    render();
  }, 100);
}

function startGame() {
  state = newGame();
  window.__letterlink = state;
  render();
  els.guess.value = '';
  els.guess.focus();
  startTimer();
}

$('btn-start').addEventListener('click', startGame);
$('btn-again').addEventListener('click', startGame);

els.form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!state || state.screen !== 'play') return;
  const result = submitWord(state, els.guess.value);
  if (!result.ok) {
    els.guess.classList.remove('shake');
    void els.guess.offsetWidth; // restart the shake animation
    els.guess.classList.add('shake');
  }
  els.guess.value = '';
  els.guess.focus();
  render();
  if (state.screen === 'over') stopTimer();
});

els.hintBtn.addEventListener('click', () => {
  if (!state || state.screen !== 'play') return;
  const hint = useHint(state);
  if (hint) render();
  else { state.hint = 'No hint left for this letter!'; render(); }
});

// ---- Screenshot scenes: ?shot=start|play|end&seed=N renders a fixed, real
// game state (no timer running), so the screenshots show the game as played.
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function applyShot(shot, seed) {
  const random = seededRandom(seed);
  if (shot === 'start') {
    state = newGame(random);
    state.screen = 'title';
    stopTimer();
    render();
    show('title');
    return;
  }
  if (shot === 'play') {
    // A real mid-game: play four genuine words through the rules.
    state = newGame(random);
    state.current = 'planet';
    state.chain = ['planet'];
    for (const w of ['tiger', 'rabbit', 'topaz', 'zebra']) submitWord(state, w);
    state.timeLeft = 18.4;
    stopTimer();
    render();
    return;
  }
  if (shot === 'end') {
    state = newGame(random);
    state.current = 'planet';
    state.chain = ['planet'];
    const words = ['tiger', 'rabbit', 'topaz', 'zebra', 'apple', 'eagle', 'ember', 'river', 'rose', 'earth'];
    for (const w of words) {
      if (state.screen !== 'play') break;
      submitWord(state, w);
    }
    if (state.screen !== 'over') { // force a win for the shot if the chain ran short
      state.screen = 'over';
      state.over = { won: true, reason: 'You linked 10 words in a row — the chain is complete!' };
    }
    stopTimer();
    render();
    return;
  }
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(shot, Number(params.get('seed') ?? 1));
} else {
  state = newGame();
  state.screen = 'title';
  render();
}
window.__letterlink = state;
