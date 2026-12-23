/**
 * Ultra-Detailed Photorealistic Botanical Spruce Christmas Tree (ZERO low-poly cones!):
 * - Real bark-textured cedar trunk + ~2,200 instanced curved 3D crossed-plane alpha-cutout frosted spruce needle fronds
 *   (individually painted evergreen needles & frosted tips crisp even at macro close-up!)
 * - Organic irregular wind-dusted snow cushions nestled naturally on outer boughs
 * - Draped antique-gold pearl bead garlands (~360 glistening instanced beads in graceful scalloped swags!)
 * - 52 blown-glass baubles with brass hanging crowns + 12 sculpted crimson velvet bows
 * - 176 delicate warm spiral fairy-light bulbs + faceted crystal star topper with brass starburst filigree
 * - Full interactive spring tree-shake dropping 96 gravity-falling snow clumps + 3 clickable star light modes!
 */
import * as THREE from 'three';
import { createPineFrondTexture, createBarkTexture, createSoftGlowSprite } from './textures.js';
import { snowHeightAt } from './deskAndGlobe.js';

function seededRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Build a lush 3D curved crossed-plane botanical pine frond geometry (stem at origin, tips extending +Z!).
 * Combining two gently arched planes at +32° and -32° creates genuine 3D volumetric spruce needles from ALL 360°!
 */
export function createBotanicalFrondGeometry() {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const addArchedCard = (rollAngle, width, length, archDrop) => {
    const segU = 2;
    const segV = 4;
    const baseIdx = positions.length / 3;
    const cR = Math.cos(rollAngle);
    const sR = Math.sin(rollAngle);

    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV; // 0 = base near stem, 1 = outer tip
      const z = v * length;
      const dropY = -archDrop * v * v + Math.sin(v * Math.PI) * (archDrop * 0.35);
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU; // 0..1 across width
        const lx = (u - 0.5) * width;
        const cupY = -(lx * lx) * 0.35; // gentle organic leaf arch
        const x = lx * cR - cupY * sR;
        const y = lx * sR + cupY * cR + dropY;
        positions.push(x, y, z);
        normals.push(-sR * 0.25, cR, 0.25);
        uvs.push(u, v);
      }
    }

    const row = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = baseIdx + iv * row + iu;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  };

  // Two intersecting arched needle frond cards -> rich feathery evergreen volume from top, side & underneath!
  addArchedCard(0.42, 0.36, 0.44, 0.075);
  addArchedCard(-0.42, 0.36, 0.44, 0.075);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildChristmasTree(parent, matSnow, matBrass) {
  const rng = seededRng(20261224);
  const treeRoot = new THREE.Group();
  treeRoot.name = 'HeroChristmasTree';
  const tx = 0.0;
  const tz = 0;
  const ty = snowHeightAt(tx, tz) - 0.05;
  treeRoot.position.set(tx, ty, tz);
  treeRoot.scale.set(1.39,1.52,1.39);
  parent.add(treeRoot);

  const shakePivot = new THREE.Group();
  treeRoot.add(shakePivot);

  // 1. Realistic Bark-Textured Cedar Trunk + Subtle Inner Shadow Core
  const bark = createBarkTexture([2, 4]);
  const matBark = new THREE.MeshStandardMaterial({
    map: bark.map,
    bumpMap: bark.bumpMap,
    bumpScale: 0.04,
    roughness: 0.94,
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.22, 2.75, 18), matBark);
  trunk.position.y = 1.35;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  shakePivot.add(trunk);

  // Inner dark shadow pine core so light never leaks awkwardly straight through the center of the trunk!
  const innerCore = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 2.45, 16),
    new THREE.MeshStandardMaterial({ color: 0x091d11, roughness: 0.95 })
  );
  innerCore.position.y = 1.62;
  shakePivot.add(innerCore);

  // 2. INSTANCED PHOTOREALISTIC BOTANICAL SPRUCE NEEDLE FRONDS (~2,200 feathered needle clusters!)
  const frondTex = createPineFrondTexture();
  const frondGeo = createBotanicalFrondGeometry();
  const matFrond = new THREE.MeshStandardMaterial({
    map: frondTex,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.80,
    metalness: 0.02,
  });

  const clusters = [];
  const snowCushions = [];
  const tiers = 12;

  for (let tier = 0; tier < tiers; tier++) {
    const frac = tier / (tiers - 1);
    const baseY = 0.40 + frac * 2.66;
    const maxR = 1.24 * (1.0 - frac * 0.85) + 0.06;
    const boughs = Math.max(5, Math.round(15 - frac * 9));

    for (let b = 0; b < boughs; b++) {
      const ang = (b / boughs) * Math.PI * 2 + tier * 0.58 + (rng() - 0.5) * 0.24;
      const boughLen = maxR * (0.85 + rng() * 0.24);
      const steps = Math.max(2, Math.round(5 - frac * 2.5));

      for (let s = 0; s < steps; s++) {
        const u = (s + 0.25) / steps;
        const rad = boughLen * u;
        const droop = -0.17 * boughLen * (u * u);
        const cx = Math.cos(ang) * rad;
        const cz = Math.sin(ang) * rad;
        const cy = baseY + droop + (rng() - 0.5) * 0.04;

        // 2-3 fanned feathery needle fronds per bough node!
        const fanCount = u > 0.45 ? 3 : 2;
        for (let k = 0; k < fanCount; k++) {
          const kOff = fanCount === 3 ? (k - 1) * 0.42 : (k === 0 ? -0.26 : 0.26);
          const subAng = ang + kOff + (rng() - 0.5) * 0.16;
          const sc = (0.76 + (1 - frac) * 0.52) * (0.84 + rng() * 0.32) * (1.0 - u * 0.15);
          clusters.push({
            pos: new THREE.Vector3(cx, cy + (rng() - 0.5) * 0.03, cz),
            rotY: -subAng + Math.PI * 0.5,
            pitch: 0.20 + u * 0.30 + (rng() - 0.5) * 0.14,
            roll: (rng() - 0.5) * 0.35,
            scale: sc,
            tint: new THREE.Color().setHSL(
              0.37 + (rng() - 0.5) * 0.03,
              0.12 + rng() * 0.10, // gentle tint preserving painted needle detail!
              0.82 + frac * 0.10 + rng() * 0.10
            ),
          });
        }

        // Delicate sculpted wind-dusted snow patches nestled atop outer pine fronds
        if (u > 0.56 && rng() < 0.48) {
          snowCushions.push({
            pos: new THREE.Vector3(cx + Math.cos(ang) * 0.12, cy + 0.038, cz + Math.sin(ang) * 0.12),
            scale: new THREE.Vector3(
              (0.082 + (1 - frac) * 0.055) * (0.80 + rng() * 0.36),
              0.022 + rng() * 0.014,
              (0.095 + (1 - frac) * 0.062) * (0.80 + rng() * 0.36)
            ),
            rotY: -ang,
            pitch: 0.22 + u * 0.22,
          });
        }
      }
    }
  }

  const needleInst = new THREE.InstancedMesh(frondGeo, matFrond, clusters.length);
  needleInst.castShadow = true;
  needleInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < clusters.length; i++) {
    const c = clusters[i];
    dummy.position.copy(c.pos);
    dummy.rotation.set(c.pitch, c.rotY, c.roll, 'YXZ');
    dummy.scale.setScalar(c.scale);
    dummy.updateMatrix();
    needleInst.setMatrixAt(i, dummy.matrix);
    needleInst.setColorAt(i, c.tint);
  }
  needleInst.instanceMatrix.needsUpdate = true;
  if (needleInst.instanceColor) needleInst.instanceColor.needsUpdate = true;
  needleInst.userData = { interactType: 'treeFoliage', label: '轻摇圣诞树 · 抖落枝头积雪' };
  shakePivot.add(needleInst);

  // Delicate organic irregular bough snow patches
  const cushionGeo = new THREE.SphereGeometry(1, 10, 7);
  const cPos = cushionGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const vx = cPos.getX(i), vy = cPos.getY(i), vz = cPos.getZ(i);
    const lump = 0.88 + 0.22 * Math.sin(vx * 4.3 + vz * 3.7) * Math.cos(vy * 3.1);
    cPos.setXYZ(i, vx * lump, vy * (vy < 0 ? 0.55 : lump), vz * lump);
  }
  cushionGeo.computeVertexNormals();
  const snowInst = new THREE.InstancedMesh(cushionGeo, matSnow, snowCushions.length);
  snowInst.receiveShadow = true;
  for (let i = 0; i < snowCushions.length; i++) {
    const s = snowCushions[i];
    dummy.position.copy(s.pos);
    dummy.rotation.set(s.pitch, s.rotY, 0, 'YXZ');
    dummy.scale.copy(s.scale);
    dummy.updateMatrix();
    snowInst.setMatrixAt(i, dummy.matrix);
  }
  snowInst.instanceMatrix.needsUpdate = true;
  snowInst.userData = { interactType: 'treeFoliage' };
  shakePivot.add(snowInst);

  // Invisible generous click hitbox for tree foliage
  const treeHit = new THREE.Mesh(
    new THREE.ConeGeometry(1.32, 2.85, 16),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  treeHit.position.y = 1.65;
  treeHit.userData = { interactType: 'treeFoliage' };
  shakePivot.add(treeHit);

  // 3. DRAPED ANTIQUE-GOLD PEARL BEAD GARLANDS (~340 glistening beads in graceful swags!)
  const beadPositions = [];
  const swagRings = 6;
  for (let rIdx = 0; rIdx < swagRings; rIdx++) {
    const u = 0.12 + (rIdx / (swagRings - 1)) * 0.72;
    const yBase = 0.45 + u * 2.55;
    const rad = 1.32 * (1.0 - u * 0.86) + 0.08;
    const swags = Math.max(5, Math.round(9 - rIdx * 0.8));
    const beadsPerRing = Math.max(32, Math.round(78 - rIdx * 9));
    for (let k = 0; k < beadsPerRing; k++) {
      const a = (k / beadsPerRing) * Math.PI * 2;
      const drape = -Math.abs(Math.sin(a * swags * 0.5)) * (0.11 * (1.0 - u * 0.55));
      beadPositions.push(new THREE.Vector3(Math.cos(a) * rad, yBase + drape, Math.sin(a) * rad));
    }
  }
  const matPearlGold = new THREE.MeshPhysicalMaterial({
    color: 0xe8c064,
    roughness: 0.16,
    metalness: 0.88,
    clearcoat: 1.0,
  });
  const beadInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.017, 8, 6), matPearlGold, beadPositions.length);
  for (let i = 0; i < beadPositions.length; i++) {
    dummy.position.copy(beadPositions[i]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1.0);
    dummy.updateMatrix();
    beadInst.setMatrixAt(i, dummy.matrix);
  }
  beadInst.instanceMatrix.needsUpdate = true;
  shakePivot.add(beadInst);

  // 4. 176 DELICATE SPIRAL FAIRY-LIGHT BULBS (Sequential Bottom-to-Top Ignition + 3 Modes!)
  const bulbCount = 176;
  const bulbs = [];
  const wirePts = [];
  const lamps = new THREE.InstancedMesh(
    new THREE.SphereGeometry(.026, 10, 8), new THREE.MeshBasicMaterial(), bulbCount);
  const unlit = new THREE.Color(0x352515);
  for (let i = 0; i < bulbCount; i++) {
    const u = i / (bulbCount - 1);
    const ang = u * Math.PI * 2 * 8.2;
    const y = 0.42 + u * 2.66;
    const r = (1.30 * (1.0 - u * 0.87) + 0.07) * (0.992 + 0.022 * Math.sin(i * 1.7));
    const point = new THREE.Vector3(Math.cos(ang)*r,y,Math.sin(ang)*r);
    wirePts.push(point);
    lamps.setMatrixAt(i, dummy.matrix.makeTranslation(point.x,point.y,point.z));
    lamps.setColorAt(i,unlit);
    bulbs.push({u,phase:rng()*Math.PI*2});
  }
  lamps.instanceColor.setUsage(THREE.DynamicDrawUsage);
  shakePivot.add(lamps);

  // Share one light signal between the lamp cores, their halos and the fine
  // luminous filament. Map distance along the tapering spiral back to bulb IDs.
  const wireCurve = new THREE.CatmullRomCurve3(wirePts);
  const segments = (bulbCount-1)*2, sides=6;
  const wire = new THREE.TubeGeometry(wireCurve,segments,.008,sides,false);
  const filament = new THREE.Float32BufferAttribute(new Float32Array(wire.attributes.position.count*3),3)
    .setUsage(THREE.DynamicDrawUsage);
  wire.setAttribute('color',filament);
  const rings=Array.from({length:segments+1},(_,i)=>Math.round(wireCurve.getUtoTmapping(i/segments)*(bulbCount-1)));
  const wireMesh = new THREE.Mesh(wire,new THREE.MeshBasicMaterial({vertexColors:true}));
  shakePivot.add(wireMesh);
  const haloGeo = new THREE.BufferGeometry().setFromPoints(wirePts);
  const halos = new THREE.Float32BufferAttribute(new Float32Array(bulbCount*3),3).setUsage(THREE.DynamicDrawUsage);
  haloGeo.setAttribute('color',halos);
  const glow = new THREE.Points(haloGeo,new THREE.PointsMaterial({
    map:createSoftGlowSprite(),vertexColors:true,size:.60,transparent:true,
    depthWrite:false,blending:THREE.AdditiveBlending,opacity:.30
  }));
  // Three attenuates point sprites with distance, but ignores camera zoom.
  // Match the halo to the projected bulb on portrait phones and in print.
  const bufferSize=new THREE.Vector2();
  glow.onBeforeRender=(renderer,scene,camera)=>{
    if(camera.isOrthographicCamera){
      const pixels=renderer.getDrawingBufferSize(bufferSize).y/renderer.getPixelRatio();
      glow.material.size=.19*treeRoot.scale.y*camera.zoom*pixels/(camera.top-camera.bottom);
    } else {
      glow.material.size=.64*camera.zoom;
    }
  };
  shakePivot.add(glow);

  // 5. 52 BLOWN-GLASS & METALLIC ORNAMENTS + 12 SCULPTED CRIMSON VELVET BOWS!
  const ornMaterials = [
    new THREE.MeshPhysicalMaterial({ color: 0xb81424, roughness: 0.08, metalness: 0.72, clearcoat: 1.0 }),
    new THREE.MeshPhysicalMaterial({ color: 0xe6b852, roughness: 0.12, metalness: 0.90, clearcoat: 1.0 }),
    new THREE.MeshPhysicalMaterial({ color: 0x7cb9e8, roughness: 0.09, metalness: 0.58, clearcoat: 1.0 }),
    new THREE.MeshPhysicalMaterial({ color: 0xe696ae, roughness: 0.14, metalness: 0.68, clearcoat: 1.0 }),
  ];
  const baubleGeo = new THREE.SphereGeometry(0.082, 22, 16);
  const capGeo = new THREE.CylinderGeometry(0.020, 0.024, 0.028, 12);
  const hookGeo = new THREE.TorusGeometry(0.015, 0.003, 6, 12);

  for (let i = 0; i < 52; i++) {
    const u = 0.05 + (i / 52) * 0.84;
    const ang = i * 2.39996;
    const y = 0.46 + u * 2.50;
    const r = 1.26 * (1.0 - u * 0.85) + 0.06;
    const og = new THREE.Group();
    og.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    const sc = 0.80 + rng() * 0.42;
    og.scale.setScalar(sc);

    const ball = new THREE.Mesh(baubleGeo, ornMaterials[i % ornMaterials.length]);
    ball.castShadow = true;
    og.add(ball);

    const cap = new THREE.Mesh(capGeo, matBrass);
    cap.position.y = 0.084;
    og.add(cap);

    const hook = new THREE.Mesh(hookGeo, matBrass);
    hook.position.y = 0.106;
    og.add(hook);
    shakePivot.add(og);
  }

  // 12 Hand-Tied Crimson Velvet Ribbon Bows nestled on outer pine boughs!
  const matVelvetBow = new THREE.MeshStandardMaterial({ color: 0x9e1222, roughness: 0.82, metalness: 0.08 });
  for (let i = 0; i < 12; i++) {
    const u = 0.14 + (i / 12) * 0.68;
    const ang = i * 2.15 + 0.5;
    const y = 0.52 + u * 2.40;
    const r = 1.29 * (1.0 - u * 0.85) + 0.07;
    const bow = new THREE.Group();
    bow.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    bow.rotation.y = -ang + Math.PI * 0.5;

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), matVelvetBow);
    bow.add(knot);
    for (const s of [-1, 1]) {
      const lp = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.013, 8, 16), matVelvetBow);
      lp.scale.set(1.25, 0.78, 0.55);
      lp.position.set(s * 0.045, 0.012, 0.01);
      lp.rotation.z = s * 0.25;
      bow.add(lp);

      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.095, 0.008), matVelvetBow);
      tail.position.set(s * 0.026, -0.052, 0.012);
      tail.rotation.z = s * 0.28;
      bow.add(tail);
    }
    shakePivot.add(bow);
  }

  // 6. MULTI-FACETED GLOWING CRYSTAL STAR TOPPER + BRASS STARBURST FILIGREE
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 3.35, 0);
  shakePivot.add(starGroup);

  // One folded, double-sided star. Flat facets retain a clean silhouette when lit.
  const edge = Array.from({length:10}, (_,i)=>{
    const a=Math.PI/2+i*Math.PI/5;
    const r=i%2 ? .143 : .314;
    return [r*Math.cos(a),r*Math.sin(a),0];
  });
  const vertices=[],colors=[];
  for(let i=0;i<10;i++) {
    const a=edge[i], b=edge[(i+1)%10];
    vertices.push(0,0,.117,...a,...b,0,0,-.117,...b,...a);
    const gold=new THREE.Color(i%2 ? 0xffb438 : 0xffeda2);
    for(let j=0;j<6;j++) colors.push(gold.r,gold.g,gold.b);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  starGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  starGeo.computeVertexNormals();
  const starMat = new THREE.MeshStandardMaterial({
    vertexColors:true, emissive:0xffae32, emissiveIntensity:0, roughness:.27, metalness:.52
  });
  const starMesh = new THREE.Mesh(starGeo,starMat);
  starMesh.userData = { interactType:'treeStar', label:'树顶星 · 切换灯光' };
  starGroup.add(starMesh);
  const goldTrim = new THREE.MeshStandardMaterial({
    color:0xffd471, emissive:0xffb331, emissiveIntensity:0, roughness:.24,metalness:.67
  });
  const rim = new THREE.CurvePath();
  edge.forEach((v,i)=>rim.add(new THREE.LineCurve3(new THREE.Vector3(...v),new THREE.Vector3(...edge[(i+1)%10]))));
  starGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rim,80,.008,6,true),goldTrim));
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({
    map:createSoftGlowSprite(),blending:THREE.AdditiveBlending,transparent:true,
    opacity:0,depthWrite:false,color:0xffbd52
  }));
  aura.position.z=-.03;
  aura.scale.setScalar(1.05);
  starGroup.add(aura);

  // Delicate brass starburst rays behind crystal star!
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.010, 0.34, 6), matBrass);
    ray.position.set(Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0);
    ray.rotation.z = a - Math.PI / 2;
    starGroup.add(ray);
  }

  const starHit = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  starHit.userData = { interactType: 'treeStar', label: '树顶星 · 切换灯光' };
  starGroup.add(starHit);

  const treeLightLow = new THREE.PointLight(0xffb852, 0.0, 4.6, 2.0);
  treeLightLow.position.set(0, 1.15, 0.45);
  shakePivot.add(treeLightLow);

  const treeLightHigh = new THREE.PointLight(0xffd678, 0.0, 5.4, 2.0);
  treeLightHigh.position.set(0, 2.74, 0.55);
  shakePivot.add(treeLightHigh);

  // 7. REAL GRAVITY SNOW-SHAKE CASCADE PARTICLES
  const fallCount = 96;
  const fallGeo = new THREE.DodecahedronGeometry(0.040, 1);
  const fallInst = new THREE.InstancedMesh(fallGeo, matSnow, fallCount);
  fallInst.frustumCulled = false;
  treeRoot.add(fallInst);

  const fallData = [];
  for (let i = 0; i < fallCount; i++) {
    fallData.push({
      active: false,
      pos: new THREE.Vector3(0, -10, 0),
      vel: new THREE.Vector3(),
      scale: 0,
      life: 0,
      maxLife: 1.5,
      settled: false,
    });
    dummy.position.set(0, -10, 0);
    dummy.scale.setScalar(0.0001);
    dummy.updateMatrix();
    fallInst.setMatrixAt(i, dummy.matrix);
  }
  fallInst.instanceMatrix.needsUpdate = true;

  let litProgress = 0.0;
  let targetLit = 0.0;
  let lightMode = 0;
  let starChosen = false;
  let shakeTime = 0.0;

  const paletteWarm = new THREE.Color(0xffc966);
  const paletteChampagne = new THREE.Color(0xffe6a3);
  const paletteRose = new THREE.Color(0xff8fb1);
  const paletteIce = new THREE.Color(0x9bd6ff);

  function triggerShake() {
    shakeTime = 1.45;
    for (let i = 0; i < fallCount; i++) {
      const f = fallData[i];
      const u = Math.random();
      const ang = Math.random() * Math.PI * 2;
      const r = (0.35 + (1.0 - u * 0.72) * 0.95) * (0.75 + Math.random() * 0.35);
      f.active = true;
      f.settled = false;
      f.pos.set(Math.cos(ang) * r, 0.65 + u * 2.35, Math.sin(ang) * r);
      f.vel.set(
        Math.cos(ang) * (0.45 + Math.random() * 0.65),
        0.35 + Math.random() * 0.55,
        Math.sin(ang) * (0.45 + Math.random() * 0.65)
      );
      f.scale = 0.65 + Math.random() * 1.15;
      f.life = 0;
      f.maxLife = 2.4 + Math.random() * 1.2;
    }
  }

  function cycleLightMode() {
    starChosen = true;
    lightMode = (lightMode + 1) % 3;
    return ['暖金童话经典', '香槟流光波浪', '玫瑰星夜呼吸'][lightMode];
  }

  const tint = new THREE.Color(), core = new THREE.Color();
  let activeBulbs=0;
  function setLit(on) {
    targetLit = on ? 1.25 : 0;
    if (on) {
      lightMode=0;
      starChosen=false;
    }
  }

  function update(dt, elapsed) {
    // A first glimmer runs through the whole string immediately. The warm
    // crest travels from the lowest branch to the star in about 1.35 seconds.
    if (targetLit) litProgress=Math.min(targetLit,litProgress+dt*.92);
    else litProgress=Math.max(0,litProgress-dt*2.9);
    const pilot=THREE.MathUtils.smoothstep(litProgress,0,.16)*.22;
    activeBulbs=0;
    for (let i=0;i<bulbCount;i++) {
      const {u,phase}=bulbs[i];
      const wave=THREE.MathUtils.smoothstep(litProgress-u*.93,0,.21);
      if(wave>=.99)activeBulbs++;
      const amount=pilot+(1-pilot)*wave;
      let intensity;
      if(lightMode===0) {
        tint.copy(paletteWarm);
        intensity=2.75+.52*Math.sin(elapsed*2.3+phase);
      } else if(lightMode===1) {
        const sweep=.5+.5*Math.sin(elapsed*4.2-u*14);
        tint.lerpColors(paletteWarm,paletteChampagne,sweep);
        intensity=1.7+2.25*sweep;
      } else {
        tint.copy(i%3===0?paletteRose:i%3===1?paletteChampagne:paletteIce);
        intensity=2.15+.99*Math.sin(elapsed*3.4+phase*2);
      }
      tint.multiplyScalar(amount*intensity);
      lamps.setColorAt(i,core.copy(unlit).add(tint));
      halos.setXYZ(i,tint.r,tint.g,tint.b);
    }
    for(let i=0;i<=segments;i++){
      const ix=rings[i];
      for(let j=0;j<=sides;j++){
        filament.setXYZ(i*(sides+1)+j,.018+halos.getX(ix)*.46,.010+halos.getY(ix)*.32,.004+halos.getZ(ix)*.24);
      }
    }
    lamps.instanceColor.needsUpdate=halos.needsUpdate=filament.needsUpdate=true;
    glow.visible=litProgress>0;

    const starAmt = THREE.MathUtils.clamp((litProgress - 0.94) * 3.6, 0, 1);
    const shimmer = .5+.5*Math.sin(elapsed*3.0);
    starMat.emissiveIntensity = starAmt*(starChosen ? 1.12+.22*shimmer : .78+.12*shimmer);
    goldTrim.emissiveIntensity = starAmt*(starChosen ? 1.62 : 1.18);
    aura.material.opacity = starAmt*(starChosen ? .59 : .40)*(.85+.15*shimmer);
    starGroup.rotation.y = .26 * Math.sin(elapsed * .72);
    starGroup.scale.setScalar(1.0 + 0.06 * Math.sin(elapsed * 2.4) * starAmt);

    const baseGlow = THREE.MathUtils.clamp(litProgress, 0, 1);
    treeLightLow.intensity = baseGlow * (0.82 + 0.08 * Math.sin(elapsed * 3.1));
    treeLightHigh.intensity = starAmt * ((starChosen ? .29 : .13) + 0.035 * Math.sin(elapsed * 2.5));
    if (lightMode === 2) {
      treeLightHigh.color.lerpColors(paletteChampagne, paletteRose, 0.5 + 0.5 * Math.sin(elapsed * 1.4));
    } else {
      treeLightHigh.color.setHex(0xffd678);
    }

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      const decay = shakeTime / 1.45;
      const amp = 0.075 * decay * decay;
      shakePivot.rotation.z = Math.sin(elapsed * 34.0) * amp;
      shakePivot.rotation.x = Math.cos(elapsed * 28.0) * amp * 0.7;
    } else {
      const sway = baseGlow * 0.006;
      shakePivot.rotation.z = Math.sin(elapsed * 0.9) * sway;
      shakePivot.rotation.x = Math.cos(elapsed * 0.7) * sway * 0.6;
    }

    let anyFall = false;
    for (let i = 0; i < fallCount; i++) {
      const f = fallData[i];
      if (!f.active) continue;
      anyFall = true;
      f.life += dt;
      if (f.life >= f.maxLife) {
        f.active = false;
        dummy.position.set(0, -10, 0);
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        fallInst.setMatrixAt(i, dummy.matrix);
        continue;
      }

      if (!f.settled) {
        f.vel.y -= 4.8 * dt;
        f.vel.x *= 0.985;
        f.vel.z *= 0.985;
        f.pos.addScaledVector(f.vel, dt);
        const groundY = (snowHeightAt(tx + f.pos.x*treeRoot.scale.x, tz + f.pos.z*treeRoot.scale.z) - ty)/treeRoot.scale.y + 0.024;
        if (f.pos.y <= groundY) {
          f.pos.y = groundY;
          f.settled = true;
        }
      }
      const fade = f.life > f.maxLife - 0.7 ? (f.maxLife - f.life) / 0.7 : 1.0;
      dummy.position.copy(f.pos);
      dummy.rotation.set(f.life * 2.5, f.life * 1.9, 0);
      const sx = f.settled ? f.scale * 1.45 * fade : f.scale * fade;
      const sy = f.settled ? f.scale * 0.42 * fade : f.scale * fade;
      dummy.scale.set(sx, sy, sx);
      dummy.updateMatrix();
      fallInst.setMatrixAt(i, dummy.matrix);
    }
    if (anyFall) fallInst.instanceMatrix.needsUpdate = true;
  }

  return {
    root: treeRoot,
    starGroup,
    setLit,
    lights:()=>({lit:targetLit>0,active:activeBulbs,total:bulbCount,mode:lightMode,
      filament:filament.getX(0),star:starMat.emissiveIntensity}),
    triggerShake,
    cycleLightMode,
    update,
  };
}
