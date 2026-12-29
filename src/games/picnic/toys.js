// The toy and its particles share one set of paints.
const paint = {
  pink: ['#ffdbc4', '#ff4487', '#ad095d'],
  grape: ['#c395ff', '#8839cd', '#43187a'],
  sun: ['#fffec0', '#ffcb22', '#ee7419'],
  blue: ['#87fcff', '#2595f9', '#303aae'],
  surf: ['#fff', '#43e6ff', '#0a99f4'],
  snow: ['#fff', '#efffff', '#87c8f4'],
  mint: ['#caffa0', '#1adb95', '#078b81'],
  red: ['#ffac7b', '#f82742', '#a70639'],
};
const paints = Object.entries(paint).map(([name, [light, mid, dark]]) => `
  <radialGradient id="toy-${name}" cx=".35" cy=".22" r=".82">
    <stop stop-color="${light}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/>
  </radialGradient>`).join('');

const face = (x, y, scale = 1) => `
  <g transform="translate(${x} ${y}) scale(${scale})">
    ${[-1, 1].map(side => `
      <ellipse cx="${19 * side}" cy="8" rx="5.5" ry="3.6" fill="#ff7192"/>
      <ellipse cx="${13 * side}" rx="5.1" ry="7.4" fill="#261939"/>
      <circle cx="${13 * side - 1}" cy="-3" r="2.2" fill="white"/>`).join('')}
    <path d="M-6 6Q0 8 6 6C5 17 -5 17 -6 6" fill="#411542"/>
    <path d="M-4 12Q0 8 4 12Q0 17 -4 12" fill="#ff6593"/>
  </g>`;

const wing = `
  <path fill="url(#toy-grape)" stroke="white" stroke-width="5"
    d="M80 73C33 -7 -24 38 27 90C-1 122 51 161 80 101Z"/>
  <path fill="url(#toy-pink)" d="M68 84C45 34 -3 21 33 80Q48 88 68 84"/>
  <path fill="url(#toy-sun)" d="M66 96C13 81 20 133 46 121Q59 116 66 96"/>
  <path fill="url(#toy-sun)" d="M57 80Q28 80 30 52Q52 56 57 80"/>
  <path stroke="white" stroke-width="5" fill="none" d="M18 53Q17 37 31 38"/>
  <circle cx="36" cy="104" r="6" fill="white"/><circle cx="27" cy="72" r="3" fill="white"/>`;
const butterfly = `
  <g class="toy-wings">${wing}<g transform="translate(160) scale(-1 1)">${wing}</g></g>
  <ellipse cx="80" cy="97" rx="15" ry="29" fill="url(#toy-sun)" stroke="#6b2764" stroke-width="4"/>
  <path d="M66 100Q80 106 94 100M69 112Q80 118 91 112M72 50Q68 22 53 19M88 50Q92 22 107 19"
    fill="none" stroke="#6b2764" stroke-width="5"/>
  <g fill="url(#toy-pink)" stroke="white" stroke-width="3">
    <circle cx="53" cy="19" r="8"/><circle cx="107" cy="19" r="8"/>
  </g>
  <circle cx="80" cy="66" r="29" fill="url(#toy-sun)" stroke="#6b2764" stroke-width="4"/>
  ${face(80, 65)}`;

const whale = `
  <g class="toy-spout" stroke="white" stroke-width="4" fill="url(#toy-surf)">
    <path d="M82 43Q80 13 55 13C21 14 41 44 54 29Q65 17 82 43
      M82 43Q91 5 117 10C141 16 124 38 114 26Q101 14 82 43"/>
  </g>
  <path fill="url(#toy-blue)" stroke="white" stroke-width="5"
    d="M28 76C9 77 3 64 7 48Q22 47 30 60Q33 46 49 42Q56 61 40 73Q47 92 58 60
       C72 18 151 31 153 87C157 151 34 151 28 76Z"/>
  <path fill="url(#toy-snow)" d="M49 109C82 120 106 81 149 100C141 137 77 143 49 109"/>
  <path fill="none" d="M69 60Q78 46 96 46M16 55L21 58" stroke="white" stroke-width="6"/>
  <g fill="#a6faff"><circle cx="52" cy="92" r="4"/><circle cx="42" cy="86" r="3"/></g>
  <path fill="url(#toy-blue)" d="M79 100C49 98 43 124 59 125Q78 125 79 100"/>
  ${face(109, 82, 1.45)}`;

const snowman = `
  <g fill="none" stroke="#713242" stroke-width="7">
    <path d="M51 103L17 85L12 71M17 85L6 86"/>
    <g class="toy-arm">
      <path d="M109 107L138 82L138 71M138 82L150 76"/>
      <circle cx="140" cy="57" r="15" fill="url(#toy-snow)" stroke="white" stroke-width="4"/>
    </g>
  </g>
  <g fill="url(#toy-snow)" stroke="white" stroke-width="5">
    <ellipse cx="80" cy="115" rx="42" ry="36"/><circle cx="80" cy="59" r="37"/>
  </g>
  <path fill="url(#toy-red)" d="M49 85Q31 110 53 136L70 129Q54 102 68 87"/>
  <path fill="url(#toy-red)" d="M44 80Q78 96 116 80Q128 89 117 100Q80 115 43 100Q34 89 44 80"/>
  <g fill="url(#toy-grape)"><circle cx="83" cy="118" r="5"/><circle cx="83" cy="135" r="5"/></g>
  <g transform="rotate(-10 80 40)" stroke="white" stroke-width="3">
    <path fill="url(#toy-mint)" d="M44 38C45 -3 106 -3 115 38Z"/>
    <circle cx="69" cy="11" r="10" fill="url(#toy-red)"/>
    <rect x="37" y="27" width="85" height="17" rx="8" fill="url(#toy-red)"/>
  </g>
  ${face(80, 58, 1.33)}
  <path fill="#ff7915" d="M79 57Q70 59 77 66Q82 69 95 64Q88 58 79 57"/>`;

const candy = `
  <rect x="72" y="103" width="16" height="51" rx="8" fill="url(#toy-snow)" stroke="white" stroke-width="4"/>
  <circle cx="80" cy="69" r="62" fill="url(#toy-snow)" stroke="white" stroke-width="6"/>
  <g class="toy-wheel">
    ${['pink', 'sun', 'mint', 'blue', 'grape', 'red'].map((color, i) => `
      <path transform="rotate(${60 * i} 80 69)" fill="url(#toy-${color})"
        d="M80 69Q102 18 55 12A62 62 0 0 1 99 10Q126 50 80 69"/>`).join('')}
  </g>
  <path d="M32 50Q39 28 62 21" stroke="white" stroke-opacity=".72" stroke-width="8" fill="none"/>
  <circle cx="80" cy="69" r="31" fill="url(#toy-sun)" stroke="white" stroke-width="4"/>
  ${face(80, 67, 1.08)}`;

const rocket = `
  <g transform="rotate(22 80 80)" stroke="white" stroke-width="5">
    <path class="toy-flame" fill="url(#toy-sun)" d="M61 115Q59 135 80 155Q101 135 99 115Z"/>
    <path fill="url(#toy-red)" d="M59 72Q20 78 25 129L59 109H101L135 129Q140 78 101 72Z"/>
    <rect x="56" y="101" width="48" height="21" rx="8" fill="url(#toy-grape)"/>
    <path fill="url(#toy-snow)" d="M52 107Q28 48 76 7Q80 3 84 7Q132 48 108 107Q80 116 52 107Z"/>
    <path fill="url(#toy-red)" stroke="none" d="M52 40Q60 21 80 7Q100 21 108 40Q80 50 52 40"/>
    <circle cx="80" cy="75" r="27" stroke="#5334a1" fill="url(#toy-surf)"/>
    <path fill="none" stroke="#ffd9b5" d="M69 26L76 19"/>
    <g stroke="none">${face(80, 74, .94)}</g>
  </g>`;

const flower = `
  <path fill="url(#toy-mint)" d="M51 96Q21 99 9 70Q37 66 51 87Q64 64 96 71Q79 100 51 96"/>
  ${Array.from({ length: 6 }, (_, i) => `
    <ellipse transform="rotate(${60 * i} 50 44)" cx="50" cy="21" rx="17" ry="20" fill="currentColor"/>`).join('')}
  <circle cx="50" cy="44" r="20" fill="url(#toy-sun)"/>
  ${face(50, 43, .68)}`;
const drop = `
  <path fill="url(#toy-surf)" stroke="white" stroke-width="6" d="M50 5C40 21 -19 90 50 95C119 90 60 21 50 5"/>
  <path fill="none" stroke="white" stroke-width="9" d="M32 65L37 53"/>`;
const flake = `
  <g stroke="white" stroke-width="9">
    ${[0, 60, 120].map(a => `<path transform="rotate(${a} 50 50)" d="M50 5V95M33 14L50 31L67 14M33 86L50 69L67 86" fill="none"/>`).join('')}
  </g><circle cx="50" cy="50" r="11" fill="#c4faff"/>`;
const bubble = `
  <circle cx="50" cy="50" r="45" fill="currentColor" fill-opacity=".55" stroke="currentColor" stroke-width="9"/>
  <circle cx="50" cy="50" r="43" fill="none" stroke="white" stroke-width="4"/>
  <path d="M24 38Q27 28 38 24M73 72L77 66" fill="none" stroke="white" stroke-width="9"/>`;
const star = `
  <path fill="url(#toy-sun)" stroke="white" stroke-width="5" d="M50 5L65 31L95 37L74 60L79 91L50 77L21 91L26 60L5 37L35 31Z"/>
  ${face(50, 49, .95)}`;

const toys = {
  valley: ['Make flowers bloom with the butterfly', butterfly, flower],
  beach: ['Make the whale splash', whale, drop],
  snow: ['Throw snow with the snowman', snowman, flake],
  candy: ['Spin the lollipop to make bubbles', candy, bubble],
  stars: ['Launch stars with the rocket', rocket, star],
};

// Offsets scale with the toy. Keep the middle of the field clear for the fruit.
function scatter(world, shape) {
  const colors = ['#ff4387', '#54efff', '#ffde3a', '#ad6cff', '#54ffc3', '#ff7924'];
  const bloom = world === 'valley';
  const arc = world === 'snow' || world === 'beach';
  const count = bloom ? 7 : 12;
  return Array.from({ length: count }, (_, i) => {
    // Interleave the directions so the last particles do not bunch together.
    const t = (bloom ? i : (i * 5) % count) / (count - 1);
    const size = (bloom ? .32 : arc ? .12 : .2) + .14 * Math.random();
    let x = -.39 + 2.5 * t;
    let y = -.55 - Math.random() * .75;
    if (bloom) {
      x = -.19 + 2.39 * t;
      y = .82 - .2 * (i % 2) - .33 * t;
    } else if (arc) {
      if (world === 'snow') x += .88;
      y = -.43 - Math.random() * .43;
    }
    return `<svg viewBox="0 0 100 100" aria-hidden="true"
      style="--x:${x}em;--y:${y}em;--size:${size}em;--delay:${i * 31}ms;color:${colors[i % colors.length]}">
        ${shape}
      </svg>`;
  }).join('');
}

export const toyPaints = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>${paints}</defs></svg>`;
export function toyIcon(id) {
  return `<svg viewBox="0 0 160 160" aria-hidden="true">${toys[id][1]}</svg>`;
}

export function makeToy(field, worldId, calm, onPlay) {
  const [label, , particle] = toys[worldId];
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'picnic-toy';
  button.dataset.toy = worldId;
  button.classList.toggle('toy-calm', calm);
  button.setAttribute('aria-label', label);
  button.innerHTML = `
    ${toyIcon(worldId)}
    <span class="toy-particles" aria-hidden="true"></span>`;
  const particles = button.lastElementChild;
  let timer;
  function play() {
    if (timer || field.dataset.phase !== 'play') return;
    button.classList.add('toy-active');
    particles.innerHTML = scatter(worldId, particle);
    timer = setTimeout(() => {
      button.classList.remove('toy-active');
      particles.replaceChildren();
      timer = null;
    }, 1500);
    onPlay();
  }
  // A layout change under a still pointer can fire pointerenter.
  button.onpointermove = event => {
    if (event.pointerType === 'mouse') play();
  };
  button.onclick = play;
  field.append(button);
  return () => {
    clearTimeout(timer);
    button.onpointermove = button.onclick = null;
    button.remove();
  };
}
