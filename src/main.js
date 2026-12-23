/** Interactive 3D Christmas Snow Globe (Three.js + WebGL 2). */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { createStudioRoomEnvMap, createSoftGlowSprite } from './textures.js';
import { AnamorphicCinemaShader, EdgeSmoothingShader } from './shaders.js';
import { buildDeskAndGlobe, GLOBE_CENTER, GLOBE_RADIUS, snowHeightAt } from './deskAndGlobe.js';
import { buildChristmasTree } from './christmasTree.js';
import { buildChristmasMailbox } from './mailbox.js';
import { buildSantaAndParachutes } from './santaAndParachutes.js';
import { buildFireworksAndSnow } from './fireworksAndSkyText.js';
import { SpatialChristmasAudio } from './audio.js';
import { GIFT_CONFIG, formatPlaqueName } from './config.js';
import { bindGift } from './gift.js';

// =========================================================================
// 1. RENDERER, HDR COMPOSER & ANAMORPHIC CINEMA PIPELINE
// =========================================================================
const canvas = document.getElementById('webgl-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb5bfca);
scene.fog = new THREE.FogExp2(0xd6dce4, 0.012);

const envRoom = createStudioRoomEnvMap(renderer, { nightMode: false });
const envNight = createStudioRoomEnvMap(renderer, { nightMode: true });
scene.environment = envRoom;

const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.12, 180);
const MACRO_CAM_POS = new THREE.Vector3(0.5, 10.0, 18.8);
const MACRO_TARGET = new THREE.Vector3(0, 3.76, 0);
const MICRO_CAM_POS = new THREE.Vector3(0, 7.96, 9.15);
const MICRO_TARGET = new THREE.Vector3(0, 3.48, 0.14);

camera.position.copy(MACRO_CAM_POS);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(MACRO_TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = true;
controls.screenSpacePanning = true;
controls.panSpeed = 1.2;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minPolarAngle = 0.10;
// Zoom into micro-world is unlocked after the brass switch is turned ON.
controls.minDistance = 12.4;
controls.maxDistance = 21.7;
controls.update();

function sceneDensity(w, h) {
  return Math.max(1, Math.min(Math.max(1.52, window.devicePixelRatio || 1), 2, Math.sqrt(2790000 / (w * h))));
}
const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
  type: THREE.HalfFloatType,
  samples: 0,
});
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(sceneDensity(innerWidth, innerHeight));
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.18,
  0.38,
  1.14
);
composer.addPass(bloomPass);

const anamorphicPass = new ShaderPass(AnamorphicCinemaShader);
anamorphicPass.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
anamorphicPass.uniforms.uFlareThreshold.value = 0.88;
anamorphicPass.uniforms.uFlareIntensity.value = 0.12;
composer.addPass(anamorphicPass);

composer.addPass(new OutputPass());
const fxaa = new ShaderPass(EdgeSmoothingShader);
fxaa.uniforms.resolution.value.set(1 / rt.width, 1 / rt.height);
composer.addPass(fxaa);

// =========================================================================
// 2. BUILD COMPLETE PROCEDURAL 3D SNOW GLOBE WORLD
// =========================================================================
const deskGlobe = buildDeskAndGlobe(scene);
const { microStage, globeRoot, matSnow, matBrass } = deskGlobe;

const tree = buildChristmasTree(microStage, matSnow, matBrass);
const mailbox = buildChristmasMailbox(microStage, matSnow, matBrass);
const santaSystem = buildSantaAndParachutes(microStage, matBrass, tree.root.position.z);
const fxSystem = buildFireworksAndSnow(globeRoot, camera);
const audio = new SpatialChristmasAudio();

const castKey = new THREE.PointLight(0xfff1dd, 0, 7.5, 1.7);
castKey.position.set(0.42, 5.36, 3.9);
globeRoot.add(castKey);
const fillLight = new THREE.PointLight(0xfff2e9, 0, 3.3, 1.65);
scene.add(fillLight);
const fillOffset = new THREE.Vector3();

const shadowTexture = createSoftGlowSprite();
function groundShadow(x, z, width, depth, opacity = 0.58) {
  const geometry = new THREE.PlaneGeometry(width, depth, 12, 10);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    positions.setY(i, snowHeightAt(x + positions.getX(i), z + positions.getZ(i)) + 0.006);
  }
  const shadow = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      color: 0x192c46,
      transparent: true,
      opacity,
      depthWrite: false,
    })
  );
  shadow.position.set(x, 0, z);
  microStage.add(shadow);
  return shadow;
}

groundShadow(mailbox.root.position.x, mailbox.root.position.z, 0.56, 0.46);
for (const box of santaSystem.giftBoxes) {
  box.shadow = groundShadow(box.landPos.x, box.landPos.z, 0.80, 0.72, 0.51);
  box.shadow.visible = false;
}

// =========================================================================
// 3. APPLICATION STATE & CAMERA HELPERS
// =========================================================================
let powerOn = false;
let powerLerp = 0.0;
let stageSpin = false;
let autoSpinOnDesk = true;
let alignAngle = null;

function setSpinning(on) {
  stageSpin = powerOn && !!on;
  alignAngle = null;
  btnSpin.classList.toggle('active', stageSpin);
  btnSpin.setAttribute('aria-pressed', String(stageSpin));
  btnSpin.textContent = stageSpin ? '暂停旋转' : '开始旋转';
}

function alignStage(goal, duration = 0) {
  setSpinning(false);
  const delta = microStage.rotation.y - goal;
  if (!duration) microStage.rotation.y = goal;
  else alignAngle = { goal, angle: Math.atan2(Math.sin(delta), Math.cos(delta)), t: 0, duration };
}
function faceFront(duration = 0) {
  alignStage(0, duration);
}

let isInsideMicro = false;
let worldExpandLerp = 0.0;
let panMode = false;
let starTapped = false;
let mailboxUnlocked = false;
let letterTimer = null;
let midnightFlipped = false;
let midnightT = 0;

let camTween = null;
let currentFocusName = null;

function tweenCameraTo(destPos, destTarget, duration = 1.25) {
  camTween = {
    startPos: camera.position.clone(),
    startTarget: controls.target.clone(),
    endPos: destPos.clone(),
    endTarget: destTarget.clone(),
    t: 0,
    dur: duration,
  };
}

function focusOnObject(obj3D, {
  targetOffset = new THREE.Vector3(0, 0.25, 0),
  distance = 1.15,
  height = 0.58,
  useLocalForward = false,
  pauseStageSpin = true,
  duration = 0.98,
  focusName = 'item',
} = {}) {
  if (pauseStageSpin) setSpinning(false);
  scene.updateMatrixWorld(true);
  const worldPos = new THREE.Vector3();
  obj3D.getWorldPosition(worldPos);
  globeRoot.worldToLocal(worldPos);
  const destTarget = worldPos.clone().add(targetOffset);

  let viewDir;
  if (useLocalForward) {
    const q = new THREE.Quaternion();
    obj3D.getWorldQuaternion(q);
    viewDir = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    viewDir.y = 0;
    if (viewDir.lengthSq() < 0.001) viewDir.set(0, 0, 1);
    viewDir.normalize();
  } else {
    viewDir = new THREE.Vector3(worldPos.x, 0, worldPos.z);
    if (viewDir.lengthSq() < 0.01) viewDir.set(0, 0, 1);
    viewDir.normalize();
  }

  const destPos = destTarget.clone().addScaledVector(viewDir, distance);
  destPos.y = destTarget.y + height;
  currentFocusName = focusName;
  tweenCameraTo(destPos, destTarget, duration);
}

controls.addEventListener('start', () => {
  camTween = null;
  if (currentFocusName === 'delivery') currentFocusName = null;
});

const heldKeys = new Set();
window.addEventListener('keydown', (e) => {
  audio.ensureRunning();
  if (letterBackdrop.inert) heldKeys.add(e.code);
});
window.addEventListener('keyup', (e) => heldKeys.delete(e.code));
window.addEventListener('pointerdown', () => audio.ensureRunning(), { passive: true });
window.addEventListener('touchend', () => audio.ensureRunning(), { passive: true });
window.addEventListener('click', () => audio.ensureRunning(), { passive: true });

// UI DOM References
const uiBrandHeading = document.getElementById('brand-heading');
const uiSubtitle = document.getElementById('subtitle-status');
const uiSwitchHint = document.getElementById('switch-hint');
const uiQuestPill = document.getElementById('quest-pill');
const uiQuestText = document.getElementById('quest-text');
const uiHoverTip = document.getElementById('hover-tip');
const uiToast = document.getElementById('gift-toast');
const uiGtSub = document.getElementById('gt-sub');
const uiGtTitle = document.getElementById('gt-title');
const uiGtNote = document.getElementById('gt-note');

const btnSwitch = document.getElementById('btn-switch');
const btnDive = document.getElementById('btn-dive');
const btnPanMode = document.getElementById('btn-panmode');
const btnSpin = document.getElementById('btn-spin');
const btnAudio = document.getElementById('btn-audio');

const letterBackdrop = document.getElementById('letter-backdrop');
const envelopeStage = document.getElementById('envelope-stage');
const envelopeTo = document.getElementById('envelope-to');
const envelopeSub = document.getElementById('envelope-sub');
const letterMessage = document.getElementById('letter-message');
const letterAddress = document.getElementById('letter-address');
const letterPaper = document.getElementById('letter-paper');
const letterClose = document.getElementById('letter-close');
const letterCard = envelopeStage.querySelector('.envelope-card');

let recipientName = '';
function displayGift(gift) {
  recipientName = gift.recipientName;
  const heading = recipientName ? `Merry Christmas, ${recipientName}` : 'Merry Christmas';
  uiBrandHeading.textContent = heading;
  document.title = `${heading} — 3D 冰雪圣诞水晶球`;

  const plaqueLabel = recipientName ? `FOR ${formatPlaqueName(recipientName)}` : GIFT_CONFIG.defaultPlaqueSubtitle;
  deskGlobe.setPlaqueText(GIFT_CONFIG.dateLabel, plaqueLabel);
  mailbox.setRecipientName(recipientName, recipientName ? formatPlaqueName(recipientName) : 'NORTH POLE');
  fxSystem.setSkySubtitle(recipientName || GIFT_CONFIG.defaultSkySubtitle);

  const greeting = recipientName || GIFT_CONFIG.defaultLetterGreeting;
  envelopeTo.textContent = `To: ${greeting}`;
  if (GIFT_CONFIG.envelopeSubtitle) envelopeSub.textContent = GIFT_CONFIG.envelopeSubtitle;
  const cjk = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
  const hasCJK = cjk.test(greeting);
  letterAddress.classList.toggle('cjk', hasCJK);
  letterAddress.textContent = hasCJK ? `${greeting}：` : `${greeting},`;

  const lines = gift.letterLines;
  letterMessage.lang = lines.some(line => cjk.test(line)) ? 'zh-CN' : 'en';
  letterMessage.classList.toggle('long', lines.length > 6 || lines.join('').length > 95);
  for (const old of letterMessage.querySelectorAll('.line')) old.remove();
  const flourish = letterMessage.querySelector('.letter-flourish');
  const content = document.createDocumentFragment();
  for (const line of lines) {
    const span = document.createElement('span');
    span.className = 'line' + (cjk.test(line) ? ' cjk' : '');
    span.textContent = line;
    content.appendChild(span);
  }
  letterMessage.insertBefore(content, flourish);
}
bindGift(displayGift, (title, message) => showToast('Christmas', title, message));

const bars = document.querySelectorAll('.top-bar, .dock');
function setLetterVisible(open) {
  letterBackdrop.inert = !open;
  for (const bar of bars) bar.inert = open;
  letterBackdrop.classList.toggle('open', open);
  if (open) {
    heldKeys.clear();
    letterCard.focus({ preventScroll: true });
  } else {
    mailbox.closeEnvelope();
    letterCard.blur();
    letterClose.blur();
  }
}

let toastTimer = null;
function showToast(sub, title, note, ms = 6400) {
  uiGtSub.textContent = sub;
  uiGtTitle.textContent = title;
  uiGtNote.textContent = note;
  uiToast.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => uiToast.classList.remove('show'), ms);
}
canvas.addEventListener('pointerdown', () => uiToast.classList.remove('show'));

function pendingSteps() {
  if (mailboxUnlocked) return [];
  return [santaSystem.getDroppedCount() ? '等六个礼盒落地' : '点圣诞老人的雪橇'];
}

function updateQuestPill() {
  uiQuestPill.classList.toggle('visible', powerOn);
  uiQuestPill.disabled = !powerOn;
  if (!powerOn) return;
  const count = santaSystem.getLandedCount();
  if (!mailboxUnlocked && count === santaSystem.giftBoxes.length) {
    mailboxUnlocked = true;
    mailbox.setUnlocked(true);
    midnightFlipped = true;
    fxSystem.launchHeartCelebration();
    audio.playGiftOpen(true);
    uiToast.classList.remove('show');
  }
  uiQuestPill.classList.toggle('unlocked', mailboxUnlocked);
  const started = santaSystem.getDroppedCount() > 0;
  uiQuestText.textContent = mailboxUnlocked ? '✉  打开圣诞来信' : started ? '礼盒落地  ' + count + ' / 6' : '请圣诞老人投递';
  uiSubtitle.textContent = mailboxUnlocked
    ? '红信箱亮了，有封信在等你。'
    : started
      ? '六个礼盒落地后，信箱就会打开。'
      : '点天上的雪橇，让礼盒飘下来。';
}

// =========================================================================
// 4. CORE RITUAL ACTION: FLIPPING THE BRASS SWITCH ON / OFF
// =========================================================================
function setPowerSwitch(turnOn) {
  if (powerOn === turnOn) return;
  powerOn = turnOn;
  document.body.classList.toggle('powered', turnOn);
  autoSpinOnDesk = true;
  if (powerOn) setSpinning(true);
  else {
    currentFocusName = null;
    faceFront(0.84);
  }
  tree.setLit(powerOn);
  audio.playSwitchClick(turnOn);

  if (powerOn) {
    controls.minDistance = 0.55;
    uiSwitchHint.classList.add('hidden');
    btnSwitch.textContent = '❄️ 开关已开启';
    btnSwitch.classList.remove('active');
    btnDive.disabled = false;
    btnPanMode.disabled = false;
    btnSpin.disabled = false;
    btnAudio.disabled = false;

    santaSystem.setActive(true, () => {
      audio.playSleighBell(0, 0.11);
      if (santaSystem.getLandedCount() === santaSystem.giftBoxes.length && currentFocusName === 'delivery') {
        wholeTree();
      }
      updateQuestPill();
    });
    fxSystem.setActive(true, (pan, gain) => audio.playFireworkBoom(pan, gain));
    audio.startMusic();
    updateQuestPill();
  } else {
    clearTimeout(letterTimer);
    letterTimer = null;
    setLetterVisible(false);

    updateQuestPill();
    uiToast.classList.remove('show');
    uiHoverTip.classList.remove('show');
    controls.minDistance = 12.4;

    if (camTween || camera.position.distanceTo(GLOBE_CENTER) < 12.4) {
      tweenCameraTo(MACRO_CAM_POS, MACRO_TARGET, 1.3);
    }
    uiSwitchHint.classList.remove('hidden');
    uiSubtitle.textContent = '拨动黄铜开关，点亮圣诞树，让水晶球慢慢转起来。';
    btnSwitch.textContent = '❄️ 拨动开关';
    btnSwitch.classList.add('active');
    btnDive.textContent = '🔮 钻进水晶球';
    btnDive.disabled = true;
    btnPanMode.disabled = true;
    btnPanMode.classList.remove('active');
    panMode = false;
    controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
    canvas.classList.remove('pan-mode');
    btnSpin.disabled = true;
    btnAudio.disabled = true;
    santaSystem.setActive(false);
    starTapped = false;
    mailboxUnlocked = false;
    mailbox.setUnlocked(false);
    midnightFlipped = false;
    midnightT = 0;
    deskGlobe.cal24Pivot.visible = true;
    deskGlobe.cal24Pivot.rotation.x = 0;
    fxSystem.setActive(false);
    audio.stopMusic();
  }
}

// =========================================================================
// 5. FULL-SCENE INTERACTIVE RAYCASTING & POINTER HANDLERS
// =========================================================================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downXY = { x: 0, y: 0 };

function getHitObject(clientX, clientY) {
  pointer.x = (clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const interactTargets = [];
  scene.traverse((obj) => {
    if (obj.isMesh && obj.userData && obj.userData.interactType) {
      let vis = true;
      let p = obj;
      while (p) {
        if (!p.visible) {
          vis = false;
          break;
        }
        p = p.parent;
      }
      if (vis) interactTargets.push(obj);
    }
  });
  const hits = raycaster.intersectObjects(interactTargets, false);
  return hits.find(({ object, uv }) => !object.userData.pixel || object.userData.pixel(uv.x, 1 - uv.y)) ?? null;
}

canvas.addEventListener('pointerdown', (e) => {
  downXY = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('pointermove', (e) => {
  const hit = getHitObject(e.clientX, e.clientY);
  if (hit && hit.object.userData.label) {
    if (!powerOn && hit.object.userData.interactType !== 'powerSwitch') {
      canvas.classList.remove('pointer');
      uiHoverTip.classList.remove('show');
      return;
    }
    canvas.classList.add('pointer');
    uiHoverTip.textContent = hit.object.userData.label;
    uiHoverTip.style.left = `${e.clientX}px`;
    uiHoverTip.style.top = `${e.clientY}px`;
    uiHoverTip.classList.add('show');
  } else {
    canvas.classList.remove('pointer');
    uiHoverTip.classList.remove('show');
  }
});

canvas.addEventListener('wheel', (e) => {
  if (!powerOn && e.deltaY < 0) {
    showToast('圣诞水晶球', '先拨动水晶球底座的黄铜开关 ❄️', '打开开关熄灭房间灯光后，才能进入水晶球里的冰雪圣诞世界哦！', 3600);
  }
}, { passive: true });

canvas.addEventListener('pointerup', (e) => {
  uiHoverTip.classList.remove('show');
  if (e.button !== 0 || Math.hypot(e.clientX - downXY.x, e.clientY - downXY.y) > 7) return;
  const hit = getHitObject(e.clientX, e.clientY);

  if (hit) {
    const ud = hit.object.userData;
    if (ud.interactType === 'powerSwitch') {
      setPowerSwitch(!powerOn);
      return;
    }

    if (!powerOn) {
      showToast('先点亮水晶球', '点击底座右侧的黄铜开关 ❄️', '打开底座开关，关掉房间的灯、唤醒冰雪圣诞夜后再一起探索吧！', 3400);
      return;
    }

    if (ud.interactType === 'giftBox') {
      handleGiftClick(ud.giftId);
    } else if (ud.interactType === 'treeFoliage') {
      handleTreeShake();
    } else if (ud.interactType === 'treeStar') {
      handleTreeStarClick();
    } else if (ud.interactType === 'mailbox') {
      handleMailboxClick();
    } else if (ud.interactType === 'santa') {
      handleSantaClick();
    } else if (ud.interactType === 'snowGround') {
      const destTarget = hit.point.clone();
      destTarget.y += 0.35;
      const offset = camera.position.clone().sub(controls.target);
      const dist = THREE.MathUtils.clamp(offset.length(), 1.6, 5.8);
      offset.normalize().multiplyScalar(dist);
      const destPos = destTarget.clone().add(offset);
      if (destPos.y < destTarget.y + 0.35) destPos.y = destTarget.y + 0.55;
      currentFocusName = null;
      tweenCameraTo(destPos, destTarget, 0.85);
    }
    return;
  }

  if (powerOn) {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const expanded = worldExpandLerp > 0.72;
    const skySphere = new THREE.Sphere(GLOBE_CENTER.clone().multiplyScalar(globeRoot.scale.x), (GLOBE_RADIUS - 1) * globeRoot.scale.x);
    const targetPt = new THREE.Vector3();
    const spot = expanded
      ? raycaster.ray.at(Math.max(6, camera.position.distanceTo(GLOBE_CENTER) + 1.4), targetPt)
      : raycaster.ray.intersectSphere(skySphere, targetPt);
    if (spot && targetPt.y > 4.2) {
      const localPt = globeRoot.worldToLocal(targetPt).sub(microStage.position);
      fxSystem.spawnFireworkBurst(localPt, {
        shape: ['heart', 'rings', 'willow', 'dahlia', 'peony'][Math.floor(Math.random() * 5)],
        scale: expanded ? 1.32 : 0.93,
        far: expanded && localPt.length() > GLOBE_RADIUS,
        onBoom: () => audio.playFireworkBoom(),
      });
    }
  }
});

// ---- INTERACTION HANDLERS ----
function handleGiftClick(giftId) {
  if (!powerOn || !santaSystem.tapParcel(giftId)) return;
  audio.playSleighBell((giftId - 2.5) * 0.18, 0.21);
}

function handleTreeShake() {
  tree.triggerShake();
  audio.playSnowShake();
  showToast('圣诞树 · 簌簌抖雪', '枝头积雪沙沙溅落 🌲❄️', '轻轻摇晃圣诞树，厚厚的雪块落进雪地激起细碎星光～', 3400);
}

function handleTreeStarClick() {
  if (!powerOn) return;
  starTapped = true;
  const modeName = tree.cycleLightMode();
  audio.playGiftOpen(false);
  fxSystem.spawnFireworkBurst(new THREE.Vector3(0, 5.63, -0.75), {
    shape: 'willow',
    onBoom: () => audio.playFireworkBoom(),
  });
  showToast('圣诞树顶星', `灯光换成了「${modeName}」`, '再碰一下星星，还能换一种颜色。', 2600);
  updateQuestPill();
}

function handleSantaClick() {
  if (!powerOn) return;
  const started = santaSystem.startDelivery();
  audio.playSleighBell(0, 0.24);
  if (started) {
    faceFront(0.85);
    uiToast.classList.remove('show');
    currentFocusName = 'delivery';
    tweenCameraTo(MICRO_CAM_POS, MICRO_TARGET, 0.92);
  }
  updateQuestPill();
}

function handleMailboxClick() {
  if (!powerOn || letterTimer !== null || letterBackdrop.classList.contains('open')) return;
  if (!mailboxUnlocked) {
    mailbox.jiggleLocked();
    audio.playLockedClink();
    showToast('圣诞信箱', santaSystem.getDroppedCount() ? '礼盒正在降落' : '先请圣诞老人投递', '等六个礼盒都落到雪地上，就能打开这封信。', 3000);
    return;
  }

  uiToast.classList.remove('show');
  focusOnObject(mailbox.root, {
    targetOffset: new THREE.Vector3(0, 0.88, 0),
    distance: 1.52,
    height: 0.28,
    useLocalForward: true,
    pauseStageSpin: true,
    duration: 0.95,
    focusName: 'mailbox',
  });

  if (!mailbox.openEnvelope()) return;
  audio.playGiftOpen(true);
  fxSystem.launchHeartCelebration();
  letterTimer = setTimeout(() => {
    letterTimer = null;
    if (!powerOn || !mailboxUnlocked) return;
    envelopeStage.style.display = 'block';
    letterBackdrop.removeAttribute('aria-describedby');
    letterPaper.classList.remove('shown');
    setLetterVisible(true);
  }, 1050);
}

function wholeTree() {
  faceFront(0.86);
  currentFocusName = 'tree';
  uiToast.classList.remove('show');
  tweenCameraTo(MICRO_CAM_POS, MICRO_TARGET, 1.10);
}

function unfoldLetter() {
  if (!powerOn || !mailboxUnlocked || !letterBackdrop.classList.contains('open')) return;
  audio.playGiftOpen(true);
  envelopeStage.style.display = 'none';
  letterPaper.classList.add('shown');
  letterBackdrop.setAttribute('aria-describedby', 'letter-message');
  letterMessage.scrollTop = 0;
  letterClose.focus({ preventScroll: true });
}
envelopeStage.addEventListener('click', unfoldLetter);
letterClose.addEventListener('click', () => setLetterVisible(false));
letterCard.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  unfoldLetter();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !letterBackdrop.inert) {
    setLetterVisible(false);
  }
});
uiQuestPill.addEventListener('click', () => (mailboxUnlocked ? handleMailboxClick() : handleSantaClick()));
updateQuestPill();

// ---- DOCK BUTTONS & KEYBOARD SHORTCUTS ----
btnSwitch.addEventListener('click', () => setPowerSwitch(!powerOn));

btnDive.addEventListener('click', () => {
  if (!powerOn) return;
  currentFocusName = null;
  if (!isInsideMicro) {
    faceFront(1.1);
    tweenCameraTo(MICRO_CAM_POS, MICRO_TARGET, 1.40);
  } else {
    setSpinning(autoSpinOnDesk);
    tweenCameraTo(MACRO_CAM_POS, MACRO_TARGET, 1.40);
  }
});

btnPanMode.addEventListener('click', () => {
  if (!powerOn) return;
  panMode = !panMode;
  btnPanMode.classList.toggle('active', panMode);
  btnPanMode.textContent = panMode ? '✋ 平移中' : '✋ 自由平移';
  canvas.classList.toggle('pan-mode', panMode);
  if (panMode) {
    controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
    controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
  } else {
    controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
  }
});

btnSpin.addEventListener('click', () => {
  if (!powerOn) return;
  autoSpinOnDesk = !stageSpin;
  if (autoSpinOnDesk && currentFocusName === 'mailbox') {
    currentFocusName = null;
    tweenCameraTo(MICRO_CAM_POS, MICRO_TARGET, 1.06);
  }
  setSpinning(autoSpinOnDesk);
});

btnAudio.addEventListener('click', () => {
  audio.setMuted(!audio.muted);
  btnAudio.textContent = audio.muted ? '🔇 已静音' : '🎵 音乐开';
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && powerOn && letterBackdrop.inert && !e.target.closest('button')) {
    e.preventDefault();
    fxSystem.shakeSnowGlobe();
    audio.playSnowShake();
  }
});

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setPixelRatio(sceneDensity(w, h));
  composer.setSize(w, h);
  fxaa.uniforms.resolution.value.set(1 / rt.width, 1 / rt.height);
  anamorphicPass.uniforms.uResolution.value.set(w, h);
});

// =========================================================================
// 6. MAIN 60 FPS GPU ANIMATION LOOP
// =========================================================================
const clock = new THREE.Timer();
clock.connect(document);
const bgLitColor = scene.background.clone();
const bgDarkColor = new THREE.Color(0x02040a);
const fogLitColor = scene.fog.color.clone();
const fogDarkColor = new THREE.Color(0x142945);

function animate() {
  requestAnimationFrame(animate);
  clock.update();
  const dt = Math.min(0.10, clock.getDelta());
  const elapsed = clock.getElapsed();

  const targetP = powerOn ? 1.0 : 0.0;
  powerLerp = THREE.MathUtils.lerp(powerLerp, targetP, Math.min(1, dt * 2.4));
  if (Math.abs(powerLerp - targetP) < 0.001) powerLerp = targetP;

  deskGlobe.switchLeverPivot.rotation.x = THREE.MathUtils.lerp(0.52, -0.52, powerLerp);
  deskGlobe.swGemMat.emissiveIntensity = powerLerp * (2.8 + 0.6 * Math.sin(elapsed * 3.5));

  const roomFactor = deskGlobe.setRoomLighting(powerLerp);
  // Fade the two sets of reflections through black as the lights cross over.
  scene.environment = roomFactor > .5 ? envRoom : envNight;
  scene.environmentIntensity = Math.abs(roomFactor * 2 - 1);
  renderer.shadowMap.autoUpdate = worldExpandLerp < .72;

  deskGlobe.lights.globeDeskSpill.intensity = powerLerp * (1 - worldExpandLerp) * (1.82 + 0.2 * Math.sin(elapsed * 2.8));
  deskGlobe.lights.globeMoonLight.intensity = powerLerp * (.28 + .57 * worldExpandLerp);
  deskGlobe.lights.stageWarmGlow.intensity = powerLerp * 1.24;
  castKey.intensity = powerLerp * (6.8 + worldExpandLerp * 4.0);
  deskGlobe.crystalRimMat.uniforms.uGlow.value = 0.15 + powerLerp * 0.65;
  deskGlobe.crystalRimMat.uniforms.uTime.value = elapsed;

  scene.background.lerpColors(bgLitColor, bgDarkColor, powerLerp);
  scene.fog.color.lerpColors(fogDarkColor, fogLitColor, roomFactor);

  bloomPass.strength = THREE.MathUtils.lerp(0.10, 0.26, powerLerp);
  anamorphicPass.uniforms.uFlareIntensity.value = THREE.MathUtils.lerp(0.06, 0.16, powerLerp);
  anamorphicPass.uniforms.uTime.value = elapsed;

  if (alignAngle) {
    alignAngle.t = Math.min(1, alignAngle.t + dt / alignAngle.duration);
    microStage.rotation.y = alignAngle.goal + alignAngle.angle * (1 - THREE.MathUtils.smoothstep(alignAngle.t, 0, 1));
    if (alignAngle.t === 1) alignAngle = null;
  } else if (powerOn && stageSpin) {
    const spinRate = isInsideMicro ? 0.038 : 0.085;
    microStage.rotation.y = (microStage.rotation.y + dt * spinRate) % (2 * Math.PI);
    deskGlobe.windingKey.rotation.x += dt * 0.9;
  }

  deskGlobe.updateRealTimeClock();

  if (midnightFlipped && midnightT < 1.0) {
    midnightT = Math.min(1.0, midnightT + dt * 0.65);
    const e = 1 - Math.pow(1 - midnightT, 3);
    deskGlobe.cal24Pivot.rotation.x = -e * Math.PI * 1.15;
    if (midnightT > 0.85) deskGlobe.cal24Pivot.visible = false;
  }

  if (camTween) {
    camTween.t = Math.min(1.0, camTween.t + dt / camTween.dur);
    const e = camTween.t < 0.5
      ? 4 * camTween.t * camTween.t * camTween.t
      : 1 - Math.pow(-2 * camTween.t + 2, 3) / 2;
    camera.position.lerpVectors(camTween.startPos, camTween.endPos, e);
    controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, e);
    if (camTween.t >= 1.0) camTween = null;
  } else if (powerOn && heldKeys.size > 0) {
    const panSpd = 2.4 * dt;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    right.y = 0;
    if (right.lengthSq() > 0.001) right.normalize();
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    fwd.y = 0;
    if (fwd.lengthSq() > 0.001) fwd.normalize();
    const delta = new THREE.Vector3();
    if (heldKeys.has('KeyA') || heldKeys.has('ArrowLeft')) delta.addScaledVector(right, -panSpd);
    if (heldKeys.has('KeyD') || heldKeys.has('ArrowRight')) delta.addScaledVector(right, panSpd);
    if (heldKeys.has('KeyW') || heldKeys.has('ArrowUp')) delta.addScaledVector(fwd, panSpd);
    if (heldKeys.has('KeyS') || heldKeys.has('ArrowDown')) delta.addScaledVector(fwd, -panSpd);
    if (heldKeys.has('KeyE')) delta.y += panSpd * 0.75;
    if (heldKeys.has('KeyQ')) delta.y -= panSpd * 0.75;
    if (delta.lengthSq() > 0) {
      camera.position.add(delta);
      controls.target.add(delta);
    }
  }
  controls.update();

  if (powerOn) {
    const maxPanR = THREE.MathUtils.lerp(1.6, 5.25, worldExpandLerp);
    const dx = controls.target.x;
    const dz = controls.target.z;
    const r = Math.hypot(dx, dz);
    if (r > maxPanR) {
      const s = maxPanR / r;
      const ox = dx * (1 - s);
      const oz = dz * (1 - s);
      controls.target.x -= ox;
      controls.target.z -= oz;
      camera.position.x -= ox;
      camera.position.z -= oz;
    }
    if (controls.target.y < 1.38) {
      const oy = 1.38 - controls.target.y;
      controls.target.y += oy;
      camera.position.y += oy;
    } else if (controls.target.y > 7.2) {
      const oy = controls.target.y - 7.2;
      controls.target.y -= oy;
      camera.position.y -= oy;
    }
  }

  const camDist = camera.position.distanceTo(GLOBE_CENTER);
  const distanceMix = THREE.MathUtils.smoothstep(camDist, 10.35, 15.6);
  // Keep the shade and lamp stem in frame on narrow phones in either state.
  const fit = THREE.MathUtils.lerp(1.24, 1.11, distanceMix);
  const panoramicZoom = THREE.MathUtils.lerp(0.671, 0.955, distanceMix);
  const lens = currentFocusName === 'mailbox' ? 1 : Math.min(panoramicZoom, camera.aspect / fit);
  const zoom = camTween ? THREE.MathUtils.damp(camera.zoom, lens, 10, dt) : lens;
  if (Math.abs(zoom - camera.zoom) > 0.0001) {
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }
  const immersion = powerOn ? THREE.MathUtils.clamp((13.3 - camDist) / 3.2, 0, 1) : 0;
  isInsideMicro = camDist < 11.6;
  if (powerOn) {
    btnDive.textContent = isInsideMicro ? '🪑 回到桌前' : '🔮 钻进水晶球';
    btnDive.classList.toggle('active', isInsideMicro);
  }

  const targetExpand = powerOn ? THREE.MathUtils.clamp((13.55 - camDist) / 3.12, 0, 1) : 0.0;
  worldExpandLerp = THREE.MathUtils.lerp(worldExpandLerp, targetExpand, Math.min(1, dt * 8.5));
  globeRoot.scale.setScalar(1 + 0.20 * THREE.MathUtils.smoothstep(camDist, 10.6, 17.25));
  deskGlobe.setWorldExpand(worldExpandLerp);

  const glassVis = THREE.MathUtils.clamp(1.0 - worldExpandLerp * 1.18, 0, 1);
  deskGlobe.glassInner.visible = glassVis > 0.02;
  deskGlobe.glassMat.opacity = glassVis * 0.96;
  deskGlobe.glassRim.visible = glassVis > 0.02;
  deskGlobe.crystalRimMat.uniforms.uOpacity.value = glassVis;
  deskGlobe.innerSkyMat.opacity = powerLerp * 0.24 * glassVis;
  scene.fog.density = THREE.MathUtils.lerp(.012 - .0085 * roomFactor, .045, worldExpandLerp);

  tree.update(dt, elapsed);
  mailbox.update(dt, elapsed, powerOn);
  santaSystem.update(dt, elapsed, false);
  fxSystem.update(dt, elapsed, worldExpandLerp, powerLerp);
  audio.update(immersion, santaSystem.getSleighAzimuth() + microStage.rotation.y);

  for (const box of santaSystem.giftBoxes) box.shadow.visible = box.state === 'LANDED';
  fillOffset.set(-0.42, 0.52, 1.12).applyQuaternion(camera.quaternion);
  fillLight.position.copy(controls.target).add(fillOffset);
  fillLight.intensity = powerLerp * 1.84 * (1 - THREE.MathUtils.smoothstep(camera.position.distanceTo(controls.target), 2.2, 4));
  fxSystem.setFraming(currentFocusName !== 'delivery', camera.zoom, 0);
  composer.render();
}

window.__SNOWGLOBE__ = {
  flipSwitch: (v = true) => setPowerSwitch(v),
  diveInside: () => {
    camTween = null;
    faceFront();
    currentFocusName = null;
    camera.position.copy(MICRO_CAM_POS);
    controls.target.copy(MICRO_TARGET);
    controls.update();
  },
  returnDesk: () => {
    faceFront();
    camTween = null;
    currentFocusName = null;
    camera.position.copy(MACRO_CAM_POS);
    controls.target.copy(MACRO_TARGET);
    controls.update();
  },
  setSpin: setSpinning,
  clickGift: handleGiftClick,
  clickSanta: () => handleSantaClick(),
  clickTree: () => handleTreeShake(),
  clickStar: () => handleTreeStarClick(),
  clickMailbox: () => handleMailboxClick(),
  unfoldLetter,
  shake: () => fxSystem.shakeSnowGlobe(),
  getState: () => ({
    ready: true,
    sky: fxSystem.getDebug(),
    isTweening: camTween !== null,
    powerOn,
    powerLerp,
    roomLighting: {
      ceiling: deskGlobe.lights.roomKey.intensity,
      fill: deskGlobe.lights.roomFill.intensity,
      lamp: deskGlobe.lights.deskLampLight.intensity,
      shade: deskGlobe.lights.matLampShade.emissiveIntensity,
    },
    worldExpandLerp,
    clockSecRot: deskGlobe.secHand.rotation.z,
    landedGiftCount: santaSystem.getLandedCount(),
    parcelStates: santaSystem.giftBoxes.map((b) => b.state),
    starTapped,
    stageSpin,
    stageAngle: microStage.rotation.y,
    lights: tree.lights(),
    mailboxUnlocked,
    currentFocusName,
    recipientName,
    camDist: camera.position.distanceTo(GLOBE_CENTER),
    audio: audio.getStatus(),
  }),
};

animate();
