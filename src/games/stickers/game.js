/**
 * Sticker Book — the collection every game feeds.
 *
 * One shelf per game. Earned stickers are full color and speak their name on
 * a tap; unearned slots are dimmed mystery silhouettes with a "?" so there is
 * always something to look forward to — never a failure state. A big counter
 * celebrates the total. The catalog and the earning rules live in
 * core/stickers.js. Each shelf links directly to its game.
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
    const state = stickerState();
    const earned = new Set(state.earned);

    const book = document.createElement('div');
    book.className = 'stickerbook';

    const sets = Object.entries(CATALOG);
    const count = earned.size;
    const total = sets.reduce((sum, [, set]) => sum + set.items.length, 0);
    const head = document.createElement('div');
    head.className = 'sb-head';
    head.innerHTML = `
      <p class="big-prompt">${count === total ? 'You found every sticker!' : 'Play to collect stickers!'}</p>
      <span class="sb-count">★ ${count} / ${total}</span>`;
    book.appendChild(head);

    const shelves = document.createElement('div');
    shelves.className = 'sb-shelves';
    book.appendChild(shelves);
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

    root.appendChild(book);
    return () => {};
  },
};

function injectStyles() {
  if (document.getElementById('stickers-styles')) return;
  const css = document.createElement('style');
  css.id = 'stickers-styles';
  css.textContent = `
    .stickerbook { height:100%; overflow-y:auto; touch-action:pan-y;
      padding:clamp(10px,2vw,22px) clamp(8px,2vw,22px) 36px;
      background:radial-gradient(#79acc02b 1px, transparent 1.5px) 0 0/16px 16px; }
    .sb-head, .sb-shelf header { display:flex; align-items:center; justify-content:center;
      gap:10px; font-weight:800; }
    .sb-head { flex-wrap:wrap; margin-bottom:20px; }
    .sb-head .big-prompt { margin:0; padding:0; }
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
  `;
  document.head.appendChild(css);
}
