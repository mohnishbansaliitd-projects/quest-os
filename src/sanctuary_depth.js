// QuestOS Living Sanctuary — Path B: Zero-dependency WebGL1 3D Depth Parallax Engine.
const VS = `attribute vec2 a_pos;varying vec2 v_uv;void main(){v_uv=vec2(a_pos.x*0.5+0.5,0.5-a_pos.y*0.5);gl_Position=vec4(a_pos,0.0,1.0);}`;

const FS = `precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_imgA,u_depthA,u_imgB,u_depthB;
uniform float u_mix,u_blur,u_time,u_intensity,u_isLight,u_imgARatio,u_imgBRatio,u_hasDepthA,u_hasDepthB;
uniform vec2 u_offset,u_resolution;

vec2 coverUv(vec2 uv,float ir,float vr){
  vec2 s=vr>ir?vec2(1.0,ir/vr):vec2(vr/ir,1.0);
  return (uv-0.5)*s+0.5;
}
vec2 clampUv(vec2 uv){return clamp(uv,vec2(0.002),vec2(0.998));}
float depthAt(sampler2D dt,vec2 uv,float has){
  if(has<0.5){
    float h=smoothstep(0.08,0.92,uv.y);
    float c=1.0-smoothstep(0.0,0.72,abs(uv.x-0.5));
    return clamp(h*0.78+c*0.22,0.0,1.0);
  }
  return texture2D(dt,clampUv(uv)).r;
}
vec3 sampleWorld(sampler2D it,sampler2D dt,vec2 raw,float ir,float vr,float has){
  // 1.07x overscan keeps edges clean at max +-0.032 parallax
  vec2 b=(coverUv(raw,ir,vr)-0.5)/1.07+0.5;
  float d0=depthAt(dt,b,has);
  if(u_blur<0.008){
    vec2 p1=clampUv(b-u_offset*(d0-0.44)*0.62);
    float d1=mix(d0,depthAt(dt,p1,has),0.55);
    return texture2D(it,clampUv(b-u_offset*(d1-0.42))).rgb;
  }
  vec2 c=clampUv(b-u_offset*(d0-0.42));
  float r=u_blur*0.014,dr=r*0.72;
  vec3 a=texture2D(it,c).rgb*0.20;
  a+=texture2D(it,clampUv(c+vec2(r,0.0))).rgb*0.10;
  a+=texture2D(it,clampUv(c-vec2(r,0.0))).rgb*0.10;
  a+=texture2D(it,clampUv(c+vec2(0.0,r*1.15))).rgb*0.10;
  a+=texture2D(it,clampUv(c-vec2(0.0,r*1.15))).rgb*0.10;
  a+=texture2D(it,clampUv(c+vec2(dr,dr))).rgb*0.10;
  a+=texture2D(it,clampUv(c+vec2(-dr,dr))).rgb*0.10;
  a+=texture2D(it,clampUv(c+vec2(dr,-dr))).rgb*0.10;
  a+=texture2D(it,clampUv(c+vec2(-dr,-dr))).rgb*0.10;
  return a;
}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float fireflies(vec2 uv,float aspect,float t,float s){
  float g=0.0;
  for(int i=0;i<10;i++){
    float fi=float(i),sd=hash(vec2(fi+1.7,fi*3.13+0.5));
    float act=smoothstep(0.0,0.9,s*1.15-fi*0.075);
    if(act<=0.01)continue;
    float px=fract(sd*2.17+sin(t*(0.28+sd*0.18)+fi*1.9)*0.08+u_offset.x*1.4);
    float py=fract(0.88-mod(t*(0.16+sd*0.22)*0.085+sd*1.37,0.82));
    vec2 d=uv-vec2(px,py);d.x*=aspect;
    float ds=dot(d,d),tw=0.45+0.55*sin(t*(1.8+sd*2.6)+fi*4.7);
    g+=(exp(-ds*(1500.0+sd*1100.0))+exp(-ds*190.0)*0.24)*tw*act;
  }
  return g;
}
void main(){
  float vr=max(u_resolution.x,1.0)/max(u_resolution.y,1.0);
  vec3 c=sampleWorld(u_imgA,u_depthA,v_uv,u_imgARatio,vr,u_hasDepthA);
  if(u_mix>0.004)c=mix(c,sampleWorld(u_imgB,u_depthB,v_uv,u_imgBRatio,vr,u_hasDepthB),smoothstep(0.0,1.0,u_mix));
  float m=noise(vec2(v_uv.x*2.6+u_time*0.025+u_offset.x*1.8,v_uv.y*3.1))*0.65+noise(vec2(v_uv.x*4.8-u_time*0.018,v_uv.y*4.2+1.7))*0.35;
  float mist=smoothstep(0.46,0.98,v_uv.y)*(0.48+0.52*m);
  c=mix(c,mix(vec3(0.91,0.72,0.40),vec3(0.97,0.94,0.88),u_isLight),mist*mix(0.11,0.16,u_isLight));
  float rad=length((v_uv-vec2(0.5,0.46))*vec2(1.05,1.15));
  float vig=smoothstep(0.28,1.08,rad),vm=mix(0.05,0.28,u_blur);
  vec3 scrim=mix(vec3(0.075,0.068,0.082),vec3(0.96,0.945,0.915),u_isLight);
  float sa=mix(vig*0.34+vm*0.58+smoothstep(0.58,1.0,v_uv.y)*0.20,vm*0.78+vig*0.16+smoothstep(0.62,1.0,v_uv.y)*0.12,u_isLight);
  c=mix(c,scrim,clamp(sa,0.0,0.68));
  float ff=fireflies(v_uv,vr,u_time,clamp(u_intensity,0.18,1.0));
  c+=mix(vec3(1.0,0.82,0.44),vec3(0.96,0.69,0.26),u_isLight)*ff*mix(0.92,0.52,u_isLight);
  gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);
}`;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function compile(gl, type, src) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function setClampLinear(gl) {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
}

function solidTex(gl, r, g, b) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  setClampLinear(gl);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([r, g, b, 255]));
  return t;
}

export function createSanctuaryDepthEngine(canvasEl) {
  if (!canvasEl || typeof window === 'undefined') return { ok: false };
  let gl = null;
  try {
    const o = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'default' };
    gl = canvasEl.getContext('webgl', o) || canvasEl.getContext('experimental-webgl', o);
  } catch {
    return { ok: false };
  }
  if (!gl) return { ok: false };

  const vs = compile(gl, gl.VERTEX_SHADER, VS);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return { ok: false };
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return { ok: false };
  }
  gl.useProgram(prog);

  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const FS_KEYS = ['imgA','depthA','imgB','depthB','mix','offset','blur','time','intensity','isLight','resolution','imgARatio','imgBRatio','hasDepthA','hasDepthB'];
  const loc = Object.fromEntries(FS_KEYS.map((k) => [k, gl.getUniformLocation(prog, 'u_' + k)]));
  ['imgA','depthA','imgB','depthB'].forEach((k, i) => gl.uniform1i(loc[k], i));

  const fallbackImg = solidTex(gl, 24, 21, 26);
  const fallbackDepth = solidTex(gl, 128, 128, 128);
  const tex = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); };
  const bindWorld = (eIA, eDA, eIB, eDB, rA, rB) => {
    tex(0, rA ? eIA.tex : fallbackImg);
    tex(1, eDA && eDA.ready ? eDA.tex : fallbackDepth);
    tex(2, rB ? eIB.tex : rA ? eIA.tex : fallbackImg);
    tex(3, eDB && eDB.ready ? eDB.tex : fallbackDepth);
  };
  const cache = new Map();

  let destroyed = false, paused = false, lost = false, raf = 0;
  let t0 = performance.now(), last = t0;
  const rmq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reduced = Boolean(rmq && rmq.matches);

  let worldId = null, slotA = { i: null, d: null }, slotB = { i: null, d: null };
  let mixV = 0, trans = false, revealed = false;
  let tBlur = 1, cBlur = 1, tLight = 0, cLight = 0, tInt = 0.55, cInt = 0.55;
  let pX = 0, pY = 0, gX = 0, gY = 0, swipe = 0, oX = 0, oY = 0, vW = 1, vH = 1;

  function loadTex(url) {
    if (!url || destroyed || lost) return null;
    if (cache.has(url)) return cache.get(url);
    const e = { tex: null, ratio: 1.5, ready: false };
    cache.set(url, e);
    const img = new Image();
    img.decoding = 'async';
    if (/^https?:\/\//.test(url) && !url.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (destroyed || lost || !cache.has(url)) return;
      const t = gl.createTexture();
      if (!t) return;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      setClampLinear(gl);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      e.tex = t;
      e.ratio = img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1.5;
      e.ready = true;
      renderIfIdle();
    };
    img.src = url;
    return e;
  }

  function draw(now) {
    if (destroyed || lost) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    const el = (now - t0) / 1000;
    if (trans) {
      mixV += reduced ? 1 : dt * 1.45;
      if (mixV >= 1) { slotA = { ...slotB }; slotB = { i: null, d: null }; mixV = 0; trans = false; }
    }
    const k = reduced ? 1 : 1 - Math.exp(-dt * 6.5);
    cBlur += (tBlur - cBlur) * k;
    cLight += (tLight - cLight) * k;
    cInt += (tInt - cInt) * k;
    const amp = revealed ? 0.032 : 0.012;
    const iX = reduced ? 0 : Math.sin(el * 0.37) * (revealed ? 0.0055 : 0.0038);
    const iY = reduced ? 0 : Math.cos(el * 0.23) * (revealed ? 0.0036 : 0.0024);
    const pk = reduced ? 1 : 1 - Math.exp(-dt * 5.2);
    oX += (clamp(pX * 0.72 + gX * 0.55 + swipe * 0.48, -1, 1) * amp + iX - oX) * pk;
    oY += (clamp(pY * 0.68 + gY * 0.45, -1, 1) * amp * 0.78 + iY - oY) * pk;

    const eIA = slotA.i ? cache.get(slotA.i) : null;
    const eDA = slotA.d ? cache.get(slotA.d) : null;
    const eIB = slotB.i ? cache.get(slotB.i) : null;
    const eDB = slotB.d ? cache.get(slotB.d) : null;
    const rA = eIA && eIA.ready, rB = eIB && eIB.ready;

    const U1 = (k, v) => gl.uniform1f(loc[k], v);
    gl.useProgram(prog);
    bindWorld(eIA, eDA, eIB, eDB, rA, rB);
    U1('mix', trans && rB ? mixV : 0); U1('blur', cBlur);
    U1('time', reduced ? 0 : el); U1('intensity', cInt); U1('isLight', cLight);
    U1('imgARatio', rA ? eIA.ratio : 1.5); U1('imgBRatio', rB ? eIB.ratio : rA ? eIA.ratio : 1.5);
    U1('hasDepthA', eDA && eDA.ready ? 1 : 0); U1('hasDepthB', eDB && eDB.ready ? 1 : 0);
    gl.uniform2f(loc.offset, oX, oY);
    gl.uniform2f(loc.resolution, vW, vH);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  const renderIfIdle = () => { if (!destroyed && !lost && (paused || reduced || !raf)) draw(performance.now()); };
  const stop = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } };
  const loop = (now) => { raf = 0; if (!destroyed && !paused && !document.hidden && !lost) { draw(now); if (!reduced) raf = requestAnimationFrame(loop); } };
  const start = () => { if (!destroyed && !paused && !document.hidden && !lost && !raf) { last = performance.now(); reduced ? draw(last) : (raf = requestAnimationFrame(loop)); } };

  const resize = () => {
    if (destroyed || lost) return;
    const rect = canvasEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round((rect.width || window.innerWidth || 390) * dpr));
    const h = Math.max(1, Math.round((rect.height || window.innerHeight || 844) * dpr));
    if (canvasEl.width !== w || canvasEl.height !== h) { canvasEl.width = w; canvasEl.height = h; }
    vW = w; vH = h;
    gl.viewport(0, 0, vW, vH);
    renderIfIdle();
  };

  const onPtr = (e) => {
    pX = clamp((e.clientX / (window.innerWidth || 1)) * 2 - 1, -1, 1);
    pY = clamp((e.clientY / (window.innerHeight || 1)) * 2 - 1, -1, 1);
    if (reduced) renderIfIdle();
  };
  const onTouch = (e) => {
    const t = e.touches && e.touches[0];
    if (!t) return;
    pX = clamp((t.clientX / (window.innerWidth || 1)) * 2 - 1, -1, 1);
    pY = clamp((t.clientY / (window.innerHeight || 1)) * 2 - 1, -1, 1);
  };
  const onOri = (e) => {
    if (e.gamma == null || e.beta == null) return;
    gX = clamp(e.gamma / 26, -1, 1);
    gY = clamp((e.beta - 46) / 30, -1, 1);
  };
  const onVis = () => (document.hidden ? stop() : start());
  const onRm = (e) => { reduced = Boolean(e.matches); stop(); start(); };
  const onLost = (e) => { e.preventDefault(); lost = true; stop(); };
  const onRestored = () => { lost = false; renderIfIdle(); start(); };

  const on = (el, ev, fn, opt) => el.addEventListener(ev, fn, opt);
  const off = (el, ev, fn) => el.removeEventListener(ev, fn);
  const passive = { passive: true };
  on(window, 'pointermove', onPtr, passive);
  on(window, 'touchmove', onTouch, passive);
  on(window, 'resize', resize, passive);
  on(document, 'visibilitychange', onVis);
  on(canvasEl, 'webglcontextlost', onLost);
  on(canvasEl, 'webglcontextrestored', onRestored);
  if (rmq) (rmq.addEventListener ? rmq.addEventListener('change', onRm) : rmq.addListener(onRm));

  let hasOri = false;
  try {
    const DO = window.DeviceOrientationEvent;
    if (DO && typeof DO.requestPermission !== 'function') {
      on(window, 'deviceorientation', onOri, passive);
      hasOri = true;
    }
  } catch { /* iOS permission gate or unsupported sensor */ }

  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(canvasEl);

  resize();
  start();

  return {
    ok: true,
    setWorld(id, beautyUrl, depthUrl) {
      if (destroyed || !beautyUrl) return;
      if (id && id === worldId && slotA.i === beautyUrl && !trans) return;
      worldId = id || beautyUrl;
      loadTex(beautyUrl);
      if (depthUrl) loadTex(depthUrl);
      if (!slotA.i) { slotA = { i: beautyUrl, d: depthUrl || null }; mixV = 0; trans = false; }
      else { slotB = { i: beautyUrl, d: depthUrl || null }; mixV = 0; trans = true; }
      renderIfIdle();
    },
    setRevealed(flag) {
      revealed = Boolean(flag);
      tBlur = revealed ? 0 : 1;
      if (reduced) cBlur = tBlur;
      renderIfIdle();
    },
    setSwipeOffset(normX) {
      const n = Number(normX);
      swipe = Number.isFinite(n) ? clamp(n, -1, 1) : 0;
      if (reduced) renderIfIdle();
    },
    setTheme(theme) {
      tLight = theme === 'light' ? 1 : 0;
      if (reduced) cLight = tLight;
      renderIfIdle();
    },
    setIntensity(ratio) {
      const r = Number(ratio);
      tInt = Number.isFinite(r) ? clamp(r, 0, 1) : 0.55;
      if (reduced) cInt = tInt;
      renderIfIdle();
    },
    pause() { paused = true; stop(); },
    resume() { if (paused) { paused = false; start(); } },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stop();
      if (ro) ro.disconnect();
      off(window, 'resize', resize);
      off(window, 'pointermove', onPtr);
      off(window, 'touchmove', onTouch);
      if (hasOri) off(window, 'deviceorientation', onOri);
      off(document, 'visibilitychange', onVis);
      off(canvasEl, 'webglcontextlost', onLost);
      off(canvasEl, 'webglcontextrestored', onRestored);
      if (rmq) (rmq.removeEventListener ? rmq.removeEventListener('change', onRm) : rmq.removeListener(onRm));
      if (!lost) {
        for (const e of cache.values()) if (e.tex) gl.deleteTexture(e.tex);
        gl.deleteTexture(fallbackImg);
        gl.deleteTexture(fallbackDepth);
        gl.deleteBuffer(vbo);
        gl.deleteProgram(prog);
      }
      cache.clear();
    },
  };
}
