/**
 * Shared quiz controls. Render the first question on entry. On a direct link,
 * show the same visual question and leave speech to the replay button.
 */
import { EVERY, stickerState } from './stickers.js';

export function quizShell(root, { className } = {}) {
  injectShellStyles();
  root.innerHTML = `
    <div class="round ${className}">
      <div class="round-hud">
        <div class="round-stars" role="img"></div>
      </div>
      <div class="round-challenge">
        <div class="round-question">
          <p class="big-prompt" role="status"></p>
          <div class="round-reveal" aria-hidden="true"></div>
        </div>
        <div class="round-grid"></div>
      </div>
      <div class="round-controls">
        <button class="round-replay" title="Say it again">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3Z" fill="currentColor"/>
          <path d="M16 8q4 4 0 8M19 5q7 7 0 14" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>
          Say again
        </button>
        <button class="round-next" title="Try another">Next
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l8 7-8 7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </div>
    </div>`;

  const shellEl = root.querySelector('.round');
  const promptEl = shellEl.querySelector('.big-prompt');
  const revealEl = shellEl.querySelector('.round-reveal');
  const gridEl = shellEl.querySelector('.round-grid');
  const stars = shellEl.querySelector('.round-stars');
  const replay = shellEl.querySelector('.round-replay');
  const timers = new Set();
  const disposers = [];

  stars.innerHTML = `<svg viewBox="0 0 36 36" aria-hidden="true">
    <path d="M18 3 23 13 34 14.5 26 22 28 33 18 28 8 33 10 22 2 14.5 13 13Z"
      stroke-width="3" stroke-linejoin="round"/></svg>`.repeat(EVERY);

  function progress(complete = false) {
    const wins = stickerState().counts[className] || 0;
    const filled = wins % EVERY || (complete ? EVERY : 0);
    stars.setAttribute('aria-label', `${filled} of ${EVERY} stars`);
    Array.from(stars.children).forEach((star, i) => star.classList.toggle('lit', i < filled));
  }

  function after(ms, fn) {
    const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
    timers.add(t);
    return t;
  }

  // Cancel active hover timers as well as the advance and hint timers.
  function clearRound() {
    for (const t of timers) clearTimeout(t);
    timers.clear();
    for (const dispose of disposers) dispose();
    disposers.length = 0;
  }

  return {
    shellEl,
    promptEl,
    revealEl,
    gridEl,
    setPrompt(text) { promptEl.textContent = text; },
    ask(ctx, text, spoken = text) {
      promptEl.textContent = text;
      if (navigator.userActivation?.hasBeenActive !== false) ctx.speak(spoken);
    },
    after,
    register(dispose) { disposers.push(dispose); },
    reset() {
      clearRound();
      progress();
      replay.disabled = false;
      gridEl.replaceChildren();
    },
    celebrate(ctx) {
      replay.disabled = true;
      ctx.award();
      progress(true);
    },
    onReplay(fn) { replay.addEventListener('click', fn); },
    onNext(fn) { shellEl.querySelector('.round-next').addEventListener('click', fn); },
    dispose: clearRound,
  };
}

/** Add a group of saved mode buttons. A new mode starts a fresh question. */
export function modeChips(shell, ctx, { key, options, fallback, onChange }) {
  let current = ctx.settings.get(key, fallback);
  if (!options.some((o) => o.id === current)) current = fallback;

  const group = document.createElement('div');
  group.className = 'chip-group';
  for (const option of options) {
    const chip = document.createElement('button');
    chip.className = 'round-chip';
    chip.textContent = option.label;
    chip.setAttribute('aria-pressed', String(option.id === current));
    chip.addEventListener('click', () => {
      if (option.id === current) return;
      current = option.id;
      ctx.settings.set(key, current);
      for (const el of group.children) el.setAttribute('aria-pressed', String(el === chip));
      onChange(current);
    });
    group.appendChild(chip);
  }
  shell.shellEl.querySelector('.round-hud').appendChild(group);
  return () => current;
}

/** Ask for a different target each time. Offer a clue after two misses or a pause. */
export function pickOneRound(shell, ctx, spec) {
  let target;
  let answer;
  let busy = false;
  let misses;
  const key = spec.key ?? ((entry) => entry);

  function ask() {
    spec.ask(target);
  }

  function round() {
    shell.reset();
    busy = false;
    misses = 0;
    const choices = spec.choices();
    const fresh = choices.filter((entry) => !target || key(entry) !== key(target));
    target = ctx.pick(fresh.length ? fresh : choices);
    choices.forEach((entry, i) => {
      const btn = document.createElement('button');
      btn.className = `${spec.cardClass} pop-in`;
      spec.render(entry, btn, i);
      if (entry === target) answer = btn;
      shell.register(ctx.activatable(btn, (hit) => onPick(entry, btn, hit), { dwellMs: spec.dwellMs ?? 900 }));
      shell.gridEl.appendChild(btn);
    });
    ask();
    shell.after(8000, hint);
  }

  function hint() {
    if (!busy) answer.classList.add('is-hint');
  }

  function onPick(entry, btn, hit) {
    if (busy) return;
    if (entry === target) {
      busy = true;
      btn.classList.remove('is-hint');
      btn.classList.add('is-win');
      const win = spec.onWin(entry, btn, hit) || {};
      shell.celebrate(ctx);
      shell.after(win.delayMs ?? 1900, round);
    } else {
      ctx.audio.oops();
      btn.classList.remove('shake');
      void btn.offsetWidth;
      btn.classList.add('shake');
      if (++misses >= 2) hint();
    }
  }

  shell.onReplay(ask);
  shell.onNext(round);
  round();
  return { round, ask };
}

function injectShellStyles() {
  if (document.getElementById('round-styles')) return;
  const css = document.createElement('style');
  css.id = 'round-styles';
  css.textContent = `
    .round {
      container-type:size; height:100%; display:flex; flex-direction:column;
      align-items:center; justify-content:space-evenly; --ink:#173961; --gold:#ffda43;
      background:
        radial-gradient(ellipse 70% 24% at 0 107%, color-mix(in srgb,var(--bg1) 20%,transparent) 99%, transparent),
        radial-gradient(ellipse 90% 20% at 102% 108%, color-mix(in srgb,var(--bg2) 17%,transparent) 99%, transparent),
        linear-gradient(color-mix(in srgb,var(--bg1) 16%,transparent),transparent 60%);
    }
    .round button { font-family:var(--font); font-weight:800; color:var(--ink); padding:0;
      border:none; cursor:pointer; transition:transform .16s ease, box-shadow .16s ease; }
    .round-hud, .round-controls, .round-grid, .round-reveal, .chip-group, .round-stars {
      display:flex; justify-content:center; align-items:center; gap:clamp(8px,2.5cqw,24px); }
    .round-hud { flex-wrap:wrap; row-gap:8px; }
    .round-stars, .chip-group { gap:2px; border-radius:99px; padding:4px;
      background:color-mix(in srgb,var(--text) 10%,transparent); }
    .round-stars { padding:6px 10px; gap:6px; }
    .round-stars svg { width:clamp(24px,5cqh,38px); fill:#f6fbff; stroke:#8da8ba; }
    .round-stars .lit { stroke:#e38a15; fill:var(--gold); animation:popIn .32s ease; }
    .round .round-chip { min-height:44px; min-width:46px; padding:0 clamp(5px,1.4cqw,18px);
      border-radius:99px; font-size:clamp(.88rem,2.6cqw,1.1rem); color:var(--text); background:none; }
    .round .round-chip[aria-pressed="true"] { color:var(--ink); background:#fff; box-shadow:0 3px 5px #14345428; }
    .round-challenge, .round-question { display:flex; flex-direction:column; align-items:center; }
    .round-challenge { gap:clamp(16px,4cqh,40px); width:100%; }
    .round-question { gap:clamp(8px,1.7cqh,18px); }
    .round .big-prompt { padding:0 5px; margin:0; font-size:clamp(1.15rem,min(6.2cqw,6cqh),3.15rem); line-height:1.12; }
    .round-reveal { --disc:clamp(56px,min(29cqw,17cqh),150px); min-width:var(--disc); height:var(--disc);
      font-size:calc(.68 * var(--disc)); font-weight:900; line-height:1; background:#fff;
      color:var(--ink); border-radius:999px; box-shadow:0 5px 0 #b2d3df, 0 10px 19px #1739611c; }
    .round-grid { --size:clamp(62px,min(29cqw,31cqh),236px); }
    .round-grid button { display:flex; flex-direction:column; align-items:center; justify-content:center;
      background:var(--card-bg,#fff); border-radius:calc(.17 * var(--size)); width:var(--size); height:var(--size);
      border:clamp(3px,.6cqw,7px) solid white; box-shadow:0 6px 0 #b6ccdd, 0 13px 18px #112b5421; }
    .round-grid .is-hint { outline:5px solid var(--gold); animation:quizHint 1.1s ease-in-out 3; }
    @keyframes quizHint { 50% { transform:translateY(-6px); } }
    .round-grid .is-win, .round-grid .is-counted { border-color:#2ed89d; box-shadow:0 6px 0 #129c79, 0 13px 18px #112b5421; }
    .round-controls button { display:flex; gap:6px; align-items:center; border-radius:99px;
      font-size:clamp(1rem,3cqh,1.35rem); padding:0 clamp(10px,3cqw,26px); min-height:clamp(44px,8cqh,62px);
      background:#fff; box-shadow:0 5px 0 #b0d1de,0 9px 12px #17396117; }
    .round-controls svg { width:1.25em; }
    .round-controls .round-next { background:var(--gold); box-shadow:0 5px 0 #e29326,0 9px 12px #17396117; }
    .round-replay:disabled { opacity:.65; cursor:default; }
    @media (hover:hover) { .round button:enabled:hover { transform:translateY(-3px); } }
    .round button:enabled:active { transform:translateY(3px) scale(.97); }
    @container (width < 500px) {
      .round-stars { flex-basis:100%; background:none; padding:0; }
    }
    @container (height < 440px) and (width >= 450px) {
      .round-hud { gap:6px; }
      .round-stars { flex-basis:auto; }
      .round-challenge { flex-direction:row; justify-content:space-evenly; gap:0; }
      .round-question { width:33%; }
      .round-grid { --size:min(19cqw,38cqh,152px); gap:1.75cqw; }
      .round-reveal { --disc:min(14cqw,26cqh); }
      .round .big-prompt { font-size:clamp(1rem,5.5cqh,1.5rem); }
    }
  `;
  document.head.appendChild(css);
}
