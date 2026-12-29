# tempo 專案知識庫

> 最後壓縮日期：2026-12-25（R2 規範升級、四層結構重整，對齊 `webapp-kit` `d6540e5`）
> 本檔為 `tempo` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後維持 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- `locales.js` 的 18 語系母語校對（含 `v013` `moreApps`、`v014` `share`／R034 說明與 `v015` 錯誤逃生列）待確認。
- 實機驗收待補：iPhone／iPad Safari、Android 手機／平板 Chrome 主畫面與瀏覽器模式之聽感延遲、鎖屏行為與原生分享選單。

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 定案索引 keep-tempo

**節拍與聲光**　維持實體節拍器、七段數字與大鍵。發聲節拍是時間基準，首拍提示須對準，不以畫面更新驅動拍點。

回測方式　改速度、強拍與啟停，對照首拍和長時間聲光同步。需實際聽測延遲。

依據為本層原有決議與交接。歷史對照 v012（fb13b4fd32ff7fdef380e7f8905babd1445d18ff），僅作相關行為參考。v017 核對。回測方式是驗證建議，不能推定真人核准整版。

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 把極簡實體口袋節拍器做成免註冊、免連網、打開 1 秒就能跟拍的跨裝置 Web App，讓手機、平板與桌機都有清楚大數字、可靠節拍與可預測的實體按鍵手感。

### 🏛️ 不可動憲法原則
- 保留極簡實體節拍器的操作感、清楚的七段數字與大按鍵；不使用參考照片廠商標誌或原圖。
- 行動裝置設計與驗收順序固定為：iPhone → iPad → Android 手機 → Android 平板。
- 離線單檔 `offline.html` 與歷史封存不納入統計（GoatCounter）、搜尋驗證碼、Service Worker 或個人偏好。
- 禁止用無聲音訊防休眠；播放中僅嘗試 Screen Wake Lock，頁面隱藏即停拍、回前景不自動起拍。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- （既有交接摘錄：`2026-12-18`）把實體節拍器做成適合手機與平板的極簡工具。
- （既有交接摘錄：`2026-12-25`）解 Bug、底層穩定性與不影響主流程的優化由 AI 直接以專家角度決定處理，僅影響使用流程或版面取捨才提討論。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 專門用白話記錄「AI 知道、但真人未必清楚」的平台限制、隱藏假設、技術取捨代價與未來升級選項。

- **聲音排程 vs. 畫面閃燈是兩套時間軸**：瀏覽器輸出聲音前會經過緩衝區（藍牙耳機延遲更大），若直接跟著排程閃燈會「燈比聲早」。`tempo` 改以 `getOutputTimestamp`（無則退回 `baseLatency + outputLatency`）估算聲音實際出聲時間，並提供 `−50～+350 ms` 微調滑桿，只動畫面不動聲音速度。
- **背景與鎖屏限制**：瀏覽器不保證背景音訊不被系統休眠，且專案憲法禁用無聲音訊欺騙系統；因此頁面隱藏即停拍、回前景不自動起拍，播放中只請求 Screen Wake Lock（系統仍可能拒絕）。
- **兩種快取彼此隔離**：一般瀏覽器分頁每次開啟/重載會自動檢查新版（`browser` 快取）；加到主畫面的安裝版為了避免練琴到一半被改版打斷，保留手動更新（`manual` 快取），只有按「？ → 檢查更新並安裝」才換版。
- **舊儲存鍵刻意不更名**：`v011` 從 `webTempo` 改名為 `tempo`，但刻意保留 `webTempo.settings`、`webTempo.language` 與 `archive:webTempo:`，避免清空既有使用者的 BPM／微調／語言偏好，也維持舊版封存隔離；`schemaVersion: 1` 可無痛兼容舊格式（缺欄位視為 v0）。
- **封存腳本 `fixedHTML` 的硬限制**：`tools/history.mjs` 只放行單一 `moreApps` 外部連結，且只允許 `localStorage.getItem/setItem/removeItem(`（出現 `localStorage.clear()` 或裸 `localStorage` 會拒絕封存），新增程式時須遵守。
- **零外部執行期依賴（Zero CDN Drift）**：正式站僅在 `https://peterkuo.github.io/tempo/` 且乾淨網址下由 `site.js` 動態載入 GoatCounter，核心 App、`style.css` 與 `offline.html` 完全不依賴外部 CDN、字體或 JS 庫。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-25`｜R2 防禦性前端與一致性（`v015`）｜`webTempo.settings` 加入 `schemaVersion: 1` 與損毀 JSON／非物件降級；新增全域 `error`/`unhandledrejection` 逃生出口 `#crashBar`（含重設設定／重新載入，18 語系）；統一 CSS Design Tokens、`prefers-reduced-motion`、OG 預覽卡、`?` 快捷鍵、點遮罩關彈窗、1.8 秒浮動 Toast 與 `.github/workflows/verify.yml` CI。
- `2026-12-25`｜R042 / R053 / R034 與桌機版面（`v013`–`v014`）｜頁首保留可選字 `by TaiOne`、「？」底部加 `moreApps` 清單連結（精準白名單）、頂端放 R053 `#share`、安全 DOM `renderRich()` 呈現 R034 三段粗體說明；桌機橫式改用 `(min-aspect-ratio: 6/5) and (min-width: 760px)` 消除 `740→741px` 跳變。
- `2026-12-18`｜核心規格｜20–300 BPM（預設 120）、每小節 1–9 拍（預設 4，選 1 為等音）、點拍取最近 6 次平均（逾 3.1 秒重算）；手機和平板採滿版機身並避開安全區。
- `2026-12-18`｜歷史封存按需讀取｜`history/index.json` 與各版 HTML 不進 `sw.js` 預快取，只在展開「歷史版本」時抓取。

### 踩坑與解法（防重踩）
- `2026-12-25`｜`#shareStatus` 原為行內文字造成彈窗抖動｜`v015` 改為 `<dialog>` 頂層 `position: fixed` 浮動 Toast（1.8s 自動淡出，零版面位移），剪貼簿失敗時才切 `.fallback` 顯示可選取網址。
- `2026-12-25`｜`<dialog>` 內距誤觸關閉｜點 `<dialog>` 背景遮罩關閉不可只看 `event.target === dialog`（內距也會命中），須比對 `clientX/Y` 是否落在 `getBoundingClientRect()` 之外。
- `2026-12-25`｜`main` 標籤與 `.legend` 對比度｜`.release` / `.byline` / `.legend` 在薄荷綠面板上原約 4.1–4.3:1，`v015` 略調深色至 `#1d423e` / `#244a45` / `#1d4844` 達 WCAG AA ≥ 4.5:1。
- `2026-12-25`｜`main { user-select: none }` 擋住 R042 選字｜頁首 `.release` 須顯式覆寫 `user-select: text; -webkit-user-select: text;`。
- `2026-12-25`｜`t.warning` 雙用途防殘留 `**`｜`warning` 同時用於「？」富文本與 `#notice` 純文字狀態列，`#notice` 須去除 `**`。
- `2026-12-18`｜起播首拍聲畫延遲｜`v004` 先啟動音訊並等兩次 `requestAnimationFrame` 再排第一拍，且畫面更新加 `setTimeout` 備援與佇列去重。
- `2026-12-18`｜舊版 SW 漏快取 `versions.js`｜`sw.js` `activate`/`refresh` 檢查已快取 `index.html` 若含 `versions.js` 僅補抓該檔。

## 📥 第四層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題、收尾或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。

- `2026-12-25`｜R2 全權委任升級與發布（`v015`）｜已對齊 `webapp-kit` `d6540e5` 升級四層知識庫、防禦性前端、Design Tokens、WCAG AA 對比、1.8s 不擠動分享 Toast、`?` 快捷鍵、OG 預覽卡與 GitHub Actions CI（封存 `v014` 並推送 `origin/main`）。
- `2026-12-26`｜依 `docs/REVIEW.md` 完成 Top 3 與關鍵 Bug 修繕（`v016`）｜修復小螢幕／橫向手機 `.tool` 熱區 <44px；實作 `#up`/`#down` 長按三段加速（±1→±5→±10）、點擊 `.speed` 彈窗直輸 BPM 與預設膠囊（18 語系）、Tap 首下脈衝回饋、`#beat` 長按歸 4 與反向減拍、`?bpm=&beats=` 帶參數分享／開啟與單次起播警告收斂。


## 領域與參考關係

```knowledge-links
{"app":"tempo","domain":"節拍器","families":["docs/KNOWLEDGE-TIMER-RHYTHM.md"],"links":[]}
```
