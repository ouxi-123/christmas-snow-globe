/**
 * High-Resolution Procedural PBR Texture & Studio/Night Environment Map Generator.
 * Runs 100% locally in-browser on Canvas2D -> zero external network dependencies, crisp photorealistic materials!
 */
import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d') };
}

function toTex(canvas, { srgb = true, repeat = [1, 1], anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic fast PRNG
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a rich equirectangular studio + cozy night-room environment map
 * so optical crystal glass, brushed antique brass, glass baubles, and glossy bunny eyes
 * show authentic realistic specular softboxes, warm window highlights & deep midnight depth!
 */
export function createStudioRoomEnvMap(renderer, { nightMode = false } = {}) {
  const w = 1024;
  const h = 512;
  const { canvas, ctx } = makeCanvas(w, h);

  // Base vertical gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (!nightMode) {
    grad.addColorStop(0.0, '#cdd3df');
    grad.addColorStop(0.32, '#858c96');
    grad.addColorStop(0.50, '#48505b');
    grad.addColorStop(0.66, '#66686c');
    grad.addColorStop(1.0, '#454548');
  } else {
    grad.addColorStop(0.0, '#040814');
    grad.addColorStop(0.35, '#071126');
    grad.addColorStop(0.52, '#0c1830');
    grad.addColorStop(0.70, '#090a10');
    grad.addColorStop(1.0, '#040304');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft realistic specular reflections (window panes + warm lamp bounce + tiny bokeh lights)
  const addSoftLight = (x, y, rx, ry, color, alpha) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    rg.addColorStop(0.0, color);
    rg.addColorStop(0.45, color);
    rg.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  if (!nightMode) {
    // Large soft white reflections across the glass, metal and desktop.
    addSoftLight(w*.72,h*.23,155,80,'#ffffff',.90);
    addSoftLight(w*.28,h*.35,82,118,'#f5f8ff',.74);
    addSoftLight(w*.52,h*.15,214,55,'#fbfcff',.72);
  } else {
    // The desk lamp's reflection crosses the panorama seam.
    for(const x of [-.035,.965]){
      addSoftLight(w*x,h*.55,78,58,'#ffd299',.82);
      addSoftLight(w*x,h*.55,35,28,'#fff1d3',.91);
      addSoftLight(w*x,h*.73,187,75,'#ffb762',.37);
    }
    addSoftLight(w*.77,h*.82,265,135,'#ffc697',.22);
    // Deep dramatic dark room with delicate icy-blue moon window + warm golden globe-bounce highlights
    addSoftLight(w * 0.74, h * 0.24, 110, 95, '#6aa0ff', 0.48);
    addSoftLight(w * 0.26, h * 0.36, 95, 70, '#ffbf6e', 0.42);
    addSoftLight(w * 0.52, h * 0.44, 110, 55, '#ffd48c', 0.35);
    // Tiny starry glints in upper hemisphere for sparkling glass & ornament highlights
    const rng = mulberry32(2026);
    for (let i = 0; i < 110; i++) {
      const sx = rng() * w;
      const sy = rng() * h * 0.45;
      const sr = 1.2 + rng() * 3.2;
      addSoftLight(sx, sy, sr * 2.5, sr * 2.5, i % 3 === 0 ? '#ffe5a8' : '#cfe3ff', 0.55);
    }
  }

  const envTex = new THREE.CanvasTexture(canvas);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromEquirectangular(envTex);
  envTex.dispose();
  pmrem.dispose();
  return rt.texture;
}

/** Rich dark quarter-sawn walnut wood albedo + bump/roughness maps */
export function createWalnutTextures(repeat = [2, 2]) {
  const w = 1024;
  const h = 1024;
  const alb = makeCanvas(w, h);
  const bump = makeCanvas(w, h);
  const rough = makeCanvas(w, h);
  const rng = mulberry32(8801);

  alb.ctx.fillStyle = '#331c10';
  alb.ctx.fillRect(0, 0, w, h);
  bump.ctx.fillStyle = '#808080';
  bump.ctx.fillRect(0, 0, w, h);
  rough.ctx.fillStyle = '#5c5c5c';
  rough.ctx.fillRect(0, 0, w, h);

  // Organic layered wood grain fibers & knots
  for (let i = 0; i < 420; i++) {
    const y0 = rng() * h;
    const thick = 1.2 + rng() * 6.5;
    const shade = rng();
    const waveAmp = 4 + rng() * 16;
    const waveFreq = 0.004 + rng() * 0.01;
    const phase = rng() * Math.PI * 2;

    const r = Math.round(34 + shade * 46);
    const g = Math.round(18 + shade * 25);
    const b = Math.round(10 + shade * 14);
    alb.ctx.strokeStyle = `rgba(${r},${g},${b},${0.25 + rng() * 0.45})`;
    alb.ctx.lineWidth = thick;

    const bv = Math.round(92 + shade * 78);
    bump.ctx.strokeStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bump.ctx.lineWidth = thick * 0.7;

    const rv = Math.round(68 + (1 - shade) * 65);
    rough.ctx.strokeStyle = `rgba(${rv},${rv},${rv},0.30)`;
    rough.ctx.lineWidth = thick;

    const drawWave = (ctx) => {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 32) {
        const y = y0 + Math.sin(x * waveFreq + phase) * waveAmp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    drawWave(alb.ctx);
    drawWave(bump.ctx);
    drawWave(rough.ctx);
  }

  // Fine dark wood pores
  for (let i = 0; i < 3200; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const len = 8 + rng() * 28;
    alb.ctx.fillStyle = 'rgba(14,7,4,0.22)';
    alb.ctx.fillRect(x, y, len, 1.3);
    bump.ctx.fillStyle = 'rgba(38,38,38,0.4)';
    bump.ctx.fillRect(x, y, len, 1.3);
  }

  return {
    map: toTex(alb.canvas, { srgb: true, repeat }),
    bumpMap: toTex(bump.canvas, { srgb: false, repeat }),
    roughnessMap: toTex(rough.canvas, { srgb: false, repeat }),
  };
}

/** Anisotropic brushed antique brass maps */
export function createBrushedBrassTextures() {
  const w = 512;
  const h = 512;
  const bump = makeCanvas(w, h);
  const rough = makeCanvas(w, h);
  const rng = mulberry32(4207);

  bump.ctx.fillStyle = '#808080';
  bump.ctx.fillRect(0, 0, w, h);
  rough.ctx.fillStyle = '#484848';
  rough.ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 1600; i++) {
    const y = rng() * h;
    const v = Math.round(105 + rng() * 50);
    bump.ctx.fillStyle = `rgba(${v},${v},${v},0.28)`;
    bump.ctx.fillRect(0, y, w, 1);
    const rv = Math.round(52 + rng() * 58);
    rough.ctx.fillStyle = `rgba(${rv},${rv},${rv},0.25)`;
    rough.ctx.fillRect(0, y, w, 1.2);
  }

  return {
    bumpMap: toTex(bump.canvas, { srgb: false, repeat: [2, 2] }),
    roughnessMap: toTex(rough.canvas, { srgb: false, repeat: [2, 2] }),
  };
}

/** Soft organic packed-snow micro-bump texture */
export function createSnowTextures(repeat = [4, 4]) {
  const w = 512;
  const h = 512;
  const bump = makeCanvas(w, h);
  const rough = makeCanvas(w, h);
  const rng = mulberry32(1225);

  bump.ctx.fillStyle = '#808080';
  bump.ctx.fillRect(0, 0, w, h);
  rough.ctx.fillStyle = '#b4b4b4';
  rough.ctx.fillRect(0, 0, w, h);

  // Soft snow drifts
  for (let i = 0; i < 240; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 14 + rng() * 52;
    const v = Math.round(98 + rng() * 68);
    const g = bump.ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${v},${v},${v},0.16)`);
    g.addColorStop(1, 'rgba(128,128,128,0)');
    bump.ctx.fillStyle = g;
    bump.ctx.beginPath();
    bump.ctx.arc(x, y, r, 0, Math.PI * 2);
    bump.ctx.fill();
  }
  // Fine snow grain micro-facets
  for (let i = 0; i < 9000; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const v = rng() > 0.5 ? 210 : 65;
    bump.ctx.fillStyle = `rgba(${v},${v},${v},0.22)`;
    bump.ctx.fillRect(x, y, 1.6, 1.6);
    const rv = rng() > 0.85 ? 42 : 195;
    rough.ctx.fillStyle = `rgba(${rv},${rv},${rv},0.28)`;
    rough.ctx.fillRect(x, y, 1.6, 1.6);
  }

  return {
    bumpMap: toTex(bump.canvas, { srgb: false, repeat }),
    roughnessMap: toTex(rough.canvas, { srgb: false, repeat }),
  };
}

/** Cozy knitted wool texture (ribbed burgundy or festive plaid!) */
export function createKnitTexture({
  base = '#7a111f',
  stripe = '#a42333',
  plaid = false,
  repeat = [4, 4],
} = {}) {
  const w = 512;
  const h = 512;
  const alb = makeCanvas(w, h);
  const bump = makeCanvas(w, h);

  alb.ctx.fillStyle = base;
  alb.ctx.fillRect(0, 0, w, h);
  bump.ctx.fillStyle = '#606060';
  bump.ctx.fillRect(0, 0, w, h);

  if (plaid) {
    // Festive warm cream & forest green & burgundy woven plaid
    alb.ctx.fillStyle = '#b9362e';
    alb.ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 64) {
      alb.ctx.fillStyle = 'rgba(22, 68, 44, 0.65)';
      alb.ctx.fillRect(i, 0, 22, h);
      alb.ctx.fillRect(0, i, w, 22);
      alb.ctx.fillStyle = 'rgba(245, 224, 178, 0.55)';
      alb.ctx.fillRect(i + 36, 0, 6, h);
      alb.ctx.fillRect(0, i + 36, w, 6);
    }
  }

  // V-shaped knitted yarn stitches!
  const stepX = 16;
  const stepY = 14;
  for (let y = 0; y < h; y += stepY) {
    for (let x = 0; x < w; x += stepX) {
      alb.ctx.strokeStyle = plaid ? 'rgba(255,245,230,0.14)' : stripe;
      alb.ctx.lineWidth = 3.2;
      alb.ctx.beginPath();
      alb.ctx.moveTo(x + 2, y + 2);
      alb.ctx.lineTo(x + stepX * 0.5, y + stepY - 2);
      alb.ctx.lineTo(x + stepX - 2, y + 2);
      alb.ctx.stroke();

      bump.ctx.strokeStyle = 'rgba(235,235,235,0.62)';
      bump.ctx.lineWidth = 4.2;
      bump.ctx.beginPath();
      bump.ctx.moveTo(x + 2, y + 2);
      bump.ctx.lineTo(x + stepX * 0.5, y + stepY - 2);
      bump.ctx.lineTo(x + stepX - 2, y + 2);
      bump.ctx.stroke();
    }
  }

  return {
    map: toTex(alb.canvas, { srgb: true, repeat }),
    bumpMap: toTex(bump.canvas, { srgb: false, repeat }),
  };
}

/** Engraved antique brass plaque ("2026.12.25" / "WINTER SNOW GLOBE") */
export function createBrassPlaqueTexture(text = '2026.12.25', subtitle = 'WINTER SNOW GLOBE') {
  const w = 1024;
  const h = 256;
  const { canvas, ctx } = makeCanvas(w, h);

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0.0, '#b98d3d');
  grad.addColorStop(0.35, '#e8c46c');
  grad.addColorStop(0.55, '#c69943');
  grad.addColorStop(0.85, '#f0ce7c');
  grad.addColorStop(1.0, '#9c7128');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Double engraved border
  ctx.strokeStyle = '#4c320d';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.lineWidth = 2.5;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  // Corner brass rivets
  for (const [rx, ry] of [[44, 44], [w - 44, 44], [44, h - 44], [w - 44, h - 44]]) {
    ctx.fillStyle = '#5c3c12';
    ctx.beginPath();
    ctx.arc(rx, ry, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe59c';
    ctx.beginPath();
    ctx.arc(rx - 2, ry - 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Subtle engraved highlight drop
  ctx.fillStyle = 'rgba(255, 238, 180, 0.55)';
  ctx.font = 'bold 88px Georgia, "Times New Roman", "PingFang SC", "Microsoft YaHei", serif';
  ctx.fillText(text, w / 2 + 2, subtitle ? h * 0.44 + 2 : h * 0.52 + 2, w - 120);
  ctx.fillStyle = '#382208';
  ctx.fillText(text, w / 2, subtitle ? h * 0.44 : h * 0.52, w - 120);

  if (subtitle) {
    ctx.font = '600 34px Georgia, "Times New Roman", "PingFang SC", "Microsoft YaHei", serif';
    ctx.fillStyle = '#4f320d';
    ctx.fillText(subtitle, w / 2, h * 0.78, w - 120);
  }

  return toTex(canvas, { srgb: true, repeat: [1, 1] });
}

/** Desk Flip Calendar Card Texture (DEC 24 / DEC 25) */
export function createCalendarTexture(day = '24', sub = 'CHRISTMAS EVE') {
  const w = 512;
  const h = 640;
  const { canvas, ctx } = makeCanvas(w, h);

  ctx.fillStyle = '#f6efe2';
  ctx.fillRect(0, 0, w, h);

  // Deep Christmas burgundy top band
  ctx.fillStyle = '#8b1e29';
  ctx.fillRect(0, 0, w, 138);

  // Binding ring holes
  for (const rx of [120, 256, 392]) {
    ctx.fillStyle = '#2d1c12';
    ctx.beginPath();
    ctx.arc(rx, 38, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d8b062';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff5e4';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText('DEC', w / 2, 95);

  ctx.fillStyle = '#231814';
  ctx.font = 'bold 260px Georgia, serif';
  ctx.fillText(day, w / 2, 365);

  ctx.fillStyle = '#9a2a34';
  ctx.font = '600 34px Georgia, serif';
  ctx.fillText(sub, w / 2, 555);

  // Subtle paper vignette
  ctx.strokeStyle = 'rgba(80,55,35,0.22)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  return toTex(canvas, { srgb: true, repeat: [1, 1] });
}

/** Vintage Brass Alarm Clock Face */
export function createClockFaceTexture() {
  const s = 512;
  const { canvas, ctx } = makeCanvas(s, s);
  const cx = s / 2;
  const cy = s / 2;

  // Clean Nordic Minimalist Pure-White Dial!
  const rg = ctx.createRadialGradient(cx, cy, 18, cx, cy, s * 0.49);
  rg.addColorStop(0, '#ffffff');
  rg.addColorStop(0.84, '#f5f8fc');
  rg.addColorStop(1, '#e1e8f2');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, s, s);

  ctx.strokeStyle = '#d0dae6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.455, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp minimalist minute & hour ticks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const major = i % 5 === 0;
    const r0 = s * (major ? 0.395 : 0.422);
    const r1 = s * 0.442;
    ctx.strokeStyle = major ? '#2b3648' : '#9aa8bc';
    ctx.lineWidth = major ? 4.2 : 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  ctx.fillStyle = '#253042';
  ctx.font = '600 36px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let n = 1; n <= 12; n++) {
    const a = (n / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(String(n), cx + Math.cos(a) * s * 0.328, cy + Math.sin(a) * s * 0.328);
  }

  return toTex(canvas, { srgb: true, repeat: [1, 1] });
}

/** Decorative luxury wrapping paper textures for Santa's 6 distinct gift boxes */
export function createGiftWrapTexture(styleIndex = 0) {
  const s = 512;
  const { canvas, ctx } = makeCanvas(s, s);
  const rng = mulberry32(700 + styleIndex * 91);

  const palettes = [
    { bg: '#133d2e', fg: '#d9af59', type: 'vinyl' },     // 0: Deep Emerald + Gold (Xu Song Vinyl!)
    { bg: '#163f78', fg: '#78b8ff', type: 'stars' },     // 1: Sapphire Galaxy
    { bg: '#c95c7c', fg: '#ffe194', type: 'sparkles' },  // 2: Rose Pink + Gold Sparkles
    { bg: '#7f3e24', fg: '#f3d2a4', type: 'plaid' },     // 3: Caramel Cocoa Plaid (Hot Cocoa!)
    { bg: '#cdb89a', fg: '#8f6224', type: 'stripes' },   // 4: Warm Champagne-Gold Foil Stripes (Daydream Tickets — zero bloom glare!)
    { bg: '#222b48', fg: '#f4c27c', type: 'constel' },   // 5: Midnight Champagne (Starlight Rose!)
  ];
  const p = palettes[styleIndex % palettes.length];
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, s, s);

  if (p.type === 'plaid') {
    for (let i = 0; i < s; i += 64) {
      ctx.fillStyle = 'rgba(245,212,160,0.22)';
      ctx.fillRect(i, 0, 14, s);
      ctx.fillRect(0, i, s, 14);
      ctx.fillStyle = 'rgba(130,30,35,0.28)';
      ctx.fillRect(i + 28, 0, 8, s);
      ctx.fillRect(0, i + 28, s, 8);
    }
  } else if (p.type === 'stripes') {
    for (let i = -s; i < s * 2; i += 44) {
      ctx.strokeStyle = p.fg;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + s, s);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = p.fg;
    for (let i = 0; i < 65; i++) {
      const x = rng() * s;
      const y = rng() * s;
      const r = 3 + rng() * 9;
      ctx.globalAlpha = 0.3 + rng() * 0.55;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      if (i % 3 === 0) {
        ctx.fillRect(x - r, y - 1, r * 2, 2);
        ctx.fillRect(x - 1, y - r, 2, r * 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  // Subtle metallic paper fiber grain
  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(rng() * s, rng() * s, 2, 2);
  }

  return toTex(canvas, { srgb: true, repeat: [1, 1] });
}

/** Soft glowing radial particle sprite (bokeh snow, stardust, fireworks!) */
export function createSoftGlowSprite() {
  const s = 128;
  const { canvas, ctx } = makeCanvas(s, s);
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.22, 'rgba(255,252,245,0.88)');
  g.addColorStop(0.55, 'rgba(255,244,225,0.28)');
  g.addColorStop(1.0, 'rgba(255,244,225,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp crystalline 6-pointed snowflake sprite for near snow. */
export function createSnowflakeCrystalTexture() {
  const s = 256;
  const { canvas, ctx } = makeCanvas(s, s);
  const c = s / 2;
  ctx.translate(c, c);
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.shadowColor = '#bfe4ff';
  ctx.shadowBlur = 12;

  for (let k = 0; k < 6; k++) {
    ctx.save();
    ctx.rotate((k * Math.PI) / 3);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -96);
    ctx.stroke();

    for (const [y, len] of [[-38, 22], [-66, 26], [-84, 14]]) {
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(-len * 0.72, y - len * 0.68);
      ctx.moveTo(0, y);
      ctx.lineTo(len * 0.72, y - len * 0.68);
      ctx.stroke();
    }
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Photorealistic 512x512 Botanical Frosted Spruce Bough Frond Texture (RGBA alpha-cutout!)
 * Draws a real woody twig + forked side shoots + ~420 individual layered evergreen needles
 * with deep forest-core shading, sunlit spruce mid-tones, and crystalline frosted needle tips!
 */
export function createPineFrondTexture() {
  const s = 512;
  const { canvas, ctx } = makeCanvas(s, s);
  const rng = mulberry32(122501);
  ctx.clearRect(0, 0, s, s);

  const drawShoot = (x0, y0, x1, y1, widthBase, needleLen, density) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);

    // Draw dark woody cedar twig core
    ctx.strokeStyle = '#3b2212';
    ctx.lineWidth = widthBase;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Draw dense fan of individual realistic curved pine needles along both sides of twig!
    for (let i = 0; i < density; i++) {
      const u = i / density;
      const bx = x0 + dx * u;
      const by = y0 + dy * u;
      const taper = (1.0 - Math.pow(u, 1.7) * 0.62) * (0.78 + rng() * 0.42);
      const nLen = needleLen * taper;

      for (const side of [-1, 1]) {
        const spread = (0.48 + rng() * 0.42) * (1.0 - u * 0.25);
        const na = ang + side * spread;
        const ex = bx + Math.cos(na) * nLen;
        const ey = by + Math.sin(na) * nLen;

        // Rich natural evergreen color variation (deep shadow core -> fresh blue-spruce tip!)
        const frost = u > 0.42 && rng() < 0.26;
        const g = ctx.createLinearGradient(bx, by, ex, ey);
        const coreH = 136 + rng() * 18;
        const coreL = 12 + rng() * 6 + u * 6;
        const tipL = 22 + rng() * 9 + u * 8;
        g.addColorStop(0.0, `hsl(${coreH}, 48%, ${coreL}%)`);
        g.addColorStop(0.72, `hsl(${coreH + 6}, 46%, ${tipL}%)`);
        g.addColorStop(1.0, frost ? 'rgba(232,244,255,0.96)' : `hsl(${coreH + 10}, 42%, ${tipL + 6}%)`);

        ctx.strokeStyle = g;
        ctx.lineWidth = 2.6 + rng() * 2.0;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        const cx = (bx + ex) * 0.5 + Math.cos(na + side * 0.35) * nLen * 0.14;
        const cy = (by + ey) * 0.5 + Math.sin(na + side * 0.35) * nLen * 0.14;
        ctx.quadraticCurveTo(cx, cy, ex, ey);
        ctx.stroke();
      }
    }
  };

  // Main central spruce stem rising from bottom-center (256, 492) -> crown tip (256, 36)
  // Plus 4 organic forked lateral side shoots forming a full lush natural conifer frond!
  drawShoot(256, 430, 108, 285, 6, 48, 36);
  drawShoot(256, 430, 404, 285, 6, 48, 36);
  drawShoot(256, 315, 118, 170, 5, 44, 34);
  drawShoot(256, 315, 394, 170, 5, 44, 34);
  drawShoot(256, 200, 162, 92,  4, 36, 24);
  drawShoot(256, 200, 350, 92,  4, 36, 24);
  drawShoot(256, 496, 256, 34,  8, 56, 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Fine tactile plush velvet / wool fleece micro-fur bump texture for Santa & Reindeer. */
export function createPlushFurBumpTexture(repeat = [6, 6]) {
  const s = 512;
  const { canvas, ctx } = makeCanvas(s, s);
  const rng = mulberry32(4491);
  ctx.fillStyle = '#787878';
  ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 14000; i++) {
    const x = rng() * s;
    const y = rng() * s;
    const len = 4 + rng() * 11;
    const a = -Math.PI * 0.5 + (rng() - 0.5) * 0.75;
    const v = Math.round(70 + rng() * 145);
    ctx.strokeStyle = `rgba(${v},${v},${v},0.42)`;
    ctx.lineWidth = 1.0 + rng() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  return toTex(canvas, { srgb: false, repeat });
}

/** Realistic fissured dark cedar wood bark albedo + bump texture for tree trunks. */
export function createBarkTexture(repeat = [2, 3]) {
  const s = 512;
  const alb = makeCanvas(s, s);
  const bump = makeCanvas(s, s);
  const rng = mulberry32(7731);

  alb.ctx.fillStyle = '#331d10';
  alb.ctx.fillRect(0, 0, s, s);
  bump.ctx.fillStyle = '#555555';
  bump.ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 240; i++) {
    const x0 = rng() * s;
    const w = 3 + rng() * 11;
    const sh = rng();
    const r = Math.round(32 + sh * 42);
    const g = Math.round(18 + sh * 25);
    const b = Math.round(10 + sh * 14);
    alb.ctx.strokeStyle = `rgba(${r},${g},${b},0.65)`;
    alb.ctx.lineWidth = w;
    const bv = Math.round(55 + sh * 175);
    bump.ctx.strokeStyle = `rgba(${bv},${bv},${bv},0.65)`;
    bump.ctx.lineWidth = w * 0.85;
    const phase = rng() * Math.PI * 2;
    for (const c of [alb.ctx, bump.ctx]) {
      c.beginPath();
      for (let y = 0; y <= s; y += 24) {
        const x = x0 + Math.sin(y * 0.025 + phase) * 8;
        if (y === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    }
  }
  return {
    map: toTex(alb.canvas, { srgb: true, repeat }),
    bumpMap: toTex(bump.canvas, { srgb: false, repeat }),
  };
}

/** Handcrafted Nordic Snowflake Stoneware Ceramic Mug Texture for Gift Box #3! */
export function createCeramicMugTexture() {
  const w = 512;
  const h = 256;
  const { canvas, ctx } = makeCanvas(w, h);
  const rng = mulberry32(9912);

  // Warm glazed terracotta-carrot stoneware base
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#ea7836');
  g.addColorStop(0.55, '#d95d22');
  g.addColorStop(1.0, '#b94818');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle kiln-fired ceramic speckles
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,236,210,0.08)' : 'rgba(60,20,8,0.10)';
    ctx.fillRect(rng() * w, rng() * h, 2, 2);
  }

  // Cozy cream Nordic band & painted winter snowflakes around mid-belly
  ctx.fillStyle = 'rgba(255, 242, 224, 0.85)';
  ctx.fillRect(0, 86, w, 4);
  ctx.fillRect(0, 174, w, 4);

  ctx.strokeStyle = 'rgba(255, 248, 236, 0.92)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let x = 32; x < w; x += 64) {
    ctx.save();
    ctx.translate(x, 130);
    for (let k = 0; k < 6; k++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -18);
      ctx.moveTo(0, -10);
      ctx.lineTo(-5, -14);
      ctx.moveTo(0, -10);
      ctx.lineTo(5, -14);
      ctx.stroke();
    }
    ctx.restore();
  }
  return toTex(canvas, { srgb: true, repeat: [1, 1] });
}

/** Custom Retro Vinyl Center Label ("VAE · 许嵩") for Gift Box #0! */
export function createVinylLabelTexture() {
  const s = 256;
  const { canvas, ctx } = makeCanvas(s, s);
  const c = s / 2;
  ctx.fillStyle = '#a82230';
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = '#f2cf7c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(c, c, 112, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffebb8';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('VAE', c, 76);
  ctx.font = 'bold 30px "Microsoft YaHei", serif';
  ctx.fillText('许嵩', c, 178);
  ctx.fillStyle = '#141418';
  ctx.beginPath();
  ctx.arc(c, c, 14, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
