import * as THREE from '../../vendor/three/three.module.min.js';

const { PI, sin, cos } = Math;
const white = 0xfff8ec, gold = 0xffbb1f, cherry = 0xf3354e, ink = 0x262650;
const mint = 0x39cfab, aqua = 0x23c9ef, wood = 0x98512f, pink = 0xff438d;

// Bake the small toy parts into one coloured mesh per stretch of road.
// Keep moving parts in their own local coordinates so each has one pivot.
function bake(parts, material) {
  let vertices = 0, indices = 0;
  for (const { shape } of parts) {
    vertices += shape.attributes.position.count;
    indices += shape.index.count;
  }
  const positions = new Float32Array(vertices * 3);
  const normals = new Float32Array(vertices * 3);
  const colors = new Uint8Array(vertices * 3);
  const faces = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  const point = new THREE.Vector3(), normal = new THREE.Matrix3();
  let base = 0, index = 0;
  for (const { shape, matrix, color } of parts) {
    normal.getNormalMatrix(matrix);
    const { position, normal: direction } = shape.attributes;
    for (let i = 0; i < position.count; i++) {
      const offset = 3 * (base + i);
      point.fromBufferAttribute(position, i).applyMatrix4(matrix).toArray(positions, offset);
      point.fromBufferAttribute(direction, i).applyNormalMatrix(normal).toArray(normals, offset);
      colors[offset] = Math.round(color.r * 255);
      colors[offset + 1] = Math.round(color.g * 255);
      colors[offset + 2] = Math.round(color.b * 255);
    }
    for (const face of shape.index.array) faces[index++] = base + face;
    base += position.count;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3, true));
  geometry.setIndex(new THREE.BufferAttribute(faces, 1));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function makeScenery(scene, course, path) {
  const { id } = course;
  const bay = id === 'bay', snow = id === 'snow', jungle = id === 'jungle';
  const candy = id === 'candy', space = id === 'space';
  const paint = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x24202f, shininess: 23 });
  const shade = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  const sphere = new THREE.SphereGeometry(1, 10, 7);
  const bead = new THREE.SphereGeometry(1, 6, 4);
  const cube = new THREE.BoxGeometry();
  const gable = cube.clone();
  const corners = gable.attributes.position;
  for (let i = 0; i < corners.count; i++) {
    if (corners.getY(i) > 0) corners.setX(i, 0);
  }
  // Taper each sail panel towards the mast. The panels meet at full width.
  const sails = Array.from({ length: 6 }, (_, i) => {
    const panel = cube.clone();
    const points = panel.attributes.position;
    for (let v = 0; v < points.count; v++) {
      const w = points.getY(v) > 0 ? 5.1 - i : 6.1 - i;
      points.setX(v, (points.getX(v) + .5) * w * .43);
    }
    panel.computeVertexNormals();
    return panel;
  });
  const hoop = new THREE.TorusGeometry(1, .1, 6, 20);
  const molds = new Map();
  const sections = new Map();
  const moving = [];
  const frame = new THREE.Object3D();
  let matrix, parts;
  let seed = 83;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = list => list[Math.floor(random() * list.length)];

  function transform(x, y, z, w, h, depth, rx, ry, rz) {
    frame.position.set(x, y, z);
    frame.scale.set(w, h, depth);
    frame.rotation.set(rx, ry, rz, 'YXZ');
    frame.updateMatrix();
    return new THREE.Matrix4().multiplyMatrices(matrix, frame.matrix);
  }
  function group(x, y, z, scale, yaw, tilt, build) {
    const parent = matrix;
    matrix = transform(x, y, z, scale, scale, scale, 0, yaw, tilt);
    build();
    matrix = parent;
  }
  function animate(tick, build) {
    const parent = matrix, batch = parts;
    matrix = new THREE.Matrix4();
    parts = [];
    build();
    const mesh = bake(parts, paint);
    const pivot = new THREE.Group();
    pivot.applyMatrix4(parent);
    pivot.add(mesh);
    scene.add(pivot);
    moving.push({ mesh, tick, d: -pivot.position.z });
    matrix = parent;
    parts = batch;
  }
  function part(shape, color, x, y, z, w, h, depth, rz = 0, ry = 0, rx = 0) {
    parts.push({ shape, color: new THREE.Color(color), matrix: transform(x, y, z, w, h, depth, rx, ry, rz) });
  }
  function ball(color, x, y, z, w, h = w, depth = w, ...angles) {
    part(w < .48 ? bead : sphere, color, x, y, z, w, h, depth, ...angles);
  }
  const box = (...args) => part(cube, ...args);
  function tube(color, x, y, z, base, top, height, tilt = 0, count = 12, rx = 0) {
    const ratio = top / base;
    const key = count + '/' + ratio;
    if (!molds.has(key)) molds.set(key, new THREE.CylinderGeometry(ratio, 1, 1, count));
    part(molds.get(key), color, x, y, z, base, height, base, tilt, 0, rx);
  }

  // Follow the slope at the edge of each contact shadow.
  function place(d, offset, size, build, radius = 0, yaw = -Math.sign(offset) * .46, lift = 0) {
    const key = Math.floor(d / 24);
    if (!sections.has(key)) sections.set(key, { parts: [], positions: [], colors: [], faces: [] });
    const batch = sections.get(key);
    const p = path(d);
    const x = p.x + offset;
    parts = batch.parts;
    matrix = new THREE.Matrix4();
    group(x, p.y - .1 + lift, -d, size, yaw, 0, build);
    if (!radius) return;
    const first = batch.positions.length / 3;
    batch.positions.push(x, p.y - .071, -d);
    batch.colors.push(.018, .018, .065, .39);
    for (let i = 0; i < 12; i++) {
      const a = PI * i / 6;
      const s = d + size * radius * sin(a) * .78;
      batch.positions.push(x + size * radius * cos(a), path(s).y - .071, -s);
      batch.colors.push(.018, .018, .065, 0);
      batch.faces.push(first, first + 1 + i, first + 1 + (i + 1) % 12);
    }
  }

  function appleTree() {
    tube(wood, 0, 1.3, 0, .49, .28, 3.1, 0, 8);
    for (const side of [-1, 1]) {
      tube(wood, .54 * side, 2, 0, .23, .17, 1.6, -side * .8, 6);
      ball(0x40aa37, side * 1.06, 3.35, .06, 1.41, 1.5, 1.43);
    }
    ball(pick([0x8ac91e, 0x64c729, 0x96d02a]), -.16, 4.45, -.12, 1.83, 1.98, 1.77);
    ball(0x70bf29, .1, 3.49, .91, 1.34, 1.25, 1.04);
    for (const [x, y, z] of [[-1.49, 3.65, 1.4], [.62, 3, 1.78], [1.35, 4.27, 1.14], [-.35, 5.14, 1.51]]) {
      ball(cherry, x, y, z, .28);
      ball(0x297941, x + .1, y + .29, z, .17, .08, .08, .65);
    }
  }

  function palm() {
    for (let i = 0; i < 7; i++) {
      tube(i % 2 ? 0xc57536 : 0x995432, -.19 * i, .38 + i * .8, 0, .33, .4, 1, .22, 8);
    }
    group(-1.2, 5.94, 0, 1, 0, 0, () => {
      for (let i = 0; i < 10; i++) {
        group(0, 0, 0, 1, i * PI / 5, i % 2 ? .54 : -.13, () => {
          const green = i % 2 ? 0x78c829 : 0x15ab63;
          ball(green, 1.18, .23, 0, 1.55, .29, .84, .15);
          ball(green, 2.48, -.2, 0, 1.16, .21, .67, -.75);
        });
      }
      for (const x of [-.42, .42, 0]) ball(wood, x, x ? -.36 : -.75, .46, .41);
    });
  }

  function pine() {
    tube(wood, 0, 1, 0, .42, .37, 2.3);
    for (let i = 0; i < 3; i++) {
      const y = 2.43 + i * 1.48, r = 2.15 - i * .37;
      tube(0x16817b, 0, y, 0, r, .1, 2.95);
      tube(0xf0faff, 0, y + .47, 0, r * .94, .09, 2.75);
    }
  }

  function flowers() {
    const color = pick([cherry, gold, white, pink]);
    for (let i = -1; i <= 1; i++) {
      const y = i ? .63 : .96;
      ball(0x258d53, i * .48, y * .42, 0, .17, .54, .19, -.61 * i);
      const x = i * .71;
      for (let j = 0; j < 5; j++) {
        const a = j * PI * .4;
        ball(i ? color : white, x + .22 * sin(a), y + .22 * cos(a), .09, .17, .22, .14, -a);
      }
      ball(gold, x, y, .24, .17);
    }
  }

  function cottage() {
    box(snow ? 0xb26038 : 0xffd67e, 0, 1.58, 0, 5.4, 3.8, 4.2);
    for (const side of [-1, 1]) {
      box(snow ? white : cherry, side * 1.66, 4.45, 0, 4.32, .54, 5.4, -side * .66);
      box(wood, side * 1.69, 4.17, 0, 4.31, .18, 5.3, -side * .66);
      box(white, side * 1.78, 1.85, 2.13, 1.24, 1.46, .24);
      box(snow ? gold : aqua, side * 1.78, 1.85, 2.28, 1, 1.2, .09);
      box(white, side * 1.78, 1.85, 2.37, .12, 1.25, .08);
      box(white, side * 1.78, 1.85, 2.37, 1, .12, .08);
      box(cherry, side * 1.78, 1.11, 2.3, 1.47, .21, .49);
      box(wood, side * 2.71, 1.7, 0, .23, 3.6, 4.34);
    }
    part(gable, snow ? 0xb26038 : 0xffd67e, 0, 4.62, 0, 5.4, 2.24, 4.2);
    ball(white, 0, 4.35, 2.1, .69, .69, .18);
    ball(aqua, 0, 4.35, 2.21, .49, .49, .15);
    box(0x147ea6, 0, 1.23, 2.17, 1.38, 2.58, .28);
    ball(gold, .43, 1.1, 2.4, .13);
    box(wood, 1.84, 5.13, -.76, .9, 2.71, .92);
    box(cherry, 1.84, 6.44, -.76, 1.14, .35, 1.14);
    if (snow) group(1.87, 7.2, -.76, 1, 0, 0, () => animate(
      (mesh, t) => {
        mesh.rotation.z = .17 * cos(t);
        mesh.position.y = .26 * sin(1.8 * t);
      },
      () => {
        for (let i = 0; i < 3; i++) ball(white, i * .58, i * .86, 0, .52 + i * .14);
      }
    ));
  }

  function tower() {
    const roof = bay ? 0x147a9b : cherry;
    tube(white, 0, 4, 0, 2.68, 1.6, 8.8);
    if (bay) {
      for (const i of [1, 4, 7]) tube(cherry, 0, i, 0, 2.78 - i * .123, 2.61 - i * .123, 1.34);
    }
    tube(roof, 0, 8.38, 0, 2.15, 2.15, .51);
    tube(bay ? gold : 0xffd47a, 0, 9.53, 0, 1.43, 1.43, 1.94);
    tube(roof, 0, 11.41, 0, 2.19, .2, 2.16);
    ball(gold, 0, 12.53, 0, .41);
    box(wood, 0, 1.31, 2.45, 1.52, 2.69, .36);
    ball(wood, 0, 2.55, 2.42, .78, .79, .22);
    ball(gold, .48, 1.45, 2.7, .16);
    for (let i = 0; i < 8; i++) group(0, 0, 0, 1, i * PI / 4, 0, () => {
      box(roof, 0, 9.5, 1.41, .16, 2.1, .16);
    });
    if (bay) return;
    group(0, 8, 2.47, 1, 0, 0, () => animate(
      (mesh, t) => { mesh.rotation.z = .6 + t * .38; },
      () => {
        for (let i = 0; i < 4; i++) group(0, 0, 0, 1, 0, PI * i / 2, () => {
          box(wood, 0, 2.77, 0, .27, 5.62, .21);
          box(white, .64, 3.47, 0, 1.21, 4.23, .16);
          for (let j = 0; j < 5; j++) box(j === 4 ? cherry : gold, .62, 1.58 + j * .93, .09, 1.28, .16, .15);
          box(gold, 1.23, 3.46, 0, .12, 4.22, .22);
        });
        ball(cherry, 0, 0, 0, .96, .96, .64);
        ball(gold, 0, 0, .54, .47);
      }
    ));
  }

  function balloon() {
    const color = pick([cherry, aqua, pink]);
    for (let i = 0; i < 10; i++) group(0, 0, 0, 1, i * PI / 5, 0, () => {
      ball(i % 2 ? color : gold, 0, 5.7, 2.05, 1.08, 3.47, 1.42, 0, 0, .24);
    });
    ball(color, 0, 5.64, 0, 2.4, 3.48, 2.4);
    tube(wood, 0, .35, 0, .71, .89, 1.09);
    tube(gold, 0, 1, 0, .98, .98, .28);
    for (const side of [-1, 1]) box(wood, side, 1.92, 0, .12, 2.36, .12, -.23 * side);
  }

  function parasol() {
    tube(wood, 0, 1.36, 0, .1, .1, 3);
    const color = pick([cherry, pink, aqua]);
    for (let i = 0; i < 8; i++) group(0, 2.74, 0, 1, i * PI / 4, 0, () => {
      ball(i % 2 ? white : color, 1, 0, 0, 1.41, .25, .83, -.4);
    });
    ball(gold, 0, 3.29, 0, .23);
    ball(cherry, 1, .51, .81, .51);
    tube(white, 1, .51, .81, .53, .53, .21, .46);
  }

  function boat() {
    ball(cherry, 0, .35, 0, 3.34, .85, 1.46);
    ball(white, 0, .81, 0, 3.17, .48, 1.26);
    tube(wood, 0, 4.34, 0, .08, .08, 6.5);
    for (const side of [-1, 1]) {
      const color = side > 0 ? gold : aqua;
      sails.forEach((panel, i) => {
        part(panel, i === 2 ? color : white, side * .12, 1.99 + .91 * i, 0, 1, .91, 1, 0, side < 0 ? PI : 0);
      });
    }
    box(cherry, .68, 7.61, 0, 1.43, .76, .16);
  }

  function snowman() {
    const scarf = pick([cherry, 0x8f3cf4, 0x0395d9]);
    ball(white, 0, .98, 0, 1.25);
    ball(white, 0, 2.6, 0, .98);
    tube(scarf, 0, 1.86, 0, 1, 1, .43);
    box(scarf, .56, 1.44, .98, .49, 1.2, .26, .3);
    tube(ink, 0, 3.4, 0, 1.08, 1.08, .18);
    tube(ink, 0, 3.98, 0, .67, .74, 1.08);
    tube(scarf, 0, 3.69, 0, .71, .73, .32);
    for (const side of [-1, 1]) {
      ball(ink, side * .36, 2.83, .87, .106);
      ball(pink, side * .58, 2.5, .78, .15, .1, .09);
      tube(wood, side * 1.32, 1.55, 0, .09, .08, 1.71, -.96 * side);
    }
    tube(0xff7516, 0, 2.56, 1.18, .19, 0, .76, 0, 8, PI / 2);
    for (const y of [.65, 1.18, 1.54]) ball(ink, 0, y, 1.26 - (y - 1) ** 2 * .53, .12);
  }

  function dinosaur() {
    const skin = pick([0x3fc99a, 0xff9254, 0x6ea9ee]);
    ball(skin, 0, 2.61, 0, 3.15, 2.34, 2.16);
    ball(0xffe78f, 0, 2.32, 1, 2.51, 1.82, 1.38);
    ball(skin, -3.51, 2.5, 0, 2.72, .71, .82, -.27);
    for (let i = 0; i < 6; i++) {
      ball(cherry, -4.93 + i * 1.23, 3.81 + .21 * i + .21 * cos(i * 1.31), 0, .61, .83, .41);
    }
    for (const x of [-1.76, 1.76]) for (const z of [-1.19, 1.19]) {
      tube(skin, x, .87, z, .73, .58, 1.96);
      for (const dx of [-.31, .04, .39]) ball(white, x + dx, .22, z + .55, .21, .26, .2);
    }
    ball(skin, 2.51, 5.18, 0, 1.22, 3.47, 1.29, -.31);
    group(3.4, 8.33, 0, 1, .22, 0, () => animate(
      (mesh, t) => { mesh.rotation.z = .12 * sin(1.8 * t); },
      () => {
        ball(skin, 0, 0, 0, 2.23, 1.86, 1.86);
        ball(ink, 0, -.65, 1.29, 1.51, .79, .84);
        ball(0xff5871, 0, -.96, 1.51, .91, .42, .65);
        ball(skin, 0, -.16, 1.55, 1.84, .8, 1.02);
        for (const side of [-1, 1]) {
          ball(white, side * .88, .7, 1.32, .55, .64, .45);
          ball(ink, side * .87, .67, 1.66, .34, .41, .26);
          ball(white, side * .87 - .11, .81, 1.91, .11);
          ball(ink, side * .46, .04, 2.49, .12, .17, .08);
          ball(pink, side * 1.49, -.22, 2.08, .27, .16, .14);
        }
      }
    ));
  }

  function volcano() {
    tube(0x614566, 0, 6.68, 0, 15.2, 4.9, 18.8);
    tube(0xee4652, 0, 15.61, 0, 6.08, 4.97, 1.85);
    tube(gold, 0, 16.52, 0, 5.13, 5.27, .62);
    for (let i = 0; i < 10; i++) group(0, 0, 0, 1, i * PI / 5, 0, () => {
      const h = random() * 2 + 2;
      ball(0xff5343, 0, 15.34 - h, 5.41 + h * .55, .88, h + .5, .52, 0, 0, -.5);
    });
    for (let i = 0; i < 6; i++) ball(0xfec8ac, 1.2 * i, 19 + i * 2, 0, 2.7 + i * .36);
  }

  function lollipop() {
    const color = pick([pink, aqua, cherry, 0xb34fee]);
    tube(white, 0, 2, 0, .17, .17, 4.5);
    group(0, 4.72, 0, 1, 0, 0, () => animate(
      (mesh, t) => { mesh.rotation.z = .32 * t; },
      () => {
        ball(color, 0, 0, 0, 1.85, 1.85, .72);
        for (let i = 0; i < 41; i++) {
          const a = i * .31, r = i * .039;
          const z = .72 * Math.sqrt(1 - (r / 1.85) ** 2);
          ball(white, r * sin(a), r * cos(a), z, .17 + i * .006, .19, .13, -a);
        }
      }
    ));
  }

  function castle() {
    box(0xff8db5, 0, 2.58, 0, 8, 5.82, 3.3);
    for (let i = -1; i <= 1; i++) {
      const h = i ? 7.73 : 11;
      const color = i ? pink : 0x9937db;
      const x = i * 3.93, z = i ? 1.48 : -.61;
      tube(white, x, h * .47, z, 1.85, 1.85, h * 1.07);
      for (let y = 1; y < h; y += 2) tube(0xff91b8, x, y, z, 1.89, 1.89, .94);
      tube(color, x, h + 2.17, z, 2.29, .24, 4.65);
      for (let j = 0; j < 10; j++) ball(white, x + 1.87 * cos(j * PI / 5), h, z + 1.87 * sin(j * PI / 5), .6);
      ball(gold, x, h + 4.61, z, .6);
      ball(aqua, x, h - 1.94, z + 1.83, .57, .92, .14);
    }
    box(0x863fa4, 0, 1.56, 1.82, 2.52, 3.31, .31);
    ball(0x863fa4, 0, 3.14, 1.84, 1.26, 1.26, .16);
    ball(gold, 0, 3.18, 2.01, .47);
  }

  function crater() {
    tube(0x7956ad, 0, .23, 0, 1.67, 1.19, .73);
    tube(0x3b266d, 0, .61, 0, 1.17, 1.17, .03);
    part(hoop, 0xc0a3ff, 0, .62, 0, 1.22, 1.22, 1.22, 0, 0, PI / 2);
    for (const x of [-.68, .68]) ball(0x9976cf, x, .29, 1.54, .46, .33, .46);
  }

  function crystal() {
    const color = pick([aqua, aqua, 0xb085ff, 0x4ed495]);
    for (const i of [-1, 0, 1]) group(i * .68, 0, 0, i ? .72 : 1, 0, -i * .41, () => {
      tube(i ? 0x5771ff : color, 0, 1.81, 0, .43, .94, 4.12, 0, 5);
      tube(i ? aqua : 0x64ffed, 0, 4.71, 0, .94, 0, 1.68, 0, 5);
    });
  }

  function rocket() {
    tube(ink, 0, .32, 0, 3.77, 3.77, 1.24);
    tube(aqua, 0, .96, 0, 3.72, 3.72, .21);
    tube(ink, 0, 1.79, 0, 1.81, 1.25, 1.61);
    ball(white, 0, 7.21, 0, 2.43, 5.93, 2.43);
    tube(cherry, 0, 12.27, 0, 1.89, .13, 2.94);
    tube(gold, 0, 10.78, 0, 1.99, 1.96, .51);
    for (const i of [-1, 1]) ball(cherry, i * 2.34, 3.95, 0, 1.09, 3.14, 1.21, i * .27);
    ball(ink, 0, 7.83, 2.31, 1.48, 1.48, .31);
    ball(aqua, 0, 7.83, 2.51, 1.24, 1.24, .4);
    ball(white, -.53, 8.36, 2.83, .33);
  }

  function saucer() {
    ball(ink, 0, 0, 0, 4.48, 1.11, 4.48);
    ball(0x81ddff, 0, .61, 0, 2.87, 2.39, 2.87);
    part(hoop, pink, 0, .12, 0, 4.3, 4.3, 4.3, 0, 0, PI / 2);
    for (let i = 0; i < 12; i++) ball(gold, 4 * cos(i * PI / 6), -.48, 4 * sin(i * PI / 6), .36);
    for (const i of [-1, 1]) ball(ink, i * .82, 1.63, 2.48, .28, .49, .25);
  }

  function mound() {
    if (snow) {
      tube(0x7ca0cf, 0, 6.87, 0, 14, .6, 18);
      tube(white, 0, 13.78, 0, 5.43, .15, 7.01);
    } else {
      const colors = space ? [0x4b3989, 0x9f72dd] : candy ? [0xec7bc1, 0xb989ff, mint]
        : jungle ? [0x148369, 0x37b34b] : [0x49b856, 0x9acc35, 0x67bc64];
      ball(pick(colors), 0, -.84, 0, 10, 9 + random() * 8, 11);
      if (candy) ball(white, 0, 9.84, 0, 7.33, 4.37, 7.7);
    }
  }

  function bush() {
    for (let i = -1; i <= 1; i++) {
      const color = snow ? white : candy ? pick([mint, white, gold]) : space ? 0x644db3 : pick([0x30ad57, 0x8ac93d, 0x57b830]);
      ball(color, i * .86, .31, 0, .95, i ? .72 : 1.28, .96);
    }
  }

  const tree = snow ? pine : bay || jungle ? palm : candy ? lollipop : space ? crystal : appleTree;
  const landmark = jungle ? dinosaur : candy ? castle : space ? rocket : snow ? cottage : tower;
  const detail = snow ? snowman : bay ? parasol : space ? crater : flowers;
  for (let i = 0; i < 6; i++) {
    const d = 28 + i * 73, side = bay || !(i % 2) ? -1 : 1;
    place(d, side * 14, snow ? 1.76 : 1, landmark, 5.32, jungle ? -.21 : -side * .43);
    if (jungle) place(d + 32, -side * 29, 1.19, volcano);
    if (id === 'hills' || snow) place(d + 13, -side * 15, 1.18, cottage, 4.61);
    if (bay || space || id === 'hills') {
      const model = bay ? boat : space ? saucer : balloon;
      const lift = bay ? -.19 : 7 + random() * 2;
      place(d + 4, -side * (bay ? 19 : 16), id === 'hills' ? .96 : 1.26, () => animate((mesh, t) => {
        mesh.position.y = (bay ? .08 : .61) * sin(t * 1.51 + i);
        mesh.rotation.z = (bay ? .056 : .18) * cos(t + i);
      }, model), 0, side * .38, lift);
    }
  }
  for (const side of [-1, 1]) {
    if (bay && side > 0) {
      for (let d = 5; d < 408; d += 18) place(d, 8.76, .67, parasol, 1.82, -1.17);
      continue;
    }
    for (let d = 6; d < 448; d += 16) {
      place(d, side * (29 + random() * 13), .83 + random() * .55, mound);
    }
    for (let d = side > 0 ? 5 : 9; d < 424; d += 10 + random() * 6) {
      const nearTower = Math.abs((d + 8.5) % 73 - 36.5) < 8;
      if (!nearTower) {
        const nearStart = d < 21 && side < 0;
        const x = nearStart ? 15 : 10.3 + random() * 3;
        place(d, side * x, nearStart ? .84 : .78 + random() * .57, tree, 3);
      }
      place(d + 3, side * (16 + random() * 6), 1.21 + random() * .55, bush, 2);
    }
    for (let d = side > 0 ? 12 : 4; d < 414; d += 6 + random() * 3) {
      const clump = random() < (snow ? .68 : .53);
      const verge = bay || snow || space || clump ? 9.62 : 8.26;
      place(d, side * (verge + random()), .76 + random() * .48, clump ? bush : detail, 1.84);
      if (snow && !clump) d += 6;
    }
  }

  const stretches = [];
  for (const [key, batch] of sections) {
    const mesh = bake(batch.parts, paint);
    scene.add(mesh);
    let shadow;
    if (batch.faces.length) {
      const disk = new THREE.BufferGeometry();
      disk.setAttribute('position', new THREE.Float32BufferAttribute(batch.positions, 3));
      disk.setAttribute('color', new THREE.Float32BufferAttribute(batch.colors, 4));
      disk.setIndex(batch.faces);
      shadow = new THREE.Mesh(disk, shade);
      scene.add(shadow);
    }
    stretches.push({ d: 24 * key, mesh, shadow });
  }

  sections.clear();
  molds.clear();
  parts = null;

  return (distance, time) => {
    for (const { d, mesh, shadow } of stretches) {
      const ahead = d - distance;
      mesh.visible = ahead > -46 && ahead < 138;
      mesh.castShadow = ahead < 46;
      if (shadow) shadow.visible = ahead > -34 && ahead < 86;
    }
    for (const { d, mesh, tick } of moving) {
      mesh.visible = d > distance - 19 && d < distance + 138;
      mesh.castShadow = d < distance + 46;
      if (mesh.visible) tick(mesh, time);
    }
  };
}
