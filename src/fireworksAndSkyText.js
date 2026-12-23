/** Fireworks, the northern lights, gold sky lettering and snow share the switch. */
import {makeAurora} from './aurora.js';
import {buildFireworkShow} from './fireworkShow.js';
import * as THREE from 'three';
import { createSoftGlowSprite, createSnowflakeCrystalTexture } from './textures.js';
import { GLOBE_RADIUS, GLOBE_CENTER } from './deskAndGlobe.js';

/** Sample crisp 3D curved particle positions for "Merry Christmas / <Recipient>" sky calligraphy. */
function sampleSkyTextPoints(secondLine = 'Winter Night') {
  const w = 1400;
  const h = 360;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic bold 126px Georgia, "Times New Roman", serif';
  ctx.fillText('Merry Christmas', w / 2, 112, w - 90);
  const sub = (secondLine || 'Winter Night').trim();
  const hasCJK = /[\u4e00-\u9fff]/.test(sub);
  ctx.font = hasCJK
    ? 'bold 100px "PingFang SC", "Microsoft YaHei", "Songti SC", Georgia, serif'
    : 'bold 104px Georgia, "Times New Roman", "PingFang SC", "Microsoft YaHei", serif';
  ctx.fillText(sub, w / 2, 252, w - 120);

  const img = ctx.getImageData(0, 0, w, h).data;
  const pts = [];
  const step = 4; // clean non-overlapping golden firework strokes!
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      if (img[(y * w + x) * 4 + 3] > 120) {
        // Wrap gracefully along upper starry sky dome CLEANLY ABOVE the tree star!
        const nx = (x / w - 0.5) * 2.0; // -1..1
        const ny = (0.5 - y / h) * 2.0; // -1..1
        const theta = nx * 0.66;
        const rad = 2.29;
        const px = Math.sin(theta) * rad * 1.14;
        const pz = -Math.cos(theta) * 1.32 - 0.12;
        const py = 7.82 + ny * .47;
        const isSecondLine = y > 178;
        pts.push({ x: px, y: py, z: pz, isSecondLine, phase: Math.random() * Math.PI * 2 });
      }
    }
  }
  return pts;
}

export function buildFireworksAndSnow(globeRoot, camera) {
  const glowTex = createSoftGlowSprite();
  const crystalTex = createSnowflakeCrystalTexture();

  const show=buildFireworkShow(globeRoot);
  const aurora=makeAurora(globeRoot);

  // Curved gold lettering is fixed to the glass, independent of the turntable.
  let textPts = [];
  let txtCount = 0;
  let txtPos = new Float32Array(0);
  let txtCol = new Float32Array(0);
  const txtOrigin = new THREE.Vector3(0, 7.82, -1.40);
  const txtGeo = new THREE.BufferGeometry();

  function rebuildSkyText(secondLine) {
    textPts = sampleSkyTextPoints(secondLine);
    txtCount = textPts.length;
    txtPos = new Float32Array(txtCount * 3);
    txtCol = new Float32Array(txtCount * 3);
    for (let i = 0; i < txtCount; i++) {
      txtPos[i * 3 + 0] = txtOrigin.x;
      txtPos[i * 3 + 1] = -99;
      txtPos[i * 3 + 2] = txtOrigin.z;
    }
    txtGeo.setAttribute('position', new THREE.BufferAttribute(txtPos, 3));
    txtGeo.setAttribute('color', new THREE.BufferAttribute(txtCol, 3));
    txtGeo.computeBoundingSphere();
  }
  rebuildSkyText('Winter Night');
  const txtPoints = new THREE.Points(
    txtGeo,
    new THREE.PointsMaterial({
      size: 0.082,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  txtPoints.frustumCulled = false;
  txtPoints.renderOrder = 13;
  // Mount on globeRoot (not spinning microStage) so sky calligraphy stays readable straight ahead.
  globeRoot.add(txtPoints);

  // =========================================================================
  // 3. DUAL-LAYER BOKEH SNOWFALL + SHAKE-GLOBE 3D VORTEX (2,200 snowflakes!)
  // =========================================================================
  const snowCount = 1900;
  const snPos = new Float32Array(snowCount * 3);
  const snMeta = [];
  for (let i = 0; i < snowCount; i++) {
    // Distribute inside the crystal sphere
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const rad = Math.cbrt(Math.random()) * (GLOBE_RADIUS - 0.24);
    const x = rad * Math.sin(phi) * Math.cos(theta);
    const y = GLOBE_CENTER.y + rad * Math.cos(phi);
    const z = rad * Math.sin(phi) * Math.sin(theta);
    snPos[i * 3 + 0] = x;
    snPos[i * 3 + 1] = Math.max(1.58, y);
    snPos[i * 3 + 2] = z;
    snMeta.push({
      speed: 0.24 + Math.random() * 0.42,
      sway: 0.22 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      vx: 0, vy: 0, vz: 0,
    });
  }
  const snGeo = new THREE.BufferGeometry();
  snGeo.setAttribute('position', new THREE.BufferAttribute(snPos, 3));
  const snowPoints = new THREE.Points(
    snGeo,
    new THREE.PointsMaterial({
      size: 0.072,
      map: glowTex,
      color: 0xf2f7ff,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  snowPoints.frustumCulled = false;
  globeRoot.add(snowPoints);

  // Delicate foreground crystalline sparkling snow flakes (240 larger crystals!)
  const crysCount = 240;
  const crPos = new Float32Array(crysCount * 3);
  const crMeta = [];
  for (let i = 0; i < crysCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 2.85;
    crPos[i * 3 + 0] = Math.cos(a) * r;
    crPos[i * 3 + 1] = 1.65 + Math.random() * 4.8;
    crPos[i * 3 + 2] = Math.sin(a) * r;
    crMeta.push({ speed: 0.16 + Math.random() * 0.28, phase: Math.random() * Math.PI * 2 });
  }
  const crGeo = new THREE.BufferGeometry();
  crGeo.setAttribute('position', new THREE.BufferAttribute(crPos, 3));
  const crystalSnow = new THREE.Points(
    crGeo,
    new THREE.PointsMaterial({
      size: 0.125,
      map: crystalTex,
      color: 0xeaf4ff,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  crystalSnow.frustumCulled = false;
  globeRoot.add(crystalSnow);

  // Fade foreground flakes across the focal plane, especially in the middle of a portrait.
  const portraitSnow = {value: 0};
  const groupSnow = {value: 0};
  for (const points of [snowPoints,crystalSnow]) {
    points.material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms,{uPortraitSnow:portraitSnow,uGroupSnow:groupSnow});
      shader.vertexShader = 'uniform float uPortraitSnow, uGroupSnow; varying float vFlake;\n'
        + shader.vertexShader.replace('#include <project_vertex>', `
          #include <project_vertex>
          vec2 uv = gl_Position.xy / max(.0001,gl_Position.w);
          float aspect = projectionMatrix[1][1]/projectionMatrix[0][0];
          float face = 1.-smoothstep(.32,.55,length((uv-vec2(0.,.072))*vec2(.88*aspect,1.)));
          float band = 1.-smoothstep(.15,.51,abs(uv.y+.255));
          vFlake = (1.-face*uPortraitSnow)*(1.-.89*band*uGroupSnow)
            * smoothstep(.38,1.18,-mvPosition.z);`);
      shader.fragmentShader = 'varying float vFlake;\n'
        + shader.fragmentShader.replace('#include <opaque_fragment>', `
          diffuseColor.a *= vFlake;
          #include <opaque_fragment>`);
    };
  }

  // State
  let active = false;
  let activeTime = 0;
  let textRevealT = 0;
  let textLaunched = false;
  let vortexStrength = 0;
  let auroraStrength=0;

  function setActive(on, onBoom = null) {
    active = on;
    activeTime = 0;
    textLaunched = false;
    textRevealT = 0;
    show.reset(on,onBoom);
  }

  function shakeSnowGlobe() {
    vortexStrength = 1.0;
    for (let i = 0; i < snowCount; i++) {
      const m = snMeta[i];
      m.vx = (Math.random() - 0.5) * 2.8;
      m.vy = 1.2 + Math.random() * 2.8;
      m.vz = (Math.random() - 0.5) * 2.8;
    }
  }

  function update(dt, elapsed, expand, power) {
    auroraStrength=power;
    aurora(elapsed,power,expand);
    show.update(dt,expand,power,camera);
    if (active) {
      activeTime += dt;
      if (!textLaunched && activeTime >= .9) textLaunched=true;
    }

    if (textLaunched && active) {
      textRevealT = Math.min(3.0, textRevealT + dt);
      const u = Math.min(1.0, textRevealT / 1.15);
      const ease = 1 - Math.pow(1 - u, 3);
      txtPoints.material.opacity = Math.min(0.98, ease * 0.98);

      for (let i = 0; i < txtCount; i++) {
        const tp = textPts[i];
        const driftY = Math.sin(elapsed * 1.3 + tp.phase) * 0.008;
        const driftX = Math.cos(elapsed * 1.1 + tp.phase) * 0.005;
        txtPos[i * 3 + 0] = THREE.MathUtils.lerp(txtOrigin.x, tp.x, ease) + driftX;
        txtPos[i * 3 + 1] = THREE.MathUtils.lerp(txtOrigin.y, tp.y, ease) + driftY;
        txtPos[i * 3 + 2] = THREE.MathUtils.lerp(txtOrigin.z, tp.z, ease);

        // Radiant crisp breathing champagne-gold + warm-rose firework shimmer!
        const tw = 0.80 + 0.20 * Math.sin(elapsed * 3.8 + tp.phase * 2.5);
        if (tp.isSecondLine) {
          // Second line shines warm rose-champagne gold.
          txtCol[i * 3 + 0] = 1.0 * tw;
          txtCol[i * 3 + 1] = 0.76 * tw;
          txtCol[i * 3 + 2] = 0.56 * tw;
        } else {
          // "Merry Christmas" shines radiant champagne gold!
          txtCol[i * 3 + 0] = 1.0 * tw;
          txtCol[i * 3 + 1] = 0.88 * tw;
          txtCol[i * 3 + 2] = 0.44 * tw;
        }
      }
      txtGeo.attributes.position.needsUpdate = true;
      txtGeo.attributes.color.needsUpdate = true;
    } else {
      txtPoints.material.opacity = THREE.MathUtils.lerp(txtPoints.material.opacity, 0, dt * 3);
    }

    // 4. Update Snowfall & Shake-Globe 3D Swirl Vortex!
    const fallScale = active ? 1.0 : 0.14; // calm barely-drifting suspended snow before switch ON -> lively snowfall ON!
    vortexStrength = Math.max(0, vortexStrength - dt * 0.32);

    for (let i = 0; i < snowCount; i++) {
      const m = snMeta[i];
      let x = snPos[i * 3 + 0];
      let y = snPos[i * 3 + 1];
      let z = snPos[i * 3 + 2];

      if (vortexStrength > 0.01) {
        // Swirl tangentially around Y axis!
        const angSpd = vortexStrength * 3.4 * dt;
        const c = Math.cos(angSpd);
        const s = Math.sin(angSpd);
        const nx = x * c - z * s;
        const nz = x * s + z * c;
        x = nx + m.vx * dt * vortexStrength;
        y = y + m.vy * dt * vortexStrength;
        z = nz + m.vz * dt * vortexStrength;
      } else {
        y -= m.speed * fallScale * dt;
        x += Math.sin(elapsed * 0.75 + m.phase) * m.sway * 0.35 * fallScale * dt;
        z += Math.cos(elapsed * 0.65 + m.phase) * m.sway * 0.35 * fallScale * dt;
      }

      // Wrap vertically inside crystal sphere cleanly!
      const rHoriz = Math.hypot(x, z);
      const maxH = GLOBE_CENTER.y + Math.sqrt(Math.max(0.1, (GLOBE_RADIUS - 0.22) ** 2 - rHoriz * rHoriz));
      if (y < 1.54) {
        y = maxH - 0.12 - Math.random() * 0.5;
        const a = Math.random() * Math.PI * 2;
        const nr = Math.sqrt(Math.random()) * 3.98;
        x = Math.cos(a) * nr;
        z = Math.sin(a) * nr;
      }
      // Keep strictly inside sphere boundary
      const dy = y - GLOBE_CENTER.y;
      const dist = Math.hypot(x, dy, z);
      if (dist > GLOBE_RADIUS - 0.20) {
        const s = (GLOBE_RADIUS - 0.20) / dist;
        x *= s;
        y = GLOBE_CENTER.y + dy * s;
        z *= s;
      }

      snPos[i * 3 + 0] = x;
      snPos[i * 3 + 1] = y;
      snPos[i * 3 + 2] = z;
    }
    snGeo.attributes.position.needsUpdate = true;

    for (let i = 0; i < crysCount; i++) {
      const cm = crMeta[i];
      let x = crPos[i * 3 + 0];
      let y = crPos[i * 3 + 1] - cm.speed * fallScale * dt;
      let z = crPos[i * 3 + 2];
      x += Math.sin(elapsed * 0.6 + cm.phase) * 0.12 * fallScale * dt;
      const rh = Math.hypot(x, z);
      if (y < 1.62 || rh > 3.15) {
        const a = Math.random() * Math.PI * 2;
        const nr = Math.sqrt(Math.random()) * 3.89;
        x = Math.cos(a) * nr;
        z = Math.sin(a) * nr;
        y = GLOBE_CENTER.y + Math.sqrt(Math.max(0.2, (GLOBE_RADIUS - 0.35) ** 2 - nr * nr)) - 0.15;
      }
      crPos[i * 3 + 0] = x;
      crPos[i * 3 + 1] = y;
      crPos[i * 3 + 2] = z;
    }
    crGeo.attributes.position.needsUpdate = true;
  }

  function setSkySubtitle(secondLine) {
    rebuildSkyText(secondLine || 'Winter Night');
    if (active && textLaunched) textRevealT = 0.0;
  }

  return {
    setActive,
    setSkySubtitle,
    spawnFireworkBurst:show.burstAt,
    launchHeartCelebration:show.celebrate,
    shakeSnowGlobe,
    setFraming(showTitle, zoom, portrait = 0) {
      portraitSnow.value = portrait;
      groupSnow.value = showTitle ? 0 : 1;
      txtPoints.visible = showTitle;
      // Three.js PointsMaterial does not account for camera.zoom in point size.
      const size = Math.min(1, Math.max(.33,zoom));
      snowPoints.material.size = .069*size;
      crystalSnow.material.size = .115*size;
      txtPoints.material.size = .080*Math.max(size,.55);
    },
    getDebug: () => ({
      activeTime,
      auroraStrength,
      ...show.debug(),
      txtCount,
      textLaunched,
      textRevealT,
      textOpacity: txtPoints.material.opacity,
    }),
    update,
  };
}
