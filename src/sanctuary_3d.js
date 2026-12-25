// QuestOS v6 -- Interactive Poly Haven + Cycles-Baked Minecraft Voxel Sanctuary Engine
// Imports strictly from local ../vendor/three/* (zero CDN URLs, zero Draco WASM, zero emojis).
// Rendering pipeline:
//   - World-space 2-octave procedural fBM noise on baked/dynamic/cutaway materials
//   - Backlit foliage SSS translucency + gentle vertex wind sway + alphaTest cutout foliage
//   - Custom GLSL animated water (ripples, Fresnel sky reflection, Voronoi caustics, foam)
//   - Volumetric god-ray sunbeams, drifting brook/cliff height-mist ribbons, waterfall mist
//   - 240 sunlit golden dust motes + fireflies + twilight starfield
//   - Zero-CDN half-res selective Emissive Bloom + ACES filmic composite & vignette
//   - Auto-discovered Blender halo_* lantern glow sprites with breathing per-lantern flicker
//   - Dynamic 5-stage Sanctuary Tree macro camera + spacious free-roaming animals

import * as THREE from '../vendor/three/three.module.min.js';
import { OrbitControls } from '../vendor/three/OrbitControls.js';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';
import { mergeGeometries } from '../vendor/three/BufferGeometryUtils.js';

const THEMES = {
  dark: {
    skyTop: 0x0b1020,
    skyMid: 0x2a1b30,
    skyHorizon: 0xd98f50,
    skyBottom: 0x161220,
    fogColor: 0x1c1522,
    fogDensity: 0.0068,
    sunColor: 0xffd796,
    sunIntensity: 2.85,
    hemiSky: 0x7e5a78,
    hemiGround: 0x282220,
    hemiIntensity: 0.94,
    rimColor: 0xf4a862,
    rimIntensity: 1.0,
    hearthColor: 0xff9f45,
    hearthIntensity: 5.2,
    barnLightColor: 0xffc062,
    barnLightIntensity: 2.8,
    exposure: 1.06,
    envIntensity: 0.82,
    smokeColor: 0xefe9df,
    aoIntensity: 1.15,
    skyPanoUrl: './assets/models/sky_dusk_env.jpg',
    starOpacity: 0.85,
    fireflyOpacity: 0.92,
    dustOpacity: 0.44,
    godRayOpacity: 0.105,
    mistColor: 0xc8a998,
    mistOpacity: 0.24,
    haloScale: 1.0,
    bloomIntensity: 0.42,
    bloomThreshold: 0.86,
    bloomThresholdLDR: 0.68,
    vignetteStrength: 0.28,
    waterDeep: 0x051c29,
    waterShallow: 0x0d4f63,
    waterSkyTop: 0x1b2440,
    waterHorizon: 0xc98249,
    sssStrength: 0.72,
  },
  light: {
    skyTop: 0x6ea8e0,
    skyMid: 0xbcd8ed,
    skyHorizon: 0xf9dfc2,
    skyBottom: 0xd9cfb8,
    fogColor: 0xe6dfd3,
    fogDensity: 0.0054,
    sunColor: 0xffe4b5,
    sunIntensity: 2.95,
    hemiSky: 0xd8ecff,
    hemiGround: 0x7c7058,
    hemiIntensity: 1.14,
    rimColor: 0xfff0d4,
    rimIntensity: 0.68,
    hearthColor: 0xffaa4d,
    hearthIntensity: 3.0,
    barnLightColor: 0xffca75,
    barnLightIntensity: 1.3,
    exposure: 1.0,
    envIntensity: 0.92,
    smokeColor: 0xf4efe8,
    aoIntensity: 1.0,
    skyPanoUrl: './assets/models/sky_day_env.jpg',
    starOpacity: 0.0,
    fireflyOpacity: 0.28,
    dustOpacity: 0.36,
    godRayOpacity: 0.075,
    mistColor: 0xf0f4f8,
    mistOpacity: 0.20,
    haloScale: 0.40,
    bloomIntensity: 0.24,
    bloomThreshold: 1.02,
    bloomThresholdLDR: 0.82,
    vignetteStrength: 0.16,
    waterDeep: 0x07344a,
    waterShallow: 0x12738a,
    waterSkyTop: 0x5c96cc,
    waterHorizon: 0xdccbb4,
    sssStrength: 0.58,
  },
};

// Exact v6 zone centers mapped from Blender Z-up (bx, by, bz) -> Three.js Y-up (bx, bz, -by)
const ZONE_CENTERS = {
  house: { x: -5.6, z: -3.8 },
  shed: { x: 5.4, z: -4.2 },
  garden: { x: -5.4, z: 3.2 },
  tree: { x: 6.2, z: 3.6 },
  mindset: { x: -0.2, z: 6.6 },
};

const ZONE_CAMERAS = {
  overview: { pos: new THREE.Vector3(3.2, 13.8, 26.8), target: new THREE.Vector3(0.0, 0.9, -0.2) },
  house: { pos: new THREE.Vector3(-2.1, 7.6, 2.9), target: new THREE.Vector3(-5.6, 1.55, -3.8) },
  shed: { pos: new THREE.Vector3(10.2, 5.2, 5.6), target: new THREE.Vector3(5.2, 1.15, -2.5) },
  garden: { pos: new THREE.Vector3(-1.2, 5.1, 8.0), target: new THREE.Vector3(-5.4, 0.92, 3.2) },
  tree: { pos: new THREE.Vector3(8.05, 2.55, 5.65), target: new THREE.Vector3(6.12, 1.82, 3.56) },
  mindset: { pos: new THREE.Vector3(2.8, 3.5, 11.4), target: new THREE.Vector3(-0.2, 0.95, 6.6) },
};

function getTreeCameraPreset(stage, treeBaseY) {
  const tx = ZONE_CENTERS.tree.x;
  const tz = ZONE_CENTERS.tree.z;
  const by = treeBaseY;
  switch (stage) {
    case 1:
      // Ultra-close macro zoom for the tiny fresh Stage 1 Seedling
      return {
        pos: new THREE.Vector3(tx + 1.85, by + 1.28, tz + 2.05),
        target: new THREE.Vector3(tx - 0.08, by + 0.56, tz - 0.04),
      };
    case 2:
      return {
        pos: new THREE.Vector3(tx + 3.05, by + 2.15, tz + 3.25),
        target: new THREE.Vector3(tx, by + 1.18, tz),
      };
    case 3:
      return {
        pos: new THREE.Vector3(tx + 4.85, by + 3.65, tz + 5.25),
        target: new THREE.Vector3(tx, by + 2.18, tz),
      };
    case 4:
      return {
        pos: new THREE.Vector3(tx + 6.45, by + 5.05, tz + 6.95),
        target: new THREE.Vector3(tx, by + 3.05, tz),
      };
    case 5:
    default:
      return {
        pos: new THREE.Vector3(tx + 8.35, by + 6.45, tz + 8.95),
        target: new THREE.Vector3(tx, by + 3.85, tz),
      };
  }
}

const FAMILY_OUTDOOR_WAYPOINTS = {
  mohnish: [
    { x: -3.15, z: 2.35, pause: 4.5, face: { x: -5.4, z: 3.2 }, act: 'tend' },
    { x: -3.35, z: -0.35, pause: 5.0, face: { x: -5.6, z: -1.2 }, act: 'chat' },
    { x: 2.35, z: 0.55, pause: 4.6, face: { x: 5.4, z: -2.0 }, act: 'wave' },
    { x: -0.85, z: 5.15, pause: 4.8, face: { x: -0.2, z: 6.6 }, act: 'rest' },
  ],
  partner: [
    { x: -5.55, z: -0.45, pause: 4.6, face: { x: -5.6, z: -2.2 }, act: 'rest' },
    { x: -3.35, z: 1.55, pause: 4.8, face: { x: -5.4, z: 3.2 }, act: 'tend' },
    { x: 2.95, z: 0.35, pause: 4.5, face: { x: 5.4, z: -2.0 }, act: 'wave' },
    { x: 0.55, z: 5.25, pause: 4.8, face: { x: -0.2, z: 6.6 }, act: 'chat' },
  ],
  child1: [
    { x: -2.75, z: 1.15, pause: 2.4, act: 'play' },
    { x: -2.55, z: 4.25, pause: 2.6, act: 'play' },
    { x: 2.85, z: 1.55, pause: 2.8, act: 'wave' },
    { x: -4.15, z: -0.25, pause: 2.2, act: 'play' },
  ],
  child2: [
    { x: 2.25, z: 1.15, pause: 2.3, act: 'play' },
    { x: 4.25, z: 0.25, pause: 2.5, act: 'wave' },
    { x: 4.65, z: 2.55, pause: 2.7, act: 'play' },
    { x: -2.15, z: 0.15, pause: 2.3, act: 'play' },
  ],
};

// Spacious 10x8 farmhouse interior positions relative to houseOrigin (-5.6, 1.10, -3.8)
// Blender (x, y) -> Three.js (dx = x, dz = -y)
// Living room: West/Center | Kitchen/Dining: SE | Bedroom: NE
const HOUSE_INTERIOR_SPOTS = {
  mohnish: { dx: -0.35, dz: 0.55, yaw: -1.1 },
  partner: { dx: -1.55, dz: 0.65, yaw: 1.05 },
  child1: { dx: 0.42, dz: 0.95, yaw: -0.8 },
  child2: { dx: 0.72, dz: -0.82, yaw: 2.2 },
};

// Cats curl up warmly on the living room carpet when house cutaway is open
const CAT_INTERIOR_SPOTS = {
  cat1: { dx: -1.05, dz: 0.78, yaw: 0.35 },
  cat2: { dx: -0.44, dz: -0.16, yaw: -1.85 },
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function dampAngle(cur, target, lambda, dt) {
  const diff = ((target - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return cur + diff * (1 - Math.exp(-lambda * dt));
}

function dampScalar(cur, target, lambda, dt) {
  return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
}

function findNode(root, name) {
  if (!root || !name) return null;
  let match = root.getObjectByName(name);
  if (match) return match;
  const lower = name.toLowerCase();
  root.traverse((obj) => {
    if (!match && obj.name && obj.name.toLowerCase() === lower) {
      match = obj;
    }
  });
  return match;
}

function createVoxelHeartGeometry() {
  const cells = [
    [-0.55, 0.55], [0.55, 0.55],
    [-0.85, 0.25], [0.0, 0.25], [0.85, 0.25],
    [-0.42, -0.25], [0.42, -0.25],
    [0.0, -0.72],
  ];
  const boxes = cells.map(([cx, cy]) => {
    const g = new THREE.BoxGeometry(0.56, 0.52, 0.36);
    g.translate(cx * 0.65, cy * 0.68, 0);
    return g;
  });
  const merged = mergeGeometries(boxes, false);
  boxes.forEach((b) => b.dispose());
  return merged;
}

function makeSoftGlowSprite() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0.0, 'rgba(255, 248, 224, 1.0)');
  g.addColorStop(0.28, 'rgba(255, 220, 142, 0.78)');
  g.addColorStop(0.62, 'rgba(255, 186, 92, 0.24)');
  g.addColorStop(1.0, 'rgba(255, 170, 72, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMistTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0.0, 'rgba(235, 246, 255, 0.85)');
  g.addColorStop(0.45, 'rgba(210, 232, 248, 0.42)');
  g.addColorStop(1.0, 'rgba(195, 224, 242, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyDome(radius, palette) {
  const geo = new THREE.SphereGeometry(radius, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(palette.skyTop) },
      uMid: { value: new THREE.Color(palette.skyMid) },
      uHorizon: { value: new THREE.Color(palette.skyHorizon) },
      uBottom: { value: new THREE.Color(palette.skyBottom) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop, uMid, uHorizon, uBottom;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y + 0.16;
        vec3 col = h >= 0.0
          ? mix(mix(uHorizon, uMid, smoothstep(0.0, 0.24, h)), uTop, smoothstep(0.18, 0.58, h))
          : mix(uHorizon, uBottom, smoothstep(0.0, -0.58, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return { mesh, geo, mat };
}

function buildProceduralIBL(renderer, palette) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(palette.skyMid);

  const panels = [
    { pos: [0, 8, 0], rot: [Math.PI / 2, 0, 0], size: [18, 18], col: palette.hemiSky, int: 1.4 },
    { pos: [10, 4, 8], rot: [0, -Math.PI * 0.72, 0], size: [14, 9], col: palette.sunColor, int: 3.4 },
    { pos: [-10, 3, -9], rot: [0, Math.PI * 0.26, 0], size: [14, 8], col: palette.rimColor, int: 1.8 },
    { pos: [0, -7, 0], rot: [-Math.PI / 2, 0, 0], size: [22, 22], col: palette.hemiGround, int: 0.7 },
  ];
  const geos = [];
  const mats = [];
  for (const p of panels) {
    const g = new THREE.PlaneGeometry(p.size[0], p.size[1]);
    const c = new THREE.Color(p.col).multiplyScalar(p.int);
    const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(...p.pos);
    mesh.rotation.set(...p.rot);
    envScene.add(mesh);
    geos.push(g);
    mats.push(m);
  }
  const target = pmrem.fromScene(envScene, 0.045);
  for (const g of geos) g.dispose();
  for (const m of mats) m.dispose();
  pmrem.dispose();
  return target;
}

function disposeObjectTree(root) {
  const seenTex = new Set();
  const seenMat = new Set();
  const seenGeo = new Set();
  const texProps = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'bumpMap'];
  root.traverse((obj) => {
    if (obj.geometry && !seenGeo.has(obj.geometry)) {
      seenGeo.add(obj.geometry);
      obj.geometry.dispose();
    }
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const m of mats) {
      if (!m || seenMat.has(m)) continue;
      seenMat.add(m);
      for (const p of texProps) {
        const tex = m[p];
        if (tex && typeof tex.dispose === 'function' && !seenTex.has(tex)) {
          seenTex.add(tex);
          tex.dispose();
        }
      }
      if (typeof m.dispose === 'function') m.dispose();
    }
  });
}

// ---------------------------------------------------------------------------
// Shared GLSL noise helpers (2-octave smooth value-noise fBM + brook channel)
// ---------------------------------------------------------------------------
const GLSL_FBM_HELPERS = `
float qFbmHash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float qFbmNoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = qFbmHash21(i);
  float b = qFbmHash21(i + vec2(1.0, 0.0));
  float c = qFbmHash21(i + vec2(0.0, 1.0));
  float d = qFbmHash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float qFbm2(vec2 p) {
  float v = 0.0;
  v += 0.65 * qFbmNoise2(p);
  v += 0.35 * qFbmNoise2(p * 2.13 + vec2(17.1, 31.7));
  return v;
}
float qBrookDamp(vec3 wp) {
  float bGy = -wp.z / 0.55;
  float bCx = (0.2 + 1.35 * sin((bGy - 0.5) * 0.31) - 0.08 * bGy) * 0.55;
  float bPondW = (bGy >= -6.0 && bGy <= -1.0) ? 2.05 : 1.08;
  float bEdgeDist = abs(wp.x - bCx) - bPondW * 0.55;
  float bChannelMask = step(-14.5, bGy) * step(bGy, 11.5);
  float bHeightMask = 1.0 - smoothstep(0.45, 0.98, wp.y);
  return (1.0 - smoothstep(-0.12, 0.95, bEdgeDist)) * bChannelMask * bHeightMask;
}
`;

// Technique 1: World-space procedural fBM noise + animated riverbed caustics
function applyWorldFbmShader(material, sharedUniforms) {
  const isBaked = /Mat_VoxelBaked/i.test(material.name || '');
  material.customProgramCacheKey = () => `questos-v61-fbm-${material.name || 'std'}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedUniforms.uTime;
    shader.uniforms.uIsBaked = { value: isBaked ? 1.0 : 0.0 };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vQWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vec4 qWpFbm = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  qWpFbm = instanceMatrix * qWpFbm;
#endif
qWpFbm = modelMatrix * qWpFbm;
vQWorldPos = qWpFbm.xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTime;
uniform float uIsBaked;
varying vec3 vQWorldPos;
${GLSL_FBM_HELPERS}
vec2 qCaustHash22(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}
float qVoronoiWeb(vec2 uv, float t) {
  vec2 n = floor(uv);
  vec2 f = fract(uv);
  float d1 = 8.0;
  float d2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = qCaustHash22(n + g);
      o = 0.5 + 0.42 * sin(t + 6.2831 * o);
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < d1) { d2 = d1; d1 = d; }
      else if (d < d2) { d2 = d; }
    }
  }
  float edge = sqrt(d2) - sqrt(d1);
  return pow(1.0 - smoothstep(0.0, 0.24, edge), 2.8);
}`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
{
  float qN = qFbm2(vQWorldPos.xz * 0.42);
  float qDamp = qBrookDamp(vQWorldPos);
  vec3 qTint = mix(vec3(0.935, 0.962, 1.028), vec3(1.065, 1.028, 0.942), qN);
  diffuseColor.rgb *= qTint;
  diffuseColor.rgb *= mix(1.0, 0.74, qDamp);
  if (uIsBaked > 0.5 && vQWorldPos.y < 0.36 && vQWorldPos.y > -0.35) {
    float bGy = -vQWorldPos.z / 0.55;
    float bCx = (0.2 + 1.35 * sin((bGy - 0.5) * 0.31) - 0.08 * bGy) * 0.55;
    float bPondW = (bGy >= -6.0 && bGy <= -1.0) ? 2.05 : 1.08;
    float inStream = (1.0 - smoothstep(bPondW * 0.52, bPondW * 0.62, abs(vQWorldPos.x - bCx)))
                   * step(-14.2, bGy) * step(bGy, 11.2);
    if (inStream > 0.01) {
      float cw = qVoronoiWeb(vQWorldPos.xz * 2.15 + vec2(0.0, -uTime * 0.38), uTime * 1.15);
      diffuseColor.rgb *= 0.80;
      diffuseColor.rgb += vec3(0.14, 0.34, 0.38) * cw * inStream;
    }
  }
}`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
{
  float qRf = qFbm2(vQWorldPos.xz * 0.42 + vec2(4.3, -2.9)) - 0.5;
  float qDampR = qBrookDamp(vQWorldPos);
  roughnessFactor = clamp(roughnessFactor + qRf * 0.14 - qDampR * 0.36, 0.08, 1.0);
}`
      );
  };
  material.needsUpdate = true;
}

// Technique 2: Backlit foliage SSS translucency + gentle vertex wind sway
function applyFoliageWindSssShader(material, sharedUniforms, isCutout) {
  material.customProgramCacheKey = () => `questos-v6-foliage-${isCutout ? 'cutout' : 'solid'}-${material.name || 'fol'}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedUniforms.uTime;
    shader.uniforms.uSunDir = sharedUniforms.uSunDir;
    shader.uniforms.uSunColor = sharedUniforms.uSunColor;
    shader.uniforms.uSssStrength = sharedUniforms.uSssStrength;
    shader.uniforms.uIsCutout = { value: isCutout ? 1.0 : 0.0 };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTime;
uniform float uIsCutout;
varying vec3 vQFolWorldPos;
varying vec3 vQFolWorldNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
{
  vec4 qWpBase = modelMatrix * vec4(transformed, 1.0);
  float qHWeight = clamp((qWpBase.y - 0.55) * 0.22, 0.0, 1.0);
#ifdef USE_UV
  float qCutWeight = clamp(uv.y, 0.0, 1.0) * 0.92;
#else
  float qCutWeight = qHWeight;
#endif
  float qSwayW = mix(qHWeight * 0.85, qCutWeight, uIsCutout);
  float qGust = sin(uTime * 1.45 + qWpBase.x * 0.65 + qWpBase.z * 0.55) * 0.044
              + sin(uTime * 2.85 + qWpBase.x * 1.42 - qWpBase.z * 1.12) * 0.018;
  transformed.x += qGust * qSwayW;
  transformed.z += qGust * 0.62 * qSwayW;
}`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vec4 qWpFol = modelMatrix * vec4(transformed, 1.0);
vQFolWorldPos = qWpFol.xyz;
vQFolWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSssStrength;
varying vec3 vQFolWorldPos;
varying vec3 vQFolWorldNormal;`
      )
      .replace(
        '#include <opaque_fragment>',
        `{
  vec3 qViewDirW = normalize(cameraPosition - vQFolWorldPos);
  float qBackLight = pow(clamp(dot(qViewDirW, -uSunDir), 0.0, 1.0), 3.2);
  float qWrap = clamp(0.5 + 0.5 * dot(normalize(vQFolWorldNormal), uSunDir), 0.0, 1.0);
  float qSss = (qBackLight * 0.58 + (1.0 - qWrap) * 0.12) * (0.45 + 0.55 * clamp(vQFolWorldPos.y * 0.22, 0.0, 1.0));
  outgoingLight += diffuseColor.rgb * uSunColor * vec3(1.25, 1.32, 0.72) * qSss * uSssStrength;
}
#include <opaque_fragment>`
      );
  };
  material.needsUpdate = true;
}

// Technique 3: Crystal-clear realistic GLSL ShaderMaterial with real Poly Haven sky
// reflections, 4-octave flowing ripples, Voronoi edge-web caustics & clean waterfall sheet
function createWaterShaderMaterial(sharedUniforms, palette, isBrook) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: sharedUniforms.uTime,
      uSunDir: sharedUniforms.uSunDir,
      uSunColor: sharedUniforms.uSunColor,
      uEnvMap: sharedUniforms.uEnvMap,
      uHasEnvMap: sharedUniforms.uHasEnvMap,
      uDeepColor: { value: new THREE.Color(palette.waterDeep) },
      uShallowColor: { value: new THREE.Color(palette.waterShallow) },
      uSkyTopColor: { value: new THREE.Color(palette.waterSkyTop) },
      uHorizonColor: { value: new THREE.Color(palette.waterHorizon) },
      uFogColor: { value: new THREE.Color(palette.fogColor) },
      uFogDensity: { value: palette.fogDensity },
      uFlowScale: { value: isBrook ? 1.0 : 0.22 },
      uIsBrook: { value: isBrook ? 1.0 : 0.0 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uFlowScale;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vIsWaterfall;

      void main() {
        vec3 pos = position;
        vec3 wn = normalize(mat3(modelMatrix) * normal);
        float isVert = 1.0 - smoothstep(0.35, 0.72, abs(wn.y));
        vec4 wp0 = modelMatrix * vec4(pos, 1.0);
        // Only the true south waterfall curtain is treated as cascade flow
        float isFall = isVert * step(7.2, wp0.z);

        float wave = sin(wp0.x * 2.4 + uTime * 1.9) * cos(wp0.z * 2.1 - uTime * 1.55)
                   + 0.40 * sin((wp0.x + wp0.z * 0.8) * 4.3 - uTime * 2.6);
        float fallWave = sin(wp0.y * 5.8 + uTime * 7.2) * cos(wp0.x * 4.9);

        pos.y += wave * 0.011 * (1.0 - isVert) * (0.35 + 0.65 * uFlowScale);
        pos += normal * fallWave * 0.012 * isFall;

        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = wn;
        vIsWaterfall = isFall;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform sampler2D uEnvMap;
      uniform float uHasEnvMap;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uFlowScale;
      uniform float uIsBrook;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vIsWaterfall;

      ${GLSL_FBM_HELPERS}

      vec2 hash22(vec2 p) {
        p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
        return fract(sin(p) * 43758.5453);
      }

      // Sharp Voronoi edge-web caustics (d2 - d1 filaments instead of soft blobs)
      float voronoiWeb(vec2 uv, float t) {
        vec2 n = floor(uv);
        vec2 f = fract(uv);
        float d1 = 8.0;
        float d2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hash22(n + g);
            o = 0.5 + 0.42 * sin(t + 6.2831 * o);
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < d1) { d2 = d1; d1 = d; }
            else if (d < d2) { d2 = d; }
          }
        }
        float edge = sqrt(d2) - sqrt(d1);
        return pow(1.0 - smoothstep(0.0, 0.25, edge), 3.1);
      }

      float waterHeight(vec2 p, float t) {
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        float h = 0.0;
        h += 0.50 * qFbmNoise2(p * 1.85 + vec2(0.14 * t, -0.95 * t));
        p = rot * p;
        h += 0.28 * qFbmNoise2(p * 3.45 + vec2(-0.55 * t, -0.78 * t));
        p = rot * p;
        h += 0.14 * qFbmNoise2(p * 6.80 + vec2(0.72 * t, 0.44 * t));
        p = rot * p;
        h += 0.08 * qFbmNoise2(p * 12.1 + vec2(-0.48 * t, -1.25 * t));
        return h;
      }

      vec3 sampleSkyEnv(vec3 dir) {
        vec3 d = normalize(dir);
        if (uHasEnvMap > 0.5) {
          float phi = atan(d.z, d.x) + 2.26;
          float u = fract(phi / 6.2831853 + 0.5);
          float v = clamp(asin(clamp(d.y, -0.999, 0.999)) / 3.14159265 + 0.5, 0.02, 0.98);
          vec3 srgbEnv = texture2D(uEnvMap, vec2(u, v)).rgb;
          return pow(clamp(srgbEnv, 0.0, 1.0), vec3(2.2)) * 0.72;
        }
        return mix(uHorizonColor, uSkyTopColor, smoothstep(-0.08, 0.65, d.y)) * 0.62;
      }

      void main() {
        float t = uTime * (0.55 + 0.50 * uFlowScale);
        vec2 uvFlow = vIsWaterfall > 0.5
          ? vec2(vWorldPos.x * 2.1, vWorldPos.y * 1.35 + uTime * 3.6)
          : vWorldPos.xz;

        // 4-octave finite-difference normal perturbation (organic flowing ripples)
        float eps = 0.045;
        float hC = waterHeight(uvFlow, t);
        float hX = waterHeight(uvFlow + vec2(eps, 0.0), t);
        float hZ = waterHeight(uvFlow + vec2(0.0, eps), t);
        vec3 bump = vec3((hC - hX) / eps, 0.0, (hC - hZ) / eps);
        vec3 N = normalize(vWorldNormal + bump * (0.11 + 0.06 * uFlowScale));
        if (!gl_FrontFacing) N = -N;

        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        // Physical Schlick Fresnel (F0 = 0.035 for clear fresh water)
        float fresnel = 0.035 + 0.965 * pow(1.0 - ndv, 4.2);

        // Real Poly Haven sky panorama reflection!
        vec3 R = reflect(-V, N);
        vec3 skyRefl = sampleSkyEnv(R);

        // Thin aqua-gold Voronoi edge-web caustics
        vec2 cUv = vIsWaterfall > 0.5 ? vec2(vWorldPos.x * 2.5, vWorldPos.y * 1.8 + uTime * 2.8) : uvFlow * 1.85;
        float cw = voronoiWeb(cUv + vec2(t * 0.12, -t * 0.34), t * 1.25);

        // Restrained organic shoreline edge & cascade waterfall streaks
        float foam = 0.0;
        if (uIsBrook > 0.5 && vIsWaterfall < 0.5) {
          float bGy = -vWorldPos.z / 0.55;
          float bCx = (0.2 + 1.35 * sin((bGy - 0.5) * 0.31) - 0.08 * bGy) * 0.55;
          float bPondW = (bGy >= -6.0 && bGy <= -1.0) ? 2.05 : 1.08;
          float bEdgeDist = abs(vWorldPos.x - bCx) - bPondW * 0.55;
          float edgeMask = smoothstep(-0.18, 0.04, bEdgeDist) * (1.0 - smoothstep(0.05, 0.18, bEdgeDist));
          float nBreak = qFbm2(vWorldPos.xz * 4.5 + vec2(0.0, -t * 1.4));
          foam = edgeMask * smoothstep(0.56, 0.86, nBreak) * 0.32;
          // Crest foam right at the waterfall lip
          float lip = smoothstep(7.45, 7.98, vWorldPos.z);
          foam = max(foam, lip * smoothstep(0.35, 0.80, nBreak) * 0.42);
        } else if (vIsWaterfall > 0.5) {
          float streakN = qFbm2(vec2(vWorldPos.x * 5.2, vWorldPos.y * 1.15 + uTime * 4.8));
          float fineStreak = qFbmNoise2(vec2(vWorldPos.x * 11.5, vWorldPos.y * 2.1 + uTime * 6.5));
          float wfEdge = smoothstep(0.50, 0.86, streakN * 0.72 + fineStreak * 0.35);
          float baseMist = 1.0 - smoothstep(-3.2, -1.5, vWorldPos.y);
          float crest = smoothstep(-0.08, 0.36, vWorldPos.y);
          foam = clamp(wfEdge * 0.46 + baseMist * 0.42 + crest * 0.25, 0.0, 0.62);
        }

        // Deep clear sapphire-teal water body (restrained values -> zero chalky bloom!)
        float absorb = clamp(0.28 + 0.72 * (1.0 - ndv), 0.0, 1.0);
        vec3 bodyCol = mix(uShallowColor, uDeepColor, absorb * 0.72);
        bodyCol += mix(vec3(0.08, 0.26, 0.30), uSunColor * 0.22, 0.25) * cw * (vIsWaterfall > 0.5 ? 0.45 : 0.72);

        vec3 col = mix(bodyCol, skyRefl, clamp(fresnel * 0.88, 0.0, 0.88));

        // Crisp high-exponent specular sun sparkles
        vec3 H = normalize(uSunDir + V);
        float specSharp = pow(clamp(dot(N, H), 0.0, 1.0), 190.0) * 1.15;
        float specBroad = pow(clamp(dot(N, H), 0.0, 1.0), 32.0) * 0.10;
        col += uSunColor * (specSharp + specBroad);

        // Restrained misty foam (never blooms chalky white)
        vec3 foamCol = mix(vec3(0.46, 0.56, 0.62), uSunColor * 0.55, 0.22);
        col = mix(col, foamCol, foam);

        // Match exponential scene fog
        float dist = length(cameraPosition - vWorldPos);
        float fogF = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));

        // Crystal-clear looking down, reflective & opaque at grazing angles
        float alpha = mix(0.42, 0.86, clamp(fresnel * 1.15, 0.0, 1.0));
        alpha = max(alpha, vIsWaterfall > 0.5 ? 0.60 + foam * 0.28 : 0.0);
        alpha = clamp(alpha + foam * 0.22, 0.34, 0.90);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

// Technique 4a: Fake volumetric god-ray sunbeam planes
function createGodRays(scene, sharedUniforms, palette) {
  const group = new THREE.Group();
  group.name = 'volumetric_god_rays';

  const geo = new THREE.PlaneGeometry(5.6, 18.0, 1, 1);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: sharedUniforms.uTime,
      uSunColor: sharedUniforms.uSunColor,
      uOpacity: { value: palette.godRayOpacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      float rayHash(float x) { return fract(sin(x * 127.1) * 43758.5453); }
      float rayNoise(float x) {
        float i = floor(x);
        float f = fract(x);
        return mix(rayHash(i), rayHash(i + 1.0), f * f * (3.0 - 2.0 * f));
      }

      void main() {
        // Vertical & horizontal soft edge fade
        float vFade = smoothstep(0.0, 0.32, vUv.y) * (1.0 - smoothstep(0.68, 1.0, vUv.y));
        float hFade = smoothstep(0.0, 0.28, vUv.x) * (1.0 - smoothstep(0.72, 1.0, vUv.x));

        // Fresnel edge fade so planes vanish gently when viewed edge-on
        vec3 V = normalize(cameraPosition - vWorldPos);
        float facing = pow(abs(dot(normalize(vWorldNormal), V)), 1.45);

        // Scrolling shaft streaks
        float n1 = rayNoise(vUv.x * 7.5 + uTime * 0.08);
        float n2 = rayNoise(vUv.x * 15.0 - uTime * 0.12 + vUv.y * 1.4);
        float streak = mix(0.45, 1.0, n1 * 0.65 + n2 * 0.35);

        float alpha = vFade * hFade * facing * streak * uOpacity;
        gl_FragColor = vec4(uSunColor * 1.15, alpha);
      }
    `,
  });

  const placements = [
    { pos: [-4.6, 8.2, -2.5], rotY: -0.58, rotZ: 0.42, scale: [1.05, 1.05, 1] },
    { pos: [2.4, 8.8, -1.8], rotY: -0.45, rotZ: 0.40, scale: [1.22, 1.1, 1] },
    { pos: [6.0, 7.6, 3.2], rotY: -0.72, rotZ: 0.43, scale: [0.95, 0.95, 1] },
    { pos: [-0.8, 7.2, 2.2], rotY: 0.35, rotZ: 0.38, scale: [0.90, 0.92, 1] },
    { pos: [-6.8, 7.8, 2.6], rotY: -0.22, rotZ: 0.44, scale: [0.85, 0.95, 1] },
  ];

  const meshes = [];
  for (const p of placements) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...p.pos);
    m.rotation.set(0.12, p.rotY, p.rotZ);
    m.scale.set(...p.scale);
    m.renderOrder = 4;
    group.add(m);
    meshes.push(m);
  }
  scene.add(group);
  return { group, geo, mat, meshes };
}

// Technique 4b: Drifting height-mist ribbons hugging lower brook & cliff underside
function createHeightMistRibbons(scene, sharedUniforms, palette) {
  const group = new THREE.Group();
  group.name = 'height_mist_ribbons';

  const geo = new THREE.PlaneGeometry(1.0, 1.0, 1, 1);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: sharedUniforms.uTime,
      uMistColor: { value: new THREE.Color(palette.mistColor) },
      uOpacity: { value: palette.mistOpacity },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uMistColor;
      uniform float uOpacity;
      varying vec2 vUv;
      ${GLSL_FBM_HELPERS}
      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float rad = clamp(1.0 - dot(c, c), 0.0, 1.0);
        float edge = rad * rad;
        float wisp = qFbm2(vUv * vec2(3.6, 2.2) + vec2(uTime * 0.055, -uTime * 0.03));
        float alpha = edge * smoothstep(0.22, 0.85, wisp) * uOpacity;
        gl_FragColor = vec4(uMistColor, alpha);
      }
    `,
  });

  const specs = [
    // Low brook hugging wisps
    { pos: [0.2, 0.72, 1.8], sx: 5.2, sz: 4.8, phase: 0.0, speed: 0.22, amp: 0.45 },
    { pos: [0.0, 0.68, 5.4], sx: 4.6, sz: 4.2, phase: 1.7, speed: 0.19, amp: 0.42 },
    { pos: [-0.2, 0.76, -2.2], sx: 4.4, sz: 4.0, phase: 3.1, speed: 0.24, amp: 0.36 },
    // Cliff underside atmospheric ribbons
    { pos: [-5.8, -1.65, 6.2], sx: 11.5, sz: 7.4, phase: 0.8, speed: 0.11, amp: 0.75 },
    { pos: [6.4, -1.95, 5.6], sx: 12.2, sz: 7.8, phase: 2.5, speed: 0.10, amp: 0.82 },
    { pos: [0.4, -2.35, -7.8], sx: 13.5, sz: 7.2, phase: 4.2, speed: 0.09, amp: 0.90 },
  ];

  const ribbons = specs.map((sp) => {
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI * 0.5;
    m.position.set(...sp.pos);
    m.scale.set(sp.sx, sp.sz, 1);
    m.renderOrder = 3;
    group.add(m);
    return { mesh: m, baseX: sp.pos[0], baseY: sp.pos[1], baseZ: sp.pos[2], phase: sp.phase, speed: sp.speed, amp: sp.amp };
  });
  scene.add(group);
  return { group, geo, mat, ribbons };
}

// Technique 5: Zero-CDN Custom Half-Res Selective Emissive Bloom Post-Pass
function createBloomPipeline(renderer, initialWidth, initialHeight, palette) {
  let active = false;
  let useHalfFloat = false;
  const gl = renderer.getContext();
  const isWebGL2 = Boolean(renderer.capabilities?.isWebGL2);
  if (isWebGL2) {
    try {
      const extFloat = renderer.extensions.get('EXT_color_buffer_float');
      const extHalf = renderer.extensions.get('EXT_color_buffer_half_float');
      useHalfFloat = Boolean(extFloat || extHalf);
    } catch {
      useHalfFloat = false;
    }
  }
  const rtType = useHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType;

  const makeRT = (w, h, withDepth) =>
    new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), {
      type: rtType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: withDepth,
      stencilBuffer: false,
    });

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const bw = Math.max(1, Math.floor(initialWidth * dpr));
  const bh = Math.max(1, Math.floor(initialHeight * dpr));
  const hw = Math.max(1, Math.floor(bw * 0.5));
  const hh = Math.max(1, Math.floor(bh * 0.5));

  let sceneRT = null;
  let bloomRT1 = null;
  let bloomRT2 = null;
  let quadGeo = null;
  let brightMat = null;
  let blurMat = null;
  let compositeMat = null;
  let quadScene = null;
  let quadCam = null;
  let quadMesh = null;

  const initResources = () => {
    try {
      sceneRT = makeRT(bw, bh, true);
      bloomRT1 = makeRT(hw, hh, false);
      bloomRT2 = makeRT(hw, hh, false);

      // Verify framebuffer completeness on this GPU/SwiftShader driver
      const prevRT = renderer.getRenderTarget();
      renderer.setRenderTarget(sceneRT);
      const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      renderer.setRenderTarget(prevRT);
      if (status !== gl.FRAMEBUFFER_COMPLETE) {
        sceneRT.dispose(); bloomRT1.dispose(); bloomRT2.dispose();
        sceneRT = bloomRT1 = bloomRT2 = null;
        return false;
      }

      quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      quadScene = new THREE.Scene();
      quadGeo = new THREE.PlaneGeometry(2, 2);

      const passVert = `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `;

      brightMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tInput: { value: sceneRT.texture },
          uThreshold: { value: useHalfFloat ? palette.bloomThreshold : palette.bloomThresholdLDR },
        },
        vertexShader: passVert,
        fragmentShader: `
          uniform sampler2D tInput;
          uniform float uThreshold;
          varying vec2 vUv;
          void main() {
            vec3 col = texture2D(tInput, vUv).rgb;
            float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
            float knee = 0.22;
            float soft = clamp((luma - uThreshold + knee) / (2.0 * knee), 0.0, 1.0);
            soft = soft * soft * knee;
            float contrib = max(luma - uThreshold, soft) / max(luma, 0.0001);
            gl_FragColor = vec4(col * clamp(contrib, 0.0, 1.0), 1.0);
          }
        `,
      });

      blurMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tInput: { value: null },
          uStep: { value: new THREE.Vector2(1.5 / hw, 0.0) },
        },
        vertexShader: passVert,
        fragmentShader: `
          uniform sampler2D tInput;
          uniform vec2 uStep;
          varying vec2 vUv;
          void main() {
            vec3 sum = texture2D(tInput, vUv).rgb * 0.227027;
            sum += texture2D(tInput, vUv + uStep * 1.0).rgb * 0.1945946;
            sum += texture2D(tInput, vUv - uStep * 1.0).rgb * 0.1945946;
            sum += texture2D(tInput, vUv + uStep * 2.0).rgb * 0.1216216;
            sum += texture2D(tInput, vUv - uStep * 2.0).rgb * 0.1216216;
            sum += texture2D(tInput, vUv + uStep * 3.0).rgb * 0.054054;
            sum += texture2D(tInput, vUv - uStep * 3.0).rgb * 0.054054;
            sum += texture2D(tInput, vUv + uStep * 4.0).rgb * 0.016216;
            sum += texture2D(tInput, vUv - uStep * 4.0).rgb * 0.016216;
            gl_FragColor = vec4(sum, 1.0);
          }
        `,
      });

      compositeMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tScene: { value: sceneRT.texture },
          tBloom: { value: bloomRT1.texture },
          uBloomIntensity: { value: palette.bloomIntensity },
          uExposure: { value: palette.exposure },
          uVignette: { value: palette.vignetteStrength },
        },
        vertexShader: passVert,
        fragmentShader: `
          uniform sampler2D tScene;
          uniform sampler2D tBloom;
          uniform float uBloomIntensity;
          uniform float uExposure;
          uniform float uVignette;
          varying vec2 vUv;

          vec3 acesFilm(vec3 x) {
            float a = 2.51;
            float b = 0.03;
            float c = 2.43;
            float d = 0.59;
            float e = 0.14;
            return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
          }

          vec3 linearToSRGBExact(vec3 c) {
            vec3 lo = c * 12.92;
            vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
            return mix(lo, hi, step(vec3(0.0031308), c));
          }

          void main() {
            vec3 sceneCol = texture2D(tScene, vUv).rgb;
            vec3 bloomCol = texture2D(tBloom, vUv).rgb;
            vec3 hdr = (sceneCol + bloomCol * uBloomIntensity) * uExposure;
            vec3 mapped = acesFilm(hdr);

            // Gentle cinematic vignette
            float dist = length((vUv - 0.5) * vec2(1.18, 1.05));
            float vig = 1.0 - smoothstep(0.42, 1.15, dist) * uVignette;
            mapped *= vig;

            gl_FragColor = vec4(linearToSRGBExact(clamp(mapped, 0.0, 1.0)), 1.0);
          }
        `,
      });

      quadMesh = new THREE.Mesh(quadGeo, brightMat);
      quadScene.add(quadMesh);
      return true;
    } catch {
      return false;
    }
  };

  const supported = initResources();
  active = supported && initialWidth >= 768;

  const resize = (w, h, nextDpr) => {
    active = supported && w >= 768;
    if (!supported || !sceneRT || !bloomRT1 || !bloomRT2) return;
    const rw = Math.max(1, Math.floor(w * nextDpr));
    const rh = Math.max(1, Math.floor(h * nextDpr));
    const rhw = Math.max(1, Math.floor(rw * 0.5));
    const rhh = Math.max(1, Math.floor(rh * 0.5));
    sceneRT.setSize(rw, rh);
    bloomRT1.setSize(rhw, rhh);
    bloomRT2.setSize(rhw, rhh);
  };

  const applyPalette = (p) => {
    if (!supported) return;
    if (brightMat) brightMat.uniforms.uThreshold.value = useHalfFloat ? p.bloomThreshold : p.bloomThresholdLDR;
    if (compositeMat) {
      compositeMat.uniforms.uBloomIntensity.value = p.bloomIntensity;
      compositeMat.uniforms.uExposure.value = p.exposure;
      compositeMat.uniforms.uVignette.value = p.vignetteStrength;
    }
  };

  const render = (scene, camera) => {
    if (!active || !supported || !sceneRT) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      return;
    }
    const rhw = Math.max(1, bloomRT1.width);
    const rhh = Math.max(1, bloomRT1.height);

    // 1. Render main scene into linear sceneRT
    renderer.setRenderTarget(sceneRT);
    renderer.clear();
    renderer.render(scene, camera);

    // 2. Half-res bright-extract luminance threshold
    quadMesh.material = brightMat;
    brightMat.uniforms.tInput.value = sceneRT.texture;
    renderer.setRenderTarget(bloomRT1);
    renderer.render(quadScene, quadCam);

    // 3. Separable 9-tap Horizontal Gaussian blur
    quadMesh.material = blurMat;
    blurMat.uniforms.tInput.value = bloomRT1.texture;
    blurMat.uniforms.uStep.value.set(1.65 / rhw, 0.0);
    renderer.setRenderTarget(bloomRT2);
    renderer.render(quadScene, quadCam);

    // 4. Separable 9-tap Vertical Gaussian blur
    blurMat.uniforms.tInput.value = bloomRT2.texture;
    blurMat.uniforms.uStep.value.set(0.0, 1.65 / rhh);
    renderer.setRenderTarget(bloomRT1);
    renderer.render(quadScene, quadCam);

    // 5. Additive composite + ACES Filmic tone mapping + vignette + sRGB output
    quadMesh.material = compositeMat;
    compositeMat.uniforms.tScene.value = sceneRT.texture;
    compositeMat.uniforms.tBloom.value = bloomRT1.texture;
    renderer.setRenderTarget(null);
    renderer.render(quadScene, quadCam);
  };

  const dispose = () => {
    if (sceneRT) sceneRT.dispose();
    if (bloomRT1) bloomRT1.dispose();
    if (bloomRT2) bloomRT2.dispose();
    if (quadGeo) quadGeo.dispose();
    if (brightMat) brightMat.dispose();
    if (blurMat) blurMat.dispose();
    if (compositeMat) compositeMat.dispose();
  };

  return {
    resize,
    applyPalette,
    render,
    dispose,
    isActive: () => active,
  };
}

function enforcePixelTexturesAndMaterials(root, aoIntensity, sharedUniforms, palette) {
  const nearestProps = ['map', 'roughnessMap', 'metalnessMap', 'normalMap', 'emissiveMap'];
  const cutawayMats = [];
  const waterMaterials = [];
  const replacedMaterials = new Set();
  const fbmPatched = new Set();
  const foliagePatched = new Set();

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const objName = obj.name || '';
    const isCutaway = /house_roof_cutaway/i.test(objName);
    const isWaterNode = /^(island_water|barn_trough_water|garden_irrigation)$/i.test(objName) || /water|irrigation/i.test(objName);
    const isCloud = /cloud/i.test(objName);
    const isFoliageDetails = /foliage_details/i.test(objName);

    obj.castShadow = !isWaterNode && !isCloud;
    obj.receiveShadow = !isCloud;

    // Technique 3: Replace water mesh materials with custom animated GLSL ShaderMaterial
    if (isWaterNode) {
      const origMats = Array.isArray(obj.material) ? obj.material : [obj.material];
      origMats.forEach((om) => { if (om) replacedMaterials.add(om); });
      const isBrook = /island_water/i.test(objName);
      const wm = createWaterShaderMaterial(sharedUniforms, palette, isBrook);
      obj.material = wm;
      waterMaterials.push(wm);
      return;
    }

    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (!m) continue;
      const mName = m.name || '';
      const isMatCutout = isFoliageDetails || /Mat_VoxelCutout/i.test(mName);
      const isMatFoliage = /Mat_VoxelFoliage/i.test(mName);
      const isMatCutaway = isCutaway || /Mat_VoxelCutaway/i.test(mName);
      const isMatBakedOrDyn = /Mat_VoxelBaked|Mat_VoxelDynamic/i.test(mName);

      for (const p of nearestProps) {
        const tex = m[p];
        if (tex) {
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
          tex.generateMipmaps = false;
          tex.needsUpdate = true;
        }
      }
      if (m.aoMap) {
        m.aoMap.magFilter = THREE.LinearFilter;
        m.aoMap.minFilter = THREE.LinearFilter;
        m.aoMapIntensity = aoIntensity;
        m.aoMap.needsUpdate = true;
      }

      if (isCloud || /Mat_VoxelClouds/i.test(mName)) {
        m.transparent = true;
        m.depthWrite = false;
        m.opacity = 0.72;
        continue;
      }

      if (isMatCutout) {
        // Technique 2: Alpha-cutout foliage with crisp shadows & zero sorting glitches
        m.alphaTest = 0.45;
        m.side = THREE.DoubleSide;
        m.transparent = false;
        m.depthWrite = true;
        if (!foliagePatched.has(m)) {
          foliagePatched.add(m);
          applyFoliageWindSssShader(m, sharedUniforms, true);
        }
        continue;
      }

      if (isMatFoliage) {
        if (!foliagePatched.has(m)) {
          foliagePatched.add(m);
          applyFoliageWindSssShader(m, sharedUniforms, false);
        }
        continue;
      }

      if (isMatCutaway) {
        m.transparent = true;
        m.opacity = 1.0;
        if (!cutawayMats.includes(m)) cutawayMats.push(m);
      }

      if ((isMatBakedOrDyn || isMatCutaway) && !fbmPatched.has(m)) {
        fbmPatched.add(m);
        applyWorldFbmShader(m, sharedUniforms);
      }
    }
  });

  return { cutawayMats, waterMaterials, replacedMaterials };
}

function buildTerrainHeightSampler(islandObj) {
  const GRID = 64;
  const MIN_X = -12.5;
  const MAX_X = 12.5;
  const MIN_Z = -11.0;
  const MAX_Z = 11.0;
  const heights = new Float32Array(GRID * GRID);
  heights.fill(0.55);

  if (!islandObj) {
    return () => 0.55;
  }

  islandObj.updateMatrixWorld(true);
  const rc = new THREE.Raycaster();
  const origin = new THREE.Vector3();
  const down = new THREE.Vector3(0, -1, 0);

  for (let gz = 0; gz < GRID; gz++) {
    const z = MIN_Z + (gz / (GRID - 1)) * (MAX_Z - MIN_Z);
    for (let gx = 0; gx < GRID; gx++) {
      const x = MIN_X + (gx / (GRID - 1)) * (MAX_X - MIN_X);
      origin.set(x, 14, z);
      rc.set(origin, down);
      const hits = rc.intersectObject(islandObj, false);
      if (hits.length > 0) {
        heights[gz * GRID + gx] = hits[0].point.y;
      }
    }
  }

  return (x, z) => {
    const fx = clamp(((x - MIN_X) / (MAX_X - MIN_X)) * (GRID - 1), 0, GRID - 1.001);
    const fz = clamp(((z - MIN_Z) / (MAX_Z - MIN_Z)) * (GRID - 1), 0, GRID - 1.001);
    const ix = Math.floor(fx);
    const iz = Math.floor(fz);
    const tx = fx - ix;
    const tz = fz - iz;
    const h00 = heights[iz * GRID + ix];
    const h10 = heights[iz * GRID + ix + 1];
    const h01 = heights[(iz + 1) * GRID + ix];
    const h11 = heights[(iz + 1) * GRID + ix + 1];
    const hx0 = h00 + (h10 - h00) * tx;
    const hx1 = h01 + (h11 - h01) * tx;
    return hx0 + (hx1 - hx0) * tz;
  };
}

function bindJoints(rootObj, prefix) {
  if (!rootObj) return null;
  return {
    root: rootObj,
    head: findNode(rootObj, `${prefix}_head_pivot`),
    neck: findNode(rootObj, `${prefix}_neck_pivot`),
    tail: findNode(rootObj, `${prefix}_tail_pivot`),
    armL: findNode(rootObj, `${prefix}_arm_l_pivot`),
    armR: findNode(rootObj, `${prefix}_arm_r_pivot`),
    legL: findNode(rootObj, `${prefix}_leg_l_pivot`),
    legR: findNode(rootObj, `${prefix}_leg_r_pivot`),
    wingL: findNode(rootObj, `${prefix}_wing_l_pivot`),
    wingR: findNode(rootObj, `${prefix}_wing_r_pivot`),
    legFL: findNode(rootObj, `${prefix}_leg_fl_pivot`),
    legFR: findNode(rootObj, `${prefix}_leg_fr_pivot`),
    legBL: findNode(rootObj, `${prefix}_leg_bl_pivot`),
    legBR: findNode(rootObj, `${prefix}_leg_br_pivot`),
  };
}

export async function mountSanctuary3D(
  containerEl,
  { glbUrl, stateMetrics = {}, theme = 'dark', onSelectZone = null } = {}
) {
  if (!containerEl || !glbUrl || typeof window === 'undefined') {
    throw new Error('mountSanctuary3D requires containerEl and glbUrl');
  }

  let disposed = false;
  let activeTheme = theme === 'light' ? 'light' : 'dark';
  const palette = THEMES[activeTheme];

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(palette.fogColor, palette.fogDensity);

  const width = Math.max(1, containerEl.clientWidth || window.innerWidth || 390);
  const height = Math.max(1, containerEl.clientHeight || 420);

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 260);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'default',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = palette.exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const canvas = renderer.domElement;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  canvas.style.touchAction = 'none';
  canvas.setAttribute('aria-label', 'Interactive Minecraft Voxel Farmhouse Sanctuary');
  containerEl.appendChild(canvas);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.minPolarAngle = 0.22;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 2.4;
  controls.maxDistance = 42.0;

  const rmq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reducedMotion = Boolean(rmq && rmq.matches);

  // Lights (expanded frustum for v6 archipelago)
  const hemiLight = new THREE.HemisphereLight(palette.hemiSky, palette.hemiGround, palette.hemiIntensity);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(palette.sunColor, palette.sunIntensity);
  sunLight.position.set(18, 19, 14);
  sunLight.castShadow = true;
  const shadowSize = width >= 768 ? 2048 : 1024;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 58;
  sunLight.shadow.camera.left = -17;
  sunLight.shadow.camera.right = 17;
  sunLight.shadow.camera.top = 17;
  sunLight.shadow.camera.bottom = -17;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.032;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(palette.rimColor, palette.rimIntensity);
  rimLight.position.set(-14, 10, -13);
  scene.add(rimLight);

  const hearthLight = new THREE.PointLight(palette.hearthColor, palette.hearthIntensity, 8.5, 1.65);
  hearthLight.position.set(-7.3, 2.1, -4.0);
  scene.add(hearthLight);

  const barnLight = new THREE.PointLight(palette.barnLightColor, palette.barnLightIntensity, 8.5, 1.75);
  barnLight.position.set(5.4, 2.8, -3.5);
  scene.add(barnLight);

  // Shared shader uniforms driven every frame
  const sharedUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: sunLight.position.clone().normalize() },
    uSunColor: { value: new THREE.Color(palette.sunColor) },
    uSssStrength: { value: palette.sssStrength },
    uEnvMap: { value: null },
    uHasEnvMap: { value: 0.0 },
  };

  // Sky & Cycles Equirectangular Physical IBL
  const sky = createSkyDome(135, palette);
  scene.add(sky.mesh);
  let skyPanoMesh = null;
  let skyPanoTex = null;
  const texLoader = new THREE.TextureLoader();
  let envRT = buildProceduralIBL(renderer, palette);
  scene.environment = envRT.texture;
  scene.environmentIntensity = palette.envIntensity;

  const loadedSkyCache = new Map();
  const applyCyclesSkyPano = (url, p) => {
    if (!url || disposed) return;
    const bindTex = (tex) => {
      if (disposed || !tex) return;
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      skyPanoTex = tex;
      sharedUniforms.uEnvMap.value = tex;
      sharedUniforms.uHasEnvMap.value = 1.0;
      if (!skyPanoMesh) {
        const pg = new THREE.SphereGeometry(132, 40, 24);
        const pm = new THREE.MeshBasicMaterial({
          map: tex,
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
        });
        skyPanoMesh = new THREE.Mesh(pg, pm);
        skyPanoMesh.rotation.y = Math.PI * 0.72;
        skyPanoMesh.position.y = -34;
        skyPanoMesh.renderOrder = -9;
        scene.add(skyPanoMesh);
      } else {
        skyPanoMesh.material.map = tex;
        skyPanoMesh.material.needsUpdate = true;
      }
      sky.mesh.visible = false;
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const nextRT = pmrem.fromEquirectangular(tex);
      pmrem.dispose();
      if (envRT) envRT.dispose();
      envRT = nextRT;
      scene.environment = envRT.texture;
      scene.environmentIntensity = p.envIntensity;
      if (reducedMotion) renderOnce();
    };
    if (loadedSkyCache.has(url)) {
      bindTex(loadedSkyCache.get(url));
      return;
    }
    texLoader.load(
      url,
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        loadedSkyCache.set(url, tex);
        if (THEMES[activeTheme].skyPanoUrl === url) {
          bindTex(tex);
        }
      },
      undefined,
      () => {
        // Keep shader sky dome fallback silently if JPEG fails to load
      }
    );
  };
  applyCyclesSkyPano(palette.skyPanoUrl, palette);

  // Shared sprite textures
  const glowSprite = makeSoftGlowSprite();
  const mistTex = makeMistTexture();

  // Twinkling Twilight Starfield
  const STAR_COUNT = 96;
  const starPos = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    const theta = (i * 2.39996) % (Math.PI * 2);
    const elev = 0.22 + ((i * 73) % 100) / 145;
    const r = 112;
    starPos[i * 3] = Math.cos(theta) * Math.cos(elev) * r;
    starPos[i * 3 + 1] = Math.sin(elev) * r;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(elev) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xfff3dc,
    map: glowSprite,
    size: 1.25,
    transparent: true,
    opacity: palette.starOpacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const starField = new THREE.Points(starGeo, starMat);
  starField.renderOrder = -8;
  scene.add(starField);

  // Drifting Golden Fireflies around Great Tree, garden & brook
  const FIREFLY_COUNT = 42;
  const ffPos = new Float32Array(FIREFLY_COUNT * 3);
  const ffSeed = new Float32Array(FIREFLY_COUNT * 4);
  for (let i = 0; i < FIREFLY_COUNT; i++) {
    const ang = (i / FIREFLY_COUNT) * Math.PI * 2 + i * 0.37;
    const rad = 2.0 + ((i * 37) % 100) / 12.5;
    const baseY = 1.2 + ((i * 29) % 100) / 28;
    ffSeed[i * 4] = ang;
    ffSeed[i * 4 + 1] = rad;
    ffSeed[i * 4 + 2] = baseY;
    ffSeed[i * 4 + 3] = i * 1.17;
    ffPos[i * 3] = Math.cos(ang) * rad;
    ffPos[i * 3 + 1] = baseY;
    ffPos[i * 3 + 2] = Math.sin(ang) * rad;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({
    color: 0xffd275,
    map: glowSprite,
    size: 0.36,
    transparent: true,
    opacity: palette.fireflyOpacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  fireflies.frustumCulled = false;
  scene.add(fireflies);

  // Technique 4c: 240 slow-drifting sunlit golden dust motes
  const DUST_COUNT = 240;
  const dustPos = new Float32Array(DUST_COUNT * 3);
  const dustSeed = new Float32Array(DUST_COUNT * 4);
  for (let i = 0; i < DUST_COUNT; i++) {
    const h1 = ((i * 16807) % 2147483) / 2147483;
    const h2 = ((i * 48271 + 193) % 2147483) / 2147483;
    const h3 = ((i * 69621 + 911) % 2147483) / 2147483;
    const h4 = ((i * 12289 + 577) % 2147483) / 2147483;
    const bx = (h1 * 2 - 1) * 11.2;
    const by = 0.85 + h2 * 6.8;
    const bz = (h3 * 2 - 1) * 9.8;
    dustSeed[i * 4] = bx;
    dustSeed[i * 4 + 1] = by;
    dustSeed[i * 4 + 2] = bz;
    dustSeed[i * 4 + 3] = h4 * Math.PI * 2;
    dustPos[i * 3] = bx;
    dustPos[i * 3 + 1] = by;
    dustPos[i * 3 + 2] = bz;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: palette.sunColor,
    map: glowSprite,
    size: 0.22,
    transparent: true,
    opacity: palette.dustOpacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dustMotes = new THREE.Points(dustGeo, dustMat);
  dustMotes.frustumCulled = false;
  scene.add(dustMotes);

  // Technique 4a & 4b: God-ray sunbeam planes & height-mist ribbons
  const godRays = createGodRays(scene, sharedUniforms, palette);
  const mistRibbons = createHeightMistRibbons(scene, sharedUniforms, palette);

  // Technique 5: Custom half-res selective Emissive Bloom post-pass
  const bloom = createBloomPipeline(renderer, width, height, palette);

  const cleanupEarly = () => {
    disposed = true;
    controls.dispose();
    sky.geo.dispose();
    sky.mat.dispose();
    if (skyPanoMesh) {
      skyPanoMesh.geometry.dispose();
      skyPanoMesh.material.dispose();
    }
    loadedSkyCache.forEach((t) => t.dispose());
    starGeo.dispose();
    starMat.dispose();
    ffGeo.dispose();
    ffMat.dispose();
    dustGeo.dispose();
    dustMat.dispose();
    godRays.geo.dispose();
    godRays.mat.dispose();
    mistRibbons.geo.dispose();
    mistRibbons.mat.dispose();
    glowSprite.dispose();
    mistTex.dispose();
    bloom.dispose();
    if (envRT) envRT.dispose();
    renderer.dispose();
    if (typeof renderer.forceContextLoss === 'function') {
      try { renderer.forceContextLoss(); } catch { /* ignore */ }
    }
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
  };

  // Load v6 GLB
  const loader = new GLTFLoader();
  let gltf = null;
  try {
    gltf = await loader.loadAsync(glbUrl);
  } catch (err) {
    cleanupEarly();
    throw err;
  }

  if (disposed) {
    if (gltf && gltf.scene) disposeObjectTree(gltf.scene);
    throw new Error('mountSanctuary3D disposed during load');
  }

  const root = gltf.scene;
  scene.add(root);
  root.updateMatrixWorld(true);

  const { cutawayMats, waterMaterials, replacedMaterials } = enforcePixelTexturesAndMaterials(
    root,
    palette.aoIntensity,
    sharedUniforms,
    palette
  );

  // Discover Blender-authored v6 nodes
  const islandBase = findNode(root, 'island_base');
  const cloudSea = findNode(root, 'cloud_sea');
  const houseGroup = findNode(root, 'house_group');
  const houseRoof = findNode(root, 'house_roof_cutaway');
  const houseInterior = findNode(root, 'house_interior');
  const chimneyEmitter = findNode(root, 'chimney_emitter');
  const hearthAnchor = findNode(root, 'hearth_light_anchor');
  const barnGroup = findNode(root, 'barn_group');
  const windmillRotor = findNode(root, 'barn_windmill_rotor');
  const gardenGroup = findNode(root, 'garden_group');
  const soilDry = findNode(root, 'garden_soil_dry');
  const soilWet = findNode(root, 'garden_soil_wet');
  const studyPavilion = findNode(root, 'study_pavilion');
  const waterfallAnchor = findNode(root, 'halo_waterfall_base');
  const treeStages = [1, 2, 3, 4, 5].map((s) => findNode(root, `tree_stage_${s}`));

  const crops = [];
  for (let i = 1; i <= 16; i++) {
    const c = findNode(root, `crop_${String(i).padStart(2, '0')}`);
    if (c) crops.push({ obj: c, phase: i * 0.71, baseScaleY: 1.0 });
  }

  const getWorldPos = (node, fallback) => {
    if (!node) return fallback.clone();
    const v = new THREE.Vector3();
    node.getWorldPosition(v);
    return v;
  };
  const smokeOrigin = getWorldPos(chimneyEmitter, new THREE.Vector3(-8.4, 5.2, -4.0));
  const hearthOrigin = getWorldPos(hearthAnchor, new THREE.Vector3(-7.3, 1.9, -4.0));
  hearthLight.position.copy(hearthOrigin);
  const houseOrigin = getWorldPos(houseGroup, new THREE.Vector3(-5.6, 1.1, -3.8));
  const gardenOrigin = getWorldPos(gardenGroup, new THREE.Vector3(-5.4, 0.55, 3.2));
  const barnOrigin = getWorldPos(barnGroup, new THREE.Vector3(5.4, 0.55, -4.2));
  const waterfallOrigin = getWorldPos(waterfallAnchor, new THREE.Vector3(-0.3, -2.95, 8.6));
  const roofBaseY = houseRoof ? houseRoof.position.y : 0;
  const cloudBaseY = cloudSea ? cloudSea.position.y : 0;

  // Heightfield sampler from expanded v6 terrain mesh
  const getGroundY = buildTerrainHeightSampler(islandBase);
  const treeBaseY = treeStages[0]
    ? getWorldPos(treeStages[0], new THREE.Vector3(ZONE_CENTERS.tree.x, 1.1, ZONE_CENTERS.tree.z)).y + 0.18
    : getGroundY(ZONE_CENTERS.tree.x, ZONE_CENTERS.tree.z) + 0.18;

  let houseFloorY = houseOrigin.y + 0.30;
  if (houseInterior) {
    const ib = new THREE.Box3().setFromObject(houseInterior);
    houseFloorY = ib.min.y + 0.12;
  }

  // Technique 6: Auto-discover all Blender halo_* empties (excluding halo_waterfall_base)
  const lanternHalos = [];
  root.traverse((obj) => {
    if (!obj.name || !obj.name.startsWith('halo_')) return;
    if (obj.name === 'halo_waterfall_base') return;

    const isHearth = /hearth/i.test(obj.name);
    const isWindow = /win_/i.test(obj.name);
    const isLamp = /lamp_/i.test(obj.name);
    const isKnoll = /tree_knoll/i.test(obj.name);

    const color = isHearth ? 0xff9f42 : isWindow ? 0xffd98a : isLamp ? 0xffcc70 : 0xffc662;
    const baseSize = isHearth ? 1.85 : isWindow ? 1.45 : isKnoll ? 0.95 : isLamp ? 1.25 : 1.35;
    const baseOpacity = isHearth ? 0.56 : isWindow ? 0.34 : isKnoll ? 0.52 : 0.48;

    const sm = new THREE.SpriteMaterial({
      map: glowSprite,
      color,
      transparent: true,
      opacity: baseOpacity * palette.haloScale,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(sm);
    sprite.scale.set(baseSize, baseSize, 1);
    sprite.renderOrder = 5;
    // Parent directly to the anchor empty so halo_tree_knoll hides when tree_stage_1 hides
    obj.add(sprite);

    lanternHalos.push({
      name: obj.name,
      sprite,
      mat: sm,
      baseSize,
      baseOpacity,
      phase: lanternHalos.length * 1.37 + 0.4,
      speed: 2.2 + (lanternHalos.length % 4) * 0.55,
    });
  });

  // Technique 3b: Rising mist puffs spawned at halo_waterfall_base anchor
  const MIST_COUNT = 28;
  const wfMistPos = new Float32Array(MIST_COUNT * 3);
  const wfMistData = Array.from({ length: MIST_COUNT }, (_, i) => ({
    age: (i / MIST_COUNT) * 3.2,
    maxAge: 2.6 + (i % 5) * 0.25,
    ox: ((i * 37) % 100 / 100 - 0.5) * 1.45,
    oz: ((i * 53) % 100 / 100 - 0.5) * 0.85,
    vy: 0.55 + (i % 4) * 0.14,
    driftX: ((i * 29) % 100 / 100 - 0.5) * 0.42,
    driftZ: 0.18 + (i % 3) * 0.12,
  }));
  const wfMistGeo = new THREE.BufferGeometry();
  wfMistGeo.setAttribute('position', new THREE.BufferAttribute(wfMistPos, 3));
  const wfMistMat = new THREE.PointsMaterial({
    color: 0xdff2ff,
    map: mistTex,
    size: 1.65,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const wfMistPoints = new THREE.Points(wfMistGeo, wfMistMat);
  wfMistPoints.frustumCulled = false;
  wfMistPoints.renderOrder = 4;
  scene.add(wfMistPoints);

  // Zone Hit Proxies sized & positioned for v6 architecture
  const hitGroup = new THREE.Group();
  hitGroup.name = 'zone_hit_proxies';
  scene.add(hitGroup);
  const hitMeshes = [];
  const addHitBox = (zoneId, label, pos, size) => {
    const g = new THREE.BoxGeometry(size[0], size[1], size[2]);
    const m = new THREE.MeshBasicMaterial({ visible: false });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.userData = { zoneId, label };
    hitGroup.add(mesh);
    hitMeshes.push(mesh);
  };
  addHitBox('house', 'Farmhouse', [-5.6, 2.5, -3.8], [6.4, 4.2, 5.2]);
  addHitBox('shed', 'Animal Barn', [5.4, 2.0, -3.0], [6.8, 3.6, 5.8]);
  addHitBox('garden', 'Farmland', [-5.4, 1.1, 3.2], [4.6, 1.9, 4.2]);
  const treeHitMesh = (() => {
    const g = new THREE.BoxGeometry(3.8, 4.8, 3.8);
    const m = new THREE.MeshBasicMaterial({ visible: false });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(ZONE_CENTERS.tree.x, treeBaseY + 1.6, ZONE_CENTERS.tree.z);
    mesh.userData = { zoneId: 'tree', label: 'Sanctuary Tree' };
    hitGroup.add(mesh);
    hitMeshes.push(mesh);
    return mesh;
  })();
  addHitBox('mindset', 'Study Pavilion', [-0.2, 1.3, 6.6], [3.6, 2.4, 2.8]);

  const tagZoneRecursive = (node, zoneId, label, animalRef = null) => {
    if (!node) return;
    node.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.zoneId = zoneId;
        obj.userData.label = label;
        if (animalRef) obj.userData.animalRef = animalRef;
      }
    });
  };
  tagZoneRecursive(houseGroup, 'house', 'Farmhouse');
  tagZoneRecursive(barnGroup, 'shed', 'Animal Barn');
  tagZoneRecursive(gardenGroup, 'garden', 'Farmland');
  tagZoneRecursive(studyPavilion, 'mindset', 'Study Pavilion');
  treeStages.forEach((t) => tagZoneRecursive(t, 'tree', 'Sanctuary Tree'));

  // Bind Articulated Family Entities
  const familyConfigs = [
    { key: 'mohnish', name: 'char_mohnish', speed: 1.18, phase: 0.0 },
    { key: 'partner', name: 'char_partner', speed: 1.12, phase: 1.4 },
    { key: 'child1', name: 'char_child_1', speed: 1.58, phase: 2.3 },
    { key: 'child2', name: 'char_child_2', speed: 1.68, phase: 3.8 },
  ];
  const familyActors = familyConfigs.map((cfg) => {
    const joints = bindJoints(findNode(root, cfg.name), cfg.name);
    if (joints?.root) tagZoneRecursive(joints.root, 'house', 'Family');
    const wps = FAMILY_OUTDOOR_WAYPOINTS[cfg.key];
    return {
      ...cfg,
      joints,
      wps,
      wpIdx: 0,
      pauseTimer: 1.2 + cfg.phase * 0.4,
      velX: 0,
      velZ: 0,
      hopY: 0,
      hopVel: 0,
      movedDist: 0,
    };
  }).filter((a) => a.joints && a.joints.root);

  // Bind Spacious Free-Roaming Farm Animals (3 horses, 2 dogs, 2 cats, 5 chickens, 2 sheep)
  const makeRoamer = (name, zoneId, bounds, speed, species, phase = 0, extra = {}) => {
    const joints = bindJoints(findNode(root, name), name);
    if (!joints || !joints.root) return null;
    const actor = {
      name,
      species,
      zoneId,
      joints,
      bounds,
      speed,
      phase,
      targetX: joints.root.position.x,
      targetZ: joints.root.position.z,
      pauseTimer: 0.8 + phase,
      grazeWeight: 0,
      grazing: false,
      hopY: 0,
      hopVel: 0,
      excitedTimer: 0,
      baseScaleY: joints.root.scale.y || 1,
      ...extra,
    };
    tagZoneRecursive(joints.root, zoneId, name, actor);
    return actor;
  };

  // Pasture interior cleared safely inside fence posts: X in [3.15, 7.65], Z in [-2.75, -0.82]
  const horses = [
    makeRoamer('animal_horse_chestnut', 'shed', { minX: 3.15, maxX: 5.55, minZ: -2.75, maxZ: -0.82 }, 0.72, 'horse', 0.2),
    makeRoamer('animal_horse_golden', 'shed', { minX: 4.85, maxX: 7.55, minZ: -2.65, maxZ: -0.82 }, 0.68, 'horse', 1.7),
    makeRoamer('animal_horse_dapple', 'shed', { minX: 3.65, maxX: 6.75, minZ: -2.35, maxZ: -0.68 }, 0.64, 'horse', 3.1),
  ].filter(Boolean);

  const chickens = [1, 2, 3, 4, 5].map((i) =>
    makeRoamer(`animal_chicken_${i}`, 'shed', { minX: 6.15, maxX: 8.95, minZ: -2.95, maxZ: -0.78 }, 0.76, 'chicken', i * 0.9)
  ).filter(Boolean);

  const dogs = [
    makeRoamer('animal_dog', 'house', { minX: -3.95, maxX: -1.15, minZ: -1.05, maxZ: 2.05 }, 1.48, 'dog', 0.5),
    makeRoamer('animal_dog_2', 'mindset', { minX: 1.35, maxX: 4.15, minZ: 0.45, maxZ: 3.35 }, 1.42, 'dog', 2.2),
  ].filter(Boolean);

  const cats = [
    makeRoamer(
      'animal_cat_1',
      'house',
      { minX: -7.1, maxX: -3.25, minZ: -1.45, maxZ: 0.75 },
      1.02,
      'cat',
      0.8,
      { key: 'cat1' }
    ),
    makeRoamer(
      'animal_cat_2',
      'garden',
      { minX: -4.2, maxX: -1.85, minZ: 0.85, maxZ: 4.15 },
      0.96,
      'cat',
      2.6,
      { key: 'cat2' }
    ),
  ].filter(Boolean);

  const sheep = [1, 2].map((i) =>
    makeRoamer(`animal_sheep_${i}`, 'tree', { minX: 2.35, maxX: 4.95, minZ: 3.15, maxZ: 5.85 }, 0.48, 'sheep', i * 2.1)
  ).filter(Boolean);

  const allAnimals = [...horses, ...chickens, ...dogs, ...cats, ...sheep];

  // 3 Physics-Driven Instanced Particle Layers (smoke, 3D hearts, action/sparkle FX)
  const MAX_SMOKE = 52;
  const MAX_HEARTS = 36;
  const MAX_FX = 96;

  const smokeGeo = new THREE.BoxGeometry(1, 1, 1);
  const smokeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    roughness: 1.0,
    metalness: 0.0,
  });
  const smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, MAX_SMOKE);
  smokeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  smokeMesh.frustumCulled = false;
  scene.add(smokeMesh);

  const heartGeo = createVoxelHeartGeometry();
  const heartMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0x8e2c32),
    emissiveIntensity: 0.72,
    roughness: 0.42,
    metalness: 0.0,
  });
  const heartMesh = new THREE.InstancedMesh(heartGeo, heartMat, MAX_HEARTS);
  heartMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  heartMesh.frustumCulled = false;
  scene.add(heartMesh);

  const fxGeo = new THREE.BoxGeometry(1, 1, 1);
  const fxMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false });
  const fxMesh = new THREE.InstancedMesh(fxGeo, fxMat, MAX_FX);
  fxMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fxMesh.frustumCulled = false;
  scene.add(fxMesh);

  const makePool = (count, defaultKind) =>
    Array.from({ length: count }, () => ({
      active: false,
      kind: defaultKind,
      x: 0, y: -99, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0,
      rvx: 0, rvy: 0,
      age: 0,
      maxAge: 3,
      size0: 0.14,
      size1: 0.45,
      bounces: 0,
      color: new THREE.Color(palette.smokeColor),
    }));

  const smokePool = makePool(MAX_SMOKE, 'smoke');
  const heartPool = makePool(MAX_HEARTS, 'love');
  const fxPool = makePool(MAX_FX, 'water');
  let nextSmoke = 0;
  let nextHeart = 0;
  let nextFx = 0;

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const initPoolMesh = (mesh, count) => {
    dummy.position.set(0, -100, 0);
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    for (let i = 0; i < count; i++) {
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tmpColor.setHex(0xffffff));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  initPoolMesh(smokeMesh, MAX_SMOKE);
  initPoolMesh(heartMesh, MAX_HEARTS);
  initPoolMesh(fxMesh, MAX_FX);

  const spawnParticle = (spec) => {
    let p;
    if (spec.kind === 'smoke') {
      p = smokePool[nextSmoke];
      nextSmoke = (nextSmoke + 1) % MAX_SMOKE;
    } else if (spec.kind === 'love') {
      p = heartPool[nextHeart];
      nextHeart = (nextHeart + 1) % MAX_HEARTS;
    } else {
      p = fxPool[nextFx];
      nextFx = (nextFx + 1) % MAX_FX;
    }
    p.active = true;
    p.kind = spec.kind;
    p.x = spec.x;
    p.y = spec.y;
    p.z = spec.z;
    p.vx = spec.vx || 0;
    p.vy = spec.vy || 0;
    p.vz = spec.vz || 0;
    p.rx = spec.kind === 'love' ? 0 : Math.random() * Math.PI;
    p.ry = spec.kind === 'love' ? (Math.random() - 0.5) * 0.5 : Math.random() * Math.PI;
    p.rvx = spec.kind === 'love' ? 0 : (Math.random() - 0.5) * 1.8;
    p.rvy = spec.kind === 'love' ? (Math.random() - 0.5) * 1.6 : (Math.random() - 0.5) * 1.8;
    p.age = 0;
    p.maxAge = spec.maxAge || 3.0;
    p.size0 = spec.size0 || 0.14;
    p.size1 = spec.size1 || 0.45;
    p.bounces = 0;
    p.color.setHex(spec.color);
    return p;
  };

  function spawnTreeGrowthBurst(stage) {
    const cx = ZONE_CENTERS.tree.x;
    const cz = ZONE_CENTERS.tree.z;
    const spread = 0.55 + stage * 0.42;
    const hBase = treeBaseY + 0.4 + stage * 0.35;
    const count = 22 + stage * 5;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.35;
      const spd = 0.65 + Math.random() * (0.65 + stage * 0.25);
      spawnParticle({
        kind: 'sparkle',
        x: cx + Math.cos(ang) * spread * (0.25 + Math.random() * 0.6),
        y: hBase + Math.random() * (0.5 + stage * 0.35),
        z: cz + Math.sin(ang) * spread * (0.25 + Math.random() * 0.6),
        vx: Math.cos(ang) * spd,
        vy: 1.35 + Math.random() * 1.45,
        vz: Math.sin(ang) * spd,
        maxAge: 1.6 + Math.random() * 0.9,
        size0: 0.11 + (i % 3) * 0.03,
        size1: 0.02,
        color: i % 3 === 0 ? 0xffde75 : i % 3 === 1 ? 0xf5b94c : 0x9ce05a,
      });
    }
  }

  function triggerActionFX(kind) {
    if (kind === 'water') {
      for (let i = 0; i < 34; i++) {
        const ang = (i / 34) * Math.PI * 2 + Math.random() * 0.25;
        const spd = 0.9 + Math.random() * 1.6;
        spawnParticle({
          kind: 'water',
          x: gardenOrigin.x + (Math.random() - 0.5) * 1.2,
          y: gardenOrigin.y + 1.0,
          z: gardenOrigin.z + (Math.random() - 0.5) * 1.2,
          vx: Math.cos(ang) * spd,
          vy: 2.9 + Math.random() * 1.9,
          vz: Math.sin(ang) * spd,
          maxAge: 1.45 + Math.random() * 0.45,
          size0: 0.10,
          size1: 0.06,
          color: i % 2 === 0 ? 0x4cc4e6 : 0x9ce8ff,
        });
      }
      crops.forEach((c) => {
        c.baseScaleY = Math.min(1.24, c.baseScaleY + 0.06);
      });
    } else if (kind === 'feed') {
      for (let i = 0; i < 30; i++) {
        spawnParticle({
          kind: 'feed',
          x: barnOrigin.x + (Math.random() - 0.5) * 1.5,
          y: barnOrigin.y + 1.25,
          z: barnOrigin.z + 1.4 + (Math.random() - 0.5) * 0.7,
          vx: (Math.random() - 0.5) * 1.9,
          vy: 2.2 + Math.random() * 1.6,
          vz: 0.9 + Math.random() * 1.3,
          maxAge: 1.65 + Math.random() * 0.35,
          size0: 0.11,
          size1: 0.06,
          color: i % 2 === 0 ? 0xf2c95e : 0xd9a13b,
        });
      }
      for (const a of [...horses, ...chickens]) {
        if (!a.joints.root.visible) continue;
        a.hopVel = a.species === 'horse' ? 2.85 : 3.2;
        a.excitedTimer = 2.8;
        spawnParticle({
          kind: 'love',
          x: a.joints.root.position.x,
          y: a.joints.root.position.y + (a.species === 'horse' ? 1.55 : 0.75),
          z: a.joints.root.position.z,
          vx: (Math.random() - 0.5) * 0.2,
          vy: 0.82,
          vz: (Math.random() - 0.5) * 0.2,
          maxAge: 2.1,
          size0: 0.28,
          size1: 0.12,
          color: 0xe2585b,
        });
      }
    } else if (kind === 'love') {
      const originX = activeZone === 'house' ? houseOrigin.x : (familyActors[0]?.joints.root.position.x || 0);
      const originY = activeZone === 'house' ? houseFloorY + 1.4 : 1.75;
      const originZ = activeZone === 'house' ? houseOrigin.z : (familyActors[0]?.joints.root.position.z || 0);
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2;
        spawnParticle({
          kind: 'love',
          x: originX + Math.cos(ang) * (0.35 + Math.random() * 1.1),
          y: originY + Math.random() * 0.35,
          z: originZ + Math.sin(ang) * (0.35 + Math.random() * 1.1),
          vx: Math.cos(ang) * 0.2,
          vy: 0.72 + Math.random() * 0.45,
          vz: Math.sin(ang) * 0.2,
          maxAge: 2.3 + Math.random() * 0.7,
          size0: 0.34,
          size1: 0.14,
          color: i % 3 === 0 ? 0xf2c97d : 0xe24d54,
        });
      }
      familyActors.forEach((f) => { f.hopVel = 2.15; });
      cats.forEach((c) => { c.excitedTimer = 2.5; c.hopVel = 1.65; });
    }
  }

  // Camera, Zone & Tree Stage State
  let activeZone = 'overview';
  let sidePanelOffsetPx = 0;
  let camGoalPos = ZONE_CAMERAS.overview.pos.clone();
  let camGoalTarget = ZONE_CAMERAS.overview.target.clone();
  let cameraLerping = false;
  let houseCutawayProgress = 0;
  let smokeSpawnAccum = 0;
  let emberSpawnAccum = 0;
  let currentCropStage = 2;
  let currentCropHydration = 55;
  let liveTreeStage = 1;
  let previewTreeStage = null;
  let treeStageShown = 1;
  let treeTargetScale = 1.0;
  let treeAnimScale = 1.0;
  let treeAnimScaleVel = 0.0;
  let rafId = 0;
  let lastNow = performance.now();
  let simTime = 0;

  camera.position.copy(ZONE_CAMERAS.overview.pos);
  controls.target.copy(ZONE_CAMERAS.overview.target);
  controls.update();

  // Pre-seed chimney smoke plume so Frame 0 feels alive
  for (let i = 0; i < 18; i++) {
    const ageFrac = i / 18;
    const p = spawnParticle({
      kind: 'smoke',
      x: smokeOrigin.x + ageFrac * 1.65 + Math.sin(ageFrac * 5.2) * 0.28,
      y: smokeOrigin.y + ageFrac * 2.85,
      z: smokeOrigin.z - ageFrac * 0.58 + Math.cos(ageFrac * 4.4) * 0.24,
      vx: 0.36,
      vy: 0.58,
      vz: -0.14,
      maxAge: 5.0,
      size0: 0.12,
      size1: 0.62,
      color: palette.smokeColor,
    });
    p.age = ageFrac * 4.4;
  }

  function refreshTreeDisplay(withFx = false) {
    const nextStage = clamp(previewTreeStage || liveTreeStage || 1, 1, 5);
    const changed = nextStage !== treeStageShown;
    treeStageShown = nextStage;

    // Resize tree hit box sensibly to match seedling vs giant canopy
    const hitSizes = {
      1: [2.2, 2.2, 2.2],
      2: [2.6, 3.0, 2.6],
      3: [3.6, 4.4, 3.6],
      4: [4.6, 5.8, 4.6],
      5: [5.6, 7.2, 5.6],
    }[nextStage];
    if (treeHitMesh) {
      treeHitMesh.scale.set(hitSizes[0] / 3.8, hitSizes[1] / 4.8, hitSizes[2] / 3.8);
      treeHitMesh.position.y = treeBaseY + hitSizes[1] * 0.42;
    }

    treeStages.forEach((node, idx) => {
      if (!node) return;
      const isShown = idx + 1 === nextStage;
      node.visible = isShown;
      if (isShown && changed) {
        treeAnimScale = 0.58;
        treeAnimScaleVel = 0.0;
        node.scale.setScalar(treeAnimScale * treeTargetScale);
      } else if (isShown) {
        node.scale.setScalar(treeAnimScale * treeTargetScale);
      }
    });

    const preset = getTreeCameraPreset(nextStage, treeBaseY);
    ZONE_CAMERAS.tree.pos.copy(preset.pos);
    ZONE_CAMERAS.tree.target.copy(preset.target);

    if (changed && withFx) {
      spawnTreeGrowthBurst(nextStage);
    }
    if (activeZone === 'tree') {
      camGoalPos.copy(ZONE_CAMERAS.tree.pos);
      camGoalTarget.copy(ZONE_CAMERAS.tree.target);
      if (reducedMotion) {
        camera.position.copy(camGoalPos);
        controls.target.copy(camGoalTarget);
      } else {
        cameraLerping = true;
      }
    }
  }

  function setTreePreviewStage(stageOrNull) {
    if (disposed) return;
    if (stageOrNull === null || stageOrNull === undefined || stageOrNull === 'live') {
      previewTreeStage = null;
    } else {
      previewTreeStage = clamp(Math.round(Number(stageOrNull) || 1), 1, 5);
    }
    refreshTreeDisplay(true);
    if (reducedMotion) renderOnce();
    else startLoop();
  }

  function applySidePanelOffset(panelPx = 0) {
    sidePanelOffsetPx = Math.max(0, Number(panelPx) || 0);
    const w = Math.max(1, containerEl.clientWidth || window.innerWidth || 390);
    const h = Math.max(1, containerEl.clientHeight || 420);
    if (sidePanelOffsetPx > 0 && w >= 720) {
      camera.setViewOffset(w, h, Math.round(sidePanelOffsetPx * 0.44), 0, w, h);
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
  }

  function focusZone(zoneId = 'overview') {
    const key = ZONE_CAMERAS[zoneId] ? zoneId : 'overview';
    const prevZone = activeZone;
    activeZone = key;
    if (key === 'tree') {
      const preset = getTreeCameraPreset(treeStageShown, treeBaseY);
      ZONE_CAMERAS.tree.pos.copy(preset.pos);
      ZONE_CAMERAS.tree.target.copy(preset.target);
    }
    const preset = ZONE_CAMERAS[key];
    camGoalPos.copy(preset.pos);
    camGoalTarget.copy(preset.target);
    cameraLerping = true;
    controls.autoRotate = false;

    // Gather family & cats warmly inside the larger 10x8 farmhouse when entering
    if (key === 'house' && prevZone !== 'house') {
      for (const actor of familyActors) {
        const spot = HOUSE_INTERIOR_SPOTS[actor.key];
        const r = actor.joints.root;
        const tx = houseOrigin.x + spot.dx;
        const tz = houseOrigin.z + spot.dz;
        if (Math.hypot(tx - r.position.x, tz - r.position.z) > 2.8) {
          r.position.x = houseOrigin.x + spot.dx * 0.45;
          r.position.z = houseOrigin.z + 1.45;
          r.position.y = houseFloorY;
        }
      }
      for (const cat of cats) {
        const spot = CAT_INTERIOR_SPOTS[cat.key];
        if (!spot) continue;
        cat.joints.root.position.set(houseOrigin.x + spot.dx, houseFloorY, houseOrigin.z + spot.dz);
        cat.joints.root.rotation.y = spot.yaw;
      }
    }

    if (reducedMotion) {
      camera.position.copy(camGoalPos);
      controls.target.copy(camGoalTarget);
      houseCutawayProgress = key === 'house' ? 1 : 0;
      if (key === 'house') {
        for (const actor of familyActors) {
          const spot = HOUSE_INTERIOR_SPOTS[actor.key];
          actor.joints.root.position.set(houseOrigin.x + spot.dx, houseFloorY, houseOrigin.z + spot.dz);
          actor.joints.root.rotation.y = spot.yaw;
        }
      }
      renderOnce();
    } else {
      startLoop();
    }
  }

  function applyMetrics(metrics = {}) {
    const dsaPct = clamp(Number(metrics.dsaPct ?? 45), 0, 100);
    const hasExplicitHorses = metrics.unlockedHorses !== undefined && metrics.unlockedHorses !== null;
    const unlockedHorses = hasExplicitHorses ? clamp(Number(metrics.unlockedHorses), 1, 3) : 3;
    const unlockedSheep = clamp(Number(metrics.unlockedSheep ?? 0), 0, 2);
    const chickenCount = clamp(Number(metrics.chickenCount ?? 3), 1, 5);
    currentCropStage = clamp(Number(metrics.cropStage ?? 2), 1, 3);
    currentCropHydration = clamp(Number(metrics.cropHydrationPct ?? 55), 0, 100);

    // 5-stage Sanctuary Tree driven by treeStage + optional treePreviewStage
    const rawTreeStage = Number(metrics.treeStage);
    if (Number.isFinite(rawTreeStage) && rawTreeStage >= 1) {
      liveTreeStage = clamp(Math.round(rawTreeStage), 1, 5);
    } else {
      const ch = clamp(Number(metrics.chapterIndex ?? 0), 0, 3);
      liveTreeStage = clamp(ch + 1, 1, 5);
    }
    if (metrics.treePreviewStage !== undefined) {
      previewTreeStage = metrics.treePreviewStage
        ? clamp(Math.round(Number(metrics.treePreviewStage)), 1, 5)
        : null;
    }
    const stagePct = clamp(Number(metrics.treeStageProgress ?? dsaPct), 0, 100);
    treeTargetScale = 0.96 + (stagePct / 100) * 0.08;
    refreshTreeDisplay(false);

    // Wet vs Dry farmland soil sheen
    const isWet = currentCropHydration >= 55;
    if (soilWet) soilWet.visible = isWet;
    if (soilDry) soilDry.visible = !isWet;

    // Crop height growth based on stage & hydration
    const baseCropH = currentCropStage === 3 ? 1.18 : currentCropStage === 2 ? 0.90 : 0.56;
    crops.forEach((c) => {
      c.baseScaleY = baseCropH;
      c.obj.scale.y = baseCropH;
    });

    // Spacious pasture animals: unlock both golden & dapple when unlockedHorses >= 2
    const desiredHorses = hasExplicitHorses
      ? (unlockedHorses >= 2 ? 3 : 1)
      : horses.length;
    horses.forEach((h, idx) => {
      if (h.joints?.root) h.joints.root.visible = idx < desiredHorses;
    });
    sheep.forEach((s, idx) => {
      if (s.joints?.root) s.joints.root.visible = idx < unlockedSheep;
    });
    chickens.forEach((c, idx) => {
      if (c.joints?.root) c.joints.root.visible = idx < chickenCount;
    });
    dogs.forEach((d) => {
      if (d.joints?.root) d.joints.root.visible = true;
    });
    cats.forEach((c) => {
      if (c.joints?.root) c.joints.root.visible = true;
    });
  }

  function applyTheme(nextTheme) {
    activeTheme = nextTheme === 'light' ? 'light' : 'dark';
    const p = THEMES[activeTheme];
    sky.mat.uniforms.uTop.value.setHex(p.skyTop);
    sky.mat.uniforms.uMid.value.setHex(p.skyMid);
    sky.mat.uniforms.uHorizon.value.setHex(p.skyHorizon);
    sky.mat.uniforms.uBottom.value.setHex(p.skyBottom);
    scene.fog.color.setHex(p.fogColor);
    scene.fog.density = p.fogDensity;
    sunLight.color.setHex(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;
    rimLight.color.setHex(p.rimColor);
    rimLight.intensity = p.rimIntensity;
    hearthLight.color.setHex(p.hearthColor);
    barnLight.color.setHex(p.barnLightColor);
    barnLight.intensity = p.barnLightIntensity;
    renderer.toneMappingExposure = p.exposure;
    starMat.opacity = p.starOpacity;
    ffMat.opacity = p.fireflyOpacity;
    dustMat.color.setHex(p.sunColor);
    dustMat.opacity = p.dustOpacity;

    sharedUniforms.uSunColor.value.setHex(p.sunColor);
    sharedUniforms.uSunDir.value.copy(sunLight.position).normalize();
    sharedUniforms.uSssStrength.value = p.sssStrength;

    godRays.mat.uniforms.uOpacity.value = p.godRayOpacity;
    mistRibbons.mat.uniforms.uMistColor.value.setHex(p.mistColor);
    mistRibbons.mat.uniforms.uOpacity.value = p.mistOpacity;
    wfMistMat.color.setHex(activeTheme === 'light' ? 0xf2f8ff : 0xcce2f2);
    wfMistMat.opacity = activeTheme === 'light' ? 0.30 : 0.34;
    for (const h of lanternHalos) {
      h.mat.opacity = h.baseOpacity * p.haloScale;
    }

    for (const wm of waterMaterials) {
      wm.uniforms.uDeepColor.value.setHex(p.waterDeep);
      wm.uniforms.uShallowColor.value.setHex(p.waterShallow);
      wm.uniforms.uSkyTopColor.value.setHex(p.waterSkyTop);
      wm.uniforms.uHorizonColor.value.setHex(p.waterHorizon);
      wm.uniforms.uFogColor.value.setHex(p.fogColor);
      wm.uniforms.uFogDensity.value = p.fogDensity;
    }

    bloom.applyPalette(p);
    applyCyclesSkyPano(p.skyPanoUrl, p);
    root.traverse((obj) => {
      if (obj.isMesh && obj.material && obj.material.aoMap) {
        obj.material.aoMapIntensity = p.aoIntensity;
      }
    });
    renderOnce();
  }

  function stepPhysics(dt) {
    simTime += dt;
    const p = THEMES[activeTheme];
    sharedUniforms.uTime.value = simTime;
    sharedUniforms.uSunDir.value.copy(sunLight.position).normalize();

    // 0. Smooth spring scale pop on Sanctuary Tree stage transitions
    if (Math.abs(treeAnimScale - 1.0) > 0.001 || Math.abs(treeAnimScaleVel) > 0.001) {
      const stiffness = 140;
      const damping = 13;
      const force = (1.0 - treeAnimScale) * stiffness;
      treeAnimScaleVel += (force - treeAnimScaleVel * damping) * dt;
      treeAnimScale = clamp(treeAnimScale + treeAnimScaleVel * dt, 0.35, 1.25);
      const shownNode = treeStages[treeStageShown - 1];
      if (shownNode) shownNode.scale.setScalar(treeAnimScale * treeTargetScale);
    }

    // 1. Cutaway Farmhouse Roof spring animation
    const roofGoal = activeZone === 'house' ? 1.0 : 0.0;
    houseCutawayProgress = dampScalar(houseCutawayProgress, roofGoal, 5.2, dt);
    if (houseRoof) {
      houseRoof.position.y = roofBaseY + houseCutawayProgress * 3.85;
      houseRoof.visible = houseCutawayProgress < 0.96;
      const op = clamp(1.0 - houseCutawayProgress * 1.15, 0.0, 1.0);
      for (const m of cutawayMats) {
        m.opacity = op;
      }
    }

    // 2. Hearth flicker, windmill, cloud drift, lantern halos, stars, fireflies, dust, mist
    hearthLight.intensity = p.hearthIntensity * (0.9 + 0.14 * Math.sin(simTime * 7.2) + 0.06 * Math.sin(simTime * 13.5));
    if (windmillRotor) {
      windmillRotor.rotation.z -= dt * 0.68;
    }
    if (cloudSea) {
      cloudSea.position.y = cloudBaseY + Math.sin(simTime * 0.35) * 0.12;
      cloudSea.rotation.y = simTime * 0.007;
    }

    // Breathing per-lantern additive halos
    for (const h of lanternHalos) {
      const pulse = 0.86 + 0.14 * Math.sin(simTime * h.speed + h.phase) + 0.06 * Math.sin(simTime * h.speed * 2.13 + h.phase);
      const s = h.baseSize * (0.94 + 0.12 * pulse);
      h.sprite.scale.set(s, s, 1);
      h.mat.opacity = h.baseOpacity * p.haloScale * pulse;
    }

    // Drifting height-mist ribbons
    for (const rb of mistRibbons.ribbons) {
      rb.mesh.position.x = rb.baseX + Math.sin(simTime * rb.speed + rb.phase) * rb.amp;
      rb.mesh.position.y = rb.baseY + Math.cos(simTime * rb.speed * 0.7 + rb.phase) * 0.08;
    }

    // Waterfall rising mist puffs
    const wmAttr = wfMistGeo.getAttribute('position');
    const wmArr = wmAttr.array;
    for (let i = 0; i < MIST_COUNT; i++) {
      const m = wfMistData[i];
      m.age += dt;
      if (m.age >= m.maxAge) m.age -= m.maxAge;
      const life = m.age / m.maxAge;
      wmArr[i * 3] = waterfallOrigin.x + m.ox + m.driftX * life * 2.2 + Math.sin(simTime * 1.1 + i) * 0.14;
      wmArr[i * 3 + 1] = waterfallOrigin.y + life * m.vy * 2.8;
      wmArr[i * 3 + 2] = waterfallOrigin.z + m.oz + m.driftZ * life * 2.6;
    }
    wmAttr.needsUpdate = true;

    if (p.starOpacity > 0) {
      starMat.opacity = p.starOpacity * (0.82 + 0.18 * Math.sin(simTime * 1.9));
    }

    const ffAttr = ffGeo.getAttribute('position');
    const ffArr = ffAttr.array;
    for (let i = 0; i < FIREFLY_COUNT; i++) {
      const a0 = ffSeed[i * 4];
      const rad = ffSeed[i * 4 + 1];
      const y0 = ffSeed[i * 4 + 2];
      const ph = ffSeed[i * 4 + 3];
      const ang = a0 + simTime * (0.075 + (i % 4) * 0.018);
      ffArr[i * 3] = Math.cos(ang) * rad;
      ffArr[i * 3 + 1] = y0 + Math.sin(simTime * 1.15 + ph) * 0.34;
      ffArr[i * 3 + 2] = Math.sin(ang) * rad;
    }
    ffAttr.needsUpdate = true;

    // 240 slow-drifting sunlit golden dust motes
    const dAttr = dustGeo.getAttribute('position');
    const dArr = dAttr.array;
    for (let i = 0; i < DUST_COUNT; i++) {
      const bx = dustSeed[i * 4];
      const by = dustSeed[i * 4 + 1];
      const bz = dustSeed[i * 4 + 2];
      const ph = dustSeed[i * 4 + 3];
      dArr[i * 3] = bx + Math.sin(simTime * 0.24 + ph) * 0.55;
      dArr[i * 3 + 1] = by + Math.sin(simTime * 0.32 + ph * 1.7) * 0.42;
      dArr[i * 3 + 2] = bz + Math.cos(simTime * 0.21 + ph * 0.9) * 0.48;
    }
    dAttr.needsUpdate = true;

    // 3. Crops gentle breeze sway
    for (const c of crops) {
      c.obj.rotation.z = Math.sin(simTime * 1.9 + c.phase) * 0.045;
      c.obj.scale.y = dampScalar(c.obj.scale.y, c.baseScaleY, 4.0, dt);
    }

    // 4. Autonomous Roaming Family
    for (const actor of familyActors) {
      const r = actor.joints.root;
      const isInside = activeZone === 'house';
      let desiredYaw = r.rotation.y;
      let moveSpeed = 0;

      if (isInside) {
        const spot = HOUSE_INTERIOR_SPOTS[actor.key];
        const targetX = houseOrigin.x + spot.dx;
        const targetZ = houseOrigin.z + spot.dz;
        const dx = targetX - r.position.x;
        const dz = targetZ - r.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.06) {
          const step = Math.min(dist, actor.speed * 2.25 * dt);
          r.position.x += (dx / dist) * step;
          r.position.z += (dz / dist) * step;
          actor.movedDist += step;
          moveSpeed = actor.speed;
          desiredYaw = Math.atan2(dx, dz);
        } else {
          desiredYaw = spot.yaw + Math.sin(simTime * 0.8 + actor.phase) * 0.18;
        }
        r.position.y = dampScalar(r.position.y, houseFloorY, 7.0, dt) + actor.hopY;
      } else {
        const wp = actor.wps[actor.wpIdx];
        const dx = wp.x - r.position.x;
        const dz = wp.z - r.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.14) {
          const vGoalX = (dx / dist) * actor.speed;
          const vGoalZ = (dz / dist) * actor.speed;
          actor.velX = dampScalar(actor.velX, vGoalX, 5.0, dt);
          actor.velZ = dampScalar(actor.velZ, vGoalZ, 5.0, dt);
          const stepX = actor.velX * dt;
          const stepZ = actor.velZ * dt;
          r.position.x += stepX;
          r.position.z += stepZ;
          actor.movedDist += Math.hypot(stepX, stepZ);
          moveSpeed = Math.hypot(actor.velX, actor.velZ);
          desiredYaw = Math.atan2(actor.velX, actor.velZ);
        } else {
          actor.velX = dampScalar(actor.velX, 0, 8.0, dt);
          actor.velZ = dampScalar(actor.velZ, 0, 8.0, dt);
          actor.pauseTimer -= dt;
          if (wp.face) {
            desiredYaw = Math.atan2(wp.face.x - r.position.x, wp.face.z - r.position.z);
          }
          if (actor.pauseTimer <= 0) {
            actor.wpIdx = (actor.wpIdx + 1) % actor.wps.length;
            actor.pauseTimer = actor.wps[actor.wpIdx].pause;
          }
        }
        const gY = getGroundY(r.position.x, r.position.z);
        r.position.y = dampScalar(r.position.y, gY, 8.0, dt) + actor.hopY;
      }

      if (actor.hopY > 0 || actor.hopVel !== 0) {
        actor.hopVel -= 9.8 * dt;
        actor.hopY += actor.hopVel * dt;
        if (actor.hopY <= 0) {
          actor.hopY = 0;
          actor.hopVel = 0;
        }
      }

      r.rotation.y = dampAngle(r.rotation.y, desiredYaw, 6.5, dt);

      const swing = moveSpeed > 0.08 ? Math.sin(simTime * (moveSpeed * 5.2) + actor.phase) * 0.58 * clamp(moveSpeed, 0, 1.3) : 0;
      const idleBreath = Math.sin(simTime * 2.2 + actor.phase) * 0.05;
      if (actor.joints.legL) actor.joints.legL.rotation.x = swing;
      if (actor.joints.legR) actor.joints.legR.rotation.x = -swing;
      if (actor.joints.armL) actor.joints.armL.rotation.x = -swing * 0.9 + idleBreath;
      if (actor.joints.armR) {
        const waving = isInside || actor.wps[actor.wpIdx]?.act === 'wave';
        actor.joints.armR.rotation.x = waving && moveSpeed < 0.1
          ? -1.45 + Math.sin(simTime * 6.5 + actor.phase) * 0.35
          : swing * 0.9 - idleBreath;
      }
      if (actor.joints.head) {
        actor.joints.head.rotation.y = Math.sin(simTime * 1.1 + actor.phase) * 0.16;
        actor.joints.head.rotation.x = Math.sin(simTime * 1.6 + actor.phase) * 0.05;
      }
    }

    // 4b. Soft actor separation outdoors
    if (activeZone !== 'house') {
      const solidEntities = [
        ...familyActors.map((a) => a.joints.root),
        ...dogs.filter((d) => d.joints.root.visible).map((d) => d.joints.root),
      ];
      const minSep = 0.85;
      for (let i = 0; i < solidEntities.length; i++) {
        for (let j = i + 1; j < solidEntities.length; j++) {
          const a = solidEntities[i].position;
          const b = solidEntities[j].position;
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.001 && d < minSep) {
            const push = (minSep - d) * 0.5 * Math.min(1, dt * 8.0);
            const nx = dx / d;
            const nz = dz / d;
            a.x -= nx * push;
            a.z -= nz * push;
            b.x += nx * push;
            b.z += nz * push;
          }
        }
      }
    }

    // 5. Spacious Autonomous Farm Animals (3 horses, 2 dogs, 2 cats, 5 chickens, 2 sheep)
    for (const a of allAnimals) {
      const r = a.joints.root;
      if (!r.visible) continue;
      if (a.excitedTimer > 0) a.excitedTimer = Math.max(0, a.excitedTimer - dt);

      // Special cozy behavior: cats curl up on the living room carpet when house cutaway is open!
      if (a.species === 'cat' && activeZone === 'house') {
        const spot = CAT_INTERIOR_SPOTS[a.key] || { dx: -0.9, dz: 0.4, yaw: 0.4 };
        const tx = houseOrigin.x + spot.dx;
        const tz = houseOrigin.z + spot.dz;
        r.position.x = dampScalar(r.position.x, tx, 6.0, dt);
        r.position.z = dampScalar(r.position.z, tz, 6.0, dt);
        r.position.y = dampScalar(r.position.y, houseFloorY + 0.02, 7.0, dt);
        r.rotation.y = dampAngle(r.rotation.y, spot.yaw, 5.0, dt);
        r.scale.y = dampScalar(r.scale.y, a.baseScaleY * 0.72, 6.0, dt);
        if (a.joints.tail) {
          a.joints.tail.rotation.z = Math.sin(simTime * 2.2 + a.phase) * 0.18;
          a.joints.tail.rotation.x = 0.55;
        }
        if (a.joints.head) {
          a.joints.head.rotation.x = 0.18 + Math.sin(simTime * 1.4 + a.phase) * 0.05;
          a.joints.head.rotation.y = Math.sin(simTime * 0.9 + a.phase) * 0.14;
        }
        if (a.joints.legFL) a.joints.legFL.rotation.x = 0.65;
        if (a.joints.legFR) a.joints.legFR.rotation.x = 0.65;
        if (a.joints.legBL) a.joints.legBL.rotation.x = -0.65;
        if (a.joints.legBR) a.joints.legBR.rotation.x = -0.65;
        continue;
      }

      if (a.species === 'cat') {
        r.scale.y = dampScalar(r.scale.y, a.baseScaleY, 6.0, dt);
      }

      const dx = a.targetX - r.position.x;
      const dz = a.targetZ - r.position.z;
      const dist = Math.hypot(dx, dz);
      let moving = false;

      if (dist > 0.12 && !a.grazing) {
        moving = true;
        const step = Math.min(dist, a.speed * (a.excitedTimer > 0 ? 1.4 : 1.0) * dt);
        r.position.x += (dx / dist) * step;
        r.position.z += (dz / dist) * step;
        r.rotation.y = dampAngle(r.rotation.y, Math.atan2(dx, dz), 6.0, dt);
      } else {
        a.pauseTimer -= dt;
        if (a.species === 'horse' || a.species === 'sheep') {
          a.grazing = a.pauseTimer > 0.8;
        }
        if (a.pauseTimer <= 0) {
          a.grazing = false;
          a.targetX = a.bounds.minX + Math.random() * (a.bounds.maxX - a.bounds.minX);
          a.targetZ = a.bounds.minZ + Math.random() * (a.bounds.maxZ - a.bounds.minZ);
          a.pauseTimer = a.species === 'cat' ? 2.2 + Math.random() * 2.8 : 2.4 + Math.random() * 3.4;
          if (a.species === 'chicken' && Math.random() > 0.6) a.hopVel = 2.1;
          if (a.species === 'cat' && Math.random() > 0.78) a.hopVel = 1.6;
        }
      }

      if (a.hopY > 0 || a.hopVel !== 0) {
        a.hopVel -= 10.5 * dt;
        a.hopY += a.hopVel * dt;
        if (a.hopY <= 0) {
          a.hopY = 0;
          a.hopVel = 0;
        }
      }
      const gY = getGroundY(r.position.x, r.position.z);
      r.position.y = dampScalar(r.position.y, gY, 9.0, dt) + a.hopY;

      const stride = moving ? Math.sin(simTime * (a.speed * 10.5) + a.phase) * 0.45 : 0;
      if (a.species === 'horse') {
        a.grazeWeight = dampScalar(a.grazeWeight, a.grazing ? 1 : 0, 3.8, dt);
        if (a.joints.neck) a.joints.neck.rotation.x = a.grazeWeight * 0.68 + Math.sin(simTime * 2.0 + a.phase) * 0.04;
        if (a.joints.tail) a.joints.tail.rotation.z = Math.sin(simTime * (a.excitedTimer > 0 ? 11.0 : 3.2) + a.phase) * 0.24;
        if (a.joints.legFL) a.joints.legFL.rotation.x = stride;
        if (a.joints.legFR) a.joints.legFR.rotation.x = -stride;
        if (a.joints.legBL) a.joints.legBL.rotation.x = -stride;
        if (a.joints.legBR) a.joints.legBR.rotation.x = stride;
      } else if (a.species === 'chicken') {
        if (a.joints.head) {
          a.joints.head.rotation.x = !moving
            ? Math.max(0, Math.sin(simTime * 8.5 + a.phase)) * 0.55
            : Math.sin(simTime * 5.0 + a.phase) * 0.1;
        }
        const flap = a.hopY > 0.03 ? Math.sin(simTime * 28) * 0.95 : 0;
        if (a.joints.wingL) a.joints.wingL.rotation.z = -Math.abs(flap);
        if (a.joints.wingR) a.joints.wingR.rotation.z = Math.abs(flap);
        if (a.joints.legL) a.joints.legL.rotation.x = stride * 1.3;
        if (a.joints.legR) a.joints.legR.rotation.x = -stride * 1.3;
      } else if (a.species === 'dog') {
        if (a.joints.tail) a.joints.tail.rotation.y = Math.sin(simTime * 11.5 + a.phase) * 0.45;
        if (a.joints.head) a.joints.head.rotation.y = Math.sin(simTime * 2.2 + a.phase) * 0.18;
        if (a.joints.legFL) a.joints.legFL.rotation.x = stride * 1.1;
        if (a.joints.legFR) a.joints.legFR.rotation.x = -stride * 1.1;
        if (a.joints.legBL) a.joints.legBL.rotation.x = -stride * 1.1;
        if (a.joints.legBR) a.joints.legBR.rotation.x = stride * 1.1;
      } else if (a.species === 'cat') {
        // Upright swaying tail & inquisitive head bob while prowling
        if (a.joints.tail) {
          a.joints.tail.rotation.x = dampScalar(a.joints.tail.rotation.x, 0.0, 5.0, dt);
          a.joints.tail.rotation.z = Math.sin(simTime * (moving ? 4.4 : 2.6) + a.phase) * 0.34;
        }
        if (a.joints.head) {
          a.joints.head.rotation.x = Math.sin(simTime * 2.1 + a.phase) * 0.09;
          a.joints.head.rotation.y = Math.sin(simTime * 1.45 + a.phase) * 0.24;
        }
        if (a.joints.legFL) a.joints.legFL.rotation.x = stride * 1.15;
        if (a.joints.legFR) a.joints.legFR.rotation.x = -stride * 1.15;
        if (a.joints.legBL) a.joints.legBL.rotation.x = -stride * 1.15;
        if (a.joints.legBR) a.joints.legBR.rotation.x = stride * 1.15;
      } else if (a.species === 'sheep') {
        if (a.joints.head) a.joints.head.rotation.x = a.grazing ? 0.52 : Math.sin(simTime * 1.3 + a.phase) * 0.06;
        if (a.joints.legFL) a.joints.legFL.rotation.x = stride;
        if (a.joints.legFR) a.joints.legFR.rotation.x = -stride;
        if (a.joints.legBL) a.joints.legBL.rotation.x = -stride;
        if (a.joints.legBR) a.joints.legBR.rotation.x = stride;
      }
    }

    // 6. Instanced Particle Physics
    smokeSpawnAccum += dt;
    if (smokeSpawnAccum >= 0.30) {
      smokeSpawnAccum = 0;
      spawnParticle({
        kind: 'smoke',
        x: smokeOrigin.x + (Math.random() - 0.5) * 0.38,
        y: smokeOrigin.y + 0.06,
        z: smokeOrigin.z + (Math.random() - 0.5) * 0.38,
        vx: 0.16 + (Math.random() - 0.5) * 0.28,
        vy: 0.48 + Math.random() * 0.24,
        vz: -0.06 + (Math.random() - 0.5) * 0.24,
        maxAge: 4.8 + Math.random() * 1.1,
        size0: 0.11,
        size1: 0.62,
        color: p.smokeColor,
      });
    }

    if (houseCutawayProgress > 0.12) {
      emberSpawnAccum += dt;
      if (emberSpawnAccum >= 0.18) {
        emberSpawnAccum = 0;
        spawnParticle({
          kind: 'ember',
          x: hearthOrigin.x + (Math.random() - 0.5) * 0.28,
          y: hearthOrigin.y - 0.18,
          z: hearthOrigin.z + (Math.random() - 0.5) * 0.28,
          vx: (Math.random() - 0.5) * 0.18,
          vy: 0.65 + Math.random() * 0.38,
          vz: (Math.random() - 0.5) * 0.18,
          maxAge: 1.35 + Math.random() * 0.45,
          size0: 0.08,
          size1: 0.02,
          color: Math.random() > 0.4 ? 0xffb84d : 0xff7038,
        });
      }
    }

    const stepPool = (pool, mesh) => {
      let colorDirty = false;
      for (let i = 0; i < pool.length; i++) {
        const pt = pool[i];
        if (!pt.active) {
          dummy.position.set(0, -100, 0);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          continue;
        }
        pt.age += dt;
        if (pt.age >= pt.maxAge) {
          pt.active = false;
          dummy.position.set(0, -100, 0);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          continue;
        }

        const life = pt.age / pt.maxAge;
        if (pt.kind === 'smoke') {
          pt.vy += 0.16 * dt;
          pt.vx += (0.34 + 0.52 * Math.sin(simTime * 1.45 + pt.y * 0.95 + i)) * dt;
          pt.vz += (-0.12 + 0.38 * Math.cos(simTime * 1.2 + pt.x * 0.85 + i)) * dt;
          pt.vx *= Math.max(0, 1 - 0.85 * dt);
          pt.vz *= Math.max(0, 1 - 0.85 * dt);
          pt.vy *= Math.max(0, 1 - 0.42 * dt);
        } else if (pt.kind === 'water' || pt.kind === 'feed') {
          pt.vy -= 9.8 * dt;
          const gY = getGroundY(pt.x, pt.z) + 0.06;
          if (pt.y + pt.vy * dt <= gY && pt.vy < 0) {
            pt.y = gY;
            pt.vy = -pt.vy * (pt.kind === 'water' ? 0.36 : 0.42);
            pt.vx *= 0.65;
            pt.vz *= 0.65;
            pt.bounces += 1;
          }
        } else if (pt.kind === 'sparkle') {
          pt.vy -= 1.2 * dt;
          pt.vx *= Math.max(0, 1 - 0.6 * dt);
          pt.vz *= Math.max(0, 1 - 0.6 * dt);
        } else if (pt.kind === 'love') {
          pt.vx += Math.sin(simTime * 3.8 + i) * 0.28 * dt;
          pt.vy *= Math.max(0, 1 - 0.35 * dt);
        }

        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        pt.rx += pt.rvx * dt;
        pt.ry += pt.rvy * dt;

        let s = pt.size0 + (pt.size1 - pt.size0) * life;
        if (pt.kind === 'smoke') {
          const easeIn = clamp(life / 0.18, 0.25, 1.0);
          const fadeOut = life > 0.65 ? clamp((1.0 - life) / 0.35, 0.01, 1.0) : 1.0;
          s = (pt.size0 + (pt.size1 - pt.size0) * Math.sqrt(life)) * easeIn * fadeOut;
        } else if (pt.kind === 'love' && life > 0.72) {
          s *= clamp((1.0 - life) / 0.28, 0.01, 1.0);
        }

        dummy.position.set(pt.x, pt.y, pt.z);
        dummy.rotation.set(pt.rx, pt.ry, 0);
        dummy.scale.setScalar(Math.max(0.01, s));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, pt.color);
        colorDirty = true;
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (colorDirty && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };

    stepPool(smokePool, smokeMesh);
    stepPool(heartPool, heartMesh);
    stepPool(fxPool, fxMesh);

    // 7. Smooth Spring Camera Transition
    if (cameraLerping) {
      const k = 1 - Math.exp(-4.6 * dt);
      camera.position.lerp(camGoalPos, k);
      controls.target.lerp(camGoalTarget, k);
      if (camera.position.distanceTo(camGoalPos) < 0.05 && controls.target.distanceTo(camGoalTarget) < 0.04) {
        camera.position.copy(camGoalPos);
        controls.target.copy(camGoalTarget);
        cameraLerping = false;
      }
    }
  }

  function renderOnce() {
    if (disposed) return;
    controls.update();
    bloom.render(scene, camera);
  }

  function animate(now) {
    rafId = 0;
    if (disposed || document.hidden) return;
    const rawDt = (now - lastNow) / 1000;
    lastNow = now;
    const dt = clamp(rawDt > 0 ? rawDt : 0.016, 0.001, 0.05);

    stepPhysics(dt);
    controls.update();
    bloom.render(scene, camera);

    if (!reducedMotion || cameraLerping) {
      rafId = requestAnimationFrame(animate);
    }
  }

  function startLoop() {
    if (disposed || document.hidden || rafId) return;
    lastNow = performance.now();
    if (reducedMotion && !cameraLerping) {
      renderOnce();
    } else {
      rafId = requestAnimationFrame(animate);
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  // Drag-safe Raycast Clicking & Hover Cursor
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  let downX = 0;
  let downY = 0;
  let downTime = 0;

  const setPointerNDC = (ev) => {
    const rect = canvas.getBoundingClientRect();
    pointerNDC.x = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointerNDC.y = -((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  };

  const onPointerDown = (ev) => {
    downX = ev.clientX;
    downY = ev.clientY;
    downTime = performance.now();
    cameraLerping = false;
  };

  const onPointerUp = (ev) => {
    const dist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
    const dtMs = performance.now() - downTime;
    if (dist > 8 || dtMs > 520) return;

    setPointerNDC(ev);
    raycaster.setFromCamera(pointerNDC, camera);
    const animalRoots = allAnimals.filter((a) => a.joints?.root?.visible).map((a) => a.joints.root);
    const hits = raycaster.intersectObjects([...animalRoots, ...hitMeshes], true);
    if (hits.length > 0) {
      const obj = hits[0].object;
      const zoneId = obj.userData?.zoneId || 'overview';
      if (obj.userData?.animalRef) {
        obj.userData.animalRef.hopVel = 3.0;
        obj.userData.animalRef.excitedTimer = 2.0;
      }
      focusZone(zoneId);
      if (typeof onSelectZone === 'function') onSelectZone(zoneId);
    } else if (activeZone !== 'overview') {
      focusZone('overview');
      if (typeof onSelectZone === 'function') onSelectZone('overview');
    }
  };

  const onPointerMove = (ev) => {
    if (ev.buttons) return;
    setPointerNDC(ev);
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    canvas.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };

  const onResize = () => {
    if (disposed) return;
    const w = Math.max(1, containerEl.clientWidth || window.innerWidth || 390);
    const h = Math.max(1, containerEl.clientHeight || 420);
    const nextDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    camera.aspect = w / h;
    renderer.setPixelRatio(nextDpr);
    renderer.setSize(w, h, false);
    bloom.resize(w, h, nextDpr);
    applySidePanelOffset(sidePanelOffsetPx);
    if (reducedMotion) renderOnce();
  };

  const onVisibilityChange = () => {
    if (document.hidden) stopLoop();
    else startLoop();
  };

  const onReducedMotionChange = (e) => {
    reducedMotion = Boolean(e.matches);
    stopLoop();
    startLoop();
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  if (rmq) {
    if (rmq.addEventListener) rmq.addEventListener('change', onReducedMotionChange);
    else if (rmq.addListener) rmq.addListener(onReducedMotionChange);
  }
  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(onResize) : null;
  if (resizeObserver) resizeObserver.observe(containerEl);

  function getDebugState() {
    const smokeCount = smokePool.filter((pt) => pt.active).length;
    const heartCount = heartPool.filter((pt) => pt.active).length;
    const fxCount = fxPool.filter((pt) => pt.active).length;
    const familyPos = {};
    let totalFamilyMoved = 0;
    for (const a of familyActors) {
      familyPos[a.key] = {
        x: Number(a.joints.root.position.x.toFixed(3)),
        y: Number(a.joints.root.position.y.toFixed(3)),
        z: Number(a.joints.root.position.z.toFixed(3)),
      };
      totalFamilyMoved += a.movedDist;
    }
    return {
      activeZone,
      simTime: Number(simTime.toFixed(3)),
      smokeCount,
      heartCount,
      fxCount,
      activeParticles: smokeCount + heartCount + fxCount,
      skyPanoLoaded: Boolean(skyPanoTex),
      houseCutawayProgress: Number(houseCutawayProgress.toFixed(3)),
      windmillAngle: windmillRotor ? Number(windmillRotor.rotation.z.toFixed(3)) : 0,
      totalFamilyMoved: Number(totalFamilyMoved.toFixed(3)),
      familyPos,
      horsesVisible: horses.filter((h) => h.joints.root.visible).length,
      chickensVisible: chickens.filter((c) => c.joints.root.visible).length,
      sheepVisible: sheep.filter((s) => s.joints.root.visible).length,
      dogsVisible: dogs.filter((d) => d.joints.root.visible).length,
      catsVisible: cats.filter((c) => c.joints.root.visible).length,
      treeStageShown,
      treePreviewStage: previewTreeStage,
      halosCount: lanternHalos.length,
      bloomActive: bloom.isActive(),
      dustMotesCount: DUST_COUNT,
      sidePanelOffsetPx,
    };
  }

  function disposeEverything() {
    if (disposed) return;
    disposed = true;
    stopLoop();
    if (window.__questosSanctuary3D === controller) {
      delete window.__questosSanctuary3D;
    }
    if (resizeObserver) resizeObserver.disconnect();
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (rmq) {
      if (rmq.removeEventListener) rmq.removeEventListener('change', onReducedMotionChange);
      else if (rmq.removeListener) rmq.removeListener(onReducedMotionChange);
    }
    controls.dispose();
    lanternHalos.forEach((h) => {
      if (h.sprite.parent) h.sprite.parent.remove(h.sprite);
      h.mat.dispose();
    });
    replacedMaterials.forEach((om) => {
      if (om && typeof om.dispose === 'function') om.dispose();
    });
    if (gltf && gltf.scene) disposeObjectTree(gltf.scene);
    hitMeshes.forEach((m) => { m.geometry.dispose(); m.material.dispose(); });
    sky.geo.dispose();
    sky.mat.dispose();
    if (skyPanoMesh) {
      skyPanoMesh.geometry.dispose();
      skyPanoMesh.material.dispose();
    }
    loadedSkyCache.forEach((t) => t.dispose());
    starGeo.dispose();
    starMat.dispose();
    ffGeo.dispose();
    ffMat.dispose();
    dustGeo.dispose();
    dustMat.dispose();
    wfMistGeo.dispose();
    wfMistMat.dispose();
    godRays.geo.dispose();
    godRays.mat.dispose();
    mistRibbons.geo.dispose();
    mistRibbons.mat.dispose();
    glowSprite.dispose();
    mistTex.dispose();
    smokeGeo.dispose();
    smokeMat.dispose();
    heartGeo.dispose();
    heartMat.dispose();
    fxGeo.dispose();
    fxMat.dispose();
    bloom.dispose();
    if (envRT) envRT.dispose();
    renderer.dispose();
    if (typeof renderer.forceContextLoss === 'function') {
      try { renderer.forceContextLoss(); } catch { /* ignore */ }
    }
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
  }

  const controller = {
    updateMetrics(metrics) {
      if (disposed) return;
      applyMetrics(metrics);
      if (reducedMotion) renderOnce();
    },
    setTheme(nextTheme) {
      if (disposed) return;
      applyTheme(nextTheme);
    },
    focusZone,
    setTreePreviewStage,
    triggerActionFX,
    setSidePanelOffset: applySidePanelOffset,
    resetCamera() {
      focusZone('overview');
    },
    getDebugState,
    dispose: disposeEverything,
  };

  window.__questosSanctuary3D = controller;
  applyMetrics(stateMetrics);
  renderOnce();
  startLoop();

  return controller;
}
