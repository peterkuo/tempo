# tempo 接手紀錄

## v017 · 節拍與聲光（定案追溯）

只補定案依據與驗收索引，未變更產品。見 [知識庫第一層](KNOWLEDGE.md) 的 `keep-tempo` 與 [驗收範圍](../tools/test-profile.json)。相關修改先對照原例、邊界和恢復步驟。裝置能力另驗，索引不代表實機通過。


## v017 Wave 3 `R114` 儲存鍵遷移與基準 Lint 修繕（2026-12-27）

- **已實作**：`v016` → `v017`，重建 `offline.html`。`app.js` 由舊 `webTempo.*` 遷至 `tempo.language`、`tempo.settings`（保留資料夾／Repo／Pages 網址不搬站）；`tools/history.mjs` 未來封存下載檔名與前綴改為 `tempo-vXXX.html` 與 `archive:tempo:<ver>:`（既有 `history/*.html` 唯讀不動，`tools/history.test.mjs` 相容舊／新前綴）；`style.css` 新增 `[hidden] { display:none !important }` 並收斂手機頂列負右邊距與 `<=430px` 字級以消除 `div.panel` 390px 內部 10px 水平溢位（`stability-smoke` 8/8 PASS）。

## v016 依 `docs/REVIEW.md` 完成 Top 3 與關鍵 Bug 修繕（2026-12-26）

- **已實作**：
  - **修復小螢幕與橫向手機 `.tool` 熱區低於 44px（P0 Bug）**：移除 `style.css` 緊湊斷點對 `.tool` 寫死的 `width:38px; height:42px` 與 `flex-shrink:1`，固定 `min-width: var(--tap-min); min-height: var(--tap-min); flex-shrink: 0`（≥ 44×44px），改以調整 `header` 右距、`h1` 字級與 `.release` 間距釋出空間。
  - **長按調速階梯加速 ＋ 點擊 BPM 直輸（Top 1）**：`#up`/`#down` 長按超過 `1000ms` 切換對齊 5 的倍數 `±5 BPM`（每 80ms），超過 `2200ms` 切換對齊 10 的倍數 `±10 BPM`（每 75ms）；將 LCD `.speed` 升級為語意化按鈕 `#bpmTrigger`，點擊開啟 Top Layer `<dialog id="bpmDialog">` 支援數字直輸（20–300）與常用速度膠囊（60/80/100/120/140/160/180），補齊 18 語系 `setTempo`、`apply` 鍵值；新增桌機 `Shift + 方向鍵`（±10 BPM）、`M`（靜音）與 `B`/`Shift+B`（換拍）快捷鍵。
  - **Tap 第一下回饋 ＋ `#beat` 快速換拍（Top 2）**：未播放時 `tap()` 第 1 下給予 `#pulse` 第一格 110ms 輕量視覺脈衝回饋；`#beat` 新增長按 450ms 快速歸 `4` 拍，以及 `Shift+點擊`／右鍵反向減拍。
  - **帶參數分享（`?bpm=&beats=`）＋ 單次起播警告收斂（Top 3）**：入口支援讀取 `?bpm=&beats=` 作為本次造訪初始值（不主動覆寫本地偏好，且不觸發 GoatCounter）；`#share` 分享連結自動附帶當前 `bpm` 與 `beats`（及手選 `lang`）；`start()` 的 5.2 秒 `warning` 改為每個頁面階段僅顯示一次，平時保持 `.vents` 乾淨呈現。
- **驗證結果**：
  - `node tools/offline.mjs` 重建離線單檔 `offline.html`（`v016`）。
  - `node --check *.js` 與 `node --test tools/verify.mjs`：**32 / 32 PASS**（含 `history.test.mjs` 與新增 `v016` 驗收斷言）。
  - `webapp-kit` `stability-lint.mjs tempo`：**0 error(s), 0 warn(s)**；`stability-smoke.mjs tempo`：**5 / 5 gates PASS**。
  - 公開清單同步已排入 `directory-queue.mjs`（或待總控統一批次同步 `webApps`）。

## v015 R2 規範升級、UI 打磨與 CI（2026-12-25）

- **已實作**：
  - **四層知識庫**：將 [KNOWLEDGE.md](KNOWLEDGE.md) 升級為 `webapp-kit` `d6540e5` 四層結構（保留既有憲法與決策、補上給人看的技術真相與願景，精簡 ≤ 150 行）。
  - **穩健性底線**：`webTempo.settings` 讀寫封裝 `readSettings()`／`save()`，寫入 `schemaVersion: 1` 並安全兼容舊格式與損毀 JSON（維持僅用 `localStorage.getItem/setItem/removeItem` 以符合封存隔離）；新增全域 `error`/`unhandledrejection` 逃生出口 `#crashBar`（含 18 語系「重設設定／重新載入」自救按鈕，忽略良性 `AbortError`/`NotAllowedError`）；`adjustment.oninput` 加上 `inRange` 防護。
  - **系列一致性與 UI 打磨**：補齊 CSS Design Tokens（`--bg`、`--surface`、`--ink`、`--accent`、`--line`、`--radius`、`--tap-min: 44px`）、`@media (prefers-reduced-motion: reduce)`、Open Graph（`og:type`/`og:title`/`og:description`；`og:url`/`og:image` 僅留網站端 `<!-- web:head -->` 不進離線檔）；桌機 `.tool` 觸控寬度補至 `44px`；調深 `.release`/`.byline`/`.legend` 達 WCAG AA 對比；新增細緻按鍵／懸停微互動、`#offline` 快捷鍵膠囊樣式與彈窗邊界外點擊關閉；R053 `#shareStatus` 改為 `<dialog>` 頂層浮動 Toast（零版面位移、1.8 秒自動淡出，剪貼簿失敗才切 `.fallback` 顯示可選取網址）；新增 `?` 快捷鍵開說明。
  - **GitHub Actions CI**：新增 `.github/workflows/verify.yml`（`node --check *.js`、`node --test tools/verify.mjs` 與公開站 `main` 推送後 Pages 健康檢查）。
- **驗證結果**：
  - `node tools/offline.mjs`、`node --check *.js` 與 `node --test tools/verify.mjs`（含新增 R2 斷言與 `history.test.mjs`）全數通過。
  - Windows 無頭 Edge 煙霧測試涵蓋桌面 `1280×800`、`1280×740`/`741`、手機 `390×844`（`en`/`zh-TW`/`ar`）、`320×568`、`568×320`、`offline.html` `file://`、核心節拍操作、R053 分享（含剪貼簿複製 1.8s Toast 與無位移確認）、`?`/`Esc` 快捷鍵、損毀 JSON 降級、`schemaVersion: 1` 還原與逃生列觸發。
  - 待發布後由協調者統一批次同步 `webApps` 公開清單（本輪未動 `webApps`）。

## v014 R053 分享、R034 說明排版與桌機版面修正（2026-12-25）

- **已實作**：
  - **R053 分享按鈕**：於「？」說明頁頂端（`.sync` 之前）新增 `#share`（觸控高 44 px），優先呼叫原生 `navigator.share`（取消不報錯），不支援時自動改用 `navigator.clipboard.writeText` 並顯示提示，剪貼簿受限時於 `#shareStatus` 顯示可選取網址；分享網址固定為 `https://peterkuo.github.io/tempo/`（手選語系時附 `?lang=<code>`，不含本機或私人參數）。
  - **R034 使用說明排版**：以無 `innerHTML` 的安全 DOM 解析器 `renderRich()` 將 18 語系 `guide`（3 段）與 `warning`（重點加粗）分段呈現，同時於 `#notice` 狀態列自動去除 `**` 標記。
  - **桌機 `740px` 跳變與喇叭孔對齊（`EF-20261220-D-webTempo`）**：將 `style.css` 桌機橫式條件由 `(min-aspect-ratio: 11/10) and (max-height:740px)` 改為 `(min-aspect-ratio: 6/5) and (min-width: 760px)`，限制 `--u` 上限 `4.6px` 並微調 `main` 下緣與 `.base`/`.vents` 比例，消除 `1280×740 → 741` 跳變（兩者均穩定維持 `888×418`，喇叭孔底距 `19px`）。
- **驗證結果**：
  - `node tools/offline.mjs` 重建離線單檔；`node --test tools/verify.mjs tools/history.test.mjs` **34 / 34 PASS**。
  - Windows 無頭 Edge 159（暫存腳本已刪除）：`1280×740`、`1280×741`、`1280×800` 均穩定為 `888×418`（無跳變、喇叭孔在機身內）；`640×800`、`390×844`（`en`/`zh-TW`/`ar`）、`320×568`、`852×393`、`768×1024` 均無水平溢位且主按鍵可見；R053 `#share` 在 `.sync` 之上、高 `44px`；R034 顯示 3 段與粗體、無殘留 `**`；`file://` 開啟 `offline.html` 正常；0 筆 `console.error`／`pageerror`／失敗請求。註：無頭 Edge 內建 `navigator.share` 會以 `AbortError` 靜默取消（符合取消分享不報錯原則），實體手機分享選單與桌面複製備援仍待實機複核。

## v013 規範檢查與修補（2026-12-25）

- **版本與交付**：依 `publishing.md` 編至 `v013` 並重建 `offline.html`，隨 `tools/publish.mjs` 封存 `v012` 並經 `publish-app.mjs tempo --publish` 推送與同步清單。已將兩項共通規範建議立案為提案 `R064`（回條 `#2736`，R042 選字覆寫）與 `R065`（回條 `#2737`，圖示型語言鈕寬度適用範圍）。
- **已自動修補**：
  - 建立 [KNOWLEDGE.md](KNOWLEDGE.md)（三層位階，整理既有原則、決策、踩坑與待討論項）。
  - 補齊 **R042**：頁首版號旁加入純文字 `by TaiOne`（`.release` 設 `dir="ltr"` 與 `user-select: text; -webkit-user-select: text`，維持不可點擊與無鍵盤停駐點；`#version` 仍僅存 `v013`）；「？」說明底部加入 `<a id="moreApps" href="https://peterkuo.github.io/webApps/" target="_blank" rel="noopener noreferrer">`（觸控高度 ≥ 44 px），並於 `locales.js` 補齊 18 語系 `moreApps` 與 `moreAppsLabel`（保留 `TaiOne` 拼寫與另開分頁說明）。
  - 配合 R042 離線單檔保留單一清單連結，`tools/history.mjs` `fixedHTML()` 與 `tools/verify.mjs` 僅精準白名單該單一 `moreApps` 連結（單次匹配、無 `/g`），其餘外部 `href`/`src` 維持阻擋；同步補齊 `tools/history.test.mjs` 防護斷言。
  - 修正 `index.html` 靜態 `<title>` 重複字樣（`Metronome · Metronome` → `Metronome`）及 `<meta name="description">` 舊名（`webTempo` → `Metronome`）。保留 `webTempo.language`、`webTempo.settings` 與 `archive:webTempo:` 儲存鍵以相容既有資料。
- **驗證結果**：
  - `node --check` 全部根目錄 `.js` 與 `offline.html` 內嵌腳本通過；無重複 `id`、無根路徑、無未預期 CDN；`preview.mjs` 放行清單完整。
  - `node --test tools/verify.mjs tools/history.test.mjs`：34 / 34 通過。
  - Windows 無頭 Edge 159（`playwright` 暫存驗證腳本，測後已刪除）：`1280×800`、`390×844`（`en`/`zh-TW`/`ar`）、`320×568`、`852×393`、`568×320`、`768×1024`、`1024×768` 均無水平溢位、無頁首重疊或換行且主按鍵可見；`file://` 開啟 `offline.html` 正常；0 筆 `console.error`、`pageerror` 與失敗請求；核心流程（調速、點拍、拍數循環、靜音、啟停、微調滑桿、歷史版本展開、重整 `localStorage` 還原與異常值回退）及 R042 選字／屬性通過。
  - 觀察（未改動）：`1280×740` 機身 `1129×530`，`1280×741` 跳為 `427×676`（複現舊稽核 `EF-20261220-D-webTempo`）。
  - 實機仍待測：iPhone／iPad Safari、Android 手機／平板 Chrome 主畫面與瀏覽器模式、實際聽感延遲、鎖屏行為與 18 語系母語校對（含新增 `moreApps`／`moreAppsLabel`）。
- **留待討論（本輪未改動）**：
  - **R053 分享按鈕**：`tempo` 為純個人即時工具，依二分原則建議將分享按鈕置於「？」說明頁頂端顯眼處，不增加主畫面按鍵。
  - **舊稽核 `EF-20261220-D-webTempo`**：是否調整 `style.css` `max-height: 740px` 斷點與部分布局喇叭孔位置。
  - **R034 分段與粗體微調**、以及頂列 `#language` 為圖示覆蓋式選單（刻意未改為 ≥ `112px` 文字下拉框）之例外確認。

## v010 更新說明（R030）

- 「？」把更新與下載說明各自放在對應操作旁。另存目前版本不會更新主畫面版。區網 HTTP 無 Service Worker 時不顯示手動更新指示。保留既有更新機制，依本輪授權提交及發布，手機實測待確認。

## v007 依開啟方式更新

- 一般分頁在開啟或重載時自動查版，主畫面與獨立安裝版保留舊有 manual 快取，只有從說明按「檢查更新並安裝」才更新。browser 快取獨立，整批取得成功才換版。離線沿用可用快取，下載的 HTML 維持原版。此規則取代下方舊版兩種方式都手動更新的紀錄。
- 保留 version.js 與原專案的操作保護。舊版 Service Worker 尚未交接時，可能需要再開啟一次。實機待測 iPhone、iPad、Android 手機與平板，特別是主畫面與瀏覽器交替開啟。
- 本機驗證通過 Node 測試 26 項。Edge 手機尺寸模擬以先前 Git 版建立快取，再切換新版，確認一般分頁自動升級、模擬主畫面保留原版、手動更新後兩種模式均可離線重開。

### 先前紀錄

- 本次發布目標 v006，分支 main。已驗證 18 份安裝檔及 Edge 本機繁中預填「節拍器」。Node 測試 25 項通過。 上線後核對公開目錄、正式快取與本機清單。

## 主畫面預設名稱

- 安裝名稱跟隨當前介面，包含網址指定、手動選擇與切回自動。 名稱沿用公開目錄，啟動位置不隨語言改變。
- 修改 tools/directory-names.json 或圖示後執行 node tools/offline.mjs，同步更新 home-names.js、18 份安裝檔與單檔離線版。 sw.js 快取各語系安裝檔。
- 本機共用清單已刷新。Edge 手機尺寸模擬驗證 Apple 名稱、瀏覽器解析的安裝檔、語言切換和斷網重開。另測 file:// 離線開啟。 iPhone、iPad 及 Android 的實機新增、圖示文字與啟動仍待驗證。既有圖示不保證自動改名。本次主畫面名稱更新列入 v006，沿用 https://peterkuo.github.io/webTempo/ 的 main 根目錄部署。

## 舊版手動更新與頂端檢查（歷史紀錄）

本次列入 [webApps](https://peterkuo.github.io/webApps/) 公開目錄，README 加入回程連結。當時首次成功快取後，僅在問號內按「檢查更新並安裝」才查版。新版下次啟動生效。

Edge 模擬手機、平板直橫向與安全區，測過重開、復線不換版、更新失敗保留原版，以及安裝後斷網重開。仍需在 iPhone、iPad 的 Safari 和主畫面實測頂端清晰度及工具列伸縮，Android 手機和平板 Chrome 亦待實機確認。

更新於 2026-12-18。先讀 [AGENTS.md](../AGENTS.md) 與 [README](../README.md)。

## 目前狀態

- 使用者要求沿用 webapp-kit，把實體節拍器做成適合手機與平板的極簡工具。獨立 Git 專案，main，首版 v001。初始範本 545a63a，功能與測試 4927dde。已依使用者指示建立公開的 [peterkuo/webTempo](https://github.com/peterkuo/webTempo)，origin 指向該庫。Pages 採 main 根目錄，正式入口為 [webTempo](https://peterkuo.github.io/webTempo/)。
- 參考照片的薄荷綠、米白機身、液晶與圓角按鍵。橘色一鍵啟停、點拍測速、20–300 BPM、預設 120 BPM、每小節預設 4 拍及 1–9 拍循環是本版設計選擇。選 1 為等音。橫向手機和平板改為左右配置。
- 共用庫規則快照 a38734fe84a1。本次無新增通用偏好。專屬調整只在 webTempo。授權與發布前待查項目見 [RIGHTS.md](RIGHTS.md)。

## 檔案與行為

- index.html、style.css 為機身及版面，app.js 繪製七段數字、處理觸控、鍵盤、設定、音訊與畫面。tempo.js 依音訊時鐘提前 90 ms 內排下一拍，每 24 ms 檢查。音訊中斷、無法啟用或靜音時用視覺節拍。播放中嘗試保持亮屏，頁面隱藏時停拍，回前景需手動開始。
- 點拍取最近 6 次的平均間隔，間隔超過 3.1 秒重算。音效由 Web Audio 產生。webTempo.settings 保存 bpm、beats、muted、offset，webTempo.language 保存手選語言。locales.js 供 18 語系。網址指定優先，其次手選、自動首選、不支援則英文。無儲存權限仍可操作。
- version.js 共用機身及 sw.js 的版本號。快取按 scope 與開啟方式隔離。網站由 site.js 註冊快取，download.js 處理 Ctrl+S 與 ⌘S。新增資源要同步 sw.js、tools/preview.mjs 及單檔打包。單檔不含追蹤及個人設定。
- 修改圖示用 `node tools/icons.mjs`。更新程式、版號、說明及授權後執行 `node tools/offline.mjs`，提交 offline.html。下載名 webTempo.html。驗證用 `node --test tools/verify.mjs`。本機預覽 `node tools/preview.mjs 42571`，開啟 [127.0.0.1](http://127.0.0.1:42571/)。遇到舊版快取可換埠。

## v004 起播同步

- 使用者回報首拍不同步，要求存檔並發布。播放時先在使用者操作內啟動音訊，讓開始狀態有一次繪製機會，再依當時的音訊時鐘安排第一拍。靜音與播放中切換時不重新等待。每拍的畫面更新另有計時器備援，和動畫幀共用佇列，避免重複亮燈。停止時取消起播及備援。聲音的固定排程與微調範圍維持原設計。
- Windows Edge 159 無頭模式，393×852，180 BPM、每小節 2 拍、微調 0。預熱音訊後模擬前 360 ms 收不到動畫回呼，兩版各 6 次，首拍更新相對預估輸出由 v003 晚 272–289 ms 改為 v004 絕對差最多 6.6 ms。一般新頁起播各 6 次，首拍絕對差中位數從 5.0 降到 3.6 ms，按下開始至預估出聲中位數由 93 增至 112 ms。這是壓力測試，無法確定上次 286 ms 的唯一成因。
- 本版另內錄一分鐘，首拍更新比預估出聲早 3.2 ms，181 拍的聲畫絕對差第 95 百分位 3.0 ms。192 kHz WAV 的 180 個間隔皆為 64,000 個取樣點。含前後餘量的錄音有 28 次區塊內 currentFrame 讀值不符預期，區塊邊界連續，已直接核對 WAV 的非零取樣點與排程。以上未量測手機喇叭、耳機與像素發亮時間，主執行緒阻塞仍可能延遲畫面。
- 已驗證 10 次快速啟停、靜音與恢復、起播時調速與換拍、離開頁面、+350 ms 微調、300 BPM、18 語系直橫向與離線下載。新增 3 項自動測試涵蓋首幀延遲、後續幀延遲及取消。

## v003 畫面拍點與聲音同步

- 原本依 Web Audio 的渲染時鐘亮燈，聲音仍可能在輸出緩衝區。改由 getOutputTimestamp 推估播放位置，缺少有效時間戳時依可用的 baseLatency 和 outputLatency 補償。畫面逐幀取出到期的拍點，音訊排程獨立進行。靜音時使用視覺時鐘。
- 開始播放後到「? → 畫面拍點微調」，看同步指示燈。燈早往右、燈晚往左，每格 10 ms，範圍 −50 至 +350 ms。預設 0，可重設，存在本機且不改變聲音速度。喇叭與耳機共用此設定。
- Windows 無頭 Edge 模擬 393×852、180 BPM、每小節 2 拍。一次 10 拍比較中，畫面更新呼叫相對瀏覽器推估的音訊輸出時間由提前 25–47 ms 縮至提前 4–5 ms。此為程式時間戳，未量測實體螢幕、喇叭或藍牙耳機。已測 300 BPM 搭配 +350 ms、重載保留、重設、停止清除及靜音切換。18 語系另檢查微調欄及說明視窗寬度。

## v002 滿版與網站設定

- 依使用者回報，手機和平板改以整個動態視窗作為機身，內容避開安全區，橫向平板的拍數與節拍格同列。桌面大視窗保留原有置中機身。以 Edge 觸控模擬 393×852、852×393 等尺寸及 18 種語言，檢查外殼填滿、七段數字、拍數和按鍵，含直向上下 54/34 px 與橫向左右 48 px、底部 21 px 的安全區。實機仍待驗。
- 依使用者指示比照 webTimer。site.js 只在正式 HTTPS 網站上線時載入 taione.goatcounter.com，固定路徑 /webTempo/、標題 webTempo、停用事件。官方腳本另讀查詢參數，故僅統計首頁、index.html 及標準語言網址。獨立檔不含統計與驗證。
- 已從 Search Console 的 https://peterkuo.github.io/webTempo/ 驗證畫面核對 HTML 標記，寫入首頁網站專用區段。保留驗證標記。v002 正式首頁已有驗證標記，GoatCounter 計數請求回應 HTTP 200。仍待後台確認 Search Console 擁有權、sitemap.xml 提交紀錄、網頁收錄與 GoatCounter 收件。

## 本機驗證

- Node.js 24.20.0 共 22 項通過。含四種速度各模擬 10 分鐘、速度變更、跳過漏拍、點拍、重音、設定邊界、語言、下載、圖示與快取隔離。已核對離線檔、MIT 全文、網站地圖及 19 個入口。
- Windows 無頭 Edge 159 的滑鼠、鍵盤與觸控模擬通過。檢查開始、停止、重啟、靜音切換、加減長按、點拍、9 拍轉 1 拍、20 BPM 下限、螢幕常亮取得與釋放、音訊不可用時視覺節拍。120 BPM 前 5 個 Web Audio 排程時間相隔 0.5 秒，頻率依序為 1480、990、990、990、1480 Hz。未量測實體輸出。
- 18 語系直橫向檢查含 320×568、360×800、375×667、390×844、768×1024、800×1280、1024×1366、分割視窗及桌面，含橫向模擬左右 47 px、底部 21 px 安全區。未見文字溢出或按鍵跳動。已驗自動繁中、未支援首選、手選日文與重載、阿拉伯文網址及返回自動。
- 已驗 Service Worker 快取後斷網重載。斷網下 Ctrl+S、模擬 Meta+S 及問號下載皆與 offline.html 位元組相同。將下載檔單獨存入空目錄，以新的離線瀏覽器環境從 file:// 開啟，驗證切換語言、調速、重載、播放、停止及授權。

## v003 連續播放實測（2026-12-18）

- 正式站 offline.html 與受測檔案雜湊相同。Windows 無頭 Edge 159，180 BPM、2 拍、前景、顯示微調 0。兩個獨立程序各實時播放逾 10 分鐘，部分時段重疊。以第 1 拍為零點，比較到第 1,801 拍。
- 第一輪 Windows 單程序回錄封包時間戳有 432 處缺口，共 12.22 秒，無法逐拍驗收。第二輪用 AudioWorklet 內錄 192 kHz 波形，含餘量的 1,774 個區塊首尾銜接，但區塊內 currentFrame 有 458 次讀值不符預期，原因未確定。直接以波形比對與非零取樣點兩種方法查核，錄音內的 1,800 個間隔均為 64,000 個取樣點，強弱拍順序正確。
- 第二輪依 getOutputTimestamp 估計輸出，間隔誤差平均絕對值 0.048 ms，最大 0.174 ms。累積偏差最大 0.381 ms，10 分鐘時超前 0.307 ms。畫面更新呼叫與預估出聲時間的絕對差第 95 百分位約 7.92 ms，首拍約晚 286 ms。待實機複核起播同步。數字僅代表該次電腦內錄與瀏覽器估計，未量測實體喇叭或螢幕。原始錄音與報告留在本機對話附件。

## 待驗與發布

- 待 iPhone、iPad Safari、Android 手機與平板 Chrome 實機檢查瀏覽器與主畫面模式、直橫向、安全區、觸控、靜音開關、聽感與輸出延遲、鎖屏及切換 App、離線冷啟動及新版快取升級。Mac 實體 ⌘S 與各語系母語校對尚待驗證。
- 首次發布已確認目標與公開範圍。已設定英文 About、Website、README、canonical、雙向 hreflang、x-default 與 sitemap.xml。site.js 依有效的 lang 網址選擇 canonical，切回選單時恢復自動入口。
- 先以 `git status -sb`、`git remote -v`、`git branch -vv` 查核。確認目的地且 main 乾淨後依共用流程用 `node tools/publish.mjs`。比較 HEAD 與 `git ls-remote origin refs/heads/main`，另等 Pages 部署，驗證正式站版本、節拍、語言及離線下載。

## v011 · 直接更名

- webTempo 移至 [tempo](https://peterkuo.github.io/tempo/)，保留 Git 歷史、舊版封存與原有偏好儲存鍵。舊圖示可能需要從新網址重新加入主畫面。後續使用新專案名稱，較早的紀錄沿用當時路徑。
