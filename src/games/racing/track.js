import { drawReaction, drawToy } from './toys.js';
import { FINISH } from './race.js';

export const CARS = ['red', 'blue', 'gold', 'dino', 'buggy', 'rocket', 'shark', 'bee', 'dragon'];

// Keep ramps and power-ups between the rows of stars.
const jump = distance => ({ type: 'jump', distance });
const magnet = (distance, lane) => ({ type: 'magnet', distance, lane });
const turbo = (distance, lane) => ({ type: 'turbo', distance, lane });
const cone = (distance, lane) => ({ type: 'cone', distance, lane });
const ball = (distance, lane) => ({ type: 'ball', distance, lane });
const splash = (distance, lane) => ({ type: 'splash', distance, lane });
export const TRACKS = [
  { id: 'hills', title: 'Sunny Hills', turn: .038, tree: 'apple', prop: 'flowers', ground: '#85ca2c', shade: '#62bd37',
    features: [jump(39), magnet(91, 0), cone(117, 0), jump(169), turbo(221, 1), ball(247, -1), jump(273), splash(325, 1)] },
  { id: 'bay', title: 'Sunset Bay', turn: -.03, tree: 'palm', prop: 'parasol', ground: '#ffdc8e', shade: '#ffb95a',
    features: [turbo(39, 0), ball(65, 0), jump(91), magnet(143, -1), splash(169, -1), jump(195), ball(247, 1), turbo(273, 1)] },
  { id: 'snow', title: 'Snowy Pines', turn: .052, tree: 'pine', prop: 'snowman', ground: '#e0f6ff', shade: '#a0d4ff',
    features: [cone(39, 1), jump(65), jump(117), magnet(169, 0), splash(195, 0), turbo(221, -1), cone(247, -1), jump(273)] },
  { id: 'jungle', title: 'Dino Jungle', turn: -.058, tree: 'palm', prop: 'flowers', ground: '#80cd0f', shade: '#02ad62',
    features: [jump(39), turbo(91, 1), splash(117, 0), jump(143), jump(195), magnet(247, 0), ball(273, 1), jump(299)] },
  { id: 'candy', title: 'Candy Valley', turn: .044, tree: 'sweet', prop: 'flowers', ground: '#fb80b9', shade: '#e568bc',
    features: [magnet(39, 0), ball(65, -1), jump(91), turbo(143, -1), cone(169, 0), magnet(195, 1), ball(221, 1), jump(247), turbo(299, 0)] },
  { id: 'space', title: 'Moon Run', turn: -.036, tree: 'crystal', prop: 'crater', ground: '#b384f5', shade: '#5d4bac',
    features: [turbo(39, 0), jump(65), magnet(117, 1), cone(143, 0), jump(169), turbo(221, 0), jump(247), jump(299), ball(325, -1)] },
];

export const art = name => `assets/racing/${name}.webp`;

/** Project the track and the cars from the same chase camera. */
export function makeTrack(canvas, course, color, calm, leftButton) {
  const ctx = canvas.getContext('2d');
  const pictures = {};
  // Keep the same rival pair throughout each championship.
  const grid = ['jungle', 'candy', 'space'].includes(course.id)
    ? ['bee', 'dragon', 'shark'] : ['red', 'blue', 'gold'];
  const others = grid.filter(car => car !== color).slice(0, 2);
  for (const name of new Set([color, ...others, course.id, course.prop, course.tree, 'star', 'flag'])) {
    if (name === 'sweet' || name === 'crystal' || name === 'crater') continue;
    const img = new Image();
    img.src = art(name);
    pictures[name] = img;
  }

  let width, height, horizon, depth, road, bend = 0, carWidth;
  let field, asphalt;
  const targets = [];
  let scene, currentRace, disposed = false;
  let lastDraw = 0, slowFrames = 0;

  function useCanvas() {
    scene?.dispose();
    scene = null;
  }

  // Load 3D only during a race. The canvas stays playable while WebGL starts.
  if (!calm && window.WebGL2RenderingContext) {
    import('./scene.js').then(({ createScene }) => {
      if (disposed) return;
      scene = createScene(canvas, course, [color, ...others], () => {
        useCanvas();
        // An action or pause can leave the animation loop stopped.
        if (currentRace) draw(currentRace);
      });
      scene?.resize(width, height);
    }).catch(error => {
      console.warn('Star Racers could not start 3D.', error);
      useCanvas();
    });
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    scene?.resize(width, height);
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const portrait = width < height;
    horizon = height * (portrait ? .325 : .35);
    road = Math.min(width * 1.04, height * 1.85);
    carWidth = Math.min(road * .248, height * .294);
    // Keep both outside lanes above the controls when they overlap horizontally.
    const leftEdge = width / 2 - road / 3 - carWidth / 2;
    const clear = leftEdge > leftButton.offsetLeft + leftButton.offsetWidth + 6;
    const baseline = height * (portrait ? .77 : .895);
    depth = (clear ? baseline : Math.min(baseline, leftButton.offsetTop - height * .04)) - horizon;
    field = ctx.createLinearGradient(0, horizon, 0, height);
    field.addColorStop(0, course.ground);
    field.addColorStop(1, course.shade);
    asphalt = ctx.createLinearGradient(0, horizon, 0, height);
    asphalt.addColorStop(0, '#9aa3b6');
    asphalt.addColorStop(.45, '#646e85');
    asphalt.addColorStop(1, '#414d66');
  }

  // A car at z = 0 sits at full scale. The verge, lane lines, stars and
  // wheels all meet the ground at the same y for a given distance ahead.
  const scale = z => 12 / (12 + z);
  const ground = s => horizon + depth * s;
  const center = s => width / 2 + bend * Math.max(0, 1 - s) ** 2;
  const xAt = (s, lane) => center(s) + lane * s * road / 3;

  function strip(far, near, left, right, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(xAt(far, left), ground(far));
    ctx.lineTo(xAt(far, right), ground(far));
    ctx.lineTo(xAt(near, right), ground(near));
    ctx.lineTo(xAt(near, left), ground(near));
    ctx.fill();
  }

  function drawRoad(distance) {
    const end = (height - horizon) / depth;
    // Draw continuous bands under the dashes to avoid seams at fractional pixels.
    function band(left, right, fill) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const s = end * i / 40;
        ctx.lineTo(xAt(s, left), ground(s));
      }
      for (let i = 40; i >= 0; i--) {
        const s = end * i / 40;
        ctx.lineTo(xAt(s, right), ground(s));
      }
      ctx.fill();
    }
    band(-1.68, 1.68, '#ffffff');
    band(-1.51, 1.51, asphalt);
    for (const side of [-1, 1]) {
      band(1.36 * side, 1.51 * side, '#19294436');
      band(1.4 * side, 1.43 * side, '#edf5ff');
    }
    const unit = 3;
    const start = Math.floor((distance - 11) / unit);
    for (let i = start + 56; i >= start; i--) {
      const z = i * unit - distance;
      if (z + unit < 12 / end - 12) continue;
      const near = z <= 12 / end - 12 ? end : scale(z);
      const far = scale(z + unit);
      if (i % 2 === 0) {
        strip(far, near, -1.68, -1.51, '#fa4148');
        strip(far, near, 1.51, 1.68, '#fa4148');
        strip(far, near, -.518, -.482, '#fff');
        strip(far, near, .482, .518, '#fff');
        strip(far, near, -1.5, 1.5, '#ffffff07');
      }
    }
  }

  function shadow(x, y, w) {
    ctx.fillStyle = '#0a1c423b';
    ctx.beginPath();
    ctx.ellipse(x, y, w * .55, w * .105, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function sprite(name, x, y, w) {
    if (name === 'crater') {
      ctx.fillStyle = '#d5abff';
      ctx.beginPath();
      ctx.ellipse(x, y, w * .5, w * .18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8351c3';
      ctx.beginPath();
      ctx.ellipse(x, y, w * .42, w * .13, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (name === 'sweet' || name === 'crystal') {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(w / 100, w / 100);
      if (name === 'sweet') {
        ctx.fillStyle = '#fff';
        ctx.fillRect(-4, -68, 8, 68);
        ctx.beginPath();
        ctx.arc(0, -71, 32, 0, 2 * Math.PI);
        ctx.fillStyle = '#f1338a';
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'white';
        ctx.beginPath();
        for (let i = 0; i < 80; i++) {
          ctx.lineTo(.36 * i * Math.cos(i / 5), -71 + .36 * i * Math.sin(i / 5));
        }
        ctx.stroke();
      } else {
        for (const angle of [-.58, .58, 0]) {
          ctx.save();
          ctx.rotate(angle);
          if (angle) ctx.scale(.62, .62);
          ctx.fillStyle = '#43cafa';
          ctx.fill(new Path2D('M-12 0 L-24 -73 L0 -105 L22 -73 L14 0 Z'));
          ctx.fillStyle = '#baffff';
          ctx.fill(new Path2D('M-24 -73 L0 -105 L-5 -65 L-12 0 Z'));
          ctx.fillStyle = '#3773e9';
          ctx.fill(new Path2D('M22 -73 L14 0 L4 0 L8 -65 Z'));
          ctx.restore();
        }
      }
      ctx.restore();
      return;
    }
    const img = pictures[name];
    if (!img.naturalWidth) return;
    const h = w * img.naturalHeight / img.naturalWidth;
    ctx.drawImage(img, x - w / 2, y - h, w, h);
  }

  function roadside(distance) {
    const index = Math.floor(distance / 8);
    for (let i = index + 16; i >= index - 1; i--) {
      const z = 8 * i - distance;
      if (z < -7 || Math.abs(8 * i - FINISH) < 4) continue;
      const s = scale(z);
      const y = ground(s);
      if (y > height * 1.4) continue;
      for (const side of [-1, 1]) {
        const tree = (i + (side > 0 ? 1 : 0)) % 3 === 0;
        const flag = i % 5 === 0;
        const name = flag ? 'flag' : tree ? course.tree : course.prop;
        const x = xAt(s, (tree ? 2.32 : 1.96) * side);
        const size = road * s * (flag ? .13 : tree ? .37 : .145);
        if (x < -size || x > width + size) continue;
        shadow(x, y, size * .68);
        sprite(name, x, y + size * .04, size);
      }
    }
  }

  function finishLine(z) {
    const s = scale(z);
    const w = road * s;
    const x = center(s);
    const y = ground(s);
    const top = y - w * .44;
    const unit = w / 20;
    ctx.fillStyle = '#17355a';
    ctx.fillRect(x - w * .54, top, w * 1.08, unit * 2.15);
    for (const side of [-1, 1]) {
      ctx.fillRect(x + w * side * .52 - unit * .32, top, unit * .64, y - top);
    }
    for (let i = 0; i < 40; i++) {
      const row = Math.floor(i / 20);
      const col = i % 20;
      const color = (row + col) % 2 ? '#fff' : '#172643';
      ctx.fillStyle = color;
      ctx.fillRect(x + unit * (col - 10), top + unit * row, unit + .35, unit + .35);
      strip(scale(z + row + 1), scale(z + row), -1.5 + col * .15, -1.5 + (col + 1) * .15, color);
    }
  }

  function ramp(z) {
    const near = scale(z - 6);
    const far = scale(z);
    const y = ground(far) - road * far * .045;
    const base = ground(near);
    ctx.fillStyle = '#1173cc';
    ctx.beginPath();
    ctx.moveTo(xAt(near, -1.43), base);
    ctx.lineTo(xAt(far, -1.43), y);
    ctx.lineTo(xAt(far, 1.43), y);
    ctx.lineTo(xAt(near, 1.43), base);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#69fbff';
    ctx.lineWidth = road * far * .013;
    ctx.stroke();
    ctx.strokeStyle = '#ffe338';
    ctx.lineWidth *= 1.6;
    for (const lane of [-1, 0, 1]) {
      for (const t of [.24, .64]) {
        const s = far + t * (near - far);
        const top = y + (base - y) * t;
        ctx.beginPath();
        ctx.moveTo(xAt(s, lane - .27), top + (base - y) * .2);
        ctx.lineTo(xAt(s, lane), top);
        ctx.lineTo(xAt(s, lane + .27), top + (base - y) * .2);
        ctx.stroke();
      }
    }
  }

  function pickup(item, z) {
    const s = scale(z);
    const x = xAt(s, item.lane);
    const size = road * s * .17;
    const y = ground(s) - size * .66;
    targets.push({ x, y, radius: Math.max(24, size * .55), lane: item.lane });
    shadow(x, ground(s), size * .7);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 100, size / 100);
    const magnet = item.type === 'magnet';
    ctx.fillStyle = magnet ? '#763ee0' : '#ec5023';
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 47, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    if (magnet) {
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(-21, -25);
      ctx.lineTo(-21, 4);
      ctx.arc(0, 4, 21, Math.PI, 0, true);
      ctx.lineTo(21, -25);
      ctx.stroke();
      ctx.fillStyle = '#ff4861';
      for (const x of [-28.5, 13.5]) ctx.fillRect(x, -25, 15, 13);
    } else {
      ctx.fillStyle = '#ffed3b';
      ctx.fill(new Path2D('M-4 -35 L23 -35 L5 -7 L26 -7 L-14 37 L-6 6 L-25 6 Z'));
    }
    ctx.restore();
  }

  function car(name, lane, z, tilt, boost, lift = 0, turbo = false) {
    const s = scale(z);
    const x = xAt(s, lane);
    const y = ground(s);
    const w = carWidth * s;
    shadow(x, y - w * .04, w * (1 - .28 * lift));
    ctx.save();
    const rise = lift * Math.min(depth * .45, w * (course.id === 'space' ? 1.2 : .85));
    ctx.translate(x, y - rise);
    if ((lift || turbo) && !calm) {
      const colors = ['#ff4772', '#ffae27', '#ffef65', '#52e79a', '#53deff', '#b993ff'];
      for (let i = 0; i < colors.length; i++) {
        const tail = rise + w * .68;
        const trail = ctx.createLinearGradient(0, 0, 0, tail);
        trail.addColorStop(0, colors[i]);
        trail.addColorStop(1, colors[i] + '00');
        ctx.fillStyle = trail;
        ctx.fillRect((i - 3) * w * .085, -w * .14, w * .086, tail + w * .14);
      }
    }
    ctx.rotate(tilt);
    if (boost && !calm && !lift && !turbo) {
      const flare = ctx.createLinearGradient(0, -w * .09, 0, w * .42);
      flare.addColorStop(0, '#fff');
      flare.addColorStop(.4, '#ffdc37');
      flare.addColorStop(1, '#ff861100');
      ctx.fillStyle = flare;
      ctx.beginPath();
      ctx.moveTo(-w * .105, -w * .09);
      ctx.lineTo(-w * .2, w * .42);
      ctx.lineTo(w * .2, w * .42);
      ctx.lineTo(w * .105, -w * .09);
      ctx.fill();
    }
    sprite(name, 0, 0, w);
    ctx.restore();
  }

  function draw(race) {
    if (!width || !height) return;
    const d = race.distance;
    currentRace = race;
    if (scene) {
      // Keep input responsive if the device cannot sustain even eight frames
      // per second. A single slow frame after a pause does not change modes.
      const now = performance.now();
      slowFrames = lastDraw && now - lastDraw > 125 ? slowFrames + 1 : 0;
      lastDraw = now;
      if (slowFrames >= 10) useCanvas();
    }
    if (scene) {
      try {
        scene.draw(race);
        return;
      } catch (error) {
        console.warn('Star Racers switched to canvas.', error);
        useCanvas();
      }
    }
    bend = Math.sin(course.turn * d + .45) * road * (calm ? .065 : .245);
    const sky = pictures[course.id];
    const skyWidth = Math.max(width * 1.06, horizon * 3.6);
    if (sky.naturalWidth) {
      ctx.drawImage(sky, (width - skyWidth) / 2 + bend * .1, 0, skyWidth, horizon + 1);
    } else {
      ctx.fillStyle = '#3fc6ff';
      ctx.fillRect(0, 0, width, horizon + 1);
    }
    ctx.fillStyle = field;
    ctx.fillRect(0, horizon, width, height - horizon);
    drawRoad(d);
    roadside(d);
    for (const item of race.features) {
      const z = item.distance - d;
      if (item.type === 'jump' && z < 70) ramp(z);
    }
    if (FINISH - d < 135) finishLine(FINISH - d);
    for (let i = race.rivals.length - 1; i >= 0; i--) {
      const rival = race.rivals[i];
      const z = rival.distance - d;
      if (z > -4) {
        ctx.globalAlpha = Math.min(1, (z + 4) / 4);
        car(others[i], rival.lane, z, 0, false);
        ctx.globalAlpha = 1;
      }
    }
    targets.length = 0;
    for (const item of race.features) {
      const z = item.distance - d;
      if (item.type === 'jump' || z < -1 || z > 55) continue;
      if (item.type === 'magnet' || item.type === 'turbo') pickup(item, z);
      else {
        const s = scale(z);
        const x = xAt(s, item.lane), y = ground(s), size = carWidth * .67 * s;
        drawToy(ctx, item, x, y, size, d, calm);
        targets.push({ x, y: y - size * .35, radius: Math.max(24, size * .5), lane: item.lane });
      }
    }
    for (let i = race.stars.length - 1; i >= 0; i--) {
      const star = race.stars[i];
      const z = star.distance - d;
      if (z > 85 || z < -1) continue;
      const s = scale(z);
      const pull = race.magnet ? Math.max(0, Math.min(1, (24 - z) / 20)) : 0;
      const x = xAt(s, star.lane + (race.lane - star.lane) * pull);
      const y = ground(s);
      const size = Math.min(carWidth, road * .155) * s;
      targets.push({ x, y: y - size * .66, radius: Math.max(24, size * .6), lane: star.lane });
      shadow(x, y, size * .7);
      sprite('star', x, y - size * .16, size);
    }
    car(color, race.lane, 0, calm ? 0 : (race.target - race.lane) * .09, race.boost > 0,
      calm ? 0 : race.jump, race.turbo > 0);
    if (race.reaction) {
      drawReaction(ctx, race.reaction, xAt(1, race.reaction.lane), ground(1), carWidth, calm);
    }
  }

  function laneAt(x, y) {
    if (scene) return scene.laneAt(x, y);
    // A floating star can sit above the lane the pointer would otherwise hit.
    for (let i = targets.length - 1; i >= 0; i--) {
      const target = targets[i];
      if (Math.hypot(x - target.x, y - target.y) <= target.radius) return target.lane;
    }
    const s = Math.max(.28, Math.min(1, (y - horizon) / depth));
    return Math.round((x - center(s)) / (s * road / 3));
  }

  resize();
  function dispose() {
    disposed = true;
    useCanvas();
  }
  return { draw, resize, laneAt, dispose };
}
