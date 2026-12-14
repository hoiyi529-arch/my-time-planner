# My Time 2.0

個人每日 To-do 與彈性時間規劃 PWA。

## 更新方式
1. 先在舊版 Settings 匯出 JSON 備份。
2. 將本資料夾內所有檔案上載到 GitHub Pages repository 根目錄並覆蓋同名檔案。
3. 等待 GitHub Actions 的 Pages 部署成功。
4. 開啟網站；程式會沿用 `mytime_v1` 本機資料，並在首次遷移前建立 `mytime_v2_migration_backup` 備份。
5. 如遇舊版畫面，先完全關閉網站分頁再重新開啟；不要清除 Chrome 網站資料。

## 重要
- 本機資料只存在瀏覽器。切勿清除網站資料。
- 2.0 仍保留原有 JSON 匯入／匯出。
- 班次睡眠預設已從設定介面移除；原有睡眠紀錄保留。
