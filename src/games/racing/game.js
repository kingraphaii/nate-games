import { advance, createRace, FINISH, performAction, place, STAR_COUNT, steer, UNLOCK_AT, unlockedCount } from './race.js';
import { CUPS, readCup, finishLeg, nextLeg } from './cups.js';
import { stickerState } from '../../core/stickers.js';
import { art, CARS, makeTrack, TRACKS } from './track.js';

const image = name => `<img src="${art(name)}" alt="">`;
const arrow = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 24h34M22 9 7 24l15 15" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ACTIONS = {
  jump: ['Jump!', 'Click to jump!'],
  left: ['Left!', 'Click to turn left!'],
  right: ['Right!', 'Click to turn right!'],
  turbo: ['Turbo!', 'Click for turbo speed!'],
  magnet: ['Magnet!', 'Click for a star magnet!'],
};
const PLACES = ['1st', '2nd', '3rd'];
const lock = '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M4 12V8a6 6 0 1 1 12 0v4" fill="none" stroke="white" stroke-width="3"/><rect y="10" width="20" height="14" rx="4" fill="#ffdb4a"/><circle cx="10" cy="17" r="2.5" fill="#774b11"/></svg>';

export default {
  id: 'racing',
  title: 'Star Racers',
  emoji: '🏎️',
  blurb: 'Click to jump, turn and zoom!',
  tags: ['racing', 'mouse', 'keyboard'],

  mount(root, ctx) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Each completed race already earns one sticker milestone, including earlier races.
    const finishes = () => stickerState().counts.racing || 0;
    let available = unlockedCount(finishes());
    let prize;
    const saved = ctx.settings.get('car');
    let color = CARS.slice(0, available).includes(saved) ? saved : CARS[0];
    const savedTrack = ctx.settings.get('track');
    let course = TRACKS.find(t => t.id === savedTrack) || TRACKS[0];
    const getCup = cup => readCup(ctx.settings.get('cup:' + cup.id));
    let cup, standings;
    let frame, last, race, track, countdown, phase, showroom;
    const $ = selector => root.querySelector(selector);
    root.innerHTML = `
      <div class="rally">
        <div class="r-garage">
          <div class="r-stage" aria-hidden="true">${image(color + '-front')}</div>
          <section class="r-picker">
            <h3>Pick your car!</h3>
            <div class="r-cars" role="group" aria-label="Car">
              ${CARS.map(c => `<button data-car="${c}" aria-label="${c} car">${image(c + '-front')}<span></span></button>`).join('')}
            </div>
          </section>
          <section class="r-courses">
            <h3>Pick a track!</h3>
            <div class="r-tracks" role="group" aria-label="Track">
              ${TRACKS.map(t => `<button data-track="${t.id}">${image(t.id)}<span>${t.title}</span></button>`).join('')}
            </div>
          </section>
          <div class="r-modes" role="group" aria-label="Single race or championship">
            <button class="r-go r-start">${image('flag')} Race!</button>
            ${CUPS.map(c => `<button data-cup="${c.id}">${image('cup')}<span>${c.title}<small></small></span></button>`).join('')}
          </div>
        </div>
        <canvas class="r-road" aria-label="The car drives itself. Click the yellow button to jump, turn or boost. Arrow keys steer."></canvas>
        <div class="r-hud">
          <div class="r-score">${image('star')}<span></span></div>
          <div class="r-progress" role="progressbar" aria-label="Race distance" aria-valuemin="0" aria-valuemax="100">
            <div></div>${image('flag')}
          </div>
          <div class="r-leg" hidden></div>
          <span class="r-place"></span>
          <button class="r-pause" aria-label="Pause"><i></i><i></i></button>
        </div>
        <button class="r-left r-turn" aria-label="Steer left">${arrow}</button>
        <button class="r-right r-turn" aria-label="Steer right">${arrow}</button>
        <div class="r-effect" role="status"></div>
        <div class="r-prompt" role="status"></div>
        <div class="r-action" hidden>
          <button class="r-go r-do">
            <span class="r-sign">
              ${arrow}
              <svg class="r-magnet" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="none" stroke="white" stroke-width="11" d="M11 5v20a13 13 0 0 0 26 0V5"/>
                <path fill="none" stroke="#ff3456" stroke-width="9" d="M11 14v11a13 13 0 0 0 26 0V14"/>
              </svg>
              <svg class="r-bolt" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#fff27c" stroke="white" stroke-width="3" stroke-linejoin="round" d="M23 4h15L27 20h12L14 45l6-19H9Z"/>
              </svg>
            </span>
            <span class="r-call"></span>
            <svg class="r-hand" viewBox="0 0 74 82" aria-hidden="true">
              <path fill="white" stroke="#153779" stroke-width="5" stroke-linejoin="round"
                d="M22 45V10a6 6 0 0 1 12 0v23c0-9 13-9 13 1 1-7 12-6 12 3 4-5 11-2 11 6 0 15-5 24-9 33H28L6 49c-6-9 4-17 16-4Z"/>
              <path stroke="#c6dff6" stroke-width="4" stroke-linecap="round" d="M34 34v10m13-9v9m12-6v7"/>
            </svg>
          </button>
        </div>
        <div class="r-overlay">
          <div class="r-result">
            ${image('cup')}
            <h3></h3>
            <div class="r-result-score"></div>
            <div class="r-options">
              <button class="r-change">Garage</button>
              <button class="r-go r-again"></button>
              <button class="r-next">Next track</button>
            </div>
          </div>
        </div>
      </div>`;

    const canvas = $('.r-road');
    const progress = $('.r-progress');
    const score = $('.r-score span');
    const position = $('.r-place');
    const effect = $('.r-effect');
    const trophy = $('.r-result > img');
    const prompt = $('.r-prompt');
    const garage = $('.r-garage');
    const stage = $('.r-stage');
    const action = $('.r-action');
    const trigger = $('.r-do');
    const overlay = $('.r-overlay');
    const again = $('.r-again');

    function select() {
      const count = finishes();
      for (const c of CUPS) {
        const entry = getCup(c);
        const leg = nextLeg(entry.scores);
        const badge = garage.querySelector(`[data-cup="${c.id}"] small`);
        badge.textContent = leg > 1 ? `Race ${leg} of 3` : entry.best ? `Best ${entry.best} / 9` : '3 races';
      }
      garage.style.setProperty('--sky', `url("${new URL(art(course.id), document.baseURI)}")`);
      stage.querySelector('img').src = art(color + '-front');
      showroom?.select(color);
      for (const button of garage.querySelectorAll('button[data-car]')) {
        const index = CARS.indexOf(button.dataset.car);
        const locked = index >= available;
        const left = UNLOCK_AT[index - 3] - count;
        const hint = locked ? `Finish ${left} more ${left === 1 ? 'race' : 'races'}` : '';
        button.setAttribute('aria-pressed', button.dataset.car === color);
        button.setAttribute('aria-disabled', locked);
        button.setAttribute('aria-label', button.dataset.car + ' car' + (locked ? '. ' + hint : ''));
        button.title = hint;
        button.querySelector('span').innerHTML = locked ? lock + left + image('flag') : '';
      }
      for (const button of garage.querySelectorAll('button[data-track]')) {
        button.setAttribute('aria-pressed', button.dataset.track === course.id);
      }
    }
    garage.onclick = e => {
      const button = e.target.closest('button');
      if (!button) return;
      ctx.audio.unlock();
      ctx.audio.pop();
      if (button.dataset.car) {
        if (button.getAttribute('aria-disabled') === 'true') {
          ctx.speak(button.title + ' to get this car!');
          return;
        }
        color = button.dataset.car;
        ctx.settings.set('car', color);
      } else if (button.dataset.track) {
        course = TRACKS.find(t => t.id === button.dataset.track);
        ctx.settings.set('track', course.id);
      } else {
        cup = CUPS.find(c => c.id === button.dataset.cup);
        if (cup) standings = getCup(cup);
        start();
        return;
      }
      select();
    };

    function closeShowroom() {
      showroom?.dispose();
      showroom = null;
    }
    function showPhase(next) {
      phase = next;
      garage.hidden = next !== 'garage';
      if (garage.hidden) closeShowroom();
      else if (!calm && window.WebGL2RenderingContext) {
        import('./showroom.js').then(({ openShowroom }) => {
          if (phase !== 'garage' || showroom) return;
          showroom = openShowroom(stage, closeShowroom);
          showroom?.select(color);
        }).catch(closeShowroom);
      }
      action.hidden = next !== 'race' || !race?.action;
      overlay.hidden = next !== 'paused' && next !== 'finish';
      canvas.hidden = next === 'garage';
      $('.r-next').hidden = next !== 'finish' || !!cup;
      for (const el of root.querySelectorAll('.r-turn, .r-hud, .r-prompt, .r-effect')) el.hidden = next !== 'race';
    }
    function updateHud() {
      const percent = Math.round(100 * race.distance / FINISH);
      if (progress.getAttribute('aria-valuenow') !== String(percent)) {
        progress.setAttribute('aria-valuenow', percent);
        progress.firstElementChild.style.width = percent + '%';
      }
      const rank = PLACES[place(race) - 1];
      if (position.textContent !== rank) position.textContent = rank;
    }

    function clearTrack() {
      track?.dispose?.();
      track = null;
    }

    function start() {
      clearTrack();
      $('.r-leg').hidden = !cup;
      if (cup) {
        const leg = nextLeg(standings.scores);
        course = TRACKS.find(t => t.id === cup.tracks[leg - 1]);
        $('.r-leg').textContent = `${cup.title} · ${leg}/3`;
      }
      race = createRace(ctx.shuffle, course.features, { guided: true });
      showPhase('race');
      prize = null;
      effect.textContent = '';
      track = makeTrack(canvas, course, color, calm, $('.r-left'));
      score.textContent = '0';
      updateHud();
      countdown = 2.1;
      prompt.textContent = '3';
      ctx.speak(cup ? `${cup.title}! Race ${nextLeg(standings.scores)}! ${course.title}!` : 'Get ready to race!');
      run();
    }
    function run() {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function waitForClick() {
      const [label, voice] = ACTIONS[race.action];
      action.dataset.action = race.action;
      $('.r-call').textContent = label;
      action.hidden = false;
      trigger.focus({ preventScroll: true });
      ctx.audio.tone(560, { duration: .28, glide: 1.5 });
      ctx.speak(voice);
    }

    trigger.onclick = () => {
      if (phase !== 'race' || !performAction(race)) return;
      action.hidden = true;
      ctx.audio.unlock();
      ctx.audio.swoosh({ pitch: .9, volume: .4 });
      const r = canvas.getBoundingClientRect();
      ctx.confetti(r.left + r.width / 2, r.top + r.height * .36, { count: 20 });
      run();
    };

    function tick(now) {
      const speed = calm ? .75 : race.jump ? .72 : 1;
      const dt = Math.max(0, Math.min(.09, (now - last) / 1000)) * speed;
      last = now;
      if (countdown > -.7) {
        countdown -= dt;
        const text = countdown > 0 ? String(Math.ceil(countdown / .7)) : countdown > -.7 ? 'Go!' : '';
        if (text !== prompt.textContent) {
          prompt.textContent = text;
          if (text) ctx.audio.tone(countdown > 0 ? 390 : 760, { duration: .18, volume: .3 });
          if (text === 'Go!') ctx.audio.tone(75, { type: 'triangle', glide: 3.5, duration: .8, volume: .28 });
        }
      }
      if (countdown <= 0 && advance(race, dt)) {
        score.textContent = String(race.score);
        const r = score.getBoundingClientRect();
        ctx.confetti(r.left, r.bottom, { count: 10, colors: ['#ffcd20', '#fffa94', '#fff'] });
        ctx.audio.pop({ pitch: 1.45 });
        ctx.audio.swoosh({ pitch: 1.25, volume: .16 });
      }
      if (race.event === 'splash') {
        ctx.audio.swoosh({ pitch: .65, volume: .35 });
      } else if (race.event === 'cone' || race.event === 'ball') {
        ctx.audio.pop({ pitch: race.event === 'cone' ? .72 : 1.8 });
      } else if (race.event) {
        const jump = race.event === 'jump';
        ctx.audio.tone(jump ? 220 : 440, { type: 'sine', glide: jump ? 3 : 2, duration: jump ? .48 : .26, volume: .25 });
        if (race.event === 'turbo') ctx.audio.swoosh({ pitch: .8, volume: .4 });
      }
      const label = race.jump ? 'Jump!' : race.magnet ? '🧲 Star magnet!' : race.turbo ? '⚡ Turbo!' : '';
      if (effect.textContent !== label) effect.textContent = label;
      track.draw(race);
      updateHud();
      if (race.action) waitForClick();
      else if (race.distance >= FINISH) finish();
      else frame = requestAnimationFrame(tick);
    }

    function finish() {
      showPhase('finish');
      const rank = place(race);
      const key = 'best:' + course.id;
      const best = Math.max(race.score, ctx.settings.get(key, 0));
      ctx.settings.set(key, best);
      $('.r-result h3').textContent = rank === 1 ? 'You won!' : 'You did it!';
      $('.r-result-score').innerHTML = `${PLACES[rank - 1]} · ${image('star')} ${race.score} / ${STAR_COUNT}
        <small>${course.title} · Best ${best}</small>`;
      again.textContent = 'Race again';
      ctx.audio.cheer();
      ctx.confetti(innerWidth / 2, innerHeight * .38, { count: 55 });
      ctx.award();
      const count = finishes();
      const next = unlockedCount(count);
      prize = next > available ? CARS[next - 1] : null;
      available = next;
      trophy.src = art(prize ? prize + '-front' : 'cup');
      if (cup) {
        const result = finishLeg(standings, rank, race.rivals.map(car => car.distance));
        standings = result.save;
        ctx.settings.set('cup:' + cup.id, standings);
        const final = result.leg === 3;
        const headline = final ? cup.title : `${cup.title} · ${result.leg}/3`;
        const summary = final ? `Best ${standings.best} / 9` : `${course.title} · +${4 - rank}`;
        if (final) trophy.src = art('cup');
        $('.r-result h3').textContent = headline;
        $('.r-result-score').innerHTML = `${PLACES[result.rank - 1]} · ${result.points} ${result.points === 1 ? 'point' : 'points'}
          <small>${summary}${prize ? ' · New car! ' + image(prize + '-front') : ''}</small>`;
        again.textContent = final ? 'Race again' : 'Next race';
        ctx.speak(final ? `You finished the ${cup.title}! ${result.points} points!` : 'Great race!');
      } else if (prize) {
        $('.r-result h3').textContent = 'New car!';
        again.textContent = 'Try it!';
        ctx.speak('You got a new car!');
      } else if (available < CARS.length) {
        const left = UNLOCK_AT[available - 3] - count;
        $('.r-result-score small').textContent += ' · ' + left + ' 🏁 to unlock';
      }
      select();
      again.focus({ preventScroll: true });
    }

    function pause() {
      if (phase !== 'race') return;
      cancelAnimationFrame(frame);
      showPhase('paused');
      trophy.src = art('cup');
      $('.r-result h3').textContent = 'Paused';
      $('.r-result-score').textContent = cup ? `${cup.title} · ${course.title}` : course.title;
      again.textContent = 'Resume';
      again.focus({ preventScroll: true });
    }
    $('.r-pause').onclick = pause;
    $('.r-next').onclick = () => {
      ctx.audio.unlock();
      course = TRACKS[(TRACKS.indexOf(course) + 1) % TRACKS.length];
      ctx.settings.set('track', course.id);
      select();
      start();
    };
    again.onclick = () => {
      ctx.audio.unlock();
      if (phase === 'paused') {
        showPhase('race');
        track.resize();
        track.draw(race);
        if (race.action) waitForClick();
        else run();
      } else {
        if (prize && !cup) {
          color = prize;
          ctx.settings.set('car', color);
          select();
        }
        start();
      }
    };
    $('.r-change').onclick = () => {
      clearTrack();
      if (cup) {
        cup = null;
        course = TRACKS.find(t => t.id === ctx.settings.get('track')) || TRACKS[0];
        select();
      }
      showPhase('garage');
      $('.r-start').focus({ preventScroll: true });
    };

    function turn(step) {
      if (phase === 'race') steer(race, race.target + step);
    }
    $('.r-left').onclick = () => turn(-1);
    $('.r-right').onclick = () => turn(1);

    function aim(event) {
      if (phase !== 'race' || !event.isPrimary) return;
      const r = canvas.getBoundingClientRect();
      steer(race, track.laneAt(event.clientX - r.left, event.clientY - r.top));
    }
    canvas.onpointerdown = aim;
    function keydown(e) {
      if (phase !== 'race' || e.altKey || e.ctrlKey || e.metaKey) return;
      if (!['ArrowLeft', 'ArrowRight', 'Escape'].includes(e.key)) return;
      if (document.querySelector('.popover:not([hidden])')) return;
      e.preventDefault();
      if (e.repeat) return;
      if (e.key === 'Escape') pause();
      else if (race.action) trigger.click();
      else turn(e.key === 'ArrowLeft' ? -1 : 1);
    }
    function onVisibility() {
      if (document.hidden) pause();
    }

    const observer = new ResizeObserver(() => {
      if (phase !== 'garage') {
        track.resize();
        track.draw(race);
      }
    });
    observer.observe(canvas);
    // Check for an open popover before the shell handles Escape.
    window.addEventListener('keydown', keydown, true);
    document.addEventListener('visibilitychange', onVisibility);
    showPhase('garage');
    select();

    return () => {
      phase = 'exit';
      closeShowroom();
      cancelAnimationFrame(frame);
      clearTrack();
      observer.disconnect();
      window.removeEventListener('keydown', keydown, true);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  },
};
