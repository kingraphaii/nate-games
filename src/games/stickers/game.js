/**
 * Sticker Book — the collection every game feeds.
 *
 * One shelf per game. Earned stickers are full color and speak their name on
 * a tap; unearned slots are dimmed mystery silhouettes with a "?" so there is
 * always something to look forward to — never a failure state. A big counter
 * celebrates the total. The catalog and the earning rules live in
 * core/stickers.js. Each shelf links directly to its game. The meadow stores
 * copies of earned stickers, so editing a scene never changes the collection.
 */
import { CATALOG, stickerState } from '../../core/stickers.js';

export default {
  id: 'stickers',
  title: 'Sticker Book',
  emoji: '📖',
  blurb: 'See the stickers you have won!',
  tags: ['rewards', 'collection'],

  mount(root, ctx) {
    injectStyles();
    const sets = Object.entries(CATALOG);
    const catalog = sets.flatMap(([, set]) => set.items);
    const unlocked = new Set(stickerState().earned);
    const earned = new Map(catalog.filter(item => unlocked.has(item.id)).map(item => [item.id, item]));
    root.innerHTML = `
      <div class="stickerbook">
        <div class="sb-head">
          <button aria-pressed="true">📖 My stickers</button>
          <button aria-pressed="false">🌼 My meadow</button>
        </div>
        <div class="sb-collection">
          <div class="sb-summary">
            <p class="big-prompt">${earned.size === catalog.length ? 'You found every sticker!' : 'Play to collect stickers!'}</p>
            <span class="sb-count">★ ${earned.size} / ${catalog.length}</span>
          </div>
          <div class="sb-shelves"></div>
        </div>
        <div class="sb-scene" hidden></div>
      </div>`;
    const collection = root.querySelector('.sb-collection');
    const scene = root.querySelector('.sb-scene');
    const [bookButton, meadowButton] = root.querySelectorAll('.sb-head button');
    function showMeadow(show) {
      collection.hidden = show;
      scene.hidden = !show;
      bookButton.setAttribute('aria-pressed', String(!show));
      meadowButton.setAttribute('aria-pressed', String(show));
      ctx.audio.pop();
    }
    bookButton.onclick = () => showMeadow(false);
    meadowButton.onclick = () => showMeadow(true);
    buildMeadow(scene, earned, ctx, bookButton);

    const shelves = root.querySelector('.sb-shelves');
    for (const [id, set] of sets) {
      const found = set.items.filter(item => earned.has(item.id)).length;
      const shelf = document.createElement('section');
      shelf.className = 'sb-shelf';
      shelf.innerHTML = `
        <header>
          <h3 class="sb-shelf-title">${set.emoji} ${set.title}</h3>
          <span>${found === set.items.length ? '🏆' : ''} ${found}/${set.items.length}</span>
          <button class="sb-play" aria-label="Play ${set.title}">▶ Play</button>
        </header>`;
      shelf.querySelector('.sb-play').addEventListener('click', () => {
        ctx.audio.pop();
        location.hash = `#/play/${id}`;
      });
      const row = document.createElement('div');
      row.className = 'sb-row';

      for (const sticker of set.items) {
        if (earned.has(sticker.id)) {
          const btn = document.createElement('button');
          btn.className = 'sb-sticker is-earned pop-in';
          btn.innerHTML = `<span class="sb-emoji">${sticker.emoji}</span>`;
          btn.setAttribute('aria-label', sticker.name);
          btn.addEventListener('click', () => {
            btn.classList.remove('wiggle');
            void btn.offsetWidth; // restart the animation
            btn.classList.add('wiggle');
            ctx.audio.pop({ pitch: 1.2 });
            ctx.speak(sticker.name);
            const r = btn.getBoundingClientRect();
            ctx.confetti(r.left + r.width / 2, r.top + r.height / 2, { count: 10 });
          });
          row.appendChild(btn);
        } else {
          const slot = document.createElement('div');
          slot.className = 'sb-sticker is-locked';
          slot.setAttribute('aria-hidden', 'true');
          slot.innerHTML = `<span class="sb-emoji">${sticker.emoji}</span><span class="sb-mystery">?</span>`;
          row.appendChild(slot);
        }
      }
      shelf.appendChild(row);
      shelves.appendChild(shelf);
    }
  },
};

function buildMeadow(scene, earned, ctx, bookButton) {
  scene.innerHTML = `
    <div class="sb-meadow">
      <div class="sb-hint">${earned.size ? 'Pick a sticker below!' : 'Win a sticker to decorate your meadow!'}</div>
      <div class="sb-board" role="group" aria-label="Drag stickers or move them with the arrow keys"></div>
    </div>
    <div class="sb-tray">
      <button aria-label="Previous stickers">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg>
      </button>
      <div class="sb-rail"></div>
      <button aria-label="Next stickers">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg>
      </button>
      <span class="sb-full" role="status" hidden>Remove a sticker to make room.</span>
      <button aria-label="Undo" disabled>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3L3 9l6 6M4 9h11a6 6 0 0 1 0 12h-4"/></svg>
        <span>Undo</span>
      </button>
      <button aria-label="Remove" disabled>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>
        <span>Remove</span>
      </button>
    </div>`;
  const tray = scene.querySelector('.sb-tray');
  if (!earned.size) {
    tray.outerHTML = '<button class="toy">Pick a game</button>';
    scene.querySelector('.toy').onclick = () => {
      bookButton.click();
      bookButton.focus();
    };
    return;
  }

  const meadow = scene.querySelector('.sb-meadow');
  const board = scene.querySelector('.sb-board');
  const hint = scene.querySelector('.sb-hint');
  const rail = tray.querySelector('.sb-rail');
  const full = tray.querySelector('.sb-full');
  const [prev, next, undo, remove] = tray.querySelectorAll('button');
  prev.onclick = () => rail.scrollBy(-rail.clientWidth, 0);
  next.onclick = () => rail.scrollBy(rail.clientWidth, 0);

  // Keep the centre of each sticker within the board at every screen size.
  const clamp = n => Math.max(0, Math.min(1, n));
  const limit = 24;
  const saved = ctx.settings.get('meadow', []);
  let pieces = (Array.isArray(saved) ? saved : [])
    .filter(p => earned.has(p?.id) && Number.isFinite(p.x) && Number.isFinite(p.y))
    .slice(0, limit).map(p => ({ id: p.id, x: clamp(p.x), y: clamp(p.y) }));
  let selected = pieces.length - 1;
  const history = [];
  let drag = null;

  function select(index) {
    selected = index;
    Array.from(board.children).forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)));
    remove.disabled = selected < 0;
  }

  function position(el, x, y) {
    el.style.left = `${x * 100}%`;
    el.style.top = `${y * 100}%`;
  }

  function draw() {
    board.replaceChildren();
    pieces.forEach((piece, i) => {
      const item = earned.get(piece.id);
      const el = document.createElement('button');
      el.innerHTML = `<span>${item.emoji}</span>`;
      el.setAttribute('aria-label', item.name);
      position(el, piece.x, piece.y);
      el.onclick = () => { if (!drag) select(i); };
      el.onpointerdown = e => {
        if (!e.isPrimary || e.button !== 0) return;
        select(i);
        el.setPointerCapture(e.pointerId);
        drag = { x: e.clientX, y: e.clientY, pointer: e.pointerId };
      };
      board.appendChild(el);
    });
    select(pieces.length - 1);
    undo.disabled = !history.length;
    hint.hidden = pieces.length > 0;
    rail.hidden = pieces.length >= limit;
    full.hidden = !rail.hidden;
    prev.hidden = next.hidden = rail.hidden || earned.size <= 2;
  }

  function remember() {
    history.push(pieces);
    if (history.length > 30) history.shift();
    undo.disabled = false;
  }
  function save() {
    ctx.settings.set('meadow', pieces);
    ctx.audio.pop();
  }
  function move(x, y) {
    const piece = pieces[selected];
    if (piece.x === x && piece.y === y) return;
    remember();
    pieces = pieces.slice();
    pieces[selected] = { id: piece.id, x, y };
    position(board.children[selected], x, y);
    save();
  }
  for (const item of earned.values()) {
    const btn = document.createElement('button');
    btn.textContent = item.emoji;
    btn.setAttribute('aria-label', `Add ${item.name}`);
    btn.onclick = e => {
      if (drag || pieces.length >= limit) return;
      remember();
      const i = pieces.length;
      pieces = [...pieces, { id: item.id, x: (0.5 + i * 0.38) % 1, y: (0.5 + i * 0.23) % 1 }];
      draw();
      save();
      const el = board.lastElementChild;
      el.classList.add('pop-in');
      if (!e.detail) el.focus();
      const r = el.getBoundingClientRect();
      ctx.confetti(r.left + r.width / 2, r.top + r.height / 2, { count: 10 });
      ctx.speak(item.name);
    };
    rail.appendChild(btn);
  }

  meadow.onclick = e => {
    if (drag || e.target !== meadow || selected < 0) return;
    const r = board.getBoundingClientRect();
    move(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height));
  };
  board.onpointermove = e => {
    if (drag?.pointer !== e.pointerId) return;
    const piece = pieces[selected];
    drag.left = clamp(piece.x + (e.clientX - drag.x) / board.clientWidth);
    drag.top = clamp(piece.y + (e.clientY - drag.y) / board.clientHeight);
    position(board.children[selected], drag.left, drag.top);
  };
  board.onpointerup = e => {
    if (drag?.pointer !== e.pointerId) return;
    if (drag.left != null) move(drag.left, drag.top);
    drag = null;
  };
  board.onlostpointercapture = e => {
    if (drag?.pointer !== e.pointerId) return;
    drag = null;
    const p = pieces[selected];
    position(board.children[selected], p.x, p.y);
  };
  board.onkeydown = e => {
    if (drag) return;
    const offset = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!offset && e.key !== 'Delete' && e.key !== 'Backspace') return;
    e.preventDefault();
    select(Array.from(board.children).indexOf(e.target));
    if (!offset) return remove.click();
    const p = pieces[selected];
    move(clamp(p.x + offset[0] * .05), clamp(p.y + offset[1] * .05));
  };
  remove.onclick = () => {
    if (drag) return;
    remember();
    pieces = pieces.filter((_, i) => i !== selected);
    draw();
    save();
    (board.lastElementChild || undo).focus();
  };
  undo.onclick = () => {
    if (drag) return;
    pieces = history.pop();
    draw();
    save();
  };
  draw();
}

function injectStyles() {
  if (document.getElementById('stickers-styles')) return;
  const css = document.createElement('style');
  css.id = 'stickers-styles';
  css.textContent = `
    .stickerbook { height:100%; display:flex; flex-direction:column; container-type:size;
      background:radial-gradient(#79acc02b 1px, transparent 1.5px) 0 0/16px 16px; }
    .sb-collection { overflow-y:auto; touch-action:pan-y; padding:0 clamp(8px,2vw,22px) 36px; }
    .sb-head, .sb-summary, .sb-shelf header { display:flex; align-items:center; justify-content:center;
      gap:10px; font-weight:800; }
    .sb-head { margin:clamp(5px,2cqh,18px) auto; gap:2px; background:#cce6f5;
      border-radius:40px; padding:4px; }
    .sb-head button { font:400 clamp(.94rem,4.8cqw,1.3rem)/1 var(--display); background:none;
      color:var(--ink); cursor:pointer; border:0; border-radius:40px; min-height:44px; padding:0 1em; }
    .sb-head button[aria-pressed=true] { background:white; box-shadow:0 3px 6px #15396d3d; }
    .sb-summary { flex-wrap:wrap; margin-bottom:20px; }
    .sb-summary .big-prompt { margin:0; padding:0; }
    .sb-count, .sb-play { border-radius:24px; background:#ffe58a; color:#283c5f;
      white-space:nowrap; padding:8px 14px; font-size:1.2rem; }
    .sb-shelves { display:grid; gap:20px; margin:auto; max-width:960px;
      grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr)); }
    .sb-shelf { --paper:#e5f5ff; color:#23395b; padding:clamp(8px,1.5vw,16px);
      background:var(--paper); border:4px solid white; border-radius:24px;
      box-shadow:0 5px 0 #2f638220,0 6px 15px #255b7725; }
    .sb-shelf:nth-child(4n+2) { --paper:#ffebed; }
    .sb-shelf:nth-child(4n+3) { --paper:#e1faee; }
    .sb-shelf:nth-child(4n+4) { --paper:#fff1d8; }
    .sb-shelf header { margin-bottom:14px; font-size:clamp(.94rem,2vw,1.15rem); }
    .sb-shelf-title { margin:0 auto 0 0; font-size:clamp(1rem,3.3vw,1.35rem); }
    .sb-play { font:inherit; min-height:44px; padding:6px 12px; cursor:pointer;
      background:#ffda63; border:0; box-shadow:0 4px #e4a32a; }
    .sb-row { display:grid; grid-template-columns:repeat(4,1fr); gap:clamp(6px,1.2vw,12px); }
    .sb-sticker { position:relative; aspect-ratio:1; border:none; border-radius:24%;
      display:grid; place-items:center; padding:0; }
    .sb-sticker.is-earned { background:white; box-shadow:0 4px #1c527329; cursor:pointer; }
    .sb-sticker.is-earned, .sb-play { transition:transform .12s ease; }
    @media (hover:hover) { .sb-sticker.is-earned:hover, .sb-play:hover { transform:translateY(-3px) scale(1.05); } }
    .sb-sticker.is-earned:active, .sb-play:active { transform:scale(.94); }
    .sb-emoji { font-size:clamp(1.9rem,6vw,3.3rem); line-height:1; }
    .sb-sticker.is-locked { background:#ffffff88; border:2px dashed #3a62793d; }
    .sb-sticker.is-locked .sb-emoji { filter:brightness(0); opacity:.09; }
    .sb-mystery { position:absolute; font-size:clamp(1.6rem,5vw,2.4rem); font-weight:800; color:#516683; }
    .sb-scene { flex:1; min-height:0; display:flex; flex-direction:column;
      padding:0 clamp(6px,1.5cqw,20px) clamp(8px,2cqh,20px); gap:clamp(6px,1.6cqh,14px); }
    .sb-scene > .toy { align-self:center; padding:0 1em; background:#ffdc61; box-shadow:0 4px #da9428; }
    .sb-meadow { position:relative; flex:1; display:grid; place-items:center; touch-action:none;
      background:#0aa3fd url("assets/meadow.webp") center / 100% 100% no-repeat;
      border-radius:24px; box-shadow:inset 0 4px 10px #14559b40;
      --piece:clamp(44px,min(16cqw,14cqh),108px); }
    .sb-board { position:absolute; inset:calc(var(--piece)/2 + 6px); pointer-events:none; }
    .sb-board button { position:absolute; translate:-50% -50%; pointer-events:auto; cursor:grab;
      border:none; background:transparent; border-radius:50%; padding:0; width:var(--piece);
      height:var(--piece); line-height:1; font-size:calc(var(--piece) * .87); }
    .sb-board button span { display:block; pointer-events:none;
      filter:drop-shadow(2px 2px white) drop-shadow(-2px -2px white) drop-shadow(0 4px 3px #19457455); }
    .sb-board button[aria-pressed=true] { outline:3px dashed white; z-index:1; background:#ffffff42; }
    .sb-board button:active { cursor:grabbing; transform:scale(1.06); }
    .sb-board button:focus-visible { outline:4px solid var(--ink); z-index:2; }
    .sb-hint { max-width:90%; pointer-events:none; text-align:center; background:white; color:var(--ink);
      border-radius:24px; padding:.6em 1em; font:400 clamp(1.1rem,4cqh,2rem)/1.1 var(--display);
      box-shadow:0 5px #1686b54f; }
    .sb-tray, .sb-rail { display:flex; align-items:center; gap:clamp(4px,1cqw,12px); }
    .sb-tray { width:100%; max-width:1000px; margin:auto; }
    .sb-tray button { color:var(--ink); min-width:44px; min-height:44px; background:#ffdc61;
      border:0; padding:0 .5em; border-radius:18px; cursor:pointer; font:400 1.25rem/1 var(--display);
      box-shadow:0 4px #da9428; display:flex; align-items:center; justify-content:center; gap:6px; }
    .sb-tray svg { width:24px; height:24px; fill:none; stroke:currentColor; stroke-width:3.5;
      stroke-linecap:round; stroke-linejoin:round; }
    .sb-tray button:disabled { opacity:.48; cursor:default; }
    .sb-tray button:enabled:active { translate:0 3px; }
    .sb-rail { flex:1; overflow-x:auto; touch-action:pan-x; justify-content:safe center;
      padding:6px 4px; scroll-snap-type:x proximity; scrollbar-width:none; }
    .sb-rail button { background:white; box-shadow:0 4px #b2d9f3; padding:0;
      font-size:clamp(1.8rem,6cqh,2.9rem); min-width:max(44px,1.5em); height:max(44px,1.5em);
      scroll-snap-align:start; }
    .sb-rail button:focus-visible { outline-offset:-3px; }
    .sb-full { flex:1; text-align:center; }
    @container (width < 650px) { .sb-tray button span { display:none; } }
    @container (width < 340px) { .sb-head button { padding:0 .65em; } }
    @container (aspect-ratio < 1/1) { .sb-meadow { background-image:url("assets/meadow-small.webp"); } }
  `;
  document.head.appendChild(css);
}
