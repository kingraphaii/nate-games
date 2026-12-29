// All toys react on contact. No toy takes a star or stops the car.
function toy(ctx, type, x, y, size, spin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  ctx.rotate(spin);
  if (type === 'cone') {
    ctx.fillStyle = '#a63113';
    ctx.fillRect(-46, 34, 92, 13);
    ctx.fillStyle = '#ff8817';
    ctx.fillRect(-46, 29, 92, 12);
    ctx.fillStyle = '#ff5317';
    ctx.fill(new Path2D('M-35 34 L-7 -44 Q0 -53 7 -44 L35 34 Z'));
    ctx.fillStyle = 'white';
    ctx.fill(new Path2D('M-19 -10 L-14 -24 H14 L19 -10 Z M-29 19 L-24 5 H24 L29 19 Z'));
  } else if (type === 'ball') {
    ctx.beginPath();
    ctx.arc(0, 0, 49, 0, 2 * Math.PI);
    ctx.clip();
    for (const color of ['#ff5064', '#fff', '#ffc01b', '#fff', '#0097ff', '#fff']) {
      ctx.fillStyle = color;
      ctx.fill(new Path2D('M0 0 L-42 -70 H42 Z'));
      ctx.rotate(Math.PI / 3);
    }
    const shade = ctx.createRadialGradient(-15, -21, 3, 0, 0, 50);
    shade.addColorStop(0, '#ffffffa0');
    shade.addColorStop(.6, '#ffffff00');
    shade.addColorStop(1, '#17275250');
    ctx.fillStyle = shade;
    ctx.fillRect(-50, -50, 100, 100);
  } else {
    ctx.fillStyle = '#22bff6';
    ctx.fill(new Path2D('M-70 5 Q-90 -10 -42 -15 Q20 -30 67 -9 Q94 8 48 15 Q0 24 -70 5'));
    ctx.fillStyle = '#bbfaff';
    ctx.fill(new Path2D('M-65 -4 Q-48 -17 12 -13 Q-40 -10 -65 -4 M30 11 Q61 0 62 4 Q60 12 30 11'));
  }
  ctx.restore();
}

export function drawToy(ctx, item, x, y, size, distance, calm) {
  const spin = item.type === 'ball' && !calm ? distance * .16 : 0;
  toy(ctx, item.type, x, y - size * (item.type === 'splash' ? 0 : .46), size, spin);
}

export function drawReaction(ctx, hit, x, y, size, calm) {
  const t = hit.age / .85;
  const side = hit.lane === 1 ? -1 : 1;
  ctx.save();
  ctx.globalAlpha = 1 - t * t;
  if (hit.type === 'splash' || calm) {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const offset = .36 + (calm ? .18 : t * (.5 + i * .1));
        const rise = calm ? .1 * i : 4 * t * (1 - t) * (.5 + i % 3 * .25);
        ctx.fillStyle = i % 2 ? '#66e5ff' : '#fff';
        ctx.beginPath();
        ctx.arc(x + sign * size * offset, y - size * rise, size * .05, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    const lift = 4 * t * (1 - t) * (hit.type === 'ball' ? 1.35 : .85);
    toy(ctx, hit.type, x + side * size * t * 2, y - size * (.28 + lift), size * .65, side * t * 9);
  }
  ctx.restore();
}
