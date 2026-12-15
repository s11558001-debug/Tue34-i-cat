/* 本機 CSS 3D 後廚場景（V4.0：虛擬攝影機、光影、特效）。不依賴 Three.js CDN 或 WebGL。
 * 依賴：layout.js（棋盤座標／同格站位）、camera-director.js（三機位＋平滑轉場）。 */
(() => {
  const host = document.getElementById('three-scene');
  if (!host) return;
  const L = window.TreatLayout, CD = window.CameraDirector;
  const world = document.createElement('div');
  world.id = 'three-fallback';
  world.className = 'css3d-world';
  world.innerHTML = `
    <div class="css3d-room">
      <div class="room-wall back-wall"><div class="wall-shelf"><b>☕</b><b>🫖</b><b>🥛</b><b>🍯</b></div><div class="room-sign">CAT CAFÉ · BACK KITCHEN</div><div class="wall-window"><i></i><i></i><i></i><i></i></div></div>
      <div class="room-floor"></div>
      <div class="kitchen-unit fridge-3d"><div class="unit-top">FRESH</div><div class="unit-door"><span>今日甜點<br>請勿偷吃！</span></div></div>
      <div class="kitchen-unit oven-3d"><div class="unit-top">BAKERY</div><div class="oven-glass">♨</div><div class="oven-controls">●　●　●</div></div>
      <div class="kitchen-door-3d" id="kitchen-door"><span>店長專用</span><i></i></div>
      <div class="worktable-3d"><div class="table-top-3d"><span>偷點心作戰桌</span></div><div class="table-leg leg-a"></div><div class="table-leg leg-b"></div><div class="table-leg leg-c"></div><div class="table-leg leg-d"></div></div>
      <div class="board-3d-wrap"><div class="board-3d" id="board-3d"><div class="actors" id="actors"></div></div></div>
      <div class="dessert-props"><span>🍩</span><span>🍫</span><span>🐟</span></div>
    </div>`;
  const rig = document.createElement('div'); rig.className = 'cam-rig'; rig.appendChild(world);
  const fx = document.createElement('div'); fx.className = 'scene-fx';
  fx.innerHTML = `<div class="fx-light fx-sun"></div><div class="fx-light fx-vignette"></div><div class="fx-light fx-spot" id="fx-spot"></div>
    <div class="fx-light fx-red" id="fx-red"></div>
    <div class="fx-beacon" id="fx-beacon" aria-hidden="true"><i></i><b>🚨</b></div>
    <div class="fx-layer" id="fx-layer"></div>
    <div class="cam-badge" id="cam-badge">俯視總覽</div>
    <div class="fallback-status">3D 廚房場景 · 本機相容模式</div>`;
  host.appendChild(rig); host.appendChild(fx);
  host.classList.add('css3d-active');
  const loading = document.getElementById('three-loading'); if (loading) loading.remove();

  const room = world.querySelector('.css3d-room');
  const board = world.querySelector('#board-3d');
  const actors = world.querySelector('#actors');
  const fxLayer = fx.querySelector('#fx-layer');
  const spot = fx.querySelector('#fx-spot');
  const badge = fx.querySelector('#cam-badge');
  const delay = ms => new Promise(r => setTimeout(r, ms));
  const $$ = (el, s) => el.querySelector(s);

  /* ---------- 棋盤：真正的蛇行格位 ---------- */
  const tileInfo = [
    ['起點','🏁','start'],['小魚乾','🐟','dessert'],['小魚乾','🐟','dessert'],['巧克力','🍫','dessert'],['破紙箱','📦','box'],
    ['店長警報','🚨','alarm'],['鯛魚燒','🥮','dessert'],['小魚乾','🐟','dessert'],['鯛魚燒','🥮','dessert'],['店長警報','🚨','alarm'],
    ['鯛魚燒','🥮','dessert'],['小魚乾','🐟','dessert'],['巧克力','🍫','dessert'],['破紙箱','📦','box'],['終點','🏆','finish']
  ];
  const tileEls = tileInfo.map((t, i) => {
    const el = document.createElement('div'); el.className = `tile-3d ${t[2]}`; el.dataset.pos = String(i + 1);
    const g = L.tileGrid(i + 1); el.style.gridColumn = g.col + 1; el.style.gridRow = g.row + 1;
    el.innerHTML = `<small>${String(i + 1).padStart(2, '0')}</small><strong>${t[1]}</strong><span>${t[0]}</span>`;
    board.insertBefore(el, actors); return el;
  });

  /* ---------- Canvas 2D 臉部貼圖（依狀態即時重繪） ---------- */
  function drawFace(canvas, mood, kind = 'cat') {
    const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    c.clearRect(0, 0, w, h); c.lineCap = 'round'; c.lineJoin = 'round';
    const ex = [w * .3, w * .7], ey = h * .45, ink = '#3a2a22';
    const eye = (x, r, glint = true) => { c.fillStyle = ink; c.beginPath(); c.ellipse(x, ey, r, r * 1.15, 0, 0, 7); c.fill(); if (glint) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * .3, ey - r * .4, r * .38, 0, 7); c.fill(); } };
    const arc = (x, y, r, a, b, lw = 3) => { c.strokeStyle = ink; c.lineWidth = lw; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
    const mouth = (type) => {
      c.strokeStyle = ink; c.lineWidth = 3; c.fillStyle = '#e66a5f';
      const x = w / 2, y = h * .72;
      if (type === 'smile') { arc(x - 6, y - 2, 7, .1, Math.PI * .9); arc(x + 6, y - 2, 7, .1, Math.PI * .9); }
      else if (type === 'open') { c.beginPath(); c.ellipse(x, y + 2, 7, 8, 0, 0, 7); c.fill(); c.stroke(); }
      else if (type === 'frown') { arc(x, y + 9, 9, Math.PI * 1.15, Math.PI * 1.85); }
      else if (type === 'wavy') { c.beginPath(); c.moveTo(x - 12, y + 3); for (let i = 0; i < 4; i++) c.quadraticCurveTo(x - 12 + i * 6 + 3, y + (i % 2 ? 8 : -2), x - 12 + (i + 1) * 6, y + 3); c.stroke(); }
      else if (type === 'flat') { c.beginPath(); c.moveTo(x - 9, y + 3); c.lineTo(x + 9, y + 3); c.stroke(); }
      else if (type === 'grr') { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - 13, y); c.lineTo(x + 13, y); c.lineTo(x + 10, y + 12); c.lineTo(x - 10, y + 12); c.closePath(); c.fill(); c.stroke(); for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 5, y); c.lineTo(x + i * 5, y + 12); c.stroke(); } }
    };
    // 鼻子
    c.fillStyle = '#e98d86'; c.beginPath(); c.moveTo(w / 2 - 4, h * .58); c.lineTo(w / 2 + 4, h * .58); c.lineTo(w / 2, h * .63); c.fill();
    if (kind === 'boss') {
      // 灰貓店長：右眼眼罩 + 疤痕；平常面無表情，抓到偷吃時凶狠
      const angry = mood === 'angry';
      c.fillStyle = '#151515'; c.beginPath(); c.ellipse(ex[0], ey, w * .15, h * .15, 0, 0, 7); c.fill();
      c.strokeStyle = '#151515'; c.lineWidth = 3; c.beginPath(); c.moveTo(ex[0] - w * .16, ey - h * .12); c.lineTo(w * .05, h * .15); c.moveTo(ex[0] + w * .16, ey + h * .12); c.lineTo(w * .52, h * .7); c.stroke();
      c.fillStyle = angry ? '#ffe9d0' : '#fff'; c.beginPath(); c.ellipse(ex[1], ey, w * .1, h * (angry ? .08 : .12), 0, 0, 7); c.fill();
      c.fillStyle = angry ? '#d3201d' : ink; c.beginPath(); c.arc(ex[1], ey + 1, w * .05, 0, 7); c.fill();
      c.strokeStyle = ink; c.lineWidth = angry ? 5 : 3; c.beginPath(); c.moveTo(ex[1] - 12, ey - (angry ? 16 : 11) + (angry ? 6 : 0)); c.lineTo(ex[1] + 12, ey - (angry ? 16 : 11) - (angry ? 2 : 0)); c.stroke();
      c.strokeStyle = '#8a3b3b'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(w * .76, h * .28); c.lineTo(w * .86, h * .62); c.stroke();
      c.lineWidth = 1.5; for (const y of [.38, .48, .56]) { c.beginPath(); c.moveTo(w * (.74 + (y - .28) * .1), h * y); c.lineTo(w * (.88 + (y - .28) * .1), h * (y - .03)); c.stroke(); }
      mouth(angry ? 'grr' : 'flat');
      return;
    }
    if (mood === 'smug') { arc(ex[0], ey + 4, 8, Math.PI * 1.1, Math.PI * 1.9, 4); arc(ex[1], ey + 4, 8, Math.PI * 1.1, Math.PI * 1.9, 4); mouth('smile'); c.fillStyle = '#ff9d8c66'; c.beginPath(); c.ellipse(ex[0] - 4, h * .62, 7, 4, 0, 0, 7); c.ellipse(ex[1] + 4, h * .62, 7, 4, 0, 0, 7); c.fill(); }
    else if (mood === 'scared') { eye(ex[0], 7); eye(ex[1], 7); c.fillStyle = '#7fc8ff'; c.beginPath(); c.ellipse(w * .86, h * .28, 4, 7, 0, 0, 7); c.fill(); mouth('wavy'); }
    else if (mood === 'sad') { eye(ex[0], 8); eye(ex[1], 8); c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.moveTo(ex[0] - 10, ey - 14); c.lineTo(ex[0] + 8, ey - 20); c.moveTo(ex[1] + 10, ey - 14); c.lineTo(ex[1] - 8, ey - 20); c.stroke(); c.fillStyle = '#6fc3ff'; for (const x of ex) { c.beginPath(); c.ellipse(x + (x < w / 2 ? -3 : 3), ey + 17, 3.5, 7, 0, 0, 7); c.fill(); } mouth('frown'); }
    else if (mood === 'disappointed') { eye(ex[0], 6, false); eye(ex[1], 6, false); c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.moveTo(ex[0] - 10, ey - 12); c.lineTo(ex[0] + 8, ey - 15); c.moveTo(ex[1] + 10, ey - 12); c.lineTo(ex[1] - 8, ey - 15); c.stroke(); mouth('frown'); }
    else { eye(ex[0], 9); eye(ex[1], 9); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex[0] + 3, ey + 3, 2.2, 0, 7); c.arc(ex[1] + 3, ey + 3, 2.2, 0, 7); c.fill(); mouth('open'); c.fillStyle = '#8fd4ff'; c.beginPath(); c.ellipse(w / 2 + 9, h * .86, 2.5, 5, 0, 0, 7); c.fill(); } // hungry：渴望＋口水
    // 鬍鬚
    c.strokeStyle = '#3a2a2299'; c.lineWidth = 1.5; for (const s of [-1, 1]) for (const dy of [-3, 4]) { c.beginPath(); c.moveTo(w / 2 + s * 14, h * .64 + dy); c.lineTo(w / 2 + s * 36, h * .64 + dy * 2.2); c.stroke(); }
  }

  /* ---------- 角色 ---------- */
  const catTypes = [['橘橘','orange'],['灰灰','tabby'],['花花','calico'],['奶油','cream']];
  const catEls = catTypes.map((c, i) => {
    const el = document.createElement('div'); el.className = `cat-3d ${c[1]}`; el.dataset.player = i;
    el.innerHTML = `<div class="cat-shadow"></div><div class="cat-stand"></div><div class="cat-body"></div><i class="cat-arm l"></i><i class="cat-arm r"></i><div class="cat-head"><i class="cat-ear ear-l"></i><i class="cat-ear ear-r"></i><canvas class="cat-face" width="96" height="92"></canvas></div><div class="cat-box"></div><label>${c[0]}</label>`;
    actors.appendChild(el); el._mood = ''; return el;
  });
  /* 名牌放在螢幕空間（不受鏡頭縮放／3D 排序影響），每影格跟著貓咪頭頂 */
  const tags = catEls.map((el, i) => { const t = document.createElement('div'); t.className = 'name-tag'; t.textContent = catTypes[i][0]; fxLayer.appendChild(t); return t; });
  (function tagLoop() {
    const h = host.getBoundingClientRect();
    catEls.forEach((el, i) => {
      const t = tags[i];
      if (el.style.display === 'none' || el.classList.contains('offstage')) { t.style.opacity = 0; return; }
      const r = el.getBoundingClientRect(); const head = $$(el, '.cat-head').getBoundingClientRect();
      t.style.opacity = 1; t.classList.toggle('is-active', el.classList.contains('is-active'));
      t.style.transform = `translate(${(head.left + head.width / 2 - h.left).toFixed(1)}px,${(head.top - h.top - 6).toFixed(1)}px) translate(-50%,-100%)`;
    });
    requestAnimationFrame(tagLoop);
  })();
  const setMood = (i, mood) => { const el = catEls[i]; if (!el || el._mood === mood) return; el._mood = mood; drawFace($$(el, '.cat-face'), mood); };
  const boss = document.createElement('div'); boss.className = 'manager-3d'; boss.id = 'manager-figurine';
  boss.innerHTML = `<div class="cat-shadow"></div><div class="boss-body"><div class="boss-apron">店長</div></div><i class="boss-arm"></i><i class="boss-pin"></i><div class="boss-head"><i class="cat-ear ear-l"></i><i class="cat-ear ear-r"></i><canvas class="cat-face" width="96" height="92"></canvas></div>`;
  actors.appendChild(boss);
  const setBoss = mood => { if (boss._mood !== mood) { boss._mood = mood; drawFace($$(boss, '.cat-face'), mood, 'boss'); } };
  setBoss('calm'); catEls.forEach((_, i) => setMood(i, 'hungry'));

  /* ---------- 座標：棋盤平面（百分比）＋ 世界座標 ---------- */
  let latestState = null;
  const players = () => (latestState && latestState.players) || [];
  const getTileSlotPosition = (tileIndex, playerIndex, ps) => L.getTileSlotPosition(tileIndex, playerIndex, ps || players());
  function placeAtWorld(el, x, z) { const p = L.worldToBoardPct(x, z); el.style.left = p.left + '%'; el.style.top = p.top + '%'; el._wx = x; el._wz = z; }
  const doorPct = () => L.worldToBoardPct(L.DOOR.x, L.DOOR.z);
  function placeAtDoor(el) { placeAtWorld(el, L.DOOR.x + 0.4, L.DOOR.z + 0.4); }
  const catWorld = i => { const el = catEls[i]; return el && el._wx != null ? { x: el._wx, z: el._wz } : { x: 0, z: 0 }; };

  /* ---------- 虛擬攝影機 → CSS 變換 ----------
   * 以「總覽時實測的螢幕座標」建立 世界座標→螢幕座標 對照（15 個格子中心做雙線性內外插），
   * 再依 pose 計算：縮放（距離比）、平移（target 置於畫面錨點）、傾角（仰角差）、偏航（水平朝向差）。
   * 變換套在 .cam-rig（平面層）上，所以不會受場景內部透視深度影響，close-up 也不會偏移。 */
  const O = CD.POSES.overview;
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const elevOf = p => Math.atan2(p.position[1] - p.target[1], Math.hypot(p.position[0] - p.target[0], p.position[2] - p.target[2]));
  const yawOf = p => Math.atan2(p.target[0] - p.position[0], p.position[2] - p.target[2]); // 朝 -z 為 0
  const D0 = dist(O.position, O.target), ELEV0 = elevOf(O);
  const PITCH_K = 0.4, YAW_K = 0.5;
  let grid = null, unitPx = 90, doorPt = [0, 0];
  const ease3 = t => t * t * (3 - 2 * t);
  function calibrate() {
    const prev = rig.style.transform; rig.style.transform = 'none';
    const h = host.getBoundingClientRect();
    if (!h.width) { rig.style.transform = prev; grid = null; return; }   // 場景還在隱藏狀態（尚未開始遊戲）
    grid = Array.from({ length: L.ROWS }, () => Array(L.COLS));
    tileEls.forEach((el, i) => { const g = L.tileGrid(i + 1), r = el.getBoundingClientRect(); grid[g.row][g.col] = [r.left - h.left + r.width / 2, r.top - h.top + r.height / 2]; });
    unitPx = (grid[0][L.COLS - 1][0] - grid[0][0][0]) / (L.COLS - 1) / 1; unitPx /= L.TILE_SIZE;
    const d = document.getElementById('kitchen-door').getBoundingClientRect(); doorPt = [d.left - h.left + d.width / 2, d.top - h.top + d.height * 0.45];
    rig.style.transform = prev;
  }
  function groundToScreen(x, z) {
    const cf = x / L.TILE_SIZE + (L.COLS - 1) / 2, rf = z / L.TILE_SIZE + (L.ROWS - 1) / 2;
    const c = Math.max(0, Math.min(L.COLS - 1, cf)), r = Math.max(0, Math.min(L.ROWS - 1, rf));
    const c0 = Math.min(L.COLS - 2, Math.floor(c)), r0 = Math.min(L.ROWS - 2, Math.floor(r)), fc = c - c0, fr = r - r0;
    const P = (rr, cc) => grid[rr][cc];
    const pt = [0, 1].map(k => (1 - fr) * ((1 - fc) * P(r0, c0)[k] + fc * P(r0, c0 + 1)[k]) + fr * ((1 - fc) * P(r0 + 1, c0)[k] + fc * P(r0 + 1, c0 + 1)[k]));
    const gx = [(P(r0, c0 + 1)[0] - P(r0, c0)[0]), (P(r0, c0 + 1)[1] - P(r0, c0)[1])], gz = [(P(r0 + 1, c0)[0] - P(r0, c0)[0]), (P(r0 + 1, c0)[1] - P(r0, c0)[1])];
    return [pt[0] + gx[0] * (cf - c) + gz[0] * (rf - r), pt[1] + gx[1] * (cf - c) + gz[1] * (rf - r)];
  }
  function worldToScreen(p) {
    const g = groundToScreen(p[0], p[2]), f = [g[0], g[1] - p[1] * unitPx * 0.9];
    const T = CD.POSES.door.target, w = Math.max(0, Math.min(1, 1 - dist(p, T) / 3.2));   // 靠近門口機位時改以實際門的位置為準
    const k = ease3(w); return [f[0] * (1 - k) + doorPt[0] * k, f[1] * (1 - k) + doorPt[1] * k];
  }
  let lastPose = O;
  function applyPose(pose) {
    lastPose = pose; if (!grid) calibrate(); if (!grid) return;
    const W = host.clientWidth, H = host.clientHeight;
    const F0 = worldToScreen(O.target), F = worldToScreen(pose.target);
    const zoom = D0 / dist(pose.position, pose.target);
    const amt = ease3(Math.max(0, Math.min(1, (zoom - 1) / 1.6)));          // 越近越把目標拉到畫面中央
    const S = [F0[0] + (W * 0.5 - F0[0]) * amt, F0[1] + (H * 0.56 - F0[1]) * amt];
    const rx = (ELEV0 - elevOf(pose)) * 180 / Math.PI * PITCH_K, ry = -yawOf(pose) * 180 / Math.PI * YAW_K;
    rig.style.transform = `translate3d(${S[0].toFixed(2)}px,${S[1].toFixed(2)}px,0) scale(${zoom.toFixed(4)}) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) translate3d(${(-F[0]).toFixed(2)}px,${(-F[1]).toFixed(2)}px,0)`;
    host.style.perspectiveOrigin = `${S[0].toFixed(1)}px ${S[1].toFixed(1)}px`;
    world.dataset.zoom = zoom.toFixed(3);
  }
  const relayout = () => { grid = null; applyPose(director.pose); };
  const director = new CD.Director({ apply: applyPose, settle: () => {
    // 轉場結束：先換成 will-change 再移除，促使瀏覽器以最終縮放比例重新光柵化（避免特寫變模糊）
    rig.style.willChange = 'transform'; requestAnimationFrame(() => requestAnimationFrame(() => { rig.style.willChange = ''; }));
  } });
  window.addEventListener('resize', relayout);
  if (window.ResizeObserver) new ResizeObserver(() => relayout()).observe(host);   // 場景從隱藏變為顯示、或視窗縮放時重新校準
  const BADGES = { overview: '俯視總覽', action: '玩家特寫', door: '廚房門口' };
  const cam = {
    async overview() { badge.textContent = BADGES.overview; await director.overview(); },
    async action(i) { const w = catWorld(i); badge.textContent = BADGES.action; spotlight(i); await director.action(w.x, w.z); },
    async door() { badge.textContent = BADGES.door; await director.door(); },
  };

  /* ---------- 狀態同步 ---------- */
  function updateState(state) {
    if (!state?.players) return; latestState = state;
    tileEls.forEach(t => t.classList.remove('has-cat'));
    catEls.forEach((el, i) => {
      const p = state.players[i];
      el.style.display = p ? '' : 'none';
      if (!p) return;
      if (!el._busyMove) { const s = getTileSlotPosition(p.pos, i, state.players); placeAtWorld(el, s.x, s.z); el.style.zIndex = String(10 + Math.round(s.z * 10)); }
      tileEls[Math.max(1, Math.min(15, p.pos || 1)) - 1].classList.add('has-cat');
      tags[i].textContent = p.name || catTypes[i][0];
      el.classList.toggle('is-active', i === (state.current_index || 0) && !state.game_over);
      if (!el._locked) setMood(i, p.finished ? 'smug' : 'hungry');
    });
    world.classList.add('scene-live');
    if (!director._job) spotlight(state.current_index || 0);
  }
  function spotlight(i) {
    const el = catEls[i]; if (!el) return;
    const r = el.getBoundingClientRect(), h = host.getBoundingClientRect();
    spot.style.setProperty('--spot-x', ((r.left + r.width / 2 - h.left) / h.width * 100).toFixed(1) + '%');
    spot.style.setProperty('--spot-y', ((r.top + r.height * .6 - h.top) / h.height * 100).toFixed(1) + '%');
  }

  /* ---------- 特效 ---------- */
  const rectIn = el => { const r = el.getBoundingClientRect(), h = host.getBoundingClientRect(); return { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height }; };
  function confetti(el) {
    const r = rectIn(el), colors = ['#ff6b6b', '#ffd23f', '#4ecdc4', '#ff9ff3', '#74b9ff', '#a3e635'];
    for (let n = 0; n < 34; n++) {
      const p = document.createElement('i'); p.className = 'confetti'; p.style.background = colors[n % colors.length];
      p.style.left = (r.x + r.w / 2) + 'px'; p.style.top = (r.y + r.h * .25) + 'px'; fxLayer.appendChild(p);
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, v = 70 + Math.random() * 110;
      p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * v}px,${Math.sin(a) * v - 30}px) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: .55 }, { transform: `translate(${Math.cos(a) * v * 1.15}px,${Math.sin(a) * v + 90}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => p.remove();
    }
  }
  /* 扣分彈窗：離屏 Canvas 繪製圓角紅底白字 → 當作貼圖（CanvasTexture 的 DOM 對應）。
   * 規格：總長 1.2 秒；前 0.2 秒 0.5→1.1→1.0；全程上飄 1.5 單位；最後 0.4 秒淡出後移除；起點在頭頂 +0.8 單位。 */
  function makePopupCanvas(text) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const c = cv.getContext('2d');
    const r = 28, w = 248, h = 88, x = 4, y = 4; c.fillStyle = '#e53935'; c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill();
    c.lineWidth = 4; c.strokeStyle = '#fff3'; c.stroke();
    c.fillStyle = '#fff'; c.font = '900 44px "Noto Sans TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 128, 50);
    return cv;
  }
  function scorePopup(i, lost) {
    const el = catEls[i]; if (!el) return Promise.resolve();
    const r = rectIn(el), unit = r.h / 1.1; // 貓咪高度約 1.1 單位
    const img = document.createElement('img'); img.className = 'score-popup'; img.alt = '';
    img.src = makePopupCanvas(`-${Number(lost) % 1 === 0 ? Number(lost) : Number(lost).toFixed(1).replace(/\.0$/, '')} 分！`).toDataURL('image/png');
    const x0 = r.x + r.w / 2, y0 = r.y - 0.8 * unit; fxLayer.appendChild(img); el._popup = img;
    return new Promise(res => {
      const T = 1200, t0 = performance.now();
      const tick = now => {
        const t = now - t0; if (t >= T) { img.remove(); res(); return; }
        const s = t < 100 ? 0.5 + 0.6 * (t / 100) : t < 200 ? 1.1 - 0.1 * ((t - 100) / 100) : 1;
        const rise = 1.5 * unit * (t / T), op = t > T - 400 ? 1 - (t - (T - 400)) / 400 : 1;
        img.style.transform = `translate(${x0 - 64}px,${y0 - rise}px) scale(${s})`; img.style.opacity = op; requestAnimationFrame(tick);
      }; requestAnimationFrame(tick);
    });
  }
  function rain(el, ms = 1900) {
    const r = rectIn(el), c = document.createElement('div'); c.className = 'rain-cloud';
    c.style.left = (r.x + r.w / 2) + 'px'; c.style.top = (r.y - r.h * .55) + 'px';
    c.innerHTML = '<b>☁️</b>' + Array.from({ length: 9 }, (_, k) => `<i style="left:${14 + k * 9}px;animation-delay:${(k % 4) * .12}s"></i>`).join('');
    fxLayer.appendChild(c); setTimeout(() => c.remove(), ms);
  }
  const alarmOn = on => { host.classList.toggle('alarm-on', on); };

  /* ---------- 演出 ---------- */
  const lockCat = (i, on) => { if (catEls[i]) catEls[i]._locked = on; };
  async function bounce(i, cls, ms) { const el = catEls[i]; if (!el) return; el.classList.add(cls); await delay(ms); el.classList.remove(cls); }

  async function playStart(state) {
    updateState(state);
    state.players.forEach((_, i) => { const el = catEls[i]; el.classList.add('offstage'); placeAtDoor(el); setMood(i, 'scared'); });
    await cam.door();
    for (let i = 0; i < state.players.length; i++) {
      const el = catEls[i]; el._busyMove = true; el.classList.remove('offstage'); el.classList.add('sneaking');
      await delay(60); const s = getTileSlotPosition(1, i, state.players); el.classList.add('slow-walk'); placeAtWorld(el, s.x, s.z);
      await delay(i === state.players.length - 1 ? 1000 : 520);
    }
    await delay(350);
    catEls.forEach((el, i) => { el.classList.remove('sneaking', 'slow-walk'); el._busyMove = false; setMood(i, 'hungry'); });
    updateState(state); await cam.overview();
  }
  async function playMove(i, from, to, steps, state) {
    const el = catEls[i]; if (!el) return;
    await cam.action(i);                                         // 放大該玩家
    el._busyMove = true; lockCat(i, true); setMood(i, 'hungry');
    const s = getTileSlotPosition(to, i, state.players);
    const cls = steps >= 3 ? 'pouncing' : steps === 2 ? 'striding' : 'jumping';
    const ms = steps >= 3 ? 800 : steps === 2 ? 700 : 480;
    el.style.setProperty('--move-ms', ms + 'ms'); el.classList.add(cls, 'moving');
    placeAtWorld(el, s.x, s.z); updateState({ ...state, current_index: state.current_index });
    const follow = director.action(s.x, s.z);                    // 鏡頭同步跟拍到新位置
    await Promise.all([delay(ms), follow]);
    el.classList.remove(cls, 'moving'); el._busyMove = false; lockCat(i, false);
    updateState(state); spotlight(i);
  }
  async function playTake(i) {
    const el = catEls[i]; if (!el) return;
    await cam.action(i); lockCat(i, true); setMood(i, 'smug'); confetti(el);
    setTimeout(() => confetti(el), 450);                      // 第二波彩帶
    await bounce(i, 'celebrating', 900); await delay(550); lockCat(i, false);   // 等彩帶落完再解鎖
    if (latestState) updateState(latestState);
  }
  async function playAlarmIntro() { alarmOn(true); await cam.overview(); await delay(700); }
  async function showBoss(mood) { boss.classList.add('on'); setBoss(mood); }
  async function bossLook() { boss.classList.add('look'); await delay(1000); boss.classList.remove('look'); }
  /* 完整警報結算：躲藏者先躲進紙箱 → 店長從門口衝出並左顧右盼 → 依玩家順序逐一追打（間隔 0.8 秒） */
  async function playAlarmResolution(hiders, victims, state) {
    alarmOn(true);
    if (hiders.length) {
      await cam.overview();
      hiders.forEach(i => { lockCat(i, true); setMood(i, 'scared'); catEls[i].classList.add('hiding'); });
      await delay(900);
    }
    await cam.door();
    boss.style.transition = 'none'; placeAtDoor(boss); void boss.offsetWidth; boss.style.transition = '';
    await showBoss('angry'); boss.classList.add('rush');
    await Promise.all([bossLook(), delay(900)]);
    for (let n = 0; n < victims.length; n++) {
      const v = victims[n], el = catEls[v.playerIndex]; if (!el) continue;
      await cam.action(v.playerIndex);
      const w = catWorld(v.playerIndex); const dx = w.x + 0.9, dz = w.z + 0.15;
      placeAtWorld(boss, dx, dz); boss.classList.add('chasing'); await delay(750);
      boss.classList.remove('chasing'); boss.classList.add('spank'); lockCat(v.playerIndex, true); setMood(v.playerIndex, 'sad'); el.classList.add('caught');
      const pop = scorePopup(v.playerIndex, v.lost); platePenalty(v.playerIndex);
      await delay(450); boss.classList.remove('spank'); el.classList.remove('caught'); el.classList.add('crying');
      await pop; el.classList.remove('crying'); lockCat(v.playerIndex, false);
      if (n < victims.length - 1) await delay(800);
    }
    await cam.door(); placeAtDoor(boss); await delay(750); boss.classList.remove('on', 'rush'); setBoss('calm');
    hiders.forEach(i => { catEls[i].classList.remove('hiding'); lockCat(i, false); });
    alarmOn(false); if (latestState) updateState(latestState);
  }
  function platePenalty(i) {
    const plate = document.querySelectorAll('#plates-area .plate')[i]; if (!plate) return;
    plate.classList.remove('hit'); void plate.offsetWidth; plate.classList.add('hit'); setTimeout(() => plate.classList.remove('hit'), 1600);
  }
  async function playBoxSearch(i) {
    const el = catEls[i]; if (!el) return;
    const pos = (latestState && latestState.players[i].pos) || 1, tile = tileEls[pos - 1];
    await cam.action(i); lockCat(i, true); setMood(i, 'hungry');
    tile.classList.add('box-open'); el.classList.add('rummaging'); await delay(900);       // 翻找
    const w = catWorld(i); const mouse = document.createElement('span'); mouse.className = 'mouse-run'; mouse.textContent = '🐭'; actors.appendChild(mouse);
    placeAtWorld(mouse, w.x, w.z); mouse.style.transition = 'none'; void mouse.offsetWidth; mouse.style.transition = ''; placeAtWorld(mouse, w.x + 7, w.z + 1.2);
    el.classList.remove('rummaging'); setMood(i, 'disappointed'); rain(el); tile.classList.add('box-thrown');
    await delay(1300); mouse.remove(); tile.classList.remove('box-open', 'box-thrown'); lockCat(i, false); setMood(i, 'hungry');
  }
  async function playFinish() {
    alarmOn(false); await cam.door();
    const ps = players();
    for (let i = 0; i < ps.length; i++) { lockCat(i, true); setMood(i, 'smug'); catEls[i].classList.add('full'); }
    await delay(700);
    for (let i = 0; i < ps.length; i++) {
      const el = catEls[i]; el._busyMove = true; el.classList.add('striding', 'moving', 'exiting'); el.style.setProperty('--move-ms', '1100ms');
      placeAtWorld(el, L.DOOR.x + 0.6, L.DOOR.z + 0.5); await delay(450);
    }
    await delay(900);
    ps.forEach((_, i) => { catEls[i].classList.remove('striding', 'moving'); catEls[i].classList.add('offstage'); });
  }

  /* 其餘 API 與原版相容 */
  const clearOffstage = () => catEls.forEach((el, i) => { el.classList.remove('offstage', 'exiting', 'full'); el._busyMove = false; el._locked = false; });
  window.TreatHeist3D = {
    updateState: s => { if (s && !s.game_over) clearOffstage(); updateState(s); },
    getTileSlotPosition, playStart, playMove, playTake, playAlarmIntro, playAlarmResolution, playBoxSearch, playFinish,
    cameraOverview: () => cam.overview(), cameraAction: i => cam.action(i), cameraDoor: () => cam.door(),
    camera: director, TILE_SIZE: L.TILE_SIZE, scorePopup,   // scorePopup 供測試直接呼叫
    /* 相容舊介面 */
    async playHide(i) { await this.playAlarmResolution([i], [], latestState); },
    async playManagerAttack(i, lost) { await this.playAlarmResolution([], [{ playerIndex: i, lost }], latestState); },
    async playPenaltyBatch(items) { await this.playAlarmResolution([], items, latestState); },
  };
  relayout();
  if (window.treatHeistState) updateState(window.treatHeistState);
})();
