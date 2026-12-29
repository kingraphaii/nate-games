import * as THREE from '../../vendor/three/three.module.min.js';
import { makeCar } from './models.js';

// Use the road's projected positions and widths so both renderers share hit tests.
export function createScene(road, names, onLost) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  canvas.className = 'r-models';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, .1, 12000);
  camera.position.z = 6000;
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.2);
  sun.position.set(-4, 8, 5);
  const rim = new THREE.DirectionalLight(0xb9eaff, 1.7);
  rim.position.set(3, 4, -5);
  scene.add(sun, rim, new THREE.HemisphereLight(0xffffff, 0xffd7d0, 1.8));

  const cars = new Map(names.map(name => [name, makeCar(name)]));
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI * i / 5;
    const r = i % 2 ? .235 : .435;
    const x = Math.sin(angle) * r, y = Math.cos(angle) * r;
    if (i) shape.lineTo(x, y);
    else shape.moveTo(x, y);
  }
  shape.closePath();
  const gem = new THREE.ExtrudeGeometry(shape, {
    depth: .09, bevelThickness: .065, bevelSize: .045, bevelSegments: 3,
  });
  gem.center();
  const gold = new THREE.MeshPhongMaterial({ color: 0xffb208, specular: 0xfff4a2, shininess: 15 });
  const stars = Array.from({ length: 4 }, () => new THREE.Mesh(gem, gold));
  scene.add(...cars.values(), ...stars);
  let used = 0;
  let distance = 0;
  canvas.addEventListener('webglcontextlost', onLost);
  road.after(canvas);

  return {
    resize(width, height) {
      renderer.setSize(width, height, false);
      camera.right = width;
      camera.bottom = -height;
      camera.updateProjectionMatrix();
    },
    begin(d) {
      distance = d;
      used = 0;
      for (const car of cars.values()) car.visible = false;
      for (const star of stars) star.visible = false;
    },
    car(name, x, y, w, z, turn, lift) {
      const model = cars.get(name);
      model.visible = true;
      model.position.set(x, -y + w * .12, z === 0 ? 2400 : -z * 20);
      model.scale.setScalar(w / 2.18);
      const yaw = (x / camera.right - .5) * .3 - turn * 1.7;
      model.rotation.set(.22 + lift * .1, yaw, -turn * .45);
      for (const wheel of model.userData.wheels) wheel.rotation.x = -(distance + z) * 3;
    },
    star(x, y, size, z) {
      const star = stars[used++];
      star.visible = true;
      star.position.set(x, -y, 1200 - z * 4);
      star.scale.setScalar(size);
      star.rotation.set(.16, Math.sin(distance * .24 + used) * .65, .12);
    },
    render() {
      renderer.render(scene, camera);
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.remove();
      const resources = new Set();
      scene.traverse(object => {
        if (!object.isMesh) return;
        resources.add(object.geometry);
        resources.add(object.material);
      });
      for (const resource of resources) resource.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
