import * as THREE from '../../vendor/three/three.module.min.js';
import { FINISH } from './race.js';

export const LANE = 3.8;

// Longitudinal distances stay in race metres. Heading and pitch are the
// derivatives of the same centreline used by the mesh, cars and camera.
export function coursePath(course) {
  const k = course.turn;
  const amplitude = .32 / Math.abs(k);
  const height = course.id === 'bay' ? .08 : course.id === 'space' ? 1.85 : 1.25;
  return d => {
    const turn = k * d + .5;
    const rise = d * .05 - .3;
    const dx = amplitude * k * Math.cos(turn) + .082 * Math.cos(d * .082);
    return {
      x: amplitude * Math.sin(turn) + Math.sin(d * .082),
      y: height * (Math.sin(rise) + .21 * Math.sin(d * .104)),
      z: -d,
      yaw: -Math.atan(dx),
      pitch: Math.atan(height * (.05 * Math.cos(rise) + .02184 * Math.cos(d * .104)) / Math.hypot(1, dx)),
    };
  };
}

export function canvasMap(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function tarmac(course) {
  const night = course.id === 'space';
  const map = canvasMap(1024, 1024, ctx => {
    ctx.fillStyle = night ? '#352d67' : '#59617a';
    ctx.fillRect(0, 0, 1024, 1024);
    // Subtle tyre wear and grain keep the road legible close to the camera.
    for (let i = 0; i < 3; i++) {
      const x = 1024 * (i + .5) / 3;
      for (const edge of [-72, 72]) {
        const g = ctx.createLinearGradient(x + edge - 48, 0, x + edge + 48, 0);
        g.addColorStop(0, '#20203d00');
        g.addColorStop(.5, '#20203d30');
        g.addColorStop(1, '#20203d00');
        ctx.fillStyle = g;
        ctx.fillRect(x + edge - 48, 0, 96, 1024);
      }
    }
    const data = ctx.getImageData(0, 0, 1024, 1024);
    for (let i = 0; i < data.data.length; i += 4) {
      const n = Math.random() * 22 - 11;
      for (let j = 0; j < 3; j++) data.data[i + j] += n;
    }
    ctx.putImageData(data, 0, 0);
    ctx.fillStyle = night ? '#82edff' : '#fffdea';
    for (const x of [16, 994]) ctx.fillRect(x, 0, 14, 1024);
    for (const x of [334, 676]) {
      for (const y of [50, 562]) ctx.fillRect(x, y, 15, 217);
    }
  });
  map.wrapT = THREE.RepeatWrapping;
  return map;
}

// Sweep a cross section along the road. A single indexed mesh covers each
// surface, including the sloping sides of the kerbs and safety barriers.
function sweep(scene, path, section, material, period, from = -20, to = FINISH + 155) {
  const vertices = [], uv = [], indices = [];
  const n = section.length;
  for (let d = from; d <= to; d++) {
    const p = path(d);
    for (let i = 0; i < n; i++) {
      const [x, h, u] = section[i];
      const a = vertices.length / 3;
      vertices.push(p.x + x, p.y + h, p.z);
      uv.push(u, d / period);
      if (i && d > from) indices.push(a - n - 1, a - n, a, a - n - 1, a, a - 1);
    }
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  mesh.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  const strip = new THREE.Mesh(mesh, material);
  strip.receiveShadow = true;
  scene.add(strip);
  return strip;
}

function stripes(color, rail = false) {
  const map = canvasMap(64, 512, ctx => {
    ctx.fillStyle = '#fffef6';
    ctx.fillRect(0, 0, 64, 512);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 64, 256);
    if (rail) {
      ctx.fillStyle = '#24224455';
      ctx.fillRect(0, 0, 12, 512);
      ctx.fillStyle = '#ffffffbb';
      ctx.fillRect(48, 0, 5, 512);
    }
    ctx.fillStyle = '#29254344';
    for (const y of [0, 256]) ctx.fillRect(0, y, 64, 3);
  });
  map.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide });
}

function ground(scene, path, course) {
  const bay = course.id === 'bay';
  const grass = canvasMap(256, 512, ctx => {
    ctx.fillStyle = course.ground;
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = course.shade;
    ctx.globalAlpha = .28;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 940; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : course.shade;
      ctx.globalAlpha = Math.random() * .22;
      ctx.beginPath();
      ctx.ellipse(Math.random() * 256, Math.random() * 512, 1 + Math.random() * 2, 1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
  const turf = new THREE.MeshLambertMaterial({ map: grass });
  sweep(scene, path, [[-120,-.1,-15],[0,-.1,0],[bay ? 9 : 120,-.1,bay ? 1.125 : 15]], turf, 16);
  if (bay) {
    sweep(scene, path, [[9,-.1,0],[11,-.35,.25]], turf, 16);
    const water = canvasMap(512, 512, ctx => {
      ctx.fillStyle = '#23bdd4';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 270; i++) {
        ctx.fillStyle = i % 4 ? '#ddffff60' : '#058ebe99';
        ctx.fillRect(Math.random()*512, Math.random()*512, Math.random()*33, 2 + Math.random()*3);
      }
    });
    water.wrapS = water.wrapT = THREE.RepeatWrapping;
    sweep(scene, path, [[9,-.25,0],[120,-.25,7]], new THREE.MeshPhongMaterial({
      map: water, specular: 0xffe6a3, shininess: 12,
    }), 16);
    return t => { water.offset.x = t * .035; };
  }
  return () => {};
}

export function makeRoad(scene, path, course) {
  const update = ground(scene, path, course);
  const asphalt = new THREE.MeshPhongMaterial({ map: tarmac(course), specular: 0x14152a, shininess: 9 });
  sweep(scene, path, [[-5.7,0,0],[5.7,0,1]], asphalt, 12);
  const neon = course.id === 'space';
  const curb = stripes(neon ? '#00daff' : course.id === 'candy' ? '#ee2487' : '#ef313a');
  const rail = stripes(neon ? '#bb52ff' : '#177ac3', true);
  for (const side of [-1, 1]) {
    const cross = points => points.map(([x,h,u]) => [x * side,h,u]);
    sweep(scene, path, cross([[5.68,.008,0],[5.8,.07,.25],[6.24,.07,.9],[6.28,-.1,1]]), curb, 3);
    sweep(scene, path, cross([[6.42,-.1,0],[6.5,.39,.8],[6.54,.43,.9],[6.77,.43,1],[6.8,-.1,1]]), rail, 8);
  }
  const checks = canvasMap(128, 128, ctx => {
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#182443';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillRect(64, 64, 64, 64);
  });
  checks.wrapS = checks.wrapT = THREE.RepeatWrapping;
  const grid = new THREE.MeshLambertMaterial({ map: checks });
  for (const d of [3, FINISH]) {
    sweep(scene, path, [[-5.7,.016,0],[5.7,.016,11]], grid, 1, d - 1, d);
  }
  return update;
}
