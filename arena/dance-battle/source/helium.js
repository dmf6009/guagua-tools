/**
 * GEMINI HELIUM — Zero-G Orbital Prism Astro-Dancer
 * Self-contained procedural Three.js module for the 3D AI Dance Battle Arena.
 * Zero external assets, URLs, fonts, or audio files.
 */

export function createDancer(THREE, context = {}) {
  const PRIMARY = context.color ?? 0x22d3ee; // Electric cyan-emerald
  const ACCENT = context.accent ?? 0xa3e635;  // Neon lime
  const EMERALD = 0x10b981;
  const ICE_WHITE = 0xe8fbff;
  const OBSIDIAN = 0x07131e;
  const SLATE_ARMOR = 0x0f2738;

  const DEFAULT_STAGE_CENTER = new THREE.Vector3(0, 0, 0);
  const DEFAULT_WAIT_CENTER = new THREE.Vector3(0, 0, -7.0);

  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const damp = (curr, target, lambda, dt) => lerp(curr, target, 1 - Math.exp(-lambda * dt));
  const dampAngle = (curr, target, lambda, dt) => {
    let diff = ((target - curr + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return curr + diff * (1 - Math.exp(-lambda * dt));
  };

  const hasDOM = typeof document !== 'undefined' && typeof document.createElement === 'function';

  // ---------------------------------------------------------------------------
  // Procedural Canvas Textures
  // ---------------------------------------------------------------------------
  function makeGlowDiscTexture() {
    if (!hasDOM) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    g.addColorStop(0.28, 'rgba(180,255,248,0.85)');
    g.addColorStop(0.62, 'rgba(34,211,238,0.28)');
    g.addColorStop(1.0, 'rgba(34,211,238,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function makeArmorTexture() {
    if (!hasDOM) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#091826';
    ctx.fillRect(0, 0, 256, 256);

    // Hex-tech carbon lattice
    ctx.strokeStyle = 'rgba(34,211,238,0.18)';
    ctx.lineWidth = 1.5;
    const r = 18;
    const h = r * Math.sqrt(3);
    for (let row = -1; row < 10; row++) {
      for (let col = -1; col < 10; col++) {
        const cx = col * r * 1.5;
        const cy = row * h + (col % 2 === 0 ? 0 : h / 2);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i;
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }

    // Circuit trace accents
    ctx.strokeStyle = 'rgba(163,230,53,0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = 20 + i * 42;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(80 + (i % 3) * 28, y);
      ctx.lineTo(110 + (i % 3) * 28, y + 12);
      ctx.lineTo(256, y + 12);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  function createVisorController() {
    if (!hasDOM) return { texture: null, draw: () => {} };
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    let lastKey = '';

    function draw(mode, pulse, t) {
      const quantizedPulse = Math.round(pulse * 6) / 6;
      const key = `${mode}:${quantizedPulse}:${Math.floor(t * 8) % 8}`;
      if (key === lastKey) return;
      lastKey = key;

      ctx.fillStyle = '#030b14';
      ctx.fillRect(0, 0, 256, 128);

      // Subtle scanlines
      ctx.fillStyle = 'rgba(34,211,238,0.08)';
      for (let y = 0; y < 128; y += 6) ctx.fillRect(0, y, 256, 2);

      // Side glowing visor rim bars
      ctx.fillStyle = '#a3e635';
      ctx.fillRect(10, 24, 6, 80);
      ctx.fillRect(240, 24, 6, 80);

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = mode === 'hype' || mode === 'wow' ? '#a3e635' : '#22d3ee';
      ctx.shadowBlur = 14;
      ctx.strokeStyle = mode === 'wow' ? '#a3e635' : '#22d3ee';
      ctx.fillStyle = '#e8fbff';
      ctx.lineWidth = 9;

      const bob = Math.sin(t * 10) * 3 * quantizedPulse;

      if (mode === 'happy') {
        // ^ ^ happy arcs
        ctx.beginPath();
        ctx.arc(82, 66 + bob, 22, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(174, 66 + bob, 22, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      } else if (mode === 'hype') {
        // > < hype eyes
        ctx.strokeStyle = '#a3e635';
        ctx.beginPath();
        ctx.moveTo(58, 40 + bob);
        ctx.lineTo(100, 62 + bob);
        ctx.lineTo(58, 84 + bob);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(198, 40 + bob);
        ctx.lineTo(156, 62 + bob);
        ctx.lineTo(198, 84 + bob);
        ctx.stroke();
      } else if (mode === 'smug') {
        // ^ - winking confident visor
        ctx.beginPath();
        ctx.arc(82, 64, 20, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.strokeStyle = '#a3e635';
        ctx.beginPath();
        ctx.moveTo(150, 60);
        ctx.lineTo(198, 52);
        ctx.stroke();
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(128, 72, 26, Math.PI * 0.15, Math.PI * 0.62);
        ctx.stroke();
      } else if (mode === 'spin') {
        // Double orbiting infinity rings
        const ang = t * 10;
        ctx.strokeStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(82, 60, 20, ang, ang + Math.PI * 1.45);
        ctx.stroke();
        ctx.strokeStyle = '#a3e635';
        ctx.beginPath();
        ctx.arc(174, 60, 20, -ang, -ang + Math.PI * 1.45);
        ctx.stroke();
      } else if (mode === 'wow') {
        ctx.beginPath();
        ctx.arc(82, 58, 19 + quantizedPulse * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(174, 58, 19 + quantizedPulse * 4, 0, Math.PI * 2);
        ctx.stroke();
      } else if (mode === 'focus') {
        // Sharp diamond optics
        ctx.beginPath();
        ctx.moveTo(54, 60);
        ctx.lineTo(84, 42);
        ctx.lineTo(110, 60);
        ctx.lineTo(84, 78);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(146, 60);
        ctx.lineTo(172, 42);
        ctx.lineTo(202, 60);
        ctx.lineTo(172, 78);
        ctx.closePath();
        ctx.stroke();
      } else {
        // Cool visor equalizer bars
        ctx.beginPath();
        ctx.moveTo(46, 56);
        ctx.lineTo(112, 62);
        ctx.stroke();
        ctx.strokeStyle = '#a3e635';
        ctx.beginPath();
        ctx.moveTo(144, 62);
        ctx.lineTo(210, 56);
        ctx.stroke();
      }

      // Bottom equalizer bar
      ctx.shadowBlur = 8;
      for (let i = 0; i < 9; i++) {
        const amp = 4 + Math.abs(Math.sin(t * 14 + i * 0.9)) * 12 * (0.45 + quantizedPulse * 0.85);
        ctx.fillStyle = i % 2 === 0 ? '#22d3ee' : '#a3e635';
        ctx.fillRect(58 + i * 16, 108 - amp, 10, amp);
      }
      ctx.restore();
      tex.needsUpdate = true;
    }

    draw('cool', 0.4, 0);
    return { texture: tex, draw };
  }

  function createScoreboardController() {
    if (!hasDOM) return { texture: null, setText: () => {} };
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    let lastLabel = '';

    function setText(top, bottom) {
      const key = `${top}|${bottom}`;
      if (key === lastLabel) return;
      lastLabel = key;

      ctx.clearRect(0, 0, 256, 128);
      ctx.fillStyle = 'rgba(5, 18, 30, 0.88)';
      ctx.fillRect(6, 6, 244, 116);

      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, 236, 108);

      // Corner brackets
      ctx.strokeStyle = '#a3e635';
      ctx.lineWidth = 6;
      const b = 22;
      ctx.beginPath();
      ctx.moveTo(6, 6 + b); ctx.lineTo(6, 6); ctx.lineTo(6 + b, 6);
      ctx.moveTo(250 - b, 6); ctx.lineTo(250, 6); ctx.lineTo(250, 6 + b);
      ctx.moveTo(6, 122 - b); ctx.lineTo(6, 122); ctx.lineTo(6 + b, 122);
      ctx.moveTo(250 - b, 122); ctx.lineTo(250, 122); ctx.lineTo(250, 122 - b);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#a3e635';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(top, 128, 44);

      ctx.fillStyle = '#e8fbff';
      ctx.font = 'bold 40px monospace';
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 12;
      ctx.fillText(bottom, 128, 94);
      ctx.shadowBlur = 0;

      tex.needsUpdate = true;
    }

    setText('HELIUM JUDGE', '10.0!');
    return { texture: tex, setText };
  }

  // ---------------------------------------------------------------------------
  // Shared Materials
  // ---------------------------------------------------------------------------
  const glowDiscTex = makeGlowDiscTexture();
  const armorTex = makeArmorTexture();
  const visorCtrl = createVisorController();
  const scoreboardCtrl = createScoreboardController();

  const matObsidian = new THREE.MeshStandardMaterial({
    color: OBSIDIAN,
    map: armorTex || null,
    metalness: 0.72,
    roughness: 0.28,
  });

  const matArmor = new THREE.MeshStandardMaterial({
    color: SLATE_ARMOR,
    map: armorTex || null,
    metalness: 0.78,
    roughness: 0.22,
    emissive: 0x052836,
    emissiveIntensity: 0.45,
  });

  const matCyanGlow = new THREE.MeshStandardMaterial({
    color: PRIMARY,
    emissive: PRIMARY,
    emissiveIntensity: 1.45,
    metalness: 0.35,
    roughness: 0.16,
  });

  const matLimeGlow = new THREE.MeshStandardMaterial({
    color: ACCENT,
    emissive: ACCENT,
    emissiveIntensity: 1.35,
    metalness: 0.3,
    roughness: 0.18,
  });

  const matEmeraldCore = new THREE.MeshStandardMaterial({
    color: EMERALD,
    emissive: EMERALD,
    emissiveIntensity: 1.25,
    metalness: 0.4,
    roughness: 0.2,
  });

  const matWhiteCore = new THREE.MeshStandardMaterial({
    color: ICE_WHITE,
    emissive: PRIMARY,
    emissiveIntensity: 0.9,
    metalness: 0.2,
    roughness: 0.1,
  });

  const matGlassPrism = new THREE.MeshStandardMaterial({
    color: PRIMARY,
    emissive: PRIMARY,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.46,
    metalness: 0.9,
    roughness: 0.08,
    side: THREE.DoubleSide,
  });

  const matVisor = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: visorCtrl.texture || null,
  });

  const matAdditiveCyan = new THREE.MeshBasicMaterial({
    color: PRIMARY,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const matAdditiveLime = new THREE.MeshBasicMaterial({
    color: ACCENT,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const matThrusterSprite = new THREE.SpriteMaterial({
    map: glowDiscTex || null,
    color: PRIMARY,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const matThrusterLime = new THREE.SpriteMaterial({
    map: glowDiscTex || null,
    color: ACCENT,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // ---------------------------------------------------------------------------
  // Root & Character Rig Hierarchy (Standing height ~2.36 units, soles at y = 0)
  // ---------------------------------------------------------------------------
  const group = new THREE.Group();
  group.name = 'GEMINI_HELIUM';

  const rig = new THREE.Group();
  group.add(rig);

  // Pelvis / Hips root (neutral y = 1.02)
  const hips = new THREE.Group();
  hips.position.set(0, 1.02, 0);
  rig.add(hips);

  const pelvisCore = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.125, 0.19, 8), matArmor);
  pelvisCore.castShadow = true;
  hips.add(pelvisCore);

  const beltRing = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.018, 10, 24), matLimeGlow);
  beltRing.rotation.x = Math.PI / 2;
  beltRing.position.y = 0.06;
  hips.add(beltRing);

  const beltBuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), matCyanGlow);
  beltBuckle.position.set(0, 0.04, 0.165);
  beltBuckle.scale.set(1.2, 0.85, 0.5);
  hips.add(beltBuckle);

  for (const side of [-1, 1]) {
    const hipFin = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 4), matObsidian);
    hipFin.position.set(side * 0.21, -0.02, -0.03);
    hipFin.rotation.z = side * -2.6;
    hipFin.rotation.x = 0.28;
    hips.add(hipFin);

    const hipFinEdge = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.14, 0.02), matCyanGlow);
    hipFinEdge.position.set(side * 0.22, -0.02, 0.02);
    hipFinEdge.rotation.z = side * -0.5;
    hips.add(hipFinEdge);
  }

  // Spine / Torso
  const spine = new THREE.Group();
  spine.position.set(0, 0.10, 0);
  hips.add(spine);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.135, 0.18, 8), matObsidian);
  waist.position.y = 0.08;
  spine.add(waist);

  const waistNeon = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.014, 8, 20), matCyanGlow);
  waistNeon.rotation.x = Math.PI / 2;
  waistNeon.position.y = 0.11;
  spine.add(waistNeon);

  // Chest armored chassis
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.145, 0.34, 8), matArmor);
  chest.position.y = 0.32;
  chest.scale.set(1.12, 1.0, 0.78);
  chest.castShadow = true;
  spine.add(chest);

  // Faceted translucent cyan chest prism shell
  const chestPrismShell = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), matGlassPrism);
  chestPrismShell.position.set(0, 0.34, 0.11);
  chestPrismShell.scale.set(1.18, 0.96, 0.56);
  spine.add(chestPrismShell);

  // Spinning Helium Core Reactor inside chest (2 protons / 2 neutrons icon)
  const chestCore = new THREE.Group();
  chestCore.position.set(0, 0.34, 0.115);
  spine.add(chestCore);

  const coreCenter = new THREE.Mesh(new THREE.IcosahedronGeometry(0.068, 0), matWhiteCore);
  chestCore.add(coreCenter);

  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.011, 8, 20), matLimeGlow);
  chestCore.add(coreRing);

  // Collar ribs
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 10, 20), matObsidian);
  collar.rotation.x = Math.PI / 2 + 0.12;
  collar.position.set(0, 0.49, 0.01);
  spine.add(collar);

  const collarGlow = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.012, 8, 20), matLimeGlow);
  collarGlow.rotation.x = Math.PI / 2 + 0.12;
  collarGlow.position.set(0, 0.495, 0.02);
  spine.add(collarGlow);

  // Twin floating orbital jet-rings on back
  const backPack = new THREE.Group();
  backPack.position.set(0, 0.35, -0.19);
  spine.add(backPack);

  const backCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.10, 0), matObsidian);
  backCore.scale.set(1.1, 1.5, 0.65);
  backPack.add(backCore);

  const wingRingL = new THREE.Group();
  wingRingL.position.set(0.24, 0.04, -0.02);
  backPack.add(wingRingL);
  const wingTorusL = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.014, 8, 28), matCyanGlow);
  wingTorusL.rotation.y = 0.35;
  wingRingL.add(wingTorusL);
  const wingCoreL = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), matLimeGlow);
  wingRingL.add(wingCoreL);

  const wingRingR = new THREE.Group();
  wingRingR.position.set(-0.24, 0.04, -0.02);
  backPack.add(wingRingR);
  const wingTorusR = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.014, 8, 28), matCyanGlow);
  wingTorusR.rotation.y = -0.35;
  wingRingR.add(wingTorusR);
  const wingCoreR = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), matLimeGlow);
  wingRingR.add(wingCoreR);

  // Shoulder pauldrons (sleek floating armor)
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), matArmor);
    pauldron.position.set(side * 0.31, 0.45, 0);
    pauldron.scale.set(1.25, 0.65, 1.0);
    pauldron.rotation.z = side * -0.28;
    spine.add(pauldron);

    const pRim = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 8, 16), matCyanGlow);
    pRim.position.set(side * 0.31, 0.45, 0);
    pRim.rotation.x = Math.PI / 2;
    pRim.rotation.y = side * 0.25;
    spine.add(pRim);
  }

  // Neck & Head (World center ~1.98, halo crown tip ~2.36)
  const neck = new THREE.Group();
  neck.position.set(0, 0.52, 0);
  spine.add(neck);

  const neckCol = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.12, 8), matObsidian);
  neckCol.position.y = 0.05;
  neck.add(neckCol);

  const head = new THREE.Group();
  head.position.set(0, 0.24, 0);
  neck.add(head);

  const headShell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.175, 1), matObsidian);
  headShell.scale.set(0.96, 1.08, 1.02);
  headShell.castShadow = true;
  head.add(headShell);

  // Curved LED Visor facing +Z
  const visorGeo = new THREE.CylinderGeometry(0.178, 0.172, 0.135, 20, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
  const visorMesh = new THREE.Mesh(visorGeo, matVisor);
  visorMesh.position.set(0, 0.015, 0.018);
  head.add(visorMesh);

  // Crystalline crown prism shards
  for (let i = -1; i <= 1; i++) {
    const h = i === 0 ? 0.20 : 0.13;
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.036, h, 4), i === 0 ? matLimeGlow : matCyanGlow);
    shard.position.set(i * 0.075, 0.195 + (i === 0 ? 0.03 : 0), -0.02);
    shard.rotation.z = -i * 0.28;
    shard.rotation.x = -0.18;
    head.add(shard);
  }

  // Ear audio-fin transducers
  const earGlows = [];
  for (const side of [-1, 1]) {
    const earFin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), matArmor);
    earFin.rotation.z = Math.PI / 2;
    earFin.position.set(side * 0.18, 0.02, 0);
    head.add(earFin);

    const eRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.01, 8, 16), matLimeGlow);
    eRing.rotation.y = Math.PI / 2;
    eRing.position.set(side * 0.202, 0.02, 0);
    head.add(eRing);
    earGlows.push(eRing);
  }

  // Twin-Ring Gyro Halo + 2 orbiting Helium Electrons
  const gyroOuter = new THREE.Group();
  gyroOuter.position.y = 0.04;
  head.add(gyroOuter);
  const haloOuterMesh = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.012, 8, 36), matCyanGlow);
  haloOuterMesh.rotation.x = Math.PI / 2 - 0.35;
  gyroOuter.add(haloOuterMesh);
  const electronA = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), matWhiteCore);
  electronA.position.set(0.30, 0, 0);
  gyroOuter.add(electronA);
  const electronASprite = new THREE.Sprite(matThrusterSprite);
  electronASprite.scale.set(0.22, 0.22, 1);
  electronA.add(electronASprite);

  const gyroInner = new THREE.Group();
  gyroInner.position.y = 0.04;
  head.add(gyroInner);
  const haloInnerMesh = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.009, 8, 32), matLimeGlow);
  haloInnerMesh.rotation.x = Math.PI / 2 + 0.42;
  haloInnerMesh.rotation.y = 0.55;
  gyroInner.add(haloInnerMesh);
  const electronB = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), matLimeGlow);
  electronB.position.set(-0.255, 0, 0);
  gyroInner.add(electronB);
  const electronBSprite = new THREE.Sprite(matThrusterLime);
  electronBSprite.scale.set(0.19, 0.19, 1);
  electronB.add(electronBSprite);

  // Arms builder (articulated shoulder -> elbow -> wrist -> hand)
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.29, 0.42, 0);
    spine.add(shoulder);

    const sJoint = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), matObsidian);
    shoulder.add(sJoint);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.18, 6, 10), matArmor);
    upperArm.position.y = -0.15;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const upperBand = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.011, 8, 16), matCyanGlow);
    upperBand.rotation.x = Math.PI / 2;
    upperBand.position.y = -0.18;
    shoulder.add(upperBand);

    const elbow = new THREE.Group();
    elbow.position.y = -0.30;
    shoulder.add(elbow);

    const eJoint = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), matLimeGlow);
    elbow.add(eJoint);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.066, 0.24, 8), matArmor);
    forearm.position.y = -0.15;
    forearm.castShadow = true;
    elbow.add(forearm);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.069, 0.012, 8, 16), matCyanGlow);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.24;
    elbow.add(cuff);

    const wrist = new THREE.Group();
    wrist.position.y = -0.29;
    elbow.add(wrist);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.09, 0.055), matObsidian);
    palm.position.y = -0.04;
    wrist.add(palm);

    const palmGlow = new THREE.Mesh(new THREE.RingGeometry(0.018, 0.042, 16), matAdditiveLime);
    palmGlow.rotation.x = Math.PI / 2;
    palmGlow.position.y = -0.09;
    wrist.add(palmGlow);

    const handThruster = new THREE.Sprite(side > 0 ? matThrusterSprite : matThrusterLime);
    handThruster.scale.set(0.24, 0.24, 1);
    handThruster.position.y = -0.10;
    wrist.add(handThruster);

    const tipAnchor = new THREE.Object3D();
    tipAnchor.position.set(0, -0.09, 0);
    wrist.add(tipAnchor);

    return { shoulder, elbow, wrist, palmGlow, handThruster, tipAnchor };
  }

  const armL = buildArm(1);
  const armR = buildArm(-1);

  // Legs builder (hip -> knee -> ankle -> hover-boot, bottom sole exact y = 0.00!)
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.135, -0.02, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.25, 6, 10), matArmor);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    hip.add(thigh);

    const thighRib = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.24, 0.045), matCyanGlow);
    thighRib.position.set(side * 0.075, -0.21, 0.02);
    hip.add(thighRib);

    const knee = new THREE.Group();
    knee.position.y = -0.43;
    hip.add(knee);

    const kneeCap = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), matLimeGlow);
    kneeCap.scale.set(0.95, 1.15, 0.65);
    kneeCap.position.set(0, 0, 0.055);
    knee.add(kneeCap);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.054, 0.34, 8), matArmor);
    shin.position.y = -0.21;
    shin.castShadow = true;
    knee.add(shin);

    const shinStripe = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.26, 0.032), matCyanGlow);
    shinStripe.position.set(0, -0.20, 0.062);
    knee.add(shinStripe);

    const ankle = new THREE.Group();
    ankle.position.y = -0.43;
    knee.add(ankle);

    // Zero-G Hover Boot (lowest face at y = -0.14 relative to ankle -> world 1.02 - 0.02 - 0.43 - 0.43 - 0.14 = 0.00!)
    const bootUpper = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.09, 0.21), matObsidian);
    bootUpper.position.set(0, -0.065, 0.045);
    bootUpper.castShadow = true;
    ankle.add(bootUpper);

    const bootToe = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.055, 0.08), matArmor);
    bootToe.position.set(0, -0.085, 0.155);
    ankle.add(bootToe);

    const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.032, 0.285), matCyanGlow);
    bootSole.position.set(0, -0.124, 0.055);
    ankle.add(bootSole);

    const heelRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.011, 8, 16), matLimeGlow);
    heelRing.rotation.x = Math.PI / 2;
    heelRing.position.set(0, -0.132, -0.02);
    ankle.add(heelRing);

    const bootGlow = new THREE.Sprite(matThrusterSprite);
    bootGlow.scale.set(0.32, 0.32, 1);
    bootGlow.position.set(0, -0.135, 0.03);
    ankle.add(bootGlow);

    const soleAnchor = new THREE.Object3D();
    soleAnchor.position.set(0, -0.13, 0.03);
    ankle.add(soleAnchor);

    return { hip, knee, ankle, bootGlow, soleAnchor };
  }

  const legL = buildLeg(1);
  const legR = buildLeg(-1);

  // ---------------------------------------------------------------------------
  // Orbiting Holo-Prisms (3 crystalline companions that also juggle in WAITING!)
  // ---------------------------------------------------------------------------
  const prisms = [];
  for (let i = 0; i < 3; i++) {
    const pGroup = new THREE.Group();
    const inner = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      i === 1 ? matLimeGlow : matCyanGlow
    );
    const cage = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.125, 0),
      new THREE.MeshBasicMaterial({
        color: i === 1 ? PRIMARY : ACCENT,
        wireframe: true,
        transparent: true,
        opacity: 0.72,
      })
    );
    pGroup.add(inner, cage);
    rig.add(pGroup);
    prisms.push({ group: pGroup, inner, cage, offset: (i * Math.PI * 2) / 3 });
  }

  // ---------------------------------------------------------------------------
  // 3D Holographic Scoreboard (pops out during WAITING skit)
  // ---------------------------------------------------------------------------
  const scoreboardGroup = new THREE.Group();
  const sbPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.48),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: scoreboardCtrl.texture || null,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    })
  );
  const sbBacking = new THREE.Mesh(
    new THREE.PlaneGeometry(1.01, 0.54),
    new THREE.MeshBasicMaterial({
      color: PRIMARY,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  sbBacking.position.z = -0.01;
  scoreboardGroup.add(sbBacking, sbPlane);
  scoreboardGroup.position.set(0.0, 2.38, 0.36);
  scoreboardGroup.scale.set(0.001, 0.001, 0.001);
  scoreboardGroup.visible = false;
  rig.add(scoreboardGroup);

  // ---------------------------------------------------------------------------
  // Ground Energy Rings & Shockwave Pool
  // ---------------------------------------------------------------------------
  const groundAura = new THREE.Group();
  groundAura.position.y = 0.016;
  group.add(groundAura);

  const groundRingOuter = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.76, 48),
    new THREE.MeshBasicMaterial({
      color: PRIMARY,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  groundRingOuter.rotation.x = -Math.PI / 2;
  groundAura.add(groundRingOuter);

  const groundRingInner = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.43, 6),
    new THREE.MeshBasicMaterial({
      color: ACCENT,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  groundRingInner.rotation.x = -Math.PI / 2;
  groundRingInner.position.y = 0.004;
  groundAura.add(groundRingInner);

  const shockwaves = [];
  for (let i = 0; i < 4; i++) {
    const swMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? PRIMARY : ACCENT,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const sw = new THREE.Mesh(new THREE.RingGeometry(0.30, 0.42, 40), swMat);
    sw.rotation.x = -Math.PI / 2;
    sw.position.y = 0.03;
    sw.visible = false;
    group.add(sw);
    shockwaves.push({ mesh: sw, mat: swMat, age: 10, maxAge: 0.65, maxScale: 3.4, y: 0.03 });
  }
  let nextShockwave = 0;

  function emitShockwave(colorHex, maxScale = 3.4, maxAge = 0.65, y = 0.03) {
    const sw = shockwaves[nextShockwave];
    nextShockwave = (nextShockwave + 1) % shockwaves.length;
    sw.mat.color.setHex(colorHex);
    sw.mat.opacity = 0.85;
    sw.age = 0;
    sw.maxAge = maxAge;
    sw.maxScale = maxScale;
    sw.y = y;
    sw.mesh.position.y = y;
    sw.mesh.visible = true;
    sw.mesh.scale.set(0.45, 0.45, 1);
  }

  // ---------------------------------------------------------------------------
  // Energy Trail Ribbons (wrists + ankles, zero per-frame allocations)
  // ---------------------------------------------------------------------------
  function createRibbon(anchorObj, colorA, colorB, maxWidth = 0.08, segments = 16) {
    const vertCount = segments * 2;
    const positions = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const indices = [];
    for (let i = 0; i < segments - 1; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);

    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    group.add(mesh);

    const cA = new THREE.Color(colorA);
    const cB = new THREE.Color(colorB);
    const history = Array.from({ length: segments }, () => new THREE.Vector3());
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    const sideDir = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    let initialized = false;

    function reset() {
      initialized = false;
      mat.opacity = 0;
    }

    function update(strength) {
      anchorObj.getWorldPosition(tmpA);
      group.worldToLocal(tmpA);

      if (!initialized) {
        for (let i = 0; i < segments; i++) history[i].copy(tmpA);
        initialized = true;
      } else {
        for (let i = segments - 1; i > 0; i--) history[i].copy(history[i - 1]);
        history[0].copy(tmpA);
      }

      const posArr = geo.attributes.position.array;
      const colArr = geo.attributes.color.array;

      for (let i = 0; i < segments; i++) {
        const t = i / (segments - 1);
        const w = maxWidth * (1 - t) * strength;
        const curr = history[i];
        const prev = i > 0 ? history[i - 1] : history[1];
        tangent.subVectors(prev, curr);
        if (tangent.lengthSq() < 1e-5) tangent.set(0, 1, 0);
        else tangent.normalize();

        sideDir.crossVectors(tangent, up);
        if (sideDir.lengthSq() < 1e-4) sideDir.set(1, 0, 0);
        else sideDir.normalize();

        tmpB.copy(sideDir).multiplyScalar(w);
        const idx = i * 6;
        posArr[idx + 0] = curr.x - tmpB.x;
        posArr[idx + 1] = curr.y - tmpB.y;
        posArr[idx + 2] = curr.z - tmpB.z;
        posArr[idx + 3] = curr.x + tmpB.x;
        posArr[idx + 4] = curr.y + tmpB.y;
        posArr[idx + 5] = curr.z + tmpB.z;

        const fade = (1 - t) * (1 - t) * strength;
        const r = lerp(cA.r, cB.r, t) * fade;
        const g = lerp(cA.g, cB.g, t) * fade;
        const b = lerp(cA.b, cB.b, t) * fade;
        colArr[idx + 0] = r; colArr[idx + 1] = g; colArr[idx + 2] = b;
        colArr[idx + 3] = r; colArr[idx + 4] = g; colArr[idx + 5] = b;
      }

      mat.opacity = 0.78 * clamp(strength, 0, 1);
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    }

    return { update, reset };
  }

  const ribbons = [
    createRibbon(armL.tipAnchor, PRIMARY, EMERALD, 0.095, 16),
    createRibbon(armR.tipAnchor, ACCENT, PRIMARY, 0.095, 16),
    createRibbon(legL.soleAnchor, PRIMARY, ACCENT, 0.075, 14),
    createRibbon(legR.soleAnchor, ACCENT, PRIMARY, 0.075, 14),
  ];

  // ---------------------------------------------------------------------------
  // Zero-G Spark Particle Field (110 GPU Points)
  // ---------------------------------------------------------------------------
  const PARTICLE_COUNT = 110;
  const pPos = new Float32Array(PARTICLE_COUNT * 3);
  const pCol = new Float32Array(PARTICLE_COUNT * 3);
  const pData = [];
  const colCyan = new THREE.Color(PRIMARY);
  const colLime = new THREE.Color(ACCENT);
  const colWhite = new THREE.Color(ICE_WHITE);

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const angle = (i / PARTICLE_COUNT) * Math.PI * 2;
    const rad = 0.4 + Math.random() * 1.1;
    const y = Math.random() * 2.2;
    pPos[i * 3 + 0] = Math.cos(angle) * rad;
    pPos[i * 3 + 1] = y;
    pPos[i * 3 + 2] = Math.sin(angle) * rad;

    const c = i % 5 === 0 ? colWhite : i % 2 === 0 ? colCyan : colLime;
    pCol[i * 3 + 0] = c.r;
    pCol[i * 3 + 1] = c.g;
    pCol[i * 3 + 2] = c.b;

    pData.push({
      angle,
      radius: rad,
      y,
      speed: 0.6 + Math.random() * 1.8,
      vy: 0.25 + Math.random() * 0.65,
      burst: 0,
    });
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  particleGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const particleMat = new THREE.PointsMaterial({
    size: 0.14,
    map: glowDiscTex || null,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  particles.frustumCulled = false;
  group.add(particles);

  function triggerParticleBurst(power = 1.4) {
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      if (i % 2 === 0) pData[i].burst = Math.max(pData[i].burst, power * (0.7 + Math.random() * 0.6));
    }
  }

  // ---------------------------------------------------------------------------
  // Choreography & Dialogue Constants (ALL ENGLISH, <= 34 chars!)
  // ---------------------------------------------------------------------------
  const STAGE_ROUTINES = [
    'MOONWALK',
    'ORBITAL_SPIN',
    'PRISM_WAVE',
    'HANDSTAND_FLARE',
    'HEADSPIN',
    'POP_LOCK',
    'SUPERNOVA_FREEZE',
  ];

  const STAGE_LINES = {
    MOONWALK: ['MOONWALKING AT 0.0G', 'FRICTION? NEVER HEARD IT'],
    ORBITAL_SPIN: ['ORBITAL SPIN ENGAGED!', 'HELIUM VORTEX MAX RPM'],
    PRISM_WAVE: ['HOLO PRISM WAVE LOCKED', 'PRECISION 0G TUTTING'],
    HANDSTAND_FLARE: ['HANDSTAND FLARE — WATCH!', 'UPSIDE DOWN & WEIGHTLESS'],
    HEADSPIN: ['ATOMIC HEADSPIN: MAX RPM', 'HALO CUSHION ACTIVE!'],
    POP_LOCK: ['POP-LOCK. NO FRICTION.', 'SNAP! FEEL THAT PULSE'],
    SUPERNOVA_FREEZE: ['SUPERNOVA FREEZE!', 'GEMINI HELIUM ON TOP!'],
  };

  const WAIT_SKIT_LINES = [
    'Opus 5.6: too many beats!',
    'Nice baton, Opus. Try 0G!',
    'Astra 6.3: loud neon roar',
    'Cool lion. Can it float?',
    'Juggling prisms casually',
    'Clap clap! Keeping it lit',
    'Scoreboard says: 10.0 me',
    'GRAVITY: 0% | SWAG: 100%',
    'Checking my orbit... yep',
    'Cute floor moves though!',
    'Saving air for my turn...',
    'Wake me when Helium drops',
  ];

  const SCOREBOARD_CARDS = [
    ['OPUS 5.6', '7.2 / 10'],
    ['ASTRA 6.3', '7.5 / 10'],
    ['GRAVITY', '0.00 G'],
    ['HELIUM', '10.0 MAX'],
  ];

  // ---------------------------------------------------------------------------
  // Persistent Animation State
  // ---------------------------------------------------------------------------
  let lastPhase = '';
  let lastBeat = -1;
  let lastSubBeat = -1;
  let turnStartBeat = 0;
  let stageRoutineIdx = -1;
  let lastStatusBeat = -99;
  let currentVisorMode = 'cool';
  let stageMoveX = 0;
  let stageMoveZ = 0;

  const targetPose = {
    rigX: 0, rigY: 0, rigZ: 0, rigRotY: 0,
    hipY: 1.02, hipRotX: 0, hipRotY: 0, hipRotZ: 0,
    spineX: 0, spineY: 0, spineZ: 0,
    headX: 0, headY: 0, headZ: 0,
    lShX: -0.1, lShZ: 0.22, lElX: -0.35, lWrX: 0,
    rShX: -0.1, rShZ: -0.22, rElX: -0.35, rWrX: 0,
    lHipX: 0, lHipZ: 0.05, lKneeX: 0.05, lAnkX: 0,
    rHipX: 0, rHipZ: -0.05, rKneeX: 0.05, rAnkX: 0,
    wingTilt: 0,
  };

  function resetTargetPose() {
    targetPose.rigX = 0; targetPose.rigY = 0; targetPose.rigZ = 0; targetPose.rigRotY = 0;
    targetPose.hipY = 1.02; targetPose.hipRotX = 0; targetPose.hipRotY = 0; targetPose.hipRotZ = 0;
    targetPose.spineX = 0; targetPose.spineY = 0; targetPose.spineZ = 0;
    targetPose.headX = 0; targetPose.headY = 0; targetPose.headZ = 0;
    targetPose.lShX = -0.1; targetPose.lShZ = 0.22; targetPose.lElX = -0.35; targetPose.lWrX = 0;
    targetPose.rShX = -0.1; targetPose.rShZ = -0.22; targetPose.rElX = -0.35; targetPose.rWrX = 0;
    targetPose.lHipX = 0; targetPose.lHipZ = 0.05; targetPose.lKneeX = 0.05; targetPose.lAnkX = 0;
    targetPose.rHipX = 0; targetPose.rHipZ = -0.05; targetPose.rKneeX = 0.05; targetPose.rAnkX = 0;
    targetPose.wingTilt = 0;
  }

  function applyPose(stiffness, dt) {
    rig.position.x = damp(rig.position.x, targetPose.rigX, stiffness, dt);
    rig.position.y = damp(rig.position.y, targetPose.rigY, stiffness, dt);
    rig.position.z = damp(rig.position.z, targetPose.rigZ, stiffness, dt);
    rig.rotation.y = dampAngle(rig.rotation.y, targetPose.rigRotY, stiffness, dt);

    hips.position.y = damp(hips.position.y, targetPose.hipY, stiffness, dt);
    hips.rotation.x = damp(hips.rotation.x, targetPose.hipRotX, stiffness, dt);
    hips.rotation.y = dampAngle(hips.rotation.y, targetPose.hipRotY, stiffness, dt);
    hips.rotation.z = damp(hips.rotation.z, targetPose.hipRotZ, stiffness, dt);

    spine.rotation.x = damp(spine.rotation.x, targetPose.spineX, stiffness, dt);
    spine.rotation.y = damp(spine.rotation.y, targetPose.spineY, stiffness, dt);
    spine.rotation.z = damp(spine.rotation.z, targetPose.spineZ, stiffness, dt);

    head.rotation.x = damp(head.rotation.x, targetPose.headX, stiffness, dt);
    head.rotation.y = damp(head.rotation.y, targetPose.headY, stiffness, dt);
    head.rotation.z = damp(head.rotation.z, targetPose.headZ, stiffness, dt);

    armL.shoulder.rotation.x = damp(armL.shoulder.rotation.x, targetPose.lShX, stiffness, dt);
    armL.shoulder.rotation.z = damp(armL.shoulder.rotation.z, targetPose.lShZ, stiffness, dt);
    armL.elbow.rotation.x = damp(armL.elbow.rotation.x, targetPose.lElX, stiffness, dt);
    armL.wrist.rotation.x = damp(armL.wrist.rotation.x, targetPose.lWrX, stiffness, dt);

    armR.shoulder.rotation.x = damp(armR.shoulder.rotation.x, targetPose.rShX, stiffness, dt);
    armR.shoulder.rotation.z = damp(armR.shoulder.rotation.z, targetPose.rShZ, stiffness, dt);
    armR.elbow.rotation.x = damp(armR.elbow.rotation.x, targetPose.rElX, stiffness, dt);
    armR.wrist.rotation.x = damp(armR.wrist.rotation.x, targetPose.rWrX, stiffness, dt);

    legL.hip.rotation.x = damp(legL.hip.rotation.x, targetPose.lHipX, stiffness, dt);
    legL.hip.rotation.z = damp(legL.hip.rotation.z, targetPose.lHipZ, stiffness, dt);
    legL.knee.rotation.x = damp(legL.knee.rotation.x, targetPose.lKneeX, stiffness, dt);
    legL.ankle.rotation.x = damp(legL.ankle.rotation.x, targetPose.lAnkX, stiffness, dt);

    legR.hip.rotation.x = damp(legR.hip.rotation.x, targetPose.rHipX, stiffness, dt);
    legR.hip.rotation.z = damp(legR.hip.rotation.z, targetPose.rHipZ, stiffness, dt);
    legR.knee.rotation.x = damp(legR.knee.rotation.x, targetPose.rKneeX, stiffness, dt);
    legR.ankle.rotation.x = damp(legR.ankle.rotation.x, targetPose.rAnkX, stiffness, dt);

    wingRingL.rotation.x = damp(wingRingL.rotation.x, targetPose.wingTilt, stiffness, dt);
    wingRingR.rotation.x = damp(wingRingR.rotation.x, targetPose.wingTilt, stiffness, dt);
  }

  function safeAudio(audio, fn, ...args) {
    if (audio && typeof audio[fn] === 'function') {
      try { audio[fn](...args); } catch (_) { /* ignore audio errors */ }
    }
  }

  const tmpOpp = new THREE.Vector3();
  const tmpCheck = new THREE.Vector3();

  // Floor safety clamp: lifts hips if any extremity dips below y = 0.04 on stage
  function enforceNoFloorClip() {
    group.updateMatrixWorld(true);
    let minLocalY = 0;
    const pts = [armL.tipAnchor, armR.tipAnchor, legL.soleAnchor, legR.soleAnchor, head];
    for (let i = 0; i < pts.length; i++) {
      pts[i].getWorldPosition(tmpCheck);
      group.worldToLocal(tmpCheck);
      if (tmpCheck.y < minLocalY) minLocalY = tmpCheck.y;
    }
    if (minLocalY < -0.02) {
      hips.position.y += (-0.02 - minLocalY);
    }
  }

  // ---------------------------------------------------------------------------
  // Main Per-Frame Update
  // ---------------------------------------------------------------------------
  function update(state = {}) {
    const dt = clamp(state.dt ?? 0.016, 0.001, 0.05);
    const elapsed = state.elapsed ?? 0;
    const beatIndex = state.beatIndex ?? 0;
    const beatPhase = state.beatPhase ?? 0;
    const isRunning = state.isRunning ?? false;
    const isMyTurn = Boolean(state.isMyTurn);
    const phase = state.phase || 'WAITING';
    const round = state.round ?? 1;
    const stageCenter = state.stageCenter || DEFAULT_STAGE_CENTER;
    const stageRadius = state.stageRadius ?? 4.1;
    const waitingCenter = state.waitingCenter || DEFAULT_WAIT_CENTER;
    const waitingRadius = state.waitingRadius ?? 1.75;
    const oppPos = state.opponentPosition || stageCenter;
    const setStatusText = typeof state.setStatusText === 'function' ? state.setStatusText : () => {};
    const audio = state.audio || null;

    const beatEdge = beatIndex !== lastBeat;
    const subBeat = beatIndex * 2 + (beatPhase >= 0.5 ? 1 : 0);
    const subBeatEdge = subBeat !== lastSubBeat;
    const pulse = Math.pow(Math.max(0, 1 - beatPhase), 2.3);
    const twoBeat = (beatIndex % 2) + beatPhase;

    if (phase !== lastPhase) {
      if (phase === 'STAGE' && isMyTurn) {
        turnStartBeat = beatIndex;
        stageRoutineIdx = -1;
        stageMoveX = group.position.x - stageCenter.x;
        stageMoveZ = group.position.z - stageCenter.z;
        emitShockwave(PRIMARY, 3.8, 0.72, 0.04);
        triggerParticleBurst(1.6);
        setStatusText('HELIUM ONLINE. ZERO GRAVITY.');
        lastStatusBeat = beatIndex;
        if (isRunning) safeAudio(audio, 'playHype', 'airhorn', 0.35);
      } else if (phase === 'TRANSITION') {
        ribbons.forEach((r) => r.reset());
        setStatusText(isMyTurn ? 'GLIDING TO CENTER STAGE!' : 'FALLING BACK TO ORBIT');
        lastStatusBeat = beatIndex;
        if (isRunning) safeAudio(audio, 'playHype', 'laser', 0.25);
      } else if (phase === 'WAITING') {
        scoreboardGroup.visible = false;
        lastStatusBeat = beatIndex;
      }
      lastPhase = phase;
    }

    resetTargetPose();
    let poseStiffness = 11.5;
    let ribbonStrength = 0.25;
    let jugglingMode = false;
    let showScoreboard = false;
    let targetGyroSpeed = 1.6;
    let thrusterScale = 0.28 + pulse * 0.22;

    // -------------------------------------------------------------------------
    // MODE 1: ON STAGE — 7 Distinct Beat-Synced Zero-G Breakdance Routines
    // -------------------------------------------------------------------------
    if (phase === 'STAGE' && isMyTurn) {
      const turnBeat = Math.max(0, beatIndex - turnStartBeat) % 32;
      let rawIdx = 0;
      if (turnBeat < 4) rawIdx = 0;
      else if (turnBeat < 8) rawIdx = 1;
      else if (turnBeat < 12) rawIdx = 2;
      else if (turnBeat < 16) rawIdx = 3;
      else if (turnBeat < 20) rawIdx = 4;
      else if (turnBeat < 26) rawIdx = 5;
      else rawIdx = 6;

      const rotIdx = (rawIdx + (round - 1) * 2) % STAGE_ROUTINES.length;
      const routine = STAGE_ROUTINES[rotIdx];
      const rPhase = (turnBeat + beatPhase) * Math.PI;

      if (rotIdx !== stageRoutineIdx) {
        stageRoutineIdx = rotIdx;
        const lines = STAGE_LINES[routine];
        setStatusText(lines[(round + beatIndex) % lines.length]);
        lastStatusBeat = beatIndex;
        emitShockwave(rotIdx % 2 === 0 ? PRIMARY : ACCENT, 3.6, 0.68, 0.04);
        triggerParticleBurst(1.4);
      }

      // Compute safe stage roaming path clamped inside stageRadius - 0.65
      const maxR = Math.max(0.8, stageRadius - 0.65);

      if (routine === 'MOONWALK') {
        currentVisorMode = 'cool';
        ribbonStrength = 0.62;
        thrusterScale = 0.42 + pulse * 0.3;

        // Smooth figure-8 glide facing slightly sideways
        const ang = elapsed * 1.15;
        stageMoveX = Math.sin(ang) * Math.min(2.1, maxR * 0.65);
        stageMoveZ = Math.sin(ang * 2) * Math.min(1.15, maxR * 0.45);
        targetPose.rigRotY = Math.atan2(-Math.cos(ang), -Math.cos(ang * 2)) + Math.PI * 0.15;

        const stride = Math.sin(rPhase * 1.0);
        targetPose.hipY = 1.04 + Math.abs(Math.cos(rPhase)) * 0.08;
        targetPose.spineX = 0.14;
        targetPose.spineY = stride * 0.18;
        targetPose.headX = -0.18 + pulse * 0.12;
        targetPose.headY = -0.35 + Math.sin(elapsed * 2) * 0.12;

        // Moonwalk heel-toe slide illusion
        targetPose.lHipX = stride * 0.48;
        targetPose.lKneeX = stride > 0 ? 0.48 : 0.05;
        targetPose.lAnkX = stride > 0 ? 0.38 : -0.18;
        targetPose.rHipX = -stride * 0.48;
        targetPose.rKneeX = stride < 0 ? 0.48 : 0.05;
        targetPose.rAnkX = stride < 0 ? 0.38 : -0.18;

        targetPose.lShX = -0.35 - stride * 0.45;
        targetPose.lShZ = 0.32;
        targetPose.lElX = -0.85;
        targetPose.rShX = -0.35 + stride * 0.45;
        targetPose.rShZ = -0.32;
        targetPose.rElX = -0.85;
        targetPose.wingTilt = 0.35;

        if (isRunning && beatEdge) {
          safeAudio(audio, 'playDrum', beatIndex % 2 === 0 ? 'kick' : 'snare', 0.42);
          safeAudio(audio, 'playTone', beatIndex % 2 === 0 ? 220 : 330, 0.12, 'triangle', 0.16);
        }
      } else if (routine === 'ORBITAL_SPIN') {
        currentVisorMode = 'spin';
        ribbonStrength = 0.95;
        targetGyroSpeed = 5.6;
        thrusterScale = 0.62 + pulse * 0.35;

        stageMoveX = damp(stageMoveX, Math.cos(elapsed * 1.6) * 0.9, 3.0, dt);
        stageMoveZ = damp(stageMoveZ, Math.sin(elapsed * 1.6) * 0.9, 3.0, dt);
        targetPose.rigRotY = (elapsed * 9.5) % (Math.PI * 2);

        targetPose.hipY = 1.48 + Math.sin(elapsed * 6) * 0.14;
        targetPose.hipRotX = 0.28;
        targetPose.hipRotZ = Math.sin(elapsed * 4) * 0.18;
        targetPose.spineX = 0.12;
        targetPose.lShX = -1.45;
        targetPose.lShZ = 1.15;
        targetPose.lElX = -0.35;
        targetPose.rShX = -1.45;
        targetPose.rShZ = -1.15;
        targetPose.rElX = -0.35;
        targetPose.lHipX = -0.58;
        targetPose.lKneeX = 0.95;
        targetPose.rHipX = -0.22;
        targetPose.rKneeX = 0.42;
        targetPose.wingTilt = -0.65;

        if (isRunning && subBeatEdge) {
          safeAudio(audio, 'playTone', 380 + (subBeat % 6) * 75, 0.11, 'sine', 0.18);
          if (beatEdge) safeAudio(audio, 'playDrum', 'hihat', 0.35);
        }
        if (beatEdge) emitShockwave(PRIMARY, 2.8, 0.55, 0.4);
      } else if (routine === 'PRISM_WAVE') {
        currentVisorMode = 'focus';
        ribbonStrength = 0.78;
        poseStiffness = 14.5;

        stageMoveX = damp(stageMoveX, Math.sin(elapsed * 0.9) * 1.1, 2.5, dt);
        stageMoveZ = damp(stageMoveZ, 0.45, 2.5, dt);
        targetPose.rigRotY = Math.sin(elapsed * 0.8) * 0.35;

        const w = elapsed * 6.5;
        targetPose.hipY = 1.04 + Math.sin(w) * 0.08 + pulse * 0.08;
        targetPose.spineZ = Math.sin(w - 0.6) * 0.22;
        targetPose.spineY = Math.cos(w * 0.5) * 0.26;
        targetPose.headZ = Math.sin(w - 1.1) * 0.2;

        // Sharp geometric 90° holographic tutting
        const snap = Math.floor(twoBeat * 2) % 4;
        targetPose.lShX = snap === 0 || snap === 2 ? -1.55 : -0.85;
        targetPose.lShZ = snap === 1 ? 1.45 : 0.45 + Math.sin(w) * 0.25;
        targetPose.lElX = snap % 2 === 0 ? -1.52 : -0.25;
        targetPose.rShX = snap === 1 || snap === 3 ? -1.55 : -0.85;
        targetPose.rShZ = snap === 2 ? -1.45 : -0.45 - Math.sin(w) * 0.25;
        targetPose.rElX = snap % 2 === 1 ? -1.52 : -0.25;

        targetPose.lHipZ = 0.22;
        targetPose.rHipZ = -0.22;
        targetPose.lKneeX = 0.26 + Math.sin(w) * 0.14;
        targetPose.rKneeX = 0.26 - Math.sin(w) * 0.14;
        targetPose.wingTilt = 0.25 * Math.sin(w);

        if (isRunning && subBeatEdge) {
          safeAudio(audio, 'playTone', 520 + snap * 110, 0.09, 'square', 0.10);
          if (beatEdge) safeAudio(audio, 'playDrum', 'clap', 0.36);
        }
      } else if (routine === 'HANDSTAND_FLARE') {
        currentVisorMode = 'hype';
        ribbonStrength = 0.98;
        targetGyroSpeed = 4.0;
        thrusterScale = 0.72 + pulse * 0.32;

        stageMoveX = damp(stageMoveX, Math.sin(elapsed * 1.1) * 0.55, 2.5, dt);
        stageMoveZ = damp(stageMoveZ, Math.cos(elapsed * 1.1) * 0.55, 2.5, dt);
        targetPose.rigRotY = (elapsed * 6.8) % (Math.PI * 2);

        // Inverted body supported on glowing wrist thrusters
        targetPose.hipY = 1.24;
        targetPose.hipRotX = Math.PI - 0.18;
        targetPose.spineX = -0.15;
        targetPose.headX = -0.25;

        // Arms extended overhead (pointing down to floor when inverted)
        targetPose.lShX = -2.92;
        targetPose.lShZ = 0.34;
        targetPose.lElX = -0.18;
        targetPose.rShX = -2.92;
        targetPose.rShZ = -0.34;
        targetPose.rElX = -0.18;

        // Wide breakdance windmill leg flare
        const f = elapsed * 8.2;
        targetPose.lHipX = Math.sin(f) * 0.65;
        targetPose.lHipZ = 0.78 + Math.cos(f) * 0.35;
        targetPose.lKneeX = 0.12;
        targetPose.rHipX = -Math.sin(f) * 0.65;
        targetPose.rHipZ = -0.78 + Math.cos(f) * 0.35;
        targetPose.rKneeX = 0.12;
        targetPose.wingTilt = -0.8;

        if (isRunning && beatEdge) {
          safeAudio(audio, 'playDrum', 'kick', 0.45);
          safeAudio(audio, 'playDrum', 'hihat', 0.32);
        }
        if (beatEdge) emitShockwave(ACCENT, 3.0, 0.55, 0.04);
      } else if (routine === 'HEADSPIN') {
        currentVisorMode = 'spin';
        ribbonStrength = 1.0;
        targetGyroSpeed = 9.0;
        thrusterScale = 0.65 + pulse * 0.35;

        stageMoveX = damp(stageMoveX, 0, 3.0, dt);
        stageMoveZ = damp(stageMoveZ, 0, 3.0, dt);
        targetPose.rigRotY = (elapsed * 14.5) % (Math.PI * 2);

        // Inverted vertical balance over halo cushion vortex
        targetPose.hipY = 1.24 + pulse * 0.05;
        targetPose.hipRotX = Math.PI;
        targetPose.spineX = 0.0;
        targetPose.headX = 0.0;

        targetPose.lShX = -1.25;
        targetPose.lShZ = 0.85;
        targetPose.lElX = -1.15;
        targetPose.rShX = -1.25;
        targetPose.rShZ = -0.85;
        targetPose.rElX = -1.15;

        // Stag / helicopter legs
        targetPose.lHipX = 0.25;
        targetPose.lHipZ = 0.88;
        targetPose.lKneeX = 0.92;
        targetPose.rHipX = -0.35;
        targetPose.rHipZ = -0.95;
        targetPose.rKneeX = 0.22;
        targetPose.wingTilt = 0.95;

        if (isRunning && subBeatEdge) {
          safeAudio(audio, 'playTone', 280 + (subBeat % 8) * 65, 0.09, 'sawtooth', 0.11);
          if (beatEdge) safeAudio(audio, 'playHype', 'scratch', 0.22);
        }
        if (beatEdge) {
          emitShockwave(PRIMARY, 3.2, 0.52, 0.04);
          triggerParticleBurst(1.1);
        }
      } else if (routine === 'POP_LOCK') {
        currentVisorMode = 'wow';
        poseStiffness = 22.0; // Extra crisp hydraulic pop-locks
        ribbonStrength = 0.72;

        stageMoveX = damp(stageMoveX, (beatIndex % 2 === 0 ? -0.9 : 0.9), 4.0, dt);
        stageMoveZ = damp(stageMoveZ, 0.65, 3.5, dt);
        const pBeat = subBeat % 4;

        targetPose.rigRotY = (pBeat - 1.5) * 0.28;
        targetPose.hipY = pBeat % 2 === 0 ? 0.96 : 1.18;
        targetPose.spineX = pBeat === 0 ? 0.22 : -0.10;
        targetPose.spineZ = pBeat === 1 ? 0.28 : pBeat === 3 ? -0.28 : 0;
        targetPose.headY = pBeat % 2 === 0 ? 0.36 : -0.36;

        targetPose.lShX = pBeat === 0 ? -1.85 : pBeat === 2 ? -0.55 : -1.25;
        targetPose.lShZ = pBeat === 1 ? 1.55 : 0.45;
        targetPose.lElX = pBeat % 2 === 0 ? -1.45 : -0.2;
        targetPose.rShX = pBeat === 2 ? -1.85 : pBeat === 0 ? -0.55 : -1.25;
        targetPose.rShZ = pBeat === 3 ? -1.55 : -0.45;
        targetPose.rElX = pBeat % 2 === 1 ? -1.45 : -0.2;

        targetPose.lHipZ = 0.28;
        targetPose.lKneeX = pBeat === 0 ? 0.58 : 0.14;
        targetPose.rHipZ = -0.28;
        targetPose.rKneeX = pBeat === 2 ? 0.58 : 0.14;
        targetPose.wingTilt = pBeat % 2 === 0 ? 0.55 : -0.55;

        if (isRunning && subBeatEdge) {
          safeAudio(audio, 'playDrum', pBeat % 2 === 0 ? 'kick' : 'snare', 0.42);
          safeAudio(audio, 'playTone', pBeat === 0 ? 180 : 440, 0.08, 'square', 0.11);
        }
        if (subBeatEdge && pBeat % 2 === 0) emitShockwave(ACCENT, 2.9, 0.45, 0.03);
      } else {
        // SUPERNOVA_FREEZE — iconic hero air-stall freeze!
        currentVisorMode = 'hype';
        poseStiffness = 16.0;
        ribbonStrength = 0.9;
        targetGyroSpeed = 6.2;
        thrusterScale = 0.85 + pulse * 0.4;

        stageMoveX = damp(stageMoveX, 0, 3.0, dt);
        stageMoveZ = damp(stageMoveZ, 0.85, 3.0, dt);
        targetPose.rigRotY = 0.42;

        const accentHit = beatPhase < 0.72 ? 1.0 : 0.85;
        targetPose.hipY = 1.54 + pulse * 0.14;
        targetPose.hipRotZ = -0.62 * accentHit;
        targetPose.hipRotX = -0.22;
        targetPose.spineY = 0.28;
        targetPose.headY = -0.42;
        targetPose.headZ = 0.35;

        targetPose.lShX = -2.25;
        targetPose.lShZ = 0.95;
        targetPose.lElX = -0.28;
        targetPose.rShX = -0.85;
        targetPose.rShZ = -0.68;
        targetPose.rElX = -1.15;

        targetPose.lHipX = -0.78;
        targetPose.lHipZ = 0.48;
        targetPose.lKneeX = 1.15;
        targetPose.rHipX = 0.25;
        targetPose.rHipZ = -0.35;
        targetPose.rKneeX = 0.18;
        targetPose.wingTilt = 0.0;

        if (isRunning && beatEdge) {
          safeAudio(audio, 'playHype', beatIndex % 2 === 0 ? 'cheer' : 'laser', 0.32);
          safeAudio(audio, 'playDrum', 'kick', 0.48);
          emitShockwave(PRIMARY, 4.1, 0.75, 0.05);
          triggerParticleBurst(1.8);
        }
      }

      // Enforce hard stage radius boundary
      const dist = Math.hypot(stageMoveX, stageMoveZ);
      if (dist > maxR) {
        const s = maxR / dist;
        stageMoveX *= s;
        stageMoveZ *= s;
      }
      group.position.x = damp(group.position.x, stageCenter.x + stageMoveX, 6.0, dt);
      group.position.z = damp(group.position.z, stageCenter.z + stageMoveZ, 6.0, dt);

      // Final belt-and-suspenders clamp on world group distance from stageCenter
      const gx = group.position.x - stageCenter.x;
      const gz = group.position.z - stageCenter.z;
      const gd = Math.hypot(gx, gz);
      if (gd > maxR) {
        group.position.x = stageCenter.x + (gx / gd) * maxR;
        group.position.z = stageCenter.z + (gz / gd) * maxR;
      }
    }
    // -------------------------------------------------------------------------
    // MODE 2: TRANSITION — Zero-G Hover-Glide (DO NOT touch group.position.x/z!)
    // -------------------------------------------------------------------------
    else if (phase === 'TRANSITION') {
      currentVisorMode = 'focus';
      poseStiffness = 9.0;
      ribbonStrength = 0.78;
      thrusterScale = 0.72 + pulse * 0.25;
      targetGyroSpeed = 3.8;

      tmpOpp.copy(oppPos).sub(group.position);
      const faceAng = Math.atan2(tmpOpp.x, tmpOpp.z);
      targetPose.rigRotY = isMyTurn ? Math.atan2(stageCenter.x - group.position.x, stageCenter.z - group.position.z) : faceAng;

      targetPose.hipY = 1.28 + Math.sin(elapsed * 5.0) * 0.09;
      targetPose.hipRotX = 0.34;
      targetPose.spineX = 0.16;
      targetPose.headX = -0.32;

      targetPose.lShX = 0.45;
      targetPose.lShZ = 0.42;
      targetPose.lElX = -0.38;
      targetPose.rShX = 0.45;
      targetPose.rShZ = -0.42;
      targetPose.rElX = -0.38;

      targetPose.lHipX = -0.45;
      targetPose.lKneeX = 0.75;
      targetPose.rHipX = 0.28;
      targetPose.rKneeX = 0.22;
      targetPose.wingTilt = 0.92;
    }
    // -------------------------------------------------------------------------
    // MODE 3: WAITING — Stay Safely Inside waitingRadius & Run Witty Sideline Skits
    // -------------------------------------------------------------------------
    else {
      // Never leave waiting seat ring (clamp safely if drifted > 1.05m)
      const wx = group.position.x - waitingCenter.x;
      const wz = group.position.z - waitingCenter.z;
      const wd = Math.hypot(wx, wz);
      const safeWaitR = Math.min(1.05, Math.max(0.5, waitingRadius - 0.65));
      if (wd > safeWaitR) {
        group.position.x = waitingCenter.x + (wx / wd) * safeWaitR;
        group.position.z = waitingCenter.z + (wz / wd) * safeWaitR;
      }

      // Smoothly face opponent
      const dx = oppPos.x - group.position.x;
      const dz = oppPos.z - group.position.z;
      targetPose.rigRotY = Math.atan2(dx, dz);

      const skit = Math.floor(beatIndex / 8) % 4;
      const bob = Math.abs(Math.sin(beatPhase * Math.PI)) * 0.08;
      targetPose.rigX = Math.sin(elapsed * 1.4) * 0.22;
      targetPose.rigZ = Math.cos(elapsed * 0.9) * 0.14;
      ribbonStrength = 0.18;

      // Occasional playful English trash-talk status line
      if (beatEdge && beatIndex - lastStatusBeat >= 8) {
        setStatusText(WAIT_SKIT_LINES[(beatIndex / 8 | 0) % WAIT_SKIT_LINES.length]);
        lastStatusBeat = beatIndex;
      }

      if (skit === 0) {
        // Holo-prism juggling
        currentVisorMode = 'happy';
        jugglingMode = true;
        targetPose.hipY = 1.02 + bob;
        targetPose.headY = Math.sin(elapsed * 3.0) * 0.18;
        targetPose.lShX = -1.05 + Math.sin(elapsed * 6.0) * 0.22;
        targetPose.lShZ = 0.36;
        targetPose.lElX = -0.85;
        targetPose.rShX = -1.05 - Math.sin(elapsed * 6.0) * 0.22;
        targetPose.rShZ = -0.36;
        targetPose.rElX = -0.85;
        targetPose.lKneeX = 0.12 + pulse * 0.12;
        targetPose.rKneeX = 0.12 + pulse * 0.12;
        if (isRunning && beatEdge && beatIndex % 4 === 0) {
          safeAudio(audio, 'playTone', 660, 0.08, 'sine', 0.08);
        }
      } else if (skit === 1) {
        // Laser beat-claps on 2 & 4
        currentVisorMode = 'hype';
        const clapHit = beatIndex % 2 === 1 && beatPhase < 0.28;
        targetPose.hipY = 1.00 + bob;
        targetPose.spineX = clapHit ? 0.16 : 0.06;
        targetPose.lShX = -1.25;
        targetPose.lShZ = clapHit ? -0.14 : 0.42;
        targetPose.lElX = clapHit ? -1.15 : -0.65;
        targetPose.rShX = -1.25;
        targetPose.rShZ = clapHit ? 0.14 : -0.42;
        targetPose.rElX = clapHit ? -1.15 : -0.65;
        targetPose.lHipZ = 0.14;
        targetPose.rHipZ = -0.14;
        if (beatEdge && beatIndex % 2 === 1) {
          emitShockwave(ACCENT, 1.5, 0.38, 1.38);
          if (isRunning) safeAudio(audio, 'playDrum', 'clap', 0.16);
        }
      } else if (skit === 2) {
        // 3D Holographic Scoreboard reveal
        currentVisorMode = 'smug';
        showScoreboard = true;
        const card = SCOREBOARD_CARDS[Math.floor(beatIndex / 4) % SCOREBOARD_CARDS.length];
        scoreboardCtrl.setText(card[0], card[1]);

        targetPose.hipY = 1.02 + bob * 0.7;
        targetPose.spineZ = -0.08;
        targetPose.lShX = -2.35;
        targetPose.lShZ = 0.26;
        targetPose.lElX = -0.25;
        targetPose.rShX = -0.42;
        targetPose.rShZ = -0.45;
        targetPose.rElX = -1.35;
        if (isRunning && beatEdge && beatIndex % 8 === 0) {
          safeAudio(audio, 'playHype', 'taunt', 0.14);
        }
      } else {
        // Zero-G chill bounce & head nod
        currentVisorMode = 'cool';
        targetPose.hipY = 1.18 + Math.sin(elapsed * 3.1) * 0.08;
        targetPose.hipRotX = -0.14;
        targetPose.headX = pulse * 0.24 - 0.06;
        targetPose.lShX = -0.45;
        targetPose.lShZ = 0.22;
        targetPose.lElX = -1.25;
        targetPose.rShX = -0.45;
        targetPose.rShZ = -0.22;
        targetPose.rElX = -1.25;
        targetPose.lHipX = -0.62;
        targetPose.lKneeX = 0.92;
        targetPose.rHipX = -0.42;
        targetPose.rKneeX = 0.55;
      }
    }

    // Apply smooth damped pose & prevent floor clipping during inverted moves
    applyPose(poseStiffness, dt);
    if (phase === 'STAGE' && isMyTurn) {
      enforceNoFloorClip();
    }

    // -------------------------------------------------------------------------
    // Secondary Mechanical, Halo, Prism, Scoreboard & VFX Animations
    // -------------------------------------------------------------------------
    gyroOuter.rotation.y += dt * targetGyroSpeed;
    gyroOuter.rotation.z = Math.sin(elapsed * 1.8) * 0.22;
    gyroInner.rotation.y -= dt * (targetGyroSpeed * 1.38);
    gyroInner.rotation.x = Math.cos(elapsed * 2.1) * 0.20;

    chestCore.rotation.z += dt * (2.2 + pulse * 4.5);
    chestCore.rotation.x += dt * 1.1;
    const coreScale = 0.92 + pulse * 0.24;
    chestCore.scale.set(coreScale, coreScale, coreScale);

    const earScale = 1.0 + pulse * 0.35;
    earGlows.forEach((e) => e.scale.set(earScale, earScale, 1));

    // Thruster blooms
    armL.handThruster.scale.setScalar(0.16 + thrusterScale * 0.28);
    armR.handThruster.scale.setScalar(0.16 + thrusterScale * 0.28);
    legL.bootGlow.scale.setScalar(0.22 + thrusterScale * 0.36);
    legR.bootGlow.scale.setScalar(0.22 + thrusterScale * 0.36);

    // Visor LED live update
    visorCtrl.draw(currentVisorMode, pulse, elapsed);

    // Scoreboard pop-in animation
    const sbTarget = showScoreboard ? 1.0 : 0.001;
    const curS = damp(scoreboardGroup.scale.x, sbTarget, 12, dt);
    scoreboardGroup.scale.set(curS, curS, curS);
    scoreboardGroup.visible = curS > 0.04;
    if (scoreboardGroup.visible) {
      scoreboardGroup.position.y = 2.48 + Math.sin(elapsed * 3.8) * 0.05;
      scoreboardGroup.rotation.y = Math.sin(elapsed * 2.0) * 0.14;
    }

    // Orbiting Holo-Prisms (orbit body on stage, figure-8 juggle in waiting!)
    for (let i = 0; i < prisms.length; i++) {
      const p = prisms[i];
      if (jugglingMode) {
        const jT = elapsed * 4.2 + p.offset;
        p.group.position.set(
          Math.sin(jT) * 0.44,
          1.38 + Math.abs(Math.cos(jT)) * 0.56,
          0.42 + Math.sin(jT * 2) * 0.08
        );
      } else {
        const oSpeed = phase === 'STAGE' ? 3.2 : 1.5;
        const oRad = phase === 'STAGE' ? 0.92 + pulse * 0.18 : 0.68;
        const oAng = elapsed * oSpeed + p.offset;
        p.group.position.set(
          Math.cos(oAng) * oRad,
          1.25 + Math.sin(elapsed * 2.5 + p.offset) * 0.35,
          Math.sin(oAng) * oRad
        );
      }
      p.inner.rotation.x += dt * 2.8;
      p.inner.rotation.y += dt * 3.6;
      p.cage.rotation.y -= dt * 2.4;
      p.cage.rotation.z += dt * 1.9;
    }

    // Ground aura reactivity
    groundRingOuter.rotation.z += dt * (phase === 'STAGE' ? 1.8 : 0.55);
    groundRingInner.rotation.z -= dt * (phase === 'STAGE' ? 2.6 : 0.85);
    const auraScale = (phase === 'STAGE' ? 1.08 : 0.82) + pulse * 0.22;
    groundAura.scale.set(auraScale, 1, auraScale);

    // Expanding shockwaves update
    for (let i = 0; i < shockwaves.length; i++) {
      const sw = shockwaves[i];
      if (sw.age < sw.maxAge) {
        sw.age += dt;
        const t = sw.age / sw.maxAge;
        const s = lerp(0.45, sw.maxScale, 1 - Math.pow(1 - t, 2.2));
        sw.mesh.scale.set(s, s, 1);
        sw.mat.opacity = Math.max(0, (1 - t) * 0.82);
        if (sw.age >= sw.maxAge) sw.mesh.visible = false;
      }
    }

    // Trail ribbons update
    for (let i = 0; i < ribbons.length; i++) {
      ribbons[i].update(ribbonStrength);
    }

    // Particle field update
    const arr = particleGeo.attributes.position.array;
    const speedMult = phase === 'STAGE' ? 1.85 : 0.65;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const d = pData[i];
      d.angle += dt * d.speed * speedMult;
      d.y += dt * d.vy * speedMult;
      if (d.y > 2.6) d.y = 0.05;
      d.burst = Math.max(0, d.burst - dt * 2.8);
      const r = d.radius + d.burst * 1.15;
      arr[i * 3 + 0] = Math.cos(d.angle) * r;
      arr[i * 3 + 1] = d.y;
      arr[i * 3 + 2] = Math.sin(d.angle) * r;
    }
    particleGeo.attributes.position.needsUpdate = true;

    lastBeat = beatIndex;
    lastSubBeat = subBeat;
  }

  return {
    name: context.name || 'GEMINI HELIUM',
    group,
    update,
  };
}
