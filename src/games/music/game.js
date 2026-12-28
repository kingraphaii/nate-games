/**
 * Music Party — three little music toys in one game.
 *
 * A mode-select screen leads to three ways to make music, all built on a
 * shared beat clock so taps land in time:
 *
 *   🥁 Make a Band  — tap friends to toggle looping layers (drums, bass,
 *                     chords, a tune, sparkles). They bounce on the beat and
 *                     stack into a whole song. Pure "I built this!" magic.
 *   🎵 Play a Song  — a light-up keyboard guides little fingers through real
 *                     nursery tunes (Twinkle, Mary, Old MacDonald). The next
 *                     key glows; tap it to play the melody yourself.
 *   🪩 Dance Party  — tap anywhere to drop a singing creature onto a groove.
 *                     Everyone is tuned to a pentatonic scale, so it always
 *                     sounds good. Fill the screen with a bouncing choir.
 *
 * Everything is synthesized (no audio files) and forgiving — there is no way
 * to lose. Replaces the old static soundboard.
 */

// ---------------------------------------------------------------------------
// Shared beat clock. 16 eighth-note steps (= two bars) at a steady tempo.
// A plain setInterval keeps every layer locked to the SAME tick, which is all
// a toddler music toy needs — sample-accurate scheduling would be overkill.
// ---------------------------------------------------------------------------
const STEPS = 16;
function makeTransport(onStep, bpm = 108) {
  const stepMs = 60000 / bpm / 2; // an eighth note in ms
  let id = null;
  let step = 0;
  return {
    start() {
      if (id) return;
      step = 0;
      onStep(0);
      id = setInterval(() => {
        step = (step + 1) % STEPS;
        onStep(step);
      }, stepMs);
    },
    stop() {
      if (id) { clearInterval(id); id = null; }
    },
    stepMs,
  };
}

// Which chord region a step falls in: a I–V–vi–IV loop in C (C, G, Am, F).
const region = (s) => (s < 4 ? 0 : s < 8 ? 1 : s < 12 ? 2 : 3);
const BASS_ROOTS = [130.81, 98.0, 110.0, 87.31];          // C3, G2, A2, F2
const CHORDS = [
  ['C4', 'E4', 'G4'], ['D4', 'G4', 'B4'],
  ['E4', 'A4', 'C5'], ['F4', 'A4', 'C5'],
];

// Small percussion voices, kept soft for little ears.
const kick = (a) => a.tone(120, { duration: 0.18, type: 'sine', volume: 0.5, glide: 0.35 });
const snare = (a) => a.burst({ pitch: 1.8, volume: 0.32 });
const hat = (a) => a.tone(7600, { duration: 0.025, type: 'square', volume: 0.05 });

// ---------------------------------------------------------------------------
// BAND mode layers. Each `trigger(a, step)` plays its part for this step and
// returns true if the character should bounce (i.e. it actually hit).
// ---------------------------------------------------------------------------
const MELODY = ['E5', null, 'D5', null, 'G4', 'G4', null, 'D5',
                'C5', null, 'A4', 'C5', 'A4', null, 'G4', null];
const SPARKLE = { 2: 'C6', 6: 'A5', 10: 'C6', 14: 'G5' };
const ON_BEAT = (s) => s % 4 === 0; // the four downbeats: steps 0,4,8,12

const LAYERS = [
  {
    id: 'drums', emoji: '🥁', name: 'Drums', color: '#ff5d5d', on: true,
    trigger(a, s) {
      if (s % 2 === 1) hat(a);
      if (ON_BEAT(s)) kick(a);
      if (s === 4 || s === 12) snare(a);
      return ON_BEAT(s);
    },
  },
  {
    id: 'bass', emoji: '🎸', name: 'Bass', color: '#48a9ff', on: true,
    trigger(a, s) {
      if (!ON_BEAT(s)) return false;
      a.note(BASS_ROOTS[region(s)], { duration: 0.24, type: 'sawtooth', volume: 0.42 });
      return true;
    },
  },
  {
    id: 'chords', emoji: '🎹', name: 'Chords', color: '#1dd1a1', on: false,
    trigger(a, s) {
      if (!ON_BEAT(s)) return false;
      a.chord(CHORDS[region(s)], { duration: 1.0, type: 'sine', volume: 0.15 });
      return true;
    },
  },
  {
    id: 'melody', emoji: '🎺', name: 'Tune', color: '#ffb14e', on: false,
    trigger(a, s) {
      const n = MELODY[s];
      if (n) a.note(n, { duration: 0.26, type: 'triangle', volume: 0.4 });
      return !!n;
    },
  },
  {
    id: 'sparkle', emoji: '✨', name: 'Sparkle', color: '#9b6bff', on: false,
    trigger(a, s) {
      const n = SPARKLE[s];
      if (n) a.note(n, { duration: 0.2, type: 'sine', volume: 0.26 });
      return !!n;
    },
  },
];

// ---------------------------------------------------------------------------
// SONG mode: a fixed one-octave keyboard + a few public-domain nursery tunes
// (melody only). Every tune fits within C4..B4, so seven white keys cover all.
// ---------------------------------------------------------------------------
const KEYS = [
  { note: 'C4', label: 'C', color: '#ff5d5d' },
  { note: 'D4', label: 'D', color: '#ff9f43' },
  { note: 'E4', label: 'E', color: '#feca57' },
  { note: 'F4', label: 'F', color: '#1dd1a1' },
  { note: 'G4', label: 'G', color: '#48a9ff' },
  { note: 'A4', label: 'A', color: '#9b6bff' },
  { note: 'B4', label: 'B', color: '#ff6bd6' },
];

const SONGS = [
  { name: 'Twinkle Twinkle', emoji: '⭐',
    notes: ['C4','C4','G4','G4','A4','A4','G4','F4','F4','E4','E4','D4','D4','C4'] },
  { name: 'Mary Had a Little Lamb', emoji: '🐑',
    notes: ['E4','D4','C4','D4','E4','E4','E4','D4','D4','D4','E4','G4','G4'] },
  { name: 'Old MacDonald', emoji: '🐮',
    notes: ['G4','G4','G4','D4','E4','E4','D4','B4','B4','A4','A4','G4'] },
];

// ---------------------------------------------------------------------------
// DANCE mode: a pentatonic scale (always consonant) and a cast of singers.
// ---------------------------------------------------------------------------
const DANCE_SCALE = ['C4','D4','E4','G4','A4','C5','D5','E5','G5','A5'];
const DANCE_FACES = ['🐸','🐰','🐱','🦊','🐥','🐶','🐼','🐵','🦄','🐙','🐝','🐧','🐤','🦋'];
const MAX_DANCERS = 16;

export default {
  id: 'music',
  title: 'Music Party',
  emoji: '🎶',
  blurb: 'Build a band, play a song, or throw a dance party!',
  tags: ['music', 'sounds', 'cause-effect'],

  mount(root, ctx) {
    injectStyles();
    ctx.audio.unlock?.();

    root.innerHTML = `<div class="mz"><div class="mz-stage" id="mz-stage"></div></div>`;
    const stage = root.querySelector('#mz-stage');

    // Music has no rounds, so milestones are counted taps: every 16th musical
    // interaction (a band toggle, a key, a new dancer) is a sticker milestone.
    let taps = 0;
    const mctx = {
      ...ctx,
      tap: () => {
        taps += 1;
        if (taps % 16 === 0) ctx.award?.();
      },
    };

    let cleanupMode = null;
    function clearMode() {
      if (cleanupMode) { try { cleanupMode(); } catch (e) { console.error(e); } cleanupMode = null; }
      stage.innerHTML = '';
    }

    function showMenu() {
      clearMode();
      stage.innerHTML = `
        <div class="mz-menu">
          <p class="big-prompt">Pick a music game!</p>
          <div class="mz-cards" id="mz-cards"></div>
        </div>`;
      const cards = stage.querySelector('#mz-cards');
      for (const m of MENU) {
        const card = document.createElement('button');
        card.className = 'mz-card pop-in';
        card.style.setProperty('--card-color', m.color);
        card.innerHTML = `
          <span class="mz-card-emoji">${m.emoji}</span>
          <span class="mz-card-name">${m.name}</span>
          <span class="mz-card-blurb">${m.blurb}</span>`;
        card.addEventListener('click', () => {
          ctx.audio.unlock();
          ctx.audio.pop({ pitch: 1.15 });
          clearMode();
          cleanupMode = m.start(stage, mctx, showMenu);
        });
        cards.appendChild(card);
      }
    }

    showMenu();
    return () => clearMode();
  },
};

// Menu definition wires each card to its mode starter.
const MENU = [
  { id: 'band', emoji: '🥁', name: 'Make a Band', color: '#ff5d5d',
    blurb: 'Choose your instruments.', start: startBand },
  { id: 'song', emoji: '🎵', name: 'Play a Song', color: '#48a9ff',
    blurb: 'Tap the keys that light up.', start: startSong },
  { id: 'dance', emoji: '🪩', name: 'Dance Party', color: '#9b6bff',
    blurb: 'Add dancers to the stage.', start: startDance },
];

/** A reusable "◀ Back" pill that returns to the mode menu. */
function backBar(onBack, audio) {
  const bar = document.createElement('div');
  bar.className = 'mz-topbar';
  const back = document.createElement('button');
  back.className = 'mz-back';
  back.innerHTML = '◀ Back';
  back.addEventListener('click', () => { audio.pop(); onBack(); });
  bar.appendChild(back);
  return { bar, back };
}

/** Re-trigger a quick bounce animation on an element. */
function bounce(el) {
  el.classList.remove('mz-hit');
  void el.offsetWidth;
  el.classList.add('mz-hit');
}

// ===========================================================================
// MODE: Make a Band
// ===========================================================================
function startBand(stage, ctx, onBack) {
  const a = ctx.audio;
  stage.innerHTML = `<div class="mz-mode mz-band-mode"></div>`;
  const mode = stage.querySelector('.mz-mode');

  const { bar } = backBar(onBack, a);
  mode.appendChild(bar);

  const prompt = document.createElement('p');
  prompt.className = 'big-prompt';
  prompt.textContent = 'Tap an instrument!';
  mode.appendChild(prompt);

  const beat = document.createElement('div');
  beat.className = 'mz-beat';
  beat.setAttribute('aria-hidden', 'true');
  beat.innerHTML = '<span></span>'.repeat(4);
  bar.appendChild(beat);

  const pause = document.createElement('button');
  pause.className = 'mz-pause';
  pause.textContent = 'Ⅱ Pause';
  bar.appendChild(pause);

  const band = document.createElement('div');
  band.className = 'mz-band';
  mode.appendChild(band);

  // Each layer keeps its own `active` flag and DOM node.
  const layers = LAYERS.map((def) => {
    const el = document.createElement('button');
    el.className = 'mz-friend pop-in' + (def.on ? ' is-on' : '');
    el.style.setProperty('--friend-color', def.color);
    el.setAttribute('aria-label', def.name);
    el.setAttribute('aria-pressed', String(def.on));
    el.innerHTML = `
      <span class="mz-friend-emoji">${def.emoji}</span>
      <span class="mz-friend-name">${def.name}</span>`;
    const layer = { def, el, active: def.on };
    el.addEventListener('click', () => {
      a.unlock();
      layer.active = !layer.active;
      el.classList.toggle('is-on', layer.active);
      el.setAttribute('aria-pressed', String(layer.active));
      a.pop({ pitch: layer.active ? 1.3 : 0.7 });
      bounce(el);
      ctx.tap?.();
    });
    band.appendChild(el);
    return layer;
  });

  const transport = makeTransport((step) => {
    if (step % 2 === 0) {
      beat.querySelector('.lit')?.classList.remove('lit');
      beat.children[(step / 2) % 4].classList.add('lit');
    }
    for (const layer of layers) {
      if (!layer.active) continue;
      const hit = layer.def.trigger(a, step);
      if (hit) bounce(layer.el.firstElementChild);
    }
  });
  transport.start();

  let paused = false;
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.textContent = paused ? '▶ Play' : 'Ⅱ Pause';
    if (paused) {
      transport.stop();
      beat.querySelector('.lit')?.classList.remove('lit');
    } else {
      transport.start();
    }
  });

  return () => transport.stop();
}

// ===========================================================================
// MODE: Play a Song (light-up follow-along keyboard)
// ===========================================================================
function startSong(stage, ctx, onBack) {
  const a = ctx.audio;
  stage.innerHTML = `<div class="mz-mode mz-song-mode"></div>`;
  const mode = stage.querySelector('.mz-mode');

  const { bar } = backBar(onBack, a);
  // Song picker + Listen button live in the top bar.
  const picker = document.createElement('div');
  picker.className = 'mz-songs';
  bar.appendChild(picker);
  const listenBtn = document.createElement('button');
  listenBtn.className = 'mz-listen';
  bar.appendChild(listenBtn);
  mode.appendChild(bar);

  const prompt = document.createElement('p');
  prompt.className = 'big-prompt';
  mode.appendChild(prompt);

  const progress = document.createElement('div');
  progress.className = 'mz-progress';
  mode.appendChild(progress);

  const keyboard = document.createElement('div');
  keyboard.className = 'mz-keyboard';
  mode.appendChild(keyboard);

  let songIdx = 0;
  let noteIdx = 0;
  let demoing = false;
  const timers = [];
  const disposers = [];

  // Build the seven keys once; map note -> element for quick highlight.
  const keyEls = {};
  for (const key of KEYS) {
    const el = document.createElement('button');
    el.className = 'mz-key';
    el.style.setProperty('--key-color', key.color);
    el.setAttribute('aria-label', `Note ${key.label}`);
    el.innerHTML = `<span class="mz-key-label">${key.label}</span>`;
    keyEls[key.note] = el;
    // Dwell-friendly: a resting cursor counts as a tap.
    disposers.push(ctx.activatable(el, ({ x, y }) => onKey(key, el, x, y), { dwellMs: 700 }));
    keyboard.appendChild(el);
  }

  // Build the song-picker chips.
  SONGS.forEach((song, i) => {
    const chip = document.createElement('button');
    chip.className = 'mz-song-chip';
    chip.innerHTML = `${song.emoji} <span>${song.name.split(' ')[0]}</span>`;
    chip.setAttribute('aria-label', song.name);
    chip.title = song.name;
    chip.addEventListener('click', () => { a.pop(); selectSong(i, true); });
    picker.appendChild(chip);
  });

  function stopPlayback() {
    timers.forEach(clearTimeout);
    timers.length = 0;
    demoing = false;
    listenBtn.textContent = '👂 Listen';
  }

  function selectSong(i, announce) {
    stopPlayback();
    songIdx = i;
    noteIdx = 0;
    picker.querySelectorAll('.mz-song-chip').forEach((c, j) => {
      c.classList.toggle('is-active', j === i);
      c.setAttribute('aria-pressed', String(j === i));
    });
    renderProgress();
    updateHighlight();
    if (announce) ctx.speak(SONGS[i].name, { rate: 0.9 });
  }

  function renderProgress() {
    const song = SONGS[songIdx];
    progress.innerHTML = '';
    song.notes.forEach((_, i) => {
      const dot = document.createElement('span');
      dot.className = 'mz-dot' + (i < noteIdx ? ' is-done' : '');
      progress.appendChild(dot);
    });
  }

  function updateHighlight() {
    Object.values(keyEls).forEach((el) => el.classList.remove('is-next'));
    const song = SONGS[songIdx];
    if (noteIdx < song.notes.length) {
      keyEls[song.notes[noteIdx]]?.classList.add('is-next');
      prompt.textContent = 'Tap the key with the star!';
    }
  }

  function onKey(key, el, x, y) {
    if (demoing) return;
    a.unlock();
    a.note(key.note, { duration: 0.5, type: 'triangle' });
    bounce(el);
    ctx.tap?.();
    const song = SONGS[songIdx];
    // Right note? advance + sparkle. Wrong note? just play it — no penalty.
    if (noteIdx < song.notes.length && key.note === song.notes[noteIdx]) {
      noteIdx++;
      progress.children[noteIdx - 1]?.classList.add('is-done');
      ctx.confetti(x, y, { count: 8 });
      if (noteIdx >= song.notes.length) finishSong();
      else updateHighlight();
    }
  }

  function finishSong() {
    const song = SONGS[songIdx];
    ctx.award?.(); // a finished song is a sticker milestone
    prompt.textContent = `🎉 You played ${song.name}!`;
    Object.values(keyEls).forEach((el) => el.classList.remove('is-next'));
    a.cheer();
    ctx.speak(`Hooray! You played ${song.name}!`);
    const r = keyboard.getBoundingClientRect();
    ctx.confetti(r.left + r.width / 2, r.top + r.height / 2, { count: 40 });
    timers.push(setTimeout(() => { noteIdx = 0; renderProgress(); updateHighlight(); }, 2400));
  }

  // "Listen" plays the tune and lights each key in time, then hands back over.
  listenBtn.addEventListener('click', () => {
    a.unlock();
    if (demoing) {
      stopPlayback();
      updateHighlight();
      return;
    }
    const song = SONGS[songIdx];
    stopPlayback();
    if (noteIdx === song.notes.length) {
      noteIdx = 0;
      renderProgress();
    }
    demoing = true;
    listenBtn.textContent = '■ Stop';
    Object.values(keyEls).forEach((el) => el.classList.remove('is-next'));
    prompt.textContent = `👂 Listen to ${song.name}…`;
    const dur = 0.34, gapS = 0.06, stepMs = (dur + gapS) * 1000;
    // Create each note on its timer so Stop, Back and song changes cancel the rest.
    song.notes.forEach((n, i) => {
      timers.push(setTimeout(() => {
        a.note(n, { duration: dur, type: 'triangle', volume: 0.4 });
        keyboard.querySelector('.is-next')?.classList.remove('is-next');
        const el = keyEls[n];
        el.classList.add('is-next');
        bounce(el);
      }, i * stepMs));
    });
    timers.push(setTimeout(() => { stopPlayback(); updateHighlight(); }, song.notes.length * stepMs));
  });

  selectSong(0, false);

  return () => {
    stopPlayback();
    disposers.forEach((d) => d());
  };
}

// ===========================================================================
// MODE: Dance Party (tap anywhere to add a singing creature)
// ===========================================================================
function startDance(stage, ctx, onBack) {
  const a = ctx.audio;
  stage.innerHTML = `<div class="mz-mode mz-dance-mode"></div>`;
  const mode = stage.querySelector('.mz-mode');

  const { bar } = backBar(onBack, a);
  const hint = document.createElement('span');
  hint.className = 'mz-hint';
  hint.textContent = 'Tap to add a dancer!';
  bar.appendChild(hint);
  const clear = document.createElement('button');
  clear.className = 'mz-clear';
  clear.textContent = '↺ Clear';
  bar.appendChild(clear);
  mode.appendChild(bar);

  const floor = document.createElement('button');
  floor.className = 'mz-floor';
  floor.setAttribute('aria-label', 'Add a dancer');
  mode.appendChild(floor);

  const dancers = [];
  let nextPhase = 0;
  clear.addEventListener('click', () => {
    a.pop();
    dancers.length = 0;
    nextPhase = 0;
    floor.replaceChildren();
  });

  function spawn(clientX, clientY) {
    a.unlock();
    const rect = floor.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    // Keep the crowd manageable: retire the oldest dancer once full.
    if (dancers.length >= MAX_DANCERS) {
      const old = dancers.shift();
      old.el.remove();
    }
    const note = ctx.pick(DANCE_SCALE);
    const el = document.createElement('span');
    el.className = 'mz-dancer';
    el.textContent = ctx.pick(DANCE_FACES);
    el.style.left = `clamp(.65em, ${x / rect.width * 100}%, 100% - .65em)`;
    el.style.top = `clamp(.65em, ${y / rect.height * 100}%, 100% - .65em)`;
    floor.appendChild(el);
    // phase spreads singers across the bar so notes don't all stack up.
    dancers.push({ el, note, phase: nextPhase++ % 4 });
    a.note(note, { duration: 0.4, type: 'triangle', volume: 0.4 });
    bounce(el);
    ctx.confetti(clientX, clientY, { count: 10 });
    ctx.tap?.();
  }

  // Tapping the floor adds a dancer; the back button (in the bar) is separate.
  floor.addEventListener('pointerdown', e => spawn(e.clientX, e.clientY));
  floor.addEventListener('click', e => {
    if (e.detail !== 0) return; // Keyboard and assistive input.
    const r = floor.getBoundingClientRect();
    spawn(r.left + r.width * Math.random(), r.top + r.height * Math.random());
  });

  // A gentle backing groove plays the whole time; dancers sing on their phase.
  const transport = makeTransport((step) => {
    if (ON_BEAT(step)) kick(a);
    if (step % 2 === 1) hat(a);
    for (const d of dancers) {
      if (step % 4 === d.phase) {
        a.note(d.note, { duration: 0.32, type: 'triangle', volume: 0.3 });
        bounce(d.el);
      }
    }
  });
  transport.start();

  return () => transport.stop();
}

// ===========================================================================
// Styles
// ===========================================================================
function injectStyles() {
  if (document.getElementById('music-styles')) return;
  const css = document.createElement('style');
  css.id = 'music-styles';
  css.textContent = `
    .mz, .mz-stage { height:100%; }
    .mz-stage { container-type:size; }
    .mz-mode, .mz-menu { height:100%; display:flex; flex-direction:column;
      align-items:center; gap:clamp(8px,3cqh,24px); padding:clamp(10px,3cqmin,24px);
      overflow-y:auto; touch-action:pan-y; }
    .mz .big-prompt { margin:0; padding:0; line-height:1.1; font-size:clamp(1.15rem,5cqmin,2.1rem); }
    .mz-menu { justify-content:safe center; }
    .mz button { cursor:pointer; font-family:var(--font); font-weight:800; border:none;
      color:#22385f; transition:transform .14s ease; }
    @media (hover:hover) { .mz button:not(.mz-floor):hover { transform:translateY(-3px); } }
    .mz button:not(.mz-floor):active { transform:scale(.96); }

    /* Controls */
    .mz-topbar { width:100%; max-width:900px; display:flex; align-items:center;
      justify-content:space-between; gap:6px; }
    .mz-topbar button { padding:5px clamp(10px,2cqw,18px); border-radius:999px; background:white;
      min-height:44px; font-size:clamp(.9rem,2.8cqw,1.1rem); white-space:nowrap; box-shadow:0 4px #30537d33; }
    .mz-topbar :is(.mz-pause,.mz-clear,.mz-listen,.is-active) { background:#ffe16b; box-shadow:0 4px #e9a22b; }

    /* Three toy stages */
    .mz-cards { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:clamp(12px,2cqw,22px);
      width:100%; max-width:910px; }
    .mz .mz-card { display:flex; flex-direction:column; align-items:center; gap:6px; position:relative;
      padding:0 0 16px; border:5px solid white; border-radius:26px; overflow:hidden;
      background:white; box-shadow:0 6px #36557530,0 8px 20px #26415c23; }
    .mz-card-emoji { position:relative; width:100%; display:grid; place-items:center; line-height:1;
      font-size:clamp(3rem,13cqmin,6.8rem); height:clamp(92px,32cqmin,190px); border-radius:20px;
      background:radial-gradient(ellipse at bottom,#fffc,transparent 80%),
        repeating-conic-gradient(from -5deg at 50% 95%,#fff2 0 10deg,transparent 10deg 20deg),var(--card-color); }
    .mz-card-emoji::before, .mz-card-emoji::after { content:'♫'; position:absolute; top:15%; left:10%;
      font-size:.33em; color:white; text-shadow:0 2px #21366433; transform:rotate(-12deg); }
    .mz-card-emoji::after { content:'♪'; top:52%; left:auto; right:11%; transform:rotate(15deg); }
    .mz-card-name { font-size:clamp(1.2rem,3.5cqw,1.7rem); }
    .mz-card-blurb { font-size:clamp(.9rem,1.9cqw,1.04rem); font-weight:600; color:#415674; padding:0 6px; }
    @container (width < 540px) and (height > 355px) {
      .mz-cards { grid-template-columns:1fr; }
      .mz .mz-card { display:grid; grid-template-columns:32% 1fr; padding:0; text-align:left;
        column-gap:12px; row-gap:0; }
      .mz-card-emoji { grid-row:1/3; height:clamp(72px,21cqh,160px); font-size:min(16cqw,16cqh,4.5rem); }
      .mz-card-name { align-self:end; font-size:clamp(1.15rem,5.5cqw,1.5rem); }
      .mz-card-blurb { align-self:start; padding:0 6px 0 0; }
    }

    /* Band */
    .mz-beat { display:flex; gap:5px; }
    .mz-beat span { width:clamp(12px,3cqw,26px); aspect-ratio:1; border-radius:50%;
      background:#32507855; border:2px solid white; }
    .mz-beat .lit { background:#ffbd21; box-shadow:0 0 8px #ffae00; }
    .mz-band-mode .big-prompt { margin-top:auto; }
    .mz-band { display:flex; flex-wrap:wrap; justify-content:center; gap:clamp(10px,2cqmin,20px);
      width:100%; max-width:930px; margin-bottom:auto; }
    .mz .mz-friend { display:flex; flex-direction:column; align-items:center; justify-content:center;
      gap:6px; width:18%; padding:0; aspect-ratio:4/5; border:4px solid white; border-radius:22px;
      box-shadow:0 5px #25427538; background:#e3ecf4; }
    .mz .mz-friend.is-on { background:linear-gradient(#fff9,transparent),var(--friend-color); }
    .mz-friend-emoji { font-size:clamp(2.5rem,9cqw,5.4rem); line-height:1; filter:grayscale(.85); }
    .is-on .mz-friend-emoji { filter:drop-shadow(0 4px 2px #18345233); }
    .mz-friend-name { font-size:clamp(.9rem,2.8cqw,1.2rem); background:#fffd; border-radius:20px; padding:1px 7px; }
    .mz-friend-name::before { content:'+'; padding-right:3px; }
    .is-on .mz-friend-name::before { content:'✓'; color:#087454; }
    @container (width < 540px) and (height > 355px) {
      .mz .mz-friend { width:min(44%,max(90px,22cqh)); aspect-ratio:1.12; gap:4px; }
      .mz-friend-emoji { font-size:min(16cqw,11cqh); }
    }

    /* Song */
    .mz-songs { display:flex; gap:6px; }
    .mz-song-mode .big-prompt { margin-top:auto; }
    .mz-progress { display:flex; gap:clamp(3px,1.4cqw,8px); justify-content:center; }
    .mz-dot { width:clamp(10px,3cqw,15px); aspect-ratio:1; border-radius:50%;
      background:#7698b356; transition:background .2s ease, transform .2s ease; }
    .mz-dot.is-done { background:#00bd91; transform:scale(1.15); }
    .mz-keyboard { display:flex; gap:clamp(3px,1cqw,10px); width:100%; max-width:820px;
      flex:1; min-height:84px; max-height:400px; padding-bottom:10px; margin-bottom:auto; }
    .mz .mz-key { position:relative; flex:1; min-width:0; border-radius:18px;
      display:flex; align-items:flex-end; justify-content:center; padding:0 0 10px;
      box-shadow:inset 0 3px #ffffff80,0 7px color-mix(in srgb,var(--key-color),#1e244a 36%);
      background:linear-gradient(#fffa,transparent 62%),var(--key-color); }
    .mz-key-label { font-size:clamp(1.1rem,4cqw,2rem); background:#fff; border-radius:50%;
      width:1.6em; line-height:1.6; }
    .mz-key.is-next { outline:4px solid #273960; outline-offset:-4px; }
    .mz-key.is-next::before { position:absolute; content:'★'; top:10%; line-height:1;
      font-size:clamp(1.65rem,8cqw,4rem); color:#ffe660; -webkit-text-stroke:2px #26365a;
      animation:mzGlow .9s ease-in-out infinite; }
    @keyframes mzGlow { 50% { transform:translateY(10%) scale(1.07); } }
    @container (width < 650px) {
      .mz-song-chip span { display:none; }
      .mz-topbar .mz-song-chip { width:44px; padding:0; font-size:1.4rem; }
    }
    @container (width < 360px) {
      .mz-song-mode .mz-topbar { flex-wrap:wrap; }
      .mz-songs { order:1; width:100%; justify-content:center; }
    }

    /* Dance floor */
    .mz-hint { font-size:clamp(.9rem,3cqw,1.2rem); font-weight:800; text-align:center; }
    .mz .mz-floor { position:relative; flex:1; width:100%; max-width:900px; border-radius:24px;
      overflow:hidden; touch-action:none; border:4px solid white; box-shadow:0 6px #31507842;
      background:
        radial-gradient(circle at 18% 24%,white 0 1px,transparent 2px) 0 0/81px 75px,
        radial-gradient(circle at 63% 52%,#ffe581 0 2px,transparent 3px) 0 0/136px 103px,
        conic-gradient(from 134deg at 12% 0,#ff82ec77,transparent 40deg 360deg),
        conic-gradient(from 186deg at 88% 0,#72ffff77,transparent 40deg 360deg),
        linear-gradient(#182559,#773cab 67%,#314580); }
    .mz-floor::after { content:'🪩'; position:absolute; top:0; left:50%; translate:-50%;
      font-size:min(14cqmin,6.5rem); line-height:1; padding-top:.42em; pointer-events:none;
      background:linear-gradient(white,white) center top / 2px .55em no-repeat;
      filter:drop-shadow(0 0 .25em #c3ffffba); }
    .mz-floor:not(:empty)::after { opacity:.4; }
    .mz-floor::before { content:''; position:absolute; inset:66% -50% -12%;
      background:repeating-conic-gradient(#81efff88 0 25%,#f89cff99 25% 50%) 50% 0/120px 80px;
      transform:perspective(150px) rotateX(24deg); }
    .mz-dancer { position:absolute; z-index:1; translate:-50% -50%; font-size:clamp(2.4rem,8cqw,4.5rem);
      pointer-events:none; line-height:1; filter:drop-shadow(0 6px 3px #16133666); }
    .mz-hit { animation:mzHit .22s ease; }
    @keyframes mzHit { 0% { transform:scale(.88); } 45% { transform:scale(1.1); } }
    @container (height <= 355px) {
      .mz-mode, .mz-menu { gap:10px; }
      .mz-card-blurb { display:none; }
      .mz-card-emoji { height:31cqh; }
      .mz .mz-card { padding-bottom:4px; }
      .mz .mz-friend { aspect-ratio:auto; height:clamp(80px,42cqh,130px); gap:3px; }
      .mz-friend-emoji { font-size:18cqh; }
      .mz .mz-key { padding-bottom:5px; }
      .mz-key-label { font-size:1rem; }
      .mz-key.is-next::before { font-size:14cqh; }
    }
    @media (prefers-reduced-motion:reduce) {
      .mz-hit, .mz-key.is-next::before { animation:none !important; }
    }
  `;
  document.head.appendChild(css);
}
