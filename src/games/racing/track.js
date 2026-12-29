import { FINISH } from './race.js';

export const CARS = ['red', 'blue', 'gold'];
export const TRACKS = [
  { id: 'hills', title: 'Sunny Hills', turn: .038, tree: 'apple', prop: 'flowers', ground: '#85ca2c', shade: '#62bd37' },
  { id: 'bay', title: 'Sunset Bay', turn: -.03, tree: 'palm', prop: 'parasol', ground: '#ffdc8e', shade: '#ffb95a' },
  { id: 'snow', title: 'Snowy Pines', turn: .052, tree: 'pine', prop: 'snowman', ground: '#e0f6ff', shade: '#a0d4ff' },
];

export const art = name => `assets/racing/${name}.webp`;

/** Project the track and the cars from the same chase camera. */
export function makeTrack(canvas, course, color, calm, leftButton) {
  const ctx = canvas.getContext('2d');
  const pictures = {};
  const others = CARS.filter(car => car !== color);
  for (const name of [...CARS, course.id, course.prop, course.tree, 'star', 'flag']) {
    const img = new Image();
    img.src = art(name);
    pictures[name] = img;
  }

  let width, height, horizon, depth, road, bend, carWidth;
  let field, asphalt;
  const targets = [];

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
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

  function car(name, lane, z, tilt, boost) {
    const s = scale(z);
    const x = xAt(s, lane);
    const y = ground(s);
    const w = carWidth * s;
    shadow(x, y - w * .04, w);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    if (boost && !calm) {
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
    for (let i = race.stars.length - 1; i >= 0; i--) {
      const star = race.stars[i];
      const z = star.distance - d;
      if (z > 85 || z < -1) continue;
      const s = scale(z);
      const x = xAt(s, star.lane);
      const y = ground(s);
      const size = Math.min(carWidth, road * .155) * s;
      targets.push({ x, y: y - size * .66, radius: Math.max(24, size * .6), lane: star.lane });
      shadow(x, y, size * .7);
      sprite('star', x, y - size * .16, size);
    }
    car(color, race.lane, 0, calm ? 0 : (race.target - race.lane) * .09, race.boost > 0);
  }

  function laneAt(x, y) {
    // A floating star can sit above the lane the pointer would otherwise hit.
    for (let i = targets.length - 1; i >= 0; i--) {
      const target = targets[i];
      if (Math.hypot(x - target.x, y - target.y) <= target.radius) return target.lane;
    }
    const s = Math.max(.28, Math.min(1, (y - horizon) / depth));
    return Math.round((x - center(s)) / (s * road / 3));
  }

  resize();
  return { draw, resize, laneAt };
}
