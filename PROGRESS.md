# 偷點心大作戰 — 開發進度

## 本階段

**階段二：V2.0 3D 場景及角色**

## 本階段完成的功能

- [x] 保留 V1.0 Flask `app`、JSON API、遊戲規則、回合流程、事件視窗及 2D 備援棋盤。
- [x] 新增 Three.js 3D 廚房場景：備料桌、牆面、冰箱、烤箱／爐台、層架、廚房門及暖色燈光。
- [x] 建立 15 格蛇行 3D 棋盤，格子具備起點、終點、警報、破紙箱，以及巧克力、鯛魚燒、小魚乾的程序化模型。
- [x] 建立橘貓、灰黑虎斑貓、三花貓及灰色海盜店長程序化模型；店長具眼罩、疤痕、圍裙與擀麵杖造型。
- [x] 使用 Canvas 2D 繪製角色臉部貼圖，並套用到 3D 角色頭部。
- [x] 為三位玩家建立專屬 3D 點心盤，每盤預留兩個甜點位置，並依遊戲狀態顯示已取得甜點。
- [x] 實作 `getTileSlotPosition(tileIndex, playerIndex, players)`，同格多位玩家使用分散站位。
- [x] 前端遊戲狀態更新時同步 3D 玩家位置、目前玩家提示與甜點盤內容。
- [x] 保留 WebGL 無法使用時的 V1.0 2D 棋盤備援。
- [x] 更新 README 與本進度紀錄。

## 修改／新增的檔案

- `templates/index.html`：新增 Three.js 場景容器與模組載入，保留原 2D 棋盤備援。
- `static/style.css`：新增 3D 視窗、載入提示與響應式樣式。
- `static/game.js`：將既有遊戲狀態同步給 3D 場景模組。
- `static/scene3d.js`：新增 Three.js 廚房、棋盤、道具、角色、臉部貼圖、點心盤及站位邏輯。
- `README.md`：新增 V2.0 功能與 CDN／備援說明。
- `PROGRESS.md`：更新階段二進度、測試與未完成項目。

未修改 `app.py`、`game_logic.py`、`requirements.txt` 及既有測試檔，因 V2.0 僅擴充前端呈現，後端遊戲規則與 API 不需變動。

## 實際測試結果

- `python -m unittest discover -s tests -v`：12 項測試中 7 項通過、5 項 Flask API 測試因目前執行環境未安裝 Flask 而跳過；整體測試程序正常結束（OK）。
- `python -m py_compile app.py game_logic.py tests/test_game.py`：通過。
- `node --check static/game.js`：通過。
- `node --check static/scene3d.js`：通過（僅完成 JavaScript 語法檢查，不代表瀏覽器 WebGL 渲染已驗證）。
- 瀏覽器 WebGL 實際渲染與互動測試：已嘗試使用 Chromium + Playwright 開啟本機測試頁，但執行環境阻擋瀏覽器連線（`net::ERR_BLOCKED_BY_ADMINISTRATOR`），因此未能檢查實際畫面、WebGL 建模或 CDN 載入；不得視為已通過。

## 尚未完成的功能

- 角色移動、跳躍、飛撲、得意偷點心、躲紙箱、店長追打、老鼠逃竄等動畫（階段三）。
- Canvas 表情依待機、害怕、得意、難過等狀態即時切換與動態淚滴（階段三）。
- 店長衝出廚房門、警報紅光、彩帶、烏雲、扣分標籤 Sprite、盤中甜點縮小／冒煙等事件特效（階段三）。
- Overview、Action Follow、Door Event 三組鏡頭及 0.6–0.8 秒平滑轉場（階段四）。
- 開場躡手躡腳進廚房、結尾飽腹走出廚房門的完整過場（階段三／四）。
- 跨裝置多人房間與資料庫持久化；目前仍沿用 Flask session 單瀏覽器單局模式。

## 下一階段建議

**階段三：動畫及互動演出。** 沿用本階段建立的 3D 場景、貓咪與道具模型，新增角色移動／動作狀態機、Canvas 表情即時重繪、甜點取得、紙箱翻找、警報躲藏與店長追打演出；動畫期間鎖定操作按鈕。此階段完成前不進行第四階段的鏡頭品質改善。

## 階段狀態

V2.0 3D 場景及角色階段完成後停止開發，等待使用者指示，不自動進入階段三。
