# My Time v1.5｜左右並排＋可移動時間軸

本版以每日主頁作為手寫式規劃版面：左邊 To-do List，右邊時間軸，同一畫面查看。

## 本版功能
- 左邊顯示當日任務；已安排任務仍保留在清單，並標示開始時間。
- 未安排任務可由左邊拖到右邊時間軸。
- 右邊已安排的任務可按住「⠿ 按住移動」上下拖曳，調整開始時間；以 15 分鐘為單位吸附。
- 移動時會檢查與工作、交通、睡眠及其他時段是否重疊；有衝突會保留原本安排。
- 手機使用 Pointer Events 觸控拖曳，不依賴滑鼠拖放 API。
- 保留原有 localStorage key `mytime_v1`，不會要求清除 Chrome 網站資料。
- Service Worker 快取版本已更新，方便部署後載入新程式。

## 更新方式
1. 先在現有 My Time 的設定頁匯出 JSON 備份。
2. 解壓縮本 ZIP。
3. 將解壓後的六個檔案（index.html、app.js、sw.js、manifest.webmanifest、icon.svg、README.md）覆蓋 GitHub repository 根目錄同名檔案。
4. Commit / push 後，手機開啟網站並重新整理；不要清除網站資料或 localStorage。

資料仍儲存在本機瀏覽器。若更換手機、清除網站資料或瀏覽器資料，請先匯出 JSON 備份。
