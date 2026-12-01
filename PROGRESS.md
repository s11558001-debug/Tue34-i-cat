# 偷點心大作戰 — 開發進度

## 本階段

**階段一：V1.0 完整可玩的網頁遊戲**

## 本階段完成的功能

- [x] Flask `app` 主程式與 JSON API。
- [x] 三位玩家建立、名稱驗證及回合輪替。
- [x] 15 格地圖：甜點格、破紙箱、警報格、起點與終點。
- [x] 六面特製骰（1、2、3 各兩面）。
- [x] 拿取卡、躲藏卡、甜點分數與警報減半規則。
- [x] 甜點無限供應；破紙箱無效果。
- [x] 所有玩家抵達終點才結束，並列冠軍判定。
- [x] 2D 暖色卡通網頁介面、玩家資訊、棋盤、點心盤、骰子按鈕、事件選擇視窗與結算畫面。
- [x] README、requirements（包含 gunicorn）與 Render 部署說明。
- [x] 自動化規則與 API 測試。

## 修改／新增的檔案

- `app.py`
- `game_logic.py`
- `templates/index.html`
- `static/style.css`
- `static/game.js`
- `requirements.txt`
- `README.md`
- `tests/test_game.py`
- `PROGRESS.md`

## 實際測試結果

已實際執行以下檢查：

- `python -m unittest discover -s tests -v`：共 12 項，7 項通過、5 項 Flask API 測試因執行環境未安裝 Flask 而跳過；整體測試程序正常結束。
- `python -m py_compile app.py game_logic.py tests/test_game.py`：通過，Python 檔案語法編譯檢查無錯誤。
- `node --check static/game.js`：通過，JavaScript 語法檢查無錯誤。
- 嘗試 `python -m pip install -r requirements.txt`：未能完成，執行環境無法連接套件索引（DNS/network unavailable），因此 Flask 與 Gunicorn 未能在此環境安裝。

**尚未實際驗證：** Flask 伺服器啟動、瀏覽器端到端操作、Chrome 視覺呈現、Gunicorn 啟動及 Render 部署。這些項目不能標示為已通過；請在可安裝依賴的 Windows 或 Render 環境依 README 執行。

## 尚未完成的功能

- Three.js 程序化 3D 廚房、貓咪角色與店長模型。
- Canvas 2D 動態表情貼圖。
- 貓咪移動、偷點心、躲紙箱、被追打、老鼠逃竄等 3D 動畫。
- 盤中甜點 3D 實體化、扣分縮小／冒煙與 CanvasTexture 扣分標籤。
- Overview、Action Follow、Door Event 三組平滑運鏡。
- 3D 燈光、材質、粒子、警報燈與音效。
- 真正的 3D 開場與結尾過場。
- 跨裝置多人房間與資料庫持久化（V1.0 使用瀏覽器 session）。

## 下一階段建議

**階段二：3D 場景及角色。** 在不改變已完成遊戲 API 與規則的前提下，使用 Three.js 建立備料桌、15 格棋盤、冰箱、烤箱、廚房門、三隻貓咪店員及灰貓店長；先完成 3D 靜態場景與角色站位，再進入動畫與運鏡階段。

## 階段狀態

V1.0 實作完成後停止開發，等待使用者指示，不自動進入階段二。
