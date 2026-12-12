# My Time v1.0 — Samsung Android PWA

## 內容
- `index.html`：介面
- `app.js`：任務、班次、排程及本機資料邏輯
- `manifest.webmanifest`：PWA 安裝資訊
- `sw.js`：離線快取
- `icon.svg`：App 圖示

## 重要：如何安裝
PWA 必須由 HTTPS 網址或 localhost 開啟；直接點開 ZIP 裡的 `index.html`（file://）不能正常安裝，也不會啟用 Service Worker。

### 最簡單部署方式：GitHub Pages
1. 在電腦或手機瀏覽器登入 GitHub，建立一個新的 Repository，例如 `my-time-planner`。
2. 將本資料夾內五個檔案上傳到 Repository 根目錄。
3. 在 Repository 的 **Settings → Pages**。
4. 在 **Build and deployment** 選擇 **Deploy from a branch**。
5. Branch 選 `main`，資料夾選 `/ (root)`，按 Save。
6. 等待 GitHub Pages 發佈，取得 `https://你的帳號.github.io/my-time-planner/` 網址。
7. 在 Samsung Internet 或 Chrome 開啟該 HTTPS 網址。
8. 瀏覽器選單選 **新增至主螢幕 / 安裝應用程式**，完成後從主畫面開啟。

GitHub Pages 只負責提供程式檔案；本 App 的任務與日程資料仍儲存在手機瀏覽器本機，不會上傳到 GitHub。

## 使用提示
- 在「任務」新增待辦，選分類、優先次序及預計分鐘。
- 在「時間」選日期與班次，再按「自動安排未排任務」。
- 亦可在任務卡片按「安排／改時間」手動設定日期與開始時間。
- 時間線可切換垂直時間線／時間區塊。
- 「設定」可匯出 JSON 備份及匯入還原。

## 本機資料與限制
- v1 使用瀏覽器 localStorage 儲存資料（不是雲端資料庫）；資料只存在目前瀏覽器的網站儲存空間。
- 清除瀏覽器網站資料、使用無痕模式或更換手機可能導致資料遺失。請定期匯出備份。
- 不同瀏覽器（Samsung Internet / Chrome）通常有各自獨立的網站儲存空間。
- v1 自動排程為簡單的優先級順序及空檔配對，不會理解疲勞程度、任務情境或智慧最佳化。
- 班次模板先提供工作及交通時段；T 更跨午夜以兩段顯示。N 更的前一晚出門時間（23:20）需在前一日自行預留；睡眠、用餐及私人固定活動可於後續版本加入自訂模板。
- 若更新程式，瀏覽器可能需要重新載入或清除舊快取後取得新版。

## v1 功能
- 五個分頁：每日、任務、時間、統計、設定
- 任務分類：工作、健康、學習、財務、興趣、生活
- M/T/N/F 班次模板
- 手動排程、自動安排、重疊檢查
- 兩種時間線視圖
- 每週簡單統計
- JSON 匯出／匯入
