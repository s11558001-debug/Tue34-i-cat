// 偷點心大作戰 V3.3 — Three.js 立體後廚場景
// Three.js 已放在 static/vendor（不再依賴 CDN）。若瀏覽器不支援 WebGL，
// 這個模組會在建立場景前停止，頁面保留 scene3d-fallback.js 的 CSS 3D 場景。
import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const host = document.querySelector('#three-scene');
if (!host) throw new Error('找不到 3D 場景容器');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  host.classList.add('three-module-failed');
  throw err;
}

// ---------------------------------------------------------------------------
// 基本設定：渲染器、場景、攝影機、控制器
// ---------------------------------------------------------------------------
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
renderer.domElement.className = 'three-canvas';
renderer.domElement.setAttribute('aria-label', 'Three.js 3D 後廚場景，可拖曳旋轉、滾輪縮放');
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9c9a6');
scene.fog = new THREE.Fog('#e9c9a6', 26, 52);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.minDistance = 7;
controls.maxDistance = 26;
controls.minPolarAngle = 0.35;
controls.maxPolarAngle = 1.28;
controls.minAzimuthAngle = -1.05;
controls.maxAzimuthAngle = 1.05;
controls.rotateSpeed = 0.6;
controls.zoomSpeed = 0.8;

const FLOOR_Y = -2.3;
const TRAY_TOP = 0.16;
const TILE_TOP = 0.42;

// ---------------------------------------------------------------------------
// 小工具
// ---------------------------------------------------------------------------
const mat = (color, roughness = 0.75, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.55, ...extra });
function add(parent, mesh, position = [0, 0, 0], cast = true, receive = true) {
  mesh.position.set(...position); mesh.castShadow = cast; mesh.receiveShadow = receive; parent.add(mesh); return mesh;
}
const box = (parent, size, position, material, cast = true, receive = true) =>
  add(parent, new THREE.Mesh(new THREE.BoxGeometry(...size), material), position, cast, receive);
const rbox = (parent, size, radius, position, material, cast = true, receive = true) =>
  add(parent, new THREE.Mesh(new RoundedBoxGeometry(size[0], size[1], size[2], 4, radius), material), position, cast, receive);
const sphere = (parent, r, position, material, scale = [1, 1, 1], seg = 24) => {
  const m = add(parent, new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.66 | 0)), material), position);
  m.scale.set(...scale); return m;
};
const cylinder = (parent, r1, r2, h, position, material, seg = 24) =>
  add(parent, new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), material), position);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function tween(ms, fn) {
  return new Promise((resolve) => {
    const began = performance.now();
    const tick = (now) => { const t = clamp01((now - began) / ms); fn(t); if (t < 1) requestAnimationFrame(tick); else resolve(); };
    requestAnimationFrame(tick);
  });
}
function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
  });
}
function canvasTexture(w, h, draw, repeat) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  if (repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(...repeat); }
  return tex;
}
function labelSprite(text, { bg = '#fff7e9', fg = '#6b4937', width = 1.4, font = 'bold 54px "Noto Sans TC", sans-serif' } = {}) {
  const tex = canvasTexture(512, 128, (c) => {
    c.fillStyle = bg; c.beginPath(); c.roundRect(10, 14, 492, 100, 50); c.fill();
    c.strokeStyle = '#ffffffaa'; c.lineWidth = 5; c.stroke();
    c.fillStyle = fg; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
    let size = 54; while (c.measureText(text).width > 440 && size > 26) { size -= 2; c.font = font.replace(/\d+px/, `${size}px`); }
    c.fillText(text, 256, 66);
  });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.scale.set(width, width / 4, 1); sprite.renderOrder = 10; return sprite;
}

// ---------------------------------------------------------------------------
// 燈光：日光從窗戶進來 + 吊燈打亮桌面，產生柔和陰影
// ---------------------------------------------------------------------------
scene.add(new THREE.HemisphereLight('#fff3e0', '#8a6247', 0.9));
const sun = new THREE.DirectionalLight('#ffe7c4', 2.4);
sun.position.set(-12, 13, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 11, bottom: -11, near: 1, far: 45 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
scene.add(sun);
const lampSpot = new THREE.SpotLight('#ffd9a8', 90, 22, 0.75, 0.55, 1.6);
lampSpot.position.set(0, 7.5, 1.2);
lampSpot.target.position.set(0, 0, 0.6);
lampSpot.castShadow = true;
lampSpot.shadow.mapSize.set(1024, 1024);
lampSpot.shadow.bias = -0.0005; lampSpot.shadow.normalBias = 0.03;
scene.add(lampSpot, lampSpot.target);
const rimLight = new THREE.DirectionalLight('#ffc9a3', 0.9);
rimLight.position.set(8, 6, -10);
scene.add(rimLight);

// ---------------------------------------------------------------------------
// 房間：地磚、牆磚、窗戶、冰箱、烤箱、層架、店長專用門
// ---------------------------------------------------------------------------
const floorTex = canvasTexture(256, 256, (c, w, h) => {
  c.fillStyle = '#c99a72'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#e2bd94'; c.fillRect(0, 0, w / 2, h / 2); c.fillRect(w / 2, h / 2, w / 2, h / 2);
  c.strokeStyle = '#a77b58'; c.lineWidth = 4; c.strokeRect(0, 0, w, h); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
}, [14, 11]);
add(scene, new THREE.Mesh(new THREE.PlaneGeometry(48, 38), mat('#ffffff', 0.62, 0, { map: floorTex })), [0, FLOOR_Y, 2], false, true).rotation.x = -Math.PI / 2;

const wallTex = canvasTexture(256, 256, (c, w, h) => {
  c.fillStyle = '#f6e2c8'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#ddbf9c'; c.lineWidth = 5;
  for (let y = 0; y <= h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  for (let y = 0; y < h; y += 64) for (let x = (y / 64) % 2 ? 64 : 0; x <= w; x += 128) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 64); c.stroke(); }
}, [12, 5]);
const wallMat = mat('#ffffff', 0.55, 0, { map: wallTex });
const backWall = add(scene, new THREE.Mesh(new THREE.PlaneGeometry(40, 11), wallMat), [0, FLOOR_Y + 5.5, -8], false, true);
const sideWall = add(scene, new THREE.Mesh(new THREE.PlaneGeometry(26, 11), wallMat.clone()), [-15, FLOOR_Y + 5.5, 3], false, true);
sideWall.rotation.y = Math.PI / 2;
sideWall.material.map = wallTex.clone(); sideWall.material.map.repeat.set(8, 5); sideWall.material.map.needsUpdate = true;
box(scene, [40, 0.5, 0.3], [0, FLOOR_Y + 0.25, -7.85], mat('#9c6a48'), false, true);
box(scene, [0.3, 0.5, 26], [-14.85, FLOOR_Y + 0.25, 3], mat('#9c6a48'), false, true);

// 側牆窗戶（自發光天空 + 木框）
const windowGroup = new THREE.Group(); windowGroup.position.set(-14.9, 3.0, -0.5); windowGroup.rotation.y = Math.PI / 2; scene.add(windowGroup);
const skyTex = canvasTexture(256, 256, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fd0f0'); g.addColorStop(0.7, '#fbe7c6'); g.addColorStop(1, '#f6c79a');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffffcc'; [[60, 70, 34], [95, 62, 26], [180, 110, 30], [205, 104, 22]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
});
add(windowGroup, new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.2), new THREE.MeshBasicMaterial({ map: skyTex })), [0, 0, 0.02], false, false);
const frameMat = mat('#a26c45', 0.6);
box(windowGroup, [4.6, 0.25, 0.3], [0, 1.72, 0.1], frameMat); box(windowGroup, [4.6, 0.3, 0.5], [0, -1.72, 0.2], frameMat);
box(windowGroup, [0.25, 3.4, 0.3], [-2.2, 0, 0.1], frameMat); box(windowGroup, [0.25, 3.4, 0.3], [2.2, 0, 0.1], frameMat);
box(windowGroup, [0.12, 3.2, 0.2], [0, 0, 0.08], frameMat); box(windowGroup, [4.2, 0.12, 0.2], [0, 0, 0.08], frameMat);
const pot = cylinder(windowGroup, 0.28, 0.22, 0.4, [-1.3, -1.35, 0.35], mat('#c86e4b'));
sphere(windowGroup, 0.34, [-1.3, -0.95, 0.35], mat('#d9a45f', 0.9), [1, 0.8, 1], 12); // 乾燥花
void pot;

// 冰箱
const fridge = new THREE.Group(); fridge.position.set(-4.6, FLOOR_Y, -7.1); scene.add(fridge);
rbox(fridge, [2.6, 5.4, 1.5], 0.18, [0, 2.7, 0], mat('#f6efe4', 0.35, 0.05));
box(fridge, [2.5, 0.05, 0.02], [0, 3.75, 0.76], mat('#d8cdbd'));
box(fridge, [0.12, 1.1, 0.14], [0.95, 4.5, 0.82], mat('#c9ccd0', 0.25, 0.8));
box(fridge, [0.12, 1.6, 0.14], [0.95, 2.6, 0.82], mat('#c9ccd0', 0.25, 0.8));
const memo = labelSprite('今日甜點 請勿偷吃！', { bg: '#fff3a8', fg: '#8a5a3a', width: 1.7 }); memo.position.set(-0.25, 2.6, 0.9); memo.material.depthTest = true; fridge.add(memo);
[['#e76f51', -0.8, 4.6], ['#8bb7df', -0.2, 4.4], ['#f4a261', 0.35, 4.7]].forEach(([c, x, y]) => sphere(fridge, 0.09, [x, y, 0.78], mat(c, 0.4), [1, 1, 0.5], 12));

// 烤箱 + 爐台
const oven = new THREE.Group(); oven.position.set(0.6, FLOOR_Y, -7.0); scene.add(oven);
rbox(oven, [3.4, 2.9, 1.6], 0.1, [0, 1.45, 0], mat('#5a4e48', 0.45, 0.2));
rbox(oven, [3.5, 0.16, 1.7], 0.05, [0, 2.95, 0], mat('#c9ccd0', 0.3, 0.7));
const ovenGlow = new THREE.MeshStandardMaterial({ color: '#2b1d16', emissive: '#ff8a3d', emissiveIntensity: 0.9, roughness: 0.2 });
rbox(oven, [2.3, 1.3, 0.1], 0.08, [0, 1.25, 0.8], ovenGlow);
box(oven, [2.0, 0.1, 0.12], [0, 2.15, 0.86], mat('#c9ccd0', 0.25, 0.8));
for (let i = 0; i < 4; i++) cylinder(oven, 0.1, 0.1, 0.12, [-1.2 + i * 0.8, 2.55, 0.82], mat('#e9dccb'), 16).rotation.x = Math.PI / 2;
for (const x of [-0.8, 0.8]) { const burner = cylinder(oven, 0.42, 0.42, 0.05, [x, 3.06, 0], mat('#2c2a29', 0.5)); void burner; }
const kettle = new THREE.Group(); kettle.position.set(0.8, 3.08, 0); oven.add(kettle);
sphere(kettle, 0.42, [0, 0.36, 0], mat('#e98b52', 0.3, 0.1), [1, 0.85, 1]);
cylinder(kettle, 0.1, 0.06, 0.45, [0.42, 0.45, 0], mat('#e98b52', 0.3, 0.1)).rotation.z = -0.9;
const ovenLight = new THREE.PointLight('#ff8a3d', 6, 4, 2); ovenLight.position.set(0.6, FLOOR_Y + 1.3, -5.9); scene.add(ovenLight);

// 層架 + 瓶罐
const shelf = new THREE.Group(); shelf.position.set(5.6, 2.4, -7.6); scene.add(shelf);
rbox(shelf, [4.8, 0.18, 0.75], 0.04, [0, 0, 0], mat('#a8714a'));
rbox(shelf, [4.8, 0.18, 0.75], 0.04, [0, 1.6, 0], mat('#a8714a'));
['#f3d4a2', '#e8c4b6', '#cfe0ef', '#f3d4a2', '#e8c4b6'].forEach((c, i) => {
  cylinder(shelf, 0.26, 0.28, 0.72, [-1.8 + i * 0.9, 0.45, 0], mat(c, 0.15, 0, { transparent: true, opacity: 0.88 }));
  cylinder(shelf, 0.28, 0.28, 0.12, [-1.8 + i * 0.9, 0.87, 0], mat('#a8714a'));
});
for (let i = 0; i < 4; i++) { const cup = cylinder(shelf, 0.22, 0.18, 0.4, [-1.6 + i * 1.05, 1.9, 0], mat(['#fff3e3', '#f0b48a', '#fff3e3', '#d7a7c9'][i], 0.35)); void cup; }
const clock = new THREE.Group(); clock.position.set(10, 4.5, -7.9); scene.add(clock);
cylinder(clock, 0.7, 0.7, 0.14, [0, 0, 0], mat('#fff6e8')).rotation.x = Math.PI / 2;
const torusRim = add(clock, new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.07, 10, 40), mat('#a8714a')), [0, 0, 0.06]); void torusRim;
const hourHand = box(clock, [0.06, 0.38, 0.04], [0, 0.16, 0.1], mat('#4b3a31')); hourHand.geometry.translate(0, 0.0, 0);
const minuteHand = new THREE.Group(); minuteHand.position.set(0, 0, 0.12); clock.add(minuteHand); box(minuteHand, [0.04, 0.55, 0.03], [0, 0.25, 0], mat('#c0392b'));

// 店長專用門（可打開）
const doorFrame = new THREE.Group(); doorFrame.position.set(-10.2, FLOOR_Y, -7.92); scene.add(doorFrame);
box(doorFrame, [3.0, 0.3, 0.4], [0, 5.25, 0.1], mat('#7c4f33')); box(doorFrame, [0.25, 5.3, 0.4], [-1.38, 2.65, 0.1], mat('#7c4f33')); box(doorFrame, [0.25, 5.3, 0.4], [1.38, 2.65, 0.1], mat('#7c4f33'));
add(doorFrame, new THREE.Mesh(new THREE.PlaneGeometry(2.55, 5.1), new THREE.MeshBasicMaterial({ color: '#3a2a22' })), [0, 2.55, 0.02], false, false);
const doorPivot = new THREE.Group(); doorPivot.position.set(-1.25, 0, 0.12); doorFrame.add(doorPivot);
rbox(doorPivot, [2.5, 5.05, 0.16], 0.05, [1.25, 2.55, 0], mat('#b07a52', 0.6));
rbox(doorPivot, [1.9, 1.8, 0.06], 0.05, [1.25, 3.6, 0.09], mat('#c48d62', 0.6));
rbox(doorPivot, [1.9, 1.8, 0.06], 0.05, [1.25, 1.35, 0.09], mat('#c48d62', 0.6));
sphere(doorPivot, 0.11, [2.25, 2.45, 0.15], mat('#e2b55c', 0.25, 0.8), [1, 1, 1], 14);
const doorSign = labelSprite('店長專用', { bg: '#f8dfbd', fg: '#80543d', width: 1.3 }); doorSign.position.set(1.25, 4.6, 0.14); doorSign.material.depthTest = true; doorPivot.add(doorSign);

// 警報燈（裝在牆上）
const siren = new THREE.Group(); siren.position.set(-7.2, 4.6, -7.75); scene.add(siren);
cylinder(siren, 0.3, 0.34, 0.2, [0, 0, 0.2], mat('#4b3a31')).rotation.x = Math.PI / 2;
const sirenMat = new THREE.MeshStandardMaterial({ color: '#ff5d52', emissive: '#ff1d10', emissiveIntensity: 0.15, roughness: 0.2, transparent: true, opacity: 0.92 });
const sirenDome = sphere(siren, 0.34, [0, 0, 0.42], sirenMat, [1, 1, 0.9]);
const sirenBeam = new THREE.Group(); sirenBeam.position.copy(siren.position).add(new THREE.Vector3(0, 0, 0.45)); scene.add(sirenBeam);
const beamMesh = add(sirenBeam, new THREE.Mesh(new THREE.ConeGeometry(1.4, 7, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ff3a2e', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })), [0, 0, 3.5], false, false);
beamMesh.rotation.x = -Math.PI / 2;
const alarmLight = new THREE.PointLight('#ff3e36', 0, 30, 1.4); alarmLight.position.set(-4, 5, -3); scene.add(alarmLight);
void sirenDome;

// 吊燈
const lampMat = mat('#e98b52', 0.4, 0.2, { side: THREE.DoubleSide });
for (const x of [-3.6, 3.6]) {
  const lamp = new THREE.Group(); lamp.position.set(x, 5.4, 0.8); scene.add(lamp);
  cylinder(lamp, 0.02, 0.02, 4, [0, 2.2, 0], mat('#3c2e27'), 6);
  add(lamp, new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.6, 28, 1, true), lampMat), [0, 0, 0]);
  const bulb = sphere(lamp, 0.2, [0, -0.2, 0], new THREE.MeshStandardMaterial({ color: '#fff4da', emissive: '#ffd79a', emissiveIntensity: 2.2 }));
  bulb.castShadow = false;
  const pl = new THREE.PointLight('#ffd7a0', 6, 9, 2); pl.position.set(0, -0.5, 0); lamp.add(pl);
}

// ---------------------------------------------------------------------------
// 備料桌 + 棋盤托盤
// ---------------------------------------------------------------------------
const woodTex = canvasTexture(512, 256, (c, w, h) => {
  c.fillStyle = '#d9a372'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    c.strokeStyle = `rgba(${120 + Math.random() * 40 | 0},${70 + Math.random() * 30 | 0},40,${0.08 + Math.random() * 0.12})`;
    c.lineWidth = 1 + Math.random() * 3; c.beginPath();
    const y = Math.random() * h; c.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) c.lineTo(x, y + Math.sin(x * 0.02 + i) * 6);
    c.stroke();
  }
  c.strokeStyle = 'rgba(110,64,36,.35)'; c.lineWidth = 3; for (let y = 0; y <= h; y += h / 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
}, [2, 2]);
const tableTopMat = mat('#ffffff', 0.55, 0, { map: woodTex });
const TABLE = { w: 17, d: 10.4, z: 0.7 };
rbox(scene, [TABLE.w, 0.4, TABLE.d], 0.12, [0, -0.2, TABLE.z], tableTopMat);
rbox(scene, [TABLE.w - 0.6, 0.35, TABLE.d - 0.6], 0.05, [0, -0.55, TABLE.z], mat('#9c6a48'));
for (const x of [-TABLE.w / 2 + 0.7, TABLE.w / 2 - 0.7]) for (const z of [TABLE.z - TABLE.d / 2 + 0.7, TABLE.z + TABLE.d / 2 - 0.7]) rbox(scene, [0.5, 1.8, 0.5], 0.08, [x, -1.4, z], mat('#9c6a48'));

const tray = new THREE.Group(); scene.add(tray);
rbox(tray, [13.2, 0.16, 7.6], 0.07, [0, 0.08, 0], mat('#7d4f34', 0.6));
rbox(tray, [12.7, 0.05, 7.1], 0.02, [0, 0.165, 0], mat('#f0d2ad', 0.8));
const zoneLabel = labelSprite('⚠ 店長警戒區 1–8 格', { bg: '#d76c60', fg: '#fff', width: 2.3 }); zoneLabel.position.set(-4.2, 0.22, 3.8); zoneLabel.material.depthTest = true; tray.add(zoneLabel);
const safeLabel = labelSprite('安全區 9–15 格', { bg: '#7b8fb8', fg: '#fff', width: 1.9 }); safeLabel.position.set(4.6, 0.22, -3.85); safeLabel.material.depthTest = true; tray.add(safeLabel);

// 15 格蛇形路線
const tileInfo = {
  1: ['起點', 'start', 0], 2: ['小魚乾', 'dessert', 1], 3: ['小魚乾', 'dessert', 1], 4: ['巧克力', 'dessert', 3], 5: ['破紙箱', 'box', 0],
  6: ['店長警報', 'alarm', 0], 7: ['鯛魚燒', 'dessert', 2], 8: ['小魚乾', 'dessert', 1], 9: ['鯛魚燒', 'dessert', 2], 10: ['店長警報', 'alarm', 0],
  11: ['鯛魚燒', 'dessert', 2], 12: ['小魚乾', 'dessert', 1], 13: ['巧克力', 'dessert', 3], 14: ['破紙箱', 'box', 0], 15: ['終點', 'finish', 0],
};
const TILE_COLORS = { start: '#a9c4e8', dessert: '#fff1dc', alarm: '#f29a8c', box: '#d2a77a', finish: '#f5c45e' };
const tilePositions = {};
for (let pos = 1; pos <= 15; pos++) {
  const row = Math.floor((pos - 1) / 5), col = (pos - 1) % 5, c = row % 2 === 0 ? col : 4 - col;
  tilePositions[pos] = new THREE.Vector3(-4.9 + c * 2.45, TILE_TOP, 2.2 - row * 2.2);
}
const tiles = [];
function tileFaceTexture(pos) {
  const [name, type, score] = tileInfo[pos];
  return canvasTexture(512, 440, (c, w, h) => {
    c.fillStyle = TILE_COLORS[type]; c.fillRect(0, 0, w, h);
    const g = c.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 330); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(120,70,40,.18)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 10; c.setLineDash(type === 'alarm' ? [30, 18] : []); c.strokeRect(22, 22, w - 44, h - 44); c.setLineDash([]);
    c.fillStyle = 'rgba(90,55,35,.8)'; c.font = '900 64px "Noto Sans TC", sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(String(pos).padStart(2, '0'), 46, 40);
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = '900 70px "Noto Sans TC", sans-serif';
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText(name, w / 2 + 3, h - 52);
    c.fillStyle = '#6b4329'; c.fillText(name, w / 2, h - 55);
    if (score) { c.fillStyle = '#e98b52'; c.beginPath(); c.roundRect(w - 170, 36, 126, 64, 32); c.fill(); c.fillStyle = '#fff'; c.font = '900 44px "Noto Sans TC", sans-serif'; c.textBaseline = 'middle'; c.fillText(`+${score}分`, w - 107, 70); }
  });
}
function makeChocolate(parent) {
  const g = new THREE.Group(); parent.add(g);
  rbox(g, [0.74, 0.12, 0.52], 0.04, [0, 0, 0], mat('#e9c27f', 0.35, 0.4));
  rbox(g, [0.6, 0.12, 0.42], 0.03, [0, 0.1, 0], mat('#5b3426', 0.35));
  for (const x of [-0.2, 0, 0.2]) for (const z of [-0.1, 0.1]) rbox(g, [0.16, 0.05, 0.16], 0.02, [x, 0.18, z], mat('#6e4331', 0.3));
  return g;
}
function makeFish(parent, dried = false) {
  const g = new THREE.Group(); parent.add(g);
  const m = mat(dried ? '#c99a62' : '#e0a050', 0.5);
  sphere(g, 0.32, [0, 0, 0], m, dried ? [1.35, 0.25, 0.55] : [1.3, 0.55, 0.7], 24);
  const tail = add(g, new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 4), m), [-0.5, 0, 0]); tail.rotation.z = Math.PI / 2; tail.scale.z = dried ? 0.3 : 0.5;
  sphere(g, 0.045, [0.3, 0.06, dried ? 0.12 : 0.2], mat('#2d211c', 0.2), [1, 1, 1], 10);
  if (!dried) for (let i = 0; i < 3; i++) box(g, [0.05, 0.03, 0.34], [-0.15 + i * 0.14, 0.17, 0], mat('#b8672e'));
  return g;
}
function makeCarton(parent) {
  const g = new THREE.Group(); parent.add(g);
  const kraft = mat('#b98b62', 0.9);
  rbox(g, [0.75, 0.45, 0.6], 0.03, [0, 0, 0], kraft);
  const flapA = box(g, [0.75, 0.04, 0.3], [0, 0.25, -0.38], mat('#d2a77c', 0.9)); flapA.rotation.x = -0.7;
  const flapB = box(g, [0.75, 0.04, 0.3], [0, 0.25, 0.38], mat('#d2a77c', 0.9)); flapB.rotation.x = 0.5;
  box(g, [0.77, 0.08, 0.1], [0, 0.05, 0], mat('#e9d7b8'));
  return g;
}
function makeAlarmLamp(parent) {
  const g = new THREE.Group(); parent.add(g);
  cylinder(g, 0.26, 0.3, 0.14, [0, -0.05, 0], mat('#4b3a31'));
  const dome = sphere(g, 0.24, [0, 0.12, 0], new THREE.MeshStandardMaterial({ color: '#ff6658', emissive: '#ff2a1a', emissiveIntensity: 0.6, roughness: 0.2 }), [1, 0.9, 1]);
  g.userData.dome = dome; return g;
}
function makeStartDoor(parent) {
  const g = new THREE.Group(); parent.add(g);
  rbox(g, [0.62, 0.8, 0.1], 0.05, [0, 0.2, 0], mat('#7b8fb8', 0.5));
  sphere(g, 0.05, [0.2, 0.18, 0.07], mat('#e9c16d', 0.25, 0.8), [1, 1, 1], 10);
  return g;
}
function makeTrophy(parent) {
  const g = new THREE.Group(); parent.add(g);
  const gold = mat('#f2c14e', 0.22, 0.9);
  cylinder(g, 0.26, 0.3, 0.1, [0, -0.1, 0], mat('#7d4f34'));
  cylinder(g, 0.06, 0.08, 0.28, [0, 0.08, 0], gold);
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), gold), [0, 0.5, 0]).rotation.x = Math.PI;
  cylinder(g, 0.29, 0.29, 0.05, [0, 0.5, 0], gold);
  for (const s of [-1, 1]) { const h = add(g, new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 16, Math.PI), gold), [s * 0.3, 0.42, 0]); h.rotation.z = s * Math.PI / 2; }
  return g;
}
for (let pos = 1; pos <= 15; pos++) {
  const [name, type] = tileInfo[pos];
  const group = new THREE.Group(); group.position.copy(tilePositions[pos]); group.position.y = 0; scene.add(group);
  const sideMat = mat(new THREE.Color(TILE_COLORS[type]).multiplyScalar(0.72), 0.7);
  rbox(group, [2.15, 0.26, 1.9], 0.08, [0, TRAY_TOP + 0.13, 0], sideMat);
  const topMat = mat('#ffffff', 0.6, 0, { map: tileFaceTexture(pos), emissive: '#ffcf6b', emissiveIntensity: 0 });
  const top = add(group, new THREE.Mesh(new THREE.PlaneGeometry(2.02, 1.77), topMat), [0, TILE_TOP + 0.003, 0], false, true);
  top.rotation.x = -Math.PI / 2;
  if (pos <= 8) box(group, [2.25, 0.04, 2.0], [0, TRAY_TOP + 0.01, 0], mat('#d98b7e', 0.8), false, true);
  let prop;
  if (type === 'dessert') prop = name === '巧克力' ? makeChocolate(group) : makeFish(group, name === '小魚乾');
  else if (type === 'box') prop = makeCarton(group);
  else if (type === 'alarm') prop = makeAlarmLamp(group);
  else if (type === 'start') prop = makeStartDoor(group);
  else prop = makeTrophy(group);
  prop.position.set(0.45, TILE_TOP + 0.38, -0.28);
  prop.userData.baseY = prop.position.y;
  // 道具底下的小圓盤
  cylinder(group, 0.38, 0.42, 0.06, [0.45, TILE_TOP + 0.03, -0.28], mat('#ffffff', 0.4, 0, { transparent: true, opacity: 0.55 }));
  tiles[pos] = { group, top, topMat, prop, type, name };
}
// 路線箭頭
const arrowMat = mat('#b9825a', 0.7);
for (let pos = 1; pos < 15; pos++) {
  const a = tilePositions[pos], b = tilePositions[pos + 1];
  const holder = new THREE.Group(); holder.position.set((a.x + b.x) / 2, TRAY_TOP + 0.05, (a.z + b.z) / 2);
  holder.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); scene.add(holder);
  add(holder, new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 3), arrowMat), [0, 0, 0], false, true).rotation.x = Math.PI / 2;
}

// ---------------------------------------------------------------------------
// 點心盤與 3D 骰子
// ---------------------------------------------------------------------------
const plateGroups = [];
const plateNames = ['橘貓點心盤', '虎斑點心盤', '三花點心盤'];
[-4.4, -0.6, 3.2].forEach((x, i) => {
  const pg = new THREE.Group(); pg.position.set(x, 0, 4.85); scene.add(pg); plateGroups.push(pg);
  cylinder(pg, 1.0, 0.8, 0.1, [0, 0.05, 0], mat('#fffaf2', 0.25), 40);
  add(pg, new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.05, 10, 48), mat(['#e99a60', '#89909a', '#d6a36d'][i], 0.3)), [0, 0.11, 0]).rotation.x = Math.PI / 2;
  const tag = labelSprite(plateNames[i], { width: 1.5 }); tag.position.set(0, 0.35, 1.15); tag.material.depthTest = true; pg.add(tag);
  pg.userData.foods = [];
});
function dessertMesh(name) {
  const g = name === '巧克力' ? makeChocolate(new THREE.Group()) : makeFish(new THREE.Group(), name === '小魚乾');
  g.parent?.remove(g); return g;
}
function updatePlates(players) {
  players.forEach((p, i) => {
    const pg = plateGroups[i];
    pg.userData.foods.forEach((f) => { pg.remove(f); disposeTree(f); });
    pg.userData.foods = [];
    const earned = p.desserts.reduce((s, d) => s + Number(d.score || 0), 0);
    const retained = earned > 0 ? Math.max(0.4, Math.min(1, Number(p.score || 0) / earned)) : 1;
    p.desserts.slice(0, 2).forEach((d, slot) => {
      const food = dessertMesh(d.name); food.position.set(slot === 0 ? -0.38 : 0.38, 0.22, 0); food.rotation.y = slot ? -0.5 : 0.4;
      food.scale.setScalar(0.85 * retained); pg.add(food); pg.userData.foods.push(food);
    });
  });
}

function diceFace(n) {
  return canvasTexture(256, 256, (c) => {
    c.fillStyle = '#fffaf2'; c.fillRect(0, 0, 256, 256);
    c.fillStyle = n === 1 ? '#d9483d' : '#4b3a31';
    const pip = (x, y) => { c.beginPath(); c.arc(x, y, n === 1 ? 34 : 26, 0, 7); c.fill(); };
    if (n === 1) pip(128, 128); if (n === 2) { pip(72, 72); pip(184, 184); } if (n === 3) { pip(66, 66); pip(128, 128); pip(190, 190); }
  });
}
const diceTex = [null, diceFace(1), diceFace(2), diceFace(3)];
const diceMats = [1, 2, 3, 3, 2, 1].map((n) => mat('#ffffff', 0.3, 0, { map: diceTex[n] }));
const dice = add(scene, new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.7, 0.7, 4, 0.1), diceMats), [7.3, 0.35, 4.6]);
const DICE_HOME = new THREE.Vector3(7.3, 0.35, 4.6);
async function rollDice(value) {
  // BoxGeometry 材質順序：+x,-x,+y,-y,+z,-z。把擲出的點數放到 +y（朝上）面。
  dice.material[2] = mat('#ffffff', 0.3, 0, { map: diceTex[value] });
  const start = new THREE.Vector3(5.2, 3.2, 2.2);
  const spin = new THREE.Vector3(Math.PI * (4 + Math.random() * 2), Math.random() * 6, Math.PI * (4 + Math.random() * 2));
  const yaw = (Math.random() - 0.5) * 0.8;
  await tween(780, (t) => {
    const e = easeOut(t);
    dice.position.lerpVectors(start, DICE_HOME, e);
    dice.position.y = DICE_HOME.y + 2.85 * (1 - t) * (1 - t) + Math.abs(Math.sin(t * Math.PI * 3)) * 0.5 * (1 - t);
    dice.rotation.set(spin.x * (1 - e), yaw + spin.y * (1 - e), spin.z * (1 - e));
  });
  dice.position.copy(DICE_HOME); dice.rotation.set(0, yaw, 0);
}

// ---------------------------------------------------------------------------
// 角色：毛色貼圖包覆球體、臉部表情貼在曲面上，才有真正的立體感
// ---------------------------------------------------------------------------
const FUR = { orange: '#eda066', tabby: '#8d939b', calico: '#f7efe3', manager: '#80868c' };
function furTexture(kind) {
  return canvasTexture(256, 128, (c, w, h) => {
    c.fillStyle = FUR[kind]; c.fillRect(0, 0, w, h);
    if (kind === 'orange') { c.fillStyle = 'rgba(200,110,50,.35)'; for (let x = 10; x < w; x += 34) c.fillRect(x, 0, 12, h * 0.55); }
    if (kind === 'tabby') { c.fillStyle = '#3a4048'; for (let x = 6; x < w; x += 28) { c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 14, h * 0.35, x, h * 0.7); c.lineTo(x + 9, h * 0.7); c.quadraticCurveTo(x + 22, h * 0.35, x + 10, 0); c.fill(); } }
    if (kind === 'calico') { [['#d77e4e', 40, 30, 38], ['#34343a', 150, 40, 34], ['#d77e4e', 210, 85, 30], ['#34343a', 90, 95, 22]].forEach(([col, x, y, r]) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r * 1.3, r, 0.3, 0, 7); c.fill(); }); }
    if (kind === 'manager') { c.fillStyle = 'rgba(50,55,60,.35)'; for (let x = 0; x < w; x += 40) c.fillRect(x, 0, 14, h); }
  });
}
function faceTexture(mood, manager = false) {
  return canvasTexture(512, 512, (c) => {
    c.clearRect(0, 0, 512, 512);
    const ink = '#3b2a24';
    c.fillStyle = 'rgba(255,190,190,.55)'; for (const x of [130, 382]) { c.beginPath(); c.ellipse(x, 300, 42, 26, 0, 0, 7); c.fill(); }
    c.fillStyle = ink; c.strokeStyle = ink; c.lineCap = 'round';
    const eyes = (w, h, y = 215) => { for (const x of [178, 334]) { c.fillStyle = ink; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - w * 0.3, y - h * 0.35, Math.max(5, w * 0.32), 0, 7); c.fill(); } };
    if (mood === 'hungry' || mood === 'idle') { eyes(26, 34); c.lineWidth = 8; c.beginPath(); c.moveTo(256, 290); c.quadraticCurveTo(228, 330, 205, 305); c.moveTo(256, 290); c.quadraticCurveTo(284, 330, 307, 305); c.stroke(); if (mood === 'hungry') { c.fillStyle = '#7cc8ee'; c.beginPath(); c.ellipse(292, 352, 9, 15, 0, 0, 7); c.fill(); } }
    else if (mood === 'scared') { eyes(34, 38); c.lineWidth = 8; c.beginPath(); c.moveTo(212, 330); for (let i = 0; i <= 4; i++) c.lineTo(212 + i * 22, i % 2 ? 315 : 335); c.stroke(); c.fillStyle = '#7cc8ee'; c.beginPath(); c.ellipse(390, 150, 12, 22, 0.3, 0, 7); c.fill(); }
    else if (mood === 'sad') { c.lineWidth = 10; for (const x of [178, 334]) { c.beginPath(); c.arc(x, 225, 26, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } c.fillStyle = '#7cc8ee'; for (const x of [168, 344]) { c.beginPath(); c.ellipse(x, 270, 13, 26, 0, 0, 7); c.fill(); } c.lineWidth = 8; c.beginPath(); c.moveTo(222, 335); c.quadraticCurveTo(256, 300, 290, 335); c.stroke(); }
    else if (mood === 'smug' || mood === 'happy') { c.lineWidth = 11; for (const x of [178, 334]) { c.beginPath(); c.arc(x, 230, 28, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); } c.fillStyle = '#c9524b'; c.beginPath(); c.moveTo(206, 300); c.quadraticCurveTo(256, 380, 306, 300); c.closePath(); c.fill(); }
    else if (mood === 'angry') { c.lineWidth = 14; c.beginPath(); c.moveTo(130, 160); c.lineTo(215, 195); c.moveTo(382, 160); c.lineTo(297, 195); c.stroke(); eyes(24, 26, 225); c.fillStyle = ink; c.beginPath(); c.ellipse(256, 330, 40, 26, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(226, 312, 60, 10); }
    if (manager) { c.fillStyle = '#1e2024'; c.beginPath(); c.ellipse(334, 215, 64, 56, -0.1, 0, 7); c.fill(); c.strokeStyle = '#1e2024'; c.lineWidth = 10; c.beginPath(); c.moveTo(270, 150); c.lineTo(500, 250); c.moveTo(390, 165); c.lineTo(10, 150); c.stroke(); c.strokeStyle = '#a94e49'; c.lineWidth = 8; c.beginPath(); c.moveTo(130, 150); c.lineTo(200, 280); c.moveTo(145, 200); c.lineTo(185, 190); c.stroke(); }
    c.strokeStyle = 'rgba(80,60,50,.75)'; c.lineWidth = 4;
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(256 + s * 120, 290 + k * 14); c.lineTo(256 + s * 230, 270 + k * 26); c.stroke(); }
  });
}
function createCat(kind, name, manager = false) {
  const root = new THREE.Group();
  const rig = new THREE.Group(); root.add(rig);
  const furKind = manager ? 'manager' : kind;
  const fur = mat('#ffffff', 0.85, 0, { map: furTexture(furKind) });
  const light = mat(kind === 'tabby' || manager ? '#c9ccd0' : '#fff6ea', 0.9);
  const pink = mat('#e8968f', 0.6);
  const body = sphere(rig, 0.5, [0, 0.56, -0.05], fur, [0.92, 1.0, 1.08], 32);
  sphere(rig, 0.34, [0, 0.52, 0.26], light, [1, 1.15, 0.6], 24);
  const head = new THREE.Group(); head.position.set(0, 1.28, 0.12); head.scale.set(1.1, 0.96, 0.98); rig.add(head);
  sphere(head, 0.46, [0, 0, 0], fur, [1, 1, 1], 36);
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTexture(manager ? 'idle' : 'hungry', manager), transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const face = add(head, new THREE.Mesh(new THREE.SphereGeometry(0.463, 40, 24, Math.PI / 2 - 0.95, 1.9, 0.62, 1.55), faceMat), [0, 0, 0], false, false);
  face.renderOrder = 2;
  sphere(head, 0.17, [0, -0.13, 0.36], light, [1.25, 0.8, 0.8], 20);
  sphere(head, 0.055, [0, -0.06, 0.47], pink, [1.3, 0.9, 0.9], 12);
  const ears = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(s * 0.27, 0.34, 0.0); ear.rotation.z = -s * 0.32; head.add(ear);
    add(ear, new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.36, 4), fur), [0, 0.12, 0]).rotation.y = Math.PI / 4;
    add(ear, new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 4), pink), [0, 0.1, 0.07], false).rotation.y = Math.PI / 4;
    ears.push(ear);
  }
  for (const s of [-1, 1]) {
    cylinder(rig, 0.11, 0.13, 0.32, [s * 0.27, 0.16, -0.32], fur, 14);
    sphere(rig, 0.14, [s * 0.27, 0.06, -0.26], light, [1, 0.6, 1.2], 14);
  }
  const frontPaws = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.25, 0.55, 0.28); rig.add(pivot);
    cylinder(pivot, 0.1, 0.12, 0.46, [0, -0.25, 0.02], fur, 14);
    sphere(pivot, 0.13, [0, -0.48, 0.07], light, [1, 0.6, 1.2], 14);
    frontPaws.push(pivot);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.42, -0.5); rig.add(tail);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.15, 0.2, -0.3), new THREE.Vector3(0.35, 0.65, -0.35), new THREE.Vector3(0.25, 0.95, -0.15)]);
  add(tail, new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.09, 10, false), fur), [0, 0, 0]);
  sphere(tail, 0.1, [0.25, 0.95, -0.15], manager ? fur : light, [1, 1, 1], 12);
  let weapon = null;
  if (manager) {
    const apron = add(rig, new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.56, 0.75, 32, 1, true, -0.95, 1.9), mat('#f2ebdc', 0.85, 0, { side: THREE.DoubleSide })), [0, 0.5, -0.04]);
    apron.scale.z = 1.08;
    const hat = new THREE.Group(); hat.position.set(0, 0.42, -0.02); head.add(hat);
    cylinder(hat, 0.5, 0.52, 0.06, [0, 0, 0], mat('#26282c', 0.6), 32);
    cylinder(hat, 0.3, 0.36, 0.34, [0, 0.18, 0], mat('#26282c', 0.6), 32);
    sphere(hat, 0.07, [0, 0.2, 0.33], mat('#f5f0e6'), [1, 1, 0.4], 12);
    weapon = new THREE.Group(); frontPaws[1].add(weapon); weapon.position.set(0, -0.48, 0.12); weapon.rotation.x = -1.2;
    cylinder(weapon, 0.09, 0.09, 0.8, [0, 0.35, 0], mat('#c99467', 0.6), 16);
    for (const y of [-0.12, 0.82]) cylinder(weapon, 0.035, 0.035, 0.22, [0, y, 0], mat('#8c5a39'), 10);
  }
  const S = manager ? 1.55 : 0.92;
  rig.scale.setScalar(S);
  const tag = labelSprite(name, { width: manager ? 1.9 : 1.6, bg: manager ? '#4b3a31' : '#fff8e9', fg: manager ? '#ffe9cf' : '#654632' });
  tag.position.set(0, (manager ? 2.4 : 2.05) * S, 0); root.add(tag);
  Object.assign(root.userData, { kind, manager, faceMat, mood: manager ? 'idle' : 'hungry', frontPaws, tail, ears, head, body, rig, tag, weapon, S, phase: Math.random() * 6 });
  return root;
}
function setMood(cat, mood) {
  if (!cat || cat.userData.mood === mood) return;
  const old = cat.userData.faceMat.map;
  cat.userData.faceMat.map = faceTexture(mood, cat.userData.manager);
  cat.userData.faceMat.needsUpdate = true; cat.userData.mood = mood; old?.dispose();
}
function setTag(cat, text) {
  if (cat.userData.tagText === text) return;
  const fresh = labelSprite(text, { width: 1.6 });
  cat.userData.tag.material.map.dispose(); cat.userData.tag.material.map = fresh.material.map; fresh.material.dispose();
  cat.userData.tag.material.needsUpdate = true; cat.userData.tagText = text;
}

const playerCats = ['orange', 'tabby', 'calico'].map((k, i) => { const c = createCat(k, ['橘橘', '灰灰', '花花'][i]); scene.add(c); return c; });
const managerCat = createCat('manager', '海盜店長', true);
const MANAGER_HOME = new THREE.Vector3(-12.3, FLOOR_Y, -6.3);
managerCat.position.copy(MANAGER_HOME); managerCat.rotation.y = 0.5; scene.add(managerCat);

// 目前玩家腳下的光圈與頭上的指示箭頭
const ring = add(scene, new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 12, 48), new THREE.MeshStandardMaterial({ color: '#ffb347', emissive: '#ff9a2e', emissiveIntensity: 1.4 })), [0, 0, 0], false, false);
ring.rotation.x = Math.PI / 2;
const pointer = add(scene, new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 4), new THREE.MeshStandardMaterial({ color: '#ffb347', emissive: '#ff8a1e', emissiveIntensity: 0.8 })), [0, 0, 0], true, false);
pointer.rotation.x = Math.PI;

// 漂浮的灰塵光點
const dustCount = 160;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) { dustPos[i * 3] = (Math.random() - 0.5) * 24; dustPos[i * 3 + 1] = Math.random() * 8 - 1; dustPos[i * 3 + 2] = (Math.random() - 0.5) * 16 - 1; }
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dustTex = canvasTexture(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,245,220,1)'); g.addColorStop(1, 'rgba(255,245,220,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.09, map: dustTex, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
scene.add(dust);

// ---------------------------------------------------------------------------
// 攝影機導演：總覽 / 跟拍 / 門口特寫，0.7 秒平滑轉場；玩家拖曳時交還控制
// ---------------------------------------------------------------------------
const cam = { mode: 'overview', tweenToken: 0, follow: null, userUntil: 0 };
function framing() { const a = camera.aspect || 1.6; return a < 1 ? 1.55 : a < 1.35 ? 1.25 : 1; }
function overviewShot() { const k = framing(); return { pos: new THREE.Vector3(0, 10.2 * k, 13.6 * k), target: new THREE.Vector3(0, -0.4, 0.6) }; }
const DOOR_SHOT = { pos: new THREE.Vector3(-4.2, 3.2, 3.6), target: new THREE.Vector3(-9.6, 0.2, -6.4) };
function followOffset() { const k = framing(); return new THREE.Vector3(2.6 * k, 5.4 * k, 6.8 * k); }
function moveCamera(pos, target, ms = 720) {
  const token = ++cam.tweenToken; cam.mode = 'tween';
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  return tween(ms, (t) => {
    if (token !== cam.tweenToken) return;
    const e = easeInOut(t);
    camera.position.lerpVectors(p0, pos, e); controls.target.lerpVectors(t0, target, e);
  });
}
function cameraOverview(ms = 800) { cam.follow = null; const s = overviewShot(); return moveCamera(s.pos, s.target, ms).then(() => { if (cam.mode === 'tween') cam.mode = 'overview'; }); }
function cameraDoor(ms = 700) { cam.follow = null; return moveCamera(DOOR_SHOT.pos, DOOR_SHOT.target, ms); }
function cameraFollow(obj, ms = 650) {
  cam.follow = obj;
  const target = obj.position.clone().add(new THREE.Vector3(0, 0.6, 0));
  return moveCamera(target.clone().add(followOffset()), target, ms).then(() => { if (cam.follow === obj) cam.mode = 'follow'; });
}
controls.addEventListener('start', () => { cam.tweenToken++; cam.mode = 'user'; cam.follow = null; });
{ const s = overviewShot(); camera.position.copy(s.pos); controls.target.copy(s.target); }

// HUD：重設視角按鈕
const hud = host.querySelector('.three-scene-hud');
if (hud) {
  hud.innerHTML = '<span>✦ 3D 後廚・拖曳旋轉／滾輪縮放</span>';
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'cam-reset-btn'; btn.textContent = '🎥 重設視角';
  btn.addEventListener('click', () => cameraOverview(700)); hud.appendChild(btn);
}

// ---------------------------------------------------------------------------
// 狀態同步
// ---------------------------------------------------------------------------
let latestState = null;
const SLOT_OFFSETS = [[-0.62, 0.42], [0.22, 0.48], [-0.5, -0.38]];
let activeIndex = 0;
const busyCats = new Set();
function getTileSlotPosition(tileIndex, playerIndex, players = []) {
  const base = tilePositions[tileIndex] || tilePositions[1];
  const group = players.filter((p) => p.pos === tileIndex).sort((a, b) => a.id - b.id);
  const slot = Math.max(0, group.findIndex((p) => p.id === playerIndex));
  const offsets = group.length <= 1 ? [[-0.35, 0.25]] : SLOT_OFFSETS;
  const o = offsets[slot % offsets.length];
  return new THREE.Vector3(base.x + o[0], TILE_TOP, base.z + o[1]);
}
function slotFor(tile, i, players) {
  const p = getTileSlotPosition(tile, i, players || []);
  if (players && !players.some((q) => q.pos === tile && q.id === i)) { const o = SLOT_OFFSETS[i % 3]; p.x = tilePositions[tile].x + o[0]; p.z = tilePositions[tile].z + o[1]; }
  return p;
}
function updateState(state) {
  if (!state?.players) return;
  latestState = state;
  state.players.forEach((p, i) => {
    const cat = playerCats[i];
    setTag(cat, p.name);
    if (!busyCats.has(i)) { cat.position.copy(getTileSlotPosition(p.pos, i, state.players)); cat.rotation.set(0, 0, 0); cat.scale.setScalar(1); }
    if (!p.finished && Number(p.score) === 0 && cat.userData.mood === 'idle') setMood(cat, 'hungry');
  });
  activeIndex = state.game_over ? -1 : (state.current_index ?? 0);
  updatePlates(state.players);
  host.closest('.kitchen-scene')?.classList.add('webgl-ready');
  if (cam.mode !== 'user') cameraOverview(850);
}

// ---------------------------------------------------------------------------
// 演出動畫
// ---------------------------------------------------------------------------
const activeFx = new Set();
let alarmUntil = 0;
function faceTowards(obj, dest) { obj.rotation.y = Math.atan2(dest.x - obj.position.x, dest.z - obj.position.z); }
async function hopTo(obj, dest, height, ms, { squash = true } = {}) {
  const from = obj.position.clone(); faceTowards(obj, dest);
  const rig = obj.userData.rig, S = obj.userData.S;
  await tween(ms, (t) => {
    const e = easeInOut(t);
    obj.position.lerpVectors(from, dest, e);
    obj.position.y += Math.sin(t * Math.PI) * height;
    if (squash && rig) { const s = 1 + Math.sin(t * Math.PI) * 0.12; rig.scale.set(S / Math.sqrt(s), S * s, S / Math.sqrt(s)); }
    (obj.userData.frontPaws || []).forEach((p) => { p.rotation.x = -0.9 * Math.sin(t * Math.PI); });
  });
  obj.position.copy(dest); if (rig) rig.scale.setScalar(S);
  (obj.userData.frontPaws || []).forEach((p) => p.rotation.set(0, 0, 0));
}
async function walkTo(obj, dest, ms) {
  const from = obj.position.clone(); faceTowards(obj, dest);
  await tween(ms, (t) => {
    obj.position.lerpVectors(from, dest, easeInOut(t));
    obj.position.y += Math.abs(Math.sin(t * Math.PI * 6)) * 0.08;
    obj.rotation.z = Math.sin(t * Math.PI * 6) * 0.05;
    (obj.userData.frontPaws || []).forEach((p, i) => { p.rotation.x = Math.sin(t * Math.PI * 6 + i * Math.PI) * 0.5; });
  });
  obj.position.copy(dest); obj.rotation.z = 0; (obj.userData.frontPaws || []).forEach((p) => p.rotation.set(0, 0, 0));
}
async function landSquash(cat) {
  const rig = cat.userData.rig, S = cat.userData.S;
  await tween(220, (t) => { const s = 1 - Math.sin(t * Math.PI) * 0.18; rig.scale.set(S * (1 + (1 - s) * 0.6), S * s, S * (1 + (1 - s) * 0.6)); });
  rig.scale.setScalar(S);
}
function makeConfetti(at, amount = 28) {
  const group = new THREE.Group(); group.position.copy(at); scene.add(group);
  const colors = ['#f4a261', '#f6d365', '#e76f51', '#8bb7df', '#d69ac7', '#ffffff'];
  for (let i = 0; i < amount; i++) {
    const piece = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.15), new THREE.MeshStandardMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide, roughness: 0.5 }));
    piece.userData.v = new THREE.Vector3((Math.random() - 0.5) * 2.4, 2 + Math.random() * 2.2, (Math.random() - 0.5) * 2.4);
    piece.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); group.add(piece);
  }
  const began = performance.now(); let last = began;
  activeFx.add({ update(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; group.children.forEach((p) => { p.position.addScaledVector(p.userData.v, dt); p.userData.v.y -= 6 * dt; p.userData.v.multiplyScalar(0.985); p.rotation.x += 6 * dt; p.rotation.y += 8 * dt; }); if (now - began > 1500) { scene.remove(group); disposeTree(group); return false; } return true; } });
}
function makePenaltySprite(cat, lost) {
  const tex = canvasTexture(512, 160, (c) => {
    c.fillStyle = '#d94343'; c.beginPath(); c.roundRect(8, 8, 496, 144, 40); c.fill(); c.strokeStyle = '#fff0e8'; c.lineWidth = 8; c.stroke();
    c.fillStyle = '#fff'; c.font = '900 80px "Noto Sans TC", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(`-${Number(lost).toFixed(2).replace(/\.?0+$/, '')} 分！`, 256, 84);
  });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })); sprite.renderOrder = 20; scene.add(sprite);
  const began = performance.now(), base = cat.position.clone();
  activeFx.add({ update(now) { const t = clamp01((now - began) / 1300); const pop = easeOutBack(clamp01(t / 0.18)); sprite.scale.set(1.6 * pop, 0.5 * pop, 1); sprite.position.set(base.x, base.y + 1.9 + 1.3 * t, base.z); sprite.material.opacity = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1; if (t >= 1) { scene.remove(sprite); disposeTree(sprite); return false; } return true; } });
}
function makeSmoke(at, count = 8, color = '#b9aaa0') {
  const group = new THREE.Group(); group.position.copy(at); scene.add(group);
  for (let i = 0; i < count; i++) {
    const puff = sphere(group, 0.12 + Math.random() * 0.08, [(Math.random() - 0.5) * 0.8, Math.random() * 0.2, (Math.random() - 0.5) * 0.5], new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.55, roughness: 1, depthWrite: false }), [1, 1, 1], 12);
    puff.castShadow = false;
  }
  const began = performance.now();
  activeFx.add({ update(now) { const t = clamp01((now - began) / 1100); group.children.forEach((p, i) => { p.position.y += 0.014 + (i % 3) * 0.004; p.scale.multiplyScalar(1.012); p.material.opacity = 0.55 * (1 - t); }); if (t >= 1) { scene.remove(group); disposeTree(group); return false; } return true; } });
}
function makeStars(cat) {
  const group = new THREE.Group(); scene.add(group);
  for (let i = 0; i < 4; i++) { const s = add(group, new THREE.Mesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffb300', emissiveIntensity: 0.8 })), [0, 0, 0], false, false); s.userData.a = (i / 4) * Math.PI * 2; }
  const began = performance.now();
  activeFx.add({ update(now) { const t = (now - began) / 1000; group.position.set(cat.position.x, cat.position.y + 1.55, cat.position.z); group.children.forEach((s) => { const a = s.userData.a + t * 5; s.position.set(Math.cos(a) * 0.42, Math.sin(t * 8 + s.userData.a) * 0.05, Math.sin(a) * 0.42); s.rotation.y += 0.2; }); if (t > 1.4) { scene.remove(group); disposeTree(group); return false; } return true; } });
}

async function playMove(playerIndex, from, to, steps, state) {
  const cat = playerCats[playerIndex]; if (!cat) return;
  busyCats.add(playerIndex);
  await Promise.all([rollDice(Math.max(1, Math.min(3, Number(steps) || 1))), cameraFollow(cat, 600)]);
  setMood(cat, steps >= 3 ? 'smug' : 'hungry');
  const start = Number(from) || 1, end = Number(to) || start;
  if (end > start) {
    const per = steps >= 3 ? 330 : steps === 2 ? 360 : 480;
    const height = steps >= 3 ? 0.9 : steps === 2 ? 0.55 : 0.45;
    for (let pos = start + 1; pos <= end; pos++) {
      const dest = slotFor(pos, playerIndex, pos === end ? state.players : null);
      await hopTo(cat, dest, height, per);
      await landSquash(cat);
    }
  }
  cat.rotation.set(0, 0, 0); busyCats.delete(playerIndex);
  setMood(cat, 'hungry');
}
async function playTake(playerIndex, state) {
  const cat = playerCats[playerIndex]; if (!cat) return;
  const s = state || latestState; const player = s?.players?.[playerIndex];
  const tile = tiles[player?.pos]; setMood(cat, 'smug');
  const dessertName = player?.desserts?.[player.desserts.length - 1]?.name || tile?.name || '小魚乾';
  const flying = dessertMesh(dessertName); scene.add(flying);
  const from = tile ? tile.prop.getWorldPosition(new THREE.Vector3()) : cat.position.clone().add(new THREE.Vector3(0, 1, 0));
  const plate = plateGroups[playerIndex]; const slotIdx = Math.max(0, Math.min(1, (player?.desserts?.length || 1) - 1));
  const to = plate.position.clone().add(new THREE.Vector3(slotIdx === 0 ? -0.38 : 0.38, 0.22, 0));
  const origin = cat.position.clone();
  await Promise.all([
    tween(520, (t) => { cat.position.y = origin.y + Math.sin(t * Math.PI) * 0.7; cat.rotation.y = t * Math.PI * 2; }),
    tween(900, (t) => { const e = easeInOut(t); flying.position.lerpVectors(from, to, e); flying.position.y += Math.sin(t * Math.PI) * 2.2; flying.rotation.y = t * 8; flying.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.3); }),
  ]);
  cat.position.copy(origin); cat.rotation.set(0, 0, 0);
  scene.remove(flying); disposeTree(flying);
  makeConfetti(cat.position.clone().add(new THREE.Vector3(0, 1.2, 0)));
  if (s) updatePlates(s.players);
  await sleep(350); setMood(cat, 'happy'); await sleep(250); setMood(cat, 'idle');
}
async function playHide(playerIndex) {
  const cat = playerCats[playerIndex]; if (!cat) return;
  busyCats.add(playerIndex); setMood(cat, 'scared'); cameraFollow(cat, 500);
  const hideBox = new THREE.Group(); const kraft = mat('#bd9067', 0.9);
  rbox(hideBox, [0.95, 0.85, 0.85], 0.04, [0, 0.42, 0], kraft);
  const flap = box(hideBox, [0.95, 0.05, 0.42], [0, 0.86, -0.22], mat('#d4aa7c', 0.9)); flap.rotation.x = -0.4;
  box(hideBox, [0.97, 0.1, 0.87], [0, 0.45, 0], mat('#e9d7b8'));
  const base = cat.position.clone(); hideBox.position.set(base.x, base.y + 3, base.z); scene.add(hideBox);
  await tween(380, (t) => { hideBox.position.y = base.y + 3 * (1 - easeOut(t)); cat.scale.setScalar(1 - 0.4 * t); });
  hideBox.position.y = base.y;
  await tween(260, (t) => { hideBox.scale.set(1 + Math.sin(t * Math.PI) * 0.12, 1 - Math.sin(t * Math.PI) * 0.15, 1 + Math.sin(t * Math.PI) * 0.12); });
  cat.visible = false;
  await tween(800, (t) => { hideBox.rotation.z = Math.sin(t * 50) * 0.04; hideBox.position.x = base.x + Math.sin(t * 46) * 0.02; });
  hideBox.rotation.z = 0;
  cat.visible = true; await tween(360, (t) => { hideBox.position.y = base.y + 3 * easeInOut(t); cat.scale.setScalar(0.6 + 0.4 * t); });
  scene.remove(hideBox); disposeTree(hideBox); cat.scale.setScalar(1); cat.position.copy(base);
  busyCats.delete(playerIndex); setMood(cat, 'idle');
}
async function playAlarmIntro() {
  host.closest('.kitchen-scene')?.classList.add('alarm-active');
  alarmUntil = performance.now() + 2600;
  await cameraDoor(650);
  setMood(managerCat, 'angry');
  await tween(380, (t) => { doorPivot.rotation.y = -1.7 * easeOutBack(t); });
  const front = new THREE.Vector3(-10.2, FLOOR_Y, -5.6);
  await walkTo(managerCat, front, 650);
  managerCat.rotation.y = 0;
  for (let i = 0; i < 3; i++) { await tween(180, (t) => { managerCat.rotation.y = Math.sin(t * Math.PI) * (i % 2 ? -0.6 : 0.6); }); }
  managerCat.rotation.y = 0;
  await sleep(200);
  host.closest('.kitchen-scene')?.classList.remove('alarm-active');
}
async function managerHome() {
  if (managerCat.position.distanceTo(MANAGER_HOME) < 0.05) return;
  await walkTo(managerCat, new THREE.Vector3(-10.2, FLOOR_Y, -5.6), 500);
  await walkTo(managerCat, MANAGER_HOME, 450);
  managerCat.rotation.y = 0.5; setMood(managerCat, 'idle');
  await tween(300, (t) => { doorPivot.rotation.y = -1.7 * (1 - easeInOut(t)); });
}
async function playManagerAttack(playerIndex, lost) {
  const cat = playerCats[playerIndex]; if (!cat) return;
  busyCats.add(playerIndex); setMood(cat, 'scared'); setMood(managerCat, 'angry');
  if (doorPivot.rotation.y > -1) await tween(250, (t) => { doorPivot.rotation.y = -1.7 * t; });
  const k = framing();
  moveCamera(cat.position.clone().add(new THREE.Vector3(-1.8 * k, 4.2 * k, 6.2 * k)), cat.position.clone().add(new THREE.Vector3(-0.8, 0.5, -1.2)), 700);
  const edge = new THREE.Vector3(cat.position.x - 1.2, FLOOR_Y, TABLE.z - TABLE.d / 2 - 0.9);
  await walkTo(managerCat, edge, 700);
  const onTable = new THREE.Vector3(cat.position.x - 1.0, TILE_TOP, cat.position.z - 1.1);
  await hopTo(managerCat, onTable, 1.6, 520, { squash: false });
  faceTowards(managerCat, cat.position);
  const weapon = managerCat.userData.frontPaws[1];
  await tween(260, (t) => { weapon.rotation.x = -2.4 * easeOut(t); });
  await tween(160, (t) => { weapon.rotation.x = -2.4 + 3.0 * t; });
  makeStars(cat); setMood(cat, 'sad');
  const base = cat.position.clone();
  await tween(420, (t) => { cat.position.y = base.y + Math.abs(Math.sin(t * Math.PI * 3)) * 0.35 * (1 - t); cat.rotation.z = Math.sin(t * Math.PI * 4) * 0.25 * (1 - t); weapon.rotation.x = 0.6 * (1 - t); });
  cat.position.copy(base); cat.rotation.set(0, 0, 0); weapon.rotation.set(0, 0, 0);
  if (Number(lost) > 0) { makePenaltySprite(cat, lost); makeSmoke(plateGroups[playerIndex].position.clone().add(new THREE.Vector3(0, 0.3, 0))); }
  await sleep(400);
  await hopTo(managerCat, edge, 1.0, 480, { squash: false });
  busyCats.delete(playerIndex);
  await managerHome();
  setMood(cat, 'idle');
}
async function playPenaltyBatch(items, state) {
  for (let i = 0; i < items.length; i++) { await playManagerAttack(items[i].playerIndex, items[i].lost, state); if (i < items.length - 1) await sleep(500); }
  await managerHome();
}
async function playBoxSearch(playerIndex, state) {
  const cat = playerCats[playerIndex]; const player = (state || latestState)?.players?.[playerIndex]; const tile = tiles[player?.pos];
  if (!cat || !tile) return;
  busyCats.add(playerIndex); setMood(cat, 'smug'); cameraFollow(cat, 500);
  const carton = tile.prop; const flaps = carton.children.filter((c) => c.geometry?.type === 'BoxGeometry').slice(0, 2);
  const mouse = new THREE.Group(); const mfur = mat('#8c7770', 0.8);
  sphere(mouse, 0.13, [0, 0.11, 0], mfur, [1.4, 0.8, 0.85], 16); sphere(mouse, 0.09, [0.16, 0.17, 0], mfur, [1, 0.9, 0.8], 12);
  for (const z of [-0.07, 0.07]) sphere(mouse, 0.06, [0.12, 0.27, z], mat('#d6a0a4'), [0.5, 1, 1], 10);
  const mStart = carton.getWorldPosition(new THREE.Vector3()); mouse.position.copy(mStart); mouse.position.y = TILE_TOP; mouse.visible = false; scene.add(mouse);
  const cloud = new THREE.Group(); scene.add(cloud); cloud.visible = false;
  for (let i = 0; i < 5; i++) sphere(cloud, 0.22, [(i - 2) * 0.18, (i % 2) * 0.08, 0], mat('#aeb1b5', 1), [1.2, 0.8, 0.9], 12);
  const drops = []; for (let i = 0; i < 5; i++) drops.push(sphere(cloud, 0.04, [(i - 2) * 0.18, -0.3, 0], mat('#8fc6df', 0.2), [0.7, 1.8, 0.7], 8));
  const base = cat.position.clone();
  await tween(1500, (t) => {
    cat.position.y = base.y + Math.abs(Math.sin(t * Math.PI * 6)) * 0.08; cat.rotation.z = Math.sin(t * Math.PI * 8) * 0.06;
    carton.rotation.z = Math.sin(t * Math.PI * 10) * 0.08 * (1 - t);
    flaps.forEach((f, i) => { f.rotation.x = (i ? 0.5 : -0.7) + (i ? 1 : -1) * Math.sin(t * Math.PI) * 0.6; });
    if (t > 0.35) { mouse.visible = true; const m = easeOut(clamp01((t - 0.35) / 0.6)); mouse.position.set(mStart.x + m * 3.2, TILE_TOP + Math.abs(Math.sin(t * 40)) * 0.05, mStart.z + 0.4 + Math.sin(t * 14) * 0.2); mouse.rotation.y = Math.sin(t * 14) * 0.4; }
    if (t > 0.55) { cloud.visible = true; cloud.position.set(base.x, base.y + 1.95 + Math.sin(t * 9) * 0.04, base.z); drops.forEach((d, i) => { d.position.y = -0.25 - ((t * 3 + i * 0.21) % 1) * 0.6; }); setMood(cat, 'sad'); }
  });
  carton.rotation.z = 0; cat.position.copy(base); cat.rotation.set(0, 0, 0);
  scene.remove(mouse, cloud); disposeTree(mouse); disposeTree(cloud);
  busyCats.delete(playerIndex); setMood(cat, 'idle');
}
async function playStart(state) {
  cameraDoor(600);
  await tween(380, (t) => { doorPivot.rotation.y = -1.6 * easeOut(t); });
  const doorway = new THREE.Vector3(-10.2, FLOOR_Y, -6.6);
  for (let i = 0; i < 3; i++) busyCats.add(i);
  playerCats.forEach((cat, i) => { cat.position.copy(doorway).add(new THREE.Vector3(i * 0.15, 0, -0.6)); cat.visible = true; setMood(cat, 'scared'); });
  const jobs = playerCats.map(async (cat, i) => {
    await sleep(i * 420);
    const floorSpot = new THREE.Vector3(-9.0 + i * 0.3, FLOOR_Y, 3.0 + i * 0.4);
    await walkTo(cat, floorSpot, 1200);
    const dest = slotFor(1, i, state.players);
    await hopTo(cat, dest, 3.2, 700);
    await landSquash(cat); cat.rotation.set(0, 0, 0); setMood(cat, 'hungry');
  });
  await sleep(500); cameraOverview(1400);
  await Promise.all(jobs);
  for (let i = 0; i < 3; i++) busyCats.delete(i);
  await tween(300, (t) => { doorPivot.rotation.y = -1.6 * (1 - t); });
}
async function playFinish() {
  cameraOverview(700);
  for (let i = 0; i < 3; i++) busyCats.add(i);
  playerCats.forEach((cat) => { setMood(cat, 'happy'); makeConfetti(cat.position.clone().add(new THREE.Vector3(0, 1, 0)), 18); });
  await sleep(600);
  await tween(380, (t) => { doorPivot.rotation.y = -1.6 * easeOut(t); });
  await Promise.all(playerCats.map(async (cat, i) => {
    await sleep(i * 300);
    await hopTo(cat, new THREE.Vector3(-9.2 + i * 0.4, FLOOR_Y, 3.2 - i * 0.3), 1.8, 700);
    await walkTo(cat, new THREE.Vector3(-10.2 + i * 0.3, FLOOR_Y, -7.2), 1100);
  }));
  for (let i = 0; i < 3; i++) busyCats.delete(i);
}

// ---------------------------------------------------------------------------
// 主迴圈：待機呼吸、尾巴擺動、道具浮動、警報、攝影機跟拍
// ---------------------------------------------------------------------------
function resize() {
  const width = host.clientWidth || 900, height = host.clientHeight || 460;
  camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height, false);
}
new ResizeObserver(resize).observe(host); resize();
const clockT = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clockT.getElapsedTime(); const now = performance.now();
  for (const fx of [...activeFx]) if (!fx.update(now)) activeFx.delete(fx);
  [...playerCats, managerCat].forEach((cat) => {
    const u = cat.userData, ph = u.phase;
    const dist = camera.position.distanceTo(cat.position);
    u.tag.material.opacity = clamp01((dist - 4.5) / 2.5); u.tag.visible = u.tag.material.opacity > 0.02;
    u.body.scale.y = 1 + Math.sin(t * 2.4 + ph) * 0.035;
    u.head.position.y = 1.28 + Math.sin(t * 2.4 + ph) * 0.015;
    u.head.rotation.z = Math.sin(t * 0.9 + ph) * 0.06;
    u.tail.rotation.z = Math.sin(t * 2.1 + ph) * 0.35;
    u.tail.rotation.y = Math.sin(t * 1.3 + ph) * 0.25;
    const twitch = Math.max(0, Math.sin(t * 0.7 + ph * 3) - 0.96) * 12;
    u.ears.forEach((e, i) => { e.rotation.x = twitch * (i ? 0.3 : -0.2); });
  });
  tiles.forEach((tile, pos) => {
    if (!tile) return;
    tile.prop.position.y = tile.prop.userData.baseY + Math.sin(t * 2 + pos) * 0.05;
    if (tile.type === 'dessert' || tile.type === 'finish') tile.prop.rotation.y += 0.008;
    const curPos = activeIndex >= 0 ? latestState?.players?.[activeIndex]?.pos : null;
    tile.topMat.emissiveIntensity = pos === curPos ? 0.25 + Math.sin(t * 4) * 0.12 : 0;
  });
  const activeCat = activeIndex >= 0 ? playerCats[activeIndex] : null;
  ring.visible = pointer.visible = !!activeCat && activeCat.visible;
  if (activeCat) {
    ring.position.set(activeCat.position.x, activeCat.position.y + 0.02, activeCat.position.z);
    ring.scale.setScalar(1 + Math.sin(t * 4) * 0.08);
    pointer.position.set(activeCat.position.x, activeCat.position.y + 2.55 + Math.sin(t * 3) * 0.1, activeCat.position.z);
    pointer.rotation.y += 0.03;
  }
  const dp = dust.geometry.attributes.position;
  for (let i = 0; i < dustCount; i++) { let y = dp.getY(i) + 0.004; if (y > 7) y = -1; dp.setY(i, y); dp.setX(i, dp.getX(i) + Math.sin(t + i) * 0.002); }
  dp.needsUpdate = true;
  minuteHand.rotation.z = -t * 0.2;
  ovenGlow.emissiveIntensity = 0.8 + Math.sin(t * 3) * 0.15;
  if (now < alarmUntil) {
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.02);
    alarmLight.intensity = 260 * pulse; sirenMat.emissiveIntensity = 1 + 2 * pulse;
    sirenBeam.rotation.y += 0.15; beamMesh.material.opacity = 0.18;
    tiles.forEach((tile) => { if (tile?.type === 'alarm') tile.prop.userData.dome.material.emissiveIntensity = 1 + 2 * pulse; });
  } else {
    alarmLight.intensity = 0; sirenMat.emissiveIntensity = 0.15; beamMesh.material.opacity = 0;
    tiles.forEach((tile) => { if (tile?.type === 'alarm') tile.prop.userData.dome.material.emissiveIntensity = 0.5 + Math.sin(t * 2) * 0.2; });
  }
  if (cam.mode === 'follow' && cam.follow) {
    const target = cam.follow.position.clone().add(new THREE.Vector3(0, 0.6, 0));
    controls.target.lerp(target, 0.08);
    camera.position.lerp(target.clone().add(followOffset()), 0.06);
  }
  controls.update();
  renderer.render(scene, camera);
}
animate();

// ---------------------------------------------------------------------------
// 對外介面（與 game.js、CSS 3D 備援場景相同）
// ---------------------------------------------------------------------------
document.getElementById('three-fallback')?.remove();
document.getElementById('three-loading')?.remove();
host.classList.remove('css3d-active');
host.classList.add('webgl-live');
window.TreatHeist3D = {
  updateState, getTileSlotPosition, playStart, playMove, playTake, playHide,
  playManagerAttack, playPenaltyBatch, playAlarmIntro, playBoxSearch, playFinish,
  resetCamera: () => cameraOverview(700),
};
if (window.treatHeistState) updateState(window.treatHeistState);
