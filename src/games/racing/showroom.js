import * as THREE from '../../vendor/three/three.module.min.js';
import { makeCar } from './models.js';

// A soft contact shadow turns with the tyres. The outer shadow stays under the podium.
function shadow(width, depth, y) {
  const image = document.createElement('canvas');
  image.width = image.height = 128;
  const ctx = image.getContext('2d');
  const fade = ctx.createRadialGradient(64, 64, 12, 64, 64, 64);
  fade.addColorStop(0, '#071532ef');
  fade.addColorStop(.62, '#0b2256a8');
  fade.addColorStop(1, '#05154000');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 128, 128);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(image), transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  return mesh;
}

function podium() {
  const base = new THREE.Group();
  function disc(radius, y, height, color, glow = false) {
    const material = glow
      ? new THREE.MeshBasicMaterial({ color })
      : new THREE.MeshPhongMaterial({ color, shininess: 24 });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 96), material);
    ring.position.y = y - height / 2;
    base.add(ring);
  }
  base.add(shadow(5.55, 5.55, -.26));
  disc(2.16, -.14, .11, 0x0f2367);
  disc(2.24, -.095, .06, 0x30edff, true);
  disc(2.25, -.025, .078, 0x1464ed);
  disc(2.23, -.018, .02, 0xffffff, true);
  disc(2.16, -.013, .01, 0x58caff);
  disc(2.05, -.008, .01, 0xffffff, true);
  disc(2.01, 0, .01, 0xc9eaff);
  return base;
}

function release(group) {
  const resources = new Set();
  group.traverse(({ geometry, material }) => {
    if (geometry) resources.add(geometry);
    if (material) resources.add(material);
    if (material?.map) resources.add(material.map);
  });
  for (const resource of resources) resource.dispose();
}

/** The garage owns one WebGL context and one car at a time. */
export function openShowroom(stage, onLost) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-3, 3, 2, -1, .1, 25);
  camera.position.set(0, 3, 10);
  camera.lookAt(0, 0, 0);
  const sun = new THREE.DirectionalLight(0xfff3df, 2.25);
  sun.position.set(-4, 7, 5);
  const rim = new THREE.DirectionalLight(0xaff5ff, 2.1);
  rim.position.set(3, 5, -4);
  const turntable = new THREE.Group();
  scene.add(sun, rim, new THREE.HemisphereLight(0xffffff, 0xffe5f1, 1.85), podium(), turntable);
  turntable.add(shadow(3.3, 4.35, .012));
  let model, selected, frame, started, last;
  function resize() {
    const ratio = stage.clientWidth / stage.clientHeight;
    if (!model || !ratio || !Number.isFinite(ratio)) return;
    renderer.setSize(stage.clientWidth, stage.clientHeight, false);
    const top = Math.max(1.9, new THREE.Box3().setFromObject(model).max.y + .26);
    const height = Math.max(top + 1.02, 4.9 / ratio);
    camera.left = -height * ratio / 2;
    camera.right = -camera.left;
    camera.top = (height + top - 1.02) / 2;
    camera.bottom = camera.top - height;
    camera.updateProjectionMatrix();
  }
  // Sweep slowly between front three-quarter views so the headlights stay in sight.
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < 32) return;
    last = now;
    turntable.rotation.y = Math.PI - .91 * Math.cos((now - started) * .0005 + .15);
    renderer.render(scene, camera);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  canvas.addEventListener('webglcontextlost', onLost);
  return {
    select(id) {
      if (id === selected) return;
      selected = id;
      if (model) {
        turntable.remove(model);
        release(model);
      }
      model = makeCar(id);
      const contact = shadow(.88, 1.26, .02);
      for (const wheel of model.userData.wheels) {
        const patch = contact.clone();
        patch.position.set(wheel.position.x, .02, wheel.position.z);
        model.add(patch);
      }
      turntable.add(model);
      resize();
      started = performance.now();
      last = -Infinity;
      cancelAnimationFrame(frame);
      draw(started);
      stage.append(canvas);
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.remove();
      release(scene);
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
