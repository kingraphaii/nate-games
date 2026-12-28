/**
 * Peekaboo! — cause & effect for the very youngest.
 *
 * A grid of little curtained windows. Behind each curtain a friendly face is
 * hiding. Tap a closed window → the curtains part, the friend bounces in with
 * their OWN signature sound, voice and wiggle, confetti pops in their colours,
 * and the narrator cheers "Peekaboo! It's the Dino! Roar!". Tap an open window
 * → the curtains close again with a soft "bye bye".
 *
 * That appear/disappear loop IS peekaboo — endlessly repeatable, never any
 * losing. Open all six → a little party (a cascade of confetti + a finale
 * jingle), then a fresh cast deals itself in. The 🔀 button reshuffles anytime.
 *
 * Teaches: cause & effect, object permanence, names, animal sounds, and a first
 * taste of the mouse.
 *
 * Each friend carries a little personality so repeats stay fresh:
 *   name    — spoken name
 *   emoji   — the face (a single, widely-supported emoji)
 *   say     — a POOL of catchphrases; one is picked at random each reveal
 *   sound   — a key into SOUNDS below: their synthesized signature sound
 *   voice   — { pitch, rate } tuning for the narrator on this friend
 *   bounce  — entrance/idle wiggle style: bounce|float|chug|wobble|pulse
 *   bg      — two-colour gradient (also used for that friend's confetti)
 *
 * Naming note: the "friends" are ORIGINAL, show-inspired nicknames — no
 * third-party characters, names, or art, so it's safe to host publicly. To make
 * a friend instantly recognizable for a particular child, edit FRIENDS below.
 */

import { floatText, pulse, injectJuiceStyles } from '../../core/juice.js';

/**
 * Signature sounds, built only from the shared synth primitives (no audio
 * files). Each is a function of the audio engine so the data stays declarative.
 */
const SOUNDS = {
  cheer:   (a) => a.cheer(),
  sparkle: (a) => a.melody([['C6', 0.09], ['E6', 0.09], ['G6', 0.13]], { type: 'triangle', volume: 0.4 }),
  heroic:  (a) => a.melody([['G4', 0.12], ['C5', 0.12], ['E5', 0.20]], { type: 'square', volume: 0.4 }),
  royal:   (a) => a.melody([['C5', 0.12], ['E5', 0.12], ['G5', 0.12], ['C6', 0.20]], { type: 'triangle', volume: 0.4 }),
  growl:   (a) => a.tone(90,  { duration: 0.34, type: 'sawtooth', volume: 0.4, glide: 0.5 }),
  squeak:  (a) => a.tone(880, { duration: 0.12, type: 'square', volume: 0.3, glide: 2.0 }),
  ribbit:  (a) => a.tone(170, { duration: 0.16, type: 'sawtooth', volume: 0.4, glide: 1.7 }),
  beep:    (a) => a.melody([['E5', 0.08], ['B5', 0.10]], { type: 'square', volume: 0.35 }),
  trumpet: (a) => a.tone(160, { duration: 0.42, type: 'sawtooth', volume: 0.4, glide: 1.6 }),
  pop2:    (a) => a.pop({ pitch: 1.3 }),
  buzz:    (a) => a.tone(210, { duration: 0.30, type: 'sawtooth', volume: 0.28, glide: 1.06 }),
  moo:     (a) => a.tone(150, { duration: 0.42, type: 'sine', volume: 0.45, glide: 0.7 }),
  chirp:   (a) => a.melody([['E6', 0.07], ['G6', 0.07], ['E6', 0.07]], { type: 'sine', volume: 0.35 }),
  baa:     (a) => a.tone(330, { duration: 0.30, type: 'triangle', volume: 0.4, glide: 0.85 }),
  honk:    (a) => a.tone(300, { duration: 0.18, type: 'square', volume: 0.4 }),
  woof:    (a) => { a.tone(280, { duration: 0.1, type: 'square', volume: 0.4, glide: 0.7 });
                   a.tone(240, { duration: 0.1, type: 'square', volume: 0.4, glide: 0.7, when: 0.13 }); },
  splash:  (a) => a.swoosh({ pitch: 0.8 }),
  zoom:    (a) => a.tone(180, { duration: 0.40, type: 'sawtooth', volume: 0.32, glide: 5 }),
  siren:   (a) => a.melody([['A4', 0.18], ['E4', 0.18], ['A4', 0.18]], { type: 'sine', volume: 0.4 }),
  chug:    (a) => a.melody([['C3', 0.10], ['C3', 0.10], ['G3', 0.14]], { type: 'sine', volume: 0.5 }),
  turtle:  (a) => a.tone(140, { duration: 0.50, type: 'sine', volume: 0.35, glide: 1.1 }),
};

// A few short surprise phrases the narrator leads with, so the same friend
// doesn't always say the exact same opener.
const REVEAL_PHRASES = ['Peekaboo!', 'Boo!', 'Hello!', 'Surprise!', 'Look who!', 'Peek-a-boo!'];

const FRIENDS = [
  // ── The original hero/pet crew ───────────────────────────────────────────
  { name: 'Web Hero',   emoji: '🕷️', say: ['Thwip!', 'Web away!', 'Up high!'],          sound: 'heroic',  voice: { pitch: 1.0 }, bounce: 'bounce', bg: ['#e53935', '#1a2a6c'] },
  { name: 'Bat Hero',   emoji: '🦇', say: ['To the cave!', 'Swoosh!', 'Night flight!'],  sound: 'heroic',  voice: { pitch: 0.8 }, bounce: 'float',  bg: ['#37474f', '#ffca28'] },
  { name: 'Pink Piggy', emoji: '🐷', say: ['Oink oink!', 'Wee wee!', 'Snuffle!'],        sound: 'squeak',  voice: { pitch: 1.4 }, bounce: 'bounce', bg: ['#ff8fb1', '#ffd1e3'] },
  { name: 'Blue Pup',   emoji: '🐶', say: ['Woof woof!', 'Bark bark!', 'Wuff!'],         sound: 'woof',    voice: { pitch: 1.3 }, bounce: 'bounce', bg: ['#2196f3', '#7ec8ff'] },
  { name: 'Star Mouse', emoji: '🐭', say: ['Squeak!', 'Ha ha!', 'Cheese please!'],       sound: 'squeak',  voice: { pitch: 1.6 }, bounce: 'bounce', bg: ['#e53935', '#222831'] },
  { name: 'Princess',   emoji: '👸', say: ['Hooray!', 'Twirl!', 'La la la!'],            sound: 'royal',   voice: { pitch: 1.5 }, bounce: 'float',  bg: ['#9b5de5', '#7ec8ff'] },
  { name: 'Dino',       emoji: '🦖', say: ['Roar!', 'Stomp stomp!', 'Rawr!'],            sound: 'growl',   voice: { pitch: 0.7 }, bounce: 'bounce', bg: ['#3fc25b', '#1b5e20'] },
  { name: 'Unicorn',    emoji: '🦄', say: ['Sparkle!', 'Magic!', 'Neigh!'],              sound: 'sparkle', voice: { pitch: 1.5 }, bounce: 'float',  bg: ['#f783ac', '#b197fc'] },
  { name: 'Robot',      emoji: '🤖', say: ['Beep boop!', 'Whirr!', 'Bleep bloop!'],      sound: 'beep',    voice: { pitch: 1.0, rate: 1.05 }, bounce: 'chug', bg: ['#41ead4', '#2b6777'] },
  { name: 'Super Hero', emoji: '🦸', say: ['Up, up, away!', 'Zoom!', 'To the sky!'],     sound: 'heroic',  voice: { pitch: 1.1 }, bounce: 'float',  bg: ['#ffd43b', '#ff922b'] },
  { name: 'Lion King',  emoji: '🦁', say: ['Roar!', 'Grrr!', 'Big roar!'],              sound: 'growl',   voice: { pitch: 0.8 }, bounce: 'bounce', bg: ['#ffba08', '#bb6b00'] },
  { name: 'Froggy',     emoji: '🐸', say: ['Ribbit!', 'Hop hop!', 'Croak!'],            sound: 'ribbit',  voice: { pitch: 1.2 }, bounce: 'pulse',  bg: ['#74c69d', '#1b4332'] },

  // ── Wild animals ─────────────────────────────────────────────────────────
  { name: 'Big Ellie',    emoji: '🐘', say: ['Toot toot!', 'Stomp!', 'Splash!'],            sound: 'trumpet', voice: { pitch: 0.7 }, bounce: 'bounce', bg: ['#b0aab0', '#6d7b8d'] },
  { name: 'Tall Giraffe', emoji: '🦒', say: ['Munch munch!', 'Way up high!', 'Hello down there!'], sound: 'sparkle', voice: { pitch: 1.0 }, bounce: 'float', bg: ['#ffb347', '#a0522d'] },
  { name: 'Panda Munch',  emoji: '🐼', say: ['Nom nom!', 'Crunch!', 'Bamboo!'],             sound: 'pop2',    voice: { pitch: 1.2 }, bounce: 'bounce', bg: ['#2c2c2c', '#f5f0e8'] },
  { name: 'Foxy',         emoji: '🦊', say: ['Yip yip!', 'Sneaky!', 'Hee hee!'],            sound: 'squeak',  voice: { pitch: 1.3 }, bounce: 'bounce', bg: ['#e8651a', '#ffd166'] },
  { name: 'Flutter',      emoji: '🦋', say: ['Flutter by!', 'Fly fly!', 'So pretty!'],      sound: 'sparkle', voice: { pitch: 1.6 }, bounce: 'float',  bg: ['#9b59b6', '#f8c8d4'] },
  { name: 'Koala Hug',    emoji: '🐨', say: ['Cuddle!', 'Squeeze!', 'Sleepy!'],            sound: 'squeak',  voice: { pitch: 1.1 }, bounce: 'pulse',  bg: ['#7ba7bc', '#5c7a8a'] },
  { name: 'Buzzy Bee',    emoji: '🐝', say: ['Bzzz!', 'Buzz buzz!', 'Honey!'],             sound: 'buzz',    voice: { pitch: 1.5 }, bounce: 'float',  bg: ['#ffd000', '#3a2d00'] },

  // ── Farm friends ─────────────────────────────────────────────────────────
  { name: 'Moo Cow',     emoji: '🐮', say: ['Moo moo!', 'Mooooo!', 'Munch!'],             sound: 'moo',     voice: { pitch: 0.9 }, bounce: 'bounce', bg: ['#f5deb3', '#7b4f2a'] },
  { name: 'Clucky Hen',  emoji: '🐔', say: ['Cluck cluck!', 'Bawk!', 'Peck peck!'],        sound: 'chirp',   voice: { pitch: 1.4 }, bounce: 'chug',   bg: ['#ffd700', '#ff6b35'] },
  { name: 'Woolly Lamb', emoji: '🐑', say: ['Baa baa!', 'Soft wool!', 'Maa!'],            sound: 'baa',     voice: { pitch: 1.2 }, bounce: 'bounce', bg: ['#e8e8f0', '#87ceeb'] },
  { name: 'Polly',       emoji: '🦜', say: ['Hello hello!', 'Squawk!', 'Pretty bird!'],    sound: 'chirp',   voice: { pitch: 1.5 }, bounce: 'float',  bg: ['#ff4500', '#28b463'] },
  { name: 'Waddle Pete', emoji: '🐧', say: ['Waddle waddle!', 'Slide!', 'Brr!'],          sound: 'honk',    voice: { pitch: 1.2 }, bounce: 'chug',   bg: ['#1c2952', '#87ceeb'] },

  // ── Sea friends ──────────────────────────────────────────────────────────
  { name: 'Octo',        emoji: '🐙', say: ['Wiggle wiggle!', 'Eight arms!', 'Glub!'],     sound: 'splash',  voice: { pitch: 1.3 }, bounce: 'wobble', bg: ['#9b59b6', '#ff79a8'] },
  { name: 'Crabby',      emoji: '🦀', say: ['Snip snap!', 'Pinch!', 'Sideways!'],          sound: 'pop2',    voice: { pitch: 1.1 }, bounce: 'chug',   bg: ['#dc143c', '#ff8c00'] },
  { name: 'Flipper',     emoji: '🐬', say: ['Eee eee!', 'Splash!', 'Flip!'],              sound: 'sparkle', voice: { pitch: 1.6 }, bounce: 'wobble', bg: ['#1a6bb5', '#40e0d0'] },
  { name: 'Stripey',     emoji: '🐠', say: ['Blub blub!', 'Bubbles!', 'Swish!'],           sound: 'splash',  voice: { pitch: 1.4 }, bounce: 'wobble', bg: ['#ff6b35', '#ffd166'] },
  { name: 'Slow Turtle', emoji: '🐢', say: ['Slow and steady!', 'Hello!', 'Tuck in!'],     sound: 'turtle',  voice: { pitch: 0.9 }, bounce: 'pulse',  bg: ['#74c69d', '#2d6a4f'] },

  // ── Things that go ───────────────────────────────────────────────────────
  { name: 'Choo Train',  emoji: '🚂', say: ['Choo choo!', 'Chugga chugga!', 'All aboard!'], sound: 'chug',   voice: { pitch: 1.0 }, bounce: 'chug',   bg: ['#cc2200', '#ffd700'] },
  { name: 'Zoom Rocket', emoji: '🚀', say: ['Blast off!', 'Zoom!', 'To the stars!'],       sound: 'zoom',    voice: { pitch: 1.0 }, bounce: 'float',  bg: ['#1a1a3e', '#ff6b35'] },
  { name: 'Fire Truck',  emoji: '🚒', say: ['Wee woo!', 'Ding ding!', 'Here I come!'],      sound: 'siren',   voice: { pitch: 1.0 }, bounce: 'chug',   bg: ['#ff3300', '#ffaa00'] },
  { name: 'Whirly Bird', emoji: '🚁', say: ['Whirr whirr!', 'Up we go!', 'Spin spin!'],     sound: 'buzz',    voice: { pitch: 1.0 }, bounce: 'float',  bg: ['#2b5baa', '#b8d4f0'] },

  // ── Sky & treats ─────────────────────────────────────────────────────────
  { name: 'Rainbow',     emoji: '🌈', say: ['So pretty!', 'Colours!', 'Over the sky!'],     sound: 'sparkle', voice: { pitch: 1.4 }, bounce: 'float',  bg: ['#ff4560', '#7b2fbe'] },
  { name: 'Sunny',       emoji: '🌞', say: ['Shine shine!', 'Good morning!', 'So warm!'],   sound: 'sparkle', voice: { pitch: 1.4 }, bounce: 'pulse',  bg: ['#ffd000', '#ff8c00'] },
  { name: 'Icy Swirl',   emoji: '🍦', say: ['Yummy yummy!', 'So sweet!', 'Lick lick!'],     sound: 'pop2',    voice: { pitch: 1.5 }, bounce: 'pulse',  bg: ['#ffb6c1', '#e8d5ff'] },
];

const DOOR_COUNT = 6; // 2×3 / 3×2 — a comfortable number of big targets.
const IDLE_MS = 5000; // after this long with no tap, a closed window "knocks".

export default {
  id: 'peekaboo',
  title: 'Peekaboo!',
  emoji: '🙈',
  blurb: 'Open the curtains — who is hiding?',
  tags: ['cause-effect', 'words', 'youngest'],

  mount(root, ctx) {
    const timers = new Set();
    let celebrating = false;
    let idleTimer = null;

    root.innerHTML = `
      <div class="pk">
        <header>
          <p class="big-prompt" id="pk-prompt">Who is there?</p>
          <span class="pk-stars" aria-hidden="true">${'<span>★</span>'.repeat(DOOR_COUNT)}</span>
          <button class="pk-shuffle" id="pk-shuffle" title="New friends">🔀 New friends</button>
        </header>
        <div class="pk-grid" id="pk-grid"></div>
      </div>`;

    injectStyles();
    injectJuiceStyles(); // floatText needs the shared juice styles
    const promptEl = root.querySelector('#pk-prompt');
    const gridEl = root.querySelector('#pk-grid');
    const shuffleEl = root.querySelector('#pk-shuffle');
    const stars = root.querySelector('.pk-stars').children;

    function later(callback, delay) {
      const timer = setTimeout(() => {
        timers.delete(timer);
        callback();
      }, delay);
      timers.add(timer);
    }

    function resetTimers() {
      timers.forEach(clearTimeout);
      timers.clear();
      clearTimeout(idleTimer);
    }

    // ── Idle "knock knock" — re-invite a wandering toddler without nagging.
    // No speech (speechSynthesis would cancel an in-progress reveal), just a
    // soft two-knock and a little door shudder. One timer, reset on any tap.
    function scheduleIdle() {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(idleKnock, IDLE_MS);
    }
    function idleKnock() {
      const closed = [...gridEl.querySelectorAll('.pk-door:not(.is-open)')];
      if (closed.length) {
        const door = ctx.pick(closed);
        door.classList.add('pk-knocking');
        ctx.audio.pop({ pitch: 0.6 });
        later(() => ctx.audio.pop({ pitch: 0.6 }), 200);
        later(() => door.classList.remove('pk-knocking'), 700);
      }
      scheduleIdle();
    }

    // Build (or rebuild) the grid with a fresh random cast of friends.
    function deal() {
      resetTimers();
      celebrating = false;
      for (const star of stars) star.classList.remove('lit');
      const cast = ctx.shuffle(FRIENDS).slice(0, DOOR_COUNT);
      gridEl.innerHTML = '';
      cast.forEach((friend, i) => {
        const door = makeDoor(friend, i);
        // Cascade the cast in (suppressed under prefers-reduced-motion).
        door.style.setProperty('--delay', `${i * 65}ms`);
        gridEl.appendChild(door);
      });
      scheduleIdle();
    }

    function makeDoor(friend, i) {
      const door = document.createElement('button');
      door.className = 'pk-door';
      door.setAttribute('aria-label', `Curtain ${i + 1}. Tap to open.`);
      door.innerHTML = `
        <span class="pk-stage" style="background:linear-gradient(160deg, ${friend.bg[0]}, ${friend.bg[1]})">
          <span class="pk-emoji pk-emoji--${friend.bounce || 'bounce'}">${friend.emoji}</span>
        </span>
        <span class="pk-curtain pk-curtain--l"></span>
        <span class="pk-curtain pk-curtain--r"></span>
        <span class="pk-eyes"></span>
        <span class="pk-valance">★</span>`;
      door.addEventListener('click', () => {
        if (celebrating) return;
        const visible = door.classList.toggle('is-open');
        stars[i].classList.toggle('lit', visible);
        if (visible) open(door, friend);
        else close(door, i);
      });
      return door;
    }

    function open(door, friend) {
      door.setAttribute('aria-label', `${friend.name}. Tap to hide.`);

      // Signature sound, then ONE narration (chaining speak() would cancel it).
      (SOUNDS[friend.sound] || SOUNDS.cheer)(ctx.audio);
      const phrase = ctx.pick(REVEAL_PHRASES);
      const say = Array.isArray(friend.say) ? ctx.pick(friend.say) : friend.say;
      ctx.speak(`${phrase} It's the ${friend.name}! ${say}`, friend.voice || {});

      promptEl.textContent = `${friend.name}!`;
      pulse(promptEl, 'pk-stamp');

      // Confetti in this friend's own colours, from the window centre.
      const r = door.getBoundingClientRect();
      ctx.confetti(r.left + r.width / 2, r.top + r.height / 2, { colors: friend.bg });

      // The catchphrase floats up over the window — the friend "speaks" visually.
      const g = gridEl.getBoundingClientRect();
      floatText(gridEl, r.left + r.width / 2 - g.left, r.top + r.height * 0.32 - g.top, say,
        { color: '#fff', big: true });

      ctx.award?.(); // every reveal is a sticker milestone

      // Everyone's out? Throw a little party, then deal a fresh cast.
      if (gridEl.querySelectorAll('.pk-door.is-open').length === DOOR_COUNT) {
        party();
      } else {
        scheduleIdle();
      }
    }

    function close(door, i) {
      door.setAttribute('aria-label', `Curtain ${i + 1}. Tap to open.`);
      promptEl.textContent = 'Who is there?';
      ctx.audio.pop({ pitch: 0.8 });
      ctx.speak('Bye bye!', { pitch: 1.4 });
      scheduleIdle();
    }

    // All six open: cascade confetti across every window, a rising finale
    // jingle, a gentle grid shake, then a fresh cast.
    function party() {
      celebrating = true;
      clearTimeout(idleTimer);
      promptEl.textContent = 'Hooray!';
      pulse(promptEl, 'pk-stamp');
      pulse(gridEl, 'pk-party');
      ctx.audio.melody(
        [['C5', 0.10], ['E5', 0.10], ['G5', 0.10], ['C6', 0.12], ['E6', 0.16], ['G6', 0.26]],
        { type: 'triangle' });

      const doors = [...gridEl.querySelectorAll('.pk-door')];
      doors.forEach((d, i) => {
        later(() => {
          const rr = d.getBoundingClientRect();
          ctx.confetti(rr.left + rr.width / 2, rr.top + rr.height / 2, { count: 22 });
        }, i * 70);
      });

      later(() => {
        ctx.audio.cheer();
        ctx.speak('Yay! Here come new friends!');
        promptEl.textContent = 'Who is there?';
        deal();
      }, 1900);
    }

    shuffleEl.addEventListener('click', () => {
      ctx.audio.swoosh?.();
      ctx.audio.pop({ pitch: 1.2 });
      const rs = shuffleEl.getBoundingClientRect();
      ctx.confetti(rs.left + rs.width / 2, rs.top + rs.height / 2,
        { count: 16, colors: ['#ffd166', '#ff6b9d', '#41ead4'] });
      pulse(shuffleEl, 'pk-jiggle');
      promptEl.textContent = 'Who is there?';
      deal();
    });

    deal();
    return resetTimers;
  },
};

function injectStyles() {
  if (document.getElementById('peekaboo-styles')) return;
  const css = document.createElement('style');
  css.id = 'peekaboo-styles';
  css.textContent = `
    .pk { height:100%; display:flex; flex-direction:column; align-items:center;
      justify-content:center; gap:clamp(10px,2vh,22px); padding:clamp(10px,2.5vmin,24px); overflow:hidden; }
    .pk header { display:flex; align-items:center; justify-content:space-between;
      width:100%; max-width:860px; gap:6px; }
    .pk .big-prompt { text-align:left; padding:0; margin:0; line-height:1.05; font-size:clamp(1rem,3.8vw,2rem); }
    .pk-stars { display:flex; gap:2px; color:#9eafc4; font-size:clamp(1.3rem,3.8vw,2rem); }
    .pk-stars .lit { color:#ffce34; text-shadow:0 2px #e5960f; }
    .pk-shuffle { padding:6px clamp(8px,2vw,20px); min-height:44px; border:none; border-radius:999px;
      background:#ffdc62; color:#293b60; flex-shrink:0; box-shadow:0 4px #e79928;
      font-family:var(--font); font-size:clamp(.88rem,3vw,1.1rem); font-weight:800; cursor:pointer; }
    .pk-shuffle:hover { transform:scale(1.05); } .pk-shuffle:active { transform:scale(0.95); }
    .pk-shuffle.pk-jiggle { animation:pk-jiggle .4s ease; }

    .pk-grid { position:relative; display:grid; grid-template-columns:repeat(3,1fr);
      grid-template-rows:repeat(2,1fr); gap:clamp(10px,2vmin,20px);
      flex:1; min-height:0; max-height:min(60vw,530px); width:min(100%,860px); }
    .pk-grid.pk-party { animation:pk-party .5s ease; }
    @media (max-width:600px) and (orientation:portrait) {
      .pk-grid { grid-template-columns:repeat(2,1fr); grid-template-rows:repeat(3,1fr); max-height:145vw; }
      .pk header { flex-wrap:wrap; }
      .pk-stars { order:1; width:100%; justify-content:center; }
    }

    .pk-door { --cloth:#fa4967; position:relative; border:4px solid #fff; border-radius:14% / 16%;
      overflow:hidden; cursor:pointer; background:#151e3d; container-type:size;
      padding:0; box-shadow:0 5px 0 #34659432,0 8px 14px #28437422;
      animation:pk-deal .42s cubic-bezier(.34,1.56,.64,1) var(--delay) backwards; }
    .pk-door:nth-child(2) { --cloth:#3eaafa; }
    .pk-door:nth-child(3) { --cloth:#fa932b; }
    .pk-door:nth-child(4) { --cloth:#12bf9a; }
    .pk-door:nth-child(5) { --cloth:#ed62ad; }
    .pk-door:nth-child(6) { --cloth:#797af2; }
    .pk-door:active { transform:scale(0.97); }
    .pk-door { transition:transform .12s ease; }
    .pk-door.pk-knocking { animation:pk-knock .22s ease 2; }

    .pk-stage { position:absolute; inset:0; display:grid; place-items:center; padding-top:10cqh; }
    .pk-stage::before { content:''; position:absolute; inset:0;
      background:radial-gradient(circle,#ffffffa1,transparent 70%),
        repeating-conic-gradient(#ffffff26 0 12deg,transparent 12deg 24deg); }
    /* A camera-flash "ta-da" as the curtains part. */
    .pk-stage::after { content:''; position:absolute; inset:0; background:#fff; opacity:0; pointer-events:none; }
    .pk-door.is-open .pk-stage::after { animation:pk-flash .3s ease-out; }

    .pk-emoji { font-size:56cqmin; line-height:1; transform:scale(0);
      transition:transform .35s cubic-bezier(.34,1.56,.64,1); }
    .pk-door.is-open .pk-emoji { transform:scale(1); }
    /* Per-friend idle wiggle, starting after the entrance pop settles (.35s). */
    .pk-door.is-open .pk-emoji--bounce { animation:pk-bounce 1.4s ease-in-out .35s infinite; }
    .pk-door.is-open .pk-emoji--float  { animation:pk-float 2.4s ease-in-out .35s infinite; }
    .pk-door.is-open .pk-emoji--chug   { animation:pk-chug .9s steps(4,end) .35s infinite; }
    .pk-door.is-open .pk-emoji--wobble { animation:pk-wobble 1.6s ease-in-out .35s infinite; }
    .pk-door.is-open .pk-emoji--pulse  { animation:pk-pulse 1.2s ease-in-out .35s infinite; }

    /* Three folds per panel with gold edging and a scalloped top. */
    .pk-curtain, .pk-valance { position:absolute; background:
      repeating-linear-gradient(90deg,#2e153a40,transparent 3%,#ffffff42 6%,transparent 15%,#2e153a48 33.333%),
      var(--cloth); }
    .pk-curtain { top:0; bottom:0; width:50%; transition:transform .42s cubic-bezier(.7,0,.3,1);
      box-shadow:inset 0 -4cqh #ffce58,inset 0 -5cqh #d47d2d,inset 0 30cqh 16cqh -13cqh #45123438; }
    .pk-curtain--l { left:0; }
    .pk-curtain--r { right:0; }
    .pk-door.is-open .pk-curtain--l { transform:translateX(-90%); }
    .pk-door.is-open .pk-curtain--r { transform:translateX(90%); }
    .pk-valance { top:-11%; left:0; right:0; height:32%; border-radius:0 0 50% 50%;
      border-bottom:2cqh solid #ffdf78; box-shadow:0 3cqh 4cqh #31103042;
      font-size:16cqmin; color:#ffe580; text-shadow:0 1cqh #cc6f2a; padding-top:12cqh;
      line-height:1; }
    .pk-eyes { position:absolute; inset:36% 24% 23%; display:flex; justify-content:center;
      align-items:center; gap:1cqmin; }
    .pk-eyes::before, .pk-eyes::after { content:''; width:20cqmin; height:26cqmin;
      border-radius:50%; box-shadow:0 2cqh #22153744;
      background:radial-gradient(circle at 54% 46%,white 0 9%,transparent 10%),
        radial-gradient(ellipse at 62% 59%,#202445 0 36%,white 38%); }
    .pk-door:nth-child(even) .pk-eyes { scale:-1 1; }
    .pk-door.is-open .pk-eyes { display:none; }
    .pk-door:not(.is-open) .pk-eyes { animation:pk-peek 2.4s var(--delay) ease-in-out infinite; }
    .pk-grid .juice-float { font-size:clamp(1rem,3.5vw,2rem); max-width:45%;
      text-align:center; white-space:normal; line-height:1.05; }
    /* Hover-peek (mouse only): the curtains crack and a sliver of the friend
       shows through the gap — curiosity before commitment. Touch-tap never
       triggers :hover here, so no mobile flicker. */
    @media (hover: hover) {
      .pk-door:hover:not(:active) { transform:translateY(-4px) scale(1.03); }
      .pk-door:not(.is-open):hover .pk-curtain--l { transform:translateX(-12%); }
      .pk-door:not(.is-open):hover .pk-curtain--r { transform:translateX(12%); }
      .pk-door:not(.is-open):hover .pk-emoji { transform:scale(.58); }
      .pk-door:hover .pk-eyes { opacity:0; }
    }

    @keyframes pk-bounce { 0%,100% { transform:scale(1) translateY(0); } 50% { transform:scale(1.06) translateY(-6px); } }
    @keyframes pk-float  { 0%,100% { transform:scale(1) translateY(0) rotate(-3deg); } 50% { transform:scale(1.04) translateY(-10px) rotate(3deg); } }
    @keyframes pk-chug   { 0% { transform:scale(1) translateX(-5px); } 100% { transform:scale(1) translateX(5px); } }
    @keyframes pk-wobble { 0%,100% { transform:scale(1) rotate(-9deg); } 50% { transform:scale(1.05) rotate(9deg); } }
    @keyframes pk-pulse  { 0%,100% { transform:scale(1); } 50% { transform:scale(1.12); } }
    @keyframes pk-peek   { 0%,90%,100% { transform:translateY(0) rotate(0); } 45% { transform:translateY(-3px) rotate(-6deg); } }
    @keyframes pk-deal   { from { opacity:0; transform:scale(.6) translateY(18px); } to { opacity:1; transform:none; } }
    @keyframes pk-flash  { 0% { opacity:0; } 35% { opacity:.55; } 100% { opacity:0; } }
    @keyframes pk-stamp  { 0% { transform:scale(1.25); } 100% { transform:scale(1); } }
    @keyframes pk-jiggle { 0%,100% { transform:scale(1) rotate(0); } 30% { transform:scale(1.08) rotate(-5deg); } 60% { transform:scale(1.08) rotate(5deg); } }
    @keyframes pk-knock  { 0%,100% { transform:translateX(0); } 25% { transform:translateX(-5px); } 75% { transform:translateX(5px); } }
    @keyframes pk-party  { 0%,100% { transform:translate(0,0); } 20% { transform:translate(-6px,3px); } 40% { transform:translate(6px,-3px); } 60% { transform:translate(-4px,-2px); } 80% { transform:translate(4px,2px); } }

    @media (prefers-reduced-motion: reduce) {
      .pk-emoji, .pk-eyes, .pk-curtain, .pk-door, .pk-grid, .pk-stage::after,
      .pk-shuffle, .pk .big-prompt { transition:none !important; animation:none !important; }
    }
  `;
  document.head.appendChild(css);
}
