import * as THREE from '../../vendor/three/three.module.min.js';

const skies = {
  hills:  [0xc0f6ff, 0x1485ec, 0xfff7da],
  bay:    [0xffd7a0, 0xd768aa, 0xffdc91],
  snow:   [0xdcfaff, 0x4480ee, 0xfffddd],
  jungle: [0xbff8ef, 0x009cd7, 0xfff8c9],
  candy:  [0xffe0d6, 0xe7479a, 0xffeded],
  space:  [0x9879f7, 0x160a52, 0xd4caff],
};

// The sky moves with the camera. Distant objects retain their compass bearings.
export function makeSky(scene, id) {
  const space = id === 'space';
  const [haze, zenith, sunlight] = skies[id];
  const sky = new THREE.Group();
  scene.add(sky);
  scene.fog = new THREE.Fog(haze, 40, 136);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      haze: { value: new THREE.Color(haze) },
      zenith: { value: new THREE.Color(zenith) },
      sun: { value: new THREE.Color(sunlight) },
      direction: { value: new THREE.Vector3(.48, id === 'bay' ? .105 : .245, -1).normalize() },
    },
    vertexShader: `
      varying vec3 v;
      void main() {
        v = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform vec3 zenith, haze, sun, direction;
      varying vec3 v;
      void main() {
        vec3 ray = normalize(v);
        float h = max(0., ray.y);
        vec3 sky = mix(haze, zenith, 1. - exp(-h * 8.));
        float r = distance(ray, direction);
        sky += sun * (.38 * exp(-r * 6.) + .48 * exp(-r * 25.) + 1. - smoothstep(.044, .047, r));
        gl_FragColor = vec4(sky, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  dome.renderOrder = -100;
  sky.add(dome);
  let seed = 1277;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  if (space) {
    const coords = [];
    for (let i = 0; i < 1600; i++) coords.push((random() - .5) * 400, random() * 120, -132);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
    sky.add(new THREE.Points(geometry, new THREE.PointsMaterial({
      size: 1.8, sizeAttenuation: false, color: 0xfffafa, fog: false,
    })));
    const planet = new THREE.Group();
    planet.position.set(-32, 23, -103);
    planet.rotation.z = .28;
    sky.add(planet);
    const globe = new THREE.SphereGeometry(13, 48, 28);
    const colors = [];
    for (let i = 0; i < globe.attributes.position.count; i++) {
      const y = globe.attributes.position.getY(i);
      const stripe = .5 + .38 * Math.cos(y * 1.45) + .12 * Math.sin(y * 3.2);
      colors.push(...new THREE.Color(0xff5c48).lerp(new THREE.Color(0xffda5b), stripe).toArray());
    }
    globe.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    planet.add(new THREE.Mesh(globe, new THREE.MeshLambertMaterial({ vertexColors: true, fog: false })));
    for (const [inside, outside] of [[15.2, 19.7], [20.4, 21.3], [21.8, 22.1]]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(inside, outside, 70),
        new THREE.MeshBasicMaterial({ color: 0xffc064, side: THREE.DoubleSide, fog: false }));
      ring.rotation.x = Math.PI / 2 - .19;
      planet.add(ring);
    }
  } else {
    const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10),
      new THREE.MeshLambertMaterial({ color: id === 'bay' ? 0xffd4c0 : 0xffffff, fog: false }), 72);
    const transform = new THREE.Object3D();
    let n = 0;
    for (let i = 0; i < 12; i++) {
      const x = (i - 5.5) * 33;
      const y = 16 + random() * 23;
      for (let j = 0; j < 6; j++) {
        const r = 2 + random() * 4;
        transform.position.set(x + j * 4 - 10, y + r * .62, -116 + random() * 5);
        transform.scale.set(r * 1.5, r * .85, r);
        transform.updateMatrix();
        puffs.setMatrixAt(n++, transform.matrix);
      }
    }
    sky.add(puffs);
    if (id === 'candy') {
      for (const x of [-32, 16, 56]) {
        const balloon = new THREE.Group();
        balloon.position.set(x, x === 16 ? 13 : 20, -77);
        balloon.scale.setScalar(x === 16 ? .64 : 1);
        sky.add(balloon);
        const globe = new THREE.SphereGeometry(3, 24, 14).scale(1, 1.12, 1).toNonIndexed();
        const colors = [];
        const uv = globe.attributes.uv;
        for (let i = 0; i < uv.count; i += 3) {
          const u = (uv.getX(i) + uv.getX(i+1) + uv.getX(i+2)) / 3;
          const color = new THREE.Color(Math.floor(u * 12) % 2 ? 0xffe134 : x < 0 ? 0xff2442 : 0x236cff).toArray();
          colors.push(...color, ...color, ...color);
        }
        globe.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        balloon.add(new THREE.Mesh(globe, new THREE.MeshLambertMaterial({ vertexColors: true, fog: false })));
        const basket = new THREE.Mesh(new THREE.CylinderGeometry(.81, .64, 1.2, 8),
          new THREE.MeshLambertMaterial({ color: 0xd77621, fog: false }));
        basket.position.y = -3.85;
        balloon.add(basket);
      }
    }
  }
  return (camera, t) => {
    sky.position.copy(camera.position);
    sky.rotation.y = .045 * Math.sin(t * .08);
  };
}
