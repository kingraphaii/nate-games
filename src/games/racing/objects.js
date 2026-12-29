import * as THREE from '../../vendor/three/three.module.min.js';
import { FINISH } from './race.js';
import { canvasMap, LANE } from './road.js';

const paint = color => new THREE.MeshPhongMaterial({ color, shininess: 35, specular: 0x555555 });

function piece(parent, geometry, material, x = 0, y = 0, z = 0) {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(x, y, z);
  part.castShadow = true;
  parent.add(part);
  return part;
}

function badge(points, depth, bevel) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4,
  });
  geo.center();
  return geo;
}

function starShape() {
  const vertices = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? .455 : .82;
    vertices.push([Math.sin(i * Math.PI / 5) * r, Math.cos(i * Math.PI / 5) * r]);
  }
  return badge(vertices, .17, .1);
}

function powerUp(type) {
  const group = new THREE.Group();
  const magnet = type === 'magnet';
  const disc = piece(group, new THREE.CylinderGeometry(.86, .86, .33, 40), paint(magnet ? 0x7833ff : 0xef370c));
  disc.rotation.x = Math.PI / 2;
  piece(group, new THREE.TorusGeometry(.84, .077, 8, 44), paint(0xffffff), 0, 0, .14);
  if (magnet) {
    const metal = paint(0xff315e);
    piece(group, new THREE.TorusGeometry(.37,.135,12,24,Math.PI),metal,0,-.04,.25).rotation.z = Math.PI;
    for (const x of [-.37,.37]) {
      piece(group, new THREE.CylinderGeometry(.135,.135,.36,14), metal, x,.134,.25);
      piece(group, new THREE.CylinderGeometry(.135,.135,.21,14), paint(0xffffff), x,.42,.25);
    }
  } else {
    piece(group, badge([[-.06,.62],[.35,.62],[.03,.1],[.36,.1],[-.26,-.64],[-.11,-.1],[-.39,-.1]], .1,.035),
      paint(0xffec27), 0,0,.25);
  }
  return group;
}

function obstacle(type) {
  const group = new THREE.Group();
  if (type === 'ball') {
    for (let i = 0; i < 8; i++) {
      const color = [0xff254a,0xffffff,0x008aff,0xffffff,0xffb500,0xffffff,0x19db97,0xffffff][i];
      piece(group, new THREE.SphereGeometry(.76,8,20,i*Math.PI/4,Math.PI/4), paint(color));
    }
  } else if (type === 'cone') {
    const orange = paint(0xff5309);
    piece(group, new THREE.BoxGeometry(1.3,.18,1.3), orange,0,-.62,0);
    for (let i = 0; i < 5; i++) {
      piece(group, new THREE.CylinderGeometry(.46-i*.09,.55-i*.09,.265,24),
        i % 2 ? paint(0xffffff) : orange, 0, -.425+i*.264, 0);
    }
  } else {
    const water = paint(0x16caff);
    for (const [x, z, r] of [[0,0,1.12],[-.72,.6,.61],[.58,-.58,.83]]) {
      piece(group, new THREE.SphereGeometry(r,20,10), water,x,0,z).scale.y = .045;
    }
    const ripple = piece(group, new THREE.TorusGeometry(.72,.04,6,24,3.6), paint(0xcafaff),0,.04,0);
    ripple.rotation.x = -Math.PI/2;
  }
  return group;
}

function rampMaterial() {
  const map = canvasMap(512,256, ctx => {
    ctx.fillStyle = '#0644bc';
    ctx.fillRect(0,0,512,256);
    ctx.strokeStyle = '#37ecff';
    ctx.lineWidth = 18;
    ctx.strokeRect(0,0,512,256);
    ctx.fillStyle = '#ffe227';
    for (const x of [86,256,426]) {
      for (const y of [27,125]) {
        ctx.beginPath();
        ctx.moveTo(x,y);
        for (const [u,v] of [[65,42],[65,87],[0,45],[-65,87],[-65,42]]) ctx.lineTo(x+u,y+v);
        ctx.fill();
      }
    }
  });
  return new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide });
}

function ramp(scene, path, d, material) {
  const vertices = [], uv = [], indices = [];
  for (let i = 0; i <= 6; i++) {
    const p = path(d - 9 + i);
    const h = p.y + .025 + .65 * (i/6) ** 2;
    vertices.push(p.x-5.55,h,p.z, p.x+5.55,h,p.z);
    uv.push(0,i/6,1,i/6);
    const n = i*2;
    if (i) indices.push(n-2,n-1,n,n,n-1,n+1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  piece(scene,geo,material).receiveShadow = true;
}

function gates(scene, path) {
  const checks = canvasMap(512,128,ctx => {
    for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) {
      ctx.fillStyle = (x+y)%2 ? '#111940' : 'white';
      ctx.fillRect(32*x,32*y,32,32);
    }
  });
  const banner = new THREE.MeshLambertMaterial({ map: checks });
  return [FINISH/2, FINISH].map(d => {
    const g = new THREE.Group();
    const p = path(d);
    g.position.set(p.x,p.y,p.z);
    const frame = paint(d === FINISH ? 0xf32443 : 0x1269e8);
    const trim = paint(0xffce24);
    for (const side of [-1,1]) {
      piece(g,new THREE.CylinderGeometry(.43,.53,6.8,16),frame,side*6.4,3.4);
      piece(g,new THREE.CylinderGeometry(.69,.73,1.8,16),trim,side*6.4,.9);
      piece(g,new THREE.SphereGeometry(.65,16,12),trim,side*6.4,6.8);
    }
    piece(g,new THREE.BoxGeometry(12.7,1.69,.64),frame,0,6.3);
    piece(g,new THREE.BoxGeometry(11.9,1.18,.68),banner,0,6.3);
    piece(g,new THREE.CylinderGeometry(1.12,1.12,.38,32),frame,0,6.3,.45).rotation.x = Math.PI/2;
    piece(g,starShape(),trim,0,6.3,.79);
    scene.add(g);
    return g;
  });
}

export function makeObjects(scene, course, path) {
  const rampPaint = rampMaterial();
  const items = [];
  const jumps = [];
  for (const item of course.features) {
    if (item.type === 'jump') {
      ramp(scene, path, item.distance, rampPaint);
      jumps.push(item.distance);
      continue;
    }
    const power = item.type === 'magnet' || item.type === 'turbo';
    const mesh = power ? powerUp(item.type) : obstacle(item.type);
    items.push({ item, mesh, power });
    scene.add(mesh);
  }
  const arches = gates(scene, path);
  const gem = starShape();
  const gold = new THREE.MeshPhongMaterial({
    color: 0xffbd03, emissive: 0xa74400, shininess: 20, specular: 0xfff3a1,
  });
  const stars = Array.from({ length: 4 }, () => piece(scene,gem,gold));
  const droplets = new THREE.InstancedMesh(new THREE.SphereGeometry(.14,8,6),paint(0x5aedff),20);
  droplets.frustumCulled = false;
  scene.add(droplets);
  const drop = new THREE.Object3D();

  // A car climbs the ramp before the automatic jump and blends back to the road.
  function lift(d, jump, player) {
    for (const ramp of jumps) {
      const travel = d - (ramp - 3);
      if (travel >= -6 && travel < 0) return .65 * (1 + travel / 6) ** 2;
      if (travel >= 0 && travel < 15) {
        const lip = .65 * Math.max(0, 1 - travel / 7);
        if (!player) return lip + 1.65 * Math.sin(Math.PI * travel/15);
        return lip + jump * (course.id === 'space' ? 2.35 : 1.82);
      }
    }
    return player ? jump * (course.id === 'space' ? 2.35 : 1.82) : 0;
  }

  function update(race, time, target) {
    const d = race.distance;
    // Hide each arch behind the car before it crosses the chase camera.
    for (const arch of arches) arch.visible = d <= -arch.position.z + 1;
    const hit = race.reaction;
    droplets.visible = hit?.type === 'splash';
    if (droplets.visible) {
      const t = hit.age/.85;
      const p = path(d);
      for (let i = 0; i < droplets.count; i++) {
        const dx = (i%2 ? 1 : -1) * (.8 + t*(2+i%4));
        drop.position.set(p.x + hit.lane*LANE + dx,p.y + 4*t*(1-t)*(1+i%5*.33),p.z + i%3*.5 + t);
        drop.scale.set(1,1.75,1).multiplyScalar(1-t);
        drop.rotation.z = -.2 * dx;
        drop.updateMatrix();
        droplets.setMatrixAt(i,drop.matrix);
      }
      droplets.instanceMatrix.needsUpdate = true;
    }

    for (const {item, mesh, power} of items) {
      const z = item.distance - d;
      const tumble = hit?.type === item.type && item.type !== 'splash' && z <= 2 && z > -20;
      mesh.visible = z < 86 && (tumble || (z > -5 && race.features.includes(item)));
      if (!mesh.visible) continue;
      const p = path(item.distance);
      const water = item.type === 'splash';
      const y = power ? 1.47 + Math.sin(3*time)*.14 : water ? .025 : .76;
      mesh.position.set(p.x + LANE*item.lane, p.y+y, p.z);
      mesh.rotation.set(water ? p.pitch : 0, p.yaw, item.type === 'ball' ? .6 + time : 0);
      if (tumble) {
        const t = hit.age/.85;
        const side = item.lane === 1 ? -1 : 1;
        mesh.position.x += side * 5*t;
        mesh.position.y += (item.type === 'ball' ? 4.4 : 3.2)*4*t*(1-t);
        mesh.position.z = -d - 1 - 6*t;
        mesh.rotation.z += side * t*8;
        mesh.scale.setScalar(1-t*t);
      } else target(mesh.position, item.lane, z);
    }
    stars.forEach((star,i) => {
      const row = race.stars[i];
      const z = row?.distance - d;
      star.visible = !!row && z < 83 && z >= -1;
      if (!star.visible) return;
      const p = path(row.distance);
      const pull = race.magnet ? THREE.MathUtils.smoothstep(23-z,0,19) : 0;
      star.position.set(p.x + LANE*THREE.MathUtils.lerp(row.lane, race.lane, pull),
        p.y + 1.47 + .14 * Math.sin(time*4 + row.distance),p.z);
      star.rotation.set(-.1,.72*Math.sin(time*3 + row.distance),.13*Math.sin(time*4));
      star.scale.setScalar(1 + Math.min(.62, Math.max(0,z-8)*.021));
      target(star.position, row.lane, z);
    });
  }
  return { update, lift };
}
