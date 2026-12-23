/**
 * Midnight study desk and shaded reading lamp.
 * Turned Walnut & Antique Brass Snow Globe Pedestal, Vintage Mechanical Toggle Switch,
 * Brass Winding Key, Flip Calendar (DEC 24 -> DEC 25), Alarm Clock (23:59 -> 00:00),
 * and Dual-Layer Optical Crystal Glass Dome!
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  createWalnutTextures,
  createBrushedBrassTextures,
  createSnowTextures,
  createBrassPlaqueTexture,
  createCalendarTexture,
  createClockFaceTexture,
  createPineFrondTexture,
  createBarkTexture,
  createSoftGlowSprite,
} from './textures.js';
import { createCrystalRimMaterial, injectSnowGlitter } from './shaders.js';
import { createBotanicalFrondGeometry } from './christmasTree.js';

export const GLOBE_CENTER = new THREE.Vector3(0, 4.12, 0);
export const GLOBE_RADIUS = 5.34;
export const SNOW_RADIUS = 4.55;
export const STAGE_BASE_Y = 1.44;
// Cut the glass into the brass collar, keeping the full snowfield inside it.
const glassArc=Math.acos((1.33-GLOBE_CENTER.y)/GLOBE_RADIUS);

// A single, nearly level clearing. The last few centimetres meet the brass rim.
export function snowHeightAt(x,z) {
  const radius=Math.hypot(x,z);
  const swell=.012*Math.sin(1.55*x+.8)*Math.cos(1.8*z-.35)+.006*Math.cos(2.2*x-1.7*z);
  return (.046+swell)*(1-THREE.MathUtils.smoothstep(radius,SNOW_RADIUS-.22,SNOW_RADIUS));
}

export function buildDeskAndGlobe(scene) {
  const walnutPedestal = createWalnutTextures([3, 1.5]);
  const brassTex = createBrushedBrassTextures();
  const snowTex = createSnowTextures([6, 6]);

  // MINIMALIST PURE-WHITE MATTE SCANDINAVIAN DESKTOP (User-requested pure white tabletop!)
  const matDesk = new THREE.MeshStandardMaterial({
    color: 0xf4f6fa,
    roughness: 0.56,
    metalness: 0.02,
  });

  // Minimalist Satin-White & Brushed-Silver accents for modern white lamp & alarm clock!
  const matWhiteMatte = new THREE.MeshStandardMaterial({
    color: 0xf7f9fc,
    roughness: 0.31,
    metalness: 0.024,
  });
  const matSilver = new THREE.MeshStandardMaterial({
    color: 0xdce2ea,
    roughness: 0.24,
    metalness: 0.86,
  });

  // Crystal Snow Globe Walnut Pedestal & Antique Brass Collar (Preserved UNCHANGED in style!)
  const matPedestal = new THREE.MeshPhysicalMaterial({
    clearcoat: .285, clearcoatRoughness: .26,
    emissive: 0xffbc86, emissiveMap: walnutPedestal.map, emissiveIntensity: .24,
    map: walnutPedestal.map,
    bumpMap: walnutPedestal.bumpMap,
    bumpScale: 0.022,
    roughnessMap: walnutPedestal.roughnessMap,
    roughness: 0.72,
    metalness: 0.03,
  });

  const matBrass = new THREE.MeshStandardMaterial({
    color: 0xd9ad58,
    bumpMap: brassTex.bumpMap,
    bumpScale: 0.008,
    roughnessMap: brassTex.roughnessMap,
    roughness: 0.24,
    metalness: 0.92,
  });

  const matDarkBrass = new THREE.MeshStandardMaterial({
    color: 0x8a6428,
    roughness: 0.36,
    metalness: 0.88,
  });

  // =========================================================================
  // 1. PURE-WHITE MINIMALIST STUDY DESK, WHITE MODERN LAMP & WHITE ALARM CLOCK!
  // =========================================================================
  const roomGroup = new THREE.Group();
  roomGroup.name = 'StudyRoom';
  scene.add(roomGroup);

  // Clean Pure-White Matte Tabletop (top surface at y = 0.0)
  const deskGeo = new THREE.BoxGeometry(60, 0.7, 36);
  const deskMesh = new THREE.Mesh(deskGeo, matDesk);
  deskMesh.position.set(0, -0.35, 0);
  deskMesh.receiveShadow = true;
  roomGroup.add(deskMesh);

  // Neutral wall for the overhead light and the reading lamp's warm bounce.
  const matWall = new THREE.MeshStandardMaterial({
    color: 0xd8e2ee,
    roughness: 0.90,
    metalness: 0.01,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(80, 44), matWall);
  backWall.position.set(0, 10.0, -10.5);
  backWall.receiveShadow = true;
  roomGroup.add(backWall);

  // Reading lamp at the back left, unlit while the room light is on.
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-9.60, 0, -1.45);
  lampGroup.rotation.y = 0.56;
  roomGroup.add(lampGroup);

  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.92, 0.16, 36), matWhiteMatte);
  lampBase.position.y = 0.08;
  lampBase.castShadow = true;
  lampBase.receiveShadow = true;
  lampGroup.add(lampBase);

  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 3.25, 20), matSilver);
  lampStem.position.set(-0.22, 1.70, 0);
  lampStem.rotation.z = -0.10;
  lampStem.castShadow = true;
  lampGroup.add(lampStem);

  const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 1.35, 16), matSilver);
  lampArm.position.set(0.32, 3.32, 0);
  lampArm.rotation.z = Math.PI * 0.42;
  lampGroup.add(lampArm);

  // Warm translucent light through the shade.
  const shadeCanvas=document.createElement('canvas');
  shadeCanvas.width=4;shadeCanvas.height=128;
  const ctx=shadeCanvas.getContext('2d');
  const glaze=ctx.createLinearGradient(0,0,0,128);
  for(const [offset,color] of [[0,'#927560'],[.2,'#b58a63'],[.74,'#ffcb88'],[.965,'#ffe3ac'],[1,'#ba8656']]){
    glaze.addColorStop(offset,color);
  }
  ctx.fillStyle=glaze;ctx.fillRect(0,0,4,128);
  const shadeMap=new THREE.CanvasTexture(shadeCanvas);
  shadeMap.colorSpace=THREE.SRGBColorSpace;
  const matLampShade = new THREE.MeshPhysicalMaterial({
    color: 0xfbfdff,
    emissive: 0xfff3dc,emissiveMap:shadeMap,
    emissiveIntensity: 0,
    roughness: 0.28,
    metalness: 0.02,
    clearcoat: 0.35,
    side: THREE.DoubleSide,
  });
  const shade = new THREE.Mesh(
    new THREE.SphereGeometry(0.88, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.56),
    matLampShade
  );
  shade.position.set(0.92, 2.92, 0);
  shade.rotation.z = -0.22;
  shade.castShadow = true;
  lampGroup.add(shade);

  const matLampBulb = new THREE.MeshStandardMaterial({
    color: 0xfff8ea,
    emissive: 0xffdfaa,
    emissiveIntensity: 0,
  });
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), matLampBulb);
  lampBulb.position.set(0.95, 2.84, 0);
  lampGroup.add(lampBulb);
  const halo=new THREE.SpriteMaterial({
    map:createSoftGlowSprite(), color:0xffb856, opacity:0, transparent:true,
    blending:THREE.AdditiveBlending, depthWrite:false
  });
  const haze=new THREE.Sprite(halo);
  haze.scale.set(3.9,3.5,1);
  haze.position.copy(lampBulb.position);
  lampGroup.add(haze);

  // Desk Flip Calendar (Clean matte-white minimalist stand + DEC 24 -> DEC 25!)
  const calGroup = new THREE.Group();
  calGroup.position.set(-7.07, 0, 1.65);
  calGroup.rotation.y = 0.42;
  roomGroup.add(calGroup);

  const calStand = new THREE.Mesh(new RoundedBoxGeometry(1.45, 1.68, 0.82, 3, .046), matWhiteMatte);
  calStand.position.set(0, 0.84, 0);
  calStand.rotation.x = -0.18;
  calStand.castShadow = true;
  calStand.receiveShadow = true;
  calGroup.add(calStand);

  const matCal24 = new THREE.MeshStandardMaterial({
    map: createCalendarTexture('24', 'CHRISTMAS EVE'),
    roughness: 0.58,
  });
  const matCal25 = new THREE.MeshStandardMaterial({
    map: createCalendarTexture('25', 'MERRY CHRISTMAS'),
    roughness: 0.58,
  });

  const calPage25 = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.56), matCal25);
  calPage25.position.set(0, 0.85, 0.43);
  calPage25.rotation.x = -0.18;
  calGroup.add(calPage25);

  const cal24Pivot = new THREE.Group();
  cal24Pivot.position.set(0, 1.62, 0.29);
  calGroup.add(cal24Pivot);
  const calPage24 = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.56), matCal24);
  calPage24.position.set(0, -0.77, 0.15);
  calPage24.rotation.x = -0.18;
  cal24Pivot.add(calPage24);

  // MINIMALIST WHITE SCANDINAVIAN REAL-TIME ALARM CLOCK (Synchronized live to system time!)
  const clkGroup = new THREE.Group();
  clkGroup.position.set(7.43, 0, 1.45);
  clkGroup.rotation.y = -0.46;
  roomGroup.add(clkGroup);

  const clkBody = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.50, 80), matWhiteMatte);
  clkBody.rotation.x = Math.PI / 2;
  clkBody.position.y = 0.88;
  clkBody.castShadow = true;
  clkBody.receiveShadow = true;
  clkGroup.add(clkBody);

  // Crisp satin-white minimalist bezel ring
  const clkBezel = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.048, 16, 48), matWhiteMatte);
  clkBezel.position.set(0, 0.88, 0.245);
  clkGroup.add(clkBezel);

  // Sleek minimalist matte-white top snooze button & subtle brushed-silver Nordic feet!
  const snoozeBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.10, 24), matSilver);
  snoozeBtn.position.set(0, 1.70, -0.02);
  clkGroup.add(snoozeBtn);

  for (const s of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.26, 16), matSilver);
    foot.position.set(s * 0.44, 0.13, 0);
    foot.rotation.z = s * 0.34;
    clkGroup.add(foot);
  }

  const dial = new THREE.Mesh(
    new THREE.CircleGeometry(0.70, 48),
    new THREE.MeshStandardMaterial({ map: createClockFaceTexture(), roughness: 0.30 })
  );
  dial.position.set(0, 0.88, 0.260);
  clkGroup.add(dial);

  const matHand = new THREE.MeshStandardMaterial({ color: 0x222c3c, roughness: 0.30, metalness: 0.25 });
  const hourHand = new THREE.Group();
  hourHand.position.set(0, 0.88, 0.274);
  const hourBar = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.36, 0.014), matHand);
  hourBar.position.y = 0.145;
  hourHand.add(hourBar);
  clkGroup.add(hourHand);

  const minHand = new THREE.Group();
  minHand.position.set(0, 0.88, 0.286);
  const minBar = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.50, 0.014), matHand);
  minBar.position.y = 0.21;
  minHand.add(minBar);
  clkGroup.add(minHand);

  // Longest slender crimson-coral second hand sweeping smoothly clockwise in real time!
  const secHand = new THREE.Group();
  secHand.position.set(0, 0.88, 0.298);
  const secBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.017, 0.72, 0.012),
    new THREE.MeshStandardMaterial({ color: 0xd93a49, roughness: 0.25, metalness: 0.15 })
  );
  secBar.position.y = 0.24;
  secHand.add(secBar);
  clkGroup.add(secHand);

  // Clean brushed-silver center cap pin + optical glass cover
  const clkCenterPin = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.042, 16), matSilver);
  clkCenterPin.rotation.x = Math.PI / 2;
  clkCenterPin.position.set(0, 0.88, 0.298);
  clkGroup.add(clkCenterPin);

  const clockLens=new THREE.SphereGeometry(.70,72,18,0,Math.PI*2,0,Math.PI*.5);
  clockLens.rotateX(Math.PI/2);
  clockLens.scale(1,1,.035);
  const clkGlass = new THREE.Mesh(
    clockLens,
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.069,
      roughness: 0.04,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );
  clkGlass.position.set(0, 0.88, 0.318);
  clkGroup.add(clkGlass);

  // Minimalist Pearl-White & Silver Fountain Pen resting beside the DEC 24 calendar!
  const penGroup = new THREE.Group();
  penGroup.position.set(-6.05, 0.075, 2.75);
  penGroup.rotation.y = 0.42;
  roomGroup.add(penGroup);
  const matPenWhite = new THREE.MeshPhysicalMaterial({ color: 0xf2f6fc, roughness: 0.14, clearcoat: 1.0 });
  const penBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 1.55, 16), matPenWhite);
  penBarrel.rotation.z = Math.PI / 2;
  penBarrel.castShadow = true;
  penGroup.add(penBarrel);
  const penBand = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.12, 16), matSilver);
  penBand.rotation.z = Math.PI / 2;
  penBand.position.x = 0.24;
  penGroup.add(penBand);
  const penNib = new THREE.Mesh(new THREE.ConeGeometry(0.050, 0.28, 12), matSilver);
  penNib.rotation.z = -Math.PI / 2;
  penNib.position.x = 0.90;
  penGroup.add(penNib);

  function updateRealTimeClock() {
    const now = new Date();
    const h = now.getHours() % 12;
    const m = now.getMinutes();
    const s = now.getSeconds();
    const ms = now.getMilliseconds();
    const secTotal = s + ms / 1000;
    const minTotal = m + secTotal / 60;
    const hourTotal = h + minTotal / 60;
    // Negative rotation.z = strictly CLOCKWISE when facing front (+Z) of clock dial!
    hourHand.rotation.z = -(hourTotal / 12) * Math.PI * 2;
    minHand.rotation.z = -(minTotal / 60) * Math.PI * 2;
    secHand.rotation.z = -(secTotal / 60) * Math.PI * 2;
  }
  updateRealTimeClock();

  // =========================================================================
  // 2. Soft white ceiling light with diffuse fill and a shaded reading lamp.
  // =========================================================================
  const roomFill = new THREE.HemisphereLight(0xffffff, 0xe2e7ef, .82);
  const roomKey = new THREE.DirectionalLight(0xffffff, 1.08);
  roomKey.position.set(5, 14, 8);
  roomKey.castShadow = true;
  Object.assign(roomKey.shadow.camera, {left:-14,right:14,bottom:-11,top:11,near:1,far:38});
  roomKey.shadow.camera.updateProjectionMatrix();
  roomKey.shadow.mapSize.set(1024,1024);
  roomKey.shadow.normalBias = .022;
  roomKey.shadow.bias = -.00028;
  roomKey.shadow.radius = 6;
  roomGroup.add(roomFill,roomKey);
  const deskLampLight = new THREE.SpotLight(0xffc587, 0, 17.5, 1.21, .81, 1.7);
  deskLampLight.position.copy(lampBulb.position);
  deskLampLight.position.y-=.25;
  deskLampLight.target.position.set(1.82,0,2.15);
  deskLampLight.castShadow=true;
  deskLampLight.shadow.mapSize.set(1536,1536);
  deskLampLight.shadow.camera.near=.18;
  deskLampLight.shadow.camera.far=17.5;
  deskLampLight.shadow.bias=-.00021;
  deskLampLight.shadow.normalBias=.011;
  deskLampLight.shadow.radius=3;
  lampGroup.add(deskLampLight,deskLampLight.target);

  // Approximate light scattered by the ceramic shade and reflected off the
  // pale desktop. All the bounce disappears with the same lamp dimmer.
  const lampPower={value:0};
  function setRoomLighting(power) {
    const room = 1 - THREE.MathUtils.smoothstep(power, .02, .86);
    const lamp = THREE.MathUtils.smoothstep(power, .16, .94);
    roomFill.intensity = .82 * room;
    roomKey.intensity = 1.08 * room;
    roomKey.shadow.autoUpdate = room > 0;
    deskLampLight.intensity = 17 * lamp;
    deskLampLight.shadow.autoUpdate = lamp > 0;
    lampPower.value = lamp;
    halo.opacity = .134 * lamp;
    matLampShade.emissiveIntensity = 1.78 * lamp;
    matLampBulb.emissiveIntensity = 4.2 * lamp;
    return room;
  }
  const bulbPosition=lampBulb.getWorldPosition(new THREE.Vector3());
  function lampBounce(material){
    material.onBeforeCompile=shader=>{
      shader.uniforms.uLampPower=lampPower;
      shader.uniforms.uBulbPosition={value:bulbPosition};
      shader.vertexShader='varying vec3 vRoomPos;\n'+shader.vertexShader.replace('#include <project_vertex>',
         '#include <project_vertex>\n vRoomPos=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='uniform float uLampPower; uniform vec3 uBulbPosition; varying vec3 vRoomPos;\n'+
        shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 d=vRoomPos-uBulbPosition;
          vec3 spill=vec3(.79,.408,.152)/(3.8+dot(d,d)*.59);
          float wall=1.-smoothstep(.0,1.,abs(vRoomPos.z+10.5));
          // Soft falloff towards the wall edges and the seam behind the desk.
          vec2 ceilingOffset=(vRoomPos.xy-vec2(3.,9.))*vec2(.063,.085);
          float wash=.64+.56*exp(-dot(ceilingOffset,ceilingOffset));
          wash*=.79+.21*smoothstep(0.,2.7,vRoomPos.y);
          outgoingLight*=mix(1.,wash,wall*(1.-uLampPower));
          vec2 wallOffset=d.xy*vec2(.113,.174);
          spill+=vec3(.082,.033,.010)*wall*exp(-dot(wallOffset,wallOffset));
          outgoingLight+=diffuseColor.rgb*spill*uLampPower;
          #include <opaque_fragment>`);
    };
  }
  for(const surface of [matDesk,matWall,matWhiteMatte,matSilver,matCal24,matCal25])lampBounce(surface);

  // Globe Caustic Spill Light on the Desk (lights desk, calendar & white clock warmly when switch turns ON!)
  const globeDeskSpill = new THREE.PointLight(0xffc387, 0.0, 13.4, 1.78);
  globeDeskSpill.position.set(-1.28, 1.14, 6.48);
  scene.add(globeDeskSpill);

  // Subtle moonlight accent strictly INSIDE the globe night sky when active
  const globeMoonLight = new THREE.DirectionalLight(0x74a8ff, 0.0);
  globeMoonLight.position.set(-4.5, 9.5, 4.0);
  scene.add(globeMoonLight);

  // =========================================================================
  // 3. TURNED WALNUT & ANTIQUE BRASS SNOW GLOBE PEDESTAL + MECHANICAL SWITCH
  // =========================================================================
  const globeRoot = new THREE.Group();
  globeRoot.name = 'CrystalSnowGlobe';
  scene.add(globeRoot);

  // Widen the turned parts together, leaving the switch and winding key round.
  const collarScale=SNOW_RADIUS/3.46;
  const lathePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(3.89, 0.0),
    new THREE.Vector2(3.938, 0.016),
    new THREE.Vector2(3.96, 0.05),
    new THREE.Vector2(3.96, 0.128),
    new THREE.Vector2(3.93, 0.162),
    new THREE.Vector2(3.81, 0.223),
    new THREE.Vector2(3.78, 0.24),
    new THREE.Vector2(3.732, 0.319),
    new THREE.Vector2(3.747, 0.345),
    new THREE.Vector2(3.731, 0.381),
    new THREE.Vector2(3.70, 0.45),
    new THREE.Vector2(3.60, 0.90),
    new THREE.Vector2(3.48, 1.14),
    new THREE.Vector2(3.44, 1.32),
    new THREE.Vector2(3.26, 1.40),
    new THREE.Vector2(0.0, 1.40),
  ];
  const pedestalGeo = new THREE.LatheGeometry(lathePts, 128);
  const pedestalMesh = new THREE.Mesh(pedestalGeo, matPedestal);
  pedestalMesh.castShadow = true;
  pedestalMesh.receiveShadow = true;
  globeRoot.add(pedestalMesh);

  // Broad ceiling light also occludes the diffuse bounce at each point of
  // contact. Keep the floor shadows attached to their objects as we zoom.
  const occlusion = document.createElement('canvas');
  occlusion.width = occlusion.height = 256;
  const brush = occlusion.getContext('2d');
  const shadowInk = brush.createRadialGradient(128,128,0,128,128,128);
  for (const [r,a] of [[0,1],[.57,.94],[.72,.71],[.79,.37],[.90,.07],[1,0]]) {
    shadowInk.addColorStop(r,'rgba(255,255,255,'+a+')');
  }
  brush.fillStyle = shadowInk;
  brush.fillRect(0,0,256,256);
  const contactMap = new THREE.CanvasTexture(occlusion);
  function contact(parent, width, depth, opacity, height=.005) {
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width,depth),
      new THREE.MeshBasicMaterial({map:contactMap, color:0x111829, transparent:true,
        opacity, depthWrite:false, fog:false}));
    shadow.rotation.x = -Math.PI/2;
    shadow.position.y = height;
    parent.add(shadow);
    return shadow;
  }
  contact(lampGroup,2.55,2.55,.61);
  contact(calGroup,2.53,1.51,.63);
  contact(clkGroup,2.49,1.27,.57);
  contact(penGroup,2.55,.32,.52,-.069);
  const baseShadow = contact(globeRoot,13.88,13.88,.84);

  // Brushed Antique Brass Collar Rings + 64 Delicate Beaded Filigree Pearls!
  const topBrassRing = new THREE.Mesh(new THREE.TorusGeometry(3.46, 0.10, 20, 72), matBrass);
  topBrassRing.rotation.x = Math.PI / 2;
  topBrassRing.position.y = 1.32;
  globeRoot.add(topBrassRing);

  const beadCount = 64;
  const collarBeads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.050, 10, 8), matBrass, beadCount);
  const beadDummy = new THREE.Object3D();
  for (let i = 0; i < beadCount; i++) {
    const a = (i / beadCount) * Math.PI * 2;
    beadDummy.position.set(Math.cos(a) * 3.55, 1.22, Math.sin(a) * 3.55);
    beadDummy.updateMatrix();
    collarBeads.setMatrixAt(i, beadDummy.matrix);
  }
  collarBeads.instanceMatrix.needsUpdate = true;
  globeRoot.add(collarBeads);

  const botBrassRing = new THREE.Mesh(new THREE.TorusGeometry(3.90, 0.058, 16, 72), matBrass);
  botBrassRing.rotation.x = Math.PI / 2;
  botBrassRing.position.y = 0.17;
  globeRoot.add(botBrassRing);

  // Curved Engraved Brass Plaque on front of pedestal (supports live recipient customization)
  const plaqueGeo = new THREE.CylinderGeometry(3.648, 3.755, 0.52, 48, 1, true, -0.34, 0.68);
  let plaquePlate = createBrassPlaqueTexture('2026.12.25', 'WINTER SNOW GLOBE');
  plaquePlate.anisotropy = 8;
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaquePlate, emissiveMap: plaquePlate, emissive: 0xffd388, emissiveIntensity: .17,
    bumpMap: plaquePlate, bumpScale: .0014,
    roughness: 0.36,
    metalness: 0.54,
  });
  function setPlaqueText(dateText, subtitleText) {
    const next = createBrassPlaqueTexture(dateText || '2026.12.25', subtitleText || 'WINTER SNOW GLOBE');
    next.anisotropy = 8;
    const prev = plaquePlate;
    plaquePlate = next;
    plaqueMat.map = next;
    plaqueMat.emissiveMap = next;
    plaqueMat.bumpMap = next;
    plaqueMat.needsUpdate = true;
    prev.dispose();
  }
  const plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
  plaqueMesh.position.y = 0.66;
  globeRoot.add(plaqueMesh);
  for(const part of [pedestalMesh,collarBeads,plaqueMesh]) part.scale.set(collarScale,1,collarScale);
  for(const ring of [topBrassRing,botBrassRing]) ring.scale.set(collarScale,collarScale,1);

  // ---- INTERACTIVE MECHANICAL BRASS TOGGLE SWITCH (Front-Right of Pedestal!) ----
  const switchAngle = 0.66;
  const switchMount = new THREE.Group();
  switchMount.position.set(Math.sin(switchAngle) * 3.68 * collarScale, 0.68, Math.cos(switchAngle) * 3.68 * collarScale);
  switchMount.rotation.order = 'YXZ';
  switchMount.rotation.y = switchAngle;
  switchMount.rotation.x = -0.195;
  globeRoot.add(switchMount);

  const swPlate = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.56, 0.10, 2, .032), matBrass);
  swPlate.castShadow = true;
  swPlate.userData = { interactType: 'powerSwitch', label: '拨动黄铜开关 · 点亮水晶球' };
  switchMount.add(swPlate);

  const trim = new THREE.Mesh(new THREE.TorusGeometry(.192, .018, 9, 48),matDarkBrass);
  trim.position.z=.074; switchMount.add(trim);
  const screwGeo = new THREE.SphereGeometry(.026, 12, 8);
  for (const side of [-1,1]) for (const edge of [-1,1]) {
    const screw = new THREE.Mesh(screwGeo,matDarkBrass);
    screw.position.set(side*.302, edge*.205, .053);switchMount.add(screw);
  }
  // Brass bezel collar & 4 tiny corner rivets
  const swCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.14, 20), matDarkBrass);
  swCollar.rotation.x = Math.PI / 2;
  swCollar.position.z = 0.06;
  swCollar.userData = { interactType: 'powerSwitch' };
  switchMount.add(swCollar);

  // Articulated Brass Toggle Lever (tilts DOWN = OFF -> flips UP = ON!)
  const switchLeverPivot = new THREE.Group();
  switchLeverPivot.position.set(0, 0, 0.09);
  switchLeverPivot.rotation.x = 0.52; // OFF (tilted down)
  switchMount.add(switchLeverPivot);

  const swRod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.36, 14), matBrass);
  swRod.rotation.x = Math.PI / 2;
  swRod.position.z = 0.16;
  swRod.userData = { interactType: 'powerSwitch' };
  switchLeverPivot.add(swRod);

  const swTip = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 14), matBrass);
  swTip.position.z = 0.34;
  swTip.userData = { interactType: 'powerSwitch' };
  switchLeverPivot.add(swTip);

  // The indicator is dark until the switch closes.
  const swGemMat = new THREE.MeshStandardMaterial({
    color: 0xffd27a,
    emissive: 0xff9e30,
    emissiveIntensity: 0,
    roughness: 0.15,
  });
  const swGem = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), swGemMat);
  swGem.position.set(0, 0.18, 0.07);
  swGem.userData = { interactType: 'powerSwitch' };
  switchMount.add(swGem);

  // Invisible generous click hitbox around the brass switch so clicking feels effortless!
  const swHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.95, 0.75),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  swHitbox.position.set(0, 0, 0.2);
  swHitbox.userData = { interactType: 'powerSwitch' };
  switchMount.add(swHitbox);

  // Vintage Brass Music-Box Winding Key on Right Side (turns gently while globe rotates!)
  const windingKey = new THREE.Group();
  windingKey.position.set(3.66*collarScale, 0.66, 0);
  globeRoot.add(windingKey);
  const keyShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 14), matBrass);
  keyShaft.rotation.z = Math.PI / 2;
  keyShaft.position.x = 0.18;
  windingKey.add(keyShaft);
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.045, 12, 24), matBrass);
    wing.position.set(0.45, s * 0.21, 0);
    wing.rotation.y = Math.PI / 2;
    windingKey.add(wing);
  }

  // =========================================================================
  // 4. ROTATABLE MICRO-WORLD STAGE & LEVEL SNOWFIELD INSIDE GLOBE
  // =========================================================================
  const microStage = new THREE.Group();
  microStage.name = 'MicroWorldStage';
  microStage.position.set(0, STAGE_BASE_Y, 0);
  globeRoot.add(microStage);

  // Square-to-disc map, including the full snowfield under the guests.
  const snowDisc = new THREE.PlaneGeometry(2,2,160,160);
  snowDisc.rotateX(-Math.PI / 2);
  const sPos = snowDisc.attributes.position;
  for (let i=0; i<sPos.count; i++) {
    const nx=sPos.getX(i),nz=sPos.getZ(i);
    const cx=nx*Math.sqrt(1-.5*nz*nz)*SNOW_RADIUS;
    const cz=nz*Math.sqrt(1-.5*nx*nx)*SNOW_RADIUS;
    const cy = snowHeightAt(cx, cz);
    sPos.setXYZ(i, cx, cy, cz);
  }
  snowDisc.computeVertexNormals();

  const matSnow = injectSnowGlitter(
    new THREE.MeshStandardMaterial({
      color: 0xeef4ff,
      bumpMap: snowTex.bumpMap,
      bumpScale: 0.045,
      roughnessMap: snowTex.roughnessMap,
      roughness: 0.72,
      metalness: 0.02,
    }),
    { intensity: 0.74, density: 180.0 }
  );

  const snowFloor = new THREE.Mesh(snowDisc, matSnow);
  snowFloor.receiveShadow = true;
  snowFloor.userData = { interactType: 'snowGround' };
  microStage.add(snowFloor);

  // Inner dark velvety starry dome backdrop
  const innerSkyMat = new THREE.MeshBasicMaterial({
    color: 0x050a18,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const innerSkyDome = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_RADIUS - 0.05, 48, 32,0,2*Math.PI,0,glassArc),
    innerSkyMat
  );
  innerSkyDome.position.copy(GLOBE_CENTER);
  globeRoot.add(innerSkyDome);

  // ---- REAL BOTANICAL BACKGROUND SPRUCE PINES INSIDE SNOW GLOBE (ZERO BLOCKY CONES!) ----
  const bgFrondTex = createPineFrondTexture();
  const bgFrondGeo = createBotanicalFrondGeometry();
  const bgBark = createBarkTexture([1, 2]);
  const matBgBark = new THREE.MeshStandardMaterial({
    map: bgBark.map,
    bumpMap: bgBark.bumpMap,
    bumpScale: 0.03,
    roughness: 0.94,
  });
  const matBgFrond = new THREE.MeshStandardMaterial({
    map: bgFrondTex,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.82,
  });

  // Understorey at the foot of the central fir, inside the guest paths.
  const bgPineCoords = [
    [-1.55,-.74,.68],[-.76,-1.57,.84],[.16,-1.65,.67],[1.31,-1.14,.77],[1.71,-.38,.56],
  ];

  // A smooth painted falloff at the snowline grounds the trunk clusters.
  // Use vertex colours on the mound itself. No extra decal or draw call.
  const shadow = new THREE.Color(), shades = [];
  for(let i=0;i<sPos.count;i++){
    const x=sPos.getX(i),z=sPos.getZ(i);
    let density=.83*Math.exp(-(x*x+z*z)/2.65);
    for(const [bx,bz,size] of bgPineCoords){
      density+=.55*Math.exp(-((x-bx)**2+(z-bz)**2)/(.215*size*size));
    }
    const rim=THREE.MathUtils.smoothstep(Math.hypot(x,z),SNOW_RADIUS-.37,SNOW_RADIUS);
    shadow.setRGB(1-.75*density-.008*rim,1-.63*density-.006*rim,1-.44*density-.002*rim);
    shades.push(shadow.r,shadow.g,shadow.b)
  }
  snowDisc.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
  snowFloor.material=matSnow.clone();
  snowFloor.material.vertexColors=true;
  snowFloor.material.onBeforeCompile=matSnow.onBeforeCompile;
  snowFloor.material.customProgramCacheKey=matSnow.customProgramCacheKey;

  // Collect fronds for all 5 inner background pines into 1 fast InstancedMesh!
  const bgFrondMats = [];
  const bgDummy = new THREE.Object3D();
  for (let pIdx = 0; pIdx < bgPineCoords.length; pIdx++) {
    const [px, pz, sc] = bgPineCoords[pIdx];
    const py = snowHeightAt(px, pz) - 0.04;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * sc, 0.07 * sc, 1.45 * sc, 10), matBgBark);
    trunk.position.set(px, py + 0.70 * sc, pz);
    trunk.castShadow = true;
    microStage.add(trunk);

    const tiers = 7;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1);
      const y = py + (0.28 + frac * 1.45) * sc;
      const boughs = Math.max(4, Math.round(9 - frac * 5));
      for (let b = 0; b < boughs; b++) {
        const ang = (b / boughs) * Math.PI * 2 + t * 0.72 + pIdx * 1.1;
        const fScale = (0.85 - frac * 0.55) * sc * 1.15;
        bgDummy.position.set(px + Math.cos(ang) * 0.05, y, pz + Math.sin(ang) * 0.05);
        bgDummy.rotation.set(0.28 + frac * 0.15, -ang + Math.PI * 0.5, 0, 'YXZ');
        bgDummy.scale.setScalar(fScale);
        bgDummy.updateMatrix();
        bgFrondMats.push(bgDummy.matrix.clone());
      }
    }
  }
  const bgPineInst = new THREE.InstancedMesh(bgFrondGeo, matBgFrond, bgFrondMats.length);
  bgPineInst.castShadow = true;
  bgPineInst.receiveShadow = true;
  for (let i = 0; i < bgFrondMats.length; i++) bgPineInst.setMatrixAt(i, bgFrondMats[i]);
  bgPineInst.instanceMatrix.needsUpdate = true;
  microStage.add(bgPineInst);

  // =========================================================================
  // 4B. EXPANDING BOUNDLESS WINTER SNOWFIELD & PINE FOREST (Blooms when zooming INSIDE!)
  //     Smoothly dissolves outward from globe rim (r = 2.7 -> 34m) as glass dome fades away;
  //     recedes smoothly back into crystal globe as user zooms back out to the walnut desk!
  // =========================================================================
  const expandedWorldGroup = new THREE.Group();
  expandedWorldGroup.name = 'ExpandedInfiniteSnowForest';
  expandedWorldGroup.position.set(0, STAGE_BASE_Y, 0);
  expandedWorldGroup.visible = false;
  globeRoot.add(expandedWorldGroup);

  // Continue the snowfield outside the glass with matching heights at the join.
  const segR = 72;
  const segA = 140;
  const outerPos = [];
  const outerUv = [];
  const outerIdx = [];
  const outerShades=[];
  for (let ir = 0; ir <= segR; ir++) {
    const u = ir / segR;
    const r = SNOW_RADIUS-.04 + Math.pow(u,1.55)*(19.04-SNOW_RADIUS);
    for (let ia = 0; ia <= segA; ia++) {
      const a = (ia / segA) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const innerEdgeH = -.002;
      const blend = Math.min(1.0, Math.max(0.0, (r - SNOW_RADIUS) / 2.4));
      const rollingHills =
        0.22 * Math.sin(x * 0.22 + 0.5) * Math.cos(z * 0.20 - 0.4) +
        0.38 * Math.sin(r * 0.28 + a * 3.0) * blend +
        Math.pow(Math.max(0, (r - 10.5) / 8.5), 1.8) * 1.9;
      const y = innerEdgeH * (1 - blend) + (rollingHills - 0.04) * blend;
      outerPos.push(x, y, z);
      outerUv.push(x * 0.35, z * 0.35);
      // Slow variations in moonlit snow, dissolving at the edge of the clearing.
      const swirl=.52+.22*Math.sin(x*.87+Math.cos(z))+.23*Math.cos(z*1.37+x*.49);
      const wash=THREE.MathUtils.smoothstep(r,4.57,9.1)*swirl;
      outerShades.push(1-.22*wash,1-.14*wash,1-.06*wash);
    }
  }
  for (let ir = 0; ir < segR; ir++) {
    for (let ia = 0; ia < segA; ia++) {
      const a = ir * (segA + 1) + ia;
      const b = a + 1;
      const c = a + (segA + 1);
      const d = c + 1;
      outerIdx.push(a, b, c, b, d, c);
    }
  }
  const outerSnowGeo = new THREE.BufferGeometry();
  outerSnowGeo.setAttribute('position', new THREE.Float32BufferAttribute(outerPos, 3));
  outerSnowGeo.setAttribute('uv', new THREE.Float32BufferAttribute(outerUv, 2));
  outerSnowGeo.setAttribute('color',new THREE.Float32BufferAttribute(outerShades,3));
  outerSnowGeo.setIndex(outerIdx);
  outerSnowGeo.computeVertexNormals();

  // Radial-expand custom shader uniform injected into outer snow material so snowfield literally ripples outward!
  const outerExpandUniform = { value: 0.0 };
  const matOuterSnow = new THREE.MeshStandardMaterial({
    vertexColors:true,
    color: 0xeef4ff,
    bumpMap: snowTex.bumpMap,
    bumpScale: 0.045,
    roughnessMap:snowTex.roughnessMap,
    roughness: 0.72,
    metalness: 0.02,
    transparent: true,
    opacity: 0.0,
    depthWrite: true,
  });
  matOuterSnow.onBeforeCompile = (shader) => {
    shader.uniforms.uExpand = outerExpandUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vOuterDist;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOuterDist = length(position.xz);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uExpand;\nvarying float vOuterDist;')
      .replace(
        '#include <dithering_fragment>',
        `{
          float maxR = mix(4.5,19.,uExpand);
          float radialMask = 1.0 - smoothstep(maxR - 5.0, maxR, vOuterDist);
          float horizonFade = 1.0 - smoothstep(22.0, 41.5, vOuterDist);
          gl_FragColor.a *= radialMask * horizonFade * smoothstep(0.0, 0.25, uExpand);
          if (gl_FragColor.a < 0.015) discard;
        }
        #include <dithering_fragment>`
      );
  };
  matOuterSnow.customProgramCacheKey = () => 'outer_expanding_snow_v1';

  const outerSnowMesh = new THREE.Mesh(outerSnowGeo, matOuterSnow);
  outerSnowMesh.receiveShadow = true;
  outerSnowMesh.userData = { interactType: 'snowGround' };
  expandedWorldGroup.add(outerSnowMesh);

  // Distant Scenic Botanical Snow-Dusted Forest Pines ringing the expansive snowy valley!
  const outerTreeFrondMats = [];
  const outerTreeTrunkMats = [];
  const snowPatches = [];
  const forestCount = 41;
  for (let i = 0; i < forestCount; i++) {
    // Deterministic pseudo-random ring around the valley (r = 5.4 .. 21.5m), leaving cozy breathing room in center!
    const a = (i / forestCount) * Math.PI * 2 + Math.sin(i * 12.7) * 0.28;
    const rad = 10.85 + ((i * 7) % 13) * .57 + Math.cos(i * 4.3) * .28;
    const tx = Math.cos(a) * rad;
    const tz = Math.sin(a) * rad;
    const sc = 1.15 + ((i * 5) % 7) * 0.22;
    const sample=outerSnowGeo.attributes.position,paint=outerSnowGeo.attributes.color;
    for(let v=0;v<sample.count;v++){
      const d2=(sample.getX(v)-tx)**2+(sample.getZ(v)-tz)**2;
      if(d2>8*sc*sc)continue;
      const shade=.54*Math.exp(-d2/(.95*sc*sc));
      paint.setXYZ(v,paint.getX(v)*(1-shade),paint.getY(v)*(1-shade*.92),paint.getZ(v)*(1-shade*.78));
    }
    // Keep roots at the height of the actual rolling terrain.
    const ty =
      0.22 * Math.sin(tx * 0.22 + 0.5) * Math.cos(tz * 0.20 - 0.4) +
      0.38 * Math.sin(rad * 0.28 + a * 3.0) +
      Math.pow(Math.max(0, (rad - 10.5) / 8.5), 1.8) * 1.9 - .12;

    bgDummy.position.set(tx, ty + 1.25 * sc, tz);
    bgDummy.rotation.set(0, a, 0);
    bgDummy.scale.set(sc, sc, sc);
    bgDummy.updateMatrix();
    outerTreeTrunkMats.push(bgDummy.matrix.clone());

    const tiers = 11;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1);
      const fy = ty + (0.45 + frac * 2.25) * sc;
      const boughs = Math.max(4, Math.round(11 - frac * 6));
      for (let b = 0; b < boughs; b++) {
        const ba = (b / boughs) * Math.PI * 2 + t * 0.85 + i;
        const fs = (1.16 - frac * 0.92) * sc * (1.86 + .17*Math.sin(ba*3));
        bgDummy.position.set(tx, fy+.036*sc*Math.sin(ba*5), tz);
        bgDummy.rotation.set(0.23 - frac * 0.34, -ba + Math.PI * 0.5, 0, 'YXZ');
        bgDummy.scale.setScalar(fs);
        bgDummy.updateMatrix();
        outerTreeFrondMats.push(bgDummy.matrix.clone());
        if ((i+b+t)%3 === 1 || t === tiers-1) {
          bgDummy.translateZ(fs*.218);
          bgDummy.position.y += .026*fs;
          bgDummy.rotateX(.17);
          bgDummy.scale.set(.067*fs,.024*fs,.127*fs);
          bgDummy.updateMatrix();
          snowPatches.push(bgDummy.matrix.clone());
        }
      }
    }
  }

  const matOuterFrond = new THREE.MeshStandardMaterial({
    map: bgFrondTex,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.84,
    transparent: true,
    opacity: 0.0,
  });
  const matOuterTrunk = new THREE.MeshStandardMaterial({
    map: bgBark.map,
    roughness: 0.94,
    transparent: true,
    opacity: 0.0,
  });

  const outerForestTrunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.05, 0.11, 2.6, 8),
    matOuterTrunk,
    outerTreeTrunkMats.length
  );
  for (let i = 0; i < outerTreeTrunkMats.length; i++) outerForestTrunks.setMatrixAt(i, outerTreeTrunkMats[i]);
  outerForestTrunks.instanceMatrix.needsUpdate = true;
  expandedWorldGroup.add(outerForestTrunks);

  const outerForestFronds = new THREE.InstancedMesh(bgFrondGeo, matOuterFrond, outerTreeFrondMats.length);
  for (let i = 0; i < outerTreeFrondMats.length; i++) outerForestFronds.setMatrixAt(i, outerTreeFrondMats[i]);
  outerForestFronds.instanceMatrix.needsUpdate = true;
  expandedWorldGroup.add(outerForestFronds);

  const frost = new THREE.MeshStandardMaterial({
    color: 0xbad7ff, emissive: 0x274466, roughness:.97, transparent:true, opacity:0
  });
  const frostLayers = new THREE.InstancedMesh(new THREE.SphereGeometry(1,9,6),frost,snowPatches.length);
  snowPatches.forEach((m,i)=>frostLayers.setMatrixAt(i,m));
  expandedWorldGroup.add(frostLayers);

  // Vast Deep Starry Night Sky Dome (R = 46m, 850 shimmering winter stars surrounding the expanded snowy valley!)
  const starCount = 850;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.08 + Math.random() * 0.92); // upper sky hemisphere
    const sr = 38.0 + Math.random() * 8.0;
    starPos[i * 3 + 0] = sr * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = sr * Math.cos(phi);
    starPos[i * 3 + 2] = sr * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const outerStarsMat = new THREE.PointsMaterial({
    color: 0xeef5ff,
    size: 0.24,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const outerStars = new THREE.Points(starGeo, outerStarsMat);
  expandedWorldGroup.add(outerStars);

  // Subtle moonlight filling the expanded outer snowfield so distant trees & snow hills shimmer magically!
  const outerValleyLight = new THREE.HemisphereLight(0x5278b8, 0x162238, 0.0);
  scene.add(outerValleyLight);

  function setWorldExpand(t) {
    const v = THREE.MathUtils.clamp(t, 0, 1);
    outerExpandUniform.value = v;
    expandedWorldGroup.visible = v > 0.015;
    matOuterSnow.opacity = v;
    matOuterFrond.opacity = THREE.MathUtils.smoothstep(v, 0.18, 0.92);
    frost.opacity = matOuterFrond.opacity;
    matOuterTrunk.opacity = THREE.MathUtils.smoothstep(v, 0.18, 0.92);
    outerStarsMat.opacity = THREE.MathUtils.smoothstep(v, 0.15, 0.85) * 0.88;
    outerValleyLight.intensity = v * 0.65;
    // Gently hide the walnut desk & study room props once deep inside the boundless snowy forest!
    roomGroup.visible = v < 0.72;
    pedestalMesh.visible = v < 0.72;
    baseShadow.visible = v < 0.72;
    topBrassRing.visible = v < 0.72;
    collarBeads.visible = v < 0.72;
    botBrassRing.visible = v < 0.72;
    plaqueMesh.visible = v < 0.72;
    switchMount.visible = v < 0.72;
    windingKey.visible = v < 0.72;
  }

  // =========================================================================
  // 5. DUAL-LAYER OPTICAL CRYSTAL GLASS DOME (Physical Refraction + Dispersion Rim!)
  // =========================================================================
  const glassGeo = new THREE.SphereGeometry(GLOBE_RADIUS,120,80,0,2*Math.PI,0,glassArc);

  // Layer 1: Razor-Clear Optical Crystal Glass (IOR 1.45, clean refraction, ZERO milky haze!)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf9fcff,
    roughness: 0.0035,
    metalness: 0.0,
    transmission: 0.968,
    ior: 1.42,
    thickness: 0.022,
    transparent: true,
    opacity: 0.96,
    envMapIntensity: 1.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    depthWrite: false,
  });
  const glassInner = new THREE.Mesh(glassGeo, glassMat);
  glassInner.position.copy(GLOBE_CENTER);
  glassInner.renderOrder = 10;
  globeRoot.add(glassInner);

  // Layer 2: Grazing-Angle Fresnel Rainbow Dispersion + Frosty Base Rim Shader!
  const crystalRimMat = createCrystalRimMaterial();
  const glassRim = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_RADIUS+.015,120,80,0,2*Math.PI,0,glassArc),
    crystalRimMat
  );
  glassRim.position.copy(GLOBE_CENTER);
  glassRim.renderOrder = 11;
  globeRoot.add(glassRim);

  // Subtle ambient warm glow inside base floor when switch is ON (balanced HDR!)
  const stageWarmGlow = new THREE.PointLight(0xffb454, 0.0, 6.2, 2.0);
  stageWarmGlow.position.set(0, 2.1, 0.4);
  microStage.add(stageWarmGlow);

  return {
    roomGroup,
    globeRoot,
    microStage,
    matSnow,
    matBrass,
    matPedestal,
    switchLeverPivot,
    swGemMat,
    windingKey,
    glassInner,
    glassMat,
    glassRim,
    crystalRimMat,
    innerSkyMat,
    cal24Pivot,
    hourHand,
    minHand,
    secHand,
    updateRealTimeClock,
    setWorldExpand,
    setRoomLighting,
    setPlaqueText,
    lights: {
      roomKey,roomFill,
      deskLampLight,
      lampPower,halo,bulbPosition,
      matLampShade,
      matLampBulb,
      globeDeskSpill,
      globeMoonLight,
      stageWarmGlow,
    },
  };
}
