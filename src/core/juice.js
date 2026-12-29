/**
 * juice.js — Shared "game feel" helpers for the pop-style games
 * (Bubble Pop, Balloon Bash and Fruit Slice). Keeps the fun bits — combos, multipliers,
 * floating score popups, little pulses — in one place so the games feel
 * the same and stay tiny.
 *
 * Asset-free and self-contained: call injectJuiceStyles() once on mount.
 */

/** Colors for each multiplier tier (1x..5x). Index 0 is unused. */
export const COMBO_COLORS = ['#fff', '#ffffff', '#ffd166', '#ff9f43', '#ff6b9d', '#a55eea'];

/**
 * Tracks a streak of quick, consecutive pops and the multiplier it earns.
 * Pops that land within `windowMs` of each other keep the streak alive;
 * a gap resets it back to nothing.
 */
export class Combo {
  constructor({ windowMs = 1700 } = {}) {
    this.windowMs = windowMs;
    this.streak = 0;
    this._last = 0;
  }

  /** Register a pop at time `now` (ms). Returns { streak, mult, leveledUp }. */
  hit(now) {
    const prevMult = Combo.multFor(this.streak);
    if (now - this._last > this.windowMs) this.streak = 0; // window lapsed
    this._last = now;
    this.streak += 1;
    const mult = Combo.multFor(this.streak);
    return { streak: this.streak, mult, leveledUp: mult > prevMult };
  }

  /** How "full" the combo timer is right now (1 = just popped, 0 = expired). */
  fraction(now) {
    if (!this.streak) return 0;
    return Math.max(0, 1 - (now - this._last) / this.windowMs);
  }

  /** Reset the streak if its window has fully lapsed. Returns true if it did. */
  expire(now) {
    if (this.streak && now - this._last > this.windowMs) {
      this.streak = 0;
      return true;
    }
    return false;
  }

  /** Current multiplier without registering a pop. */
  get mult() {
    return Combo.multFor(this.streak);
  }

  /** Streak length -> multiplier. Gentle ramp so little ones can reach the top. */
  static multFor(streak) {
    if (streak >= 16) return 5;
    if (streak >= 11) return 4;
    if (streak >= 7) return 3;
    if (streak >= 3) return 2;
    return 1;
  }
}

/**
 * Drop a short-lived floating label at (x, y) inside `layer` (coords relative
 * to the layer). Rises, scales, and fades, then removes itself.
 */
export function floatText(layer, x, y, text, { color = '#fff', size = 1, big = false } = {}) {
  const el = document.createElement('div');
  el.className = 'juice-float' + (big ? ' juice-float--big' : '');
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.color = color;
  el.style.setProperty('--s', String(size));
  layer.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

/** Restart a CSS animation by toggling a class — handy for score "bumps". */
export function pulse(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth; // force reflow so the animation can replay
  el.classList.add(cls);
}

/** Inject the shared juice styles once per page. */
export function injectJuiceStyles() {
  if (document.getElementById('juice-styles')) return;
  const css = document.createElement('style');
  css.id = 'juice-styles';
  css.textContent = `
    .juice-float { position:absolute; transform:translate(-50%,-50%); pointer-events:none; z-index:6;
      font-family:var(--font); font-weight:900; white-space:nowrap;
      font-size:calc(1.5rem * var(--s,1));
      text-shadow:0 2px 6px rgba(0,0,0,0.35), 0 0 3px rgba(0,0,0,0.45);
      animation:juiceFloat .95s cubic-bezier(.2,.8,.3,1) forwards; }
    .juice-float--big { font-size:calc(2.4rem * var(--s,1)); letter-spacing:.5px; }
    @keyframes juiceFloat {
      0%   { opacity:0; transform:translate(-50%,-50%) scale(.5) rotate(-6deg); }
      22%  { opacity:1; transform:translate(-50%,-78%) scale(1.15) rotate(2deg); }
      100% { opacity:0; transform:translate(-50%,-185%) scale(1) rotate(-2deg); }
    }
    /* Combo meter chip: a label + a draining bar, shown only while comboing. */
    .juice-combo { display:inline-flex; align-items:center; gap:8px; margin-left:10px;
      padding:4px 12px; border-radius:999px; font-weight:900; color:#fff;
      background:linear-gradient(90deg,#ff9f43,#ff6b9d); box-shadow:0 4px 14px rgba(255,107,157,.4);
      opacity:0; transform:scale(.6) translateY(4px); transition:opacity .2s, transform .2s;
      font-size:clamp(.9rem,2.4vw,1.25rem); }
    .juice-combo.is-on { opacity:1; transform:scale(1) translateY(0); }
    .juice-combo .meter { width:46px; height:8px; border-radius:999px; overflow:hidden;
      background:rgba(255,255,255,.35); }
    .juice-combo .meter > i { display:block; height:100%; width:100%; background:#fff;
      transform-origin:left center; border-radius:999px; }
    .juice-combo.pop { animation:juiceComboPop .35s ease; }
    @keyframes juiceComboPop { 0%,100%{transform:scale(1)} 45%{transform:scale(1.22)} }
    .juice-stage { position:relative; width:100%; height:100%; overflow:hidden; isolation:isolate; container-type:inline-size; }
    .juice-stage svg { pointer-events:none; }
    .juice-layer { position:absolute; inset:0; touch-action:none; overflow:hidden; }
    .juice-score, .juice-speed, .juice-goal {
      position:absolute; top:10px; z-index:5; min-height:44px; padding:4px 14px;
      display:flex; align-items:center; justify-content:center; gap:7px;
      background:#fff; color:#17395e; font:900 clamp(1rem,2.3vw,1.35rem)/1 var(--font);
      border-radius:40px; border:0; box-shadow:0 4px #17395e24,0 7px 15px #183a681c;
    }
    .juice-score { left:10px; pointer-events:none; }
    .juice-score svg { width:29px; height:29px; }
    .juice-speed { right:10px; font-size:1rem; cursor:pointer; }
    .juice-speed[aria-pressed=true] { background:#ffeb92; }
    .juice-goal { left:50%; translate:-50% 0; gap:9px; font-size:1rem; cursor:pointer; }
    .juice-goal[aria-pressed=true] { background:#183c6a; color:white; }
    .juice-goal.is-done { background:#ffe25c; }
    .juice-goal-pics { display:flex; align-items:center; gap:4px; }
    .juice-goal-pics svg { width:32px; height:32px; }
    .juice-goal[aria-pressed=true]::after { content:'×'; font:800 1.3rem/1 var(--font); }
    .juice-goal-pics span { display:flex; position:relative; }
    .juice-goal-pics .lit::after {
      content:'✓'; position:absolute; right:-1px; bottom:-2px; display:grid; place-items:center;
      border:2px solid white; border-radius:50%; width:1.1em; height:1.1em;
      background:#008364; color:white; font:900 .8rem/1 system-ui;
    }
    .juice-speed:active { translate:0 3px; }
    .juice-goal:active { translate:-50% 3px; }
    @container (width < 630px) {
      .juice-goal[aria-pressed=true] .juice-goal-label { display:none; }
      .juice-goal, .juice-speed, .juice-score { padding:4px 9px; gap:4px; font-size:.95rem; }
      .juice-goal-pics svg { width:27px; height:27px; }
      .juice-goal-pics { gap:2px; }
      .juice-goal-pics .lit::after { font-size:.68rem; }
      .juice-score svg { width:22px; }
    }
    @container (width < 360px) {
      .juice-speed, .juice-score { padding:4px 7px; font-size:.88rem; }
      .juice-score svg { width:17px; }
      .juice-goal { padding:4px 7px; }
      .juice-goal-pics svg { width:23px; height:23px; }
      .juice-goal.is-done .juice-goal-pics span:not(:first-child) { display:none; }
    }
    .juice-stage .juice-combo { position:absolute; z-index:5; top:62px; left:10px; margin:0;
      pointer-events:none; background:#214271; }
    .juice-target { position:absolute; top:0; left:0; padding:0; border:none; cursor:pointer;
      will-change:transform; touch-action:none; border-radius:50%; }
    .juice-target svg { display:block; width:100%; height:100%; overflow:visible; }
    .juice-target:hover { outline:3px solid #fffb; }
    .juice-target.is-popped { pointer-events:none; opacity:0; scale:1.35;
      transition:opacity .18s ease, scale .18s ease; }
    .juice-stage .juice-float { paint-order:stroke fill; -webkit-text-stroke:5px #163a62;
      text-shadow:0 4px 0 #163a62; }
  `;
  document.head.appendChild(css);
}

/** Optional picture goal. The main score keeps counting during free play and goals. */
function pictureGoal(stage, ctx, goal) {
  const goalButton = stage.querySelector('.juice-goal');
  const pics = goalButton.querySelector('.juice-goal-pics');
  const caption = goalButton.querySelector('.juice-goal-label');
  let remaining = 0;
  function showGoal(done = false) {
    const active = remaining > 0;
    const action = active ? 'Stop goal' : done ? 'Again' : 'Goal';
    caption.textContent = active ? goal.prompt : action;
    goalButton.setAttribute('aria-pressed', String(active));
    goalButton.classList.toggle('is-done', done);
    goalButton.setAttribute('aria-label', active
      ? `${action}. ${goal.prompt} ${3 - remaining} of 3.`
      : `${action}. ${goal.prompt}`);
    pics.innerHTML = `<span>${goal.icon}</span>`.repeat(active || done ? 3 : 1);
    if (active || done) {
      for (let i = 0; i < 3 - remaining; i++) pics.children[i].classList.add('lit');
    }
  }
  showGoal();
  goalButton.onclick = () => {
    remaining = remaining ? 0 : 3;
    showGoal();
    ctx.audio.pop();
    if (remaining) ctx.speak(goal.prompt);
  };

  return {
    get remaining() { return remaining; },
    collect() {
      if (!remaining) {
        if (goal.praise) ctx.speak(goal.praise);
        return;
      }
      remaining--;
      showGoal(!remaining);
      pulse(pics.children[2 - remaining], 'pop-in');
      if (remaining) {
        ctx.speak(remaining === 2 ? 'One!' : 'Two!');
      } else {
        const r = goalButton.getBoundingClientRect();
        ctx.confetti(r.left + r.width / 2, r.bottom, { count: 58 });
        ctx.speak('You found all three!');
      }
    },
  };
}

/** Score, combo, and a persistent half-speed switch for each game. */
export function scoreBoard(stage, ctx, prefix, goal) {
  injectJuiceStyles();
  stage.insertAdjacentHTML('beforeend', `
    <div class="juice-score">
      <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l4 8 9 1-6.5 6.5L24 28l-8-4-8 4 1.5-9.5L3 12l9-1Z"
        fill="#ffdb35" stroke="#eb9400" stroke-width="3" stroke-linejoin="round"/></svg>
      <span id="${prefix}-count" aria-label="Score">0</span>
    </div>
    <div class="juice-combo"><span></span><span class="meter"><i></i></span></div>
    <button class="juice-goal" aria-pressed="false">
      <span class="juice-goal-pics" aria-hidden="true"></span>
      <span class="juice-goal-label"></span>
    </button>
    <button class="juice-speed"><span aria-hidden="true">🐢</span> Slow</button>`);
  const count = stage.querySelector('.juice-score span');
  const chip = stage.querySelector('.juice-combo');
  const label = chip.querySelector('span');
  const bar = chip.querySelector('i');
  const button = stage.querySelector('.juice-speed');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let slow = ctx.settings.get('slow', reduced);
  button.setAttribute('aria-pressed', String(slow));
  button.onclick = () => {
    slow = !slow;
    button.setAttribute('aria-pressed', String(slow));
    ctx.settings.set('slow', slow);
    ctx.audio.pop();
  };

  const challenge = pictureGoal(stage, ctx, goal);
  const combo = new Combo();
  let score = 0;
  return {
    reduced,
    get remaining() { return challenge.remaining; },
    get speed() { return slow ? 0.5 : 1; },
    tick(now) {
      if (combo.expire(now)) chip.classList.remove('is-on');
      if (combo.mult > 1) bar.style.transform = `scaleX(${combo.fraction(now)})`;
    },
    hit(layer, x, y, bonus = 0) {
      const { mult, leveledUp } = combo.hit(performance.now());
      const gained = mult + bonus;
      const before = score;
      score += gained;
      count.textContent = String(score);
      pulse(count, 'pop-in');
      if (bonus) challenge.collect();
      if (Math.floor(score / 10) > Math.floor(before / 10)) ctx.award?.();
      chip.classList.toggle('is-on', mult > 1);
      label.textContent = `×${mult}`;
      if (leveledUp) pulse(chip, 'pop');
      if (leveledUp || bonus) ctx.audio.cheer();
      floatText(layer, x, Math.max(50, y), `+${gained}`, {
        big: mult >= 3 || bonus > 0, color: bonus ? '#ffdf55' : COMBO_COLORS[mult],
      });
      return mult;
    },
  };
}

/** Float a set of targets. Each game supplies its own art and pop sound. */
export function mountFloaters(root, ctx, { scene, prefix, goal, makeTarget, sound }) {
  root.innerHTML = scene;
  const stage = root.querySelector('.juice-stage');
  const layer = stage.querySelector('.juice-layer');
  const board = scoreBoard(stage, ctx, prefix, goal);
  const targets = new Set();
  let width, height, columns, rows, speeds;
  let raf, lastTime, elapsed = 0;

  function spawn(lane, y) {
    const el = document.createElement('button');
    el.className = 'juice-target';
    const art = makeTarget(el, ctx);
    const scale = Math.random();
    const size = Math.min(width / columns * .9, (height - 52) / rows * .75, 84 + scale * 54);
    el.style.width = `${size}px`;
    const t = {
      el, art, size, lane, y, phase: Math.random() * Math.PI * 2,
      vy: speeds[lane],
    };
    function pop() {
      if (!targets.delete(t)) return;
      const { color, bonus = 0, onPop } = t.art;
      const r = el.getBoundingClientRect();
      const mult = board.hit(layer, t.x + size / 2, t.y + r.height / 2, bonus);
      sound(ctx, 1.55 - scale * .65, bonus, mult);
      ctx.confetti(r.left + r.width / 2, r.top + r.height / 2, {
        count: 16 + mult * 6 + bonus * 4, colors: [color, '#fff', '#ffe052', '#4bddff'],
      });
      if (!board.reduced) onPop?.(layer, t.x, t.y, size);
      el.classList.add('is-popped');
      el.disabled = true;
      setTimeout(() => el.remove(), 200);
    }
    el.onpointerdown = pop;
    el.onclick = pop; // keyboard and assistive technology
    position(t);
    layer.appendChild(el);
    targets.add(t);
  }

  function position(t) {
    const amplitude = Math.min(18, (width / columns - t.size) * .5);
    const sway = board.reduced ? 0 : Math.sin(t.phase) * amplitude;
    t.x = Math.max(0, Math.min(width - t.size, (t.lane + .5) * width / columns - t.size / 2 + sway));
    t.el.style.transform = `translate(${t.x}px,${t.y}px) rotate(${sway / 3}deg)`;
  }

  // Fill several lanes on entry and rotation, so there is always something to play.
  function fill() {
    if (width === layer.clientWidth && height === layer.clientHeight) return;
    width = layer.clientWidth;
    height = layer.clientHeight;
    columns = Math.max(2, Math.min(7, Math.floor(width / 104)));
    rows = Math.max(1, Math.min(4, Math.floor(height / 175)));
    layer.replaceChildren();
    targets.clear();
    speeds = Array.from({ length: columns }, () => 23 + Math.random() * 20);
    for (let i = 0; i < columns; i++) {
      for (let j = 0; j < rows; j++) {
        if (rows > 1 && (i + j) % 3 === 0) continue;
        const offset = i % 2 ? .06 : .24;
        spawn(i, 54 + (j + offset) * (height - 76) / rows);
      }
    }
  }
  fill();
  const observer = new ResizeObserver(fill);
  observer.observe(layer);

  function tick(now) {
    const dt = Math.min(.05, (now - (lastTime ?? now)) / 1000) * board.speed;
    lastTime = now;
    for (const t of targets) {
      t.y -= t.vy * dt;
      t.phase += dt;
      position(t);
      if (t.y < -t.size * 1.7) {
        t.el.remove();
        targets.delete(t);
      }
    }
    // Put each missing picture on a target within reach. Keep its motion intact.
    if (board.remaining) {
      const visible = [...targets].filter(t => t.y + t.size / 2 > 68 && t.y + t.size / 2 < height - 10);
      let missing = board.remaining - visible.filter(t => t.art.bonus).length;
      for (const t of visible) {
        if (missing <= 0) break;
        if (t.art.bonus) continue;
        t.art = makeTarget(t.el, ctx, true);
        missing--;
      }
    }
    elapsed += dt;
    if (elapsed >= .65 || targets.size === 0) {
      elapsed = 0;
      // Prefer empty lanes. Leave enough space for the previous target.
      const floor = speeds.map(() => 0);
      for (const t of targets) floor[t.lane] = Math.max(floor[t.lane], t.y + t.size * 1.35);
      const space = Math.min(...floor);
      if (space < height - 28) {
        const lane = ctx.pick(floor.map((_, i) => i).filter(i => floor[i] === space));
        spawn(lane, targets.size ? height - 24 : height * .4);
      }
    }
    board.tick(now);
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);
  return () => {
    observer.disconnect();
    cancelAnimationFrame(raf);
  };
}
