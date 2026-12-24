// QuestOS v5 — Interactive Blender-Baked Minecraft Voxel Farmhouse Engine
// Imports strictly from local ../vendor/three/* (zero CDN URLs, zero Draco WASM, zero emojis).
// Pairs Blender 5.3 Dual-UV Cycles AO Lightmap + NearestFilter PBR atlas with:
//   - Procedural Golden-Hour PMREMGenerator Radiance IBL (0 KB network cost)
//   - 60 FPS dt-integrated particle physics (buoyant curling smoke, embers, water/feed/love bursts)
//   - Autonomous articulated Minecraft family (couple + 2 children) & farm animals
//   - Animated cutaway farmhouse roof revealing warm interior + raycast click-to-enter zones
//   - Smooth spring camera presets + side-by-side frustum offset for iPad/Mac floating panel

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
    fogDensity: 0.0085,
    sunColor: 0xffd796,
    sunIntensity: 2.75,
    hemiSky: 0x7e5a78,
    hemiGround: 0x282220,
    hemiIntensity: 0.92,
    rimColor: 0xf4a862,
    rimIntensity: 0.95,
    hearthColor: 0xff9f45,
    hearthIntensity: 4.8,
    barnLightColor: 0xffc062,
    barnLightIntensity: 2.4,
    exposure: 1.05,
    envIntensity: 0.82,
    smokeColor: 0xefe9df,
    aoIntensity: 1.15,
    skyPanoUrl: './assets/models/sky_dusk_env.jpg',
    starOpacity: 0.82,
    fireflyOpacity: 0.9,
  },
  light: {
    skyTop: 0x6ea8e0,
    skyMid: 0xbcd8ed,
    skyHorizon: 0xf9dfc2,
    skyBottom: 0xd9cfb8,
    fogColor: 0xe6dfd3,
    fogDensity: 0.0068,
    sunColor: 0xffe4b5,
    sunIntensity: 2.85,
    hemiSky: 0xd8ecff,
    hemiGround: 0x7c7058,
    hemiIntensity: 1.12,
    rimColor: 0xfff0d4,
    rimIntensity: 0.65,
    hearthColor: 0xffaa4d,
    hearthIntensity: 2.8,
    barnLightColor: 0xffca75,
    barnLightIntensity: 1.2,
    exposure: 1.0,
    envIntensity: 0.9,
    smokeColor: 0xf4efe8,
    aoIntensity: 1.0,
    skyPanoUrl: './assets/models/sky_day_env.jpg',
    starOpacity: 0.0,
    fireflyOpacity: 0.35,
  },
};

// Camera presets in Three.js Y-up coordinates (Blender (bx,by,bz) -> (bx, bz, -by))
const ZONE_CAMERAS = {
  overview: { pos: new THREE.Vector3(2.8, 10.2, 18.6), target: new THREE.Vector3(0.0, 1.0, -0.1) },
  house: { pos: new THREE.Vector3(0.45, 6.2, 2.35), target: new THREE.Vector3(-3.35, 1.28, -2.18) },
  shed: { pos: new THREE.Vector3(1.5, 5.0, 6.2), target: new THREE.Vector3(3.35, 1.0, -1.55) },
  garden: { pos: new THREE.Vector3(0.2, 5.1, 6.0), target: new THREE.Vector3(-3.1, 0.72, 2.3) },
  tree: { pos: new THREE.Vector3(8.8, 5.4, 7.2), target: new THREE.Vector3(4.5, 2.35, 2.3) },
  mindset: { pos: new THREE.Vector3(3.2, 3.3, 8.7), target: new THREE.Vector3(0.2, 0.82, 4.1) },
};

const FAMILY_OUTDOOR_WAYPOINTS = {
  mohnish: [
    { x: -1.35, z: 0.45, pause: 4.5, face: { x: -3.1, z: 2.3 }, act: 'tend' },
    { x: -0.25, z: 1.65, pause: 5.0, face: { x: 0.35, z: 1.65 }, act: 'chat' },
    { x: 1.25, z: 0.25, pause: 4.5, face: { x: 3.1, z: -0.8 }, act: 'wave' },
    { x: -0.15, z: 3.35, pause: 4.5, face: { x: 0.3, z: 4.0 }, act: 'rest' },
  ],
  partner: [
    { x: -1.85, z: 1.15, pause: 4.5, face: { x: -3.1, z: 2.3 }, act: 'tend' },
    { x: 0.45, z: 1.65, pause: 5.0, face: { x: -0.25, z: 1.65 }, act: 'chat' },
    { x: 1.65, z: 0.65, pause: 4.5, face: { x: 3.1, z: -0.8 }, act: 'wave' },
    { x: 0.55, z: 3.25, pause: 4.5, face: { x: 0.3, z: 4.0 }, act: 'rest' },
  ],
  child1: [
    { x: -1.15, z: 2.45, pause: 2.5, act: 'play' },
    { x: 0.55, z: 1.15, pause: 2.0, act: 'play' },
    { x: 2.05, z: 1.25, pause: 3.0, act: 'wave' },
    { x: -0.35, z: 0.55, pause: 2.2, act: 'play' },
  ],
  child2: [
    { x: 1.75, z: 0.95, pause: 2.4, act: 'play' },
    { x: 0.85, z: 2.35, pause: 2.6, act: 'play' },
    { x: -0.75, z: 1.95, pause: 2.2, act: 'play' },
    { x: 2.45, z: 0.15, pause: 2.8, act: 'wave' },
  ],
};

// Cozy interior gathering positions relative to houseOrigin (all 4 strictly inside the room!)
const HOUSE_INTERIOR_SPOTS = {
  mohnish: { dx: -0.42, dz: -0.18, yaw: 1.35 },
  partner: { dx: 0.28, dz: -0.14, yaw: -1.35 },
  child1: { dx: -0.22, dz: 0.48, yaw: 2.85 },
  child2: { dx: 0.45, dz: 0.44, yaw: -2.6 },
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function dampAngle(cur, target, lambda, dt) {
  let diff = ((target - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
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
  // Genuine 3D stepped Minecraft pixel-art heart silhouette (7 merged tiny boxes)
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
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0.0, 'rgba(255, 245, 210, 1.0)');
  g.addColorStop(0.35, 'rgba(255, 214, 130, 0.75)');
  g.addColorStop(1.0, 'rgba(255, 190, 90, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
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

function enforcePixelTextures(root, aoIntensity) {
  const nearestProps = ['map', 'roughnessMap', 'metalnessMap', 'normalMap', 'emissiveMap'];
  const cutawayMats = [];
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const isCutaway = obj.name && /house_roof_cutaway/i.test(obj.name);
    const isWater = obj.name && /water|irrigation/i.test(obj.name);
    const isCloud = obj.name && /cloud/i.test(obj.name);

    obj.castShadow = !isWater && !isCloud;
    obj.receiveShadow = !isCloud;

    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      for (const p of nearestProps) {
        const tex = m[p];
        if (tex) {
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
          tex.generateMipmaps = false;
          tex.needsUpdate = true;
        }
      }
      // Keep Cycles path-traced AO lightmap smoothly filtered!
      if (m.aoMap) {
        m.aoMap.magFilter = THREE.LinearFilter;
        m.aoMap.minFilter = THREE.LinearFilter;
        m.aoMapIntensity = aoIntensity;
        m.aoMap.needsUpdate = true;
      }
      if (isCloud) {
        m.transparent = true;
        m.depthWrite = false;
        m.opacity = 0.72;
      } else if (isWater) {
        m.transparent = true;
        m.depthWrite = false;
        m.opacity = 0.80;
        m.roughness = 0.08;
      }
      if (isCutaway || (m.name && /Mat_VoxelCutaway/i.test(m.name))) {
        m.transparent = true;
        m.opacity = 1.0;
        if (!cutawayMats.includes(m)) cutawayMats.push(m);
      }
    }
  });
  return cutawayMats;
}

function buildTerrainHeightSampler(islandObj) {
  const GRID = 48;
  const MIN_X = -8.0;
  const MAX_X = 8.0;
  const MIN_Z = -7.0;
  const MAX_Z = 7.0;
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
      origin.set(x, 12, z);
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
    return heights[iz * GRID + ix];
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

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 240);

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
  controls.minDistance = 4.2;
  controls.maxDistance = 30.0;

  const rmq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reducedMotion = Boolean(rmq && rmq.matches);

  // Sky & Real Blender 5.3 Cycles Equirectangular Physical IBL
  const sky = createSkyDome(120, palette);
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
      if (!skyPanoMesh) {
        const pg = new THREE.SphereGeometry(118, 40, 24);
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

  // Twinkling Twilight Starfield (dark mode upper dome)
  const STAR_COUNT = 92;
  const starPos = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    const theta = ((i * 2.39996) % (Math.PI * 2));
    const elev = 0.24 + ((i * 73) % 100) / 145;
    const r = 98;
    starPos[i * 3] = Math.cos(theta) * Math.cos(elev) * r;
    starPos[i * 3 + 1] = Math.sin(elev) * r;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(elev) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const glowSprite = makeSoftGlowSprite();
  const starMat = new THREE.PointsMaterial({
    color: 0xfff3dc,
    map: glowSprite,
    size: 1.15,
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
  const FIREFLY_COUNT = 32;
  const ffPos = new Float32Array(FIREFLY_COUNT * 3);
  const ffSeed = new Float32Array(FIREFLY_COUNT * 4);
  for (let i = 0; i < FIREFLY_COUNT; i++) {
    const ang = (i / FIREFLY_COUNT) * Math.PI * 2 + i * 0.37;
    const rad = 1.6 + ((i * 37) % 100) / 18;
    const baseY = 1.2 + ((i * 29) % 100) / 36;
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
    size: 0.32,
    transparent: true,
    opacity: palette.fireflyOpacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  fireflies.frustumCulled = false;
  scene.add(fireflies);

  // Lights
  const hemiLight = new THREE.HemisphereLight(palette.hemiSky, palette.hemiGround, palette.hemiIntensity);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(palette.sunColor, palette.sunIntensity);
  sunLight.position.set(14, 15, 11);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 48;
  sunLight.shadow.camera.left = -11;
  sunLight.shadow.camera.right = 11;
  sunLight.shadow.camera.top = 11;
  sunLight.shadow.camera.bottom = -11;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(palette.rimColor, palette.rimIntensity);
  rimLight.position.set(-12, 8, -11);
  scene.add(rimLight);

  const hearthLight = new THREE.PointLight(palette.hearthColor, palette.hearthIntensity, 7.5, 1.7);
  hearthLight.position.set(-4.2, 2.0, -2.2);
  scene.add(hearthLight);

  const barnLight = new THREE.PointLight(palette.barnLightColor, palette.barnLightIntensity, 7.0, 1.8);
  barnLight.position.set(3.4, 2.3, -1.6);
  scene.add(barnLight);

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
    glowSprite.dispose();
    if (envRT) envRT.dispose();
    renderer.dispose();
    if (typeof renderer.forceContextLoss === 'function') {
      try { renderer.forceContextLoss(); } catch { /* ignore */ }
    }
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
  };

  // Load Blender 5.3 Cycles-baked Minecraft Farmhouse GLB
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

  const cutawayMats = enforcePixelTextures(root, palette.aoIntensity);

  // Discover Blender-authored nodes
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
  const treeStages = [1, 2, 3, 4].map((s) => findNode(root, `tree_stage_${s}`));

  const crops = [];
  for (let i = 1; i <= 16; i++) {
    const c = findNode(root, `crop_${String(i).padStart(2, '0')}`);
    if (c) crops.push({ obj: c, phase: i * 0.71, baseScaleY: 1.0 });
  }

  // Exact world anchors from loaded GLB
  const getWorldPos = (node, fallback) => {
    if (!node) return fallback.clone();
    const v = new THREE.Vector3();
    node.getWorldPosition(v);
    return v;
  };
  const smokeOrigin = getWorldPos(chimneyEmitter, new THREE.Vector3(-5.25, 4.45, -2.4));
  const hearthOrigin = getWorldPos(hearthAnchor, new THREE.Vector3(-4.2, 1.85, -2.2));
  hearthLight.position.copy(hearthOrigin);
  const houseOrigin = getWorldPos(houseGroup, new THREE.Vector3(-3.4, 1.1, -2.2));
  const gardenOrigin = getWorldPos(gardenGroup, new THREE.Vector3(-3.1, 0.55, 2.3));
  const barnOrigin = getWorldPos(barnGroup, new THREE.Vector3(3.5, 0.55, -2.1));
  const roofBaseY = houseRoof ? houseRoof.position.y : 0;
  const cloudBaseY = cloudSea ? cloudSea.position.y : 0;

  // Heightfield sampler from baked terrain mesh
  const getGroundY = buildTerrainHeightSampler(islandBase);
  let houseFloorY = houseOrigin.y + 0.30;
  if (houseInterior) {
    const ib = new THREE.Box3().setFromObject(houseInterior);
    houseFloorY = ib.min.y + 0.12;
  }

  // Zone Hit Proxies for effortless tapping & clicking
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
  addHitBox('house', 'Farmhouse', [-3.4, 2.3, -2.2], [4.4, 3.8, 3.8]);
  addHitBox('shed', 'Animal Barn', [3.2, 1.8, -1.6], [5.0, 3.0, 4.6]);
  addHitBox('garden', 'Farmland', [-3.1, 1.0, 2.3], [3.2, 1.6, 3.2]);
  addHitBox('tree', 'Great Tree', [4.5, 2.8, 2.3], [4.0, 5.2, 4.0]);
  addHitBox('mindset', 'Study Pavilion', [0.2, 1.2, 4.1], [2.8, 2.2, 2.2]);

  // Tag direct animal/building meshes for instant tap response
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
  treeStages.forEach((t) => tagZoneRecursive(t, 'tree', 'Great Tree'));

  // Bind Articulated Family Entities
  const familyConfigs = [
    { key: 'mohnish', name: 'char_mohnish', speed: 1.15, phase: 0.0 },
    { key: 'partner', name: 'char_partner', speed: 1.08, phase: 1.4 },
    { key: 'child1', name: 'char_child_1', speed: 1.55, phase: 2.3 },
    { key: 'child2', name: 'char_child_2', speed: 1.65, phase: 3.8 },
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

  // Bind Articulated Farm Animals
  const makeRoamer = (name, zoneId, bounds, speed, species, phase = 0) => {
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
    };
    tagZoneRecursive(joints.root, zoneId, name, actor);
    return actor;
  };

  const horses = [
    makeRoamer('animal_horse_chestnut', 'shed', { minX: 2.05, maxX: 3.85, minZ: -1.15, maxZ: -0.20 }, 0.65, 'horse', 0.2),
    makeRoamer('animal_horse_golden', 'shed', { minX: 2.25, maxX: 4.05, minZ: -1.25, maxZ: -0.25 }, 0.62, 'horse', 1.7),
  ].filter(Boolean);

  const chickens = [1, 2, 3, 4, 5].map((i) =>
    makeRoamer(`animal_chicken_${i}`, 'shed', { minX: 4.35, maxX: 5.95, minZ: -0.95, maxZ: 0.75 }, 0.72, 'chicken', i * 0.9)
  ).filter(Boolean);

  const dog = makeRoamer('animal_dog', 'house', { minX: -1.95, maxX: -0.75, minZ: -0.25, maxZ: 1.55 }, 1.45, 'dog', 0.5);

  const sheep = [1, 2].map((i) =>
    makeRoamer(`animal_sheep_${i}`, 'tree', { minX: 2.35, maxX: 4.35, minZ: 2.25, maxZ: 3.65 }, 0.42, 'sheep', i * 2.1)
  ).filter(Boolean);

  const allAnimals = [...horses, ...chickens, ...(dog ? [dog] : []), ...sheep];

  // 3 Lightweight Physics-Driven Instanced Particle Layers (3 draw calls total!):
  //   1. smokeMesh — soft translucent curling chimney smoke puffs
  //   2. heartMesh — genuine 3D stepped Minecraft pixel-art hearts!
  //   3. fxMesh    — crisp water splash droplets, golden barn feed & hearth embers
  const MAX_SMOKE = 48;
  const MAX_HEARTS = 36;
  const MAX_FX = 72;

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
    emissiveIntensity: 0.65,
    roughness: 0.42,
    metalness: 0.0,
  });
  const heartMesh = new THREE.InstancedMesh(heartGeo, heartMat, MAX_HEARTS);
  heartMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  heartMesh.frustumCulled = false;
  scene.add(heartMesh);

  const fxGeo = new THREE.BoxGeometry(1, 1, 1);
  const fxMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false });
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

  function triggerActionFX(kind) {
    if (kind === 'water') {
      for (let i = 0; i < 32; i++) {
        const ang = (i / 32) * Math.PI * 2 + Math.random() * 0.25;
        const spd = 0.8 + Math.random() * 1.45;
        spawnParticle({
          kind: 'water',
          x: gardenOrigin.x + (Math.random() - 0.5) * 0.9,
          y: gardenOrigin.y + 0.95,
          z: gardenOrigin.z + (Math.random() - 0.5) * 0.9,
          vx: Math.cos(ang) * spd,
          vy: 2.8 + Math.random() * 1.8,
          vz: Math.sin(ang) * spd,
          maxAge: 1.45 + Math.random() * 0.45,
          size0: 0.10,
          size1: 0.06,
          color: i % 2 === 0 ? 0x4cc4e6 : 0x9ce8ff,
        });
      }
      crops.forEach((c) => {
        c.baseScaleY = Math.min(1.22, c.baseScaleY + 0.06);
      });
    } else if (kind === 'feed') {
      for (let i = 0; i < 28; i++) {
        spawnParticle({
          kind: 'feed',
          x: barnOrigin.x + (Math.random() - 0.5) * 1.2,
          y: barnOrigin.y + 1.15,
          z: barnOrigin.z + 1.1 + (Math.random() - 0.5) * 0.5,
          vx: (Math.random() - 0.5) * 1.8,
          vy: 2.2 + Math.random() * 1.5,
          vz: 0.8 + Math.random() * 1.2,
          maxAge: 1.65 + Math.random() * 0.35,
          size0: 0.11,
          size1: 0.06,
          color: i % 2 === 0 ? 0xf2c95e : 0xd9a13b,
        });
      }
      for (const a of [...horses, ...chickens]) {
        if (!a.joints.root.visible) continue;
        a.hopVel = a.species === 'horse' ? 2.85 : 3.2;
        a.excitedTimer = 2.6;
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
      const originY = activeZone === 'house' ? houseFloorY + 1.35 : 1.75;
      const originZ = activeZone === 'house' ? houseOrigin.z : (familyActors[0]?.joints.root.position.z || 0);
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        spawnParticle({
          kind: 'love',
          x: originX + Math.cos(ang) * (0.28 + Math.random() * 0.85),
          y: originY + Math.random() * 0.3,
          z: originZ + Math.sin(ang) * (0.28 + Math.random() * 0.85),
          vx: Math.cos(ang) * 0.18,
          vy: 0.68 + Math.random() * 0.45,
          vz: Math.sin(ang) * 0.18,
          maxAge: 2.3 + Math.random() * 0.7,
          size0: 0.34,
          size1: 0.14,
          color: i % 3 === 0 ? 0xf2c97d : 0xe24d54,
        });
      }
      familyActors.forEach((f) => { f.hopVel = 2.1; });
    }
  }

  // Camera & Zone State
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
  let rafId = 0;
  let lastNow = performance.now();
  let simTime = 0;

  // Initial camera placement
  camera.position.copy(ZONE_CAMERAS.overview.pos);
  controls.target.copy(ZONE_CAMERAS.overview.target);
  controls.update();

  // Pre-seed a soft curling plume of chimney smoke so Frame 0 already feels alive!
  for (let i = 0; i < 16; i++) {
    const ageFrac = i / 16;
    const p = spawnParticle({
      kind: 'smoke',
      x: smokeOrigin.x + ageFrac * 1.45 + Math.sin(ageFrac * 5.2) * 0.28,
      y: smokeOrigin.y + ageFrac * 2.55,
      z: smokeOrigin.z - ageFrac * 0.55 + Math.cos(ageFrac * 4.4) * 0.22,
      vx: 0.36,
      vy: 0.56,
      vz: -0.14,
      maxAge: 4.8,
      size0: 0.11,
      size1: 0.56,
      color: palette.smokeColor,
    });
    p.age = ageFrac * 4.2;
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
    const preset = ZONE_CAMERAS[key];
    camGoalPos.copy(preset.pos);
    camGoalTarget.copy(preset.target);
    cameraLerping = true;
    controls.autoRotate = false;

    // Bring all 4 family actors briskly inside through the open doorway when entering the farmhouse!
    if (key === 'house' && prevZone !== 'house') {
      for (const actor of familyActors) {
        const spot = HOUSE_INTERIOR_SPOTS[actor.key];
        const r = actor.joints.root;
        const tx = houseOrigin.x + spot.dx;
        const tz = houseOrigin.z + spot.dz;
        if (Math.hypot(tx - r.position.x, tz - r.position.z) > 2.2) {
          r.position.x = houseOrigin.x + spot.dx * 0.4;
          r.position.z = houseOrigin.z + 0.95;
          r.position.y = houseFloorY;
        }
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
    const chapterIndex = clamp(Number(metrics.chapterIndex ?? 2), 0, 3);
    const unlockedHorses = clamp(Number(metrics.unlockedHorses ?? 1), 1, 2);
    const unlockedSheep = clamp(Number(metrics.unlockedSheep ?? 0), 0, 2);
    const chickenCount = clamp(Number(metrics.chickenCount ?? 3), 1, 5);
    currentCropStage = clamp(Number(metrics.cropStage ?? 2), 1, 3);
    currentCropHydration = clamp(Number(metrics.cropHydrationPct ?? 55), 0, 100);

    // Great Voxel Tree growth stage
    let stageIdx = chapterIndex;
    if (dsaPct >= 85 && stageIdx < 3) stageIdx = 3;
    else if (dsaPct >= 55 && stageIdx < 2) stageIdx = 2;
    else if (dsaPct >= 25 && stageIdx < 1) stageIdx = 1;
    treeStages.forEach((node, idx) => {
      if (!node) return;
      node.visible = idx === stageIdx;
      if (idx === stageIdx) node.scale.setScalar(0.95 + (dsaPct / 100) * 0.10);
    });

    // Wet vs Dry farmland soil sheen
    const isWet = currentCropHydration >= 55;
    if (soilWet) soilWet.visible = isWet;
    if (soilDry) soilDry.visible = !isWet;

    // Crop height growth based on stage & hydration
    const baseCropH = currentCropStage === 3 ? 1.15 : currentCropStage === 2 ? 0.88 : 0.55;
    crops.forEach((c) => {
      c.baseScaleY = baseCropH;
      c.obj.scale.y = baseCropH;
    });

    // Unlockable horses, sheep & coop chickens
    horses.forEach((h, idx) => {
      if (h.joints?.root) h.joints.root.visible = idx < unlockedHorses;
    });
    sheep.forEach((s, idx) => {
      if (s.joints?.root) s.joints.root.visible = idx < unlockedSheep;
    });
    chickens.forEach((c, idx) => {
      if (c.joints?.root) c.joints.root.visible = idx < chickenCount;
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

    // 1. Cutaway Farmhouse Roof spring animation
    const roofGoal = activeZone === 'house' ? 1.0 : 0.0;
    houseCutawayProgress = dampScalar(houseCutawayProgress, roofGoal, 5.2, dt);
    if (houseRoof) {
      houseRoof.position.y = roofBaseY + houseCutawayProgress * 3.35;
      houseRoof.visible = houseCutawayProgress < 0.96;
      const op = clamp(1.0 - houseCutawayProgress * 1.15, 0.0, 1.0);
      for (const m of cutawayMats) {
        m.opacity = op;
      }
    }

    // 2. Hearth flicker, Barn windmill rotation, Cloud drift, Fireflies & Twinkling stars
    hearthLight.intensity = p.hearthIntensity * (0.9 + 0.14 * Math.sin(simTime * 7.2) + 0.06 * Math.sin(simTime * 13.5));
    if (windmillRotor) {
      windmillRotor.rotation.z -= dt * 0.68;
    }
    if (cloudSea) {
      cloudSea.position.y = cloudBaseY + Math.sin(simTime * 0.35) * 0.10;
      cloudSea.rotation.y = simTime * 0.008;
    }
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
      const ang = a0 + simTime * (0.08 + (i % 4) * 0.02);
      ffArr[i * 3] = Math.cos(ang) * rad;
      ffArr[i * 3 + 1] = y0 + Math.sin(simTime * 1.15 + ph) * 0.32;
      ffArr[i * 3 + 2] = Math.sin(ang) * rad;
    }
    ffAttr.needsUpdate = true;

    // 3. Crops gentle breeze sway
    for (const c of crops) {
      c.obj.rotation.z = Math.sin(simTime * 1.9 + c.phase) * 0.045;
      c.obj.scale.y = dampScalar(c.obj.scale.y, c.baseScaleY, 4.0, dt);
    }

    // 4. Autonomous Roaming Family (Couple + 2 Playful Children!)
    for (const actor of familyActors) {
      const r = actor.joints.root;
      const isInside = activeZone === 'house';
      let targetX, targetZ, desiredYaw = r.rotation.y, moveSpeed = 0;

      if (isInside) {
        const spot = HOUSE_INTERIOR_SPOTS[actor.key];
        targetX = houseOrigin.x + spot.dx;
        targetZ = houseOrigin.z + spot.dz;
        const dx = targetX - r.position.x;
        const dz = targetZ - r.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.06) {
          const step = Math.min(dist, actor.speed * 2.15 * dt);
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

      // Gravity hop physics
      if (actor.hopY > 0 || actor.hopVel !== 0) {
        actor.hopVel -= 9.8 * dt;
        actor.hopY += actor.hopVel * dt;
        if (actor.hopY <= 0) {
          actor.hopY = 0;
          actor.hopVel = 0;
        }
      }

      r.rotation.y = dampAngle(r.rotation.y, desiredYaw, 6.5, dt);

      // Articulated Minecraft limb swing!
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

    // 4b. Soft actor-to-actor separation outdoors so family & dog never overlap
    if (activeZone !== 'house') {
      const solidEntities = [
        ...familyActors.map((a) => a.joints.root),
        ...(dog && dog.joints.root.visible ? [dog.joints.root] : []),
      ];
      const minSep = 0.78;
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

    // 5. Autonomous Farm Animals (Horses, Chickens, Shepherd Dog, Meadow Sheep)
    for (const a of allAnimals) {
      const r = a.joints.root;
      if (!r.visible) continue;
      if (a.excitedTimer > 0) a.excitedTimer = Math.max(0, a.excitedTimer - dt);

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
          a.pauseTimer = 2.4 + Math.random() * 3.4;
          if (a.species === 'chicken' && Math.random() > 0.6) a.hopVel = 2.1;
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
        if (a.joints.tail) a.joints.tail.rotation.y = Math.sin(simTime * 11.5) * 0.45;
        if (a.joints.legFL) a.joints.legFL.rotation.x = stride * 1.1;
        if (a.joints.legFR) a.joints.legFR.rotation.x = -stride * 1.1;
        if (a.joints.legBL) a.joints.legBL.rotation.x = -stride * 1.1;
        if (a.joints.legBR) a.joints.legBR.rotation.x = stride * 1.1;
      } else if (a.species === 'sheep') {
        if (a.joints.head) a.joints.head.rotation.x = a.grazing ? 0.52 : Math.sin(simTime * 1.3 + a.phase) * 0.06;
        if (a.joints.legFL) a.joints.legFL.rotation.x = stride;
        if (a.joints.legFR) a.joints.legFR.rotation.x = -stride;
        if (a.joints.legBL) a.joints.legBL.rotation.x = -stride;
        if (a.joints.legBR) a.joints.legBR.rotation.x = stride;
      }
    }

    // 6. Voxel Particle Physics Simulation across 3 crisp InstancedMesh layers
    smokeSpawnAccum += dt;
    if (smokeSpawnAccum >= 0.30) {
      smokeSpawnAccum = 0;
      spawnParticle({
        kind: 'smoke',
        x: smokeOrigin.x + (Math.random() - 0.5) * 0.36,
        y: smokeOrigin.y + 0.05,
        z: smokeOrigin.z + (Math.random() - 0.5) * 0.36,
        vx: 0.16 + (Math.random() - 0.5) * 0.28,
        vy: 0.45 + Math.random() * 0.23,
        vz: -0.06 + (Math.random() - 0.5) * 0.24,
        maxAge: 4.5 + Math.random() * 1.1,
        size0: 0.10,
        size1: 0.56,
        color: p.smokeColor,
      });
    }

    if (houseCutawayProgress > 0.12) {
      emberSpawnAccum += dt;
      if (emberSpawnAccum >= 0.18) {
        emberSpawnAccum = 0;
        spawnParticle({
          kind: 'ember',
          x: hearthOrigin.x + (Math.random() - 0.5) * 0.24,
          y: hearthOrigin.y - 0.18,
          z: hearthOrigin.z + (Math.random() - 0.5) * 0.24,
          vx: (Math.random() - 0.5) * 0.18,
          vy: 0.65 + Math.random() * 0.35,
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
    renderer.render(scene, camera);
  }

  function animate(now) {
    rafId = 0;
    if (disposed || document.hidden) return;
    const rawDt = (now - lastNow) / 1000;
    lastNow = now;
    const dt = clamp(rawDt > 0 ? rawDt : 0.016, 0.001, 0.05);

    stepPhysics(dt);
    controls.update();
    renderer.render(scene, camera);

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
    camera.aspect = w / h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h, false);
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
    glowSprite.dispose();
    smokeGeo.dispose();
    smokeMat.dispose();
    heartGeo.dispose();
    heartMat.dispose();
    fxGeo.dispose();
    fxMat.dispose();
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
