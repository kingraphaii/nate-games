/** Find matching animals. Peek shows the whole board without losing the first selection. */
import { ANIMALS, portrait } from '../animals/portraits.js';

const SIZES = [2, 3, 6];
const PAW = `<svg aria-hidden="true" viewBox="0 0 100 100">
  <ellipse cx="18" cy="44" rx="10" ry="14" transform="rotate(-24 18 44)"/>
  <ellipse cx="38" cy="25" rx="10" ry="14" transform="rotate(-8 38 25)"/>
  <ellipse cx="62" cy="25" rx="10" ry="14" transform="rotate(8 62 25)"/>
  <ellipse cx="82" cy="44" rx="10" ry="14" transform="rotate(24 82 44)"/>
  <path d="M50 44C34 44 11 72 24 84Q31 91 42 86Q50 82 58 86Q69 91 76 84C89 72 66 44 50 44"/>
</svg>`;

export default {
  id: 'memory',
  title: 'Memory Match',
  emoji: '🐾',
  blurb: 'Turn the cards and find the pairs!',
  tags: ['memory', 'animals'],

  mount(root, ctx) {
    injectStyles();
    root.innerHTML = `
      <div class="memory">
        <div class="mem-layout">
          <div class="mem-options" role="group" aria-label="Number of pairs">
            ${SIZES.map(n => `<button>${n} pairs</button>`).join('')}
          </div>
          <div class="mem-status" role="status">
            <span class="mem-prompt"></span>
            <span class="mem-count">${PAW}<span></span></span>
          </div>
          <div class="mem-board"><div class="mem-grid"></div></div>
          <div class="mem-controls">
            <button class="mem-peek">
              <svg viewBox="0 0 32 24" aria-hidden="true">
                <path d="M2 12Q16 -9 30 12Q16 33 2 12Z" fill="none" stroke="currentColor" stroke-width="3"/>
                <circle cx="16" cy="12" r="5" fill="currentColor"/>
              </svg>Peek
            </button>
            <button class="mem-replay">↻ New cards</button>
          </div>
        </div>
      </div>`;
    const grid = root.querySelector('.mem-grid');
    const prompt = root.querySelector('.mem-prompt');
    const count = root.querySelector('.mem-count span');
    const peek = root.querySelector('.mem-peek');
    const replay = root.querySelector('.mem-replay');
    const options = root.querySelectorAll('.mem-options button');
    const saved = ctx.settings.get('pairs', 2);
    let pairs = SIZES.includes(saved) ? saved : 2;
    let cards, first, found, timer;

    function status(message) {
      prompt.textContent = message;
      count.textContent = `${found} / ${pairs}`;
    }

    // Keep hidden portraits out of the accessible name until the child flips a card.
    function show(card, up) {
      const { button, animal, number } = card;
      button.classList.toggle('is-up', up);
      const detail = card.matched ? `${animal.name}, matched` : up ? animal.name : 'face down';
      button.setAttribute('aria-label', `Card ${number}, ${detail}`);
    }

    function preview(list, ms) {
      peek.disabled = true;
      for (const card of list) show(card, true);
      timer = setTimeout(() => {
        for (const card of list) show(card, false);
        timer = null;
        peek.disabled = false;
        status(first ? `Find the ${first.animal.name.toLowerCase()}!` : 'Find the pairs!');
      }, ms);
    }

    function choose(card) {
      if (timer || card.matched || card === first) return;
      show(card, true);
      ctx.audio.pop({ pitch: first ? 1.25 : 1 });
      if (!first) {
        first = card;
        const clue = `Find the ${card.animal.name.toLowerCase()}!`;
        status(clue);
        ctx.speak(clue);
        return;
      }

      const other = first;
      first = null;
      if (card.animal !== other.animal) {
        status('Try again!');
        ctx.speak(card.animal.name);
        preview([other, card], 1300);
        return;
      }

      found++;
      for (const match of [other, card]) {
        match.matched = true;
        match.button.classList.add('is-matched');
        match.button.disabled = true;
        show(match, true);
        const r = match.button.getBoundingClientRect();
        ctx.confetti(r.left + r.width / 2, r.top + r.height / 2, { count: 14 });
      }
      ctx.audio.cheer();
      if (found === pairs) {
        status('You found them all!');
        ctx.speak('You found all the pairs!');
        peek.hidden = true;
        replay.textContent = '↻ Play again';
        replay.focus({ preventScroll: true });
        ctx.award();
      } else {
        status('A pair!');
        ctx.speak(`A pair! ${card.animal.sound}!`);
      }
    }

    function dispose() {
      clearTimeout(timer);
      timer = null;
      for (const card of cards || []) card.dispose();
    }

    function deal() {
      dispose();
      found = 0;
      first = null;
      peek.hidden = peek.disabled = false;
      replay.textContent = '↻ New cards';
      status('Find the pairs!');
      options.forEach((option, i) => option.setAttribute('aria-pressed', String(SIZES[i] === pairs)));
      grid.replaceChildren();
      grid.dataset.pairs = pairs;
      const animals = ctx.shuffle(ANIMALS).slice(0, pairs);
      cards = ctx.shuffle([...animals, ...animals]).map((animal, i) => {
        const button = document.createElement('button');
        button.className = 'mem-card';
        button.innerHTML = `<span class="mem-back">${PAW}</span>
          <span class="mem-face">${portrait(animal)}</span>`;
        const card = { animal, button, number: i + 1, matched: false };
        show(card, false);
        card.dispose = ctx.activatable(button, () => choose(card));
        grid.appendChild(button);
        return card;
      });
    }

    options.forEach((option, i) => {
      option.onclick = () => {
        if (pairs === SIZES[i]) return;
        pairs = SIZES[i];
        ctx.settings.set('pairs', pairs);
        ctx.audio.pop();
        deal();
      };
    });
    peek.onclick = () => {
      ctx.audio.pop();
      status('Take a look!');
      preview(cards.filter(card => !card.matched && card !== first), 2500);
    };
    replay.onclick = () => {
      ctx.audio.pop();
      deal();
    };
    deal();
    return dispose;
  },
};

function injectStyles() {
  if (document.getElementById('memory-styles')) return;
  const css = document.createElement('style');
  css.id = 'memory-styles';
  css.textContent = `
    .memory {
      container-type:size; height:100%;
      background:radial-gradient(ellipse 65% 18% at 100% 108%,#58ccd734 99%,transparent),
        radial-gradient(ellipse 85% 25% at 0 108%,#57bbe527 99%,transparent),
        linear-gradient(#52cfff33,transparent);
    }
    .mem-layout {
      display:grid; grid-template-rows:auto auto 1fr auto; height:100%;
      gap:clamp(6px,2cqh,20px); padding:clamp(8px,2.6cqh,26px) 8px clamp(12px,3cqh,30px);
    }
    .memory button { font:400 clamp(1rem,min(4.7cqw,3.5cqh),1.5rem)/1 var(--display);
      color:var(--ink); cursor:pointer; padding:0; border:0; transition:transform .14s ease; }
    .mem-options,.mem-status,.mem-controls,.mem-count {
      display:flex; justify-content:center; align-items:center; gap:clamp(8px,2cqw,18px); }
    .mem-options { justify-self:center; background:#24467522; padding:4px; gap:2px; border-radius:40px; }
    .mem-options button { color:var(--text); background:transparent; border-radius:30px;
      padding:0 clamp(10px,2.8cqw,22px); min-height:44px; }
    .mem-options button[aria-pressed="true"] { color:var(--ink); background:white; box-shadow:0 3px 6px #18324e33; }
    .mem-status { font:400 clamp(1.1rem,min(5.4cqw,5cqh),2.4rem)/1.1 var(--display); }
    .mem-count { border-radius:24px; background:#ffdf61; color:#773918; padding:.24em .6em; font-size:.75em; gap:.4em; }
    .mem-count svg { width:1.15em; fill:currentColor; }
    .mem-board { container-type:size; min-height:0; display:grid; place-items:center; }
    .mem-grid {
      --cols:2; --rows:2; --g:clamp(7px,min(3cqw,4cqh),22px);
      --size:min(230px, (100cqw - 8px + var(--g)) / var(--cols) - var(--g),
        (100cqh - 14px + var(--g)) / var(--rows) - var(--g));
      display:grid; grid-template-columns:repeat(var(--cols),var(--size)); gap:var(--g);
    }
    .mem-grid[data-pairs="3"] { --cols:3; }
    .mem-grid[data-pairs="6"] { --cols:4; --rows:3; }
    @container (aspect-ratio < 1) {
      .mem-grid[data-pairs="3"] { --cols:2; --rows:3; }
      .mem-grid[data-pairs="6"] { --cols:3; --rows:4; }
    }
    @container (aspect-ratio > 5/2) {
      .mem-grid[data-pairs="2"] { --cols:4; --rows:1; }
      .mem-grid[data-pairs="6"] { --cols:6; --rows:2; }
    }
    .memory .mem-card { position:relative; background:transparent; width:100%; aspect-ratio:1;
      perspective:600px; border-radius:18%; }
    .mem-back,.mem-face {
      position:absolute; inset:0; display:grid; place-items:center; border-radius:inherit;
      border:clamp(3px,calc(.038 * var(--size)),8px) solid white;
      box-shadow:0 4px #a8c9e8,0 7px 12px #22356438; backface-visibility:hidden;
      transition:transform .34s ease; pointer-events:none;
    }
    .mem-back { background:repeating-conic-gradient(from 10deg,#ffffff0f 0 12deg,transparent 12deg 24deg),
      linear-gradient(#22c9ff,#226be5); }
    .mem-back::before { content:''; position:absolute; inset:6%; border:2px dashed #fff9; border-radius:15%; }
    .mem-back svg { width:67%; fill:#ffd554; stroke:#fff8cb; stroke-width:3;
      filter:drop-shadow(0 4px #e87d24) drop-shadow(0 4px 3px #07357755); }
    .mem-face { background:white; transform:rotateY(180deg); }
    .mem-face .animal-portrait { width:100%; height:100%; clip-path:inset(1% round 15%); }
    .mem-card.is-up .mem-face { transform:rotateY(0); }
    .mem-card.is-up .mem-back { transform:rotateY(-180deg); }
    .mem-card.is-matched .mem-face { border-color:#40deb0; box-shadow:0 4px #0e9673; }
    .mem-card.is-matched .mem-face::after { content:'✓'; position:absolute; bottom:-3%; right:-3%;
      background:#008764; color:white; border:3px solid white; border-radius:50%; width:28%; height:28%;
      display:grid; place-items:center; font-size:calc(.18 * var(--size)); animation:popIn .3s ease; }
    .memory button:disabled { cursor:default; }
    .mem-controls button { display:flex; align-items:center; gap:7px; min-height:clamp(44px,8cqh,58px);
      padding:0 clamp(12px,3cqw,24px); background:white; border-radius:40px; box-shadow:0 5px #a8c9e8; }
    .mem-peek svg { width:1.3em; }
    .mem-peek:disabled { opacity:.65; }
    .mem-controls .mem-replay { background:#ffda43; box-shadow:0 5px #e59324; }
    @media (hover:hover) { .memory button:enabled:hover { transform:translateY(-3px); } }
    .memory button:enabled:active { transform:translateY(2px) scale(.97); }
    @container (height < 380px) and (width > 445px) {
      .mem-layout { grid-template-columns:174px 1fr; grid-template-rows:1fr auto 1fr; }
      .mem-board { grid-row:1/4; grid-column:2; }
      .mem-options { align-self:end; }
      .mem-options button { padding:0 4px; font-size:.89rem; }
      .mem-status { flex-direction:column; gap:4px; }
      .mem-controls { align-self:start; gap:6px; }
      .mem-controls button { padding:0 7px; font-size:.93rem; }
      .mem-peek svg { display:none; }
    }
  `;
  document.head.appendChild(css);
}
