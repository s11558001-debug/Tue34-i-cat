# 偷點心大作戰 V1.0

以 Flask + HTML/CSS/JavaScript 製作的三人回合制網頁桌遊。V1.0 優先完成完整可玩的遊戲流程；目前是 2D 卡通介面，Three.js 3D 場景、角色模型與鏡頭演出留待後續階段。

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
│   ├── style.css          # 暖色卡通介面與響應式版面
│   └── game.js            # API 串接、畫面更新、互動流程
└── tests/
    └── test_game.py       # 規則與 API 自動化測試
```

## 遊戲規則備註

- 玩家踩到甜點格時，前端詢問是否使用拿取卡；甜點為無限供應，不會被其他玩家拿光。
- 警報只對觸發當下位於第 1～8 格的玩家生效。該區玩家若有躲藏卡可選擇防禦；不使用或沒有卡就將目前分數除以二，保留小數。
- 踩到第 15 格後不再觸發該格其他事件，也不再輪到該玩家行動。
- 遊戲直到三位玩家全部抵達終點才結束。這依照本次提供的最新期中報告規則，而非先前版本「拿取卡用完即結束」的規則。
