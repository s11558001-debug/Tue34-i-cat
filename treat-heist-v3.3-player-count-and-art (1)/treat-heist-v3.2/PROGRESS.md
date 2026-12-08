# 偷點心大作戰 — 開發進度

## 本階段

**階段三：V3.0 動畫及互動演出**

本階段以 V2.0 專案為基礎，只擴充前端角色動畫、Canvas 表情及遊戲事件演出。原有 Flask 後端、JSON API、遊戲規則、3D 場景與角色模型均予以保留；未開始第四階段的鏡頭運鏡與品質改善。

## 本階段完成的功能

- [x] 開場躡手躡腳演出：三隻貓咪依序從廚房門附近走到起點，並切換害怕／飢餓表情。
- [x] 角色移動動畫：擲出 1 點輕跳、2 點連續跨步、3 點飛撲；前爪會隨動作張開，移動期間鎖定擲骰按鈕。
- [x] Canvas 2D 表情即時重繪：待機渴望、得意、害怕、難過流淚及店長生氣等狀態，透過更新 CanvasTexture 切換。
- [x] 偷取甜點演出：貓咪開心跳躍並噴出彩帶／彩色紙片；動畫完成後同步更新 3D 點心盤。
- [x] 躲藏卡演出：貓咪害怕發抖並縮進臨時紙箱，完成後恢復正常站姿。
- [x] 破紙箱演出：貓咪翻找紙箱、紙箱蓋翻動、老鼠快速逃跑，並出現失望烏雲及雨滴。
- [x] 警報演出：警報燈旋轉、紅色警示光與介面紅光脈動；海盜店長從廚房門附近衝出並左右巡視。
- [x] 店長追打演出：未使用躲藏卡的玩家會被店長追上，貓咪受擊彈跳並切換流淚表情。
- [x] 扣分標籤：以離屏 Canvas 繪製紅底白字標籤，轉為 CanvasTexture Sprite；標籤彈出、向上漂移 1.5 單位，最後 0.4 秒淡出，總長約 1.2 秒。
- [x] 多位玩家自動扣分時，依玩家順序逐一播放追打演出，兩次演出間隔 0.8 秒。
- [x] 點心盤扣分回饋：依剩餘分數比例縮小盤中甜點，並產生上升煙霧。
- [x] 結尾離場演出：三隻貓咪從終點往廚房門方向移動，完成飽腹滿足的離場動作。
- [x] 所有動畫透過 Promise 等待完成後才更新回合畫面，避免玩家在角色演出期間重複操作。
- [x] 保留原有 2D 棋盤備援及 V1.0/V2.0 遊戲規則、API 與 3D 場景。

## 修改的檔案

- `static/scene3d.js`：新增角色動作、Canvas 表情重繪、開場／結尾、偷取甜點、躲藏、紙箱、警報、追打、扣分標籤、煙霧與彩帶等程序化演出；沿用既有 Three.js 模型及 `getTileSlotPosition`。
- `static/game.js`：在擲骰、甜點選擇、躲藏卡決策及新遊戲流程呼叫 3D 動畫，動畫期間維持操作鎖定。
- `static/style.css`：新增警報期間 3D 視窗紅光脈動樣式。
- `README.md`：更新 V3.0 功能、執行及測試說明。
- `PROGRESS.md`：更新本階段完成內容、測試結果與下一階段建議。

未修改 `app.py`、`game_logic.py`、`requirements.txt`、`templates/index.html` 及 `tests/test_game.py`。本階段不需要變更後端規則或 API。

## 實際測試結果

- `python -m unittest discover -s tests -v`：共 12 項；7 項遊戲規則測試通過，5 項 Flask API 測試因目前執行環境沒有安裝 Flask 而跳過；測試程序結果為 `OK (skipped=5)`。
- `python -m py_compile app.py game_logic.py tests/test_game.py`：通過。
- `node --check static/game.js`：通過。
- `node --check static/scene3d.js`：通過。
- 已嘗試使用系統 Chromium 與 Playwright 開啟本機 3D 測試頁，但瀏覽器導覽被執行環境政策阻擋，回傳 `net::ERR_BLOCKED_BY_ADMINISTRATOR`；因此未完成瀏覽器端實際 WebGL 渲染、CDN 載入與動畫視覺驗證。
- 因 Flask 未安裝，未啟動 Flask 伺服器，亦未完成 API 端到端測試、Gunicorn 啟動或 Render 部署測試。

以上僅列出實際執行的測試，不將未執行或遭環境阻擋的項目標示為通過。

## 尚未完成的功能

- Overview、Action Follow、Door Event 三組攝影機機位與 camera.position／target 同步插值。
- 0.6–0.8 秒平滑鏡頭縮放、玩家行動特寫、警報門口特寫及結尾離場運鏡。
- 角色與道具動畫的更細緻骨架／物理效果、不同動作的音效與效能調校。
- Chrome 實際 WebGL 渲染與完整遊戲流程端到端測試（目前受執行環境限制，需在使用者 Windows/Chrome 環境驗證）。
- 跨裝置多人房間與資料庫持久化；目前仍沿用 Flask session 單瀏覽器單局模式。

## 下一階段建議

**階段四：運鏡與品質改善。** 沿用目前場景與 V3.0 動畫，實作 Overview、Action Follow、Door Event 三組機位；使用緩動補間同步更新 camera.position 與控制器 target，將每次轉場控制在 0.6–0.8 秒，並檢查鏡頭構圖、穿模、場景效能與不同螢幕尺寸。完成後再於 Windows Chrome 實際驗收完整遊戲流程。

## 階段狀態

**V3.0 動畫及互動演出階段已完成程式修改與可執行的靜態測試。** 本階段到此停止，不自動進入第四階段，等待使用者指示。

---

## 2026-12-08：3D 完全未載入問題修正

### 找到的原因

- `static/scene3d.js` 的第一行直接從 `https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js` 匯入 Three.js。
- 瀏覽器無法連到該 CDN 時，ES Module 在初始化前就會失敗，後續場景建立程式完全不會執行。
- 原本頁面沒有獨立的本機場景備援，因此只會留下空的 3D 容器／2D 畫面。
- 本次執行環境實測 CDN DNS 解析失敗（`curl: (6) Could not resolve host: cdn.jsdelivr.net`）。

### 本次修改

- 新增 `static/scene3d-fallback.js`：不依賴 Three.js、CDN 或 WebGL，直接在本機建立 CSS 3D 廚房、立體備料桌、15 格立體棋盤、三隻貓咪模型、店長模型及甜點道具。
- 備援場景提供 `window.TreatHeist3D` 相容介面，接收遊戲狀態並播放移動、跳躍、躲藏、警報、扣分及結尾演出，避免原本遊戲程式因 3D 模組載入失敗而中斷。
- `templates/index.html` 先載入本機備援，再載入原 Three.js 模組；原模組載入成功時使用原 WebGL 場景，載入失敗時保留本機 CSS 3D 場景。
- `static/style.css` 新增本機 CSS 3D 場景、15 格棋盤、立體道具與角色動態樣式，並在外部模組失敗時顯示備援提示。

### 本次實際測試

- `node --check static/scene3d-fallback.js`：通過。
- `node --check static/game.js`：通過。
- `node --check static/scene3d.js`：通過（僅檢查語法，不代表 CDN 可載入）。
- `python -m py_compile app.py game_logic.py tests/test_game.py`：通過。
- `python -m unittest discover -s tests -v`：12 項中 7 項規則測試通過；5 項 Flask API 測試因環境未安裝 Flask 而跳過。
- CDN 連線測試：失敗，DNS 無法解析 jsDelivr；這也驗證了原版 3D 完全沒有載入的主要風險。
- Chromium 本機畫面截圖測試在執行環境逾時，故不宣稱已完成瀏覽器視覺驗收。仍需在使用者 Windows Chrome 開啟專案確認畫面。

### 尚待驗收

- Windows Chrome 的 CSS 3D 備援場景實際顯示與互動。
- 能連上 jsDelivr 時，原 Three.js WebGL 場景是否正常啟動。
- Flask API 與完整遊戲端到端測試（目前環境未安裝 Flask）。


## V3.2 緊急修正：3D 主畫面載入與棋盤重做

依使用者實際截圖，確認舊版畫面中央仍停留在載入文字，且真正顯示的是下方 HTML 平面棋盤。V3.2 將修正方向改為「本機 3D 場景優先」，不再讓遊戲畫面依賴 jsDelivr Three.js 模組成功載入。

- [x] `scene3d-fallback.js` 改為頁面預設場景，啟動時立即建立廚房、桌面、3D 透視棋盤、三隻角色與店長。
- [x] `index.html` 移除預設的外部 Three.js module 載入，避免 CDN / WebGL 錯誤阻斷主要畫面。
- [x] 隱藏舊的 2D HTML 棋盤與裝飾性平面廚房背景，避免使用者看到舊地圖。
- [x] 擴大桌面與 15 格棋盤，增加透視角度、厚度陰影、立體角色尺寸。
- [x] 保留遊戲規則、Flask API、操作流程及 CSS 3D 動畫介面。

### V3.2 測試紀錄

- `node --check static/game.js`：通過。
- `node --check static/scene3d-fallback.js`：通過。
- `python -m py_compile app.py game_logic.py tests/test_game.py`：通過。
- `python -m unittest discover -s tests -v`：7 項遊戲規則測試通過；5 項 Flask API 測試因環境未安裝 Flask 而跳過（`OK (skipped=5)`）。
- 本環境未宣稱已完成 Windows Chrome 實機畫面驗收。


## 2026-12-08：玩家人數與貓咪／點心圖像調整

### 本次修改
- [x] 進入頁新增玩家人數選擇，可選 2、3 或 4 人；名稱欄位會依人數即時增減。
- [x] 後端 `new-game` API 改為接受 2～4 位玩家，拒絕少於 2 位或多於 4 位玩家，名稱仍須非空且不可重複。
- [x] 新增第四種奶油貓角色配色與圖像，原有橘貓、虎斑貓、三花貓也各自保留不同外觀；3D 備援場景可依實際玩家數顯示角色。
- [x] 小魚乾固定使用 🐟、鯛魚燒改用 🥮、巧克力使用 🍫；2D 地圖格、3D 地圖格、玩家甜點欄及點心盤統一依甜點名稱顯示圖示。
- [x] 玩家資訊卡改為自動適應 2～4 人版面。
- [x] 更新測試，涵蓋 2／3／4 人角色配置及 API 人數驗證。

### 測試狀態
- `python -m unittest discover -s tests -v`：14 項測試中 8 項遊戲規則測試通過，6 項 Flask API 測試因執行環境未安裝 Flask 而跳過（`OK (skipped=6)`）。
- `python -m py_compile app.py game_logic.py tests/test_game.py`：通過。
- `node --check static/game.js`：通過。
- `node --check static/scene3d-fallback.js`：通過。
- Flask API 測試因執行環境沒有 Flask 而跳過；嘗試安裝 Flask 時，套件索引 DNS 無法解析，因此無法在此環境補跑 API 測試。
- 尚未完成 Windows Chrome 畫面驗收。
- 尚未完成 Windows Chrome 實機畫面驗收。
