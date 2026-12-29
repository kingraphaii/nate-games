import { clamp } from '../../core/game-api.js';

const FRIENDS = ['Longneck', 'Triceratops', 'T. rex'];
const GOAL = 5;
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
];

// Native SVG keeps the fruit and the egg sharp at every screen size.
const shapes = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>
  <radialGradient id="picnic-leaf" cx=".3" cy=".2" r=".87"><stop stop-color="#cbff38"/><stop offset="1" stop-color="#0a912f"/></radialGradient>
  ${FRUIT.map(([name, light, color, dark, body]) => `
    <radialGradient id="picnic-${name}-skin" cx=".33" cy=".25" r=".76">
      <stop stop-color="${light}"/><stop offset=".48" stop-color="${color}"/><stop offset=".9" stop-color="${dark}"/><stop offset="1" stop-color="${color}"/>
    </radialGradient>
    <g id="picnic-${name}" fill="url(#picnic-${name}-skin)">
      ${body}
      <path fill="url(#picnic-leaf)" d="M47 22Q48 -1 79 5Q69 27 47 22"/>
      <path fill="#ecff9f" d="M50 19Q56 8 72 8Q59 12 50 19"/>
      <path fill="none" stroke="white" stroke-opacity=".87" stroke-width="7" stroke-linecap="round" d="M30 34q-5 3-6 10"/>
    </g>`).join('')}
  <radialGradient id="picnic-shell" cx=".33" cy=".25" r=".75">
    <stop stop-color="#fff"/><stop offset=".62" stop-color="#fff7db"/><stop offset="1" stop-color="#f3b376"/>
  </radialGradient>
  <g id="picnic-egg">
    <path d="M50 4C81 4 119 95 50 95S19 4 50 4" stroke="white" stroke-width="4" fill="url(#picnic-shell)"/>
    <g fill="#2ac3c4">
      <circle cx="44" cy="20" r="6"/><circle cx="69" cy="36" r="9"/><circle cx="29" cy="42" r="5"/>
      <circle cx="36" cy="73" r="10"/><circle cx="72" cy="70" r="6"/><circle cx="57" cy="81" r="4"/>
    </g>
  </g>
</defs></svg>`;
const icon = name => `<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#picnic-${name}"/></svg>`;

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
  const models = new Map();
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
      if (!models.has(index)) {
        const model = makeDino(index);
        models.set(index, model);
        scene.add(model);
      }
      const dino = models.get(index);
      for (const model of models.values()) model.visible = model === dino;
      dino.userData.animate(time, Math.abs(velocity), bite);
      dino.rotation.y = velocity * .5;
      renderer.render(scene, camera);
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.remove();
      const resources = new Set();
      scene.traverse(({ geometry, material }) => {
        if (geometry) resources.add(geometry);
        if (material) resources.add(material);
      });
      for (const resource of resources) resource.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export default {
  id: 'picnic',
  title: 'Dino Picnic',
  emoji: '🦕',
  blurb: 'Catch five fruit to hatch a new friend!',
  tags: ['mouse', 'keyboard', 'dinosaurs'],

  mount(root, ctx) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saved = ctx.settings.get('progress');
    let friend = Number.isInteger(saved?.friend) && FRIENDS[saved.friend] ? saved.friend : 0;
    let count = Number.isInteger(saved?.count) && saved.count >= 0 && saved.count < GOAL ? saved.count : 0;
    const basket = FRUIT.slice(0, count).map(([name], i) => FRUIT.find(([id]) => id === saved.fruit?.[i])?.[0] || name);
    root.innerHTML = `
      <div class="picnic">
        ${shapes}
        <div class="picnic-meter" role="progressbar" aria-label="Fruit" aria-valuemin="0" aria-valuemax="${GOAL}">
          ${FRUIT.map(([name]) => `<span>${icon(name)}</span>`).join('')}
          ${icon('egg')}
        </div>
        <div class="picnic-dino" role="img"><img alt=""></div>
        <div class="picnic-hatch" hidden>
          <div class="picnic-shell">${icon('egg')}${icon('egg')}</div>
          <h3 role="status"></h3>
          <button class="picnic-again" hidden>Play again!</button>
        </div>
      </div>`;
    const field = root.querySelector('.picnic');
    const meter = field.querySelector('.picnic-meter');
    const hero = field.querySelector('.picnic-dino');
    const portrait = hero.querySelector('img');
    const hatch = field.querySelector('.picnic-hatch');
    const again = hatch.querySelector('button');
    let frame, renderer, exited = false;
    let elapsed = 0, previous = performance.now(), bite = 0;
    let target = .5, player = .5, velocity = 0, cracked = 0;
    let width, height, size, radius, catchLine;

    function resize() {
      width = field.clientWidth;
      height = field.clientHeight;
      size = hero.clientWidth;
      // A caught fruit is hidden, so its clientWidth can be zero on replay.
      radius = parseFloat(getComputedStyle(fruit[0].element).width) / 2;
      catchLine = height * .92 - size * .55 - radius * .35;
    }
    function updateMeter() {
      meter.setAttribute('aria-valuenow', count);
      meter.querySelectorAll('span').forEach((slot, i) => {
        if (i < count && !slot.classList.contains('full')) slot.innerHTML = icon(basket[i]);
        slot.classList.toggle('full', i < count);
      });
    }
    function showFriend() {
      portrait.src = `assets/picnic/${friend}.webp`;
      hero.setAttribute('aria-label', FRIENDS[friend]);
      hero.dataset.friend = friend;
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

    // Spread the fruit across the screen. Each missed fruit returns without a penalty.
    let next = 0;
    function place(item, y) {
      const [name] = FRUIT[next++ % FRUIT.length];
      item.name = name;
      item.element.innerHTML = icon(name);
      item.element.setAttribute('aria-label', 'Catch the ' + name);
      item.y = y;
      item.lane = .16 + (next * 2 % 5) * .17;
      item.element.hidden = false;
    }
    const fruit = Array.from({ length: 3 }, (_, i) => {
      const element = document.createElement('button');
      element.className = 'picnic-fruit';
      const item = { element };
      place(item, .44 - .13 * i);
      element.onpointerdown = () => eat(item);
      element.onclick = () => eat(item);
      field.append(element);
      return item;
    });

    function eat(item) {
      if (!hatch.hidden || item.element.hidden) return;
      const rect = item.element.getBoundingClientRect();
      ctx.confetti(rect.x + radius, rect.y + radius, { count: 12, colors: ['#ffe64e', '#fff', '#ff5977'] });
      ctx.audio.pop({ pitch: .9 + count * .17 });
      item.element.hidden = true;
      item.y = -.13;
      bite = 1;
      basket.push(item.name);
      count++;
      updateMeter();
      if (count === GOAL) {
        friend = (friend + 1) % FRIENDS.length;
        count = 0;
        basket.length = 0;
        for (const f of fruit) f.element.hidden = true;
        cracked = performance.now();
        hatch.hidden = false;
        field.dataset.phase = 'crack';
        ctx.award();
      }
      ctx.settings.set('progress', { friend, count, fruit: [...basket] });
    }

    function reveal() {
      field.dataset.phase = 'friend';
      showFriend();
      hatch.querySelector('h3').textContent = 'Hello, ' + FRIENDS[friend] + '!';
      ctx.audio.cheer();
      const rect = field.getBoundingClientRect();
      ctx.confetti(rect.x + width / 2, rect.y + height * .43, { count: 50 });
      again.hidden = false;
      again.focus({ preventScroll: true });
    }
    function play() {
      field.dataset.phase = 'play';
      hatch.hidden = true;
      again.hidden = true;
      hatch.querySelector('h3').textContent = '';
      updateMeter();
      resize();
      player = target = .5;
      velocity = bite = 0;
      fruit.forEach((f, i) => place(f, .44 - .13 * i));
    }
    const reset = ctx.activatable(again, play);

    function aim(event) {
      if (!event.isPrimary || !hatch.hidden) return;
      const r = field.getBoundingClientRect();
      target = clamp((event.clientX - r.left) / width, 0, 1);
    }
    field.onpointermove = field.onpointerdown = aim;
    function keydown(event) {
      if (!hatch.hidden || event.ctrlKey || event.altKey || event.metaKey ||
          document.querySelector('.popover:not([hidden])')) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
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
      const x = clamp(width * item.lane + sway * radius * .36, radius, width - radius);
      item.element.style.transform = `translate(${x - radius}px,${y - radius}px) rotate(${sway * 10}deg)`;
      if (y >= catchLine && y <= height * .93 && Math.abs(x - player * width) < size * .36 + radius) {
        eat(item);
      } else if (item.y > 1 + radius / height) place(item, 0);
    }
    function tick(now) {
      frame = requestAnimationFrame(tick);
      const dt = clamp((now - previous) / 1000, 0, .06);
      previous = now;
      if (!width || !height || document.hidden || document.querySelector('.popover:not([hidden])')) return;
      elapsed += dt;
      bite = Math.max(0, bite - dt * 3);
      if (hatch.hidden) {
        const edge = size * .44 / width;
        const distance = clamp(target, edge, 1 - edge) - player;
        player += distance * (1 - Math.exp(-dt * 15));
        velocity += (clamp(distance * 10, -1, 1) - velocity) * Math.min(1, dt * 10);
        hero.style.left = player * width + 'px';
        for (const f of fruit) {
          fall(f, dt);
          if (!hatch.hidden) break;
        }
      } else if (again.hidden && now - cracked >= (calm ? 250 : 900)) {
        velocity = 0;
        reveal();
      }
      if (hatch.hidden || !again.hidden) renderer?.draw(friend, elapsed, velocity, bite);
    }

    const observer = new ResizeObserver(resize);
    observer.observe(field);
    window.addEventListener('keydown', keydown);
    resize();
    showFriend();
    updateMeter();
    field.dataset.phase = 'play';
    frame = requestAnimationFrame(tick);
    ctx.speak('Catch the fruit to hatch a friend!');
    return () => {
      exited = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      reset();
      useImage();
      window.removeEventListener('keydown', keydown);
    };
  },
};
