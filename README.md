# 偷點心大作戰 V2.0

以 Flask + HTML/CSS/JavaScript + Three.js 製作的三人回合制網頁遊戲。V1.0 完成遊戲規則與流程；V2.0 加入程序化 3D 後廚、十五格棋盤、三隻貓咪玩家、海盜店長及 3D 點心盤。角色動作演出與鏡頭轉場留待後續階段。

## 功能

- 固定三位玩家：橘貓、虎斑貓、三花貓，可自訂名稱。
- 15 格地圖：起點、甜點、破紙箱、兩個店長警報格及終點。
- 特製六面骰：1、2、3 各有兩面，等機率擲出。
- 每位玩家 2 張拿取卡、1 張躲藏卡。
- 甜點無限供應；拿取卡用完後不能再拿甜點。
- 警報觸發時，逐位詢問位於 1～8 格且仍有躲藏卡的玩家；不防禦者分數減半。第 9～15 格不受影響。
- 破紙箱不改變分數或卡牌。
- 每位玩家都抵達第 15 格才結束；已抵達者跳過後續回合。
- 最高分獲勝，同分顯示並列冠軍。
- JSON API 與 Flask session 保存目前遊戲狀態。

## Windows 本機啟動

建議使用 Python 3.10 或更新版本。

```powershell
# 進入專案資料夾
cd treat-heist

# 建立虛擬環境
py -m venv .venv
.venv\Scripts\Activate.ps1

# 安裝依賴
python -m pip install -r requirements.txt

# 啟動伺服器
python app.py
```

瀏覽器開啟：<http://127.0.0.1:5000>

如 PowerShell 不允許啟用虛擬環境，可直接執行 `.venv\Scripts\python.exe -m pip install -r requirements.txt`，再以 `.venv\Scripts\python.exe app.py` 啟動。

## 測試

```powershell
python -m unittest discover -s tests -v
```

## JSON API

| 方法 | 路徑 | 用途 |
|---|---|---|
| GET | `/api/state` | 讀取目前遊戲狀態 |
| POST | `/api/new-game` | 建立新遊戲，JSON：`{"names":["橘橘","灰灰","花花"]}` |
| POST | `/api/roll` | 擲骰並移動目前玩家 |
| POST | `/api/dessert` | 回應甜點選擇，JSON：`{"take":true}` |
| POST | `/api/alarm/decision` | 回應躲藏卡選擇，JSON：`{"use_hide":true}` |
| POST | `/api/quit` | 清除目前遊戲 session |

`/api/roll` 回傳的 `state.phase` 可能是 `ready`、`dessert_choice`、`alarm_choice` 或 `finished`。前端依 phase 顯示相應操作。

## Render 部署

1. 將專案推送至 GitHub。
2. 在 Render 建立 **Web Service** 並連結此 Repository。
3. Runtime 選 Python。
4. Build Command：`pip install -r requirements.txt`
5. Start Command：`gunicorn app:app`
6. 在 Environment 新增 `SECRET_KEY`，設定為長且隨機的字串。
7. 部署完成後使用 Render 提供的網址開啟。

本專案使用 Flask 簽章 session cookie 保存單局遊戲狀態，適合單一瀏覽器/單一遊戲房間的 V1.0。若未來需要多人跨裝置連線同一房間、房間代碼或持久化紀錄，建議改用 Redis 或資料庫保存房間狀態。

## 專案結構

```text
treat-heist/
├── app.py                 # Flask app 與 JSON API
├── game_logic.py          # 純遊戲規則、狀態與回合邏輯
├── requirements.txt
├── README.md
├── PROGRESS.md
├── templates/
│   └── index.html         # 遊戲頁面
├── static/
│   ├── style.css          # 暖色卡通介面、3D 視窗與響應式版面
│   ├── game.js            # API 串接、畫面更新、互動流程
│   └── scene3d.js         # Three.js 廚房、棋盤、角色與道具程序化建模
└── tests/
    └── test_game.py       # 規則與 API 自動化測試
```

## 遊戲規則備註

- 玩家踩到甜點格時，前端詢問是否使用拿取卡；甜點為無限供應，不會被其他玩家拿光。
- 警報只對觸發當下位於第 1～8 格的玩家生效。該區玩家若有躲藏卡可選擇防禦；不使用或沒有卡就將目前分數除以二，保留小數。
- 踩到第 15 格後不再觸發該格其他事件，也不再輪到該玩家行動。
- 遊戲直到三位玩家全部抵達終點才結束。這依照本次提供的最新期中報告規則，而非先前版本「拿取卡用完即結束」的規則。

## V2.0：3D 場景及角色

V2.0 在 V1.0 的遊戲流程與 API 上新增 Three.js 程序化 3D 場景，並保留原本的 2D 棋盤作為 WebGL 無法使用時的備援畫面。

- 3D 廚房：暖色磁磚空間、備料桌、冰箱、烤箱／爐台、層架與廚房門。
- 3D 棋盤：十五格蛇行路線，格子依規則呈現小魚乾、鯛魚燒、巧克力、警報燈、破紙箱、起點及終點模型。
- 3D 角色：橘貓、灰黑虎斑貓、白底橘黑三花貓，以及戴眼罩、帶疤痕並穿圍裙的灰色海盜店長。角色以 Three.js 基礎幾何與 Canvas 2D 臉部貼圖程序化建立，不需付費模型或 AI API。
- 3D 點心盤：每位玩家一個盤子，最多顯示兩份已偷取的實體甜點模型。
- 多貓站位：`getTileSlotPosition(tileIndex, playerIndex, players)` 會依同格玩家數量計算錯位座標，避免模型重疊。
- 遊戲狀態同步：前端每次取得 Flask API 狀態後，將玩家位置、目前回合與點心盤同步到 3D 場景；原本遊戲規則與 API 路徑不變。

Three.js 使用瀏覽器端 CDN 載入（`three@0.160.0`），因此首次開啟 3D 場景時需要 Chrome 能連線至 jsDelivr。若瀏覽器不支援 WebGL 或 CDN 無法載入，V1.0 的 2D 棋盤仍保留作為備援。此階段採固定主地圖視角；角色移動動畫、表情即時切換、店長追打演出、警報特效及平滑鏡頭轉場尚未實作，留待第三、第四階段。
