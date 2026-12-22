/**
 * OPUS 5.6 — "Op.56 · THE MAESTRO"  节拍器指挥家
 *
 * 头是一台真的在走拍的节拍器，燕尾服的燕尾是一排会甩开、会发光的钢琴键，
 * 指挥棒 / 扫腿在空中画出五线谱。招牌动作：
 *   踩地板钢琴 · 整个人变成节拍器 · 用摆针当陀螺倒立旋转
 *
 * 结构：建模 → 双骨 IK 骨架 → 动作库(舞台 / 等待席 / 换场) → 每帧求解。
 * 动作函数只描述"姿势"，切换时由求解器统一做交叉淡化。
 * 侧别约定：0 = 角色右手侧(x<0，持棒手)，1 = 角色左手侧(x>0)。
 */
export function createDancer(THREE, context) {
  const PRIMARY = context.color ?? 0x38bdf8;
  const ACCENT = context.accent ?? 0x818cf8;
  const { sin, cos, PI, abs, min, max, floor, exp, sqrt, atan2, hypot } = Math;
  const TAU = PI * 2;
  const V3 = THREE.Vector3;
  const Quat = THREE.Quaternion;
  const v3 = (x = 0, y = 0, z = 0) => new V3(x, y, z);
  const X = v3(1, 0, 0);
  const Y = v3(0, 1, 0);
  const Z = v3(0, 0, 1);
  const SIDE = [-1, 1];

  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
  const fract = (x) => x - floor(x);
  const snap = (p, k = 3.2) => 1 - (1 - clamp(p * k)) ** 3; // 快速到位后定住（popping 质感）
  const damp = (k, dt) => 1 - exp(-k * dt);
  const mod = (a, n) => ((a % n) + n) % n;

  // ────────────────────────────── 材质 ──────────────────────────────
  const std = (color, roughness = 0.5, metalness = 0.05, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const glow = (color, intensity = 1.1) =>
    std(color, 0.3, 0, { emissive: color, emissiveIntensity: intensity });

  const M = {
    coat: std(0x3730c4, 0.42, 0.12, { emissive: 0x1e1b7a, emissiveIntensity: 0.35 }),
    lapel: std(0x14123f, 0.25, 0.2),
    pants: std(0x9fb0fb, 0.62, 0),
    ivory: std(0xf4f3ff, 0.38, 0.02),
    ebony: std(0x0c0b24, 0.28, 0.2),
    gold: std(0xf7c65b, 0.32, 0.35, { emissive: 0x7a4a08, emissiveIntensity: 0.4 }),
    cyan: std(0x06405f, 0.35, 0, { emissive: PRIMARY, emissiveIntensity: 1 }),
    violet: std(0x2a2f77, 0.35, 0, { emissive: ACCENT, emissiveIntensity: 0.9 }),
    eye: new THREE.MeshBasicMaterial({ color: 0x2fc8ff }),
  };

  // ────────────────────────────── 建模工具 ──────────────────────────
  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);

  function add(parent, geo, mat, x = 0, y = 0, z = 0, shadow = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    parent.add(m);
    return m;
  }
  function node(parent, x = 0, y = 0, z = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  /** 圆角方块（中心在原点） */
  function rbox(w, h, d, r = 0.03) {
    const hw = w / 2 - r;
    const hh = h / 2 - r;
    const s = new THREE.Shape();
    s.moveTo(-hw, -hh).lineTo(hw, -hh).lineTo(hw, hh).lineTo(-hw, hh).lineTo(-hw, -hh);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: d - r * 2, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3, steps: 1,
    });
    return g.translate(0, 0, -(d / 2 - r));
  }
  const ball = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h);
  const cyl = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n);

  function textPlane(w, h, draw) {
    if (typeof document === 'undefined') return new THREE.MeshBasicMaterial({ color: 0xffffff });
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    draw(g, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false });
  }

  // ────────────────────────────── 骨架尺寸 ──────────────────────────
  const D = {
    hipX: 0.13, hipY: -0.05, thigh: 0.44, shin: 0.43, ankle: 0.13,
    chestY: 0.16, shX: 0.31, shY: 0.36, upper: 0.34, fore: 0.32,
    neckY: 0.47, headTop: 0.58, pend: 0.42,
  };
  const TIP = D.chestY + D.neckY + D.headTop + D.pend + 0.02; // 骨盆到摆针尖

  // ────────────────────────────── 躯干 ──────────────────────────────
  const pelvis = node(rig);
  const chest = node(pelvis, 0, D.chestY, 0);
  const head = node(chest, 0, D.neckY, 0);

  add(pelvis, ball(0.2), M.pants, 0, -0.03, 0).scale.set(1.08, 0.8, 0.85);
  const belt = add(pelvis, cyl(0.215, 0.215, 0.05, 28), M.ebony, 0, 0.07, 0);
  belt.scale.z = 0.8;
  add(pelvis, rbox(0.1, 0.07, 0.03, 0.01), M.gold, 0, 0.07, 0.18);

  const profile = [
    [0.0, -0.1], [0.195, -0.1], [0.19, 0.0], [0.225, 0.14], [0.275, 0.28], [0.27, 0.37], [0.19, 0.44], [0.09, 0.47], [0, 0.47],
  ];
  const lathe = (grow, start, len, seg) =>
    new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r ? r + grow : 0, y)), seg, start, len);
  const torso = node(chest);
  torso.scale.z = 0.74;
  add(torso, lathe(0, 0, TAU, 36), M.coat);
  add(torso, lathe(0.007, -0.42, 0.84, 12), M.ivory, 0, 0, 0, false).material = std(0xf4f3ff, 0.38, 0.02, { side: THREE.DoubleSide });
  const lapelMat = std(0x14123f, 0.25, 0.2, { side: THREE.DoubleSide });
  add(torso, lathe(0.016, 0.38, 0.27, 6), lapelMat, 0, 0, 0, false);
  add(torso, lathe(0.016, -0.65, 0.27, 6), lapelMat, 0, 0, 0, false);
  [0.02, 0.13, 0.24].forEach((y, i) => add(chest, ball(0.018, 10, 8), M.gold, 0, y, 0.163 + i * 0.021, false));

  // 发光领结
  const bow = node(chest, 0, 0.41, 0.185);
  SIDE.forEach((s) => {
    const c = add(bow, new THREE.ConeGeometry(0.065, 0.13, 4), M.cyan, s * 0.066, 0, 0, false);
    c.rotation.z = s * PI * 0.5;
    c.scale.z = 0.55;
  });
  add(bow, ball(0.03, 12, 8), M.gold, 0, 0, 0.012, false);

  // 背后高音谱号
  const clefPts = [
    [0.02, -0.03], [-0.045, -0.0], [-0.04, 0.06], [0.03, 0.075], [0.07, 0.02], [0.05, -0.055], [-0.03, -0.08], [-0.095, -0.03],
    [-0.09, 0.06], [-0.01, 0.14], [0.05, 0.22], [0.04, 0.29], [0.0, 0.27], [-0.012, 0.19], [0.02, 0.02], [0.045, -0.15], [0.01, -0.2], [-0.04, -0.17],
  ].map(([x, y]) => v3(x, y, 0));
  const clef = add(chest, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(clefPts), 90, 0.0125, 8), M.cyan, 0, 0.18, -0.222, false);
  clef.rotation.y = PI;
  clef.scale.setScalar(0.88);

  // 胸前作品号
  const badge = add(chest, new THREE.PlaneGeometry(0.17, 0.085), textPlane(256, 128, (g, w, h) => {
    g.fillStyle = '#8fe3ff';
    g.font = 'italic bold 92px Georgia, serif';
    g.fillText('Op.56', w / 2, h / 2 + 4);
  }), 0.165, 0.25, 0.186, false);
  badge.rotation.set(0.05, 0.62, 0);

  // ────────────────────────────── 节拍器头 ──────────────────────────
  add(chest, cyl(0.075, 0.09, 0.1), M.ebony, 0, D.neckY - 0.02, 0);
  const HB = 0.3; // 头底半宽
  const HT = 0.135; // 头顶半宽
  const HD = 0.82; // 头深度比例
  const frustum = (b, t, h) => cyl(t * Math.SQRT2, b * Math.SQRT2, h, 4).rotateY(PI / 4);
  const shell = add(head, frustum(HB, HT, 0.5), M.ivory, 0, 0.31, 0);
  shell.scale.z = HD;
  add(head, rbox(HB * 2 + 0.05, 0.07, HB * 2 * HD + 0.05, 0.02), M.coat, 0, 0.04, 0);
  add(head, rbox(HT * 2 + 0.045, 0.04, HT * 2 * HD + 0.045, 0.012), M.gold, 0, 0.565, 0);

  const slope = atan2((HB - HT) * HD, 0.5);
  const face = node(head, 0, 0.31, ((HB + HT) / 2) * HD);
  face.rotation.x = -slope;
  const scr = new THREE.Shape();
  scr.moveTo(-0.235, -0.205).lineTo(0.235, -0.205).lineTo(0.115, 0.2).lineTo(-0.115, 0.2).lineTo(-0.235, -0.205);
  add(face, new THREE.ExtrudeGeometry(scr, { depth: 0.012, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.006, bevelSegments: 2 }), M.ebony, 0, 0, 0, false);
  for (let i = 0; i < 4; i++) add(face, rbox(0.05 + (i % 2) * 0.035, 0.007, 0.006, 0.002), M.violet, 0, 0.09 + i * 0.028, 0.022, false);

  const eyes = SIDE.map((s) => {
    const n = node(face, s * 0.088, -0.015, 0.025);
    const bar = add(n, rbox(0.07, 0.105, 0.012, 0.005), M.eye, 0, 0, 0, false);
    const arc = add(n, new THREE.TorusGeometry(0.045, 0.012, 8, 16, PI), M.eye, 0, -0.015, 0, false);
    return { n, bar, arc, s };
  });
  const mouth = [-2, -1, 0, 1, 2].map((i) => add(face, rbox(0.024, 0.06, 0.01, 0.004), M.cyan, i * 0.034, -0.14, 0.024, false));

  // 摆针（头顶）
  const pend = node(head, 0, 0.57, 0);
  add(pend, cyl(0.011, 0.014, D.pend, 10), M.gold, 0, D.pend / 2, 0);
  const bob = add(pend, new THREE.OctahedronGeometry(0.075, 0), M.cyan, 0, 0.27, 0);
  bob.scale.set(1, 1.15, 0.7);
  add(pend, ball(0.022, 12, 8), M.gold, 0, D.pend - 0.02, 0, false);

  // 侧面发条钥匙
  const wind = node(head, 0.25, 0.22, 0);
  add(wind, cyl(0.018, 0.018, 0.12, 10).rotateZ(PI / 2), M.gold, 0.05, 0, 0);
  [-1, 1].forEach((s) => add(wind, new THREE.TorusGeometry(0.05, 0.016, 8, 18).rotateY(PI / 2), M.gold, 0.12, s * 0.055, 0));

  // ────────────────────────────── 四肢 ──────────────────────────────
  // 每节肢体原点在近端关节，沿 -Y 伸展，+Z 为"正面"
  const arms = SIDE.map((s, i) => {
    const upper = node(rig);
    add(upper, ball(0.115), M.coat).scale.set(1.05, 0.95, 1.05);
    add(upper, cyl(0.095, 0.075, D.upper), M.coat, 0, -D.upper / 2, 0);
    const pad = add(upper, new THREE.TorusGeometry(0.1, 0.014, 8, 24), M.gold, 0, -0.045, 0, false);
    pad.rotation.x = PI / 2;
    const fore = node(rig);
    add(fore, ball(0.077, 16, 12), M.coat);
    add(fore, cyl(0.075, 0.105, D.fore - 0.04), M.coat, 0, -(D.fore - 0.04) / 2, 0);
    add(fore, cyl(0.108, 0.108, 0.03, 20), M.cyan, 0, -D.fore + 0.05, 0, false);
    add(fore, cyl(0.082, 0.075, 0.06), M.ivory, 0, -D.fore + 0.015, 0);

    const hand = node(rig);
    add(hand, rbox(0.135, 0.14, 0.075, 0.03), M.ivory, 0, -0.07, 0);
    const fingers = [-1.5, -0.5, 0.5, 1.5].map((k) => {
      const a = node(hand, k * 0.035, -0.135, 0);
      add(a, new THREE.CapsuleGeometry(0.0195, 0.045, 4, 8), M.ivory, 0, -0.026, 0, false);
      const b = node(a, 0, -0.058, 0);
      add(b, new THREE.CapsuleGeometry(0.0185, 0.035, 4, 8), M.ivory, 0, -0.022, 0, false);
      return { a, b, index: k * -s === 1.5 };
    });
    const thumb = node(hand, -s * 0.062, -0.045, -0.01);
    add(thumb, new THREE.CapsuleGeometry(0.022, 0.06, 4, 8), M.ivory, 0, -0.035, 0, false);
    [-1, 0, 1].forEach((k) => add(hand, rbox(0.008, 0.06, 0.01, 0.003), M.violet, k * 0.035, -0.07, 0.036, false));
    return { s, i, upper, fore, hand, fingers, thumb, mem: v3() };
  });

  const baton = node(arms[0].hand, 0.0, -0.1, -0.045);
  baton.rotation.x = -0.25;
  add(baton, new THREE.SphereGeometry(0.035, 14, 10), M.gold, 0, 0.03, 0);
  add(baton, cyl(0.013, 0.007, 0.56, 8), M.cyan, 0, -0.27, 0, false);
  const batonA = new THREE.Object3D();
  batonA.position.y = -0.16;
  const batonB = new THREE.Object3D();
  batonB.position.y = -0.56;
  baton.add(batonA, batonB);

  const legs = SIDE.map((s, i) => {
    const thigh = node(rig);
    add(thigh, ball(0.125), M.pants);
    add(thigh, cyl(0.125, 0.1, D.thigh), M.pants, 0, -D.thigh / 2, 0);
    add(thigh, rbox(0.012, D.thigh * 0.9, 0.05, 0.005), M.cyan, s * 0.112, -D.thigh / 2, 0, false).rotation.z = -s * 0.055;
    const shin = node(rig);
    add(shin, ball(0.102), M.pants);
    add(shin, cyl(0.1, 0.135, D.shin * 0.72), M.pants, 0, -D.shin * 0.36, 0);
    add(shin, cyl(0.138, 0.138, 0.035, 22), M.coat, 0, -D.shin * 0.72, 0);
    add(shin, cyl(0.06, 0.06, D.shin * 0.3), M.ebony, 0, -D.shin * 0.86, 0);
    const foot = node(rig);
    add(foot, rbox(0.2, 0.06, 0.42, 0.025), M.cyan, 0, -0.1, 0.075);
    add(foot, rbox(0.185, 0.1, 0.24, 0.04), M.ivory, 0, -0.04, 0.0);
    add(foot, ball(0.098), M.ivory, 0, -0.065, 0.17).scale.set(0.98, 0.72, 1.12);
    add(foot, rbox(0.13, 0.12, 0.1, 0.03), M.coat, 0, 0.02, -0.05);
    [0.05, 0.095].forEach((z) => add(foot, rbox(0.12, 0.014, 0.022, 0.005), M.coat, 0, 0.022 - z * 0.25, z, false));
    add(foot, rbox(0.206, 0.03, 0.12, 0.01), M.gold, 0, -0.055, -0.07, false);
    return { s, i, thigh, shin, foot, mem: v3() };
  });

  // ────────────────────────────── 琴键燕尾 ──────────────────────────
  const TAILS = 13;
  const tails = [];
  for (let i = 0; i < TAILS; i++) {
    const u = i / (TAILS - 1);
    const phi = lerp(0.36 * PI, 1.64 * PI, u);
    const back = sin(u * PI);
    const len = 0.27 + 0.43 * back ** 1.5;
    const base = node(pelvis, sin(phi) * 0.205, 0.07, cos(phi) * 0.165);
    base.rotation.y = phi;
    const hinge = node(base);
    const mat = std(0xf4f3ff, 0.3, 0.02, { emissive: PRIMARY, emissiveIntensity: 0 });
    add(hinge, rbox(0.074, len, 0.026, 0.008), mat, 0, -len / 2, 0.012);
    add(hinge, rbox(0.07, 0.018, 0.03, 0.005), M.cyan, 0, -len + 0.004, 0.012, false);
    if ([0, 1, 3, 4, 5].includes(i % 7) && i < TAILS - 1) {
      add(hinge, rbox(0.044, len * 0.58, 0.032, 0.008), M.ebony, 0.044, -len * 0.31, 0.034);
    }
    tails.push({ hinge, mat, len, at: base.position, r: v3(sin(phi), 0, cos(phi)), a: 0.15, v: 0, hot: 0 });
  }

  // ────────────────────────────── 特效（世界坐标系锚定） ─────────────
  const fx = new THREE.Group();
  group.add(fx);

  // 五线谱光轨：沿指挥棒(或扫腿)长度取 5 点，逐帧留痕
  const TN = 56;
  const TLIFE = 0.62;
  const trail = { a: [], pos: new Float32Array(TN * 30), col: new Float32Array(TN * 30), src: '' };
  for (let i = 0; i < TN; i++) trail.a.push({ p: v3(), q: v3(), t: 99, k: 0 });
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trail.pos, 3).setUsage(THREE.DynamicDrawUsage));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trail.col, 3).setUsage(THREE.DynamicDrawUsage));
  const tIdx = [];
  for (let i = 0; i < TN - 1; i++) {
    for (let l = 0; l < 5; l++) {
      const a = i * 10 + l * 2;
      tIdx.push(a, a + 1, a + 10, a + 1, a + 11, a + 10);
    }
  }
  trailGeo.setIndex(tIdx);
  const trailMesh = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
  }));
  trailMesh.frustumCulled = false;
  fx.add(trailMesh);

  // 飞舞音符
  const noteMats = [glow(PRIMARY, 1.3), glow(ACCENT, 1.2), glow(0xf0f4ff, 0.7), M.gold];
  const headGeo = ball(0.07, 14, 10).scale(1.25, 0.85, 0.7).rotateZ(0.4);
  const stemGeo = cyl(0.011, 0.011, 0.3, 6).translate(0.075, 0.16, 0);
  const flagGeo = rbox(0.11, 0.035, 0.02, 0.008).rotateZ(-0.6).translate(0.12, 0.27, 0);
  const notes = [];
  for (let i = 0; i < 22; i++) {
    const n = node(fx);
    [headGeo, stemGeo, flagGeo].forEach((g) => add(n, g, noteMats[i % 4], 0, 0, 0, false));
    n.visible = false;
    notes.push({ n, v: v3(), t: 9, life: 1, w: 0, size: 1 });
  }
  let noteAt = 0;
  function spawnNote(x, y, z, vx, vy, vz, life = 1.1, size = 1) {
    const o = notes[noteAt++ % notes.length];
    o.n.position.set(x, y, z);
    o.v.set(vx, vy, vz);
    Object.assign(o, { t: 0, life, size, w: (Math.random() - 0.5) * 5 });
    o.n.visible = true;
  }

  // 地面冲击波
  const rings = [0, 1, 2].map((i) => {
    const m = add(fx, new THREE.RingGeometry(0.9, 1, 56).rotateX(-PI / 2), new THREE.MeshBasicMaterial({
      color: i % 2 ? ACCENT : PRIMARY, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }), 0, 0.03 + i * 0.004, 0, false);
    m.visible = false;
    return { m, t: 9, r: 1 };
  });
  let ringAt = 0;
  function shock(x, z, r = 2.2) {
    const o = rings[ringAt++ % rings.length];
    o.m.position.x = x;
    o.m.position.z = z;
    Object.assign(o, { t: 0, r });
    o.m.visible = true;
  }

  // 舞台地板钢琴
  const KEY_W = 0.42;
  const keyX = (k) => (k - 4.5) * KEY_W;
  const PIANO_Z = 0.1;
  const piano = node(fx);
  const pianoKeys = [];
  const whiteGeo = rbox(KEY_W - 0.025, 0.05, 1.5, 0.012);
  const blackGeo = rbox(0.22, 0.06, 0.85, 0.015);
  for (let k = 0; k < 10; k++) {
    const mat = std(0xe9ebff, 0.35, 0, { emissive: k % 2 ? ACCENT : PRIMARY, emissiveIntensity: 0.1 });
    const m = add(piano, whiteGeo, mat, keyX(k), 0, PIANO_Z, false);
    m.receiveShadow = true;
    pianoKeys.push({ m, mat, hot: 0 });
    if ([0, 2, 3, 5, 6].includes(k % 7) && k < 9) add(piano, blackGeo, M.ebony, keyX(k) + KEY_W / 2, 0.035, PIANO_Z - 0.32, false);
  }
  let pianoOn = 0;

  // 等待席道具：全息小键盘 + 打分牌
  const mini = node(rig, 0, 1.12, 0.5);
  const miniMat = new THREE.MeshBasicMaterial({ color: PRIMARY, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const miniKeys = [];
  for (let k = 0; k < 9; k++) miniKeys.push(add(mini, rbox(0.075, 0.018, 0.24, 0.005), miniMat.clone(), (k - 4) * 0.084, 0, 0, false));
  let miniOn = 0;

  const paddle = node(rig);
  add(paddle, cyl(0.02, 0.024, 0.3, 10), M.gold, 0, 0.1, 0);
  add(paddle, cyl(0.27, 0.27, 0.035, 36).rotateX(PI / 2), M.coat, 0, 0.47, 0);
  add(paddle, new THREE.TorusGeometry(0.27, 0.02, 10, 40), M.cyan, 0, 0.47, 0, false);
  const scoreMat = textPlane(256, 256, (g) => {
    g.fillStyle = '#ffffff';
    g.font = '900 132px -apple-system, "Segoe UI", sans-serif';
    g.fillText('63', 122, 108);
    g.font = 'bold 38px -apple-system, sans-serif';
    g.font = 'bold 34px -apple-system, sans-serif'; g.fillText('PTS', 214, 132);
    g.fillStyle = '#fde68a';
    g.font = 'bold 44px -apple-system, sans-serif';
    g.font = 'bold 32px -apple-system, sans-serif'; g.fillText('BARELY PASS', 128, 200);
  });
  [1, -1].forEach((s) => {
    const p = add(paddle, new THREE.PlaneGeometry(0.46, 0.46), scoreMat, 0, 0.47, s * 0.022, false);
    if (s < 0) p.rotation.y = PI;
  });
  let paddleOn = 0;

  const aura = new THREE.PointLight(PRIMARY, 3, 5, 1.6);
  aura.position.set(0, 1.3, 0.7);
  rig.add(aura);

  // ────────────────────────────── 姿势数据 ──────────────────────────
  const pair = (f) => [f(0), f(1)];
  const P = {
    hip: v3(), q: new Quat(), chest: v3(), head: v3(),
    hand: pair(() => v3()), handRig: [0, 0], elbow: pair(() => v3()),
    foot: pair(() => v3()), footAir: pair(() => v3()), air: [0, 0], knee: pair(() => v3()),
    pitch: [0, 0], toe: [0, 0], plant: [0, 0], curl: [0, 0], index: [0, 0], roll: [0, 0],
    baton: 1, pend: 1, spin: 0, pendSwing: 1,
  };
  function resetPose() {
    P.hip.set(0, 0.95, 0);
    P.q.identity();
    P.chest.set(0, 0, 0);
    P.head.set(0, 0, 0);
    for (const i of [0, 1]) {
      const s = SIDE[i];
      P.hand[i].set(s * 0.44, -0.12, 0.14);
      P.elbow[i].set(s * 0.7, -0.35, -0.7);
      P.foot[i].set(s * 0.19, D.ankle, 0);
      P.footAir[i].set(s * 0.2, -0.8, 0.05);
      P.knee[i].set(s * 0.18, 0.05, 1);
      P.handRig[i] = P.air[i] = P.pitch[i] = P.plant[i] = P.roll[i] = 0;
      P.toe[i] = s * 0.25;
      P.curl[i] = 0.35;
      P.index[i] = -1; // -1 = 跟随 curl
    }
    P.curl[0] = 0.9;
    P.baton = P.pend = P.pendSwing = 1;
    P.spin = 0;
  }
  const newFrame = () => ({
    hip: v3(), q: new Quat(), chestQ: new Quat(), headQ: new Quat(),
    hand: pair(() => v3()), elbow: pair(() => v3()), foot: pair(() => v3()), knee: pair(() => v3()),
    n: new Float32Array(17),
  });
  const F = newFrame(); // 当前帧
  const S = newFrame(); // 动作切换瞬间的快照
  const L = newFrame(); // 上一帧输出
  function copyFrame(a, b) {
    ['hip', 'q', 'chestQ', 'headQ'].forEach((k) => a[k].copy(b[k]));
    ['hand', 'elbow', 'foot', 'knee'].forEach((k) => { a[k][0].copy(b[k][0]); a[k][1].copy(b[k][1]); });
    a.n.set(b.n);
  }

  const eul = new THREE.Euler();
  const t1 = v3();
  const t2 = v3();
  const t3 = v3();
  const q1 = new Quat();
  const q2 = new Quat();
  const chestOff = v3(0, D.chestY, 0);

  /** 把动作函数写的"局部姿势"换算到 rig 空间 */
  function resolvePose() {
    F.hip.copy(P.hip);
    F.q.copy(P.q);
    F.chestQ.setFromEuler(eul.set(P.chest.x, P.chest.y, P.chest.z));
    F.headQ.setFromEuler(eul.set(P.head.x, P.head.y, P.head.z));
    q1.copy(F.q).multiply(F.chestQ);
    for (const i of [0, 1]) {
      t1.copy(P.hand[i]).applyQuaternion(q1).add(t2.copy(chestOff).applyQuaternion(F.q)).add(F.hip);
      F.hand[i].copy(t1).lerp(P.hand[i], P.handRig[i]);
      F.elbow[i].copy(P.elbow[i]).normalize().applyQuaternion(q1);
      t1.copy(P.footAir[i]).applyQuaternion(F.q).add(F.hip);
      F.foot[i].copy(P.foot[i]).lerp(t1, P.air[i]);
      F.knee[i].copy(P.knee[i]).normalize().applyQuaternion(F.q);
      F.n.set([P.air[i], P.pitch[i], P.toe[i], P.plant[i], P.curl[i], P.index[i] < 0 ? P.curl[i] : P.index[i], P.roll[i]], i * 7);
    }
    F.n[14] = P.baton;
    F.n[15] = P.pend;
    F.n[16] = P.pendSwing;
  }
  // 末端相对关节根部做"保长度"插值，避免过渡时手脚穿过身体中心而翻折
  const qa = new Quat();
  const qb = new Quat();
  const qm = new Quat();
  const la = v3();
  const lb = v3();
  function rootPoint(out, f, i, arm, q) {
    q.copy(f.q);
    if (!arm) return out.set(SIDE[i] * D.hipX, D.hipY, 0).applyQuaternion(q).add(f.hip);
    out.copy(chestOff).applyQuaternion(q).add(f.hip);
    q.multiply(f.chestQ);
    return out.add(t3.set(SIDE[i] * D.shX, D.shY, 0).applyQuaternion(q));
  }
  function limbLocal(out, f, i, arm, q) {
    rootPoint(out, f, i, arm, q);
    out.subVectors((arm ? f.hand : f.foot)[i], out);
    return out.applyQuaternion(q.invert());
  }
  // 目标姿势自身在旋转时，普通 slerp 会在 180° 处突然改走另一侧；
  // 这里让目标四元数逐帧保持同一半球，并允许走长弧
  const rawQ = new Quat();
  let arcFresh = true;
  function slerpArc(q, from, k) {
    const ref = arcFresh ? from : rawQ;
    if (q.dot(ref) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
    rawQ.copy(q);
    arcFresh = false;
    const th = Math.acos(clamp(q.dot(from), -1, 1));
    const sn = sin(th);
    if (sn < 0.02) { q.slerp(from, k); return; }
    const a = sin((1 - k) * th) / sn;
    const c = sin(k * th) / sn;
    q.set(q.x * a + from.x * c, q.y * a + from.y * c, q.z * a + from.z * c, q.w * a + from.w * c).normalize();
  }
  const localA = [v3(), v3(), v3(), v3()];
  const poleA = [v3(), v3(), v3(), v3()];
  function blendFrom(w) {
    const k = 1 - w;
    for (let j = 0; j < 4; j++) {
      const i = j % 2;
      const arm = j < 2;
      limbLocal(la, S, i, arm, qa);
      limbLocal(lb, F, i, arm, qb);
      const len = lerp(lb.length(), la.length(), k);
      localA[j].copy(lb).lerp(la, k);
      localA[j].setLength(max(0.05, len));
      // 肘/膝朝向同样在局部空间插值
      la.copy((arm ? S.elbow : S.knee)[i]).applyQuaternion(qa);
      poleA[j].copy((arm ? F.elbow : F.knee)[i]).applyQuaternion(qb).lerp(la, k);
    }
    F.hip.lerp(S.hip, k);
    slerpArc(F.q, S.q, k);
    F.chestQ.slerp(S.chestQ, k);
    F.headQ.slerp(S.headQ, k);
    for (const i of [0, 1]) {
      const free = max(S.n[i * 7], F.n[i * 7]); // 任一端腾空 → 局部插值；两端都踩地 → 地面直线插值
      rootPoint(t1, F, i, true, qm);
      F.hand[i].copy(localA[i]).applyQuaternion(qm).add(t1);
      F.elbow[i].copy(poleA[i]).applyQuaternion(qm);
      rootPoint(t1, F, i, false, qm);
      t2.copy(localA[i + 2]).applyQuaternion(qm).add(t1);
      F.foot[i].lerp(S.foot[i], k).lerp(t2, free);
      F.knee[i].copy(poleA[i + 2]).applyQuaternion(qm);
    }
    for (let i = 0; i < 17; i++) F.n[i] = lerp(F.n[i], S.n[i], k);
  }

  // 身体不穿地：检查头/肩/骨盆等采样点，必要时整体抬高
  const bodyPts = [];
  [-1, 1].forEach((x) => [-1, 1].forEach((z) => {
    bodyPts.push(['h', v3(x * 0.33, 0.0, z * 0.27), 0], ['h', v3(x * 0.16, 0.6, z * 0.135), 0]);
  }));
  SIDE.forEach((s) => bodyPts.push(['c', v3(s * D.shX, D.shY, 0), 0.12]));
  bodyPts.push(['c', v3(0, 0.3, -0.12), 0.1], ['c', v3(0, 0.3, 0.12), 0.1], ['p', v3(), 0.18]);
  const bodyQ = { p: new Quat(), c: new Quat(), h: new Quat() };
  const bodyO = { p: v3(), c: v3(), h: v3() };
  function bodyFrames() {
    bodyQ.p.copy(F.q);
    bodyO.p.copy(F.hip);
    bodyQ.c.copy(F.q).multiply(F.chestQ);
    bodyO.c.copy(chestOff).applyQuaternion(F.q).add(F.hip);
    bodyQ.h.copy(bodyQ.c).multiply(F.headQ);
    bodyO.h.set(0, D.neckY, 0).applyQuaternion(bodyQ.c).add(bodyO.c);
  }
  function floorGuard() {
    bodyFrames();
    let lowest = 0;
    for (const [k, p, r] of bodyPts) lowest = min(lowest, t1.copy(p).applyQuaternion(bodyQ[k]).y + bodyO[k].y - r);
    if (lowest < 0) {
      F.hip.y -= lowest;
      for (const i of [0, 1]) {
        F.hand[i].y -= lowest * (1 - F.n[i * 7 + 3]);
        F.foot[i].y -= lowest * F.n[i * 7];
      }
      bodyFrames();
    }
  }

  // ────────────────────────────── IK 求解 ───────────────────────────
  const mtx = new THREE.Matrix4();
  const bx = v3();
  const by = v3();
  const bz = v3();
  function aim(obj, from, to, front) {
    by.subVectors(from, to).normalize();
    bx.crossVectors(by, front);
    if (bx.lengthSq() < 1e-6) bx.crossVectors(by, abs(by.x) < 0.9 ? X : Z);
    bx.normalize();
    bz.crossVectors(bx, by);
    obj.quaternion.setFromRotationMatrix(mtx.makeBasis(bx, by, bz));
    obj.position.copy(from);
  }
  const joint = v3();
  const end = v3();
  const dir = v3();
  const bend = v3();
  let frameDt = 1 / 60;
  /** mem: 上一帧弯曲方向(存于父骨骼局部空间)，限制肘/膝瞬间翻面 */
  function ik(root, target, a, b, pole, mem, parentQ) {
    dir.subVectors(target, root);
    const d = clamp(dir.length(), abs(a - b) + 0.03, a + b - 0.004);
    dir.normalize();
    end.copy(root).addScaledVector(dir, d);
    bend.copy(pole).addScaledVector(dir, -pole.dot(dir));
    if (bend.lengthSq() < 1e-5) bend.set(dir.y, -dir.x, 0.01);
    bend.normalize();
    if (mem.lengthSq() > 0) {
      t2.copy(mem).applyQuaternion(parentQ);
      const near = t2.dot(bend);
      if (near < 0.985) {
        if (near < -0.95) t2.addScaledVector(t1.crossVectors(dir, bend), 0.4);
        t2.lerp(bend, damp(26, frameDt));
        t2.addScaledVector(dir, -t2.dot(dir));
        if (t2.lengthSq() > 1e-4) bend.copy(t2).normalize();
      }
    }
    mem.copy(bend).applyQuaternion(q2.copy(parentQ).invert());
    const c = (a * a + d * d - b * b) / (2 * d);
    joint.copy(root).addScaledVector(dir, c).addScaledVector(bend, sqrt(max(0, a * a - c * c)));
  }
  const root = v3();
  const front = v3();
  function solveRig() {
    floorGuard();
    pelvis.position.copy(F.hip);
    pelvis.quaternion.copy(F.q);
    chest.quaternion.copy(F.chestQ);
    head.quaternion.copy(F.headQ);

    for (const { s, i, upper, fore, hand, fingers, thumb } of arms) {
      const [, , , plant, curl, index, roll] = F.n.subarray(i * 7, i * 7 + 7);
      root.set(s * D.shX, D.shY, 0).applyQuaternion(bodyQ.c).add(bodyO.c);
      t3.copy(F.hand[i]);
      t3.y = max(t3.y, 0.07);
      ik(root, t3, D.upper, D.fore, F.elbow[i], arms[i].mem, bodyQ.c);
      if (joint.y < 0.09) joint.y = 0.09;
      front.copy(bend).negate();
      aim(upper, root, joint, front);
      aim(fore, joint, end, front);
      hand.position.copy(end);
      hand.quaternion.copy(fore.quaternion);
      if (roll) hand.quaternion.multiply(q2.setFromAxisAngle(Y, -s * roll));
      if (plant > 0.001) {
        // 手掌平按地面，指尖朝外
        by.set(-s * 0.5, 0, -0.86).applyQuaternion(q1.setFromAxisAngle(Y, yawOf(F.q)));
        bx.crossVectors(by, Y).normalize();
        q2.setFromRotationMatrix(mtx.makeBasis(bx, by, Y));
        hand.quaternion.slerp(q2, plant);
      }
      const open = lerp(curl, 0.02, plant);
      for (const f of fingers) {
        const c = f.index ? lerp(index, 0.02, plant) : open;
        f.a.rotation.x = c * 1.5;
        f.b.rotation.x = c * 1.7;
        f.a.rotation.z = (1 - c) * f.a.position.x * 3;
      }
      thumb.rotation.set(open * 0.9, 0, -s * lerp(0.9, 0.25, open));
    }

    for (const { s, i, thigh, shin, foot } of legs) {
      const [air, pitch, toe] = F.n.subarray(i * 7, i * 7 + 3);
      root.set(s * D.hipX, D.hipY, 0).applyQuaternion(F.q).add(F.hip);
      ik(root, F.foot[i], D.thigh, D.shin, F.knee[i], legs[i].mem, F.q);
      if (end.y < D.ankle) end.y = D.ankle;
      if (joint.y < 0.12) joint.y = 0.12;
      front.copy(bend);
      aim(thigh, root, joint, front);
      aim(shin, joint, end, front);
      foot.position.copy(end);
      q2.copy(shin.quaternion).multiply(q1.setFromAxisAngle(X, 0.55));
      foot.quaternion.setFromEuler(eul.set(pitch, yawOf(F.q) + toe, 0, 'YXZ'));
      eul.order = 'XYZ';
      foot.quaternion.slerp(q2, smooth(air));
      // 鞋底不穿地
      let low = 1;
      for (const [x, y, z] of [[-0.09, -0.13, 0.28], [0.09, -0.13, 0.28], [-0.09, -0.13, -0.13], [0.09, -0.13, -0.13]]) {
        low = min(low, t1.set(x, y, z).applyQuaternion(foot.quaternion).y + foot.position.y);
      }
      if (low < 0) foot.position.y -= low;
    }
  }
  function yawOf(q) {
    t1.set(0, 0, 1).applyQuaternion(q);
    if (hypot(t1.x, t1.z) < 0.25) return 0;
    return atan2(t1.x, t1.z);
  }

  // ────────────────────────────── 动作辅助 ──────────────────────────
  const ctl = { x: 0, z: 0, yaw: 0, k: 9, face: 'open', trail: '', piano: 0, mini: 0, paddle: 0 };
  let A = null; // 当帧 audio
  const NOTE = [220, 246.94, 261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25, 587.33, 659.25];
  const hot = (i, v = 1) => { const t = tails[mod(i, TAILS)]; t.hot = v; t.v += 5 * v; };
  function tone(k, dur = 0.16, wave = 'triangle', vol = 0.3) {
    A.playTone(NOTE[mod(k, NOTE.length)], dur, wave, vol);
    hot(k + 1);
  }
  const chord = (ks, dur, wave, vol) => ks.forEach((k) => tone(k, dur, wave, vol));
  const here = (dx = 0, dz = 0) => [group.position.x + dx, group.position.z + dz];
  function burst(n, y = 1.2, spread = 1.6) {
    const [x, z] = here();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.4;
      spawnNote(x + cos(a) * 0.3, y, z + sin(a) * 0.3, cos(a) * spread, 1.6 + (i % 3) * 0.4, sin(a) * spread, 1.1, 1);
    }
  }
  const step = (i, x, z, lift = 0, pitch = 0) => {
    P.foot[i].set(x, D.ankle + lift + sin(max(0, pitch)) * 0.24, z);
    P.pitch[i] = pitch;
  };
  const setHands = (l, r) => { P.hand[0].set(...l); P.hand[1].set(...r); };
  const spinUp = (b, t) => (b < t ? (b * b) / (2 * t) : b - t / 2); // 匀加速起转
  const mirror = (a) => [-a[0], a[1], a[2]];
  const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

  // ────────────────────────────── 舞台动作库 ────────────────────────
  // pose(b): b 为动作内连续拍数；tick(h): 每半拍触发一次（音效/特效）
  const TUT = [
    [[-0.62, 0.68, 0.12], [0.62, 0.68, 0.12]], [[-0.62, 0.68, 0.12], [0.62, 0.02, 0.12]],
    [[-0.12, 0.46, 0.46], [0.12, 0.22, 0.46]], [[-0.12, 0.2, 0.46], [0.12, 0.46, 0.46]],
    [[-0.62, 0.02, 0.12], [0.62, 0.68, 0.12]], [[-0.1, 0.36, 0.44], [0.62, 0.68, 0.12]],
    [[-0.62, 0.68, 0.12], [0.1, 0.36, 0.44]], [[-0.1, 0.98, 0.12], [0.1, 0.98, 0.12]],
  ];
  const PIANO_ROOTS = [3, 5, 7, 6, 4, 2, 0, 3];
  const pianoNote = (s) => PIANO_ROOTS[clamp(s >> 1, 0, 7)] + (s % 2 ? 0 : 2); // 偶数步右侧脚踩三度音

  const STAGE = {
    toprock: {
      beats: 4, text: 'Downbeat! Op.56 begins', fade: 0.6,
      pose(b) {
        const k = floor(b);
        const ph = b - k;
        const s = k % 2 ? 1 : -1;
        const i = s > 0 ? 1 : 0;
        const kick = sin(PI * smooth(ph * 1.15));
        P.hip.set(-s * 0.09 * kick, 0.9 + 0.06 * kick, -0.06 * kick);
        P.chest.set(0.12, s * 0.45 * kick, -s * 0.12);
        P.head.set(0.05, -s * 0.3 * kick, s * 0.12);
        step(i, s * lerp(0.19, -0.16, kick), 0.5 * kick, 0.2 * kick, -0.35 * kick);
        step(1 - i, -s * 0.19, -0.08 * kick, 0, 0.25 * kick);
        const o = smooth(kick * 1.3);
        const open = [0.66, 0.42, 0.12];
        const cross = [-0.1, 0.18, 0.4];
        const h = mix3(open, cross, o);
        setHands(mirror(h), h);
        P.hand[0].y += 0.09 * o;
        ctl.x = sin(b * PI / 2) * 0.7;
        ctl.z = 0.6;
        ctl.yaw = sin(b * PI / 2) * 0.25;
        ctl.face = 'happy';
        ctl.trail = 'baton';
      },
      tick(h) {
        if (h % 2 === 0) A.playDrum('clap', 0.3);
        tone([0, 2, 4, 7, 6, 4, 2, 4][h % 8], 0.14, 'triangle', 0.26);
      },
    },

    tut: {
      beats: 4, text: 'Popping · Precision Lock', fade: 0.25,
      pose(b) {
        const h = floor(b * 2);
        const e = snap(fract(b * 2), 2.1);
        const a = TUT[mod(h - 1, 8)];
        const c = TUT[h % 8];
        setHands(mix3(a[0], c[0], e), mix3(a[1], c[1], e));
        P.elbow[0].set(-1, -0.15, 0.1);
        P.elbow[1].set(1, -0.15, 0.1);
        const s = h % 2 ? 1 : -1;
        P.chest.set(-0.12 * (1 - e), s * 0.24 * e - s * 0.24 * (1 - e), 0);
        P.head.set(0, (s * e - s * (1 - e)) * 0.6, floor(h / 2) % 2 ? 0.18 : -0.18);
        P.hip.set(s * 0.05 * e, 0.88 + 0.03 * (1 - e), 0);
        step(0, -0.27, 0.02);
        step(1, 0.27, 0.02);
        P.curl[0] = P.curl[1] = 0;
        P.baton = 0;
        P.pendSwing = 0.6;
        ctl.z = 1.1;
        ctl.face = 'open';
      },
      tick(h) {
        A.playTone([440, 659.25, 523.25, 783.99, 440, 587.33, 880, 659.25][h % 8], 0.07, 'square', 0.17);
        A.playDrum('hihat', 0.35);
        hot(h * 3, 0.8);
        if (h % 8 === 7) A.playHype('scratch', 0.4);
      },
    },

    metronome: {
      beats: 4, text: 'I AM the metronome', fade: 0.4,
      pose(b) {
        const fwd = smooth((b - 1.9) * 2.2) * (1 - smooth((b - 3.45) * 2));
        const side = 0.5 * cos(PI * b) * (1 - smooth((b - 1.6) * 2.5));
        P.q.setFromAxisAngle(X, 0.62 * fwd).multiply(q1.setFromAxisAngle(Z, side));
        P.hip.set(0, 0.85, 0).applyQuaternion(P.q);
        step(0, -0.08, 0);
        step(1, 0.08, 0);
        P.toe = [-0.1, 0.1];
        const up = 1 - fwd;
        setHands(mix3([-0.32, -0.16, -0.05], [-0.06, 0.98, 0.06], up), mix3([0.32, -0.16, -0.05], [0.06, 0.98, 0.06], up));
        P.hand[0].z += 0.42 * sin(PI * up); // 从身前划过
        P.hand[1].z += 0.42 * sin(PI * up);
        P.elbow[0].set(-1, 0, -0.1);
        P.elbow[1].set(1, 0, -0.1);
        P.head.set(-0.4 * fwd, 0, -side * 0.5);
        P.curl[1] = 0.1;
        P.pendSwing = 1.5;
        ctl.yaw = 0.55 * fwd;
        ctl.z = 0.4;
        ctl.face = fwd > 0.5 ? 'angry' : 'open';
        ctl.trail = 'baton';
      },
      tick(h) {
        if (h < 4 && h % 2 === 0) { // 滴——答——
          A.playTone(h % 4 ? 990 : 1480, 0.07, 'square', 0.22);
          A.playDrum('kick', 0.4);
          hot(h % 4 ? 0 : TAILS - 1, 1.2);
        }
        if (h === 4) A.playHype('laser', 0.45);
        if (h === 7) A.playDrum('snare', 0.4);
      },
    },

    piano: {
      beats: 8, text: 'Floor piano — dancing the melody', fade: 0.7,
      pose(b) {
        const s = b * 2;
        const rootX = (i) => keyX(PIANO_ROOTS[clamp(i, 0, 7)] + 1);
        const beat = floor(b);
        ctl.x = lerp(rootX(beat), rootX(beat + 1), smooth(fract(b)));
        ctl.z = 0.1;
        ctl.k = 16;
        const [gx, gz] = [group.position.x, group.position.z];
        // 侧 1 (x>0) 落在偶数半拍，侧 0 落在奇数半拍；脚在世界坐标里钉在琴键上
        for (const i of [0, 1]) {
          const off = i === 1 ? 0 : 1;
          const cyc = (s - off) / 2;
          const n = floor(cyc);
          const w = smooth((fract(cyc) - 0.5) * 2);
          const from = keyX(pianoNote(max(off, n * 2 + off)));
          const to = keyX(pianoNote(clamp((n + 1) * 2 + off, off, 14 + off)));
          const lift = sin(PI * w);
          step(i, lerp(from, to, w) - gx, 0.38 + (i ? 0.06 : -0.03) - gz, 0.05 + 0.24 * lift, 0.2 * lift);
          P.foot[i].applyAxisAngle(Y, -group.rotation.y);
        }
        const hop = abs(sin(PI * s));
        P.hip.set(0, 0.87 + 0.09 * hop, 0.2);
        const sw = sin(PI * b);
        P.chest.set(0.14, sw * 0.25, sw * 0.1);
        P.head.set(0.3, sw * 0.2, -sw * 0.15);
        setHands([-0.6, 0.35 + 0.22 * sw, 0.2], [0.6, 0.35 - 0.22 * sw, 0.2]);
        P.curl[1] = 0.15;
        ctl.piano = b < 7.7 ? 1 : 0;
        ctl.face = 'happy';
        ctl.trail = 'baton';
      },
      tick(h) {
        if (h > 15) return;
        const k = pianoNote(h);
        tone(k, 0.3, 'triangle', 0.42);
        A.playTone(NOTE[k] * 2, 0.12, 'sine', 0.12);
        pianoKeys[k].hot = 1;
        spawnNote(keyX(k), 0.2, 0.6, (Math.random() - 0.5) * 0.5, 2.1, 0.5, 1.1);
        if (h === 15) chord([0, 2, 4], 0.5, 'triangle', 0.24);
      },
    },

    moonwalk: {
      beats: 4, text: 'Moonwalk — still on the beat', fade: 0.5,
      pose(b) {
        const k = floor(b);
        const ph = b - k;
        const flat = k % 2; // 平脚后滑，另一只踮脚支撑
        step(flat, SIDE[flat] * 0.1, lerp(0.28, -0.28, ph), 0, 0);
        step(1 - flat, -SIDE[flat] * 0.1, lerp(-0.28, 0.28, ph), 0, 0.75 * (1 - smooth((ph - 0.72) * 3.6)));
        P.toe = [-0.05, 0.05];
        P.hip.set(0, 0.87, 0);
        P.chest.set(0.2 + 0.05 * sin(TAU * ph), 0, 0);
        P.head.set(-0.05 + 0.18 * cos(TAU * ph), 0, 0);
        setHands([-0.36, -0.02, 0.24 * sin(PI * b)], [0.2, 0.92, 0.2]); // 左手扶摆针
        P.elbow[1].set(1, 0.3, 0.2);
        P.curl[1] = 0.2;
        ctl.x = 1.15 - 0.58 * b;
        ctl.z = 0.9;
        ctl.yaw = PI / 2 - 0.25;
        ctl.k = 12;
        ctl.face = 'wink';
        ctl.trail = 'baton';
      },
      tick(h) {
        if (h % 2 === 0) A.playTone(NOTE[7 - (h >> 1)] / 2, 0.42, 'sine', 0.36);
        else A.playDrum('hihat', 0.4);
        hot(12 - h, 0.7);
      },
    },

    windmill: {
      beats: 4, text: 'Windmill · Full Chord', fade: 0.7,
      pose(b) {
        const r = TAU * spinUp(b, 0.9) * 0.68;
        const prone = (1 - cos(r)) / 2;
        P.q.setFromAxisAngle(Y, r * 0.9)
          .multiply(q1.setFromAxisAngle(X, -PI / 2 - 0.2 + 0.1 * prone))
          .multiply(q2.setFromAxisAngle(Y, r));
        P.hip.set(0, 0.5 + 0.12 * prone, 0);
        P.air = [1, 1];
        P.footAir[0].set(-0.7, -0.42, 0.18);
        P.footAir[1].set(0.7, -0.42, 0.18);
        P.chest.set(0.15, 0, 0);
        P.head.set(0.45, 0, 0);
        setHands([-0.3, 0.12, 0.34], [0.3, 0.12, 0.34]);
        P.elbow[0].set(-1, -0.3, 0);
        P.elbow[1].set(1, -0.3, 0);
        P.baton = 0;
        P.pend = 0.3;
        P.spin = 7;
        ctl.x = cos(b * PI / 2) * 0.35;
        ctl.z = 0.3 + sin(b * PI / 2) * 0.35;
        ctl.face = 'angry';
        ctl.trail = 'leg';
      },
      tick(h) {
        chord([h % 8, (h % 8) + 2], 0.18, 'sawtooth', 0.12);
        if (h % 2 === 0) A.playDrum('kick', 0.35);
        if (h % 4 === 0) shock(...here(), 2.4);
      },
    },

    flare: {
      beats: 4, text: 'Thomas flares · Drawing staves', fade: 0.6,
      pose(b) {
        const th = TAU * b * 0.75;
        const lx = sin(th);
        const lz = cos(th); // 双腿中线方向
        t1.set(-lx * 0.72, 0.62, -lz * 0.72).normalize();
        t2.copy(Z).addScaledVector(t1, -t1.z).normalize(); // 胸口始终朝前
        t3.crossVectors(t1, t2);
        P.q.setFromRotationMatrix(mtx.makeBasis(t3, t1, t2));
        P.hip.set(lx * 0.2, 0.62, lz * 0.2);
        P.air = [0, 0];
        for (const i of [0, 1]) {
          const s = SIDE[i];
          // 双腿张开 100°，在身前/身后都保持左右不交叉
          const a = th + s * 0.88 * sin(clamp(lz * 1.25, -1, 1) * PI / 2);
          P.foot[i].set(P.hip.x + sin(a) * 0.82, 0.62 + 0.26 * lx * s, P.hip.z + cos(a) * 0.82);
          P.air[i] = 0;
          P.knee[i].set(0, 0.3, 1);
          const lift = smooth((lx * s - 0.25) * 2.2); // 腿扫过时该侧手抬起
          P.handRig[i] = 1;
          P.hand[i].set(s * 0.3 - lx * 0.36, 0.08 + 0.5 * lift, -lz * 0.36);
          P.plant[i] = 1 - lift;
          P.elbow[i].set(s * 1, 0, -0.3);
        }
        P.head.set(-0.15, 0, 0);
        P.baton = 0;
        P.pend = 0.7;
        P.spin = 6;
        ctl.z = 0.4;
        ctl.face = 'angry';
        ctl.trail = 'leg';
      },
      tick(h) {
        tone([0, 4, 7, 9, 7, 4, 2, 4][h % 8], 0.16, 'sawtooth', 0.18);
        if (h % 2 === 0) A.playDrum('snare', 0.25);
        if (h % 4 === 2) burst(4, 0.8, 2);
      },
    },

    topspin: {
      beats: 4, text: 'Signature: Pendulum Headspin!', fade: 0.95,
      pose(b) {
        const sp = TAU * (spinUp(b, 1) * 0.5 + b * b * 0.11);
        const tilt = 0.1 + 0.07 * sin(b * PI);
        P.q.setFromAxisAngle(Y, b * PI * 0.8)
          .multiply(q1.setFromAxisAngle(X, tilt))
          .multiply(q2.setFromAxisAngle(Y, sp - b * PI * 0.8))
          .multiply(q1.setFromAxisAngle(X, PI));
        P.hip.set(0, TIP, 0).applyQuaternion(q1.setFromAxisAngle(Y, b * PI * 0.8).multiply(q2.setFromAxisAngle(X, tilt)));
        P.air = [1, 1];
        const shapes = [
          [[-0.8, -0.28, 0], [0.8, -0.28, 0]], // 横叉
          [[-0.1, -0.42, 0.3], [0.1, -0.86, 0]], // 单腿 passé
          [[-0.14, -0.5, 0.52], [0.14, -0.5, -0.62]], // 前后叉
          [[-0.08, -0.88, 0], [0.08, -0.88, 0]], // 并拢加速
        ];
        const k = clamp(floor(b), 0, 3);
        const e = snap(b - k, 2);
        const a = shapes[max(0, k - 1)];
        P.footAir[0].set(...mix3(a[0], shapes[k][0], e));
        P.footAir[1].set(...mix3(a[1], shapes[k][1], e));
        const inn = smooth((b - 2.8) * 2);
        setHands(mix3([-0.8, 0.34, 0.05], [-0.1, 0.15, 0.34], inn), mix3([0.8, 0.34, 0.05], [0.1, 0.2, 0.34], inn));
        P.baton = 0;
        P.curl = [0.05, 0.05];
        P.pendSwing = 0;
        P.spin = 9 + b * 2;
        ctl.z = 0.3;
        ctl.k = 6;
        ctl.face = 'dizzy';
        ctl.trail = 'leg';
      },
      tick(h) {
        A.playTone(NOTE[4] * 2 ** (h / 8), 0.24, 'sine', 0.3);
        A.playDrum('hihat', 0.3);
        hot(h * 2);
        if (h % 2 === 0) shock(...here(), 1 + h * 0.25);
        if (h === 6) A.playHype('laser', 0.45);
      },
    },

    flip: {
      beats: 4, text: 'Backflip! Landed on beat 1', fade: 0.35,
      pose(b) {
        const c = floor(b / 2);
        const p = b - c * 2; // 每两拍一个空翻，恰好在强拍落地
        const up = clamp((p - 0.95) / 1.05);
        const flying = p > 0.95 ? 1 : 0;
        const height = 4 * up * (1 - up);
        const squat = flying ? 0 : sin(PI * clamp(p / 0.95)) * 0.3 + 0.12 * (1 - smooth(p * 2));
        const tuck = smooth(height * 1.3);
        const rot = TAU * smooth(up);
        if (c % 2 === 0) P.q.setFromAxisAngle(X, -rot);
        else P.q.setFromAxisAngle(Y, rot).multiply(q1.setFromAxisAngle(Z, sin(PI * up) * 0.9));
        P.hip.set(0, 0.94 - squat + height * 0.95, -squat * 0.25);
        const a = smooth(flying * min(up, 1 - up) * 4.5);
        for (const i of [0, 1]) {
          const s = SIDE[i];
          P.foot[i].set(s * 0.22, D.ankle, 0);
          P.air[i] = a;
          if (c % 2 === 0) P.footAir[i].set(s * 0.16, lerp(-0.8, -0.32, tuck), lerp(0.05, 0.38, tuck));
          else P.footAir[i].set(s * 0.5, -0.62, i ? 0.25 : -0.3);
        }
        const arm = flying ? tuck : 0;
        const raise = flying ? 1 - smooth((up - 0.6) * 2.5) : smooth((p - 0.45) * 2);
        const h = mix3(mix3([0.5, 0.05, -0.3], [0.42, 0.85, 0.1], raise), c % 2 ? [0.75, 0.4, 0] : [0.26, -0.02, 0.4], arm);
        h[2] += 0.45 * sin(PI * raise) * (1 - arm); // 摆臂从身前绕上去
        setHands(mirror(h), h);
        P.elbow[0].set(-1, -0.2, -0.3);
        P.elbow[1].set(1, -0.2, -0.3);
        P.chest.set(flying ? 0.2 * tuck : squat * 1.3, 0, 0);
        P.head.set(flying ? 0 : -squat, 0, 0);
        P.baton = 0;
        P.spin = flying * 5;
        ctl.x = c % 2 ? -0.8 : 0.8;
        ctl.z = 0.5;
        ctl.k = flying ? 5 : 1.5;
        ctl.face = flying ? 'open' : 'angry';
        ctl.trail = flying ? 'leg' : '';
      },
      tick(h) {
        if (h % 4 === 2) A.playHype('laser', 0.4);
        if (h % 4 === 0 && h) {
          A.playDrum('kick', 0.8);
          chord([0, 4, 7], 0.3, 'triangle', 0.26);
          shock(...here(), 2.6);
          burst(5, 0.4);
        }
      },
    },

    conduct: {
      beats: 4, text: 'Whole arena — follow my baton!', fade: 0.6,
      pose(b) {
        const a = PI * b;
        const spinT = smooth((b - 2.6) / 1.2);
        P.q.setFromAxisAngle(Y, TAU * 2 * spinT);
        const grow = 1 - 0.25 * spinT;
        P.hip.set(0.12 * sin(a) * (1 - spinT), 0.9 + 0.06 * abs(sin(a)), 0);
        const wide = lerp(0.36, 0.12, spinT);
        step(0, -wide, 0.05, 0, 0.6 * spinT);
        step(1, wide, -0.05, 0, 0.6 * spinT);
        P.hip.y += 0.08 * spinT;
        setHands(
          [(-0.42 - 0.26 * cos(a)) * grow, 0.52 + 0.4 * sin(a * 2 + 0.6), 0.34],
          [(0.46 + 0.24 * cos(a)) * grow, 0.52 + 0.4 * sin(a * 2 + 0.6), 0.34],
        );
        P.chest.set(-0.14 + 0.16 * sin(a * 2), 0.25 * sin(a), 0);
        P.head.set(-0.1 + 0.14 * sin(a * 2), 0.2 * sin(a), 0.12 * sin(a));
        P.curl[1] = 0.05;
        P.spin = 9 * sin(PI * spinT);
        ctl.z = 0.8;
        ctl.face = 'happy';
        ctl.trail = 'baton';
      },
      tick(h) {
        if (h % 2 === 0) chord([[0, 2, 4], [5, 7, 9], [2, 4, 6], [4, 6, 8]][(h >> 1) % 4], 0.46, 'triangle', 0.2);
        burst(3, 1.5, 1.9);
      },
    },

    freeze: {
      beats: 4, text: 'FREEZE! A rest is still music', fade: 0.7,
      pose(b) {
        const k = clamp(floor(b), 0, 3);
        const e = snap(b - k, 2.6);
        const lean = lerp([0.42, 0.3, 0.5, 0.42][max(0, k - 1)], [0.42, 0.3, 0.5, 0.42][k], e);
        // 角色左手 (x>0) 单手撑地倒立
        P.q.setFromAxisAngle(Y, 0.35).multiply(q1.setFromAxisAngle(Z, PI - lean));
        t1.set(D.shX, D.chestY + D.shY, 0).applyQuaternion(P.q);
        P.hip.set(0, 0.79 + 0.008 * sin(b * 40) * (1 - e), 0).sub(t1);
        const shapes = [
          [[-0.5, -0.42, 0.35], [0.1, -0.62, 0.42]],
          [[-0.12, -0.34, 0.46], [0.42, -0.74, -0.1]],
          [[-0.84, -0.2, 0.06], [0.84, -0.24, 0]],
          [[-0.62, -0.62, 0.08], [0.16, -0.42, 0.36]],
        ];
        const a = shapes[max(0, k - 1)];
        P.air = [1, 1];
        P.footAir[0].set(...mix3(a[0], shapes[k][0], e));
        P.footAir[1].set(...mix3(a[1], shapes[k][1], e));
        P.handRig[1] = P.plant[1] = 1;
        P.hand[1].set(0, 0.07, 0);
        P.elbow[1].set(1, 0, -0.4);
        const free = (n) => (n % 2 ? [-0.75, 0.42, 0.12] : [-0.36, 0.02, 0.2]);
        P.hand[0].set(...mix3(free(max(0, k - 1)), free(k), e));
        P.elbow[0].set(-1, 0, -0.2);
        P.curl[0] = 0.1;
        P.head.set(0.15, 0.25, 0.4);
        P.baton = 0;
        P.pend = 0.05;
        P.pendSwing = 0;
        ctl.z = 0.9;
        ctl.k = 5;
        ctl.face = k === 3 ? 'wink' : 'angry';
      },
      tick(h) {
        if (h % 2 === 0 && h < 6) {
          A.playDrum('snare', 0.45);
          A.playHype('scratch', 0.3);
          hot(h * 2);
          shock(...here(), 1.5);
        }
        if (h === 6) {
          A.playHype('airhorn', 0.55);
          chord([0, 4, 7, 9], 0.7, 'triangle', 0.2);
          burst(9, 1.2, 2.2);
          shock(...here(), 3.2);
        }
      },
    },
  };

  const PROGRAMS = [
    ['toprock', 'metronome', 'piano', 'flare', 'flip', 'topspin', 'freeze'],
    ['moonwalk', 'tut', 'windmill', 'conduct', 'flip', 'flare', 'topspin', 'freeze'],
    ['tut', 'piano', 'moonwalk', 'metronome', 'windmill', 'topspin', 'freeze'],
  ];

  // ────────────────────────────── 等待席动作库 ──────────────────────
  const groove = (b, depth = 0.05) => {
    const d = (1 + cos(TAU * b)) / 2; // 正拍下沉
    P.hip.set(0.05 * sin(PI * b), 0.975 - depth * d, 0);
    P.head.set(0.22 * d - 0.05, 0, 0.08 * sin(PI * b));
    return d;
  };
  const wait = {
    judge: { // 抱臂点头
      texts: ['Hmm… tempo is decent', 'Keep going, I am listening'],
      pose(b) {
        const d = groove(b);
        setHands([0.17, 0.2, 0.33], [-0.17, 0.12, 0.3]);
        P.elbow[0].set(-1, -0.6, 0.1);
        P.elbow[1].set(1, -0.6, 0.1);
        P.chest.set(-0.08, 0.1 * sin(b * PI / 4), 0);
        step(1, 0.24, 0.14, 0, -0.32 * (1 - d)); // 脚尖打拍
        P.toe[1] = 0.4;
        P.baton = 0;
        ctl.face = 'sleepy';
      },
      tick(h) {
        if (h % 4 === 2) A.playDrum('hihat', 0.4);
        if (h % 8 === 0) tone(0, 0.18, 'sine', 0.24);
      },
    },
    clap: { // 踏步 + 头顶鼓掌
      texts: ['👏 Polite applause for 6.3', '👏 Respect the effort'],
      pose(b) {
        const d = groove(b, 0.07);
        const s = sin(PI * b);
        const c = abs(cos(PI * b)); // 每个正拍合掌
        const hi = 0.42 * smooth((b - 3.3) * 1.5);
        const w = lerp(0.36, 0.045, c ** 3);
        setHands([-w, 0.42 + hi, 0.42 - hi * 0.4], [w, 0.42 + hi, 0.42 - hi * 0.4]);
        P.roll = [1.4, 1.4];
        P.elbow[0].set(-1, -0.7, 0);
        P.elbow[1].set(1, -0.7, 0);
        P.curl = [0, 0];
        step(s > 0 ? 0 : 1, (s > 0 ? -1 : 1) * 0.2, 0, 0.12 * abs(s), 0.3 * abs(s));
        P.chest.set(0.08 * d, 0, 0.1 * s);
        P.baton = 0;
        ctl.z = 0.18 * s;
        ctl.face = 'happy';
      },
      tick(h) {
        if (h % 2 === 0) A.playDrum('clap', 0.42);
        if (h % 16 === 14) A.playHype('cheer', 0.4);
      },
    },
    keys: { // 全息键盘给对手伴奏
      texts: ['Playing keys for you — relax', 'Free accompaniment for Astra'],
      pose(b) {
        groove(b);
        const run = sin(b * PI / 2);
        const j = (o) => 0.05 * max(0, sin(TAU * b * 2 + o));
        setHands([-0.17 + 0.09 * run, 0.13 + j(0), 0.4], [0.17 + 0.09 * run, 0.13 + j(PI), 0.4]);
        P.chest.set(0.16, 0.12 * run, 0.06 * run);
        P.head.x += 0.1;
        P.head.y = 0.3 * run;
        P.curl = [0.25 + 0.15 * sin(TAU * b * 2), 0.25 - 0.15 * sin(TAU * b * 2)];
        P.baton = 0;
        ctl.mini = 1;
        ctl.face = 'happy';
      },
      tick(h) {
        const k = [0, 4, 7, 4, 2, 4, 9, 7, 5, 7, 9, 7, 4, 6, 4, 2][h % 16];
        tone(k, 0.22, 'triangle', 0.34);
        miniKeys[k % 9].material.opacity = 1;
        if (h % 4 === 0) spawnSeatNote();
      },
    },
    conduct: { // 指挥对手跳舞
      texts: ['Follow my baton!', 'Left section is way off-beat!'],
      pose(b) {
        groove(b, 0.04);
        // 标准 4/4 指挥图示：下-内-外-上
        const pts = [[-0.34, 0.12, 0.45], [-0.08, 0.3, 0.45], [-0.66, 0.34, 0.36], [-0.36, 0.8, 0.34]];
        const k = floor(b);
        const h = mix3(pts[mod(k - 1, 4)], pts[k % 4], snap(fract(b), 1.7));
        P.hand[0].set(...h);
        P.hand[1].set(0.36, 0.3 + 0.2 * sin(b * PI / 2), 0.42);
        P.curl[1] = 0.05;
        P.chest.set(0.05, 0.1 * sin(b * PI / 2), 0);
        step(1, 0.22, 0.1);
        ctl.face = 'open';
        ctl.trail = 'baton';
      },
      tick(h) {
        if (h % 2 === 0) A.playTone(h % 8 ? 990 : 1480, 0.05, 'square', 0.16);
        if (h % 8 === 6) tone(7, 0.3, 'sine', 0.24);
      },
    },
    score: { // 举牌打分
      texts: ['63/100 — barely passing', 'Score: 63, not a point more'],
      pose(b) {
        const d = groove(b);
        const up = smooth(b * 1.2);
        P.hand[0].set(-0.5, lerp(0.1, 0.72 + 0.05 * d, up), 0.24);
        P.elbow[0].set(-1, -0.5, -0.2);
        P.curl[0] = 1;
        P.hand[1].set(0.34, -0.02, 0.06); // 叉腰
        P.elbow[1].set(1, 0, -0.5);
        P.chest.set(-0.05, 0, 0.08);
        P.head.z += 0.15;
        P.baton = 0;
        ctl.paddle = up;
        ctl.face = 'wink';
      },
      tick(h) {
        if (h === 1) A.playHype('taunt', 0.5);
        if (h === 5 || h === 7) A.playTone(h === 5 ? 392 : 311.1, 0.2, 'square', 0.18);
        if (h > 8 && h % 4 === 2) A.playDrum('snare', 0.25);
      },
    },
    wag: { // 摇手指 + 看表
      texts: ['No no no, rushing the beat!', '⏱ Still not finished?'],
      pose(b, v) {
        const d = groove(b);
        if (v % 2 === 0) {
          const w = sin(TAU * b);
          P.hand[1].set(0.4 + 0.12 * w, 0.66, 0.3);
          P.elbow[1].set(0.5, -1, 0.5);
          P.index[1] = 0;
          P.curl[1] = 1;
          P.hand[0].set(-0.34, -0.02, 0.06);
          P.elbow[0].set(-1, 0, -0.5);
          P.head.y = -0.35 * w;
          P.chest.set(0.12, -0.15, 0.06 * w);
          ctl.face = 'angry';
        } else {
          const tap = max(0, cos(TAU * b));
          P.hand[1].set(-0.02, 0.3, 0.42); // 抬腕看表
          P.elbow[1].set(1, -0.1, 0.2);
          P.hand[0].set(-0.06, 0.4 - 0.05 * tap, 0.46);
          P.elbow[0].set(-1, 0.1, 0.1);
          P.index[0] = 0;
          P.head.set(0.35 * (b % 4 < 2 ? 1 : 0), 0, 0.1);
          P.chest.set(0.05, 0, 0);
          ctl.face = 'sleepy';
        }
        step(0, -0.24, 0.12, 0, -0.3 * (1 - d));
        P.baton = 0;
      },
      tick(h, v) {
        if (v % 2 === 0) {
          if (h % 8 === 0) A.playHype('taunt', 0.45);
          if (h % 8 === 4) A.playHype('scratch', 0.35);
        } else if (h % 2 === 0) A.playTone(h % 4 ? 880 : 1174, 0.04, 'square', 0.2);
      },
    },
    hype: { // 临上场热身：拳击步 + 甩手
      texts: ['Warmed up — my stage next!', 'Step aside, headliner coming'],
      pose(b) {
        const hop = abs(sin(PI * b * 2));
        P.hip.set(0.06 * sin(PI * b), 0.91 + 0.08 * hop, 0);
        step(0, -0.2, -0.12, 0.07 * hop, 0.3);
        step(1, 0.2, 0.14, 0.07 * hop, 0.3);
        const j = max(0, sin(TAU * b));
        const k = max(0, -sin(TAU * b));
        setHands([-0.2, 0.4, 0.3 + 0.32 * j], [0.2, 0.4, 0.3 + 0.32 * k]);
        P.curl = [1, 1];
        P.chest.set(0.14, 0.3 * (j - k), 0);
        P.head.set(0.1, 0, 0.14 * sin(PI * b));
        P.baton = 0;
        ctl.z = 0.14 * sin(PI * b);
        ctl.face = 'angry';
      },
      tick(h) {
        A.playDrum(h % 2 ? 'hihat' : 'kick', 0.32);
        if (h % 4 === 0) tone((h >> 1) % 10, 0.12, 'sawtooth', 0.16);
      },
    },
  };
  const WAIT_ORDER = [
    ['clap', 'judge', 'keys', 'score', 'wag', 'conduct'],
    ['conduct', 'wag', 'clap', 'keys', 'judge', 'score'],
  ];
  const WAIT_LEN = 6; // 每 6 拍换一个戏份
  function spawnSeatNote() {
    const [x, z] = here();
    spawnNote(x + 0.2, 2.0, z + 0.2, -0.15, 0.7, 0.1, 1.2, 0.8);
  }

  // 未开赛待机
  const idle = {
    pose(b) {
      const br = sin(b * PI / 4);
      groove(b / 2, 0.025);
      P.chest.set(-0.03 + 0.02 * br, 0.06 * br, 0);
      const tw = b % 16 > 11 ? 1 : 0;
      P.hand[0].set(-0.4, tw ? 0.62 + 0.1 * sin(TAU * b) : 0.08 + 0.08 * sin(PI * b), 0.4);
      P.hand[1].set(0.34, -0.02, 0.06);
      P.elbow[1].set(1, 0, -0.5);
      ctl.face = b % 16 > 11 ? 'wink' : 'open';
      ctl.trail = 'baton';
    },
  };
  // 换场：上台冲浪滑入 / 下台倒滑挥手
  const enter = {
    pose(b) {
      const c = sin(PI * b);
      P.hip.set(0, 0.78 + 0.04 * c, 0);
      P.chest.set(0.3, 0.35, 0);
      P.head.set(-0.2, -0.25, 0);
      step(0, -0.14, -0.36, 0, 0.3);
      step(1, 0.14, 0.36);
      setHands([-0.66, 0.5, -0.3], [0.5, 0.35, 0.45]);
      P.curl[1] = 0.05;
      P.spin = 5;
      ctl.face = 'angry';
      ctl.trail = 'baton';
    },
  };
  const exit = {
    pose(b) {
      const s = sin(PI * b * 2);
      P.hip.set(0, 0.88, 0);
      step(0, -0.13, 0.26 * s, 0, max(0, s) * 0.6);
      step(1, 0.13, -0.26 * s, 0, max(0, -s) * 0.6);
      P.chest.set(-0.06, 0, 0);
      P.hand[1].set(0.45 + 0.14 * sin(TAU * b * 2), 0.8, 0.2); // 挥手告别
      P.curl[1] = 0;
      P.head.set(0.05, 0, 0.12 * s);
      ctl.face = 'wink';
      ctl.trail = 'baton';
    },
  };

  // ────────────────────────────── 每帧驱动 ──────────────────────────
  let moveKey = '';
  let fadeT = 1;
  let fadeD = 0.3;
  let lastTick = '';
  let lastMode = '';
  let stageBeat0 = 0;
  let waitBeat0 = 0;
  let visits = 0; // 第几次等待
  let ownBeat = 0; // 未开赛时引擎拍子静止，用自己的时钟
  let clock = 0;
  let blink = 0;
  let primed = false;
  const angDiff = (a, b) => mod(a - b + PI, TAU) - PI;

  function begin(key, fade) {
    if (key === moveKey) return;
    moveKey = key;
    if (primed) {
      copyFrame(S, L);
      fadeT = 0;
      arcFresh = true;
      fadeD = fade;
    }
  }

  function update(state) {
    A = state.audio;
    const { dt, isRunning, phase, isMyTurn } = state;
    clock += dt;
    ownBeat += dt * 2;
    const beat = isRunning ? state.beatIndex + state.beatPhase : ownBeat;
    const mode = phase === 'TRANSITION' ? (isMyTurn ? 'ENTER' : 'EXIT') : phase === 'STAGE' && isMyTurn ? 'STAGE' : isRunning ? 'WAIT' : 'IDLE';
    if (mode !== lastMode) {
      if (mode === 'STAGE') stageBeat0 = Math.round(beat);
      if (mode === 'WAIT') { waitBeat0 = Math.round(beat); visits += 1; }
      if (mode === 'ENTER') A.playHype('laser', 0.35);
      if (mode === 'EXIT') A.playHype('scratch', 0.35);
      lastMode = mode;
    }

    resetPose();
    Object.assign(ctl, { x: 0, z: 0, yaw: 0, k: 9, face: 'open', trail: '', piano: 0, mini: 0, paddle: 0 });

    let move;
    let b;
    let variant = 0;
    if (mode === 'STAGE') {
      const list = PROGRAMS[(max(1, state.round) - 1) % PROGRAMS.length];
      const t = max(0, beat - stageBeat0);
      let at = 0;
      let i = 0;
      while (i < list.length - 1 && t >= at + STAGE[list[i]].beats) at += STAGE[list[i++]].beats;
      move = STAGE[list[i]];
      b = t - at;
      begin(`S${state.round}-${i}`, move.fade);
      state.setStatusText(move.text);
    } else if (mode === 'WAIT') {
      const t = max(0, beat - waitBeat0);
      const n = floor(t / WAIT_LEN);
      const order = WAIT_ORDER[visits % 2];
      const last = state.turnTimeLeft < 3;
      const name = last ? 'hype' : order[n % order.length];
      variant = visits;
      move = wait[name];
      b = last ? mod(beat, 64) : t - n * WAIT_LEN;
      begin(last ? `W${visits}-hype` : `W${visits}-${n}`, 0.45);
      state.setStatusText(move.texts[visits % move.texts.length]);
    } else if (mode === 'IDLE') {
      move = idle;
      b = beat;
      begin('IDLE', 0.4);
      state.setStatusText('🎼 Op.56 Ready for Downbeat');
    } else {
      move = mode === 'ENTER' ? enter : exit;
      b = beat;
      begin(mode, mode === 'EXIT' ? 0.9 : 0.4);
      state.setStatusText(mode === 'ENTER' ? 'Make way — Maestro on stage' : 'Your turn — stay in key');
    }
    move.pose(b, variant);
    // 每 6 拍的后半段向观众席瞥一眼（身体仍面向对手）
    if (mode === 'WAIT') P.head.y -= 0.16 + 0.5 * smooth((b % WAIT_LEN) - 2.5) * (1 - smooth((b % WAIT_LEN) - 4.6));

    // 半拍触发器：同一动作的同一半拍只响一次
    if (move.tick) {
      const h = floor(b * 2 + 1e-4);
      const id = `${moveKey}:${h}`;
      if (id !== lastTick) {
        lastTick = id;
        move.tick(h, variant);
      }
    }

    // ── 位置与朝向（换场时 position 归引擎管） ──
    const pos = group.position;
    let yaw = ctl.yaw;
    if (mode === 'STAGE') {
      const lim = (state.stageRadius ?? 4.1) - 1.2;
      const r = hypot(ctl.x, ctl.z);
      const f = r > lim ? lim / r : 1;
      const k = damp(ctl.k, dt);
      pos.x += (state.stageCenter.x + ctl.x * f - pos.x) * k;
      pos.z += (state.stageCenter.z + ctl.z * f - pos.z) * k;
    } else if (mode === 'WAIT' || mode === 'IDLE') {
      // 只在席位中心 0.35 内晃动，远小于 waitingRadius
      const k = damp(6, dt);
      pos.x += (state.waitingCenter.x - pos.x) * k;
      pos.z += (state.waitingCenter.z + clamp(ctl.z, -0.35, 0.35) - pos.z) * k;
    }
    if (mode === 'WAIT' || mode === 'IDLE' || mode === 'EXIT') {
      yaw = atan2(state.opponentPosition.x - pos.x, state.opponentPosition.z - pos.z);
    } else if (mode === 'ENTER') {
      yaw = atan2(state.stageCenter.x - state.waitingCenter.x, state.stageCenter.z - state.waitingCenter.z);
    }
    group.rotation.y += angDiff(yaw, group.rotation.y) * damp(9, dt);

    // ── 求解骨架 ──
    frameDt = dt;
    resolvePose();
    if (fadeT < 1) {
      fadeT = min(1, fadeT + dt / (fadeD * 0.5 + 1e-6));
      blendFrom(smooth(fadeT));
    }
    solveRig();
    copyFrame(L, F);
    primed = true;

    updateHead(beat, dt, isRunning);
    updateTails(dt);
    updateFx(dt, mode, beat);
  }

  function updateHead(beat, dt) {
    const pulse = (1 - fract(beat)) ** 3;
    pend.rotation.z = 0.55 * sin(PI * (beat + 0.5)) * F.n[16];
    pend.scale.setScalar(max(0.02, F.n[15]));
    bob.rotation.y = clock * 2;
    wind.rotation.x = (floor(beat) + smooth(fract(beat) * 3)) * PI / 4;
    baton.scale.setScalar(max(0.001, F.n[14]));
    baton.visible = F.n[14] > 0.03;
    M.cyan.emissiveIntensity = 0.7 + pulse * 0.6;
    aura.intensity = 1 + pulse * 1.5;

    blink = blink <= -0.13 ? 1.8 + Math.random() * 2.6 : blink - dt;
    const shut = blink < 0 ? 0.12 : 1;
    const f = ctl.face;
    for (const e of eyes) {
      const arc = f === 'happy' || (f === 'wink' && e.s > 0);
      e.bar.visible = !arc;
      e.arc.visible = arc;
      e.bar.scale.y = { open: 1, angry: 0.62, sleepy: 0.32, wink: 1, dizzy: 0.22, happy: 1 }[f] * shut;
      e.n.rotation.z = f === 'angry' ? e.s * 0.38 : f === 'dizzy' ? clock * 14 * e.s : 0;
      e.n.scale.setScalar(1 + pulse * 0.08);
    }
    mouth.forEach((m, i) => {
      m.scale.y = 0.25 + (0.35 + pulse) * abs(sin(clock * 11 + i * 1.9));
    });
  }

  // 琴键燕尾：重力 + 离心力 + 弹簧
  const prevHip = v3();
  const accel = v3();
  const hipV = v3();
  function updateTails(dt) {
    if (dt <= 0) return;
    t2.subVectors(F.hip, prevHip).divideScalar(dt);
    if (t2.length() > 12) t2.set(0, 0, 0);
    accel.subVectors(t2, hipV).multiplyScalar(-0.09 / max(dt, 0.008));
    accel.clampLength(0, 9);
    hipV.copy(t2);
    prevHip.copy(F.hip);
    q1.copy(F.q).invert();
    t1.set(accel.x, -9.8 + accel.y, accel.z).applyQuaternion(q1);
    const lift = P.spin ** 2 * 0.22;
    tails.forEach((k) => {
      const out = t1.x * k.r.x + t1.z * k.r.z + lift + 1.2;
      const goal = clamp(atan2(out, -t1.y), out < 0 && t1.y > 0 ? 1.9 : 0.1, 1.9);
      k.v += ((goal - k.a) * 130 - k.v * 13) * min(dt, 0.033);
      k.a = clamp(k.a + k.v * min(dt, 0.033), 0.06, 2.7);
      // 键尖不穿地：继续外翻直到离地
      for (let n = 0; n < 12; n++) {
        const o = sin(k.a) * k.len;
        t3.set(k.at.x + k.r.x * o, k.at.y - cos(k.a) * k.len, k.at.z + k.r.z * o).applyQuaternion(F.q);
        if (t3.y + F.hip.y > 0.03 || k.a > 2.6) break;
        k.a += 0.13;
        k.v = 0;
      }
      const o = sin(k.a) * k.len;
      t3.copy(k.at).applyQuaternion(F.q);
      const top = t3.y + F.hip.y;
      t3.set(k.at.x + k.r.x * o, k.at.y - cos(k.a) * k.len, k.at.z + k.r.z * o).applyQuaternion(F.q);
      const tip = t3.y + F.hip.y;
      k.hinge.scale.y = tip < 0.03 ? clamp((top - 0.03) / max(top - tip, 0.01), 0.1, 1) : 1;
      k.hinge.rotation.x = -k.a;
      k.hot *= exp(-5 * dt);
      k.mat.emissiveIntensity = k.hot * 1.5;
    });
  }

  const pA = v3();
  const pB = v3();
  function updateFx(dt, mode, beat) {
    // fx 反向抵消 group 变换，使特效留在世界坐标里
    fx.quaternion.copy(group.quaternion).invert();
    fx.position.set(-group.position.x, 0, -group.position.z).applyQuaternion(fx.quaternion);
    group.updateMatrixWorld(true);

    // 五线谱光轨
    let src = ctl.trail;
    if (src === 'baton' && F.n[14] < 0.6) src = '';
    for (const s of trail.a) s.t += dt;
    if (src) {
      if (src === 'baton') {
        batonA.getWorldPosition(pA);
        batonB.getWorldPosition(pB);
      } else {
        const l = legs[1];
        l.foot.getWorldPosition(pA);
        l.shin.getWorldPosition(pB);
      }
      pA.y -= group.position.y;
      pB.y -= group.position.y;
      const s = trail.a.pop();
      s.p.copy(pA);
      s.q.copy(pB);
      s.t = 0;
      s.k = src === trail.src ? 1 : 0; // k=0 断开，避免换源时拉线
      trail.a.unshift(s);
    }
    trail.src = src;
    const gain = mode === 'WAIT' || mode === 'IDLE' ? 0.55 : 1;
    for (let i = 0; i < TN; i++) {
      const s = trail.a[i];
      // 断点两侧都置黑，防止新旧光轨相连
      const cut = s.k === 0 || (i > 0 && trail.a[i - 1].k === 0);
      const f = cut ? 0 : max(0, 1 - s.t / TLIFE) ** 1.5 * gain;
      t2.subVectors(s.q, s.p);
      const len = max(t2.length(), 0.01);
      for (let l = 0; l < 5; l++) {
        const u = l / 4;
        for (let e = 0; e < 2; e++) {
          const o = (i * 10 + l * 2 + e) * 3;
          const w = u + ((e - 0.5) * 0.024) / len;
          trail.pos[o] = s.p.x + t2.x * w;
          trail.pos[o + 1] = max(0.02, s.p.y + t2.y * w);
          trail.pos[o + 2] = s.p.z + t2.z * w;
          trail.col[o] = f * lerp(0.2, 0.55, u);
          trail.col[o + 1] = f * lerp(0.75, 0.5, u);
          trail.col[o + 2] = f;
        }
      }
    }
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.color.needsUpdate = true;

    for (const o of notes) {
      if (!o.n.visible) continue;
      o.t += dt;
      const u = o.t / o.life;
      if (u >= 1) { o.n.visible = false; continue; }
      o.v.y -= 1.5 * dt;
      o.n.position.addScaledVector(o.v, dt);
      o.n.rotation.y = sin(o.t * 3 + o.w) * 0.7;
      o.n.rotation.z = sin(o.t * 4 + o.w) * 0.25;
      o.n.scale.setScalar(o.size * min(1, u * 9) * (1 - u * u) + 0.001);
    }
    for (const o of rings) {
      if (!o.m.visible) continue;
      o.t += dt * 1.9;
      if (o.t >= 1) { o.m.visible = false; continue; }
      const r = 0.2 + o.r * (1 - (1 - o.t) ** 3);
      o.m.scale.set(r, 1, r);
      o.m.material.opacity = (1 - o.t) * 0.75;
    }

    // 地板钢琴：只属于舞台回合
    pianoOn += ((mode === 'STAGE' ? ctl.piano : 0) - pianoOn) * damp(10, dt);
    piano.visible = pianoOn > 0.02 && mode === 'STAGE';
    piano.scale.set(pianoOn, 1, pianoOn);
    piano.position.y = 0.025;
    pianoKeys.forEach((k) => {
      k.hot *= exp(-4.5 * dt);
      k.mat.emissiveIntensity = 0.08 + k.hot * 2.2;
      k.m.position.y = -0.018 * k.hot;
    });

    miniOn += (ctl.mini - miniOn) * damp(10, dt);
    mini.visible = miniOn > 0.02;
    mini.scale.setScalar(max(0.01, miniOn));
    mini.position.set(F.hip.x, 1.12, 0.52);
    miniKeys.forEach((m) => { m.material.opacity = lerp(m.material.opacity, 0.45, damp(6, dt)); });

    paddleOn += (ctl.paddle - paddleOn) * damp(12, dt);
    paddle.visible = paddleOn > 0.03;
    paddle.scale.setScalar(max(0.01, paddleOn * 1.2));
    paddle.position.copy(arms[0].hand.position);
    paddle.position.y += 0.08;
    paddle.rotation.set(0, -0.75, 0.1 * sin(PI * beat)); // 同时朝向对手与观众
  }

  return { name: 'OPUS 5.6', group, update };
}
