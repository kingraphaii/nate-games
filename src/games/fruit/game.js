/** Slice fruit with a tap or a sweep. Each rainbow fruit earns five extra points. */
import { scoreBoard } from '../../core/juice.js';

const leaf = '<path fill="#338439" d="M49 21C45 4 62-3 79 4Q67 26 49 21"/>';
const citrus = `
  <circle cx="50" cy="53" r="41" stroke="#fff8e3" stroke-width="5"/>
  <path d="M50 12V94M9 53H91M21 24L79 82M21 82L79 24" stroke="#fff9db" stroke-width="4"/>`;
const berry = '<circle r="17" stroke="#5b329a" stroke-width="3"/><ellipse cx="-6" cy="-6" rx="6" ry="4" fill="#fff9"/>';
const FRUITS = [
  { color: '#fa4b5c', art: `
    <path fill="#40ad51" d="M2 31H98C98 110 2 110 2 31"/>
    <path stroke="#fff8cf" stroke-width="4" d="M10 32H90C90 98 10 98 10 32Z"/>
    <path stroke="#652443" stroke-width="5" stroke-linecap="round" d="M29 47l2-2M70 47l-2-2M50 57v4M47 42v2M59 50l1 2"/>` },
  { color: '#ff9322', art: citrus },
  { color: '#fcd321', art: citrus },
  { color: '#fb3948', art: `
    <path fill="#6f452c" d="M52 30Q49 11 42 6L36 9Q44 17 45 31"/>
    <path d="M50 21C5-3-9 60 26 89Q35 97 50 91Q68 98 77 88C108 48 95 0 50 21"/>${leaf}` },
  { color: '#ff4c5e', art: `
    <path d="M50 96C31 96-28 15 50 15S69 96 50 96"/>
    <path stroke="#ffe286" stroke-width="4" stroke-linecap="round" d="M20 43l1 3M33 58l1 3M50 41v4M67 58l-1 3M80 43l-1 3M50 73v4"/>
    <path fill="#4ab839" d="M17 11L44 15L49 2L57 14L83 8L72 21L82 32L58 27L50 37L40 26L14 32L29 21Z"/>` },
  { color: '#995ee2', art: `${leaf}
    <g transform="translate(50 79)">${berry}</g>
    <g transform="translate(36 56)">${berry}</g><g transform="translate(64 56)">${berry}</g>
    <g transform="translate(23 34)">${berry}</g><g transform="translate(77 34)">${berry}</g>
    <g transform="translate(50 34)">${berry}</g>` },
  { color: '#8cce34', art: `
    <circle cx="50" cy="53" r="42" stroke="#97572e" stroke-width="8"/>
    <circle cx="50" cy="53" r="25" fill="none" stroke="#254322" stroke-width="6" stroke-dasharray="3 7"/>
    <circle cx="50" cy="53" r="15" fill="#f8f9b1"/>` },
  { color: '#ff8c5e', art: `
    <path d="M50 95C-31 51 18 5 50 20C84 8 132 54 50 95"/>
    <path fill="#e95e51" d="M50 20Q81 55 50 95Q68 53 50 20"/>${leaf}` },
  { color: '#ffca2e', art: `
    <path fill="#269950" d="M42 43L18 9L40 17L50 0L60 17L82 9L58 43"/>
    <rect x="18" y="27" width="64" height="71" rx="28"/>
    <path fill="none" stroke="#ef9222" stroke-width="5" stroke-linejoin="round"
      d="M30 47l8 6 8-6M55 47l8 6 8-6M42 64l8 6 8-6M30 77l8 6 8-6M55 77l8 6 8-6"/>` },
  { color: '#557fe4', art: `${leaf}
    <circle cx="50" cy="56" r="40"/>
    <path fill="#2449ac" d="M58 23L68 34L82 33L76 45L81 55L65 52L54 60L55 46L43 38L57 35Z"/>` },
];

const rainbowMark = `<g stroke-width="5" fill="none">
  <path stroke="#ff5489" d="M25 63A25 25 0 0 1 75 63"/>
  <path stroke="#ffcd32" d="M30 63A20 20 0 0 1 70 63"/>
  <path stroke="#4add7c" d="M35 63A15 15 0 0 1 65 63"/>
  <path stroke="#4d99ff" d="M40 63A10 10 0 0 1 60 63"/>
  <circle fill="white" cx="33" cy="64" r="8"/><circle fill="white" cx="67" cy="64" r="8"/>
</g>`;

function fruitArt(def, special) {
  return `<svg aria-hidden="true" viewBox="0 0 100 100" fill="${def.color}">
    ${def.art}
    <path d="M24 41l-2 6" stroke="white" stroke-opacity=".72" stroke-width="7" stroke-linecap="round"/>
    ${special ? rainbowMark : ''}
  </svg>`;
}

const MAX_FRUIT = 9;
const MIN_SIZE = 76;
const MAX_SIZE = 118;
const SPECIAL_CHANCE = .09;
const TRAIL_MS = 160;

export default {
  id: 'fruit',
  title: 'Fruit Slice',
  emoji: '🍉',
  blurb: 'Swipe to slice the fruit!',
  tags: ['mouse', 'fruit'],

  mount(root, ctx) {
    injectStyles();

    root.innerHTML = `
      <div class="fruit juice-stage">
        <svg width="100%" height="100%" aria-hidden="true" style="position:absolute">
          <svg width="26%" height="33%" x="6%" y="11%" viewBox="70 67 220 80">
            <path fill="#fff9" d="M83 140Q63 103 112 105Q137 39 191 102Q247 76 246 113Q290 113 278 140Z"/>
          </svg>
          <svg width="33%" height="33%" x="61%" y="8%" viewBox="640 46 280 140">
            <circle fill="#fff6ad" cx="740" cy="115" r="66"/>
            <path fill="#fffd" d="M706 147Q692 113 761 110Q807 37 846 104Q906 93 906 147Z"/>
          </svg>
          <svg width="100%" height="100%" viewBox="0 0 1000 600" preserveAspectRatio="none">
            <path fill="#96cd60" d="M0 501Q167 321 579 476Q870 274 1000 449V600H0Z"/>
            <path fill="#b5ec72" d="M0 440Q396 462 616 534Q830 422 1000 468V600H0Z"/>
            <path fill="#7ac661" d="M0 575Q270 510 609 560Q900 589 1000 525V600H0Z"/>
          </svg>
        </svg>
        <div class="fruit-layer juice-layer" id="fr-layer">
          <canvas class="fruit-blade" id="fr-blade"></canvas>
        </div>
      </div>`;

    const stage = root.querySelector('.fruit');
    const layer = root.querySelector('#fr-layer');
    const canvas = root.querySelector('#fr-blade');
    const bctx = canvas.getContext('2d');
    const board = scoreBoard(stage, ctx, 'fr', {
      prompt: 'Slice three rainbow fruits!',
      praise: 'Rainbow fruit!',
      icon: `<svg viewBox="14 15 72 72"><circle cx="50" cy="51" r="35" fill="#79cbff"/>${rainbowMark}</svg>`,
    });
    const fruits = new Set();
    let rafId = null;
    let lastTime = 0;

    // Blade-trail state: recent pointer points (layer-relative). The blade is
    // ALWAYS live — moving the pointer slices, no click/hold required.
    let trail = [];        // [{ x, y, t }]
    let prevPt = null;     // last point, for segment-vs-fruit hit tests
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function sizeCanvas() {
      const r = layer.getBoundingClientRect();
      canvas.width = Math.max(1, r.width * dpr);
      canvas.height = Math.max(1, r.height * dpr);
      canvas.style.width = `${r.width}px`;
      canvas.style.height = `${r.height}px`;
    }
    sizeCanvas();
    window.addEventListener('resize', sizeCanvas);

    /** Toss one fruit up from near the bottom with a gentle arc. */
    function spawnOne(lane, lanes, initial = false, rainbow = false) {
      if (fruits.size >= MAX_FRUIT) return;
      const rect = layer.getBoundingClientRect();
      if (rect.width === 0) return;

      const size = MIN_SIZE + Math.random() * (MAX_SIZE - MIN_SIZE);
      const special = rainbow || Math.random() < SPECIAL_CHANCE;
      const def = ctx.pick(FRUITS);

      const el = document.createElement('div');
      el.className = 'fruit-item' + (special ? ' is-special' : '');
      el.innerHTML = fruitArt(def, special);
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;

      // Choose an apex and flight time, then solve for acceleration and launch speed.
      // The fruit stays in reach on tall tablets and short landscape screens alike.
      const available = Math.max(0, rect.width - size);
      const x = (lane + .15 + Math.random() * .7) / lanes * available;
      const peak = Math.max(54, (rect.height - 65) * (.58 + Math.random() * .4));
      const riseTime = 1.45 + Math.random() * .45;
      const gravity = 2 * peak / (riseTime * riseTime);
      const t = initial ? .58 : 0;
      const f = {
        el,
        special,
        size,
        color: special ? '#ff6bd6' : def.color,
        x,
        y: rect.height - gravity * (riseTime * t - t * t / 2),
        vx: (Math.random() - .5) * 135,
        vy: gravity * (t - riseTime),
        gravity,
        rot: 0,
        spin: board.reduced ? 0 : (Math.random() - .5) * 115,
        sliced: false,
      };
      el.style.transform = `translate(${f.x}px, ${f.y}px)`;
      layer.appendChild(el);
      fruits.add(f);
    }

    function toss(initial = false) {
      const count = initial ? 2 : Math.random() < .4 ? 2 : 1;
      for (let i = 0; i < count; i++) spawnOne(i, count, initial);
    }

    /** Slice a fruit: combo, swoosh, splatter, split into halves, score. */
    function slice(f) {
      if (f.sliced) return;
      f.sliced = true;
      fruits.delete(f);

      const cx = f.x + f.size / 2;
      const cy = f.y + f.size / 2;

      const mult = board.hit(layer, cx, cy, f.special ? 5 : 0);

      ctx.audio.swoosh({ pitch: 1.4 - (f.size - MIN_SIZE) / (MAX_SIZE - MIN_SIZE) * 0.5 });
      // Juice splatter — confetti at the fruit, in its color.
      const screenX = layer.getBoundingClientRect().left + cx;
      const screenY = layer.getBoundingClientRect().top + cy;
      ctx.confetti(screenX, screenY, {
        count: (f.special ? 46 : 24) + mult * 9,
        colors: f.special
          ? ['#ff6bd6', '#ffd000', '#48dbfb', '#1dd1a1', '#ffffff']
          : [f.color, '#ffffff', tint(f.color)],
      });

      splitInHalves(f);
    }

    /** Replace a fruit with two halves that tumble apart and fall away. */
    function splitInHalves(f) {
      for (const side of ['left', 'right']) {
        const h = f.el.cloneNode(true);
        h.classList.replace('fruit-item', 'fruit-half');
        h.classList.add(side);
        h.style.width = `${f.size}px`;
        h.style.height = `${f.size}px`;
        h.style.transform = `translate(${f.x}px, ${f.y}px) rotate(${f.rot}deg)`;
        layer.appendChild(h);
        // Next frame: fling each half outward + down, then fade and remove.
        const dir = side === 'left' ? -1 : 1;
        requestAnimationFrame(() => {
          h.style.transform =
            `translate(${f.x + dir * 55}px, ${f.y + 90}px) rotate(${f.rot + dir * 60}deg)`;
          h.style.opacity = '0';
        });
        setTimeout(() => h.remove(), 640);
      }
      f.el.remove();
    }

    // ---- Pointer (blade) handling -------------------------------------------
    function localPoint(e) {
      const r = layer.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    /** Slice any un-sliced fruit the segment a->b passes through. */
    function hitTest(a, b) {
      for (const f of fruits) {
        const cx = f.x + f.size / 2;
        const cy = f.y + f.size / 2;
        const rad = f.size * 0.55; // forgiving hit radius for little hands
        if (distToSegment(cx, cy, a.x, a.y, b.x, b.y) <= rad) slice(f);
      }
    }

    // Any pointer contact (tap/click) slices what's under it — but it's optional.
    function onDown(e) {
      const p = localPoint(e);
      prevPt = p;
      trail = [{ x: p.x, y: p.y, t: performance.now() }];
      hitTest(p, p);
    }
    // Hover-slice: just moving the pointer drags the blade through the fruit.
    function onMove(e) {
      const p = localPoint(e);
      trail.push({ x: p.x, y: p.y, t: performance.now() });
      if (prevPt) hitTest(prevPt, p);
      else hitTest(p, p);
      prevPt = p;
    }
    // Pointer left the play area — break the blade so we don't draw/slice across
    // the gap when it returns.
    function onLeave() {
      prevPt = null;
      trail = [];
    }

    layer.addEventListener('pointerdown', onDown);
    layer.addEventListener('pointermove', onMove);
    layer.addEventListener('pointerleave', onLeave);
    layer.addEventListener('pointercancel', onLeave);

    /** Draw the fading blade trail from the recent pointer points. */
    function drawBlade(now) {
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.clearRect(0, 0, canvas.width, canvas.height);
      trail = trail.filter((p) => now - p.t < TRAIL_MS);
      if (trail.length < 2) return;
      bctx.lineCap = 'round';
      bctx.lineJoin = 'round';
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1];
        const b = trail[i];
        const age = (now - b.t) / TRAIL_MS;      // 0 (fresh) .. 1 (old)
        const k = 1 - age;
        bctx.strokeStyle = `hsla(${(b.t / 4) % 360},98%,69%,${k})`;
        bctx.lineWidth = 2 + 12 * k;             // tapers toward the tail
        bctx.beginPath();
        bctx.moveTo(a.x, a.y);
        bctx.lineTo(b.x, b.y);
        bctx.stroke();
        bctx.strokeStyle = `rgba(255,255,255,${k})`;
        bctx.lineWidth = 1 + 5 * k;
        bctx.stroke();
      }
    }

    /** Per-frame loop: fly fruit along their arcs, draw blade, drain combo. */
    let elapsed = 0;
    function tick(now) {
      const dt = lastTime ? board.speed * Math.min(0.05, (now - lastTime) / 1000) : 0;
      lastTime = now;
      const rect = layer.getBoundingClientRect();

      for (const f of fruits) {
        f.vy += f.gravity * dt;
        f.x += f.vx * dt;
        // Reflect at the sides so the child can reach every fruit.
        if (f.x < 0 || f.x > rect.width - f.size) {
          f.x = Math.max(0, Math.min(f.x, rect.width - f.size));
          f.vx *= -1;
        }
        f.y += f.vy * dt;
        f.rot += f.spin * dt;
        f.el.style.transform = `translate(${f.x}px, ${f.y}px) rotate(${f.rot}deg)`;
        // Fell back below the floor — quietly retire it (no penalty).
        if (f.y > rect.height + f.size) {
          f.el.remove();
          fruits.delete(f);
        }
      }

      drawBlade(now);

      board.tick(now);
      elapsed += dt;
      const needsRainbow = board.remaining && ![...fruits].some(f => f.special);
      if (needsRainbow) {
        spawnOne(0, 1, true, true);
      } else if (elapsed >= 1.16 || !fruits.size) {
        elapsed = 0;
        toss();
      }

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    toss(true);

    // CRITICAL: stop timers/RAF, drop listeners, and remove all nodes on exit.
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      window.removeEventListener('resize', sizeCanvas);
      for (const f of fruits) f.el.remove();
      fruits.clear();
    };
  },
};

/** Distance from point (px,py) to segment (x1,y1)-(x2,y2). */
function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq ? ((px - x1) * dx + (py - y1) * dy) / lenSq : 0;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

/** A lighter wash of a hex color, for two-tone juice splatter. */
function tint(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 70);
  const g = Math.min(255, ((n >> 8) & 255) + 70);
  const b = Math.min(255, (n & 255) + 70);
  return `rgb(${r},${g},${b})`;
}

function injectStyles() {
  if (document.getElementById('fruit-styles')) return;
  const css = document.createElement('style');
  css.id = 'fruit-styles';
  css.textContent = `
    .fruit { background:linear-gradient(#7edaef,#fff4bf 78%); }
    .fruit-item svg, .fruit-half svg { height:100%; width:100%; }
    .fruit .is-special { background:conic-gradient(#ff4662,#ffd432,#7bff9e,#47ccff,#a691ff,#ff4662);
      border-radius:50%; border:4px solid white; box-shadow:0 0 18px 5px #fff9ae; }
    .fruit-blade { position:absolute; inset:0; z-index:4; pointer-events:none; }
    .fruit-item { position:absolute; top:0; left:0; display:flex; align-items:center; justify-content:center;
      line-height:1; user-select:none; cursor:crosshair; will-change:transform; z-index:2;
      filter:drop-shadow(0 4px 0 #242e523b) drop-shadow(0 5px 5px #242e5224); }
    .fruit-half { position:absolute; top:0; left:0; display:flex; align-items:center; justify-content:center;
      line-height:1; user-select:none; pointer-events:none; z-index:3; will-change:transform,opacity;
      transition:transform .6s cubic-bezier(.2,.6,.4,1), opacity .6s ease-out;
      filter:drop-shadow(0 4px 0 #242e523b) drop-shadow(0 5px 5px #242e5224); }
    .fruit-half.left  { clip-path:inset(0 50% 0 0); }
    .fruit-half.right { clip-path:inset(0 0 0 50%); }
  `;
  document.head.appendChild(css);
}
