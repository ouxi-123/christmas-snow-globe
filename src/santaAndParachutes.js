/** Six sealed decorations drop in sequence from the sleigh. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createGiftWrapTexture, createSoftGlowSprite, createPlushFurBumpTexture } from './textures.js';
import { injectFurVelvet } from './shaders.js';
import { snowHeightAt } from './deskAndGlobe.js';

const GIFT_SPECS = [
  { landX: -1.42, landZ: 3.79, ribbonColor: 0xd9a848 },
  { landX: 1.38, landZ: 3.85, ribbonColor: 0xff8ea6 },
  { landX: -0.92, landZ: 4.05, ribbonColor: 0xffe08a },
  { landX: 0.87, landZ: 4.07, ribbonColor: 0xf4cfa0 },
  { landX: -0.48, landZ: 3.89, ribbonColor: 0xc22030 },
  { landX: 0.43, landZ: 3.85, ribbonColor: 0xff9eb8 },
];

/** Build ornate Baroque swan-neck curved sleigh side panel via ExtrudeGeometry! */
function buildBaroqueSleighSideGeo() {
  const sh = new THREE.Shape();
  sh.moveTo(-1.15, 0.25);
  sh.bezierCurveTo(-1.25, 0.72, -1.18, 1.25, -0.82, 1.38); // ornate curved high backrest!
  sh.bezierCurveTo(-0.52, 1.42, -0.35, 1.05, -0.10, 0.92); // graceful dip into seat side
  sh.bezierCurveTo( 0.25, 0.85,  0.55, 0.88,  0.88, 1.18); // sweeping front swan-neck dash!
  sh.bezierCurveTo( 1.08, 1.32,  1.22, 1.15,  1.10, 0.92);
  sh.bezierCurveTo( 0.96, 0.65,  0.90, 0.35,  0.72, 0.25);
  sh.lineTo(-1.15, 0.25);
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 20,
  });
  geo.rotateY(Math.PI / 2); // align sleigh length along +Z!
  return geo;
}

// A woven ribbon pinched at the knot. Both loops and fishtails share the sash color.
function bowRibbon(side, loop) {
  const cols = 10, rows = loop ? 42 : 23;
  const geo = new THREE.PlaneGeometry(1, 1, cols, rows);
  const pos = geo.getAttribute('position');
  const points = loop ? [
    [.009,.022,.001], [.047,.052,-.008], [.092,.066,-.012],
    [.116,.050,-.004], [.102,.025,.004], [.069,.014,.008], [.013,.012,.002],
  ] : [
    [.002,.016,.002], [.032,.020,.044], [.063,.010,.082],
    [.089,.008,.112], [.116,.010,.132],
  ];
  const path = new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(side*x,y,z)));
  const colors=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const v=j/rows,u=2*i/cols-1;
    const t=loop ? v : v-.105*v**9*(1-Math.abs(u));
    const p=path.getPointAt(t);
    const tangent=path.getTangentAt(t);
    const across=loop ? new THREE.Vector3(0,0,1) : new THREE.Vector3(side*.8,0,-.6);
    across.addScaledVector(tangent,-across.dot(tangent)).normalize();
    across.applyAxisAngle(tangent,side*(loop ? .37*Math.cos(Math.PI*v) : .105*Math.sin(2*Math.PI*v)));
    const normal=new THREE.Vector3().crossVectors(tangent,across).normalize();
    const w=loop ? .012+.016*Math.sin(v*Math.PI)**.7 : .017+.009*v;
    const fold=.0034*(1-u*u)+.0017*Math.cos(u*6.28)*(1-Math.sin(v*Math.PI));
    p.addScaledVector(across,u*w).addScaledVector(normal,side*fold);
    pos.setXYZ(j*(cols+1)+i,p.x,p.y,p.z);
    const sheen=i===0||i===cols ? 1.35 : .98-.11*Math.cos(u*6.28)*(1-Math.sin(v*Math.PI));
    colors.push(sheen,sheen,sheen);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return geo;
}

export function buildSantaAndParachutes(parent, matBrass, treeZ = 0) {
  const glowTex = createSoftGlowSprite();
  const plushBump = createPlushFurBumpTexture([5, 5]);

  // =========================================================================
  // 1. HERO SANTA & 4-REINDEER SLEIGH (Perpetual 360° Celestial Orbit!)
  // =========================================================================
  const sleighRoot = new THREE.Group();
  sleighRoot.name = 'SantaFourReindeerSleigh';
  sleighRoot.visible = false;
  parent.add(sleighRoot);

  const matDeer = injectFurVelvet(
    new THREE.MeshStandardMaterial({ color: 0x7c4a26, bumpMap: plushBump, bumpScale: 0.015, roughness: 0.88 }),
    { rimColor: new THREE.Color(0xffdfa8), rimStrength: 0.55 }
  );
  const matDeerBelly = new THREE.MeshStandardMaterial({ color: 0xd8be9c, roughness: 0.9 });
  const matAntler = new THREE.MeshStandardMaterial({ color: 0x4b2e18, roughness: 0.82 });
  const matSleighRed = new THREE.MeshPhysicalMaterial({
    color: 0x8f111c,
    roughness: 0.20,
    metalness: 0.22,
    clearcoat: 1.0,
  });
  const matSantaWhite = new THREE.MeshStandardMaterial({ color: 0xfbf7f0, roughness: 0.9 });
  const matSkin = new THREE.MeshStandardMaterial({ color: 0xf7cbb0, roughness: 0.65 });
  const matReinGold = new THREE.MeshStandardMaterial({
    color: 0xffe088,
    emissive: 0xffb844,
    emissiveIntensity: 1.25,
    roughness: 0.22,
    metalness: 0.85,
  });

  const sleighModel = new THREE.Group();
  sleighModel.scale.setScalar(0.266);
  sleighRoot.add(sleighModel);

  // ---- ORNATE BAROQUE SWAN-NECK SCROLLED WOODEN SLEIGH (ZERO BLOCKY BOX HULL!) ----
  const sleighSideGeo = buildBaroqueSleighSideGeo();
  for (const s of [-1, 1]) {
    const sidePanel = new THREE.Mesh(sleighSideGeo, matSleighRed);
    sidePanel.position.set(s * 0.54, 0.06, 0.0);
    sleighModel.add(sidePanel);
  }
  const sleighFloor = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.18, 1.95), matSleighRed);
  sleighFloor.position.set(0, 0.38, -0.05);
  sleighModel.add(sleighFloor);
  const sleighBackWall = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.86, 0.12), matSleighRed);
  sleighBackWall.position.set(0, 0.85, -1.04);
  sleighBackWall.rotation.x = -0.18;
  sleighModel.add(sleighBackWall);
  const sleighDash = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.56, 0.10), matSleighRed);
  sleighDash.position.set(0, 0.78, 0.88);
  sleighDash.rotation.x = 0.28;
  sleighModel.add(sleighDash);
  // Gold filigree trim rail across backrest & dash
  const dashTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.18, 12), matBrass);
  dashTrim.rotation.z = Math.PI / 2;
  dashTrim.position.set(0, 1.06, 0.98);
  sleighModel.add(dashTrim);
  const backTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.18, 12), matBrass);
  backTrim.rotation.z = Math.PI / 2;
  backTrim.position.set(0, 1.32, -1.12);
  sleighModel.add(backTrim);
  // Mini colorful wrapped parcels overflowing beside Santa's velvet sack!
  for (const [px, py, pz, col] of [
    [-0.28, 1.16, -0.78, 0x1a7848],
    [ 0.30, 1.12, -0.72, 0xe2b242],
    [ 0.18, 1.34, -0.82, 0x3b78c8],
  ]) {
    const parcel = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.32, 0.32),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 })
    );
    parcel.position.set(px, py, pz);
    parcel.rotation.set(0.18, px * 2.0, -0.15);
    sleighModel.add(parcel);
  }

  for (const s of [-1, 1]) {
    const runnerPts = [
      new THREE.Vector3(s * 0.58, 0.12, -1.25),
      new THREE.Vector3(s * 0.58, 0.08,  0.0),
      new THREE.Vector3(s * 0.58, 0.14,  0.95),
      new THREE.Vector3(s * 0.58, 0.48,  1.45),
      new THREE.Vector3(s * 0.58, 0.78,  1.25),
    ];
    const rTube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(runnerPts), 24, 0.055, 8, false),
      matBrass
    );
    sleighModel.add(rTube);
  }

  const headLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff0b8 })
  );
  headLamp.position.set(0, 1.05, 0.86);
  sleighModel.add(headLamp);
  const sleighGlow = new THREE.PointLight(0xffd99c, 1.45, 2.6, 1.55);
  sleighGlow.position.set(-.26, .70, .53);
  sleighRoot.add(sleighGlow);
  const warmEdge=new THREE.PointLight(0xffe5b7,1.14,2.1,1.8);
  warmEdge.position.set(.21,.69,-.62);sleighRoot.add(warmEdge);

  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 12), matSleighRed);
  sack.scale.set(1.0, 1.1, 0.95);
  sack.position.set(0, 1.25, -0.58);
  sleighModel.add(sack);

  const eyeInk = new THREE.MeshStandardMaterial({color:0x241629,roughness:.28});
  const santa = new THREE.Group();
  santa.position.set(0, 1.12, 0.18);
  sleighModel.add(santa);
  const santaTorso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), matSleighRed);
  santaTorso.position.y = 0.26;
  santa.add(santaTorso);
  const santaHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), matSkin);
  santaHead.position.y = 0.68;
  santa.add(santaHead);
  const blush = new THREE.MeshStandardMaterial({color:0xe57c65,roughness:.63});
  const rounding = new THREE.SphereGeometry(1,14,10);
  function detail(group,material,x,y,z,rx,ry,rz) {
    const mesh = new THREE.Mesh(rounding,material);
    mesh.position.set(x,y,z);
    mesh.scale.set(rx,ry,rz);
    group.add(mesh);
    return mesh;
  }
  santaHead.scale.set(1.18,1.12,1.13);
  santa.rotation.y = -.18;
  detail(santa,matSantaWhite,0,.487,.156,.25,.20,.143);
  for (const s of [-1,1]) {
    detail(santa,eyeInk,s*.105,.709,.223,.026,.035,.022);
    detail(santa,matSantaWhite,s*.099,.722,.242,.009,.009,.007);
    detail(santa,blush,s*.166,.628,.183,.053,.028,.024);
    detail(santa,matSantaWhite,s*.100,.774,.210,.069,.018,.019).rotation.z=-s*.18;
    detail(santa,matSantaWhite,s*.077,.586,.272,.104,.048,.039).rotation.z=-s*.22;
    detail(santa,matSantaWhite,s*.180,.512,.180,.095,.117,.085);
    detail(santa,matSantaWhite,s*.095,.416,.214,.103,.112,.074);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.068,.008,8,24),matBrass);
    rim.position.set(s*.105,.689,.252);
    santa.add(rim);
  }
  detail(santa,blush,0,.634,.269,.060,.050,.057);
  detail(santa,matSantaWhite,0,.826,-.016,.289,.069,.283);
  detail(santa,matSantaWhite,0,.375,.217,.102,.090,.073);
  detail(santa,matSleighRed,-.32,.39,.16,.115,.13,.21);
  detail(santa,matSantaWhite,-.31,.39,.353,.103,.09,.10);
  const sHat = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.45, 22), matSleighRed);
  sHat.position.set(0, 0.96, -0.05);
  sHat.rotation.x = -0.32;
  santa.add(sHat);
  const sPom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), matSantaWhite);
  sPom.position.set(0, 1.16, -0.18);
  santa.add(sPom);

  const santaArmR = new THREE.Group();
  santaArmR.position.set(0.32, 0.42, 0.05);
  santa.add(santaArmR);
  const sArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.34, 6, 10), matSleighRed);
  sArmMesh.position.y = 0.18;
  santaArmR.add(sArmMesh);
  const sMitten = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), matSantaWhite);
  sMitten.position.y = 0.40;
  santaArmR.add(sMitten);

  const deerSpecs = [
    { x: -0.58, z: 4.15, phase: 0.0, leadReindeer: true },
    { x:  0.58, z: 3.95, phase: 1.5, leadReindeer: false },
    { x: -0.58, z: 2.35, phase: 3.1, leadReindeer: false },
    { x:  0.58, z: 2.15, phase: 4.6, leadReindeer: false },
  ];
  const reindeerRigs = [];

  for (const d of deerSpecs) {
    const dg = new THREE.Group();
    dg.position.set(d.x, 0.72, d.z);
    sleighModel.add(dg);

    const dBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.62, 10, 14), matDeer);
    dBody.rotation.x = Math.PI / 2;
    dg.add(dBody);
    const dBelly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), matDeerBelly);
    dBelly.scale.set(0.85, 0.6, 1.45);
    dBelly.position.y = -0.10;
    dg.add(dBelly);

    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.34, 8, 10), matDeer);
    neck.position.set(0, 0.28, 0.42);
    neck.rotation.x = 0.48;
    dg.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), matDeer);
    head.scale.set(0.82, 0.85, 1.32);
    head.position.set(0, 0.48, 0.58);
    dg.add(head);

    detail(dg,matDeerBelly,0,.422,.738,.117,.076,.103);
    if (!d.leadReindeer) detail(dg,eyeInk,0,.46,.82,.049,.035,.032);
    for (const s of [-1, 1]) {
      detail(dg,eyeInk,s*.105,.517,.723,.024,.028,.024);
      detail(dg,matDeer,s*.143,.578,.556,.063,.10,.037).rotation.z=-s*.78;
      detail(dg,matDeerBelly,s*.146,.583,.583,.032,.066,.018).rotation.z=-s*.78;
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.42, 6), matAntler);
      ant.position.set(s * 0.12, 0.72, 0.54);
      ant.rotation.z = -s * 0.42;
      ant.rotation.x = -0.18;
      dg.add(ant);
      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.20, 6), matAntler);
      tine.position.set(s * 0.20, 0.78, 0.62);
      tine.rotation.z = -s * 0.15;
      tine.rotation.x = 0.45;
      dg.add(tine);
    }

    if (d.leadReindeer) {
      const rNose = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xff2838 })
      );
      rNose.position.set(0, 0.47, 0.82);
      dg.add(rNose);
      const rLight = new THREE.PointLight(0xff3040, 0.048, .7, 1.6);
      rLight.position.set(0, 0.47, 0.90);
      dg.add(rLight);
    }

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.036, 10, 18), matSleighRed);
    collar.position.set(0, 0.18, 0.36);
    collar.rotation.x = 0.9;
    dg.add(collar);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), matBrass);
    bell.position.set(0, 0.08, 0.48);
    dg.add(bell);

    const legs = [];
    for (const [lx, lz, isFront] of [
      [-0.13,  0.28, true],
      [ 0.13,  0.28, true],
      [-0.13, -0.28, false],
      [ 0.13, -0.28, false],
    ]) {
      const lp = new THREE.Group();
      lp.position.set(lx, -0.10, lz);
      const lm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.42, 6, 8), matDeer);
      lm.position.y = -0.22;
      lp.add(lm);
      dg.add(lp);
      legs.push({ pivot: lp, isFront });
    }
    reindeerRigs.push({ group: dg, legs, phase: d.phase, baseY: 0.72 });
  }

  for (const sx of [-0.58, 0.58]) {
    const reinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.45, 1.10, 0.65),
      new THREE.Vector3(sx, 0.85, 2.55),
      new THREE.Vector3(sx, 0.92, 4.35),
    ]);
    const reinMesh = new THREE.Mesh(new THREE.TubeGeometry(reinCurve, 24, 0.025, 6, false), matReinGold);
    sleighModel.add(reinMesh);
  }

  const sleighHit = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 3.0, 7.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  sleighHit.position.set(0, 1.0, 1.8);
  sleighHit.userData = { interactType: 'santa', label: '🎅 点一下雪橇，送出六个降落伞礼盒' };
  sleighModel.add(sleighHit);

  // ---- TRAILING GOLDEN STARDUST PARTICLES ----
  const trailCount = 220;
  const trailPos = new Float32Array(trailCount * 3);
  const trailCol = new Float32Array(trailCount * 3);
  const trailVel = [];
  const trailLife = new Float32Array(trailCount);
  for (let i = 0; i < trailCount; i++) {
    trailPos[i * 3 + 1] = -99;
    trailVel.push(new THREE.Vector3());
    trailLife[i] = 0;
  }
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
  const trailPoints = new THREE.Points(
    trailGeo,
    new THREE.PointsMaterial({
      size: 0.14,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  trailPoints.frustumCulled = false;
  parent.add(trailPoints);
  let trailCursor = 0;

  // =========================================================================
  // 2. Sealed parcels and silk parachutes
  // =========================================================================
  const giftBoxes = [];
  const matChuteSilk = new THREE.MeshPhysicalMaterial({
    color: 0xfff3de,
    emissive: 0xffd280,
    emissiveIntensity: 0.35,
    roughness: 0.45,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const matCord = new THREE.LineBasicMaterial({ color: 0xffe4a0, transparent: true, opacity: 0.75 });

  const boxW = 0.36;
  const boxH = 0.21;
  const bowParts = [-1,1].flatMap(side=>[bowRibbon(side,true),bowRibbon(side,false)]);
  const lowerRibbon = new RoundedBoxGeometry(.052, boxH, boxW+.005, 2, .0035);
  const upperRibbon = new RoundedBoxGeometry(.052, .069, boxW+.031, 3, .008);
  const knotShape = new RoundedBoxGeometry(.044,.040,.054,4,.014);
  const wrapping = new RoundedBoxGeometry(boxW, boxH, boxW, 2, 0.014);
  const capGeometry = new RoundedBoxGeometry(boxW + 0.025, 0.064, boxW + 0.025, 2, 0.010);

  for (let i = 0; i < GIFT_SPECS.length; i++) {
    const spec = GIFT_SPECS[i];
    const gRoot = new THREE.Group();
    gRoot.name = `GiftBox_${i}`;
    gRoot.scale.setScalar(.86);
    gRoot.visible = false;
    parent.add(gRoot);

    const wrapTex = createGiftWrapTexture(i);
    const matWrap = new THREE.MeshStandardMaterial({
      map: wrapTex,
      roughness: 0.36,
      metalness: 0.12,
    });
    const matRib = new THREE.MeshPhysicalMaterial({
      color: spec.ribbonColor,
      emissive: spec.ribbonColor,
      emissiveIntensity: 0.14,
      roughness: .36,
      metalness: .31,
      clearcoat: .32,
    });

    // Cap, satin bow and wrapping are one sealed ornament.
    const parcel = new THREE.Group();
    gRoot.add(parcel);
    const wrapped = new THREE.Mesh(wrapping, matWrap);
    wrapped.position.y = boxH/2;
    wrapped.castShadow = wrapped.receiveShadow = true;
    parcel.add(wrapped);
    const cap = new THREE.Mesh(capGeometry, matWrap);
    cap.position.y = boxH + 0.023;
    cap.castShadow = true;
    parcel.add(cap);
    for (const angle of [0, Math.PI/2]) {
      const sash = new THREE.Mesh(lowerRibbon, matRib);
      sash.position.y = boxH/2;
      sash.rotation.y = angle;
      parcel.add(sash);
      const band = new THREE.Mesh(upperRibbon, matRib);
      band.position.y = boxH + 0.023 + angle * 0.0005;
      band.rotation.y = angle;
      parcel.add(band);
    }
    const satin = matRib.clone();
    satin.side = THREE.DoubleSide;
    satin.vertexColors = true;
    satin.sheen = .31;
    satin.sheenColor.copy(satin.color).lerp(new THREE.Color(0xfff4d9),.27);
    const bow = new THREE.Group();
    bow.position.y=boxH+.058;
    bow.rotation.y=-.65*Math.atan2(spec.landX,spec.landZ)+(i%2?-1:1)*.115;
    for (const part of bowParts) {
      const ribbon=new THREE.Mesh(part,satin);
      ribbon.castShadow=true;
      bow.add(ribbon);
    }
    const knot = new THREE.Mesh(knotShape,matRib);
    knot.position.set(0,.021,.003);
    bow.add(knot);
    parcel.add(bow);

    // Silken Luminous Parachute Canopy + 4 Fine Golden Cords
    const chuteGroup = new THREE.Group();
    chuteGroup.position.y = boxH + 0.04;
    gRoot.add(chuteGroup);

    // Eight inflated gores with alternating panels and a scalloped hem.
    const fabric = new THREE.SphereGeometry(.34,64,16,0,Math.PI*2,0,Math.PI*.5);
    const pos = fabric.attributes.position;
    const tones = [];
    const silkAccent = new THREE.Color(spec.ribbonColor).lerp(new THREE.Color(0xfff8ed),.32);
    for(let k=0;k<pos.count;k++){
      const u=(k%65)/64, t=Math.floor(k/65)/16;
      const seam=Math.pow(Math.sin(8*Math.PI*u),2);
      const puff=1+.062*seam*t;
      pos.setXYZ(k,pos.getX(k)*puff,pos.getY(k)*.77-.034*seam*t*t*t,pos.getZ(k)*puff);
      const shade=new THREE.Color(0xfffdf6).lerp(silkAccent,.52-.45*Math.sin(8*Math.PI*u));
      tones.push(shade.r,shade.g,shade.b);
    }
    fabric.computeVertexNormals();
    fabric.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
    matChuteSilk.vertexColors = true;
    const canopy = new THREE.Mesh(fabric,matChuteSilk);
    detail(chuteGroup,matRib,0,.70,0,.036,.015,.036);
    canopy.position.y = 0.44;
    chuteGroup.add(canopy);

    for (let c = 0; c < 4; c++) {
      const a = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(Math.cos(a) * 0.13, 0.02, Math.sin(a) * 0.13),
        new THREE.Vector3(Math.cos(a) * 0.33, 0.45, Math.sin(a) * 0.33),
      ]);
      chuteGroup.add(new THREE.Line(lineGeo, matCord));
    }

    // Keep the invisible target inside the ribbon so it cannot intercept a guest.
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(.39,.30,.39),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = .15;
    hit.userData = {
      interactType: 'giftBox',
      giftId: i,
      label: `🎁 轻碰缎带，听一声铃响`,
    };
    gRoot.add(hit);

    giftBoxes.push({
      root: gRoot,
      parcel,
      chuteGroup,
      state: 'WAITING',
      bounce: 0,
      startPos: new THREE.Vector3(),
      landPos: new THREE.Vector3(spec.landX, snowHeightAt(spec.landX, spec.landZ) - 0.01, spec.landZ),
      fallT: 0,
      fallDur: 4.2,
      chuteFade: 1.0,
    });
  }

  // Orbit & celebration state
  let active = false;
  let deliveryStarted = false;
  let dropTimer = 0;
  let dispatched = 0;
  let orbitAngle = -0.35;
  let santaWaveT = 0;
  let starShowerT = 0;
  let onBoxLandedCb = null;

  function setActive(on, onLanded = null) {
    active = on;
    sleighRoot.visible = on;
    onBoxLandedCb = onLanded;
    if(!on){
      deliveryStarted=false;dispatched=0;dropTimer=0;orbitAngle=-.35;santaWaveT=0;
      sleighHit.userData.label='点圣诞老人投递六个礼盒';
      for(const b of giftBoxes){
        b.root.visible=false;b.state='WAITING';b.fallT=0;b.bounce=0;b.chuteFade=1;
        b.chuteGroup.visible=true;b.chuteGroup.scale.setScalar(1);
        b.parcel.rotation.z=0;b.parcel.position.y=0;
        if(b.shadow)b.shadow.visible=false;
      }
    }
  }

  function triggerSantaWave() {
    santaWaveT = 2.6;
    starShowerT = 2.4;
  }

  function getDroppedCount() {
    return giftBoxes.filter((b) => b.state !== 'WAITING').length;
  }

  function startDelivery() {
    if (!active) return false;
    triggerSantaWave();
    if (deliveryStarted) return false;
    deliveryStarted = true;
    sleighHit.userData.label = '🎅 再点雪橇，和圣诞老人挥挥手';
    dropParcel();
    return true;
  }

  function dropParcel() {
    const box = giftBoxes[dispatched++];
    box.state = 'FALLING';
    box.startPos.copy(getSleighOrbitPos(orbitAngle));
    // Guide each canopy along the shorter arc around the spruce in local coordinates.
    box.startAngle = Math.atan2(box.startPos.x,box.startPos.z-treeZ);
    const difference = Math.atan2(box.landPos.x,box.landPos.z-treeZ) - box.startAngle;
    box.turn = Math.atan2(Math.sin(difference),Math.cos(difference));
    box.fromRadius = Math.hypot(box.startPos.x,box.startPos.z-treeZ);
    box.toRadius = Math.hypot(box.landPos.x,box.landPos.z-treeZ);
    box.root.position.copy(box.startPos);
    box.root.visible = true;
    box.chuteGroup.scale.setScalar(0.01);
    dropTimer = 0.76;
    for (let k = 0; k < 14; k++) emitTrailParticle(box.startPos, 0.32, true);
  }

  let portraitDrop=0;
  function getSleighOrbitPos(ang) {
    const r = 3.12;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    const y = 4.78 + 0.26 * Math.sin(ang * 2.0) - portraitDrop;
    return new THREE.Vector3(x, y, z);
  }

  function tapParcel(id) {
    const box = giftBoxes[id];
    if (!active || box?.state !== 'LANDED') return false;
    box.bounce = 1;
    const aboveBow = box.landPos.clone();
    aboveBow.y += 0.32;
    for (let k = 0; k < 12; k++) emitTrailParticle(aboveBow, 0.42, true);
    return true;
  }

  function emitTrailParticle(worldPos, extraSpread = 0.06, isShower = false) {
    const idx = trailCursor;
    trailCursor = (trailCursor + 1) % trailCount;
    trailPos[idx * 3 + 0] = worldPos.x + (Math.random() - 0.5) * extraSpread;
    trailPos[idx * 3 + 1] = worldPos.y + (Math.random() - 0.5) * extraSpread;
    trailPos[idx * 3 + 2] = worldPos.z + (Math.random() - 0.5) * extraSpread;
    trailVel[idx].set(
      (Math.random() - 0.5) * (isShower ? 0.45 : 0.14),
      isShower ? 0.22 + Math.random() * 0.45 : -0.18 - Math.random() * 0.22,
      (Math.random() - 0.5) * (isShower ? 0.45 : 0.14)
    );
    const warm = Math.random();
    trailCol[idx * 3 + 0] = 1.0;
    trailCol[idx * 3 + 1] = 0.78 + warm * 0.18;
    trailCol[idx * 3 + 2] = 0.36 + warm * 0.32;
    trailLife[idx] = 1.0;
  }

  function update(dt, elapsed, posing = false) {
    if (active) {
      if (deliveryStarted && dispatched < giftBoxes.length) {
        dropTimer -= dt;
        if (dropTimer <= 0) dropParcel();
      }
      if(posing) {
        const delta=Math.atan2(Math.sin(-.54-orbitAngle),Math.cos(-.54-orbitAngle));
        orbitAngle+=delta*(1-Math.exp(-dt*3.8));
      }else orbitAngle -= dt * 0.52;
      portraitDrop=THREE.MathUtils.damp(portraitDrop,posing?.24:0,5,dt);
      const pos = getSleighOrbitPos(orbitAngle);
      const nextPos = getSleighOrbitPos(orbitAngle - 0.05);
      sleighRoot.position.copy(pos);
      sleighModel.scale.setScalar(THREE.MathUtils.damp(sleighModel.scale.x,posing?.31:.266,5,dt));
      sleighRoot.lookAt(parent.localToWorld(nextPos.clone()));
      sleighModel.rotation.z = 0.18;

      for (const dr of reindeerRigs) {
        const g = elapsed * 8.5 + dr.phase;
        dr.group.position.y = dr.baseY + Math.sin(g) * 0.10;
        dr.group.rotation.x = Math.cos(g) * 0.08;
        for (const leg of dr.legs) {
          leg.pivot.rotation.x = Math.sin(g + (leg.isFront ? 0 : Math.PI * 0.85)) * 0.65;
        }
      }

      if (santaWaveT > 0) {
        santaWaveT = Math.max(0, santaWaveT - dt);
        santaArmR.rotation.z = -0.35 + Math.sin(elapsed * 12.0) * 0.45;
        santaArmR.rotation.x = -0.35;
      } else {
        santaArmR.rotation.z = THREE.MathUtils.lerp(santaArmR.rotation.z, -0.25 + Math.sin(elapsed * 2.5) * 0.12, dt * 5);
        santaArmR.rotation.x = THREE.MathUtils.lerp(santaArmR.rotation.x, 0.2, dt * 5);
      }

      // A stationary sleigh should not accumulate a white mass of trail sparks.
      if(!posing)emitTrailParticle(pos,0.14,false);
      if (starShowerT > 0) {
        starShowerT = Math.max(0, starShowerT - dt);
        for (let k = 0; k < 3; k++) emitTrailParticle(pos, 0.35, true);
      }
    }

    for (let i = 0; i < trailCount; i++) {
      if (trailLife[i] <= 0) continue;
      trailLife[i] -= dt * 0.52;
      if (trailLife[i] <= 0) {
        trailPos[i * 3 + 1] = -99;
      } else {
        trailPos[i * 3 + 0] += trailVel[i].x * dt;
        trailPos[i * 3 + 1] += trailVel[i].y * dt;
        trailPos[i * 3 + 2] += trailVel[i].z * dt;
        trailCol[i * 3 + 0] = Math.min(1, trailLife[i] * 1.4);
        trailCol[i * 3 + 1] = Math.min(1, trailLife[i] * 1.1);
        trailCol[i * 3 + 2] = Math.min(1, trailLife[i] * 0.55);
      }
    }
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.color.needsUpdate = true;

    // Preserve the drop sequence and all landing events during a power cycle.
    if (!active) return;
    for (const b of giftBoxes) {
      if (b.state === 'FALLING') {
        b.fallT += dt;
        const u = Math.min(1.0, b.fallT / b.fallDur);
        const easeY = u + .075 * Math.sin(u * Math.PI) - .040 * Math.sin(2 * u * Math.PI);
        const approach = u*(2-u);
        const angle = b.startAngle + b.turn * approach + .026*Math.sin(u*Math.PI*3)*(1-u);
        const r = THREE.MathUtils.lerp(b.fromRadius,b.toRadius,approach)+.084*Math.sin(u*Math.PI*4)*(1-u);
        const cx = Math.sin(angle)*r;
        const cz = Math.cos(angle)*r + treeZ;
        const cy = THREE.MathUtils.lerp(b.startPos.y - .12, b.landPos.y, easeY);
        b.root.position.set(cx, cy, cz);
        b.root.rotation.z = Math.sin(u*Math.PI*3)*.23*(1-u);
        const landingYaw = Math.atan2(b.landPos.x,b.landPos.z);
        b.root.rotation.y = landingYaw * approach + .44*Math.sin(u*Math.PI*2)*(1-u);
        const chSc = Math.min(1.0, u * 4.5);
        b.chuteGroup.scale.setScalar(chSc);

        if (u >= 1.0) {
          b.state = 'LANDED';
          b.root.position.copy(b.landPos);
          b.root.rotation.set(0, Math.atan2(b.landPos.x, b.landPos.z), 0);
          for (let k = 0; k < 10; k++) emitTrailParticle(b.landPos, 0.35, true);
          onBoxLandedCb?.();
        }
      } else if (b.state === 'LANDED') {
        if (b.chuteFade > 0) {
          b.chuteFade = Math.max(0, b.chuteFade - dt * 1.4);
          b.chuteGroup.scale.set(b.chuteFade, b.chuteFade*b.chuteFade, b.chuteFade);
          b.chuteGroup.visible = b.chuteFade > 0.01;
        }
        if (b.bounce > 0) {
          b.bounce = Math.max(0, b.bounce - dt * 1.65);
          const t = 1 - b.bounce;
          b.parcel.rotation.z = Math.sin(t * Math.PI * 4) * 0.17 * b.bounce;
          b.parcel.position.y = 0.10 * Math.sin(t * Math.PI);
        }
      }
    }
  }

  return {
    sleighRoot,
    giftBoxes,
    setActive,
    startDelivery,
    getDroppedCount,
    getLandedCount: () => giftBoxes.filter(b => b.state === 'LANDED').length,
    tapParcel,
    getSleighAzimuth: () => orbitAngle,
    update,
  };
}
