/**
 * Count With Me — a tap-to-count number game.
 *
 * A handful of friendly objects appear (e.g. 3 ducks). The narrator says
 * "Tap and count the ducks!", and as the child taps each one it bounces, gets
 * a numbered badge, and the narrator counts out loud — "one... two... three!".
 * A big numeral at the top grows with each tap so the spoken word, the quantity,
 * and the written digit all line up. Finish the set → cheer, confetti, and the
 * total is named ("Three ducks!"). Then a fresh round.
 *
 * A 1–5 / 1–10 chip picks the counting range (persisted per device).
 *
 * Teaches: counting, one-to-one correspondence, numeral recognition, and
 * careful clicking. Uses the core/round.js shell for the frame and timers;
 * the tap-all count loop is its own (it is not a pick-one game).
 */
import { quizShell, modeChips } from '../../core/round.js';

// Objects to count. Each has a singular + plural name (for natural speech)
// and a big, cheerful emoji.
const ITEMS = [
  { one: 'apple', many: 'apples', emoji: '🍎' },
  { one: 'duck', many: 'ducks', emoji: '🦆' },
  { one: 'star', many: 'stars', emoji: '⭐' },
  { one: 'balloon', many: 'balloons', emoji: '🎈' },
  { one: 'fish', many: 'fish', emoji: '🐠' },
  { one: 'car', many: 'cars', emoji: '🚗' },
  { one: 'cookie', many: 'cookies', emoji: '🍪' },
  { one: 'flower', many: 'flowers', emoji: '🌸' },
  { one: 'frog', many: 'frogs', emoji: '🐸' },
  { one: 'banana', many: 'bananas', emoji: '🍌' },
];

// Spoken number words, indexed by the number itself (NUMBER_WORDS[3] === 'three').
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

// An ascending note per count, so the tally climbs in pitch as you go.
const COUNT_NOTES = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5'];

export default {
  id: 'numbers',
  title: 'Count With Me',
  emoji: '🔢',
  blurb: 'Tap each one and count out loud!',
  tags: ['numbers', 'counting'],

  mount(root, ctx) {
    injectStyles();
    const shell = quizShell(root, { className: 'numbers' });

    const tallyEl = shell.revealEl;
    tallyEl.classList.add('numbers-tally');

    const getMax = modeChips(shell, ctx, {
      key: 'max',
      options: [
        { id: 5, label: '1–5' },
        { id: 10, label: '1–10' },
      ],
      fallback: 5,
      onChange: () => round(),
    });

    let item = null;     // the object kind for this round
    let total = 0;       // how many to count this round
    let counted = 0;     // how many have been tapped so far
    let busy = false;    // lock during the win celebration

    function ask() {
      const what = total === 1 ? item.one : item.many;
      shell.ask(ctx, `Count the ${what}!`, `Tap and count the ${what}!`);
    }

    function round() {
      shell.reset();
      busy = false;
      counted = 0;
      const totals = Array.from({ length: getMax() }, (_, i) => i + 1);
      total = ctx.pick(totals.filter((n) => n !== total));
      item = ctx.pick(ITEMS.filter((entry) => entry !== item));

      tallyEl.textContent = '0';
      tallyEl.classList.remove('is-done');
      shell.gridEl.classList.toggle('is-large', total > 6);
      for (let i = 0; i < total; i++) {
        const btn = document.createElement('button');
        btn.className = 'count-item pop-in';
        btn.setAttribute('aria-label', item.one);
        btn.innerHTML = `
          <span class="count-emoji">${item.emoji}</span>
          <span class="count-badge" aria-hidden="true"></span>`;
        shell.register(ctx.activatable(btn, (hit) => onTap(btn, hit), { dwellMs: 900 }));
        shell.gridEl.appendChild(btn);
      }
      ask();
    }

    function onTap(btn, hit) {
      if (busy || btn.classList.contains('is-counted')) return;

      counted += 1;
      btn.classList.add('is-counted', 'wiggle');
      btn.disabled = true;
      btn.setAttribute('aria-label', `${item.one} ${counted}`);
      btn.querySelector('.count-badge').textContent = String(counted);

      // Connect quantity → numeral → spoken word, all at once.
      tallyEl.textContent = String(counted);
      tallyEl.classList.remove('bump');
      void tallyEl.offsetWidth; // restart the bump animation
      tallyEl.classList.add('bump');
      ctx.audio.note(COUNT_NOTES[counted] || 'C5', { duration: 0.35, type: 'triangle' });
      ctx.speak(NUMBER_WORDS[counted] || String(counted));

      if (counted === total) finish(hit);
    }

    function finish(hit) {
      busy = true;
      const what = total === 1 ? item.one : item.many;
      tallyEl.classList.add('is-done');
      shell.setPrompt(`${total} ${what}!`);
      ctx.confetti(hit.x, hit.y);
      shell.celebrate(ctx);

      // Let the last count number land, then name the total and celebrate.
      shell.after(550, () => {
        ctx.audio.cheer();
        ctx.speak(`${NUMBER_WORDS[total] || total} ${what}! Great counting!`);
        shell.after(2200, round);
      });
    }

    shell.onReplay(ask);
    shell.onNext(round);
    round();

    return shell.dispose;
  },
};

function injectStyles() {
  if (document.getElementById('numbers-styles')) return;
  const css = document.createElement('style');
  css.id = 'numbers-styles';
  css.textContent = `
    .numbers-tally.bump { animation:nuBump .32s ease; }
    .numbers-tally.is-done { background:var(--gold); animation:popIn .5s ease; }
    @keyframes nuBump { 50% { transform:scale(1.12); } }
    .numbers .round-grid { --size:min(27cqw,18cqh,158px); flex-wrap:wrap;
      gap:clamp(10px,2cqh,20px) 2cqw; max-width:100%; }
    .numbers .round-grid.is-large { --size:min(17cqw,18cqh,146px);
      max-width:calc(5 * var(--size) + 8cqw + 2px); }
    .count-item { position:relative; }
    .count-emoji { font-size:calc(.62 * var(--size)); line-height:1; }
    .round-grid .count-item.is-counted { background:#daf9ea; cursor:default; }
    .count-item.is-counted .count-emoji { opacity:.52; }
    .count-badge { position:absolute; top:-10%; right:-10%; width:43%; height:43%;
      display:grid; place-items:center; border-radius:50%; background:#097659; color:white;
      font-size:calc(.26 * var(--size)); box-shadow:0 3px 5px #17396136;
      transform:scale(0); transition:transform .18s ease; }
    .count-item.is-counted .count-badge { transform:scale(1); }
    @container (width < 475px) and (height > 545px) {
      .numbers .round-grid.is-large { --size:min(23cqw,10cqh); max-width:calc(3 * var(--size) + 5cqw); }
    }
    @container (height < 440px) and (width >= 450px) {
      .numbers .round-grid { --size:max(44px,min(18cqw,21cqh)); width:61%; gap:9px 1.5cqw; }
      .numbers .round-grid.is-large { --size:max(44px,min(10.5cqw,21cqh)); }
    }
  `;
  document.head.appendChild(css);
}
