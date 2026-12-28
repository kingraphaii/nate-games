/**
 * Match It — color & shape matching game.
 *
 * One big "target" shape sits up top with a prompt: "Find the red star!".
 * Below are 3 choice cards; exactly one matches the target. Mode chips isolate
 * one concept at a time:
 *   Both   -> cards differ in shape and/or color (match both to win)
 *   Shapes -> every card shares one color, so only the shape matters
 *   Colors -> every card shares one shape, so only the color matters
 *   Correct → cheer, confetti, a happy wiggle, and the match is named aloud.
 *   Wrong   → a gentle shake and an "oops" (never punishing, never ends).
 *
 * Teaches: shape names, color names, and careful mouse aiming.
 * Built on the core/round.js quiz scaffold.
 */
import { quizShell, pickOneRound, modeChips } from '../../core/round.js';

// Kid-clear colors. `name` is what the narrator says; `hex` paints the SVG.
const COLORS = [
  { name: 'red', hex: '#ff4d4d' },
  { name: 'blue', hex: '#4d8bff' },
  { name: 'green', hex: '#3fc25b' },
  { name: 'yellow', hex: '#ffd43b' },
  { name: 'purple', hex: '#9b5de5' },
  { name: 'orange', hex: '#ff922b' },
  { name: 'pink', hex: '#ff8fab' },
  { name: 'teal', hex: '#20c997' },
  { name: 'brown', hex: '#a9714b' },
];

// Shape names the narrator speaks; geometry lives in shapeSVG().
const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart', 'oval', 'diamond', 'moon'];

/**
 * Build an inline SVG string for a shape in a chosen color.
 * Inline (not emoji) so the color is fully controllable. Bold fill with a
 * subtle darker outline so every shape reads clearly for little eyes.
 */
function shapeSVG(shape, color, size) {
  const pieces = {
    circle: '<circle cx="50" cy="50" r="40"/>',
    square: '<rect x="14" y="14" width="72" height="72" rx="12"/>',
    triangle: '<polygon points="50,12 90,86 10,86"/>',
    star: '<polygon points="50,8 61,38 93,38 67,58 77,90 50,70 23,90 33,58 7,38 39,38"/>',
    heart: '<path d="M50 87 C-27 37 24 -5 50 30 C76 -5 127 37 50 87Z"/>',
    oval: '<ellipse cx="50" cy="50" rx="42" ry="29"/>',
    diamond: '<polygon points="50,8 88,50 50,92 12,50"/>',
    moon: '<path d="M63 9 A42 42 0 1 0 89 75 A41 41 0 0 1 63 9Z"/>',
  };
  const face = {
    triangle: 'translate(50 63) scale(.8)',
    moon: 'translate(29 54) scale(.64) rotate(20)',
    star: 'translate(50 52) scale(.8)',
  }[shape] || 'translate(50 50)';
  return `<svg class="match-piece" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
    <g fill="${color}" stroke="#3f293c45" stroke-width="4" stroke-linejoin="round">${pieces[shape]}</g>
    <g transform="${face}" fill="#23223e">
      <ellipse cx="-10" cy="-2" rx="2.8" ry="4"/><ellipse cx="10" cy="-2" rx="2.8" ry="4"/>
      <path d="M-5 5q5 7 10 0" fill="none" stroke="#23223e" stroke-width="2.5" stroke-linecap="round"/>
      <g fill="#fff" opacity=".42">
        <ellipse cx="-14" cy="5" rx="4" ry="2.5"/><ellipse cx="14" cy="5" rx="4" ry="2.5"/>
      </g>
    </g>
  </svg>`;
}

export default {
  id: 'match',
  title: 'Match It',
  emoji: '🔶',
  blurb: 'Find the one that matches!',
  tags: ['shapes', 'colors'],

  mount(root, ctx) {
    injectStyles();
    const shell = quizShell(root, { className: 'match' });

    const getMode = modeChips(shell, ctx, {
      key: 'mode',
      options: [
        { id: 'both', label: 'Both' },
        { id: 'shape', label: 'Shapes' },
        { id: 'color', label: 'Colors' },
      ],
      fallback: 'both',
      onChange: () => loop.round(),
    });

    // Every card set is pairwise distinct, so any card can be the target.
    function makeCards() {
      const mode = getMode();
      if (mode === 'shape') {
        const color = ctx.pick(COLORS);
        return ctx.shuffle(SHAPES).slice(0, 3).map((shape) => ({ shape, color }));
      }
      if (mode === 'color') {
        const shape = ctx.pick(SHAPES);
        return ctx.shuffle(COLORS).slice(0, 3).map((color) => ({ shape, color }));
      }
      const cards = [];
      const seen = new Set();
      while (cards.length < 3) {
        const shape = ctx.pick(SHAPES);
        const color = ctx.pick(COLORS);
        const key = `${shape}|${color.name}`;
        if (seen.has(key)) continue;
        seen.add(key);
        cards.push({ shape, color });
      }
      return cards;
    }

    // What the round hunts for ("Find the <label>!") in the current mode.
    function label(card) {
      const mode = getMode();
      if (mode === 'shape') return card.shape;
      if (mode === 'color') return `${card.color.name} one`;
      return `${card.color.name} ${card.shape}`;
    }

    // What the win names ("Yes! <name>!") — the color alone in color mode.
    function winName(card) {
      return getMode() === 'color' ? card.color.name : label(card);
    }

    const loop = pickOneRound(shell, ctx, {
      choices: makeCards,
      key: label,
      cardClass: 'match-card',
      render: (card, btn) => {
        btn.innerHTML = shapeSVG(card.shape, card.color.hex, 110);
        btn.setAttribute('aria-label', `${card.color.name} ${card.shape}`);
      },
      ask: (target) => {
        // The big reference shape lives in the shell's reveal slot.
        shell.revealEl.innerHTML = shapeSVG(target.shape, target.color.hex, 120);
        shell.ask(ctx, `Find the ${label(target)}!`);
      },
      onWin: (card, btn, hit) => {
        ctx.audio.cheer();
        ctx.confetti(hit.x, hit.y);
        btn.classList.add('wiggle');
        shell.setPrompt(`Yes! ${winName(card)}!`);
        ctx.speak(`Yes! ${winName(card)}!`);
        return { delayMs: 1700 };
      },
    });

    return shell.dispose;
  },
};

function injectStyles() {
  if (document.getElementById('match-styles')) return;
  const css = document.createElement('style');
  css.id = 'match-styles';
  css.textContent = `
    .match-piece { width:78%; height:78%; filter:drop-shadow(0 3px 0 #17396136); }
    .match .round-reveal .match-piece { width:calc(var(--disc) * .8); }
  `;
  document.head.appendChild(css);
}
