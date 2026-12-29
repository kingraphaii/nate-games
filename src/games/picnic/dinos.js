import * as THREE from '../../vendor/three/three.module.min.js';

const CREAM = 0xffedb2, IVORY = 0xfff4d5, INK = 0x241a36;
const DINOS = [
  { skin: 0x83d735, shade: 0x338848, crest: 0xff7810, eye: 0x7634ad, y: 1.34, width: .547 },
  { skin: 0x32bbfd, shade: 0x1755b4, crest: 0x2074da, eye: 0x189686, y: 1.12, width: .607 },
  { skin: 0xff5864, shade: 0xb51954, crest: 0xe52864, eye: 0x7b42cb, y: 1.22, width: .648 },
];

// Merge the pieces that move together. Bake a soft shade under each shape.
function sculpt(parent, material, draw, minSides = 12) {
  const coords = [], normals = [], colours = [], indices = [];
  function part(geometry, paint, x, y, z, roll = 0, pitch = 0, yaw = 0) {
    geometry.rotateX(pitch).rotateY(yaw).rotateZ(roll).translate(x, y, z);
    const { position, normal } = geometry.attributes;
    const start = coords.length / 3;
    const colour = new THREE.Color(paint);
    for (let i = 0; i < position.count; i++) {
      const shade = Math.min(1, .93 + .21 * normal.getY(i));
      coords.push(position.getX(i), position.getY(i), position.getZ(i));
      normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      colours.push(colour.r * shade, colour.g * shade, colour.b * Math.sqrt(shade));
    }
    for (const index of geometry.index.array) indices.push(start + index);
    geometry.dispose();
  }
  function oval(paint, x, y, z, w, h, d, roll, pitch, yaw) {
    const size = Math.max(w, h, d);
    const sides = Math.max(minSides, size > .27 ? 30 : size > .1 ? 20 : 12);
    part(new THREE.SphereGeometry(1, sides, sides / 2 + 1).scale(w, h, d), paint, x, y, z, roll, pitch, yaw);
  }
  function horn(paint, x, y, z, width, height, roll = 0, pitch = 0) {
    const profile = [[0, -.25], [.82, -.19], [1, .06], [.94, .26], [.62, .67], [.30, .93], [0, 1]];
    const points = profile.map(([r, h]) => new THREE.Vector2(width * r, height * h));
    part(new THREE.LatheGeometry(points, 14), paint, x, y, z, roll, pitch);
  }
  function line(paint, radius, ...points) {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    part(new THREE.TubeGeometry(path, 12, radius, 8), paint, 0, 0, 0);
    for (const p of [points[0], points.at(-1)]) oval(paint, ...p, radius, radius, radius);
  }
  draw({ oval, horn, line, part });
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function crown({ oval, horn }, index, { skin, shade, crest }) {
  if (index === 0) {
    for (const s of [-1, 1]) {
      oval(skin, s * .501, .205, -.18, .117, .19, .101, -s * .855);
      oval(0xc1ee5c, s * .54, .242, -.112, .066, .126, .041, -s * .855);
    }
    for (let i = -1; i <= 1; i++) {
      horn(crest, i * .176, .411 - .036 * Math.abs(i), -.027, .117, i ? .154 : .211, -i * .42, -.19);
    }
    oval(0xb8f046, 0, .304, .285, .071, .086, .048);
  }
  if (index === 1) {
    // The scalloped frill sits behind the horns.
    oval(shade, 0, .177, -.195, .831, .589, .179);
    for (let i = -3; i <= 3; i++) {
      const a = i * .54;
      const x = .714 * Math.sin(a), y = .186 + .439 * Math.cos(a);
      oval(crest, x, y, -.176, .236, .22, .153, -a);
      oval(0x61e7ff, x, y, -.052, .144, .142, .071);
      oval(0x20a6e9, x, y, -.011, .093, .087, .047);
    }
    for (const s of [-1, 1]) {
      horn(IVORY, s * .406, .283, .221, .106, .339, -s * .41, .43);
    }
    horn(IVORY, 0, -.03, .548, .081, .17, 0, .58);
  }
  if (index === 2) {
    for (let i = -2; i <= 2; i++) {
      const a = i * .486;
      oval(crest, .548 * Math.sin(a), .527 * Math.cos(a), -.115, .17, .194, .138, -a);
    }
    for (let i = -1; i <= 1; i++) {
      oval(0xffa13f, i * .113, .384 - Math.abs(i) * .019, .295, .049, .071, .031, -i * .35, -.56);
    }
  }
}

function face(parts, index, style) {
  const { oval, line } = parts;
  const { skin, width, shade } = style;
  oval(skin, 0, 0, 0, width, index === 2 ? .536 : .468, .438);
  oval(skin, 0, -.13, .154, width * .972, .297, .327);
  oval(CREAM, 0, -.25, .28, .396, .207, .227);
  for (const s of [-1, 1]) {
    const x = s * width * .426;
    const brow = index === 2 ? .027 : 0;
    line(shade, .019, [x - s * .072, .292, .315 + brow], [x, .313, .29 + brow],
      [x + s * .064, .28, .261 + brow]);
    oval(0xff8481, s * width * .701, -.119, .389, .092, .052, .026, s * .13, 0, s * .532);
    oval(0xffc1a6, s * width * .724, -.105, .41, .026, .013, .009);
  }
  oval(skin, 0, -.094, .414, .334, .122, .177);
  for (const s of [-1, 1]) {
    oval(shade, s * .092, -.091, .583, .023, .032, .009, -s * .322);
  }
  crown(parts, index, style);
}

function eyes({ oval }, { width, eye }) {
  for (const s of [-1, 1]) {
    const x = s * width * .417;
    oval(INK, x, .014, .35, .166, .194, .101);
    oval(0xffffff, x, .002, .37, .161, .19, .114);
    oval(eye, x - s * .018, -.004, .445, .125, .155, .066);
    oval(0x140d26, x - s * .019, .011, .469, .11, .125, .061);
    oval(0xffffff, x - s * .019 - .037, .074, .519, .041, .041, .015);
    oval(0xffffff, x - s * .019 + .051, -.016, .526, .021, .021, .011);
  }
}

function mouth({ oval, horn }, index) {
  oval(0x5a1234, 0, 0, 0, .233, .112, .053);
  oval(0xff587a, 0, -.056, .034, .127, .051, .025);
  if (index !== 0) {
    for (const s of [-1, 1]) horn(IVORY, s * .148, .066, .026, .04, index === 2 ? .104 : .06, Math.PI);
  }
}

// Taper the tail along a curve in the XY plane.
function tail({ part, oval, horn }, { skin, crest }) {
  const rows = [[0, .369, .249], [.281, .328, .231], [.472, .3, .179],
    [.641, .304, .144], [.762, .349, .117], [.878, .432, .093],
    [.941, .538, .069], [.969, .617, .048], [.979, .655, .028], [.979, .669, .005]];
  const coords = [], indices = [];
  const count = 16;
  for (let i = 0; i < rows.length; i++) {
    const [x, y, r] = rows[i];
    const [x0, y0] = rows[Math.max(0, i - 1)];
    const [x1, y1] = rows[Math.min(i + 1, rows.length - 1)];
    const a = Math.atan2(y1 - y0, x1 - x0);
    for (let j = 0; j < count; j++) {
      const b = j * Math.PI * 2 / count;
      const width = r * Math.cos(b);
      coords.push(x - Math.sin(a) * width, y + Math.cos(a) * width, r * Math.sin(b));
      const p = i * count + j, q = i * count + (j + 1) % count;
      if (i) indices.push(p - count, q - count, p, q - count, q, p);
    }
  }
  const tail = new THREE.BufferGeometry();
  tail.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
  tail.setIndex(indices);
  tail.computeVertexNormals();
  part(tail, skin, 0, 0, -.284);
  for (let i = 0; i < 3; i++) {
    horn(crest, .497 + .149 * i, .443 + .015 * i, -.303, .073, .115 - i * .014, .19 + .144 * i);
    oval(CREAM, .607 + i * .112, .333 + .024 * i, -.155 - i * .018, .039, .031, .026);
  }
}

function torso({ oval }, index, { skin }) {
  const height = index === 0 ? .335 : .444;
  oval(skin, 0, .478, -.016, .423, height, .343);
  oval(CREAM, 0, .466, .123, .354, height - .052, .27);
  if (index === 0) {
    oval(skin, 0, .922, -.003, .235, .435, .242);
    oval(CREAM, 0, .873, .098, .163, .405, .191);
  } else {
    oval(skin, 0, .797, .023, .341, .231, .24);
  }
}

function limbs({ oval }, index, { skin }, s) {
  const x = s * (index === 1 ? .296 : .322);
  oval(skin, x, .268, .036, .205, .261, .233, -s * .156);
  oval(skin, x, .149, .169, .223, .149, .241);
  for (let i = -1; i <= 1; i++) {
    oval(IVORY, x + i * .103, .084, .377 - Math.abs(i) * .03, .056, .065, .071);
  }
  const arm = index === 2 ? .138 : .193;
  const paw = index === 2 ? .103 : .129;
  const grip = index === 2 ? .242 : .39;
  oval(skin, s * .354, .55, .16, paw, arm, .169, -s * .387);
  oval(skin, s * grip, .568 - arm * .523, .306, paw, paw, paw);
  for (let i = -1; i <= 1; i++) {
    oval(skin, s * grip + i * .053, .531 - arm * .523, .301 + paw * .79, .039, .052, .042);
  }
}

/** Face +Z. Keep the soles at y=0 and measure time in seconds. */
export function makeDino(index) {
  const dino = new THREE.Group();
  const style = DINOS[index];
  const material = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 35, specular: 0x282735 });
  const shiny = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 72, specular: 0x5e5862 });
  const body = sculpt(dino, material, parts => torso(parts, index, style));
  // The head casts a soft shade on the neck and tummy.
  const { position: vertices, color } = body.geometry.attributes;
  for (let i = 0; i < vertices.count; i++) {
    const t = THREE.MathUtils.smoothstep(vertices.getY(i), .51, style.y - .355);
    color.setXYZ(i, color.getX(i) * (1 - .38 * t), color.getY(i) * (1 - .39 * t), color.getZ(i) * (1 - .23 * t));
  }
  const curl = sculpt(dino, material, parts => tail(parts, style));
  const legs = [-1, 1].map(s => sculpt(dino, material, parts => limbs(parts, index, style, s)));
  const head = new THREE.Group();
  dino.add(head);
  sculpt(head, material, parts => face(parts, index, style));
  const gaze = sculpt(head, shiny, parts => eyes(parts, style), 24);
  const smile = sculpt(head, material, parts => mouth(parts, index));
  // Raise the corners of the mouth. Follow the curved cheeks at each end.
  const { position } = smile.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const curve = position.getX(i) ** 2;
    position.setY(i, position.getY(i) + curve * 1.25);
    position.setZ(i, position.getZ(i) - curve * .54);
  }
  smile.geometry.computeVertexNormals();
  function animate(time, moving, bite) {
    const step = Math.sin(time * 13) * moving;
    const breath = Math.sin(time * 3) * .018;
    body.scale.y = 1 + breath + Math.abs(step) * .035;
    curl.rotation.z = Math.sin(time * 4) * .073;
    for (let i = 0; i < 2; i++) {
      const lift = (i ? 1 : -1) * step;
      legs[i].position.set(0, Math.max(0, lift) * .106, lift * .09);
    }
    head.position.set(0, style.y + breath + .026 * Math.abs(step) - bite * .038, .115);
    head.rotation.z = .048 * Math.sin(time * 2.21) - step * .086;
    head.rotation.x = -.06 - .245 * bite;
    gaze.position.y = .069;
    const blink = Math.abs(((time + index * .4) % 3.2) - 2.55);
    gaze.scale.y = Math.max(.056, Math.min(1, blink * 10));
    smile.position.set(0, -.255 - bite * .025, .491);
    smile.scale.set(1 + bite * .14, .842 + bite * .56, 1);
  }
  dino.userData.animate = animate;
  animate(0, 0, 0);
  return dino;
}
