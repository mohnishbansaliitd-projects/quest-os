// QuestOS Living Sanctuary — Path A: Lazy-Loaded Offline Three.js 3D Island Engine.
// Imports strictly from local ../vendor/three/* (zero CDN URLs, zero Draco WASM).

import * as THREE from '../vendor/three/three.module.min.js';
import { OrbitControls } from '../vendor/three/OrbitControls.js';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';

const THEMES = {
  dark: {
    skyTop: 0x08090c,
    skyMid: 0x1a1118,
    skyHorizon: 0x9b6532,
    skyBottom: 0x0e0b11,
    fogColor: 0x191218,
    fogDensity: 0.009,
    keyColor: 0xffd89a,
    keyIntensity: 2.65,
    hemiSky: 0x6e3b42,
    hemiGround: 0x1d1820,
    hemiIntensity: 1.05,
    rimColor: 0xf4b66a,
    rimIntensity: 1.0,
    lanternLight: 0xffb347,
    lanternLightIntensity: 2.4,
    exposure: 1.08,
    fireflyColor: 0xffd173,
    fireflyOpacity: 0.88,
    emissiveBoost: 1.35,
  },
  light: {
    skyTop: 0xe6dfd2,
    skyMid: 0xefe7d8,
    skyHorizon: 0xf2d3a0,
    skyBottom: 0xd8cbb6,
    fogColor: 0xe9dfd0,
    fogDensity: 0.007,
    keyColor: 0xffdfad,
    keyIntensity: 2.45,
    hemiSky: 0xfaf6ee,
    hemiGround: 0x7c6a5b,
    hemiIntensity: 1.25,
    rimColor: 0xffe4b8,
    rimIntensity: 0.72,
    lanternLight: 0xffc062,
    lanternLightIntensity: 1.15,
    exposure: 1.06,
    fireflyColor: 0xeda63e,
    fireflyOpacity: 0.56,
    emissiveBoost: 0.78,
  },
};

const NODE_NAMES = {
  islandBase: 'island_base',
  cloudSea: 'cloud_sea',
  homestead: 'homestead_group',
  garden: 'garden_group',
  lanterns: 'lanterns_group',
  animals: 'animals_group',
  family: 'family_group',
  treeStages: ['tree_stage_1', 'tree_stage_2', 'tree_stage_3', 'tree_stage_4'],
  emissiveMeshes: [
    { name: 'homestead_shoji_glow', weight: 1.0 },
    { name: 'homestead_porch_lantern_glow', weight: 1.0 },
    { name: 'toro_lantern_cores', weight: 1.0 },
    { name: 'garden_flowers_amber', weight: 0.45 },
  ],
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function makeFireflySprite() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(255, 248, 220, 1.0)');
  g.addColorStop(0.28, 'rgba(255, 212, 120, 0.85)');
  g.addColorStop(0.62, 'rgba(232, 162, 68, 0.22)');
  g.addColorStop(1.0, 'rgba(232, 162, 68, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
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
        float h = normalize(vWorldPos).y + 0.14;
        vec3 col = h >= 0.0
          ? mix(mix(uHorizon, uMid, smoothstep(0.0, 0.16, h)), uTop, smoothstep(0.12, 0.42, h))
          : mix(uHorizon, uBottom, smoothstep(0.0, -0.26, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return { mesh, geo, mat };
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

function collectEmissiveMaterials(node, out, weight = 1.0) {
  if (!node) return;
  const seen = new Set(out.map((e) => e.mat));
  node.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (seen.has(m) || !m.emissive) continue;
      const lum = m.emissive.r + m.emissive.g + m.emissive.b;
      if (lum > 0.05 || (m.name && /shoji|window|lantern|glow|ember|fire|core|warm/i.test(m.name))) {
        seen.add(m);
        out.push({
          mat: m,
          weight,
          baseIntensity: typeof m.emissiveIntensity === 'number' && m.emissiveIntensity > 0 ? m.emissiveIntensity : 1.0,
        });
      }
    }
  });
}

export async function mountSanctuary3D(containerEl, { glbUrl, stateMetrics = {}, theme = 'dark' } = {}) {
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

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 260);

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
  canvas.setAttribute('aria-label', 'Interactive 3D Sanctuary Island');
  containerEl.appendChild(canvas);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI * 0.49;

  const rmq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reducedMotion = Boolean(rmq && rmq.matches);
  controls.autoRotate = !reducedMotion;
  controls.autoRotateSpeed = 0.42;

  // Sky backdrop dome
  const sky = createSkyDome(125, palette);
  scene.add(sky.mesh);

  // Golden-hour cinema lighting
  const hemiLight = new THREE.HemisphereLight(palette.hemiSky, palette.hemiGround, palette.hemiIntensity);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(palette.keyColor, palette.keyIntensity);
  keyLight.position.set(14, 11, 10);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 42;
  keyLight.shadow.camera.left = -11;
  keyLight.shadow.camera.right = 11;
  keyLight.shadow.camera.top = 11;
  keyLight.shadow.camera.bottom = -11;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(palette.rimColor, palette.rimIntensity);
  rimLight.position.set(-12, 7, -11);
  scene.add(rimLight);

  const hearthLight = new THREE.PointLight(palette.lanternLight, palette.lanternLightIntensity, 10, 1.8);
  hearthLight.position.set(0.8, 2.1, 1.2);
  scene.add(hearthLight);

  // Early cleanup helper safe before post-load bindings exist
  const cleanupEarly = () => {
    disposed = true;
    controls.dispose();
    sky.geo.dispose();
    sky.mat.dispose();
    renderer.dispose();
    if (typeof renderer.forceContextLoss === 'function') {
      try { renderer.forceContextLoss(); } catch { /* ignore */ }
    }
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
  };

  // Load GLB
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

  // Enable clean shadows & discover nodes
  const nodes = {
    islandBase: findNode(root, NODE_NAMES.islandBase),
    cloudSea: findNode(root, NODE_NAMES.cloudSea),
    homestead: findNode(root, NODE_NAMES.homestead),
    garden: findNode(root, NODE_NAMES.garden),
    lanterns: findNode(root, NODE_NAMES.lanterns),
    animals: findNode(root, NODE_NAMES.animals),
    family: findNode(root, NODE_NAMES.family),
    treeStages: NODE_NAMES.treeStages.map((n) => findNode(root, n)),
  };

  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const isCloudOrSmoke = obj.name && /cloud|smoke|mist/i.test(obj.name);
    obj.castShadow = !isCloudOrSmoke;
    obj.receiveShadow = !isCloudOrSmoke;
    if (isCloudOrSmoke && obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        m.depthWrite = false;
      }
    }
  });

  // Collect emissive materials from exact locked GLB child meshes first, then groups
  const emissiveEntries = [];
  for (const spec of NODE_NAMES.emissiveMeshes) {
    collectEmissiveMaterials(findNode(root, spec.name), emissiveEntries, spec.weight);
  }
  collectEmissiveMaterials(nodes.lanterns, emissiveEntries, 1.0);
  collectEmissiveMaterials(nodes.homestead, emissiveEntries, 1.0);

  // Fit camera and shadow frustum tightly to island bounding box
  root.updateMatrixWorld(true);
  const fullBox = new THREE.Box3().setFromObject(root);
  const focusBox = nodes.islandBase
    ? new THREE.Box3().setFromObject(nodes.islandBase)
    : fullBox.clone();
  if (nodes.homestead) focusBox.expandByObject(nodes.homestead);
  for (const t of nodes.treeStages) {
    if (t) focusBox.expandByObject(t);
  }
  const fitBox = focusBox.isEmpty() ? fullBox : focusBox;
  const center = fitBox.getCenter(new THREE.Vector3());
  const size = fitBox.getSize(new THREE.Vector3());
  const radius = Math.max(2.5, size.length() * 0.5);

  const shadowPad = Math.max(8, radius * 1.25);
  keyLight.position.set(center.x + radius * 1.4, center.y + radius * 1.15, center.z + radius * 1.0);
  keyLight.target.position.copy(center);
  scene.add(keyLight.target);
  keyLight.shadow.camera.left = -shadowPad;
  keyLight.shadow.camera.right = shadowPad;
  keyLight.shadow.camera.top = shadowPad;
  keyLight.shadow.camera.bottom = -shadowPad;
  keyLight.shadow.camera.far = shadowPad * 4.5;
  keyLight.shadow.camera.updateProjectionMatrix();

  const defaultTarget = new THREE.Vector3(center.x, center.y + size.y * 0.14, center.z);
  const computeHomeCameraPos = (aspect) => {
    const safeAspect = Math.max(aspect || 1, 0.42);
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * safeAspect);
    const limiting = Math.min(vFov, hFov);
    const dist = (radius / Math.sin(limiting / 2)) * 0.72;
    const elev = 0.34;
    const azimuth = 0.56;
    return new THREE.Vector3(
      defaultTarget.x + Math.sin(azimuth) * Math.cos(elev) * dist,
      defaultTarget.y + Math.sin(elev) * dist,
      defaultTarget.z + Math.cos(azimuth) * Math.cos(elev) * dist
    );
  };

  let homeCamPos = computeHomeCameraPos(width / height);
  camera.position.copy(homeCamPos);
  controls.target.copy(defaultTarget);
  controls.minDistance = radius * 0.95;
  controls.maxDistance = radius * 5.8;
  controls.update();

  // Position hearth glow near homestead veranda / lanterns
  hearthLight.distance = radius * 1.45;
  hearthLight.decay = 1.5;
  if (nodes.homestead) {
    const hBox = new THREE.Box3().setFromObject(nodes.homestead);
    const hCenter = hBox.getCenter(new THREE.Vector3());
    hearthLight.position.set(hCenter.x, hBox.min.y + (hBox.max.y - hBox.min.y) * 0.52, hCenter.z + radius * 0.16);
  }

  // Atmospheric 3D golden firefly particle system
  const MAX_FIREFLIES = 56;
  const fireflyPositions = new Float32Array(MAX_FIREFLIES * 3);
  const fireflySeeds = new Float32Array(MAX_FIREFLIES * 4); // baseAngle, baseR, baseY, phase
  for (let i = 0; i < MAX_FIREFLIES; i++) {
    const angle = (i / MAX_FIREFLIES) * Math.PI * 2 + Math.sin(i * 12.9898) * 0.7;
    const r = radius * (0.28 + ((i * 73) % 100) / 155);
    const y = center.y + size.y * (0.04 + ((i * 41) % 100) / 210);
    const phase = (i * 1.618) % (Math.PI * 2);
    fireflySeeds[i * 4] = angle;
    fireflySeeds[i * 4 + 1] = r;
    fireflySeeds[i * 4 + 2] = y;
    fireflySeeds[i * 4 + 3] = phase;
    fireflyPositions[i * 3] = center.x + Math.cos(angle) * r;
    fireflyPositions[i * 3 + 1] = y;
    fireflyPositions[i * 3 + 2] = center.z + Math.sin(angle) * r;
  }

  const fireflyGeo = new THREE.BufferGeometry();
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPositions, 3));
  const fireflyTex = makeFireflySprite();
  const fireflyMat = new THREE.PointsMaterial({
    color: palette.fireflyColor,
    map: fireflyTex,
    size: clamp(radius * 0.068, 0.14, 0.42),
    sizeAttenuation: true,
    transparent: true,
    opacity: palette.fireflyOpacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const fireflies = new THREE.Points(fireflyGeo, fireflyMat);
  fireflies.frustumCulled = false;
  scene.add(fireflies);

  // Gamification state
  let glowFactor = 1.0;
  let resetting = false;
  let userDragging = false;
  let resumeRotateTimer = 0;
  let rafId = 0;
  const startTime = performance.now();
  const cloudBaseY = nodes.cloudSea ? nodes.cloudSea.position.y : 0;

  function applyMetrics(metrics = {}) {
    const dsaPct = clamp(Number(metrics.dsaPct ?? 45), 0, 100);
    const commitmentsPct = clamp(Number(metrics.commitmentsPct ?? 40), 0, 100);
    const vitalityPct = clamp(Number(metrics.vitalityPct ?? 50), 0, 100);
    const tendedToday = Math.max(0, Number(metrics.tendedToday ?? 1));
    const chapterIndex = clamp(Number(metrics.chapterIndex ?? 2), 0, 3);

    // Tree progression (stage 1..4) driven by chapterIndex + DSA momentum
    let stageIdx = chapterIndex;
    if (dsaPct >= 85 && stageIdx < 3) stageIdx = 3;
    else if (dsaPct >= 55 && stageIdx < 2) stageIdx = 2;
    else if (dsaPct >= 25 && stageIdx < 1) stageIdx = 1;

    nodes.treeStages.forEach((node, idx) => {
      if (!node) return;
      const active = idx === stageIdx;
      node.visible = active;
      if (active) {
        const s = 0.94 + clamp((dsaPct / 100) * 0.12, 0, 0.12);
        node.scale.setScalar(s);
      }
    });

    // If none of the expected stage nodes existed, keep anything else untouched
    const richDefault = chapterIndex >= 2;
    if (nodes.garden) {
      nodes.garden.visible = richDefault || commitmentsPct >= 20 || tendedToday >= 2;
    }
    if (nodes.animals) {
      nodes.animals.visible = richDefault || vitalityPct >= 25 || chapterIndex >= 1;
    }
    if (nodes.family) {
      nodes.family.visible = richDefault || chapterIndex >= 2;
    }

    glowFactor = clamp(0.72 + (tendedToday * 0.12) + (chapterIndex * 0.1), 0.65, 1.45);
    const activeFireflies = Math.round(
      clamp(16 + tendedToday * 6 + chapterIndex * 8 + (vitalityPct / 100) * 8, 12, MAX_FIREFLIES)
    );
    fireflyGeo.setDrawRange(0, activeFireflies);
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
    keyLight.color.setHex(p.keyColor);
    keyLight.intensity = p.keyIntensity;
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;
    rimLight.color.setHex(p.rimColor);
    rimLight.intensity = p.rimIntensity;
    hearthLight.color.setHex(p.lanternLight);
    renderer.toneMappingExposure = p.exposure;
    fireflyMat.color.setHex(p.fireflyColor);
    fireflyMat.opacity = p.fireflyOpacity;
    renderOnce();
  }

  function updateAnimatedElements(elapsedSec) {
    // Gentle cloud drift
    if (nodes.cloudSea && !reducedMotion) {
      nodes.cloudSea.position.y = cloudBaseY + Math.sin(elapsedSec * 0.35) * 0.08;
      nodes.cloudSea.rotation.y = elapsedSec * 0.012;
    }

    // Soft breathing emissive glow on lanterns, shoji windows, and amber blossoms
    const p = THEMES[activeTheme];
    const pulse = reducedMotion ? 1.0 : 0.92 + 0.14 * Math.sin(elapsedSec * 1.45);
    const mult = p.emissiveBoost * glowFactor * pulse;
    for (const entry of emissiveEntries) {
      const w = entry.weight ?? 1.0;
      const effMult = 1.0 + (mult - 1.0) * w;
      entry.mat.emissiveIntensity = entry.baseIntensity * Math.max(0.4, effMult);
    }
    hearthLight.intensity = p.lanternLightIntensity * glowFactor * (0.94 + 0.1 * Math.sin(elapsedSec * 1.9));

    // Drifting fireflies
    if (!reducedMotion) {
      const posAttr = fireflyGeo.getAttribute('position');
      const arr = posAttr.array;
      for (let i = 0; i < MAX_FIREFLIES; i++) {
        const a0 = fireflySeeds[i * 4];
        const r0 = fireflySeeds[i * 4 + 1];
        const y0 = fireflySeeds[i * 4 + 2];
        const ph = fireflySeeds[i * 4 + 3];
        const ang = a0 + elapsedSec * (0.06 + (i % 5) * 0.014);
        const rr = r0 + Math.sin(elapsedSec * 0.55 + ph) * (radius * 0.05);
        arr[i * 3] = center.x + Math.cos(ang) * rr;
        arr[i * 3 + 1] = y0 + Math.sin(elapsedSec * 0.85 + ph) * 0.28;
        arr[i * 3 + 2] = center.z + Math.sin(ang) * rr;
      }
      posAttr.needsUpdate = true;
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
    const elapsed = (now - startTime) / 1000;

    if (resetting) {
      camera.position.lerp(homeCamPos, 0.1);
      controls.target.lerp(defaultTarget, 0.1);
      if (camera.position.distanceTo(homeCamPos) < 0.04 && controls.target.distanceTo(defaultTarget) < 0.02) {
        camera.position.copy(homeCamPos);
        controls.target.copy(defaultTarget);
        resetting = false;
      }
    }

    updateAnimatedElements(elapsed);
    controls.update();
    renderer.render(scene, camera);

    if (!reducedMotion || resetting) {
      rafId = requestAnimationFrame(animate);
    }
  }

  function startLoop() {
    if (disposed || document.hidden || rafId) return;
    if (reducedMotion) {
      updateAnimatedElements(0);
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

  const onControlStart = () => {
    userDragging = true;
    resetting = false;
    controls.autoRotate = false;
    if (resumeRotateTimer) {
      clearTimeout(resumeRotateTimer);
      resumeRotateTimer = 0;
    }
  };

  const onControlEnd = () => {
    userDragging = false;
    if (resumeRotateTimer) clearTimeout(resumeRotateTimer);
    if (!reducedMotion) {
      resumeRotateTimer = window.setTimeout(() => {
        if (!disposed && !userDragging && !reducedMotion) {
          controls.autoRotate = true;
        }
      }, 3500);
    }
  };

  const onControlChange = () => {
    if (reducedMotion && !disposed && !rafId) {
      renderer.render(scene, camera);
    }
  };

  const onResize = () => {
    if (disposed) return;
    const w = Math.max(1, containerEl.clientWidth || window.innerWidth || 390);
    const h = Math.max(1, containerEl.clientHeight || 420);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    homeCamPos = computeHomeCameraPos(w / h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h, false);
    if (reducedMotion) renderOnce();
  };

  const onVisibilityChange = () => {
    if (document.hidden) stopLoop();
    else startLoop();
  };

  const onReducedMotionChange = (e) => {
    reducedMotion = Boolean(e.matches);
    controls.autoRotate = !reducedMotion && !userDragging;
    stopLoop();
    startLoop();
  };

  controls.addEventListener('start', onControlStart);
  controls.addEventListener('end', onControlEnd);
  controls.addEventListener('change', onControlChange);
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  if (rmq) {
    if (rmq.addEventListener) rmq.addEventListener('change', onReducedMotionChange);
    else if (rmq.addListener) rmq.addListener(onReducedMotionChange);
  }

  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(onResize) : null;
  if (resizeObserver) resizeObserver.observe(containerEl);

  function disposeEverything() {
    if (disposed) return;
    disposed = true;
    stopLoop();
    if (resumeRotateTimer) {
      clearTimeout(resumeRotateTimer);
      resumeRotateTimer = 0;
    }
    if (resizeObserver) resizeObserver.disconnect();
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (rmq) {
      if (rmq.removeEventListener) rmq.removeEventListener('change', onReducedMotionChange);
      else if (rmq.removeListener) rmq.removeListener(onReducedMotionChange);
    }
    controls.removeEventListener('start', onControlStart);
    controls.removeEventListener('end', onControlEnd);
    controls.removeEventListener('change', onControlChange);
    controls.dispose();
    if (gltf && gltf.scene) disposeObjectTree(gltf.scene);
    sky.geo.dispose();
    sky.mat.dispose();
    fireflyGeo.dispose();
    fireflyMat.dispose();
    fireflyTex.dispose();
    renderer.dispose();
    if (typeof renderer.forceContextLoss === 'function') {
      try { renderer.forceContextLoss(); } catch { /* ignore */ }
    }
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
  }

  applyMetrics(stateMetrics);
  updateAnimatedElements(0);
  startLoop();

  return {
    updateMetrics(metrics) {
      if (disposed) return;
      applyMetrics(metrics);
      if (reducedMotion) {
        updateAnimatedElements(0);
        renderOnce();
      }
    },
    setTheme(nextTheme) {
      if (disposed) return;
      applyTheme(nextTheme);
    },
    resetCamera() {
      if (disposed) return;
      homeCamPos = computeHomeCameraPos(camera.aspect || 1);
      if (reducedMotion) {
        camera.position.copy(homeCamPos);
        controls.target.copy(defaultTarget);
        renderOnce();
      } else {
        resetting = true;
        startLoop();
      }
    },
    dispose: disposeEverything,
  };
}
