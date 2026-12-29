/** Pop the bubbles and set the little fish free. */
import { mountFloaters } from '../../core/juice.js';

const COLORS = ['#ff72a5', '#ffae3d', '#bd86fc', '#48dbfb', '#7affc3', '#ff8076'];

const coral = `
  <path fill="#1a90aa" d="M39 188Q-12 130 24 48Q17 98 56 149Q53 76 86 13Q104 108 62 188Z"/>
  <path fill="#15bea9" d="M123 190Q77 142 101 73Q103 107 123 123Q134 54 155 38Q138 98 161 122Q162 94 197 77Q164 119 157 190Z"/>
  <path fill="none" stroke="#ff837e" stroke-linecap="round" stroke-width="18"
    d="M62 180Q50 150 70 129T71 77M65 140Q41 136 39 114M78 115Q105 116 105 96"/>
  <ellipse fill="#446395" cx="16" cy="185" rx="43" ry="38"/>
  <ellipse fill="#7180ba" cx="64" cy="200" rx="42" ry="29"/>
  <ellipse fill="#516e9b" cx="159" cy="196" rx="53" ry="43"/>
  <ellipse fill="#6487b2" cx="200" cy="209" rx="42" ry="30"/>
  <path d="M114 146l8 13 17-4-10 14 9 14-17-5-10 13v-17l-15-7 16-4Z" fill="#ffc659" stroke="#ffad39" stroke-width="7" stroke-linejoin="round"/>`;

const fish = `
  <g class="reef-fish">
    <path d="M39 50Q13 24 22 54Q13 85 39 57" fill="#ff8760"/>
    <ellipse cx="56" cy="53" rx="24" ry="18" fill="#ffab30"/>
    <path d="M53 35Q42 55 53 71" fill="none" stroke="white" stroke-width="8"/>
    <circle cx="67" cy="50" r="5" fill="#223759"/>
    <circle cx="68" cy="48" r="1.8" fill="white"/>
    <path d="M66 59q4 5 8 0" stroke="#223759" stroke-width="2" fill="none" stroke-linecap="round"/>
  </g>`;

const scene = `
  <div class="bubbles juice-stage">
    <style>
      .bubbles { background:linear-gradient(#64ebf9,#2eaadf 50%,#2469b2); }
      .bubble { aspect-ratio:1;
        background:radial-gradient(circle at 46% 45%,#ffffff28 20%,var(--tint) 65%,white 72%);
        box-shadow:inset 0 0 8px white,0 6px 14px #193b772e;
        border:2px solid #fff9; }
      .free-fish { position:absolute; z-index:3; pointer-events:none; animation:reefSwim .85s ease-out forwards; }
      @keyframes reefSwim {
        0% { transform:translate(0,0); }
        55% { transform:translate(75%,-55%) rotate(-12deg); opacity:1; }
        100% { transform:translate(170%,-75%); opacity:0; }
      }
    </style>
    <svg aria-hidden="true" width="100%" height="100%" style="position:absolute">
      <svg viewBox="0 0 1000 600" width="100%" height="100%" preserveAspectRatio="none">
        <path fill="#ffffff1a" d="M84 0H207L5 400H-120ZM321 0H366L134 520H48ZM650 0H823L452 600H300ZM880 0H933L636 600H578Z"/>
        <path fill="#ffffff30" d="M0 12Q110 48 240 22T502 29T750 20T1000 20V0H0Z"/>
        <path fill="#1262a5" d="M0 540Q110 464 330 543T670 503T1000 501V600H0Z"/>
        <path fill="#ffcf83" stroke="#ffe39f" stroke-width="8" d="M-8 543Q210 514 461 558T1010 527V620H-8Z"/>
      </svg>
      <svg width="36%" height="52%" y="48%" viewBox="0 0 240 215" preserveAspectRatio="xMinYMax meet">
        ${coral}
      </svg>
      <svg width="28%" height="47%" y="53%" x="72%" viewBox="0 0 240 215" preserveAspectRatio="xMaxYMax meet">
        <g transform="translate(240 0) scale(-1 1)">${coral}</g>
      </svg>
    </svg>
    <div class="bubbles-layer juice-layer"></div>
  </div>`;

function makeTarget(el, ctx, guaranteed = false) {
  const bonus = guaranteed || Math.random() < .2;
  const color = bonus ? '#ffe97b' : ctx.pick(COLORS);
  el.classList.add('bubble');
  el.setAttribute('aria-label', bonus ? 'Free the fish' : 'Pop the bubble');
  el.style.setProperty('--tint', color);
  el.innerHTML = `
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d="M15 37Q22 17 39 14" stroke="white" stroke-width="9" stroke-linecap="round" fill="none"/>
      <circle cx="53" cy="13" r="4" fill="white"/>
      <path d="M53 92Q80 90 89 62" stroke="#fffc" stroke-width="4" stroke-linecap="round" fill="none"/>
      ${bonus ? fish : ''}
    </svg>`;
  return { color, bonus: bonus ? 3 : 0, onPop: bonus ? releaseFish : null };
}

function releaseFish(layer, x, y, size) {
  const swimmer = document.createElement('div');
  swimmer.className = 'free-fish';
  swimmer.innerHTML = `<svg aria-hidden="true" viewBox="0 0 100 100">${fish}</svg>`;
  swimmer.style.cssText = `width:${size}px; left:${x}px; top:${y}px`;
  if (x > layer.clientWidth / 2) swimmer.style.scale = '-1 1';
  layer.appendChild(swimmer);
  setTimeout(() => swimmer.remove(), 900);
}

export default {
  id: 'bubbles',
  title: 'Bubble Pop',
  emoji: '🫧',
  blurb: 'Pop bubbles to free the fish!',
  tags: ['mouse', 'colors'],

  mount(root, ctx) {
    return mountFloaters(root, ctx, {
      scene, prefix: 'bub', makeTarget,
      goal: {
        prompt: 'Free three fish!',
        icon: `<svg viewBox="12 15 76 76"><circle cx="50" cy="53" r="37" fill="#8eeaff"/>${fish}</svg>`,
      },
      sound(ctx, pitch, bonus, mult) {
        ctx.audio.pop({ pitch: pitch * (1 + (mult - 1) * .12) });
      },
    });
  },
};
