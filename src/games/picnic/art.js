const FRUIT = [
  ['apple', '#ff9361', '#ff3143', '#b30a42', `
    <path d="M50 24C26 5 5 29 11 58Q21 101 50 91Q79 101 89 58C95 29 74 5 50 24Z"/>
    <path d="M50 30Q51 15 42 9" stroke="#764022" stroke-width="7" stroke-linecap="round" fill="none"/>`],
  ['grapes', '#f6b9ff', '#b953f9', '#5811ae', `
    <circle cx="50" cy="77" r="17"/><circle cx="35" cy="56" r="18"/><circle cx="65" cy="56" r="18"/>
    <circle cx="23" cy="36" r="17"/><circle cx="77" cy="36" r="17"/><circle cx="50" cy="35" r="18"/>
    <circle cx="48" cy="60" r="15"/>`],
  ['orange', '#fff67c', '#ffb200', '#e85704', `
    <circle cx="50" cy="55" r="40"/>
    <path stroke="#ffdc51" stroke-width="4" stroke-linecap="round" d="M66 73h.1M73 65h.1M59 80h.1"/>`],
  ['strawberry', '#ffada2', '#ff3458', '#c3083d', `
    <path d="M50 95C29 95 -25 16 50 16S71 95 50 95"/>
    <path fill="#63c826" d="M50 20L16 9 28 24 18 35 43 29 50 39 57 28 82 33 72 20Z"/>
    <path stroke="#fff69b" stroke-width="4" stroke-linecap="round" d="M47 49v3M71 44v3M29 56v3M60 63v3M44 74v3"/>`],
  ['plum', '#c3caff', '#795dff', '#42148c', `
    <path d="M51 19C12 8 -3 64 30 87Q53 104 77 82C105 51 83 9 51 19"/>
    <path fill="#41067b" opacity=".4" d="M50 19Q80 42 59 86Q89 43 50 19"/>`],
  ['pineapple', '#fffca6', '#ffca1d', '#f27715', `
    <rect x="21" y="26" width="58" height="68" rx="27"/>
    <path stroke="#e67a18" stroke-width="3" fill="none" stroke-linecap="round"
      d="m29 53 21 21 21-21M29 73l21-21 21 21M40 84l31-31M29 53l31 31"/>
    <path fill="url(#picnic-leaf)" d="M46 40Q42 28 18 15Q32 12 44 20L50 2Q60 8 60 22Q70 10 83 13L58 40Z"/>
    <path d="M33 46l-3 8" stroke="white" stroke-width="5" fill="none" stroke-linecap="round"/>`],
  ['blueberries', '#c2edff', '#3970fe', '#4023ae', `
    <path fill="url(#picnic-leaf)" d="M53 39Q17 41 12 9Q48 6 53 39M49 38Q55 5 88 8Q85 38 49 38"/>
    <circle cx="34" cy="52" r="26"/><circle cx="66" cy="48" r="25"/><circle cx="55" cy="69" r="26"/>
    <path fill="#2c259b" d="m60 63 8-4-2 8 6 5-8 1-3 8-4-8-8-2 7-5-1-8Z"/>
    <path d="M21 44q1-6 8-7m14 26q1-6 8-7m6-20q3-5 8-5" stroke="white" opacity=".8" stroke-width="5" fill="none" stroke-linecap="round"/>`],
  ['watermelon', '#ffb294', '#ff344b', '#cb1746', `
    <path fill="url(#picnic-leaf)" d="M5 49 50 9 95 49a45 45 0 0 1-90 0"/>
    <path fill="#ffefad" d="M7 47 50 8 93 47a43 38 0 0 1-86 0"/>
    <path d="M9 45 50 8 91 45a41 33 0 0 1-82 0"/>
    <path stroke="#471047" stroke-width="5" stroke-linecap="round" d="m28 48-1 2m13 9-1 4m12-22v3m7 16 1 3m10-15 2 2"/>
    <path stroke="white" stroke-width="5" stroke-linecap="round" opacity=".8" d="m33 37 12-11"/>`],
  ['starfruit', '#fffec7', '#ffdb18', '#fb7721', `
    <path d="M44 11Q50-1 57 12L67 32 90 35Q101 38 92 48L76 64 80 86Q81 98 69 92L50 81 30 92Q19 98 20 85L24 64 8 48Q-1 38 11 35L34 32Z"/>
    <ellipse cx="36" cy="53" rx="4.5" ry="7" fill="#592637"/><ellipse cx="64" cy="53" rx="4.5" ry="7" fill="#592637"/>
    <path d="M44 61q6 8 12 0" stroke="#592637" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M43 30l5-10" stroke="white" stroke-width="6" stroke-linecap="round"/>`],
];

// Native SVG keeps the fruit and the egg sharp at every screen size.
export const shapes = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>
  <radialGradient id="picnic-leaf" cx=".3" cy=".2" r=".87"><stop stop-color="#cbff38"/><stop offset="1" stop-color="#0a912f"/></radialGradient>
  ${FRUIT.map(([name, light, color, dark, body]) => `
    <radialGradient id="picnic-${name}-skin" cx=".33" cy=".25" r=".76">
      <stop stop-color="${light}"/><stop offset=".48" stop-color="${color}"/><stop offset=".9" stop-color="${dark}"/><stop offset="1" stop-color="${color}"/>
    </radialGradient>
    <g id="picnic-${name}" fill="url(#picnic-${name}-skin)">
      ${body}
      ${['apple', 'orange', 'grapes', 'plum', 'strawberry'].includes(name) ? `<path fill="url(#picnic-leaf)" d="M47 22Q48 -1 79 5Q69 27 47 22"/>
      <path fill="#ecff9f" d="M50 19Q56 8 72 8Q59 12 50 19"/>
      <path fill="none" stroke="white" stroke-opacity=".87" stroke-width="7" stroke-linecap="round" d="M30 34q-5 3-6 10"/>` : ''}
    </g>`).join('')}
  <radialGradient id="picnic-shell" cx=".33" cy=".25" r=".75">
    <stop stop-color="#fff"/><stop offset=".62" stop-color="#fff7db"/><stop offset="1" stop-color="#f3b376"/>
  </radialGradient>
  <g id="picnic-egg">
    <path d="M50 4C81 4 119 95 50 95S19 4 50 4" stroke="white" stroke-width="4" fill="url(#picnic-shell)"/>
    <g fill="var(--spots, #2ac3c4)">
      <circle cx="44" cy="20" r="6"/><circle cx="69" cy="36" r="9"/><circle cx="29" cy="42" r="5"/>
      <circle cx="36" cy="73" r="10"/><circle cx="72" cy="70" r="6"/><circle cx="57" cy="81" r="4"/>
    </g>
  </g>
  <g id="picnic-crown">
    <path fill="url(#picnic-starfruit-skin)" stroke="white" stroke-width="4" stroke-linejoin="round"
      d="M15 77 7 27 31 45 50 14 69 45 93 27 85 77Q50 66 15 77Z"/>
    <path fill="#ff5363" d="m50 39 10 12-10 12-10-12Z"/>
    <g fill="#ffde28" stroke="#fff" stroke-width="3"><circle cx="8" cy="24" r="6"/>
      <circle cx="50" cy="12" r="7"/><circle cx="92" cy="24" r="6"/></g>
  </g>
</defs></svg>`;
export const icon = name => `<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#picnic-${name}"/></svg>`;
