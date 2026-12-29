import * as THREE from '../../vendor/three/three.module.min.js';
import { makeCar } from './models.js';
import { canvasMap, coursePath, LANE, makeRoad } from './road.js';
import { makeScenery } from './scenery.js';
import { makeSky } from './sky.js';
import { makeObjects } from './objects.js';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

function lighting(scene, id) {
  const night = id === 'space';
  const sunset = id === 'bay';
  const sun = new THREE.DirectionalLight(night ? 0xe5eaff : sunset ? 0xffdfa0 : 0xfff3d9, 2.15);
  const rim = new THREE.DirectionalLight(night ? 0x46dfff : 0xfffaff, 1.2);
  rim.position.set(3, 4, -6);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -23, right: 23, bottom: -23, top: 23, near: 1, far: 93 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -.00035;
  sun.shadow.normalBias = .035;
  scene.add(sun, sun.target, rim, new THREE.HemisphereLight(
    night ? 0xcebaff : 0xdaf3ff, night ? 0x974eff : 0xffdddf, 1.76));
  return p => {
    sun.target.position.set(p.x, p.y, p.z - 9);
    sun.position.copy(sun.target.position).add(new THREE.Vector3(-26, 39, 18));
  };
}

function fleet(scene, names) {
  const shadow = canvasMap(128, 128, ctx => {
    const blur = ctx.createRadialGradient(64,64,24,64,64,64);
    blur.addColorStop(0, '#09112bce');
    blur.addColorStop(1, '#080e2d00');
    ctx.fillStyle = blur;
    ctx.fillRect(0,0,128,128);
  });
  return names.map(name => {
    const model = makeCar(name);
    const contact = new THREE.Mesh(new THREE.PlaneGeometry(3.55, 5.05),
      new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }));
    contact.geometry.rotateX(-Math.PI/2);
    scene.add(model,contact);
    return { model, contact, paint: model.userData.wheels[0].material };
  });
}

// A ribbon of colour stretches behind the two exhausts as the boost builds.
function exhaust(scene) {
  const map = canvasMap(128,256,ctx => {
    const g = ctx.createLinearGradient(0,0,0,256);
    g.addColorStop(0,'#fff');
    g.addColorStop(.23,'#fffac3');
    g.addColorStop(.5,'#ffb912bb');
    g.addColorStop(1,'#ff4d0e00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(12,0);
    ctx.lineTo(116,0);
    ctx.lineTo(64,256);
    ctx.fill();
  });
  const geometry = new THREE.PlaneGeometry(.52,1).rotateX(-Math.PI/2).translate(0,0,.5);
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const flames = new THREE.Group();
  for (const x of [-.38,.38]) {
    const jet = new THREE.Mesh(geometry,material);
    jet.position.set(x,.34,1.28);
    flames.add(jet);
  }
  const rainbow = canvasMap(192, 256, ctx => {
    const colors = ['#ff4171', '#ff982e', '#fff156', '#47ffa3', '#34d7ff', '#bc7bff'];
    colors.forEach((color, i) => {
      const stripe = ctx.createLinearGradient(0, 0, 0, 256);
      stripe.addColorStop(0, '#fffce3');
      stripe.addColorStop(.12, color);
      stripe.addColorStop(.45, color + 'df');
      stripe.addColorStop(1, color + '00');
      ctx.fillStyle = stripe;
      ctx.fillRect(i * 32, 0, 32, 256);
    });
  });
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(1.17, 1).rotateX(-Math.PI/2).translate(0, 0, .5),
    new THREE.MeshBasicMaterial({ map: rainbow, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  ribbon.position.set(0, .33, 1.24);
  flames.add(ribbon);
  scene.add(flames);
  return (car, race, time) => {
    flames.visible = race.boost > 0 || race.turbo > 0 || race.jump > 0;
    if (!flames.visible) return;
    flames.position.copy(car.position);
    flames.rotation.copy(car.rotation);
    const pulse = .95 + .12 * Math.sin(time * 46);
    const intensity = Math.max(race.turbo, race.jump);
    ribbon.visible = intensity > 0;
    ribbon.scale.z = (4.8 + pulse) * Math.min(1, intensity * 4);
    ribbon.rotation.x = .38 * race.jump - (race.airTime ? (race.airTime - .6) * .39 : 0);
    for (const jet of flames.children) {
      if (jet === ribbon) continue;
      jet.visible = !ribbon.visible;
      jet.scale.z = pulse * Math.min(1, race.boost * 3) * 1.5;
    }
  };
}

function buildWorld(scene, course, names) {
  const camera = new THREE.PerspectiveCamera(46, 1, .22, 340);
  const path = coursePath(course);
  const lights = lighting(scene,course.id);
  const sky = makeSky(scene,course.id);
  const road = makeRoad(scene,path,course);
  const scenery = makeScenery(scene,course,path);
  const objects = makeObjects(scene,course,path);
  const vehicles = fleet(scene,names);
  const boost = exhaust(scene);
  let width, height, time = 0, lastTime = 0, follow = 0, rush = 0;
  const targets = [];
  const projection = new THREE.Vector3();
  let distance = 0;

  function target(point, lane, z) {
    if (z < 0 || z > 56) return;
    projection.copy(point).project(camera);
    const radius = Math.max(24, height * camera.projectionMatrix.elements[5] * .62 / (z + 8));
    targets.push({ x: (1+projection.x)*width/2, y: (1-projection.y)*height/2, radius, lane, z });
  }

  function laneAt(x,y) {
    let near;
    for (const item of targets) {
      if (Math.hypot(x-item.x,y-item.y) <= item.radius && (!near || item.z < near.z)) near = item;
    }
    if (near) return near.lane;
    // A tap on bare tarmac uses the lane nearest the pointer in screen space.
    // Project only on a tap, so the normal animation has no sampling cost.
    let best = Infinity, lane = 0;
    for (let d = distance; d <= distance + 38; d += 1) {
      const p = path(d);
      for (let i = -1; i <= 1; i++) {
        projection.set(p.x + i * LANE, p.y, p.z).project(camera);
        const dx = x - (1 + projection.x) * width / 2;
        const dy = y - (1 - projection.y) * height / 2;
        const score = dx * dx + dy * dy;
        if (score < best) {
          best = score;
          lane = i;
        }
      }
    }
    return lane;
  }

  function drive(car, index, race) {
    const { model, contact, paint } = vehicles[index];
    const z = car.distance - race.distance;
    const driver = index === 0;
    // Keep a passed rival out of the chase camera.
    // A rival yields when our car crosses its lane during a pass.
    const gap = Math.hypot(z / 3.4, (car.lane - race.lane) * LANE / 2.25);
    const clearance = driver ? 1 : Math.min(smoothstep(z,-3,-.7), smoothstep(gap,.38,1.1));
    model.visible = contact.visible = clearance > .01;
    if (!model.visible) return;
    const p = path(car.distance);
    const lift = objects.lift(car.distance, race.jump, driver);
    const steer = driver ? clamp(race.target - race.lane,-1,1) : 0;
    const hop = driver && race.airTime ? (race.airTime - .6) * .39 : 0;
    model.position.set(p.x + car.lane * LANE, p.y + lift + .025, p.z);
    model.rotation.set(p.pitch + hop,p.yaw - steer*.26,-steer*.085,'YXZ');
    for (const wheel of model.userData.wheels) wheel.rotation.x = -car.distance / .39;
    contact.position.copy(model.position);
    contact.position.y = p.y + .032;
    contact.rotation.set(p.pitch,p.yaw,0,'YXZ');
    contact.material.opacity = clearance * .95 / (1 + lift);
    if (!driver) {
      paint.transparent = clearance < 1;
      paint.opacity = clearance;
    }
  }

  function draw(race) {
    const now = performance.now()/1000;
    const dt = Math.min(.06,now-lastTime);
    lastTime = now;
    time += dt;
    distance = race.distance;
    const d = distance;
    const p = path(d);
    // Narrow screens need more lead room and closer horizontal tracking.
    const portrait = 1 - smoothstep(camera.aspect,.6,1.8);
    const angle = Math.max(.42, .475 / camera.aspect);
    follow = lerp(follow, race.lane, 1 - Math.exp(-6*dt));
    rush = lerp(rush, race.turbo ? 1 : race.boost ? .4 : 0, 1-Math.exp(-4*dt));
    camera.fov = THREE.MathUtils.radToDeg(2*Math.atan(angle)) + rush * 5;
    camera.updateProjectionMatrix();
    const look = path(d + 9);
    const yaw = -Math.atan((look.x - p.x)/9);
    const slope = Math.atan((look.y - p.y)/9);
    const back = 8.25 + 2.8*portrait;
    const lift = objects.lift(d,race.jump,true);
    const lag = clamp(race.lane - follow, -.32, .32);
    const offset = (race.lane - lag)*LANE*(.32+.36*portrait);
    const elevation = (back - 1.25)*angle*(1.12-.21*portrait);
    camera.position.set(p.x + back*Math.sin(yaw) + offset,
      p.y + elevation - back*Math.sin(slope) + lift*.46, p.z + back*Math.cos(yaw));
    camera.rotation.set(slope - angle*(.245 + .13*portrait),yaw,0,'YXZ');
    camera.updateMatrixWorld();
    sky(camera,time);
    lights(p);
    scenery(d,time);
    road(time);
    targets.length = 0;
    objects.update(race,time,target);
    drive(race,0,race);
    race.rivals.forEach((car,i) => drive(car,i+1,race));
    boost(vehicles[0].model,race,time);
  }
  return {
    camera, draw, laneAt,
    resize(w,h) { width=w; height=h; camera.aspect=w/h; },
  };
}

export function createScene(road, course, names, onLost) {
  const canvas = document.createElement('canvas');
  // A software renderer can still draw the full course. Avoid multisampling
  // and the extra shadow pass when the browser flags slow WebGL support.
  const fast = canvas.getContext('webgl2', { antialias: true, failIfMajorPerformanceCaveat: true });
  const gl = fast || canvas.getContext('webgl2', { antialias: false });
  if (!gl) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl });
  renderer.shadowMap.enabled = !!fast;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  canvas.className = 'r-models';
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  const scene = new THREE.Scene();

  function dispose() {
    canvas.removeEventListener('webglcontextlost',onLost);
    canvas.remove();
    const resources = new Set();
    scene.traverse(node => {
      if (node.isInstancedMesh || node.isLight && node.dispose) resources.add(node);
      if (node.geometry) resources.add(node.geometry);
      if (node.material) resources.add(node.material);
      if (node.material?.map) resources.add(node.material.map);
    });
    for (const resource of resources) resource.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  try {
    const world = buildWorld(scene,course,names);
    canvas.addEventListener('webglcontextlost',onLost);
    return {
      resize(w,h) {
        if (!w || !h) return;
        renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt((fast ? 1900000 : 520000)/(w*h))));
        renderer.setSize(w,h,false);
        world.resize(w,h);
      },
      draw(race) {
        world.draw(race);
        renderer.render(scene,world.camera);
        if (!canvas.isConnected) road.after(canvas);
      },
      laneAt: world.laneAt,
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
