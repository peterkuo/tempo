# tempo 專案知識庫

> 最後壓縮日期：2026-12-25（初次整理自既有交接與程式現況）
> 本檔只記錄 `tempo` 專案專屬的關鍵原則、決策與踩坑（壓縮後建議 ≤ 120 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- `locales.js` 的 18 語系母語校對（含 `v013` `moreApps` 與 `v014` `share`／R034 說明）待確認。

## 🏛️ 第一層：憲法原則（不可動底線）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。

- 保留極簡實體節拍器的操作感、清楚的七段數字與大按鍵；不使用參考照片廠商標誌或原圖。
- 行動裝置設計與驗收順序固定為：iPhone → iPad → Android 手機 → Android 平板。
- 離線單檔 `offline.html` 與歷史封存不納入統計（GoatCounter）、搜尋驗證碼、Service Worker 或個人偏好。
- 禁止用無聲音訊防休眠；播放中僅嘗試 Screen Wake Lock，頁面隱藏即停拍、回前景不自動起拍。

## ⭐ 第二層：核心重點與現行決策（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-18`｜更名與儲存鍵相容｜`v011` 由 `webTempo` 更名為 `tempo`（正式網址 `/tempo/`），保留 `webTempo.language`、`webTempo.settings` 與歷史封存鍵 `archive:webTempo:`，避免遺失既有使用者設定與破壞舊版隔離。
- `2026-12-18`｜音訊與畫面分離排程｜`tempo.js` 依 Web Audio 時鐘提前 90 ms 排下一拍（每 24 ms 檢查），畫面由 `getOutputTimestamp`（回退 `baseLatency`/`outputLatency`）與微調滑桿（−50～+350 ms）驅動，避免輸出緩衝造成燈早於聲；靜音或音訊不可用時切為視覺時鐘。
- `2026-12-18`｜操作範圍與介面｜20–300 BPM（預設 120）、每小節 1–9 拍（預設 4，選 1 為等音）、點拍取最近 6 次平均（逾 3.1 秒重算）；手機和平板採滿版機身並避開安全區。
- `2026-12-18`｜依開啟方式隔離快取｜一般分頁開啟/重載自動查版（`browser` 快取），主畫面與獨立安裝版採手動更新（`manual` 快取）；`v008`/`v009` 歷史版本按需讀取 `history/index.json`（不納入 `sw.js` 預快取）。
- `2026-12-25`｜R042 署名與清單連結白名單｜`v013` 補齊頁首 `by TaiOne`（`user-select: text` 可選取複製、不可點擊）與「？」說明底部 `moreApps` 連結（指向 `https://peterkuo.github.io/webApps/`，18 語系翻譯）；`tools/history.mjs` 與 `tools/verify.mjs` 僅精準白名單該單一連結，其餘外部 `href`/`src` 維持阻擋。
- `2026-12-25`｜專家自主與 v014 拍板｜使用者授權解 Bug、底層穩定性與不影響主流程的優化由 AI 直接以專家角度決定處理，僅影響使用流程或版面取捨才提討論；`v014` 補齊 R053「？」頂端分享鈕、R034 安全 DOM 分段粗體說明，並將桌機橫式改由 `(min-aspect-ratio: 6/5) and (min-width: 760px)` 控制，消除 `740→741px` 跳變。

### 踩坑與解法（防重踩）
- `2026-12-18`｜起播首拍聲畫延遲｜`v004` 改為先在使用者操作內啟動音訊並等待兩次 `requestAnimationFrame` 後才讀取音訊時鐘排第一拍，且每拍畫面更新加 `setTimeout` 備援與佇列去重，避免首幀阻塞導致首拍晚亮。
- `2026-12-18`｜舊版 SW 漏快取 `versions.js`｜`v009` 於 `sw.js` `activate`/`refresh` 檢查已快取的 `index.html` 若含 `versions.js` 則僅補抓該檔，不強迫安裝版升級版號。
- `2026-12-21`｜公開目錄舊連結｜`v012` 將 README 公開目錄連結由 `/apps/` 改回既有的 `/webApps/`。
- `2026-12-25`｜`main { user-select: none }` 擋住 R042 選字｜頁首 `.release`（含 `#version` 與 `by TaiOne`）必須顯式覆寫 `user-select: text; -webkit-user-select: text;` 才能自由選取複製。
- `2026-12-25`｜R042 連結觸發離線/封存測試阻擋｜`offline.html` 依法保留 `moreApps` 單一外部連結，須同步在 `tools/verify.mjs` 與 `tools/history.mjs` 白名單單次匹配（無 `/g`），避免放行其他外部引用。
- `2026-12-25`｜`t.warning` 雙用途防殘留 `**`｜`warning` 同時用於「？」富文本（`renderRich`）與底部 `#notice` 純文字狀態列，`notify()` 與 `render()` 須對 `#notice` 去除 `**`，避免畫面上出現星號。

## 📥 第三層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。

- `2026-12-25`｜48h 規範檢查與修補（`v013`）｜已補建 `docs/KNOWLEDGE.md`、補齊 R042 署名與 18 語系清單連結、修正 `<title>` 重複與 `<meta name="description">` 舊名並進入 `v013` 提交與發布；兩項建議已立案為共通規範提案 `R064`（`#2736`）與 `R065`（`#2737`）；R053 分享按鈕、`740px` 斷點與喇叭孔布局留待討論。
