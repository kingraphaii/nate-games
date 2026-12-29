import * as THREE from '../../vendor/three/three.module.min.js';

const PAINT = {
  red: 0xf52036, blue: 0x1060ef, gold: 0xffb510,
  dino: 0x84d500, buggy: 0xff6509, rocket: 0xb126f1,
  shark: 0x00bacc, bee: 0xffbf00, dragon: 0x802bea,
};
const GLASS = 0x112751, BLACK = 0x1b2031, CHROME = 0xd0def6, GOLD = 0xffbf00;

// Project the edges of a subdivided box onto rounded corners.
function rounded(w, h, d, r) {
  const box = new THREE.BoxGeometry(w, h, d, 5, 5, 5);
  const { position, normal } = box.attributes;
  const v = new THREE.Vector3();
  const core = new THREE.Vector3();
  const limit = new THREE.Vector3(w, h, d).multiplyScalar(.5).subScalar(r);
  const min = limit.clone().negate();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    core.copy(v).clamp(min, limit);
    v.sub(core);
    if (v.lengthSq() > 0) {
      v.normalize();
      normal.setXYZ(i, v.x, v.y, v.z);
      v.multiplyScalar(r).add(core);
      position.setXYZ(i, v.x, v.y, v.z);
    }
  }
  return box;
}

// Bake each rigid assembly into one draw call with its own vertex colours.
function assembly(material, build) {
  const positions = [], normals = [], colors = [], indices = [];
  function part(geometry, paint, x, y, z, rx = 0, ry = 0, rz = 0) {
    geometry.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    const { position, normal } = geometry.attributes;
    const offset = positions.length / 3;
    const color = new THREE.Color(paint);
    for (let i = 0; i < position.count; i++) {
      positions.push(position.getX(i), position.getY(i), position.getZ(i));
      normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      colors.push(color.r, color.g, color.b);
    }
    if (geometry.index) {
      for (const i of geometry.index.array) indices.push(offset + i);
    } else {
      for (let i = 0; i < position.count; i++) indices.push(offset + i);
    }
    geometry.dispose();
  }
  function box(color, x, y, z, w, h, d, radius = 0, tilt = 0) {
    part(radius ? rounded(w, h, d, radius) : new THREE.BoxGeometry(w, h, d), color, x, y, z, tilt);
  }
  function oval(color, x, y, z, w, h, d, roll = 0) {
    part(new THREE.SphereGeometry(1, 12, 8).scale(w, h, d), color, x, y, z, 0, 0, roll);
  }
  build(part, box, oval);
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Mesh(geometry, material);
}

function star() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    const radius = i % 2 ? .079 : .15;
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * radius, Math.cos(a) * radius);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: .02, bevelThickness: .018, bevelSize: .014, bevelSegments: 2 });
}

/** The car faces -Z. Rotate the wheels about their local X axes. */
export function makeCar(id) {
  const body = PAINT[id];
  const buggy = id === 'buggy';
  const striped = ['red', 'blue', 'gold'].includes(id);
  const car = new THREE.Group();
  const material = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 38, specular: 0x484858 });
  const radius = buggy ? .43 : .36;
  const wheel = assembly(material, (part, box) => {
    part(new THREE.CylinderGeometry(radius, radius, .39, 24), 0x141522, 0, 0, 0, 0, 0, Math.PI / 2);
    for (const side of [-1, 1]) {
      part(new THREE.TorusGeometry(radius - .055, .055, 6, 24), BLACK, side * .19, 0, 0, 0, Math.PI / 2);
      part(new THREE.CylinderGeometry(.215, .215, .03, 16), GOLD, side * .21, 0, 0, 0, 0, Math.PI / 2);
      part(new THREE.CylinderGeometry(.14, .14, .04, 6), BLACK, side * .22, 0, 0, 0, 0, Math.PI / 2);
      box(CHROME, side * .25, 0, 0, .02, .04, .2);
    }
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * i / 7;
      part(new THREE.BoxGeometry(.385, buggy ? .06 : .018, .085), 0x282b39,
        0, radius * Math.cos(a), radius * Math.sin(a), a);
    }
  });
  car.userData.wheels = [];
  for (const side of [-1, 1]) {
    for (const z of [-.91, .91]) {
      const tyre = wheel.clone();
      tyre.position.set(side * .805, radius + (buggy ? .03 : .009), z);
      car.add(tyre);
      car.userData.wheels.push(tyre);
    }
  }

  car.add(assembly(material, (part, box, oval) => {
    box(BLACK, 0, .43, 0, 1.45, .27, 2.68, .13);
    box(body, 0, .71, 0, 1.77, .65, 2.86, .28);
    box(body, 0, 1.08, .13, 1.36, .77, 1.67, .335);
    box(GLASS, 0, 1.15, .13, 1.45, .47, 1.8, .21);
    box(body, 0, 1.38, .13, 1.35, .22, 1.58, .11);
    box(buggy ? CHROME : body, 0, .46, 1.343, 1.54, .25, .27, .12);
    box(BLACK, 0, .33, 1.37, .76, .19, .21, .085);
    part(star(), GOLD, 0, .765, 1.441);
    for (const side of [-1, 1]) {
      const x = side * .56;
      for (const z of [-.91, .91]) {
        oval(buggy ? BLACK : body, side * .81, buggy ? .915 : .765, z, .224, .17, .45);
      }
      oval(body, side * .81, 1.105, -.42, .15, .09, .09);
      oval(GLASS, side * .82, 1.11, -.38, .115, .065, .065);
      oval(0xfff8cc, x, .76, -1.4, .17, .13, .05);
      oval(0x630f28, x, .76, 1.403, .156, .156, .065);
      oval(0xff263a, x, .76, 1.44, .134, .134, .062);
      oval(0xffd38d, x - .031, .808, 1.493, .047, .03, .012);
      part(new THREE.TorusGeometry(.075, .024, 8, 16), CHROME, side * .107, .33, 1.49);
      if (striped || id === 'bee') {
        const stripe = striped ? 0xffffff : BLACK;
        box(stripe, side * .14, 1.491, .13, .155, .009, 1.35);
        box(stripe, side * .14, .782, 1.431, .155, .406, .009);
        box(stripe, side * .14, 1.036, -1.04, .155, .009, .24);
      }
      if (buggy) {
        oval(BLACK, x, 1.46, .37, .17, .17, .09);
        oval(0xffdb65, x, 1.46, .42, .131, .131, .09);
        box(BLACK, x, 1.19, .93, .12, .57, .12, .056, -.29);
      }
      if (id === 'rocket') {
        part(new THREE.CylinderGeometry(.211, .18, 1.42, 18), body, x, 1.33, .35, Math.PI / 2);
        part(new THREE.TorusGeometry(.168, .04, 8, 18), CHROME, x, 1.33, 1.06);
        oval(BLACK, x, 1.33, 1.06, .152, .152, .022);
        oval(0xff3f9a, x, 1.52, .61, .054, .238, .32);
      }
      if (id === 'bee') {
        oval(0x9ff5ff, side * .817, 1.28, .27, .16, .4, .4, -side * .73);
        oval(BLACK, side * .34, 1.52, -.28, .042, .21, .042, -side * .38);
        oval(GOLD, side * .403, 1.7, -.28, .076, .076, .076);
      }
      if (id === 'dragon') {
        for (let i = 0; i < 3; i++) {
          oval(i % 2 ? 0xb754ff : 0xe36df7, side * (.69 + i * .077), 1.31 - i * .109,
            .36, .095, .44 - i * .06, .195, -side * (.6 + i * .21));
        }
        part(new THREE.ConeGeometry(.1, .34, 12), GOLD, side * .38, 1.577, -.21, .39, 0, -side * .29);
      }
      if (id === 'dino') oval(0x459b13, side * .766, .87, 1.35, .068, .057, .035);
      if (id === 'shark') oval(body, side * .811, .895, .26, .31, .076, .25, side * .49);
    }
    if (id === 'dino' || id === 'shark') {
      const shark = id === 'shark';
      for (const z of shark ? [.13] : [-.32, .08, .48]) {
        const fin = new THREE.ConeGeometry(.195, shark ? .53 : .37, 12).scale(.58, 1, shark ? 1.67 : 1);
        part(fin, shark ? 0x00849e : 0xff730e, 0, shark ? 1.628 : 1.56, z, .35);
      }
    }
    if (striped || id === 'dino') {
      for (const x of [-.51, .51]) box(body, x, 1.06, 1.16, .112, .21, .132);
      box(body, 0, 1.181, 1.165, 1.56, .1, .26, .049);
    }
  }));
  return car;
}
