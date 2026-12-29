import { advance, createRace, FINISH, place, STAR_COUNT, steer, UNLOCK_AT, unlockedCount } from './race.js';
import { CUPS, readCup, finishLeg, nextLeg } from './cups.js';
import { stickerState } from '../../core/stickers.js';
import { art, CARS, makeTrack, TRACKS } from './track.js';

const image = name => `<img src="${art(name)}" alt="">`;
const arrow = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 24h34M22 9 7 24l15 15" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PLACES = ['1st', '2nd', '3rd'];

export default {
  id: 'racing',
  title: 'Star Racers',
  emoji: '🏎️',
  blurb: 'Steer towards the stars to speed up!',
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
    let frame, last, race, track, countdown, phase;
    const $ = selector => root.querySelector(selector);
    root.innerHTML = `
      <div class="rally">
        <div class="r-garage">
          <h3>Pick your car!</h3>
          <div class="r-cars" role="group" aria-label="Car">
            ${CARS.map(c => `<button data-car="${c}" aria-label="${c} car">${image(c + '-front')}<span></span></button>`).join('')}
          </div>
          <div class="r-tracks" role="group" aria-label="Track">
            ${TRACKS.map(t => `<button data-track="${t.id}">${image(t.id)}<span>${t.title}</span></button>`).join('')}
          </div>
          <div class="r-modes" role="group" aria-label="Single race or championship">
            <button class="r-go r-start">${image('flag')} Race!</button>
            ${CUPS.map(c => `<button data-cup="${c.id}">${image('cup')}<span>${c.title}<small></small></span></button>`).join('')}
          </div>
        </div>
        <canvas class="r-road" aria-label="Move the mouse, tap a lane or use the arrow keys to collect stars"></canvas>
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
      for (const button of garage.querySelectorAll('button[data-car]')) {
        const index = CARS.indexOf(button.dataset.car);
        const locked = index >= available;
        const left = UNLOCK_AT[index - 3] - count;
        const hint = locked ? `Finish ${left} more ${left === 1 ? 'race' : 'races'}` : '';
        button.setAttribute('aria-pressed', button.dataset.car === color);
        button.setAttribute('aria-disabled', locked);
        button.setAttribute('aria-label', button.dataset.car + ' car' + (locked ? '. ' + hint : ''));
        button.title = hint;
        button.querySelector('span').textContent = locked ? '🔒 ' + left + ' 🏁' : '';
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

    function showPhase(next) {
      phase = next;
      garage.hidden = next !== 'garage';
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
      showPhase('race');
      prize = null;
      effect.textContent = '';
      race = createRace(ctx.shuffle, course.features);
      track = makeTrack(canvas, course, color, calm, $('.r-left'));
      score.textContent = '0';
      updateHud();
      countdown = 2.1;
      prompt.textContent = '3';
      ctx.speak(cup ? `${cup.title}! Race ${nextLeg(standings.scores)}! ${course.title}!` : 'Move to the stars!');
      run();
    }
    function run() {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function tick(now) {
      const dt = Math.max(0, Math.min(.06, (now - last) / 1000)) * (calm ? .75 : 1);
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
      if (race.distance >= FINISH) finish();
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
        run();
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
    canvas.onpointermove = event => {
      if (phase !== 'race' || !event.isPrimary) return;
      if (event.buttons) return aim(event);
      if (event.pointerType !== 'mouse' || !event.movementX) return;
      if (document.querySelector('.popover:not([hidden])')) return;
      // Follow the mouse across three broad bands. Ignore small shakes at the edges.
      const r = canvas.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width;
      if (x < .31) steer(race, -1);
      else if (x > .69) steer(race, 1);
      else if (x > .36 && x < .64) steer(race, 0);
    };
    function keydown(e) {
      if (phase !== 'race' || e.altKey || e.ctrlKey || e.metaKey) return;
      if (!['ArrowLeft', 'ArrowRight', 'Escape'].includes(e.key)) return;
      if (document.querySelector('.popover:not([hidden])')) return;
      e.preventDefault();
      if (e.repeat) return;
      if (e.key === 'Escape') pause();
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
      cancelAnimationFrame(frame);
      clearTrack();
      observer.disconnect();
      window.removeEventListener('keydown', keydown, true);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  },
};
