// 執行：node --test tests/test_camera_layout.js
const test = require('node:test');
const assert = require('node:assert/strict');
const CD = require('../static/camera-director.js');
const L = require('../static/layout.js');

function fakeClock() {
  let t = 0, queue = [];
  return {
    now: () => t, raf: fn => queue.push(fn),
    advance(ms) { t += ms; const q = queue; queue = []; q.forEach(f => f()); },
    run(ms, step = 16) { for (let e = 0; e < ms; e += step) this.advance(step); this.advance(step); },
  };
}
const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test('三組機位數值符合規格', () => {
  assert.deepEqual(CD.POSES.overview, { position: [0, 14, 12], target: [0, 0, 1], fov: 45 });
  assert.deepEqual(CD.POSES.door, { position: [-1.5, 4.0, 1.5], target: [-5.5, 1.5, -5.5], fov: 45 });
  assert.deepEqual(CD.actionPose(2, -1.5), { position: [2, 4.5, 4.0], target: [2, 1.0, -1.5], fov: 45 });
});

test('轉場時間固定夾在 0.6~0.8 秒', () => {
  assert.equal(CD.clampDuration(0.1), 0.6);
  assert.equal(CD.clampDuration(5), 0.8);
  assert.equal(CD.clampDuration(0.7), 0.7);
  assert.equal(CD.clampDuration(undefined), 0.7);
});

test('實際轉場耗時落在 0.6~0.8 秒，且最終精準到達目標機位', async () => {
  const clk = fakeClock(); const frames = [];
  const d = new CD.Director({ apply: p => frames.push(JSON.parse(JSON.stringify(p))), now: clk.now, raf: clk.raf });
  frames.length = 0;
  const done = d.door(5);               // 要求 5 秒，仍須被夾到 0.8 秒
  let finished = false; done.then(() => { finished = true; });
  clk.advance(0); clk.advance(790); await Promise.resolve();
  assert.equal(finished, false, '0.79 秒時尚未結束');
  clk.advance(20); await done;
  assert.equal(finished, true);
  const last = frames[frames.length - 1];
  assert.deepEqual(last.position, CD.POSES.door.position);
  assert.deepEqual(last.target, CD.POSES.door.target);
});

test('camera.position 與 controls.target 以同一進度同步插值（每一影格）', () => {
  const clk = fakeClock(); const frames = [];
  const d = new CD.Director({ apply: p => frames.push(JSON.parse(JSON.stringify(p))), now: clk.now, raf: clk.raf });
  frames.length = 0;
  const from = CD.POSES.overview, to = CD.actionPose(-4.4, -2.2);
  d.action(-4.4, -2.2, 0.7); clk.run(800);
  assert.ok(frames.length > 10);
  for (const f of frames) {
    const kp = (f.position[1] - from.position[1]) / (to.position[1] - from.position[1]); // 以 y 軸取 position 進度
    const kt = (f.target[1] - from.target[1]) / (to.target[1] - from.target[1]);          // 以 y 軸取 target 進度
    const kx = (f.position[0] - from.position[0]) / (to.position[0] - from.position[0]);
    const kz = (f.target[2] - from.target[2]) / (to.target[2] - from.target[2]);
    assert.ok(near(kp, kt, 1e-9) && near(kp, kx, 1e-9) && near(kp, kz, 1e-9), `影格進度不同步 ${kp} ${kt} ${kx} ${kz}`);
  }
  assert.deepEqual(d.controls.target, d.target);       // controls.target 與 camera 目標同步
});

test('緩動曲線：非線性、起訖為 0 與 1、單調遞增', () => {
  assert.equal(CD.easeInOutCubic(0), 0); assert.equal(CD.easeInOutCubic(1), 1);
  assert.ok(CD.easeInOutCubic(0.25) < 0.25 && CD.easeInOutCubic(0.75) > 0.75);
  let prev = -1; for (let i = 0; i <= 100; i++) { const v = CD.easeInOutCubic(i / 100); assert.ok(v >= prev); prev = v; }
});

test('轉場中途被新轉場取代：從目前位置接續、不跳變，舊 Promise 會 resolve', async () => {
  const clk = fakeClock(); const frames = [];
  const d = new CD.Director({ apply: p => frames.push(JSON.parse(JSON.stringify(p))), now: clk.now, raf: clk.raf });
  const first = d.door(0.7); clk.run(300);
  const mid = JSON.parse(JSON.stringify(d.pose));
  const second = d.overview(0.7); clk.advance(0); clk.advance(1);
  await first;                                              // 被取代的轉場已結束
  const afterSwitch = d.pose;
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(afterSwitch.position[i] - mid.position[i]) < 0.6, '切換瞬間不應大幅跳動');
  clk.run(900); await second;
  assert.deepEqual(d.pose.position, CD.POSES.overview.position);
});

test('棋盤為蛇行 5×3：第 6 格在第 5 格下方、第 10 格在最左', () => {
  assert.deepEqual(L.tileGrid(1), { col: 0, row: 0 });
  assert.deepEqual(L.tileGrid(5), { col: 4, row: 0 });
  assert.deepEqual(L.tileGrid(6), { col: 4, row: 1 });
  assert.deepEqual(L.tileGrid(10), { col: 0, row: 1 });
  assert.deepEqual(L.tileGrid(11), { col: 0, row: 2 });
  assert.deepEqual(L.tileGrid(15), { col: 4, row: 2 });
  assert.equal(L.TILE_SIZE, 2.2);
  const t1 = L.tileWorld(1), t2 = L.tileWorld(2);
  assert.ok(near(t2.x - t1.x, 2.2));
});

test('getTileSlotPosition：同格 2~4 隻貓不重疊、且不使用格子中心點', () => {
  for (const n of [2, 3, 4]) {
    const players = Array.from({ length: n }, () => ({ pos: 8 }));
    const c = L.tileWorld(8);
    const slots = players.map((_, i) => L.getTileSlotPosition(8, i, players));
    for (const s of slots) assert.ok(!(near(s.x, c.x) && near(s.z, c.z)), `${n} 隻貓時不應共用格子中心`);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const dd = Math.hypot(slots[i].x - slots[j].x, slots[i].z - slots[j].z);
      assert.ok(dd >= 0.7, `玩家 ${i}、${j} 距離過近 ${dd}`);
    }
    for (const s of slots) { assert.ok(Math.abs(s.x - c.x) <= 1.1 && Math.abs(s.z - c.z) <= 1.1, '站位仍須在格子內'); assert.equal(s.count, n); }
  }
});

test('getTileSlotPosition：貓咪走向目標格時，把「正要到達的玩家」也算進同格人數', () => {
  const players = [{ pos: 4 }, { pos: 2 }, { pos: 9 }];
  const s = L.getTileSlotPosition(4, 1, players);       // 玩家 1 要走到第 4 格，那裡已有玩家 0
  assert.equal(s.count, 2);
  const after = players.map((p, i) => (i === 1 ? { pos: 4 } : p));      // 移動完成後的狀態
  const a = L.getTileSlotPosition(4, 0, after), b = L.getTileSlotPosition(4, 1, after);
  assert.ok(Math.hypot(b.x - a.x, b.z - a.z) >= 0.9);
  assert.ok(near(s.x, b.x) && near(s.z, b.z), '移動中與移動後的目標站位一致');
  const solo = L.getTileSlotPosition(9, 2, players);
  assert.equal(solo.count, 1);
});

test('worldToBoardPct：棋盤中心對應 50%/50%', () => {
  const p = L.worldToBoardPct(0, 0); assert.ok(near(p.left, 50) && near(p.top, 50));
});
