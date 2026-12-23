/**
 * Custom GPU GLSL Shaders for Photorealistic + Dreamy Cinema Rendering:
 * 1. AnamorphicLensFlareShader: Real cinema wide-streak horizontal lens glare (cyan-blue + champagne-gold),
 *    subtle optical ghost reflections, radial micro-chromatic aberration, film grain & velvety cinema vignette!
 * 2. CrystalGlassRimShader: Optical grazing-angle Fresnel rainbow dispersion + frosty crystal base shimmer.
 * 3. injectSnowGlitter(): View-dependent micro-faceted ice crystal sparkle GLSL injected directly into PBR snow!
 * 4. injectFurVelvet(): Soft fuzzy backlit wool/fur velvet rim + subsurface warm light scatter for plush materials.
 */
import * as THREE from 'three';

/**
 * Cinema Anamorphic Lens Flare & Filmic Finish Post-Process Shader.
 * Extracts ultra-bright HDR highlights (fairy lights, star topper, fireworks, lantern glints)
 * and stretches silky horizontal anamorphic light streaks + optical lens ghosts across the frame!
 */
// Fixed sample count prevents divergent texture lookups on Direct3D drivers.
export const EdgeSmoothingShader = {
  uniforms: {tDiffuse:{value:null},resolution:{value:new THREE.Vector2()}},
  vertexShader: `varying vec2 vUv;
    void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform vec2 resolution;
    float lightAt(vec3 c){return dot(c,vec3(.299,.587,.114));}
    void main(){
      vec2 p=resolution;
      vec3 center=texture2D(tDiffuse,vUv).rgb;
      float nw=lightAt(texture2D(tDiffuse,vUv+p*vec2(-1., 1.)).rgb);
      float ne=lightAt(texture2D(tDiffuse,vUv+p*vec2( 1., 1.)).rgb);
      float sw=lightAt(texture2D(tDiffuse,vUv+p*vec2(-1.,-1.)).rgb);
      float se=lightAt(texture2D(tDiffuse,vUv+p*vec2( 1.,-1.)).rgb);
      float lo=min(lightAt(center),min(min(nw,ne),min(sw,se)));
      float hi=max(lightAt(center),max(max(nw,ne),max(sw,se)));
      vec2 axis=vec2(nw+ne-sw-se,nw+sw-ne-se);
      axis*=p*min(1.55/(max(abs(axis.x),abs(axis.y))+.04),7.);
      vec3 nearTap=.5*(texture2D(tDiffuse,vUv+axis*.32).rgb+texture2D(tDiffuse,vUv-axis*.32).rgb);
      vec3 farTap=.25*(texture2D(tDiffuse,vUv+axis).rgb+texture2D(tDiffuse,vUv-axis).rgb)+.5*nearTap;
      float y=lightAt(farTap);
      vec3 aa=(y<lo || y>hi)?nearTap:farTap;
      gl_FragColor=vec4(mix(center,aa,.89*smoothstep(.045,.22,hi-lo)),1.);
    }`
};

export const AnamorphicCinemaShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uTime: { value: 0.0 },
    uFlareIntensity: { value: 0.55 },
    uFlareThreshold: { value: 0.76 },
    uVignette: { value: 0.34 },
    uChromatic: { value: 0.00055 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uFlareIntensity;
    uniform float uFlareThreshold;
    uniform float uVignette;
    uniform float uChromatic;
    varying vec2 vUv;

    float luma(vec3 c) {
      return dot(c, vec3(0.2126, 0.7152, 0.0722));
    }

    vec3 brightSample(vec2 uv) {
      vec3 c = texture2D(tDiffuse, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
      float l = luma(c);
      float m = smoothstep(uFlareThreshold, uFlareThreshold + 0.38, l);
      return min(c, vec3(7.0)) * m;
    }

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist2 = dot(centered, centered);

      // 1. Subtle radial optical chromatic dispersion near lens edges
      vec2 caOff = centered * uChromatic * (0.4 + dist2 * 2.8);
      vec3 baseCol;
      baseCol.r = texture2D(tDiffuse, vUv + caOff).r;
      baseCol.g = texture2D(tDiffuse, vUv).g;
      baseCol.b = texture2D(tDiffuse, vUv - caOff).b;

      // 2. Cinema Anamorphic Horizontal Lens Flare Streaks (silky continuous 25-tap Gaussian blur — zero dotted aliasing!)
      vec3 streakWarm = vec3(0.0);
      vec3 streakCool = vec3(0.0);
      float px = 1.0 / max(uResolution.x, 1.0);
      for (int i = -12; i <= 12; i++) {
        float fi = float(i);
        float w = exp(-(fi * fi) * 0.028);
        vec2 off1 = vec2(fi * px * 3.8, 0.0);
        vec2 off2 = vec2(fi * px * 9.5, 0.0);
        streakWarm += brightSample(vUv + off1) * w;
        streakCool += brightSample(vUv + off2) * w;
      }
      streakWarm /= 10.5;
      streakCool /= 11.8;

      // Blend warm champagne-gold inner cinema streak + iconic icy-sapphire outer anamorphic streak!
      vec3 flare = streakWarm * vec3(1.10, 0.94, 0.72) * 0.45
                 + streakCool * vec3(0.45, 0.76, 1.25) * 0.34;

      // 3. Delicate mirrored optical lens ghost reflection (real cinema glass bounce!)
      vec2 ghostUv1 = vec2(0.5) - centered * 0.52;
      vec2 ghostUv2 = vec2(0.5) - centered * 0.28;
      vec3 ghost = brightSample(ghostUv1) * vec3(0.45, 0.72, 1.15) * 0.14
                 + brightSample(ghostUv2) * vec3(1.10, 0.75, 0.55) * 0.10;
      float ghostMask = 1.0 - smoothstep(0.10, 0.65, length(centered));

      vec3 col = baseCol + (flare + ghost * ghostMask) * uFlareIntensity;

      // 4. Velvety cinema vignette & ultra-fine organic film grain
      float vig = 1.0 - smoothstep(0.28, 0.96, length(centered * vec2(1.18, 1.0))) * uVignette;
      col *= vig;

      float grain = (hash12(gl_FragCoord.xy + fract(uTime * 17.3) * 100.0) - 0.5) * 0.0014;
      col += grain;

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `,
};

/**
 * Outer Optical Crystal Glass Dispersion & Frosty Base Rim Shader
 * Adds true crystal-dome grazing-angle blue/gold prismatic refraction sheen & delicate frost near base!
 */
export function createCrystalRimMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    uniforms: {
      uOpacity: { value: 1.0 },
      uGlow: { value: 0.25 }, // increases richly when switch is ON!
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uGlow;
      uniform float uTime;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        float ndotv = clamp(dot(normalize(vNormalW), normalize(vViewDir)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 3.2);
        float tightRim = pow(1.0 - ndotv, 6.5);

        // Subtle chromatic dispersion along grazing optical edge (icy cyan -> warm gold!)
        vec3 rimCool = vec3(0.55, 0.80, 1.0);
        vec3 rimWarm = vec3(1.0, 0.84, 0.56);
        float wave = 0.5 + 0.5 * sin(vLocalPos.x * 2.2 + vLocalPos.y * 1.8 + uTime * 0.35);
        vec3 dispersion = mix(rimCool, rimWarm, wave * 0.55 + uGlow * 0.35);

        // Delicate crystalline frost condensation right around the lower brass collar
        float frostBand = smoothstep(-0.35, -0.82, normalize(vLocalPos).y);
        float frostNoise = 0.55 + 0.45 * sin(vLocalPos.x * 24.0) * cos(vLocalPos.z * 24.0);
        vec3 frost = vec3(0.76, 0.88, 1.0) * frostBand * frostNoise * 0.22;

        // Delicate realistic upper-left studio window arc reflection (never blocks center starry sky!)
        vec3 lightDir1 = normalize(vec3(-0.68, 0.64, 0.42));
        vec3 h1 = normalize(lightDir1 + normalize(vViewDir));
        float specArc = pow(max(dot(normalize(vNormalW), h1), 0.0), 380.0) * 0.42 * smoothstep(.15,.78,uGlow);

        vec3 col = dispersion * fresnel * (0.28 + uGlow * 0.38)
                 + vec3(0.95, 0.98, 1.0) * tightRim * (0.45 + uGlow * 0.25)
                 + vec3(0.92, 0.96, 1.0) * specArc
                 + frost;

        float alpha = clamp((fresnel * 0.54 + specArc * 0.48 + frostBand * 0.16) * uOpacity, 0.0, 0.85);
        gl_FragColor = vec4(col * uOpacity, alpha);
      }
    `,
  });
}

/**
 * Injects real view-dependent GPU ice-crystal micro-glitter into PBR snow materials!
 * As the user rotates or snow-globe turns, thousands of tiny pinpoint snow crystals sparkle authentically!
 */
export function injectSnowGlitter(material, { intensity = 1.45, density = 140.0 } = {}) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGlitterIntensity = { value: intensity };
    shader.uniforms.uGlitterDensity = { value: density };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSnowWorldPos;
         varying vec3 vSnowWorldNorm;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vec4 swp = modelMatrix * vec4(transformed, 1.0);
         vSnowWorldPos = swp.xyz;
         vSnowWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uGlitterIntensity;
         uniform float uGlitterDensity;
         varying vec3 vSnowWorldPos;
         varying vec3 vSnowWorldNorm;
         vec3 snowHash33(vec3 p) {
           p = fract(p * vec3(0.1031, 0.1030, 0.0973));
           p += dot(p, p.yxz + 33.33);
           return fract((p.xxy + p.yxx) * p.zyx);
         }`
      )
      .replace(
        '#include <dithering_fragment>',
        `
        {
          vec3 cell = floor(vSnowWorldPos * uGlitterDensity);
          vec3 rnd = snowHash33(cell);
          vec3 facetNorm = normalize(vSnowWorldNorm + (rnd - 0.5) * 0.95);
          vec3 vDir = normalize(cameraPosition - vSnowWorldPos);
          vec3 lDir = normalize(vec3(0.25, 0.92, 0.30));
          vec3 halfV = normalize(vDir + lDir);
          float spark = pow(max(dot(facetNorm, halfV), 0.0), 42.0);
          float gate = step(0.84, rnd.x);
          vec3 sparkCol = mix(vec3(0.82, 0.93, 1.0), vec3(1.0, 0.92, 0.72), rnd.y);
          gl_FragColor.rgb += sparkCol * spark * gate * uGlitterIntensity;
        }
        #include <dithering_fragment>`
      );
  };
  material.customProgramCacheKey = () => `snow_glitter_${intensity}_${density}`;
  return material;
}

/**
 * Injects plush velvet wool-fur rim sheen & warm backlit SSS glow directly into PBR materials.
 * Transforms smooth geometry into soft, touchable, backlit wool-felt.
 */
export function injectFurVelvet(material, {
  rimColor = new THREE.Color(0xfff1dc),
  rimStrength = 0.65,
  fuzzScale = 180.0,
} = {}) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: rimColor };
    shader.uniforms.uRimStrength = { value: rimStrength };
    shader.uniforms.uFuzzScale = { value: fuzzScale };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vFurWorldPos;
         varying vec3 vFurWorldNorm;
         varying vec3 vFurLocalPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vFurLocalPos = transformed;
         vec4 fwp = modelMatrix * vec4(transformed, 1.0);
         vFurWorldPos = fwp.xyz;
         vFurWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform vec3 uRimColor;
         uniform float uRimStrength;
         uniform float uFuzzScale;
         varying vec3 vFurWorldPos;
         varying vec3 vFurWorldNorm;
         varying vec3 vFurLocalPos;
         float furHash(vec3 p) {
           p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
           p *= 17.0;
           return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
         }`
      )
      .replace(
        '#include <dithering_fragment>',
        `
        {
          vec3 vDir = normalize(cameraPosition - vFurWorldPos);
          float ndv = clamp(dot(normalize(vFurWorldNorm), vDir), 0.0, 1.0);
          float velvetRim = pow(1.0 - ndv, 2.35);
          float fuzz = 0.72 + 0.56 * furHash(floor(vFurLocalPos * uFuzzScale));
          // Soft wool-felt velvet wrap lighting & luminous fuzzy rim
          gl_FragColor.rgb += uRimColor * velvetRim * fuzz * uRimStrength * 0.42;
        }
        #include <dithering_fragment>`
      );
  };
  material.customProgramCacheKey = () => `fur_velvet_${rimColor.getHexString()}_${rimStrength}`;
  return material;
}
