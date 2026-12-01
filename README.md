# 個人插畫委託網站（支援 GitHub Pages + 線上後台）

## 一、部署到 GitHub Pages（免費架設）

1. 在 GitHub 建立一個新的 **Public** 倉庫（例如 `commission`）。
2. 在此資料夾打開終端機，執行：
   ```bash
   git remote add origin https://github.com/你的帳號/commission.git
   git push -u origin main
   ```
   （若已安裝並登入 GitHub CLI `gh`，也可以直接執行 `gh repo create commission --public --source=. --push`）
3. 到該 GitHub 倉庫的 **Settings → Pages**：
   - **Source** 選擇 `Deploy from a branch`
   - **Branch** 選擇 `main`、資料夾選擇 `/ (root)`，按 **Save**
4. 等待約 1 分鐘即可開啟：
   - **前台**：`https://你的帳號.github.io/commission/`
   - **後台**：`https://你的帳號.github.io/commission/admin.html`

---

## 二、在 GitHub Pages 上使用後台（免伺服器）

後台透過 GitHub 官方 API 直接讀寫你倉庫內的 `data/data.json` 與 `uploads/` 圖片，不需要租用任何後端主機。

1. 前往 GitHub：**Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**
2. 設定：
   - **Repository access**：選擇 `Only select repositories` → 勾選你的委託網站倉庫
   - **Permissions → Repository permissions → Contents**：設為 **Read and write**
   - 按 **Generate token** 並複製生成的 Token
3. 打開 `https://你的帳號.github.io/commission/admin.html`：
   - 選擇 **GitHub 模式**（會自動偵測你的倉庫名稱）
   - 貼上剛才的 Token 即可登入編輯、上傳圖片與裁切頭貼！
4. 按右上「儲存變更」後，約 **30–60 秒** GitHub Pages 會自動重建更新網站。

---

## 三、本機預覽與測試（選用）

- 雙擊 `啟動網站.bat` 或執行 `node server.js`
- 前台：`http://localhost:3000`
- 後台：`http://localhost:3000/admin.html`（預設密碼 `admin123`）

---

## 後台功能一覽
- **個人資料**：上傳頭貼並自由拖曳／縮放圓形裁切範圍、名稱、接單狀態
- **首頁橫幅**：上傳大型橫幅圖、調整復古電視機雜訊效果強度（關閉 / 輕微 / 標準 / 強烈）
- **社群連結**：支援 Threads、X、Instagram、Facebook、Pixiv、Plurk、YouTube、Discord、Email、網站
- **委託須知**：自動編號條列於左側欄
- **委託項目**：封面、價格、規格細項、多張範例圖
- **作品集**：批次上傳、分類篩選、排序
