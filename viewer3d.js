// Interactive 3D model viewers (three.js). One file shared by every asset.
//
// A page needs the three.js import map (see serene-statue.html), then:
//   <script type="module" src="viewer3d.js?v=N"></script>
//
// Full viewer on an asset page; the script builds the stage and all the buttons:
//   <div class="viewer3d" data-low="models/x/X_Low.glb" data-high="models/x/X_High.glb"></div>
// Optional data-tilt="25" (on the viewer or the card) starts the camera looking down from that angle, for low, wide models.
//
// Live preview in a home page card (low poly only, spins; drag sideways to turn it, a click opens the link). The <img> inside
// stays as the picture until the model has loaded, and is all that shows if 3D can't run:
//   <a class="card-img v3d-mini" href="x.html" data-low="models/x/X_Low.glb"><img ...></a>
//
// Nothing downloads until a viewer scrolls near the screen, the high res file only
// downloads the first time someone taps "High res", and drawing stops while off-screen.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = {};
function loadModel(url, onProgress) {
  if (!cache[url]) cache[url] = new Promise((res, rej) => loader.load(url, g => res(g.scene), onProgress, rej));
  return cache[url];
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const WIRE_COLOUR = 0xc9dccf; // a pale tint of the site's green accent

// Lighting presets. key = main light, rim = back light, hemi = sky/ground fill, env = room reflections.
const LIGHTS = {
  studio: { env: 1.0, exp: 1.0, lights: { key: { c: 0xffffff, i: 1.2, p: [1, 2, 1.5] }, rim: { c: 0xffffff, i: 0 }, hemi: { c: 0xffffff, i: 0, g: 0x222222 } } },
  golden: { env: 0.25, exp: 1.05, lights: { key: { c: 0xffb46a, i: 3.2, p: [-2, 0.9, 1.2] }, rim: { c: 0x9fb8ff, i: 0.6, p: [1.5, 1.2, -2] }, hemi: { c: 0xffd9b0, i: 0.5, g: 0x3a2412 } } },
  moody:  { env: 0.06, exp: 1.1, lights: { key: { c: 0xffe2c4, i: 2.6, p: [1.6, 2.2, 0.6] }, rim: { c: 0x7fa6ff, i: 3.2, p: [-1, 0.8, -2] }, hemi: { c: 0x223040, i: 0.15, g: 0x000000 } } },
};

// Soft round contact shadow under the model.
function blobShadow() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; return m;
}

class Viewer {
  constructor(el, { interactive = true, spin = true, maxPixelRatio = 2, tilt = null } = {}) {
    this.el = el; this.tilt = tilt; this.visible = false; this.lightName = 'studio'; this.spinVel = 0;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); // throws if WebGL isn't available
    r.setPixelRatio(Math.min(devicePixelRatio, maxPixelRatio)); r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
    r.domElement.setAttribute('aria-hidden', 'true');
    el.prepend(r.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
    this.scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    this.key = new THREE.DirectionalLight(0xffffff, 1); this.rim = new THREE.DirectionalLight(0xffffff, 0); this.hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 0);
    this.scene.add(this.key, this.rim, this.hemi);
    this.pivot = new THREE.Group(); this.scene.add(this.pivot);
    // Glowing dot that shows where the main light comes from while it's being moved.
    const gc = document.createElement('canvas'); gc.width = gc.height = 64;
    const gx = gc.getContext('2d'), gg = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gg.addColorStop(0, 'rgba(255,255,255,1)'); gg.addColorStop(.25, 'rgba(255,240,215,.9)'); gg.addColorStop(1, 'rgba(255,200,140,0)');
    gx.fillStyle = gg; gx.fillRect(0, 0, 64, 64);
    this.dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), depthTest: false, transparent: true }));
    this.dot.visible = false; this.dot.renderOrder = 10; this.scene.add(this.dot); this.h = 0.3;
    // A preview card gets no mouse/touch handling at all, so swiping over it still scrolls the page and taps open the link.
    this.controls = new OrbitControls(this.camera, interactive ? r.domElement : undefined);
    Object.assign(this.controls, { enableDamping: true, autoRotate: spin, autoRotateSpeed: 1.2 });
    new ResizeObserver(() => this.resize()).observe(el);
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.loop(); }).observe(el);
    this.resize(); this.setLight('studio');
  }
  resize() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  loop() {
    if (this.running) return; this.running = true;
    const tick = () => {
      if (!this.visible) { this.running = false; return; }
      // Leftover turn after a drag in a preview card, slowing to a stop.
      if (this.spinVel) { this.pivot.rotation.y += this.spinVel; this.spinVel *= 0.92; if (Math.abs(this.spinVel) < 1e-4) this.spinVel = 0; }
      this.controls.update(); this.renderer.render(this.scene, this.camera); requestAnimationFrame(tick); };
    tick();
  }
  show(obj) {
    if (this.current) this.pivot.remove(this.current);
    if (!obj.userData.prepared) this.prepare(obj);
    this.current = obj; this.pivot.add(obj); this.setWire(this.wire);
    if (!this.framed) this.frame(obj);
  }
  prepare(obj) {
    const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3());
    obj.position.set(-c.x, -box.min.y, -c.z);
    const meshes = []; obj.traverse(o => { if (o.isMesh) meshes.push(o); });
    meshes.forEach(o => {
      o.material.polygonOffset = true; o.material.polygonOffsetFactor = 1; o.material.polygonOffsetUnits = 1;
      const tris = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      // Lighter lines on the dense high res mesh, or it turns into a solid sheet.
      const w = new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ color: WIRE_COLOUR, wireframe: true, transparent: true, opacity: tris > 50000 ? .18 : .35 }));
      w.visible = false; w.name = '__wire'; o.add(w);
    });
    obj.userData.prepared = true;
  }
  frame(obj) {
    const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), h = size.y; this.h = h;
    const s = blobShadow(); s.scale.setScalar(Math.max(size.x, size.z) * 1.8); s.position.y = 0.0005; this.scene.add(s);
    // How far the model reaches out from its spin axis, so a wide model (a stump, a rock) stays in frame while it turns.
    let r = 0; const v = new THREE.Vector3();
    obj.updateMatrixWorld(true);
    obj.traverse(o => { if (!o.isMesh || o.name === '__wire') return; const pa = o.geometry.attributes.position;
      for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); r = Math.max(r, Math.hypot(v.x, v.z)); } });
    const tanV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)), margin = this.camera.aspect < 1 ? 1.4 : 1.12;
    const target = new THREE.Vector3(0, h * 0.5, 0);
    const distH = r / (tanV * this.camera.aspect) * 1.1;
    if (this.tilt == null) {
      // Default view, tuned on the tall Serene Statue bust: nearly level with the model.
      const dist = Math.max(h / (2 * tanV) * margin, distH);
      this.home = { target, pos: new THREE.Vector3(dist * 0.35, h * 0.62, dist * 0.94) };
      this.controls.maxDistance = dist * 3;
    } else {
      // data-tilt="25" on the viewer or card: look down on the model from that many degrees, for low, wide assets.
      const t = THREE.MathUtils.degToRad(this.tilt), az = Math.atan2(0.35, 0.94);
      target.y = h * 0.4; // looking down, the base's front edge sits lower on screen, so aim a little lower
      const dist = Math.max((h * Math.cos(t) + 2 * r * Math.sin(t)) / (2 * tanV) * margin * 1.15, distH);
      this.home = { target, pos: new THREE.Vector3(Math.sin(az) * Math.cos(t), Math.sin(t), Math.cos(az) * Math.cos(t)).multiplyScalar(dist).add(target) };
      this.controls.maxDistance = dist * 3;
    }
    this.controls.minDistance = h * 0.35; this.controls.maxPolarAngle = Math.PI * 0.62;
    this.reset(); this.framed = true;
  }
  reset() { this.setLight(this.lightName); if (!this.home) return; this.controls.target.copy(this.home.target); this.camera.position.copy(this.home.pos); this.controls.update(); }
  setWire(on) { this.wire = !!on; this.current?.traverse(o => { if (o.name === '__wire') o.visible = this.wire; }); }
  setLight(name) {
    this.lightName = name; const L = LIGHTS[name];
    this.scene.environmentIntensity = L.env; this.renderer.toneMappingExposure = L.exp;
    for (const [k, v] of Object.entries(L.lights)) { const l = this[k]; l.color.set(v.c); l.intensity = v.i; if (v.p) l.position.set(...v.p); if (v.g) l.groundColor.set(v.g); }
    // The whole lighting rig (main light, back light, surroundings) turns together around the model.
    const p = L.lights.key.p; this.baseAz = Math.atan2(p[0], p[2]); this.rimBase = this.rim.position.clone();
    this.aimLight(this.baseAz, Math.atan2(p[1], Math.hypot(p[0], p[2])));
    this.dot.material.color.set(L.lights.key.c);
  }
  // Point the main light from an angle around the model (az) and a height (el), in radians; the rest of the rig follows az.
  aimLight(az, el) {
    this.lightAz = az; this.lightEl = Math.max(-0.35, Math.min(1.45, el));
    const d = new THREE.Vector3(Math.cos(this.lightEl) * Math.sin(az), Math.sin(this.lightEl), Math.cos(this.lightEl) * Math.cos(az));
    this.key.position.copy(d).multiplyScalar(3);
    const turn = az - this.baseAz;
    this.rim.position.copy(this.rimBase).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn);
    this.scene.environmentRotation.set(0, turn, 0);
    this.dot.position.set(0, this.h * 0.5, 0).addScaledVector(d, this.h * 0.55); this.dot.scale.setScalar(this.h * 0.12);
  }
  showDot(on) { clearTimeout(this.dotTimer); if (on) this.dot.visible = true; else this.dotTimer = setTimeout(() => { this.dot.visible = false; }, 900); }
}

// Run fn once, when el comes within 200px of the screen.
function whenNear(el, fn) {
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: '200px' });
  io.observe(el);
}

const FULL_HTML = `
<div class="v3d-stage" data-light="studio">
  <p class="v3d-hint">Drag to orbit · right-drag to pan · Alt + drag to move the light</p>
  <div class="v3d-corner"><button type="button" class="v3d-icon" data-act="reset" aria-label="Reset view" title="Reset view">&#10226;</button><button type="button" class="v3d-icon" data-act="full" aria-label="Fullscreen" title="Fullscreen">&#10530;</button></div>
  <div class="v3d-load"><span>Loading model…</span><div class="v3d-bar"><i></i></div></div>
</div>
<div class="v3d-ctl" role="toolbar" aria-label="3D viewer controls">
  <div class="v3d-seg" role="group" aria-label="Model version"><button type="button" data-v="low" aria-pressed="true">Low poly</button><button type="button" data-v="high" aria-pressed="false">High res</button></div>
  <button type="button" class="v3d-chip" data-act="wire" aria-pressed="false">Wireframe</button>
  <button type="button" class="v3d-chip" data-act="spin" aria-pressed="true">Auto-spin</button>
  <button type="button" class="v3d-chip" data-act="light" aria-pressed="false">Move light</button>
  <div class="v3d-lg"><span>Light</span><div class="v3d-seg" role="group" aria-label="Lighting"><button type="button" data-l="studio" aria-pressed="true">Studio</button><button type="button" data-l="golden" aria-pressed="false">Golden hour</button><button type="button" data-l="moody" aria-pressed="false">Moody</button></div></div>
</div>`;

function buildFull(el) {
  const models = { low: el.dataset.low, high: el.dataset.high }, tilt = el.dataset.tilt ? parseFloat(el.dataset.tilt) : null;
  el.innerHTML = FULL_HTML;
  const q = s => el.querySelector(s), stage = q('.v3d-stage'), load = q('.v3d-load'), loadTxt = q('.v3d-load span'), loadBar = q('.v3d-bar i'), hint = q('.v3d-hint');
  const toggle = b => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); return on; };
  if (!models.high) q('[data-v="high"]').parentElement.hidden = true;
  if (!document.fullscreenEnabled) q('[data-act="full"]').hidden = true; // iPhones can't make a page element fullscreen
  if (reducedMotion) q('[data-act="spin"]').setAttribute('aria-pressed', 'false');

  whenNear(stage, () => {
    let v;
    try { v = new Viewer(stage, { spin: !reducedMotion, tilt }); }
    catch (err) { loadTxt.textContent = 'This browser can’t show 3D models. The photos below show the asset.'; q('.v3d-bar').hidden = true; return; }

    let want = 'low';
    const progress = label => e => {
      loadTxt.textContent = e.total ? `${label} ${Math.round(e.loaded / e.total * 100)}%` : `${label} ${(e.loaded / 1e6).toFixed(1)} MB`;
      if (e.total) loadBar.style.width = (e.loaded / e.total * 100) + '%';
    };
    async function showVersion(which) {
      want = which;
      el.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === which));
      load.hidden = false; loadBar.style.width = '0';
      try {
        const obj = await loadModel(models[which], progress(which === 'high' ? 'Loading high res' : 'Loading model'));
        if (want === which) { v.show(obj); load.hidden = true; } // ignore a slow download the visitor has already switched away from
      } catch (err) { console.error('3D model failed to load', err); loadTxt.textContent = 'Could not load this model. Check your connection and try again.'; }
    }
    el.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => showVersion(b.dataset.v)));
    q('[data-act="wire"]').addEventListener('click', e => v.setWire(toggle(e.currentTarget)));
    q('[data-act="spin"]').addEventListener('click', e => { v.controls.autoRotate = toggle(e.currentTarget); });
    el.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => {
      el.querySelectorAll('[data-l]').forEach(x => x.setAttribute('aria-pressed', x === b));
      v.setLight(b.dataset.l); stage.dataset.light = b.dataset.l;
    }));
    q('[data-act="reset"]').addEventListener('click', () => v.reset());
    q('[data-act="full"]').addEventListener('click', () => { document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen().catch(() => {}); });
    v.controls.addEventListener('start', () => { hint.hidden = true; });

    // Moving the light: the "Move light" toggle (phones), or Alt + drag on desktop (same shortcut as Sketchfab).
    let lightOn = false, drag = null;
    const cv = v.renderer.domElement;
    q('[data-act="light"]').addEventListener('click', e => { lightOn = toggle(e.currentTarget); stage.classList.toggle('lightmode', lightOn); });
    stage.addEventListener('pointerdown', e => {
      if (e.target !== cv || !(lightOn || (e.altKey && e.button === 0))) return;
      e.stopPropagation(); e.preventDefault(); // keep OrbitControls from also turning the camera
      if (drag) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      v.showDot(true); hint.hidden = true;
    }, true);
    stage.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      e.stopPropagation();
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      v.aimLight(v.lightAz + dx * 0.008, v.lightEl - dy * 0.008);
    }, true);
    const endDrag = e => { if (!drag || e.pointerId !== drag.id) return; e.stopPropagation(); drag = null; v.showDot(false); };
    stage.addEventListener('pointerup', endDrag, true); stage.addEventListener('pointercancel', endDrag, true);

    showVersion('low');
  });
}

function buildMini(el) {
  if (reducedMotion || !el.dataset.low) return; // the picture stays
  whenNear(el, async () => {
    let v;
    try { v = new Viewer(el, { interactive: false, spin: true, maxPixelRatio: 1.5, tilt: el.dataset.tilt ? parseFloat(el.dataset.tilt) : null }); } catch (err) { return; }
    v.controls.autoRotateSpeed = 2;
    try { v.show((await loadModel(el.dataset.low)).clone()); el.classList.add('ready'); }
    catch (err) { console.error('3D preview failed to load', err); v.renderer.domElement.remove(); return; }

    // Drag sideways to turn the model. Only sideways: on phones an up/down swipe still scrolls the page
    // (touch-action: pan-y in style.css), and a tap or click without dragging still opens the link.
    let drag = null, dragged = false, resume;
    el.draggable = false; el.querySelectorAll('img').forEach(i => { i.draggable = false; });
    el.addEventListener('dragstart', e => e.preventDefault());
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, start: e.clientX, t: performance.now() }; dragged = false;
      v.spinVel = 0; v.controls.autoRotate = false; clearTimeout(resume);
    });
    el.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, now = performance.now();
      if (!dragged && Math.abs(e.clientX - drag.start) > 6) {
        dragged = true; el.classList.add('dragging');
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
      }
      if (!dragged) return;
      const turn = dx * 0.012;
      v.pivot.rotation.y += turn;
      v.spinVel = turn / Math.max(1, (now - drag.t) / 16.7) * 0.6; // keep a little of the flick's speed
      drag.x = e.clientX; drag.t = now;
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null; el.classList.remove('dragging');
      if (!dragged) v.spinVel = 0;
      resume = setTimeout(() => { v.controls.autoRotate = true; }, 2500); // start spinning on its own again
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    // A drag isn't a click: don't open the page when the visitor lets go.
    el.addEventListener('click', e => { if (dragged) { e.preventDefault(); dragged = false; } }, true);
  });
}

document.querySelectorAll('.viewer3d').forEach(buildFull);
document.querySelectorAll('.v3d-mini').forEach(buildMini);
