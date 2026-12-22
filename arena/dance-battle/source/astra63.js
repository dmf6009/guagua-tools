// ASTRA 6.3 · 醒狮 / LION ON WAX
export function createDancer(THREE, context) {
  const group = new THREE.Group();
  const V = THREE.Vector3;
  const { sin, cos, PI, abs, max, min, sqrt } = Math;
  const TAU = 2 * PI;
  const clamp = x => max(0, min(1, x));
  const ease = (a, b, t) => {
    const f = clamp((t - a) / (b - a));
    return f * f * (3 - 2 * f);
  };
  const orange = context.color ?? 0xfb923c;
  const rose = context.accent ?? 0xf43f5e;
  const red = 0xf32912, ruby = 0x9e1036, ink = 0x19142d, plum = 0x392147;
  const cream = 0xfff3cd, gold = 0xffbb29, lime = 0x73ffda, black = 0x09071a;

  function joint(parent, x = 0, y = 0, z = 0) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    parent.add(pivot);
    return pivot;
  }

  // Bake the little painted details into two vertex-coloured surfaces per joint.
  const lacquer = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.41, metalness: 0.12, emissive: 0x100516,
  });
  const neon = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const batches = new Map();
  function paint(parent, geo, color, lit = false) {
    if (!batches.has(parent)) batches.set(parent, new Map());
    const surfaces = batches.get(parent);
    const material = lit ? neon : lacquer;
    if (!surfaces.has(material)) surfaces.set(material, { position: [], normal: [], color: [], indices: [] });
    const batch = surfaces.get(material);
    const { position, normal } = geo.attributes;
    const start = batch.position.length / 3;
    const c = new THREE.Color(color);
    for (let i = 0; i < position.count; i++) {
      batch.position.push(position.getX(i), position.getY(i), position.getZ(i));
      batch.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      batch.color.push(c.r, c.g, c.b);
    }
    const count = geo.index ? geo.index.count : position.count;
    for (let i = 0; i < count; i++) batch.indices.push(start + (geo.index ? geo.index.getX(i) : i));
  }

  function bake() {
    for (const [parent, surfaces] of batches) {
      for (const [material, batch] of surfaces) {
        const geo = new THREE.BufferGeometry();
        for (const attr of ['position', 'color', 'normal']) {
          geo.setAttribute(attr, new THREE.Float32BufferAttribute(batch[attr], 3));
        }
        geo.setIndex(batch.indices);
        const mesh = new THREE.Mesh(geo, material);
        mesh.castShadow = material === lacquer;
        parent.add(mesh);
      }
    }
    batches.clear();
  }

  function oval(parent, color, x, y, z, rx, ry, rz, tilt = 0, lit = false) {
    const hi = max(rx, ry, rz) > 0.2;
    const geo = new THREE.SphereGeometry(1, hi ? 20 : 12, hi ? 14 : 8);
    paint(parent, geo.scale(rx, ry, rz).rotateZ(tilt).translate(x, y, z), color, lit);
  }
  function tile(parent, color, x, y, z, w, h, d, tilt = 0, lit = false) {
    paint(parent, new THREE.BoxGeometry(w, h, d).rotateZ(tilt).translate(x, y, z), color, lit);
  }
  function band(parent, color, y, top, bottom, height, lit = false) {
    paint(parent, new THREE.CylinderGeometry(top, bottom, height, 16).translate(0, y, 0), color, lit);
  }
  function ring(parent, color, x, y, z, radius, width, lit = false, yaw = 0) {
    const geo = new THREE.TorusGeometry(radius, width, 6, 28);
    paint(parent, geo.rotateY(yaw).translate(x, y, z), color, lit);
  }
  function cord(parent, color, width, points, lit = false) {
    const path = new THREE.CatmullRomCurve3(points.map(p => new V(...p)));
    paint(parent, new THREE.TubeGeometry(path, points.length * 3, width, 7), color, lit);
  }

  const swivel = joint(group);
  const hips = joint(swivel);
  const chest = joint(hips);
  const head = joint(chest, 0, 0.94, 0.035);
  const jaw = joint(head, 0, -0.23, 0.07);

  // Cropped bomber, obi and an illuminated seven-segment race number.
  oval(hips, ink, 0, 0.015, 0, 0.32, 0.2, 0.23);
  band(hips, ruby, 0.085, 0.301, 0.285, 0.14);
  band(hips, gold, 0.046, 0.294, 0.294, 0.024, true);
  oval(chest, red, 0, 0.35, 0, 0.386, 0.344, 0.265);
  oval(chest, ink, 0, 0.34, 0.119, 0.276, 0.309, 0.174);
  oval(chest, rose, 0, 0.585, -0.075, 0.42, 0.183, 0.32);
  ring(chest, gold, 0, 0.346, -0.25, 0.185, 0.028, true);
  oval(chest, black, 0, 0.346, -0.246, 0.18, 0.18, 0.056);
  ring(chest, rose, 0, 0.346, -0.292, 0.084, 0.018, true);
  for (const [x, segments] of [[-0.074, 'acdefg'], [0.074, 'abcdg']]) {
    for (const k of segments) {
      const across = 'adg'.includes(k);
      const dx = across ? 0 : 'bc'.includes(k) ? 0.051 : -0.051;
      const dy = across ? (k === 'a' ? 2 : k === 'd' ? -2 : 0) : 'bf'.includes(k) ? 1 : -1;
      tile(chest, cream, x + dx, 0.295 + dy * 0.048, 0.29, across ? 0.097 : 0.024,
        across ? 0.023 : 0.076, 0.025, 0, true);
    }
  }

  // Southern lion mask. The mandible, ears, rolling eyes and vinyl hubs move independently.
  oval(head, red, 0, 0.017, -0.01, 0.536, 0.405, 0.426);
  oval(head, orange, 0, 0.175, 0, 0.475, 0.277, 0.363);
  oval(head, black, 0, -0.219, 0.212, 0.398, 0.131, 0.222);
  oval(jaw, ruby, 0, -0.044, 0.19, 0.397, 0.103, 0.243);
  oval(jaw, rose, 0, 0.021, 0.258, 0.323, 0.052, 0.167);
  cord(jaw, gold, 0.025, [[-0.33,-0.06,0.312], [0,-0.09,0.435], [0.33,-0.06,0.312]], true);
  for (let i = -3; i <= 3; i++) {
    const k = abs(i);
    oval(jaw, cream, i * 0.094, -0.106 + 0.014 * k, 0.349 - 0.014 * i*i,
      0.072, 0.128 - 0.018 * k, 0.064, i * 0.15);
  }
  // Forehead mirror and curled golden horn.
  cord(head, ruby, 0.085, [[0,0.33,0], [0,0.505,-0.04], [0,0.54,-0.18]]);
  cord(head, gold, 0.058, [[0,0.45,0.018], [0,0.55,-0.042], [0,0.56,-0.21]]);
  oval(head, orange, 0, 0.56, -0.215, 0.063, 0.063, 0.066, 0, true);
  oval(head, ruby, 0, 0.317, 0.302, 0.151, 0.151, 0.063);
  ring(head, gold, 0, 0.317, 0.357, 0.119, 0.02, true);
  oval(head, ink, 0, 0.317, 0.352, 0.105, 0.105, 0.031);
  tile(head, lime, 0, 0.317, 0.381, 0.1, 0.1, 0.023, PI / 4, true);
  oval(head, ruby, 0, -0.095, 0.448, 0.15, 0.081, 0.073);
  oval(head, orange, 0, -0.081, 0.475, 0.107, 0.061, 0.062);
  // A second mirror set into the mane catches the crowd on the back of a turn.
  oval(head, ruby, 0, 0.035, -0.386, 0.227, 0.219, 0.066);
  ring(head, gold, 0, 0.035, -0.431, 0.162, 0.018, true);
  tile(head, gold, 0, 0.035, -0.454, 0.153, 0.153, 0.014, PI/4, true);
  tile(head, ruby, 0, 0.035, -0.466, 0.085, 0.085, 0.014, PI/4);
  const sides = [-1, 1].map(s => {
    cord(chest, gold, 0.017, [[s*0.25,0.535,0.158], [s*0.221,0.34,0.226], [s*0.17,0.135,0.212]], true);
    for (let i = 0; i < 6; i++) {
      const a = i * 0.48;
      oval(head, i % 2 ? cream : orange, s * (0.351 + 0.086 * sin(a)), 0.225 * cos(a) - 0.021,
        -0.19 - i * 0.012, 0.126, 0.138, 0.134, s * a);
    }
    cord(head, cream, 0.023, [[s*0.11,0.216,-0.354], [s*0.217,0.148,-0.369],
      [s*0.28,0.006,-0.371], [s*0.19,-0.131,-0.345], [s*0.092,-0.197,-0.352]]);
    const ear = joint(head, s * 0.386, 0.237, -0.116);
    oval(ear, ruby, s*0.067, 0.091, 0, 0.132, 0.196, 0.076, -s*0.71);
    oval(ear, rose, s*0.079, 0.106, 0.044, 0.098, 0.148, 0.047, -s*0.71, true);
    cord(ear, gold, 0.017, [[0,0,0.076], [s*0.092,0.097,0.093], [s*0.155,0.171,0.075]], true);
    const disc = joint(head, s*0.497, -0.036, -0.035);
    disc.rotation.y = s * PI / 2;
    oval(disc, ink, 0, 0, 0, 0.249, 0.249, 0.11);
    ring(disc, gold, 0, 0, 0.062, 0.199, 0.026, true);
    ring(disc, plum, 0, 0, 0.088, 0.142, 0.013);
    ring(disc, lime, 0, 0, 0.109, 0.09, 0.015, true);
    oval(disc, rose, 0, 0, 0.11, 0.064, 0.064, 0.018, 0, true);
    for (let i = 0; i < 3; i++) {
      const a = i * TAU/3;
      tile(disc, cream, 0.154*cos(a), 0.154*sin(a), 0.1, 0.054, 0.015, 0.012, a, true);
    }

    const socket = joint(head, s*0.25, 0.055, 0.318);
    socket.rotation.y = s*0.35;
    oval(socket, ruby, 0, 0, 0, 0.244, 0.228, 0.124);
    ring(socket, cream, 0, 0, 0.086, 0.183, 0.042);
    const eye = joint(socket, 0, 0, 0.097);
    oval(eye, black, 0, 0, 0, 0.181, 0.181, 0.083);
    ring(eye, gold, 0, 0, 0.044, 0.148, 0.016, true);
    ring(eye, orange, 0, 0, 0.072, 0.104, 0.01, true);
    oval(eye, 0xffffff, -0.043, 0.046, 0.079, 0.044, 0.045, 0.014, 0, true);
    oval(eye, lime, 0.054, -0.032, 0.08, 0.02, 0.02, 0.01, 0, true);
    const brow = joint(socket, 0, 0.174, 0.072);
    oval(brow, ink, 0, 0, 0.015, 0.224, 0.065, 0.068, s*0.29);
    for (let i = 0; i < 4; i++) {
      oval(brow, cream, s*(i*0.096-0.126), 0.012 + i*i*0.012, 0.04,
        0.102, 0.06, 0.072, s*(0.12+i*0.22));
    }
    oval(head, black, s*0.067, -0.095, 0.517, 0.033, 0.018, 0.015, s*0.27);
    oval(head, cream, s*0.132, -0.154, 0.425, 0.173, 0.055, 0.074, s*0.055);
    cord(head, gold, 0.022, [[s*0.113,-0.126,0.459], [s*0.346,-0.16,0.37],
      [s*0.497,-0.086,0.243], [s*0.464,-0.024,0.269]], true);
    oval(head, cream, s*0.279, -0.212, 0.373, 0.049, 0.082, 0.045, -s*0.38);

    // Each limb section runs along local +Y with unit length before posing.
    const sleeve = joint(hips), cuff = joint(hips), fist = joint(hips);
    const thigh = joint(hips), shin = joint(hips), shoe = joint(hips);
    oval(sleeve, red, 0, 0.415, 0, 0.179, 0.736, 0.18);
    band(sleeve, orange, 0.54, 0.176, 0.187, 0.21);
    band(sleeve, cream, 0.355, 0.186, 0.185, 0.064, true);
    oval(cuff, ruby, 0, 0.35, 0, 0.142, 0.653, 0.145);
    band(cuff, ink, 0.591, 0.146, 0.161, 0.514);
    band(cuff, gold, 0.47, 0.167, 0.169, 0.127, true);
    band(cuff, rose, 0.793, 0.149, 0.155, 0.09, true);
    oval(fist, ink, 0, 0, 0, 0.153, 0.156, 0.152);
    oval(fist, red, 0, 0.009, 0.05, 0.154, 0.146, 0.126);
    for (let k = -1; k <= 1; k++) {
      oval(fist, cream, 0.083*k, 0.018-abs(k)*0.016, 0.142, 0.038, 0.066, 0.038, -k*0.28);
    }
    oval(fist, orange, -s*0.115, 0.052, 0.038, 0.066, 0.085, 0.082);

    oval(thigh, ink, 0, 0.46, 0, 0.194, 0.747, 0.196);
    band(thigh, plum, 0.634, 0.185, 0.203, 0.247);
    band(thigh, orange, 0.77, 0.18, 0.183, 0.055, true);
    oval(shin, plum, 0, 0.29, 0, 0.166, 0.644, 0.164);
    band(shin, ink, 0.525, 0.122, 0.17, 0.51);
    band(shin, rose, 0.66, 0.142, 0.15, 0.065, true);
    band(shin, cream, 0.8, 0.129, 0.141, 0.18);
    oval(shoe, black, 0, -0.075, 0.073, 0.174, 0.065, 0.286);
    for (let k = -1; k <= 1; k++) {
      tile(shoe, k === 0 ? gold : rose, 0, -0.132, 0.069+k*0.078, 0.16, 0.014, 0.029, 0, true);
    }
    oval(shoe, cream, 0, -0.038, 0.078, 0.181, 0.071, 0.292);
    oval(shoe, red, 0, 0.011, 0.078, 0.173, 0.111, 0.278);
    oval(shoe, orange, 0, 0.002, 0.231, 0.161, 0.082, 0.138);
    for (let i = 0; i < 3; i++) {
      tile(shoe, cream, 0, 0.119-i*0.009, 0.079+i*0.049, 0.19, 0.023, 0.023, 0, true);
    }
    for (const edge of [-1, 1]) {
      cord(shoe, gold, 0.019, [[edge*0.119,0.052,-0.076], [edge*0.172,0,0.065],
        [edge*0.16,0.029,0.161]], true);
    }
    return { s, ear, disc, eye, brow, sleeve, cuff, fist, thigh, shin, shoe };
  });
  bake();

  // One strip, sampled along its length. The two edges have different colours.
  function ribbon(parent, n, hot, cold, additive) {
    const geo = new THREE.BufferGeometry();
    const position = new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3);
    position.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', position);
    const colors = [], indices = [];
    const a = new THREE.Color(hot), b = new THREE.Color(cold);
    for (let i = 0; i <= n; i++) {
      const k = i * 2, f = additive ? (1 - i/n) ** 2 : 1;
      colors.push(a.r*f, a.g*f, a.b*f, b.r*f, b.g*f, b.b*f);
      if (i < n) indices.push(k, k+1, k+2, k+1, k+3, k+2);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      side: THREE.DoubleSide, vertexColors: true, toneMapped: false, transparent: additive,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !additive,
    }));
    mesh.frustumCulled = false;
    mesh.visible = !additive;
    parent.add(mesh);
    return { mesh, position };
  }

  // Scarf tails stream back, then fan out like pennants on the inverted spin.
  const clothSteps = 16;
  for (const side of sides) side.scarf = ribbon(chest, clothSteps, gold, rose, false);
  function flutter(side, beat, power) {
    const { s, scarf } = side;
    for (let i = 0; i <= clothSteps; i++) {
      const u = i/clothSteps, wave = 4.3*beat - 7*u + 0.9*s;
      const x = s*(0.18 + u*(0.58 + 0.24*power)) + u*0.13*sin(wave);
      const y = 0.537 + u*(0.17*sin(wave + 1) - 0.39 + 0.6*power) + 0.15*sin(u*PI);
      const z = -0.18 - u*(0.77 + 0.175*s + 0.1*cos(wave));
      const w = 0.078*(1 - u**5);
      scarf.position.setXYZ(i*2, x, y+w, z);
      scarf.position.setXYZ(i*2+1, x-s*w, y-w, z+0.035);
    }
    scarf.position.needsUpdate = true;
  }

  // Track punches and kicks in the stage frame, never carry a trail into the seat.
  const tailLength = 14;
  const trails = sides.flatMap(({ fist, shoe }) => [fist, shoe].map(tip => ({
    tip, ...ribbon(group, tailLength, tip === fist ? gold : rose, 0xff2405, true),
    path: Array.from({ length: tailLength+1 }, () => new V()),
  })));
  const offset = new V();
  function trace(trail, dt, onStage) {
    const { tip, path, position, mesh } = trail;
    if (!onStage) {
      mesh.visible = false;
      return;
    }
    const p = path[0].copy(tip.position).applyQuaternion(hips.quaternion)
      .add(hips.position).applyQuaternion(swivel.quaternion).add(group.position);
    if (!mesh.visible) {
      for (const v of path) v.copy(p);
      mesh.visible = true;
    }
    const follow = 1 - Math.exp(-78*dt);
    for (let i = tailLength; i > 0; i--) path[i].lerp(path[i-1], follow);
    const speed = min(1, path[0].distanceTo(path[4])*2.3);
    mesh.material.opacity = 0.78*speed;
    for (let i = 0; i <= tailLength; i++) {
      const v = path[i];
      offset.copy(v).sub(group.position);
      const w = (1 - i/tailLength)*0.077*speed;
      const x = offset.x, y = offset.y, z = offset.z;
      position.setXYZ(2*i, x + w*x, y + w*(y-0.49), z + w*z);
      position.setXYZ(2*i+1, x - w*x, max(0.025, y - w*(y-0.49)), z - w*z);
    }
    position.needsUpdate = true;
  }

  // A spinning broken record under the feet and a shower of diamond sparks.
  const record = joint(group, 0, 0.02, 0);
  const groove = new THREE.MeshBasicMaterial({
    color: orange, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    side: THREE.DoubleSide, toneMapped: false,
  });
  for (let i = 0; i < 3; i++) {
    const arc = new THREE.Mesh(new THREE.RingGeometry(0.956, 1, 32, 1, i*TAU/3, 1.66), groove);
    arc.rotation.x = -PI/2;
    record.add(arc);
  }
  const sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({
    toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }), 24);
  sparks.frustumCulled = false;
  sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < sparks.count; i++) sparks.setColorAt(i, new THREE.Color([gold, rose, cream][i%3]));
  group.add(sparks);
  const spark = new THREE.Object3D();
  function sparkBeat(beat, power, onStage) {
    record.visible = sparks.visible = onStage;
    if (!onStage) return;
    const f = beat % 1;
    const radius = 0.62 + 1.02*f + 0.24*power;
    record.scale.setScalar(radius);
    record.rotation.y = -beat*1.7;
    groove.opacity = (1-f)**2 * (0.56 + 0.33*power);
    for (let i = 0; i < sparks.count; i++) {
      const t = (beat*0.5 + i*0.37) % 1;
      const a = 2.4*i + 1.7*beat + power*t;
      const r = 0.48 + (0.92 + 0.37*power + 0.22*cos(i))*t;
      const size = (0.023 + power*0.019) * sin(PI*t);
      spark.position.set(r*cos(a), 0.067 + (0.46 + power + 0.33*sin(i*37))*sin(PI*t), r*sin(a));
      spark.rotation.set(a, a*2, a*0.5);
      spark.scale.set(size, size*(2 + power*2), size);
      spark.updateMatrix();
      sparks.setMatrixAt(i, spark.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
  }

  // Two-link IK. Project the bend direction onto the plane normal to the reach.
  const up = new V(0, 1, 0);
  const axis = new V(), bend = new V(), middle = new V(), start = new V();
  function link(part, from, to) {
    axis.subVectors(to, from);
    part.position.copy(from);
    part.scale.y = axis.length();
    part.quaternion.setFromUnitVectors(up, axis.normalize());
  }
  function solve(first, second, end, length, poleX, poleY, poleZ) {
    axis.subVectors(end.position, start);
    const half = axis.length()*0.5;
    axis.normalize();
    bend.set(poleX, poleY, poleZ);
    bend.addScaledVector(axis, -axis.dot(bend)).normalize();
    middle.copy(start).lerp(end.position, 0.5).addScaledVector(bend, sqrt(max(0, length*length - half*half)));
    link(first, start, middle);
    link(second, middle, end.position);
  }

  // Targets use hip-relative hands and floor-relative feet. Positive Z faces the crowd.
  for (const side of sides) {
    side.hand = new V();
    side.foot = new V();
  }
  const pose = {};
  function groovePose(t) {
    const f = t % 1, swing = cos(PI*t), lift = sin(PI*f)**2;
    Object.assign(pose, {
      height: 0.848 + 0.099*lift, shift: 0.092*swing, lean: -0.095*swing,
      pitch: 0.07, twist: 0.17*swing, nod: 0.124*cos(TAU*t), look: 0,
      jump: 0, yaw: 0, roll: 0, power: 0,
    });
    for (const side of sides) {
      const { s, hand, foot } = side;
      hand.set(s*0.62, 0.04 + 0.14*s*swing, 0.32);
      foot.set(s*0.338, 0, s*0.075);
      side.toe = s*0.27;
      side.elbow = -0.83;
    }
  }

  const reactions = ['Clean move! Dropping a beat!', 'Dare to go half a beat faster?', 'Feel that sub-bass!', 'Catch this lion-paw rhythm!',
    'Nice! Run that back!', 'I own this tempo now', 'Turn my corner up!', 'Next bar: Lion King takes stage'];
  function corner(t, section) {
    const swing = cos(PI*t), wave = sin(TAU*t);
    const clap = 1 - cos(TAU*(t + 0.053));
    pose.look = -pose.twist;
    if (section === 2) pose.nod *= 1.6;
    for (const side of sides) {
      const { s, hand, foot } = side;
      switch (section) {
        case 0: case 4: // Palms meet on the snare.
          hand.set(s*(0.151 + 0.236*clap), (section ? 0.69 : 0.38) + 0.079*swing, 0.729 - 0.14*clap);
          pose.twist = 0;
          pose.look = 0;
          break;
        case 1: // Beckon with one paw, the other resting at the belt.
          if (s > 0) hand.set(s*0.412, 0.48 + 0.2*wave, 0.65 + 0.17*cos(TAU*t));
          else hand.set(s*0.388, 0.103, 0.184);
          pose.pitch = 0.182;
          pose.lean = 0.122*swing;
          break;
        case 2: // Cue the headphones and scratch.
          if (s < 0) hand.set(-0.686, 0.876, 0.09);
          else hand.set(0.32 + 0.195*wave, 0.147 + 0.06*swing, 0.532 + 0.15*cos(TAU*t));
          break;
        case 3:
          hand.set(s*(0.77 + 0.25*sin(PI*t)), 0.79 + s*0.36*swing, 0.279);
          side.elbow = 0.3;
          foot.y = 0.186*max(0, -s*swing);
          break;
        case 5: // Flex, then knock both fists together.
          hand.set(s*(0.16 + 0.61*swing*swing), 0.345 + 0.491*swing*swing, 0.54 - 0.26*swing*swing);
          side.elbow = -0.18;
          break;
        case 6: // Cup an ear and wave to the crowd.
          if (s > 0) hand.set(0.696, 0.853, 0.08);
          else hand.set(-0.81 + 0.131*wave, 0.588 + 0.517*swing, 0.437);
          pose.lean = -0.164;
          break;
        case 7: // Shadow boxing.
          hand.set(s*0.336, 0.37 + 0.09*s*swing, 0.563 + 0.268*s*swing);
          foot.z += s*0.14*sin(PI*t);
          pose.twist = -0.255*swing;
          break;
      }
    }
  }

  const calls = ['NEON LION · DRUM ROLL', 'Locked on the beat!', 'Lightning footwork', 'Hurricane spin kick',
    'Low floor sweep', 'One-paw flare', 'FREEZE!', 'Lion Leap Finale'];
  function routine(t, mirror) {
    const step = Math.floor(t), f = t-step, section = Math.floor(step/4) % 8;
    const swing = cos(PI*t), wave = sin(TAU*t), lift = sin(PI*f);
    const lead = step%2 ? -mirror : mirror;
    const hit = 1 - ease(0.18, 0.91, f);
    const wheel = ease(19, 20.64, t) - ease(25.55, 27.1, t);
    const spin = ease(20.63, 24.36, t);
    const leap = sin(PI*clamp((t-28.4)/1.48));
    const lock = ease(30, 30.58, t);

    // Shout, lock, travel, sweep, vault onto one palm, then hold the silhouette.
    if (section === 0) {
      pose.twist = -lead*(0.23 + 0.4*hit);
      pose.lean = lead*(0.06 + 0.216*hit);
      pose.height -= 0.085*hit;
      pose.nod += 0.168*hit;
    } else if (section === 1) {
      pose.yaw = mirror*(-0.34 + 1.28*ease(7.46, 8, t));
      pose.lean = -0.26*lead*hit;
      pose.twist = 0.28*lead;
      pose.look = -pose.twist;
      pose.shift = 0.18*mirror*swing;
    } else if (section === 2 || section === 3) {
      pose.yaw = mirror*(0.94 - 1.79*ease(11.6,12.56,t) + 0.85*ease(13.15,14.72,t)
        + TAU*ease(12.96, 14.93, t));
      pose.look = -0.36*sin(pose.yaw);
      pose.pitch = -0.153 + 0.13*wave;
      pose.twist = 0.42*swing;
      pose.height = 0.839 + 0.112*lift - 0.371*ease(15.57, 16, t);
      pose.jump = 0.262*sin(PI*clamp((t-14.09)/1.33));
      pose.power = 0.42 + pose.jump;
    } else if (t < 27.1) {
      pose.height = 0.468 + 0.069*lift;
      pose.lean = t < 19 ? 0.39*lead : 0;
      pose.shift = t < 19 ? -0.25*lead*hit : 0;
      pose.pitch = -0.163*(1-wheel);
      pose.twist = t < 19 ? -0.33*swing : 0;
      pose.yaw = (t < 19 ? 0.54*sin(PI*t) : 0) + TAU*2*spin;
      pose.roll = wheel*(1.976 + 0.084*sin(TAU*t)*(1-ease(23.9,24.5,t)));
      pose.nod *= 1 - wheel;
      pose.power = 0.23 + 0.77*wheel;
    } else {
      pose.yaw = mirror*TAU*ease(28.33, 29.96, t);
      pose.lean = -0.25*mirror*lock;
      pose.height = 0.695 + 0.22*leap + 0.21*lock;
      pose.jump = 0.375*leap;
      pose.shift = 0.195*mirror*lock;
      pose.pitch = 0.18*(1-lock) - 0.27*leap;
      pose.twist = -mirror*0.28*lock;
      pose.nod = 0.18*hit*(1-lock) - 0.12*lock;
      pose.power = 0.3 + 0.7*leap;
    }

    for (const side of sides) {
      const { s, hand, foot } = side;
      const front = s === lead;
      if (section === 0) { // Alternating hits and a double chest pop.
        const punch = front || step === 3 ? hit : 0;
        hand.set(s*(0.389 + 0.32*punch), 0.145 + (step === 3 ? 0.767 : 0.347)*punch, 0.37 + 0.307*punch);
        foot.set(s*(0.396 + 0.111*punch), front ? 0 : 0.15*lift, 0.176*(front ? 1 : -1));
      } else if (section === 1) { // Lock & point, arms passing a wave across the shoulders.
        const high = step%4 < 2;
        const ripple = sin(PI*t - 1.21*s);
        hand.set(s*(front ? 0.879 + 0.24*hit : 0.226),
          front ? 0.47 + (high ? 0.28 : -0.26)*hit : 0.38 + 0.227*ripple, front ? 0.11 : 0.58);
        side.elbow = front ? -0.17 : (high ? 0.75 : -0.85);
        foot.x = s*(0.287 + 0.177*hit);
        foot.z = s*0.165*swing;
        side.toe += 0.55*lead*hit;
      } else if (section === 2 || section === 3) { // Running man with a spinning side kick.
        const kick = sin(PI*clamp((t-13.94)/1.54))**2;
        hand.set(s*(0.46 + 0.595*kick), 0.203 + 0.204*s*swing, (0.32 - s*0.311*swing)*(1-kick));
        foot.set(s*(0.198 + 0.123*lift), front ? 0.42*lift : 0, s*0.385*swing*mirror*(1-ease(15.43,16,t)));
        if (s === mirror) {
          hand.x -= s*0.242*kick;
          hand.y += 0.81*kick;
          foot.x += s*0.69*kick;
          foot.y += 0.692*kick;
        }
        side.toe += s*0.56*kick;
      } else if (t < 19) { // Kick-throughs with weight on the opposite palm.
        if (front) {
          hand.set(s*0.76, 0.696, 0.13);
          foot.set(s*(0.693 - 0.396*f), 0.072 + 0.154*lift, 0.55 + 0.274*f);
        } else {
          hand.set(s*0.724, 0.157-pose.height, 0.106);
          foot.set(s*0.342, 0, -0.073);
        }
      } else if (t < 27.1) { // Cartwheel entry, two rotations, single-hand freeze.
        const scissor = sin(PI*t)*(1-ease(23.8,24.43,t));
        if (s < 0) {
          hand.set(-1.106, 0.498*wheel - 0.302*(1-wheel), 0.052);
          foot.set(-0.337 + 0.231*wheel*scissor, 0, -0.312*wheel);
          foot.y -= wheel*(0.614 + 0.139*scissor);
        } else {
          hand.set(0.78 + 0.218*wheel, 0.342 + 0.438*wheel, -0.086);
          foot.set(0.471 + 0.443*wheel, 0.137*wheel*(1+scissor), 0.201*wheel);
        }
        side.toe = s*0.45;
      } else { // Rising split and a crane stance.
        const high = s === mirror;
        hand.set(s*(0.49 + 0.465*leap + (high ? 0.247 : 0.432)*lock),
          0.148 + 0.754*leap + (high ? 0.96 : 0.251)*lock, 0.346 - 0.25*leap);
        foot.set(s*(0.442 + 0.444*leap - 0.211*lock),
          0.364*leap + (high ? 0 : 0.499)*lock, high ? -0.073 : 0.324*lock);
      }
    }
    return section;
  }

  const mix = (a, b, f) => a + (b - a)*f;
  let shift = 0;
  function perform(t, dt, onStage, first) {
    // Short follow-through for the body, sharp accents at wrists and ankles.
    const follow = first ? 1 : 1 - Math.exp(-16*dt);
    const snap = first ? 1 : 1 - Math.exp(-23*dt);
    const turn = pose.yaw - swivel.rotation.y;
    swivel.rotation.y += Math.atan2(sin(turn), cos(turn))*snap;
    const roll = hips.rotation.z = mix(hips.rotation.z, pose.roll, snap);
    const c = cos(roll), h = sin(roll);
    shift = mix(shift, pose.shift, snap);
    chest.rotation.set(mix(chest.rotation.x, pose.pitch, follow), mix(chest.rotation.y, pose.twist, follow),
      mix(chest.rotation.z, pose.lean, follow), 'ZXY');
    head.rotation.set(mix(head.rotation.x, pose.nod - 0.103, follow),
      mix(head.rotation.y, pose.look - 0.24*pose.twist, follow), -0.43*chest.rotation.z, 'YXZ');
    const accent = (1 - t%1)**3;
    jaw.rotation.x = 0.048 + 0.224*accent + 0.041*sin(PI*t);
    let clearance = 0;
    for (const side of sides) {
      const { s, hand, foot, fist, sleeve, cuff, thigh, shin, shoe, ear, eye, brow, disc } = side;
      disc.rotation.z = s*t*1.73;
      ear.rotation.z = s*(0.18*cos(TAU*t - 0.48) + 0.125*pose.power);
      eye.scale.y = 1 - 0.86*max(0, cos(TAU*(t + s*0.047 - 1.84)/4))**110;
      eye.rotation.y = 0.18*sin(PI*t) - s*0.066;
      brow.rotation.z = s*(0.182*accent + 0.103*sin(PI*t+s));
      flutter(side, t, pose.power);

      fist.position.lerp(hand, snap);
      fist.rotation.z = s*(0.39 - 0.67*hand.y);
      start.set(s*0.337, 0.479, 0).applyQuaternion(chest.quaternion);
      side.bend = mix(side.bend ?? side.elbow, side.elbow, follow);
      solve(sleeve, cuff, fist, 0.393, s*0.72, side.bend, -0.78);

      foot.x -= pose.shift;
      foot.y += 0.14 - pose.height;
      shoe.position.lerp(foot, snap);
      shoe.rotation.y = mix(shoe.rotation.y, side.toe, follow);
      start.set(s*0.154, 0, 0);
      solve(thigh, shin, shoe, 0.448, s*0.43, 0.78*(1-ease(0.5, 0.82, pose.height)), 1);

      // Project both sole layers and the tread onto world vertical, including toe-out.
      const x = h*cos(shoe.rotation.y), z = h*sin(shoe.rotation.y);
      const sole = max(0.075*c - 0.073*z + Math.hypot(0.174*x, 0.065*c, 0.286*z),
        0.038*c - 0.078*z + Math.hypot(0.181*x, 0.071*c, 0.292*z),
        0.139*c + 0.08*abs(x) - 0.069*z + 0.093*abs(z));
      clearance = max(clearance, sole - h*shoe.position.x - c*shoe.position.y,
        0.158 - h*fist.position.x - c*fist.position.y);
    }
    const anchor = ease(1.14, 1.86, roll);
    const palm = sides[0].fist.position;
    hips.position.set(shift - anchor*(c*palm.x - h*palm.y), clearance + pose.jump, -anchor*palm.z);
    for (const trail of trails) trace(trail, dt, onStage);
    sparkBeat(t, pose.power, onStage);
  }

  // C minor responses to the arena bass. Leave space for the opponent in the corner.
  const riff = [523.25, 0, 0, 392, 466.16, 0, 622.25, 0, 523.25, 0, 783.99, 698.46, 0, 466.16, 0, 392];
  const stabs = ['airhorn', 'scratch', 'laser', 'scratch', 'taunt', 'laser', 'cheer', 'airhorn'];
  function sound(audio, onStage, section, eighth) {
    const k = eighth%8;
    if (onStage) {
      if (k === 0) audio.playHype(stabs[section], 0.26);
      if (k === 4 || (section === 7 && k === 6)) audio.playDrum(section === 1 ? 'clap' : 'kick', 0.38);
      const note = riff[eighth%riff.length];
      if (note && section !== 6) audio.playTone(note, 0.138, section === 5 ? 'sine' : 'triangle', 0.19);
    } else if ((section === 0 || section === 4) && k%2 === 0) {
      audio.playDrum('clap', 0.37);
    } else if (section === 2 && k%4 === 0) {
      audio.playHype('scratch', 0.26);
    } else if (k === 2) {
      audio.playHype(section === 1 || section === 5 ? 'taunt' : 'cheer', 0.28);
    } else if (section === 7 && k === 6) {
      audio.playTone(440, 0.16, 'triangle', 0.26);
    }
  }

  let previousMode, firstBeat = 0, lastEighth = -1, idle = 0;
  return {
    name: 'ASTRA 6.3',
    group,
    update(state) {
      const { phase, isMyTurn, isRunning, beatIndex, beatPhase, dt, opponentPosition, setStatusText } = state;
      const transit = phase === 'TRANSITION';
      const onStage = phase === 'STAGE' && isMyTurn === true;
      const mode = transit ? 'walk' : onStage ? 'show' : isRunning ? 'seat' : 'idle';
      const beat = beatIndex + beatPhase;
      if (mode !== previousMode) {
        firstBeat = Math.ceil(beat - 0.00001);
        lastEighth = -1;
      }
      if (!isRunning) idle += dt*1.5;
      const t = isRunning ? beat : idle;
      const count = max(0, beat - firstBeat);
      const mirror = state.round%2 ? 1 : -1;
      let section = Math.floor(count/4)%8;
      groovePose(t);

      if (transit) {
        // BattleManager owns the entire translation during entry AND exit.
        const stride = (isMyTurn ? 1 : -1)*sin(PI*t*1.5);
        const center = state.stageCenter ?? context.stageCenter;
        const yaw = isMyTurn ? -1.22*ease(0, 2.4, group.position.x - center.x) : -PI/2;
        group.rotation.y += Math.atan2(sin(yaw-group.rotation.y), cos(yaw-group.rotation.y))*(1-Math.exp(-9*dt));
        for (const { s, hand, foot } of sides) {
          foot.set(s*0.224, 0.24*max(0, s*cos(PI*t*1.5)), s*0.328*stride);
          hand.set(s*0.506, 0.16, 0.13 - s*0.447*stride);
        }
        pose.look = isMyTurn ? -0.33*yaw : 0.22;
        setStatusText(isMyTurn ? 'Drums up — Lion time!' : 'Your turn, show me!');
      } else if (onStage) {
        const center = state.stageCenter ?? context.stageCenter;
        const radius = state.stageRadius ?? context.stageRadius;
        const x = mirror*(0.68*sin(PI*count/4)*(1-ease(4,8,count)) - 1.54*ease(4,8,count)
          + 3.08*ease(8,12,count) - 1.54*ease(12,16,count));
        const z = mix(0.76*sin(PI*count/8), 0.81, ease(17,20.25,count)) + 0.35*ease(26,30,count);
        const scale = min(1, radius*0.46 / max(0.001, Math.hypot(x, z)));
        group.position.x = center.x + x*scale;
        group.position.z = center.z + z*scale;
        group.rotation.y = 0;
        section = routine(count, mirror);
        setStatusText(count > 28.35 && count < 30 ? '' : calls[section]);
      } else {
        const center = state.waitingCenter ?? context.waitingCenter;
        group.position.x = center.x;
        group.position.z = center.z;
        group.rotation.y = Math.atan2(opponentPosition.x - center.x, opponentPosition.z - center.z);
        corner(t, isRunning ? section : 2);
        setStatusText(isRunning ? reactions[section] : 'Neon Lion 63 · Ready');
      }

      perform(t, dt, onStage, previousMode === undefined);
      const eighth = Math.floor(count*2);
      if (isRunning && !transit && beat >= firstBeat && eighth !== lastEighth) {
        sound(state.audio, onStage, section, eighth);
        lastEighth = eighth;
      }
      previousMode = mode;
    },
  };
}
