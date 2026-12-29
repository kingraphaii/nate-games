import { clamp } from '../../core/game-api.js';
import { stickerState } from '../../core/stickers.js';
import { icon, shapes } from './art.js';
import { controls, imagePath, makeBook } from './book.js';
import { catchFruit, FRIENDS, GOAL, loadPicnic, menu, nextWorld, WORLDS } from './picnic.js';
import { makeToy, toyPaints } from './toys.js';

// The canvas travels with the character. The background and the fruit stay in the DOM.
function createDino(THREE, makeDino, holder, lost) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1.22, 1.22, 1.11, -1.11, .1, 20);
  camera.position.set(0, 1.62, 10);
  camera.lookAt(0, 1.01, 0);
  const sun = new THREE.DirectionalLight(0xfff2da, 2.25);
  sun.position.set(-4, 7, 5);
  const rim = new THREE.DirectionalLight(0xb6edff, 1.6);
  rim.position.set(4, 4, -5);
  scene.add(sun, rim, new THREE.HemisphereLight(0xffffff, 0xffdfd1, 1.9));
  let dino, selected;
  function release() {
    if (!dino) return;
    const materials = new Set();
    dino.traverse(({ geometry, material }) => {
      geometry?.dispose();
      if (material) materials.add(material);
    });
    for (const material of materials) material.dispose();
    scene.remove(dino);
    dino = null;
  }
  let width, last = -1;
  canvas.addEventListener('webglcontextlost', lost);
  holder.append(canvas);
  return {
    draw(index, time, velocity, bite) {
      if (time - last < .03) return;
      last = time;
      if (width !== holder.clientWidth) {
        width = holder.clientWidth;
        renderer.setSize(width, holder.clientHeight, false);
      }
      if (index !== selected) {
        release();
        dino = makeDino(index);
        selected = index;
        scene.add(dino);
      }
      dino.userData.animate(time, Math.abs(velocity), bite);
      dino.rotation.y = velocity * .5;
      renderer.render(scene, camera);
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.remove();
      release();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export default {
  id: 'picnic',
  title: 'Dino Picnic',
  emoji: '🦕',
  blurb: 'Catch fruit and hatch nine dinosaurs in five worlds!',
  tags: ['mouse', 'keyboard', 'dinosaurs'],

  mount(root, ctx) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const game = loadPicnic(ctx.settings.get('progress'), stickerState().counts.picnic);
    const save = () => ctx.settings.set('progress', game);
    root.innerHTML = `
      <div class="picnic">
        ${shapes}${toyPaints}
        <div class="picnic-sky" aria-hidden="true">
          ${Array.from({ length: 23 }, (_, i) => `<i style="left:${(i * 37) % 100}%;top:${(i * 31) % 78}%;
            --delay:-${i * 1.7}s;--time:${5 + i % 6}s;--scale:${.4 + (i % 4) * .25}"></i>`).join('')}
        </div>
        <div class="picnic-meter" role="progressbar" aria-label="Fruit" aria-valuemin="0" aria-valuemax="${GOAL}">
          ${'<span></span>'.repeat(GOAL)}${icon('egg')}
        </div>
        ${controls}
        <div class="picnic-dino" role="img">
          <img alt="">
          <div class="picnic-crown" hidden>${icon('crown')}</div>
        </div>
        <div class="picnic-hatch" hidden>
          <div class="picnic-shell">${icon('egg')}${icon('egg')}</div>
          <h3 role="status"></h3>
          <div class="picnic-pals" aria-hidden="true"></div>
          <button class="picnic-again" hidden><img alt="">Play again!
            <svg viewBox="0 0 40 40" aria-hidden="true"><path d="m14 8 12 12-12 12" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>
      </div>`;
    const field = root.querySelector('.picnic');
    const meter = field.querySelector('.picnic-meter');
    const hero = field.querySelector('.picnic-dino');
    const portrait = hero.querySelector('img');
    const hatch = field.querySelector('.picnic-hatch');
    const again = hatch.querySelector('button');
    const pals = hatch.querySelector('.picnic-pals');
    const crown = hero.querySelector('.picnic-crown');
    let frame, renderer, removeToy, exited = false;
    let elapsed = 0, previous = performance.now(), bite = 0, cracked = 0;
    let target = .5, player = .5, velocity = 0, party = 0, tickle = 0;
    let width, height, size, radius, catchLine;
    let snacks, next;
    const playing = () => field.dataset.phase === 'play';

    function resize() {
      width = field.clientWidth;
      height = field.clientHeight;
      size = hero.clientWidth;
      // A caught fruit is hidden, so its clientWidth can be zero on replay.
      radius = parseFloat(getComputedStyle(fruit[0].element).width) / 2;
      catchLine = height * .93 - size * .55 - radius * .35;
      hero.style.left = player * width + 'px';
    }
    function updateMeter() {
      meter.setAttribute('aria-valuenow', game.count);
      meter.querySelectorAll('span').forEach((slot, i) => {
        slot.innerHTML = icon(game.fruit[i] ?? snacks[i]);
        slot.classList.toggle('full', i < game.count);
      });
    }
    function showFriend() {
      portrait.src = imagePath(game.friend);
      hero.setAttribute('aria-label', FRIENDS[game.friend]);
      hero.dataset.friend = game.friend;
      crown.hidden = game.stamps.length !== WORLDS.length;
    }
    function useImage() {
      renderer?.dispose();
      renderer = null;
    }
    if (!calm && window.WebGL2RenderingContext) {
      Promise.all([import('../../vendor/three/three.module.min.js'), import('./dinos.js')])
        .then(([THREE, { makeDino }]) => {
          if (!exited) renderer = createDino(THREE, makeDino, hero, useImage);
        }).catch(useImage);
    }

    // A sweep over the toy brings food to the dinosaur for a short time.
    function playToy() {
      target = .5;
      party = 3;
      bite = 1;
      hero.classList.add('picnic-party');
      ctx.audio.swoosh({ pitch: game.world === 'beach' ? .7 : 1.5, volume: .34 });
      ctx.audio.pop({ pitch: 1.65 });
    }
    function setWorld() {
      field.dataset.world = game.world;
      field.style.setProperty('--landscape', `url("${new URL(imagePath(game.world), document.baseURI)}")`);
      snacks = menu(game.world);
      next = 0;
      party = 0;
      hero.classList.remove('picnic-party');
      removeToy?.();
      removeToy = makeToy(field, game.world, calm, playToy);
      fruit.forEach((item, i) => place(item, .5 - .14 * i));
      updateMeter();
    }

    function place(item, y) {
      item.name = snacks[next++ % GOAL];
      item.element.innerHTML = icon(item.name);
      item.element.setAttribute('aria-label', 'Catch the ' + item.name);
      item.y = y;
      item.lane = .16 + (next * 2 % GOAL) * .17;
      item.pull = 0;
      item.element.hidden = false;
    }
    const fruit = Array.from({ length: 3 }, () => {
      const element = document.createElement('button');
      element.className = 'picnic-fruit';
      const item = { element };
      element.onpointerdown = element.onclick = () => eat(item);
      // Only an actual sweep can feed a fruit directly. An idle cursor can
      // still let the dinosaur catch it when it reaches the ground.
      element.onpointermove = e => {
        if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) eat(item);
      };
      field.append(element);
      return item;
    });

    function eat(item) {
      if (!playing() || item.element.hidden) return;
      const rect = item.element.getBoundingClientRect();
      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
      ctx.confetti(x, y, { count: 12, colors: ['#ffe64e', '#fff', '#ff5977'] });
      ctx.audio.pop({ pitch: .9 + game.count * .17 });
      item.element.hidden = true;
      item.y = -.14;
      bite = 1;
      const complete = catchFruit(game, item.name);
      save();
      if (complete) {
        meter.setAttribute('aria-valuenow', GOAL);
        for (const f of fruit) f.element.hidden = true;
        cracked = elapsed;
        hatch.hidden = false;
        field.dataset.phase = 'crack';
        hero.classList.remove('picnic-party');
        ctx.award();
      } else updateMeter();
    }

    function reveal() {
      field.dataset.phase = 'friend';
      showFriend();
      book.update();
      const name = FRIENDS[game.friend];
      hatch.querySelector('h3').textContent = 'Hello, ' + name + '!';
      // Friends from earlier picnics come along to welcome the hatchling.
      const guests = Math.min(game.unlocked - 1, 4);
      pals.innerHTML = Array.from({ length: guests }, (_, i) => {
        const id = (game.friend + game.unlocked - 1 - i) % game.unlocked;
        return `<img src="${imagePath(id)}" alt="" style="--delay:${.22 + i * .09}s">`;
      }).join('');
      ctx.audio.cheer();
      ctx.speak('Hello, ' + name + '!');
      const rect = field.getBoundingClientRect();
      ctx.confetti(rect.x + width / 2, rect.y + height * .43, { count: 50 });
      again.querySelector('img').src = imagePath(nextWorld(game.world));
      again.hidden = false;
      again.focus({ preventScroll: true });
    }
    function play() {
      if (field.dataset.phase !== 'friend') return;
      field.dataset.phase = 'play';
      hatch.hidden = true;
      again.hidden = true;
      hatch.querySelector('h3').textContent = '';
      pals.replaceChildren();
      game.world = nextWorld(game.world);
      save();
      book.update();
      player = target = .5;
      velocity = bite = 0;
      setWorld();
      resize();
      ctx.speak(WORLDS.find(w => w.id === game.world).name + '!');
    }
    const reset = ctx.activatable(again, play);
    const book = makeBook(field, game, ctx, changeWorld => {
      if (changeWorld) setWorld();
      else showFriend();
      save();
    });

    function aim(event) {
      if (!event.isPrimary || !playing() || event.target.closest('.picnic-open, .picnic-toy')) return;
      const rect = field.getBoundingClientRect();
      target = clamp((event.clientX - rect.left) / width, 0, 1);
      // Pet the dinosaur by moving over its face.
      if (!tickle && Math.abs(target - player) * width < size * .25 &&
          Math.abs(event.clientY - rect.top - catchLine) < size * .2) {
        tickle = 1.1;
        bite = 1;
        ctx.audio.pop({ pitch: 1.8 });
        ctx.confetti(event.clientX, event.clientY, { count: 7, colors: ['#ff4697', '#ffcfea', '#fff'] });
      }
    }
    field.onpointermove = field.onpointerdown = aim;
    function keydown(event) {
      if (event.ctrlKey || event.altKey || event.metaKey || field.inert) return;
      if (event.key === 'Escape') book.hide();
      if (!playing() || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      target = clamp(target + (event.key === 'ArrowLeft' ? -.17 : .17), 0, 1);
    }
    function fall(item, dt) {
      item.y += dt * (calm ? .115 : .17);
      if (item.element.hidden) {
        if (item.y < 0) return;
        place(item, 0);
      }
      const y = item.y * height;
      const sway = calm ? 0 : Math.sin(elapsed * 1.9 + item.lane * 9);
      const drift = game.world === 'snow' ? .75 : .36;
      const base = width * item.lane + sway * radius * drift;
      if (party && item.y > .35) item.pull = Math.min(1, item.pull + dt * 1.6);
      const x = clamp(base + (player * width - base) * item.pull, radius, width - radius);
      item.element.style.transform = `translate(${x - radius}px,${y - radius}px) rotate(${sway * 10}deg)`;
      if (y >= catchLine && y <= height * .96 && Math.abs(x - player * width) < size * .36 + radius) {
        eat(item);
      } else if (item.y > 1 + radius / height) place(item, 0);
    }
    function tick(now) {
      frame = requestAnimationFrame(tick);
      const dt = clamp((now - previous) / 1000, 0, .06);
      previous = now;
      // Also pause direct mouse, touch and focus actions behind Settings.
      const paused = !!document.querySelector('.popover:not([hidden])');
      if (field.inert !== paused) field.inert = paused;
      if (paused || !width || !height || document.hidden || field.dataset.phase === 'choose') return;
      elapsed += dt;
      bite = Math.max(0, bite - dt * 3);
      tickle = Math.max(0, tickle - dt);
      if (playing()) {
        const edge = size * .44 / width;
        const distance = clamp(target, edge, 1 - edge) - player;
        player += distance * (1 - Math.exp(-dt * 15));
        velocity += (clamp(distance * 10, -1, 1) - velocity) * Math.min(1, dt * 10);
        hero.style.left = player * width + 'px';
        if (party) {
          party = Math.max(0, party - dt);
          if (!party) hero.classList.remove('picnic-party');
        }
        for (const f of fruit) {
          fall(f, dt);
          if (!playing()) break;
        }
      } else if (again.hidden && elapsed - cracked >= (calm ? .25 : .9)) {
        velocity = 0;
        reveal();
      }
      if (playing() || !again.hidden) renderer?.draw(game.friend, elapsed, velocity, bite);
    }

    const observer = new ResizeObserver(resize);
    observer.observe(field);
    window.addEventListener('keydown', keydown);
    field.dataset.phase = 'play';
    setWorld();
    resize();
    showFriend();
    frame = requestAnimationFrame(tick);
    ctx.speak('Catch the fruit to hatch a friend!');
    return () => {
      exited = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      reset();
      book.dispose();
      removeToy();
      useImage();
      window.removeEventListener('keydown', keydown);
    };
  },
};
