/* 棋盤座標與同格站位（純函式，可在瀏覽器與 Node 測試中共用）。
 * 世界座標：備料桌中心 (0,0,0)、桌面 y=0、單格 2.2 × 2.2。
 * 15 格為 5 欄 × 3 列蛇行：第 1~5 格由左到右、第 6~10 格由右到左、第 11~15 格由左到右。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TreatLayout = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const TILE_SIZE = 2.2, COLS = 5, ROWS = 3, FINISH = 15;
  const DOOR = { x: -6, y: 0, z: -6 };

  function clampTile(i) { return Math.max(1, Math.min(FINISH, Math.round(Number(i)) || 1)); }

  function tileGrid(tileIndex) {
    const idx = clampTile(tileIndex) - 1;
    const row = Math.floor(idx / COLS);
    const col = row % 2 === 0 ? idx % COLS : COLS - 1 - (idx % COLS);
    return { col, row };
  }

  /* 格子中心的世界座標。列 0 在後方（z 為負），列 2 在前方。 */
  function tileWorld(tileIndex) {
    const { col, row } = tileGrid(tileIndex);
    return { x: (col - (COLS - 1) / 2) * TILE_SIZE, y: 0, z: (row - (ROWS - 1) / 2) * TILE_SIZE };
  }

  /* 同格站位偏移（單位：世界座標）。2～4 隻貓同格時各占不同位置。 */
  const SLOT_OFFSETS = {
    1: [[0, 0.1]],
    2: [[-0.5, 0.1], [0.5, 0.1]],
    3: [[-0.6, 0.35], [0.6, 0.35], [0, -0.4]],
    4: [[-0.6, 0.4], [0.6, 0.4], [-0.6, -0.35], [0.6, -0.35]],
  };

  /* getTileSlotPosition(tileIndex, playerIndex, players)
   * 以「目前站在該格的玩家 ＋ 正要走到該格的 playerIndex」決定站位順序（依玩家編號）。 */
  function getTileSlotPosition(tileIndex, playerIndex, players) {
    const tile = clampTile(tileIndex);
    const ids = [];
    (players || []).forEach((p, i) => { if (clampTile(p && p.pos) === tile) ids.push(i); });
    if (playerIndex != null && !ids.includes(playerIndex)) ids.push(playerIndex);
    ids.sort((a, b) => a - b);
    const count = Math.max(1, ids.length);
    const slot = Math.max(0, ids.indexOf(playerIndex));
    const offs = SLOT_OFFSETS[Math.min(4, count)][Math.min(slot, 3)];
    const c = tileWorld(tile);
    return { x: c.x + offs[0], y: 0, z: c.z + offs[1], offsetX: offs[0], offsetZ: offs[1], slot, count, tile };
  }

  /* 世界座標 → 棋盤平面百分比（供 CSS 3D 場景把角色放進與棋盤同一個傾斜平面） */
  function worldToBoardPct(x, z) {
    return { left: ((x / TILE_SIZE) + COLS / 2) / COLS * 100, top: ((z / TILE_SIZE) + ROWS / 2) / ROWS * 100 };
  }

  return { TILE_SIZE, COLS, ROWS, FINISH, DOOR, clampTile, tileGrid, tileWorld, getTileSlotPosition, worldToBoardPct };
});
