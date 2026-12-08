# 我們的幸福集點卡 V0.1 — 聆音部署交接

純 HTML/CSS/JavaScript，無框架、無 npm、無建置步驟。兩個獨立入口，手機優先。未包含任何真實帳密或 Token。

## 功能
- `sender.html`：派發 B–N 貼紙，一次 1–30 張；查看共享卡片、收藏與最近 20 筆操作。
- `receiver.html`：拖曳或先點貼紙再點空格；空格 A，使用後自待貼區扣除；貼滿 30 格可開下一張，最多 99 張。以前的卡片唯讀，待貼紙保留到下一張。
- `index.html`：兩個入口選單；可直接分享各自入口網址。
- 13 張圓形 SVG 預設素材；可替換為照片 PNG/JPG/WebP。
- 操作紀錄存於同一份 JSON，透過唯一操作 ID 避免重複處理。
- **兌換禮物／願望**：女友端集滿 30 格後，那張卡出現「🎁 兌換禮物／願望」按鈕；找對方換完後按下，該卡蓋上「已兌換 ♡」可愛章（可對任一張歷史卡兌換，兌換過不可再按）。集滿即可開新卡，與兌換互相獨立、不卡關。

---

## 🚀 快速設定（手機兩分鐘，照這個做就好）

已部署網址（存書籤）：
- 派發（男友）：`https://sjh-jason.github.io/couple-sticker/sender.html`
- 收集（女友）：`https://sjh-jason.github.io/couple-sticker/receiver.html`

**步驟一：建一把 Token（只要一把，兩人共用）**
1. 手機開 `https://github.com/settings/personal-access-tokens/new`
2. Token name 隨便取（例 `couple-sticker`）；Expiration 建議 1 year
3. Repository access → **Only select repositories** → 只勾 **`couple-sticker-data`**
4. Permissions → Repository permissions → **Contents** 設為 **Read and write**
5. Generate → 複製那串 `github_pat_...`（只顯示一次）

**步驟二：貼進網頁**
- 男友開 sender.html、女友開 receiver.html → 右上 ⚙️ 設定 → 貼上 Token → 連接
- 看到狀態列顯示「GitHub 已連線 · 每 20 秒同步」= 成功

**同一隻手機先自己測**：開兩個分頁，一個 sender、一個 receiver，都貼同一把 Token。在 sender 派發 → 切到 receiver（等最多 20 秒或按重新整理圖示）→ 貼紙出現 → 貼到格子。走一遍：派發 → 收集 → 集滿 → 🎁 兌換蓋章。都正常後再把網址＋Token 傳給女友。

> ⚠️ Token = 資料庫鑰匙。只貼進網頁設定框（只存在瀏覽器當下、重整就消失）。**別貼進聊天、別截圖、別放進任何公開檔案。** 傳給女友用你們私下訊息。

---

## 1. 先試玩（不需要任何帳號）

在專案根目錄執行 `python -m http.server 8080`，開啟 `http://localhost:8080/sender.html` 和 `http://localhost:8080/receiver.html` 兩個分頁。同一瀏覽器、同一來源共用 LocalStorage；手機和電腦或不同瀏覽器不會共用。正式網頁亦預設試玩模式，狀態列會清楚標明。試玩資料不會自動匯入 GitHub。請勿在不同來源測試後誤認為資料遺失。

## 2. GitHub Pages 部署

1. 在 `sjh-jason` 建立 `couple-sticker` 公開 repo，將本 ZIP 解壓後的專案內容直接放在 repo 根目錄，提交到 `main`。
2. Settings → Pages → Deploy from a branch → main / (root)。
3. 預計入口（實際以 Pages 部署結果為準）：
   - `https://sjh-jason.github.io/couple-sticker/sender.html`
   - `https://sjh-jason.github.io/couple-sticker/receiver.html`
4. 請先用本機試玩模式測試 iPhone Safari、Android Chrome 拖曳、點選替代方式與窄螢幕。若貼紙在螢幕外，先滑到卡片和待貼區都能看見的位置，或改用點選貼紙再點空格。

## 3. GitHub JSON 真正跨裝置同步（選用）

1. 另建 `couple-sticker-data` **私人** repo，branch `main`。將 `data/card.json` 的初始資料上傳到私人 repo 根目錄 `card.json`，不要在日後部署時覆寫此檔。
2. `config.js` 設定 owner、repo、branch、path。預設已填入 `sjh-jason/couple-sticker-data`、`main`、`card.json`。
3. 在 GitHub Settings → Developer settings → Personal access tokens → Fine-grained tokens，建立專用權杖，限定 **只有資料 repo**、Contents Read and write，設有效期限。可分別發給兩台裝置不同 Token，以便單獨撤銷；兩組權杖均有整個資料 repo 寫入權限。
4. 各自開網頁，按同步設定，手動輸入 Token。Token 僅存在目前頁面的 JavaScript 記憶體；重整或關閉頁面需再輸入。請勿將真實 Token 放在 config.js、HTML、網址、LocalStorage、GitHub commit 或公開文件中。不要使用含其他 repo 權限的 Token。
5. 每次派發/貼上/換卡：GET 最新資料與 SHA → 執行 core.js 規則 → PUT JSON 與 SHA。409 會重讀後重試，最多四次。每 20 秒及回到頁面時更新，也可手動更新。API 錯誤不會自動寫回本機試玩資料。
6. 官方 API 文件：https://docs.github.com/en/rest/repos/contents

### 重要權限限制

兩個入口只能區分 UI，不是真正的身分驗證或伺服器端授權。GitHub Pages 公開，知道網址的人都能開入口；沒有 Token 就無法讀寫私人資料 repo，但有 Token 的人可直接改整份資料。若要兩人真正免登入/免輸入權杖且分離寫入權限，必須加一個可信任的伺服器端 API（例如 Worker），由它保存 GitHub Token，驗證各自的長隨機存取連結或裝置憑證，再呼叫 core.js 或等價規則，拒絕不符合角色的操作。這不是本版本已完成的功能。請勿為了免登入，把 Token 寫入公開網頁。

## 4. 更換貼紙照片

`config.js` 中 B–N 各對應 [名稱, 檔案路徑]。例如上傳 `images/B.jpg`，將 B 改為 `['我們的合照','images/B.jpg']`，畫面會以 `object-fit:cover` 圓形置中裁切。不必修改歷史 JSON；舊卡同一代碼也會套用新圖片。預設素材是 SVG 圖案，實際 Emoji 顯示可能因手機字型而異。若要私人照片，請勿放在公開 Pages repo；請另設具存取權限的圖庫。本版沒有手機端上傳、裁切編輯器或私人圖庫。

## 5. 程式架構與驗收

- `core.js`：狀態與規則（30格、99張、派發、貼上、換卡、歷史）。
- `storage.js`：LocalStorage 與 GitHub REST API 儲存層。
- `app.js`：DOM、Pointer Events、動畫、操作及同步。
- `style.css`：手機版響應式樣式、圓形貼紙與特效。
- `data/card.json`：只供初始化私人資料 repo 使用的範本，並非公開網頁的即時資料。
- `test-core.js`：執行 `node test-core.js` 驗證 99 張卡的完整流程。

驗收：同一瀏覽器開兩入口 → 男友派發 → 女友收到並拖曳 → 男友更新進度 → 貼滿 → 換卡 → 歷史保留。另用兩支手機測試 GitHub 模式、相同格並行操作、Token 失效、網路錯誤、重新整理後再次連線。已完成 JavaScript 語法檢查與完整 99 卡資料邏輯測試；尚未完成瀏覽器實際互動、GitHub 真實 API 及手機觸控測試（本地瀏覽器測試網址遭環境限制）。
