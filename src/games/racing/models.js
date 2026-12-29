import * as THREE from '../../vendor/three/three.module.min.js';

const CLASSIC = ['red', 'blue', 'gold'];
const PAINT = {
  red: 0xe50720, blue: 0x003bf0, gold: 0xffa500,
  dino: 0x86da04, buggy: 0xff6506, rocket: 0xa01cee,
  shark: 0x00c5c9, bee: 0xffbe00, dragon: 0x8720ca,
};
const GLASS = 0x041844, BLACK = 0x141527, RUBBER = 0x242639, CHROME = 0xb7c9ed;
const GOLD = 0xffb800, PINK = 0xff247d, WHITE = 0xfffaff;
const HALF_PI = Math.PI / 2;

// Keep one shader for the whole toy. The two extra vertex values control the
// clear coat and the stripe pattern. Reflections follow the camera on turns.
function toyMaterial() {
  const material = new THREE.MeshPhongMaterial({
    vertexColors: true, specular: 0x505064, shininess: 52,
  });
  material.onBeforeCompile = shader => {
    const varyings = 'varying vec3 vFinish;\n';
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vFinish = vec3(uv, position.x);
    `);
    shader.fragmentShader = varyings + shader.fragmentShader
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        float gloss = vFinish.x;
        float stripe = vFinish.y;
        if (stripe > 0.0) {
          float x = abs(vFinish.z);
          float aa = max(fwidth(x), 0.001);
          float offset = stripe > 1.5 ? abs(x - 0.29) - 0.105 : abs(x - 0.161) - 0.101;
          vec3 ink = stripe > 1.5 ? vec3(0.014, 0.009, 0.022) : vec3(1.0);
          diffuseColor.rgb = mix(ink, diffuseColor.rgb, smoothstep(-aa, aa, offset));
        }
      `)
      .replace('#include <lights_phong_fragment>', `
        specularStrength *= gloss > 1.5 ? 0.55 : gloss;
        #include <lights_phong_fragment>
      `)
      .replace('#include <opaque_fragment>', `
        vec3 eye = normalize(vViewPosition);
        vec3 reflected = reflect(-eye, normal);
        float edge = pow(1.0 - clamp(dot(eye, normal), 0.0, 1.0), 3.0);
        float strip = abs(reflected.x + 0.47 - reflected.y * 0.22);
        float softbox = (1.0 - smoothstep(0.035, 0.14, strip)) *
                        smoothstep(0.32, 0.65, reflected.y) * smoothstep(-0.1, 0.2, reflected.z);
        float sky = smoothstep(0.42, 0.49, reflected.y);
        if (gloss > 1.5) {
          float streak = abs(reflected.x - 0.22 * reflected.y - 0.47);
          float glint = 1.0 - smoothstep(0.03, 0.14, streak);
          outgoingLight += vec3(0.25, 0.54, 1.0) * glint * smoothstep(0.33, 0.70, reflected.y) * smoothstep(-0.1, 0.2, reflected.z);
        }
        outgoingLight += gloss * vec3(0.70, 0.87, 1.0) *
                         (0.21 * edge + 0.46 * softbox + 0.015 * sky);
        #include <opaque_fragment>
      `);
  };
  return material;
}

// Loft closed horizontal sections. Each row gives height, half width,
// half length and longitudinal centre. The exponent rounds the corners.
function shell(rows, exponent = .58, sides = 32) {
  const points = [], indices = [];
  const curve = n => Math.sign(n) * Math.pow(Math.abs(n), exponent);
  for (const [y, w, d, z = 0] of rows) {
    const start = points.length / 3;
    for (let i = 0; i < sides; i++) {
      const a = i * Math.PI * 2 / sides;
      points.push(w * curve(Math.sin(a)), y, z + d * curve(Math.cos(a)));
      if (start) {
        const p = start + i, q = start + (i + 1) % sides;
        indices.push(p - sides, q - sides, p, p, q - sides, q);
      }
    }
  }
  const last = points.length / 3 - sides;
  for (let i = 1; i < sides - 1; i++) {
    indices.push(0, i + 1, i, last, last + i, last + i + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function badge(size) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, r = i % 2 ? size * .54 : size;
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth: .023, bevelThickness: .014, bevelSize: .014, bevelSegments: 2,
  });
}

// Bake each rigid assembly into one draw call. All coordinates are in metres.
function assembly(material, build) {
  const positions = [], normals = [], colors = [], finishes = [], indices = [];
  function part(geometry, paint, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, stripe = 0) {
    if (rx) geometry.rotateX(rx);
    if (ry) geometry.rotateY(ry);
    if (rz) geometry.rotateZ(rz);
    geometry.translate(x, y, z);
    const { position, normal } = geometry.attributes;
    const offset = positions.length / 3;
    const color = new THREE.Color(paint);
    const gloss = paint === RUBBER || paint === BLACK ? .09 : paint === GLASS ? 1.85 : 1;
    for (let i = 0; i < position.count; i++) {
      positions.push(position.getX(i), position.getY(i), position.getZ(i));
      normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      colors.push(color.r, color.g, color.b);
      finishes.push(gloss, stripe);
    }
    if (geometry.index) {
      for (const i of geometry.index.array) indices.push(offset + i);
    } else {
      for (let i = 0; i < position.count; i++) indices.push(offset + i);
    }
    geometry.dispose();
  }
  function oval(paint, x, y, z, w, h, d, roll = 0, tilt = 0) {
    part(new THREE.SphereGeometry(1, w > .14 ? 14 : 10, w > .14 ? 8 : 6).scale(w, h, d), paint, x, y, z, tilt, 0, roll);
  }
  function tube(paint, r, ...path) {
    const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)));
    part(new THREE.TubeGeometry(curve, path.length === 2 ? 1 : path.length * 3, r, 6), paint);
  }
  function ring(paint, x, y, z, r, thickness) {
    part(new THREE.TorusGeometry(r, thickness, 5, 16), paint, x, y, z);
  }
  build({ part, oval, tube, ring });
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(finishes, 2));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  return mesh;
}

function wheelParts({ part }, buggy) {
  // The hub faces +X. Mirror the other pair with a half turn about Y.
  const profile = [[0, -.18], [.32, -.18], [.374, -.15], [.384, -.11], [.384, .11],
    [.375, .16], [.348, .19], [.31, .203], [.25, .2], [.224, .175], [0, .174]];
  part(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 20), BLACK, 0, 0, 0, 0, 0, -HALF_PI);
  const count = buggy ? 14 : 20;
  for (let i = 0; i < count; i++) {
    const a = i * 2 * Math.PI / count;
    part(new THREE.BoxGeometry(.31, buggy ? .063 : .02, buggy ? .117 : .081).rotateY(.16),
      RUBBER, 0, .38 * Math.cos(a), .38 * Math.sin(a), a);
  }
  part(new THREE.TorusGeometry(.227, .027, 5, 20), GOLD, .201, 0, 0, 0, HALF_PI);
  part(new THREE.CylinderGeometry(.219, .219, .013, 24), 0x763800, .188, 0, 0, 0, 0, HALF_PI);
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * Math.PI / 5;
    part(new THREE.CylinderGeometry(.025, .055, .174, 6), GOLD, .21, .13 * Math.cos(a), .13 * Math.sin(a), a);
  }
  part(new THREE.CylinderGeometry(.077, .081, .066, 12), GOLD, .222, 0, 0, 0, 0, HALF_PI);
  part(new THREE.CylinderGeometry(.039, .043, .017, 6), CHROME, .26, 0, 0, 0, 0, HALF_PI);
}

function bodywork({ part, oval, tube, ring }, id) {
  const body = PAINT[id], buggy = id === 'buggy', shark = id === 'shark';
  const classic = CLASSIC.includes(id);
  const stripe = classic ? 1 : id === 'bee' ? 2 : 0;
  const trim = shark ? WHITE : buggy ? BLACK : body;
  const roof = buggy ? BLACK : body;

  part(shell([[.22, .59, 1.27], [.26, .72, 1.39], [.38, .77, 1.46], [.48, .76, 1.44]], .47), BLACK);
  part(shell([[.3, .69, 1.38], [.34, .79, 1.46], [.42, .843, 1.515], [.51, .85, 1.52],
    [.58, .836, 1.48], [.61, .78, 1.38]], .49), trim);
  part(shell([[.46, .78, 1.39], [.53, .845, 1.485], [.66, .86, 1.51], [.78, .858, 1.485],
    [.87, .84, 1.41], [.953, .797, 1.21], [1.006, .731, .87], [1.022, .65, .58]], .53),
    body, 0, 0, 0, 0, 0, 0, stripe);

  // Curved windscreen, rear window and a rolled roof lip.
  part(shell([[.932, .73, .945, .108], [1.004, .764, .94, .108], [1.09, .752, .896, .122],
    [1.327, .659, .712, .15], [1.411, .584, .591, .15], [1.44, .48, .479, .15]], .55), GLASS);
  part(shell([[1.357, .57, .557], [1.39, .634, .626], [1.442, .625, .617],
    [1.49, .565, .546], [1.53, .416, .396], [1.542, .19, .196]], .62),
    roof, 0, 0, .15, 0, 0, 0, stripe);
  for (const s of [-1, 1]) {
    tube(roof, .05, [s * .624, .919, -.655], [s * .611, 1.175, -.521], [s * .504, 1.408, -.344]);
    tube(roof, .068, [s * .629, .922, .846], [s * .587, 1.192, .733], [s * .507, 1.40, .629]);
    tube(BLACK, .031, [s * .754, .976, .236], [s * .62, 1.435, .224]);
    oval(body, s * .853, 1.098, -.446, .158, .101, .102, -.12*s);
    oval(GLASS, s * .864, 1.105, -.401, .125, .08, .071);
    // The mudguards follow the tyre radius and wrap around the shoulders.
    for (const z of [-.916, .916]) {
      const start = buggy ? .68 : .50;
      const radius = buggy ? .49 : .473;
      const width = buggy ? .08 : .105;
      const y = buggy ? .424 : .393;
      const arch = new THREE.TorusGeometry(radius, width, 8, 16, Math.PI - start * 2)
        .rotateZ(start).scale(1, 1, 1.43);
      part(arch, buggy ? BLACK : body, s * .833, y, z, 0, HALF_PI);
      for (const end of [-1, 1]) {
        oval(buggy ? BLACK : body, s * .833, y+radius*Math.sin(start),
          z+end*radius*Math.cos(start), width * 1.43, width, width);
      }
    }
    oval(trim, s * .834, .364, 0, .102, .066, .49);
    const x = s * .555;
    oval(BLACK, x, .732, -1.363, .199, .194, .114, 0, .42);
    oval(CHROME, x, .746, -1.391, .181, .178, .119, 0, .42);
    oval(0xffecaf, x, .761, -1.428, .146, .142, .092, 0, .42);

    oval(0x760d31, x, .703, 1.391, .178, .173, .096);
    oval(0xff1022, x, .702, 1.43, .155, .148, .086);
    oval(0xff4937, x, .694, 1.49, .103, .10, .033);
    oval(WHITE, x-.033, .759, 1.508, .047, .026, .01);
    ring(CHROME, s * .111, .326, 1.57, .085, .023);
    oval(BLACK, s * .111, .326, 1.553, .093, .093, .024);
  }
  part(shell([[.205, .341, .083], [.253, .39, .102], [.409, .332, .109], [.456, .271, .083]], .44), BLACK, 0, 0, 1.447);
  part(badge(.175), GOLD, 0, .721, 1.507);
  part(badge(.208), GOLD, 0, .968, -1.121, -HALF_PI-.198);

  // Recessed front grille and a contrasting lower lip.
  part(shell([[.357, .31, .053], [.395, .396, .072], [.561, .415, .083], [.624, .358, .067]], .43), BLACK, 0, 0, -1.465);
  for (const y of [.416, .476, .536]) {
    part(new THREE.BoxGeometry(.70, .018, .018), RUBBER, 0, y, -1.546);
  }
  if (classic) {
    tube(body, .055, [-.67, .401, -1.389], [-.41, .33, -1.485], [0, .32, -1.515], [.41, .33, -1.485], [.67, .401, -1.389]);
  }
  if (classic || shark || id === 'dino') {
    for (const s of [-1, 1]) {
      tube(body, .066, [s * .515, .885, 1.178], [s * .526, 1.181, 1.25]);
    }
    part(shell([[1.149, .738, .113], [1.177, .828, .168], [1.246, .811, .164], [1.284, .704, .094]], .54),
      body, 0, 0, 1.257, 0, 0, 0, stripe);
  }
}

// The wing has a soft bevel along its edge.
function dragonWing() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(.192, .43, .279, .686, .389, .68);
  shape.quadraticCurveTo(.76, .623, .862, .308);
  shape.quadraticCurveTo(.653, .448, .535, .16);
  shape.quadraticCurveTo(.352, .299, 0, 0);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth: .048, bevelThickness: .028, bevelSize: .023, bevelSegments: 2, curveSegments: 6,
  }).center();
}

function details({ part, oval, tube, ring }, id) {
  const body = PAINT[id];
  if (id === 'buggy') {
    tube(BLACK, .045, [-.566, 1.508, .019], [.566, 1.508, .019]);
    for (const x of [-.402, -.134, .134, .402]) {
      oval(BLACK, x, 1.602, .016, .138, .139, .109);
      oval(0xffaf08, x, 1.605, -.058, .119, .115, .066);
      oval(0xfff8bc, x, 1.605, -.087, .092, .091, .045);
    }
    part(new THREE.TorusGeometry(.288, .107, 8, 24), RUBBER, 0, 1.118, 1.02);
    part(new THREE.CylinderGeometry(.202, .202, .139, 20), BLACK, 0, 1.118, 1.032, HALF_PI);
    ring(GOLD, 0, 1.118, 1.104, .145, .025);
    for (let i = 0; i < 12; i++) {
      const a = Math.PI*i/6;
      part(new THREE.BoxGeometry(.115, .054, .194), BLACK, .388*Math.sin(a), 1.118+.388*Math.cos(a), 1.02, 0, 0, -a);
    }
    tube(CHROME, .048, [-.524, .313, -1.47], [-.438, .347, -1.544], [-.293, .633, -1.545],
      [.293, .633, -1.545], [.438, .347, -1.544], [.524, .313, -1.47]);
  }
  if (id === 'shark') {
    part(shell([[1.458, .149, .321], [1.602, .116, .247, .056], [1.752, .095, .168, .114],
      [1.91, .068, .105, .199], [2.011, .037, .061, .281], [2.033, .016, .025, .307]], .88, 18), 0x0071dd);
  }
  if (id === 'dino') {
    for (let i = -1; i <= 1; i++) {
      const fin = shell([[0, .119, .171], [.144, .102, .144], [.283, .068, .078, .031], [.33, .025, .026, .052]], 1, 14);
      part(fin, 0xff6a00, 0, 1.488, .123+i * .358, i * .19);
    }
  }
  if (id === 'shark' || id === 'dino') {
    for (const x of [-.247, -.083, .083, .247]) {
      part(new THREE.ConeGeometry(.074, .133, 10), 0xfff6d2, x, .555, -1.555, Math.PI);
    }
  }

  for (const s of [-1, 1]) {
    const x = s * .863;
    if (CLASSIC.includes(id)) {
      oval(WHITE, x, .69, 0, .026, .193, .193);
      part(badge(.122), GOLD, s * .885, .683, 0, 0, s*HALF_PI);
      oval(CHROME, s * .821, .89, .154, .038, .026, .092);
      oval(BLACK, s * .56, .452, -1.432, .105, .093, .06);
      oval(WHITE, s * .56, .452, -1.458, .071, .067, .045);
    }
    if (id === 'buggy') {
      tube(BLACK, .064, [s * .626, 1.009, 1.124], [s * .561, 1.412, .498], [s * .536, 1.433, -.303], [s * .642, .978, -.642]);
      tube(WHITE, .036, [x, .543, -.373], [x, .768, -.09], [x, .656, .073], [x, .853, .251]);
    }
    if (id === 'rocket') {
      const x = s * .64;
      part(new THREE.CylinderGeometry(.209, .167, 1.191, 20), 0xb8a2e8, x, 1.316, .528, HALF_PI);
      oval(PINK, x, 1.316, -.056, .163, .163, .266);
      ring(0x59338a, x, 1.316, -.056, .178, .027);
      ring(0x59338a, x, 1.316, .876, .199, .027);
      part(new THREE.CylinderGeometry(.224, .188, .199, 20), 0x573075, x, 1.316, 1.171, HALF_PI);
      ring(CHROME, x, 1.316, 1.271, .195, .039);
      oval(BLACK, x, 1.316, 1.278, .158, .158, .019);
      ring(PINK, x, 1.316, 1.299, .114, .02);
      oval(0xffad42, x, 1.316, 1.292, .082, .082, .024);
      part(shell([[0, .047, .274], [.174, .056, .19, .065], [.324, .029, .059, .2]], .85, 12),
        PINK, x, 1.479, .761, .14);
      part(badge(.141), GOLD, s * .863, .692, 0, 0, s*HALF_PI);
      for (const y of [.56, .678, .796]) {
        tube(PINK, .022, [s * .865, y, -.077], [s * .868, y, .337]);
      }
    }
    if (id === 'bee') {
      tube(BLACK, .043, [s * .165, 1.432, -.172], [s * .231, 1.712, -.239], [s * .334, 1.828, -.26]);
      oval(BLACK, s * .334, 1.833, -.26, .098, .098, .098);
      oval(0x29bddd, s * .838, 1.378, .547, .228, .458, .081, -s * .803, .243);
      oval(0x94f6ff, s * .838, 1.378, .547, .197, .429, .098, -s * .803, .243);
      oval(WHITE, s * .977, 1.574, .646, .038, .118, .029, -s * .936);
      tube(BLACK, .088, [s * .78, .373, .096], [s * .82, .681, .096], [s * .764, .902, .096]);
    }
    if (id === 'dragon') {
      part(dragonWing().scale(.826, 1, 1), 0xff4373, s * .789, 1.441, .626, 0, s > 0 ? 0 : Math.PI);
      tube(body, .049, [s * .427, 1.082, .629], [s * .749, 1.751, .632], [s * 1.03, 1.628, .636], [s * 1.147, 1.397, .637]);
      for (const z of [.581, .672]) {
        tube(body, .028, [s * .749, 1.751, z], [s * .872, 1.557, z], [s * .879, 1.263, z]);
      }
      const horn = shell([[0, .113, .12], [.153, .096, .104], [.284, .057, .066, .048], [.384, .016, .019, .158]], 1, 12);
      part(horn, GOLD, s * .302, 1.487, -.093, 0, 0, -s * .222);
      for (let i = 0; i < 3; i++) {
        oval(0xb125ed, s * .869, .776-i * .077, .192-i * .142, .061, .135, .121, 0, .414);
      }
    }
    if (id === 'shark') {
      for (let i = -1; i <= 1; i++) {
        oval(0x006070, x, .754, i * .119, .022, .115, .032, 0, .335);
      }
      oval(body, s * .934, .637, .172, .221, .061, .18, s * .438);
    }
    if (id === 'dino') {
      for (const [y, z, r] of [[.765, .122, .113], [.61, -.089, .073], [.826, -.206, .052]]) {
        oval(0x389406, x, y, z, .032, r, r);
      }
      oval(0x389406, s * .497, .921, -1.028, .10, .074, .114);
      oval(0x389406, s * .594, .928, -.914, .071, .076, .076);
    }
  }
}

/** The car faces -Z. Rotate each wheel about the X axis. */
export function makeCar(id) {
  const buggy = id === 'buggy';
  const car = new THREE.Group();
  const material = toyMaterial();
  const wheel = assembly(material, parts => wheelParts(parts, buggy));
  car.userData.wheels = [];
  for (const side of [-1, 1]) {
    for (const z of [-.916, .916]) {
      const tyre = wheel.clone();
      tyre.position.set(side * .839, buggy ? .418 : .391, z);
      tyre.rotation.y = side < 0 ? Math.PI : 0;
      if (buggy) tyre.scale.setScalar(1.015);
      car.add(tyre);
      car.userData.wheels.push(tyre);
    }
  }
  car.add(assembly(material, parts => {
    bodywork(parts, id);
    details(parts, id);
  }));
  return car;
}
