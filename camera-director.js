/* 鏡頭導演：Overview / Action Follow / Door Event 三組機位 + 平滑轉場。
 * 與渲染方式無關：每個影格以 apply(pose) 回呼，pose = {position:[x,y,z], target:[x,y,z], fov}。
 * position 與 target 使用「同一個」緩動進度同步插值，轉場時間固定夾在 0.6~0.8 秒。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CameraDirector = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const MIN_DURATION = 0.6, MAX_DURATION = 0.8, DEFAULT_DURATION = 0.7;

  const POSES = {
    overview: { position: [0, 14, 12], target: [0, 0, 1], fov: 45 },
    door: { position: [-1.5, 4.0, 1.5], target: [-5.5, 1.5, -5.5], fov: 45 },
  };
  /* 玩家行動特寫：以貓咪座標 (catX,0,catZ) 為基準。 */
  function actionPose(catX, catZ) {
    return { position: [catX, 4.5, catZ + 5.5], target: [catX, 1.0, catZ], fov: 45 };
  }

  const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const clone = p => ({ position: p.position.slice(), target: p.target.slice(), fov: p.fov });
  const clampDuration = d => Math.min(MAX_DURATION, Math.max(MIN_DURATION, Number(d) || DEFAULT_DURATION));

  class Director {
    /* opts.apply(pose): 每影格套用；opts.now(): 毫秒時間；opts.raf(fn): 排程下一影格 */
    constructor(opts = {}) {
      this.apply = opts.apply || (() => {});
      this.settle = opts.settle || (() => {});   // 轉場結束時呼叫（供渲染端重新光柵化以保持清晰）
      this.now = opts.now || (() => performance.now());
      this.raf = opts.raf || (fn => requestAnimationFrame(fn));
      this.pose = clone(opts.initial || POSES.overview);
      this.controls = { target: this.pose.target };   // 與 OrbitControls.target 對應
      this.current = 'overview';
      this._job = null;
      this.apply(this.pose);
    }
    get position() { return this.pose.position; }
    get target() { return this.pose.target; }

    /* 移到指定機位；回傳在轉場結束時 resolve 的 Promise。中途被新轉場取代時，從目前實際位置接續。 */
    moveTo(name, pose, seconds) {
      const duration = clampDuration(seconds);
      if (this._job) this._job.finish();           // 取代前一個轉場（其 Promise 立刻 resolve）
      const from = clone(this.pose), to = clone(pose);
      this.current = name;
      return new Promise(resolve => {
        const start = this.now();
        const job = { finish: () => { job.done = true; resolve(); } };
        this._job = job;
        const step = () => {
          if (job.done) return;
          const t = Math.min(1, (this.now() - start) / (duration * 1000));
          const k = easeInOutCubic(t);
          this.pose = {
            position: lerp3(from.position, to.position, k),   // 同一個 k：position 與 target 同步
            target: lerp3(from.target, to.target, k),
            fov: lerp(from.fov, to.fov, k),
          };
          this.controls.target = this.pose.target;
          this.apply(this.pose);
          if (t >= 1) { this._job = null; this.settle(this.pose); job.finish(); return; }
          this.raf(step);
        };
        this.raf(step);
      });
    }
    overview(sec) { return this.moveTo('overview', POSES.overview, sec); }
    door(sec) { return this.moveTo('door', POSES.door, sec); }
    action(catX, catZ, sec) { return this.moveTo('action', actionPose(catX, catZ), sec); }
  }

  return { Director, POSES, actionPose, easeInOutCubic, clampDuration, MIN_DURATION, MAX_DURATION, DEFAULT_DURATION };
});
