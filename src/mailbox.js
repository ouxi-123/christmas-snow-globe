/** Christmas postbox, holly and the snow on its roof. */
import * as THREE from 'three';
import { createBrassPlaqueTexture } from './textures.js';
import { snowHeightAt } from './deskAndGlobe.js';

/** Build an organically hand-packed lumpy snowball with realistic surface hand-impressions! */
function buildHandPackedSnowballGeo(radius, seed = 1.0, scaleY = 0.90) {
  const geo = new THREE.SphereGeometry(radius, 40, 30);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / radius;
    const ny = y / radius;
    const nz = z / radius;
    // Layered organic hand-packed snow bumps & subtle dimples
    const lump =
      1.0 +
      0.042 * Math.sin(nx * 3.8 + seed) * Math.cos(ny * 3.4 - seed * 0.7) +
      0.026 * Math.sin(nz * 6.2 + nx * 4.5 + seed * 1.3) +
      0.015 * Math.cos(ny * 9.5 + nz * 8.1);
    x *= lump;
    y *= scaleY * lump;
    z *= lump;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Build real jagged serrated botanical holly leaf via ExtrudeGeometry! */
function buildHollyLeafGeo() {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.quadraticCurveTo(-0.025, 0.02, -0.042, 0.035);
  sh.quadraticCurveTo(-0.022, 0.052, -0.046, 0.075);
  sh.quadraticCurveTo(-0.022, 0.092, -0.032, 0.115);
  sh.quadraticCurveTo(-0.010, 0.125, 0, 0.145);
  sh.quadraticCurveTo(0.010, 0.125, 0.032, 0.115);
  sh.quadraticCurveTo(0.022, 0.092, 0.046, 0.075);
  sh.quadraticCurveTo(0.022, 0.052, 0.042, 0.035);
  sh.quadraticCurveTo(0.025, 0.02, 0, 0);
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: 0.005,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export function buildChristmasMailbox(parent, matSnow, brass) {
  // Retain a readable warm edge on the slot and lock in the moonlit wide shot.
  const matBrass = brass.clone();
  matBrass.metalness = .66;
  matBrass.roughness = .32;
  matBrass.emissive.setHex(0xe69032);
  matBrass.emissiveIntensity = .19;
  const root = new THREE.Group();
  root.name = 'ChristmasMailbox';
  const mx = 3.20;
  const mz = 2.56;
  root.position.set(mx, snowHeightAt(mx, mz) - 0.03, mz);
  root.rotation.y = -0.39;
  root.scale.setScalar(0.76);
  parent.add(root);

  const wobblePivot = new THREE.Group();
  root.add(wobblePivot);

  const matEnamelRed = new THREE.MeshPhysicalMaterial({
    color: 0xc11b30,
    emissive: 0x941323,
    emissiveIntensity: .085,
    roughness: .27,
    metalness: .18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.10,
  });
  const matIron = new THREE.MeshStandardMaterial({ color: 0x344257, roughness: .44, metalness: .55 });

  // Turned Victorian Cast-Iron Pedestal Column (LatheGeometry with decorative step moldings!)
  const postPts = [
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.17, 0.04),
    new THREE.Vector2(0.13, 0.08),
    new THREE.Vector2(0.10, 0.12),
    new THREE.Vector2(0.068, 0.18),
    new THREE.Vector2(0.062, 0.36),
    new THREE.Vector2(0.088, 0.40),
    new THREE.Vector2(0.062, 0.44),
    new THREE.Vector2(0.056, 0.65),
    new THREE.Vector2(0.12, 0.70),
  ];
  const postMesh = new THREE.Mesh(new THREE.LatheGeometry(postPts, 24), matIron);
  postMesh.castShadow = true;
  postMesh.receiveShadow = true;
  wobblePivot.add(postMesh);
  for (const [y,r] of [[.132,.092],[.405,.087],[.65,.061]]) {
    const ferrule = new THREE.Mesh(new THREE.TorusGeometry(r,.007,8,32), matBrass);
    ferrule.rotation.x = Math.PI/2;
    ferrule.position.y = y;
    wobblePivot.add(ferrule);
  }

  // Ornamental Cast-Iron Support Shelf under Mailbox
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.035, 0.50), matIron);
  shelf.position.y = 0.70;
  wobblePivot.add(shelf);

  // Classic Arched-Top European Crimson Enamel Postbox + Brass Trim Banding!
  const boxBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.46), matEnamelRed);
  boxBody.position.set(0, 0.88, 0);
  boxBody.castShadow = true;
  boxBody.receiveShadow = true;
  wobblePivot.add(boxBody);

  const boxArch = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.46, 28), matEnamelRed);
  boxArch.rotation.x = Math.PI / 2;
  boxArch.position.set(0, 1.05, 0);
  boxArch.castShadow = true;
  wobblePivot.add(boxArch);

  // Decorative brass front/rear arch collar bands!
  for (const bz of [-0.228, 0.228]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.182, 0.012, 10, 28, Math.PI), matBrass);
    band.position.set(0, 1.05, bz);
    wobblePivot.add(band);
  }

  // Organic lumpy snow drift cap resting on mailbox roof + SERRATED HOLLY LEAVES & BERRIES!
  const roofSnow = new THREE.Mesh(buildHandPackedSnowballGeo(0.20, 9.1, 0.34), matSnow);
  roofSnow.scale.set(0.95, 1.0, 1.18);
  roofSnow.position.set(0, 1.23, 0);
  wobblePivot.add(roofSnow);

  const hollyGeo = buildHollyLeafGeo();
  const matHolly = new THREE.MeshPhysicalMaterial({ color: 0x134e26, roughness: 0.48, clearcoat: 0.45 });
  const matBerry = new THREE.MeshPhysicalMaterial({ color: 0xd91826, roughness: 0.16, clearcoat: 1.0 });
  for (const s of [-1, 1]) {
    const leaf = new THREE.Mesh(hollyGeo, matHolly);
    leaf.position.set(s * 0.068, 1.28, 0.145);
    leaf.rotation.set(0.65, s * 0.25, -s * 0.95);
    wobblePivot.add(leaf);
  }
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), matBerry);
    b.position.set((i - 1) * 0.026, 1.29 + (i === 1 ? 0.016 : 0), 0.185);
    wobblePivot.add(b);
  }

  // Brass side nameplate (supports live recipient customization)
  let plaqueTex = createBrassPlaqueTexture('NORTH POLE', 'SPECIAL POST');
  const sidePlaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.26,
    metalness: 0.82,
  });
  const sidePlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.095),
    sidePlaqueMat
  );
  sidePlaque.position.set(-0.184, 0.92, 0);
  sidePlaque.rotation.y = -Math.PI / 2;
  wobblePivot.add(sidePlaque);

  // Hinged Front Brass-Trimmed Door Flap with Mail-Slot Hood
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 0.72, 0.235);
  wobblePivot.add(flapPivot);

  const flapPanel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.30, 0.03), matEnamelRed);
  flapPanel.position.set(0, 0.15, 0);
  flapPivot.add(flapPanel);

  const flapArch = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 24), matEnamelRed);
  flapArch.rotation.x = Math.PI / 2;
  flapArch.position.set(0, 0.30, 0);
  flapPivot.add(flapArch);

  const flapTrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.042, 0.052), matBrass);
  flapTrim.position.set(0, 0.31, 0.018);
  flapPivot.add(flapTrim);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(.196,.016,.006), matIron);
  slot.position.set(0,.308,.045);
  flapPivot.add(slot);
  const letterMark = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints([
      [-.073,.038], [.073,.038], [.073,.038], [.073,-.038],
      [.073,-.038], [-.073,-.038], [-.073,-.038], [-.073,.038],
      [-.073,.038], [0,-.006], [0,-.006], [.073,.038],
      [-.073,-.038], [-.023,.006], [.023,.006], [.073,-.038],
    ].map(([x,y]) => new THREE.Vector3(x, y, 0))),
    new THREE.LineBasicMaterial({color:0xffd68c})
  );
  letterMark.position.set(0,.084,.018);
  flapPivot.add(letterMark);

  // Golden Padlock attached to front flap
  const lockGroup = new THREE.Group();
  lockGroup.position.set(0, 0.22, 0.048);
  flapPivot.add(lockGroup);

  const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.036), matBrass);
  lockGroup.add(lockBody);
  const keyhole = new THREE.Mesh(new THREE.CircleGeometry(.012,20),matIron);
  keyhole.position.set(0,.006,.019);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(.010,.019,.003),matIron);
  stem.position.set(0,-.008,.019);
  lockGroup.add(keyhole,stem);
  const lockShackle = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.01, 10, 18, Math.PI), matBrass);
  lockShackle.position.y = 0.04;
  lockGroup.add(lockShackle);

  // Cream Parchment Envelope with Crimson Wax Heart Seal sitting inside mailbox
  const envGroup = new THREE.Group();
  envGroup.position.set(0, 0.88, 0.04);
  envGroup.visible = false;
  wobblePivot.add(envGroup);

  const matParchment = new THREE.MeshStandardMaterial({
    color: 0xfaf0dc,
    emissive: 0xffd599,
    emissiveIntensity: 0.22,
    roughness: 0.65,
  });
  const envMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.016), matParchment);
  envGroup.add(envMesh);

  const waxSeal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.030, 0.012, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xb01522, roughness: 0.28, clearcoat: 0.8 })
  );
  waxSeal.rotation.x = Math.PI / 2;
  waxSeal.position.set(0, 0, 0.012);
  envGroup.add(waxSeal);

  const unlockLight = new THREE.PointLight(0xffcf6e, 0.0, 3.2, 1.6);
  unlockLight.position.set(-.14, 1.12, .62);
  wobblePivot.add(unlockLight);

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffe08a,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const unlockHalo = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 32), haloMat);
  unlockHalo.rotation.x = -Math.PI / 2;
  unlockHalo.position.y = 0.06;
  wobblePivot.add(unlockHalo);

  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 1.38, 0.72),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.72;
  hit.userData = { interactType: 'mailbox', label: '圣诞信箱 · 查看还差哪些祝福' };
  wobblePivot.add(hit);

  let isUnlocked = false;
  let isOpened = false;
  let lockedJiggleT = 0;
  let openAnimT = 0;
  let recipientName = '';

  function updateHoverLabel() {
    if (isUnlocked) {
      hit.userData.label = recipientName
        ? `✨ 圣诞信箱已解锁 · 点击取出给 ${recipientName} 的信`
        : '✨ 圣诞信箱已解锁 · 点击取出圣诞来信';
    } else {
      hit.userData.label = '圣诞信箱 · 查看还差哪些祝福';
    }
  }

  function setRecipientName(name, plaqueTitle) {
    recipientName = name || '';
    const next = createBrassPlaqueTexture(plaqueTitle || 'NORTH POLE', name ? 'NORTH POLE POST' : 'SPECIAL POST');
    const prev = plaqueTex;
    plaqueTex = next;
    sidePlaqueMat.map = next;
    sidePlaqueMat.needsUpdate = true;
    prev.dispose();
    updateHoverLabel();
  }

  function setUnlocked(val) {
    isUnlocked = val;
    lockGroup.visible = !val;
    updateHoverLabel();
  }

  function jiggleLocked() {
    lockedJiggleT = 0.75;
  }

  function openEnvelope() {
    if (!isUnlocked) return false;
    isOpened = true;
    openAnimT = 0;
    envGroup.visible = true;
    return true;
  }

  function closeEnvelope() {
    isOpened = false;
    envGroup.visible = false;
    flapPivot.rotation.x = 0;
  }

  function update(dt, elapsed, powered) {
    if (lockedJiggleT > 0) {
      lockedJiggleT = Math.max(0, lockedJiggleT - dt);
      const decay = lockedJiggleT / 0.75;
      wobblePivot.rotation.z = Math.sin(elapsed * 42.0) * 0.12 * decay;
      lockGroup.rotation.z = Math.sin(elapsed * 55.0) * 0.35 * decay;
    } else {
      wobblePivot.rotation.z = THREE.MathUtils.lerp(wobblePivot.rotation.z, 0, dt * 8);
    }

    if (isUnlocked && powered) {
      const pulse = 0.65 + 0.35 * Math.sin(elapsed * 3.4);
      unlockLight.intensity = .52 * pulse;
      haloMat.opacity = 0.45 * pulse;
      unlockHalo.scale.setScalar(0.95 + 0.14 * Math.sin(elapsed * 2.6));
    } else {
      unlockLight.intensity = 0;
      haloMat.opacity = 0;
    }

    if (isOpened) {
      openAnimT = Math.min(1.6, openAnimT + dt);
      const u = Math.min(1.0, openAnimT / 0.7);
      const ease = 1 - (1 - u) ** 3;
      flapPivot.rotation.x = ease * 1.45;
      const eu = THREE.MathUtils.clamp((openAnimT - 0.25) / 0.95, 0, 1);
      const ee = 1 - (1 - eu) ** 3;
      envGroup.position.set(0, 0.92 + ee * 0.48 + Math.sin(elapsed * 2.4) * 0.025, 0.04 + ee * 0.42);
      envGroup.rotation.y = Math.sin(elapsed * 1.6) * 0.22;
      envGroup.rotation.x = -0.18 * ee;
    }
  }

  return {
    root,
    worldLocalPos: new THREE.Vector3(mx, snowHeightAt(mx, mz), mz),
    setUnlocked,
    setRecipientName,
    jiggleLocked,
    openEnvelope,
    closeEnvelope,
    update,
  };
}
