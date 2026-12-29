/** A balloon party in the hills. Golden balloons earn five extra points. */
import { mountFloaters } from '../../core/juice.js';

const COLORS = [
  ['#ff8b9a', '#fb335b'], ['#59edfa', '#008ae4'], ['#9b93ff', '#7748ed'],
  ['#63fbbc', '#01b78c'], ['#ffb676', '#ff642e'], ['#ff91db', '#ed369d'],
];

const clouds = `
  <path fill="#fff" d="M25 75C-8 75 0 34 28 39C29-5 88-9 98 30C124 18 140 32 143 45C183 40 183 75 155 75Z"/>
  <path d="M8 68Q12 75 29 75H154Q170 75 172 63Q131 70 120 60Q88 73 64 63Q37 72 8 68" fill="#d9f4ff"/>`;

const scene = `
  <div class="balloons juice-stage">
    <style>
      .balloons { background:linear-gradient(#6bc9ff,#acecfe 60%,#fff7bd); }
      .balloon { aspect-ratio:5/6; background:radial-gradient(ellipse at 33% 18%,
        var(--balloon-highlight),var(--balloon-color) 70%,color-mix(in srgb,var(--balloon-color),#452463 25%));
        box-shadow:inset 0 -5px 4px #6211451a,inset 0 0 10px #fffa,0 7px 10px #19396425;
        border-radius:50% 50% 50% 50% / 44% 44% 56% 56%; }
      .balloon.is-golden { box-shadow:0 0 20px 5px #fff7ad,inset 0 0 8px white; }
    </style>
    <svg aria-hidden="true" width="100%" height="100%" style="position:absolute">
      <svg width="23%" height="30%" y="2%" x="3%" viewBox="0 0 180 80">${clouds}</svg>
      <svg width="17%" height="26%" y="31%" x="74%" viewBox="0 0 180 80">${clouds}</svg>
      <svg width="13%" height="18%" y="42%" x="28%" viewBox="0 0 180 80">${clouds}</svg>
      <svg width="100%" height="28%" y="72%" viewBox="0 0 1000 200" preserveAspectRatio="none">
        <path fill="#82ceac" d="M0 39Q127-50 390 94Q675 221 1000 20V200H0Z"/>
        <path fill="#9add75" d="M0 174Q202 124 402 129Q802-65 1000 65V200H0Z"/>
        <path fill="#bcf16e" d="M0 77Q143 36 581 141Q740 180 1000 89V200H0Z"/>
        <path fill="#86d963" d="M0 178Q200 91 424 156T1000 136V200H0Z"/>
      </svg>
      <svg width="100%" height="20%" viewBox="0 0 1000 150" preserveAspectRatio="xMidYMin meet">
        <path fill="none" stroke="#486e95" stroke-width="3" d="M-10 0Q240 150 500-8Q760 150 1010 0"/>
        ${Array.from({ length: 20 }, (_, i) => {
          const t = (i % 10 + .5) / 10;
          const y = 300 * t * (1 - t) - 8;
          return `<path fill="${COLORS[i % COLORS.length][1]}" stroke="#fff" stroke-width="3"
            transform="translate(${i * 50 + 25} ${y}) rotate(${32 - 64 * t})" d="M-19 0H19L0 49Z"/>`;
        }).join('')}
      </svg>
    </svg>
    <div class="balloons-layer juice-layer"></div>
  </div>`;

function makeTarget(el, ctx, guaranteed = false) {
  const golden = guaranteed || Math.random() < .1;
  const [light, color] = golden ? ['#ffff89', '#ffbc00'] : ctx.pick(COLORS);
  const eyes = ctx.pick([
    '<ellipse cx="30" cy="58" rx="5" ry="7"/><ellipse cx="70" cy="58" rx="5" ry="7"/>',
    '<path d="M23 60q7-12 14 0M63 60q7-12 14 0" fill="none" stroke="#29254d" stroke-width="5" stroke-linecap="round"/>',
    '<ellipse cx="30" cy="58" rx="5" ry="7"/><path d="M64 58L76 55L76 60Z"/>',
  ]);
  el.classList.add('balloon');
  if (golden) el.classList.add('is-golden');
  el.setAttribute('aria-label', golden ? 'Pop the golden balloon' : 'Pop the balloon');
  el.style.setProperty('--balloon-highlight', light);
  el.style.setProperty('--balloon-color', color);
  el.innerHTML = `
    <svg aria-hidden="true" viewBox="0 0 100 120" fill="#29254d">
      <path d="M50 124c16 14-17 28 0 44" fill="none" stroke="#31518288" stroke-width="2"/>
      <path fill="${color}" d="M50 115L42 127Q50 131 58 127Z"/>
      <path d="M13 39Q18 22 32 16" fill="none" stroke="#fffd" stroke-width="8" stroke-linecap="round"/>
      <circle cx="42" cy="12" r="3.5" fill="white"/>
      ${golden ? `<path fill="#fffdf0" stroke="#fb8d00" stroke-width="3" stroke-linejoin="round"
        d="M50 15L62 40L91 44L70 65L75 94L50 81L25 94L30 65L9 44L38 40Z"/>` : ''}
      ${eyes}
      <path d="M40 65H60C60 82 40 82 40 65"/>
      <path d="M44 74Q50 69 56 74Q50 81 44 74" fill="#ff8897"/>
      <g fill="#ff9095"><ellipse cx="22" cy="69" rx="7" ry="4"/><ellipse cx="78" cy="69" rx="7" ry="4"/></g>
    </svg>`;
  return { color, bonus: golden ? 5 : 0 };
}

export default {
  id: 'balloons',
  title: 'Balloon Bash',
  emoji: '🎈',
  blurb: 'Pop the golden balloons!',
  tags: ['mouse', 'colors'],

  mount(root, ctx) {
    return mountFloaters(root, ctx, {
      scene, prefix: 'bal', makeTarget,
      goal: {
        prompt: 'Pop three gold balloons!',
        praise: 'Golden balloon!',
        icon: `<svg viewBox="0 0 100 125">
          <ellipse cx="50" cy="53" rx="46" ry="52" fill="#ffbe16" stroke="#e38b00" stroke-width="4"/>
          <path fill="#ffad00" d="M50 94 36 122H64Z"/>
          <path fill="white" d="M50 18 60 41 84 44 66 61 70 85 50 74 30 85 34 61 16 44 40 41Z"/>
        </svg>`,
      },
      sound(ctx, pitch, bonus) {
        ctx.audio.burst({ pitch, volume: bonus ? .6 : .5 });
      },
    });
  },
};
