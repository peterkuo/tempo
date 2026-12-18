# webTempo 接手紀錄

更新於 2026-12-18。先讀 [AGENTS.md](../AGENTS.md) 與 [README](../README.md)。

## 目前狀態

- 使用者要求沿用 webapp-kit，把實體節拍器做成適合手機與平板的極簡工具。獨立 Git 專案，main，首版 v001。初始範本 545a63a，功能與測試 4927dde。已依使用者指示建立公開的 [peterkuo/webTempo](https://github.com/peterkuo/webTempo)，origin 指向該庫。Pages 採 main 根目錄，正式入口為 [webTempo](https://peterkuo.github.io/webTempo/)。
- 參考照片的薄荷綠、米白機身、液晶與圓角按鍵。橘色一鍵啟停、點拍測速、20–300 BPM、預設 120 BPM、每小節預設 4 拍及 1–9 拍循環是本版設計選擇。選 1 為等音。橫向手機和平板改為左右配置。
- 共用庫規則快照 a38734fe84a1。本次無新增通用偏好。專屬調整只在 webTempo。授權與發布前待查項目見 [RIGHTS.md](RIGHTS.md)。

## 檔案與行為

- index.html、style.css 為機身及版面，app.js 繪製七段數字、處理觸控、鍵盤、設定、音訊與畫面。tempo.js 依音訊時鐘提前 90 ms 內排下一拍，每 24 ms 檢查。音訊中斷、無法啟用或靜音時用視覺節拍。播放中嘗試保持亮屏，頁面隱藏時停拍，回前景需手動開始。
- 點拍取最近 6 次的平均間隔，間隔超過 3.1 秒重算。音效由 Web Audio 產生。webTempo.settings 保存 bpm、beats、muted、offset，webTempo.language 保存手選語言。locales.js 供 18 語系。網址指定優先，其次手選、自動首選、不支援則英文。無儲存權限仍可操作。
- version.js 共用機身及 sw.js 的版本號。快取按 scope 和版本隔離。網站由 site.js 註冊快取，download.js 處理 Ctrl+S 與 ⌘S。新增資源要同步 sw.js、tools/preview.mjs 及單檔打包。單檔不含追蹤及個人設定。
- 修改圖示用 `node tools/icons.mjs`。更新程式、版號、說明及授權後執行 `node tools/offline.mjs`，提交 offline.html。下載名 webTempo.html。驗證用 `node --test tools/verify.mjs`。本機預覽 `node tools/preview.mjs 42571`，開啟 [127.0.0.1](http://127.0.0.1:42571/)。遇到舊版快取可換埠。

## v003 畫面拍點與聲音同步

- 原本依 Web Audio 的渲染時鐘亮燈，聲音仍可能在輸出緩衝區。改由 getOutputTimestamp 推估播放位置，缺少有效時間戳時依可用的 baseLatency 和 outputLatency 補償。畫面逐幀取出到期的拍點，音訊排程獨立進行。靜音時使用視覺時鐘。
- 開始播放後到「? → 畫面拍點微調」，看同步指示燈。燈早往右、燈晚往左，每格 10 ms，範圍 −50 至 +350 ms。預設 0，可重設，存在本機且不改變聲音速度。喇叭與耳機共用此設定。
- Windows 無頭 Edge 模擬 393×852、180 BPM、每小節 2 拍。一次 10 拍比較中，畫面更新呼叫相對瀏覽器推估的音訊輸出時間由提前 25–47 ms 縮至提前 4–5 ms。此為程式時間戳，未量測實體螢幕、喇叭或藍牙耳機。已測 300 BPM 搭配 +350 ms、重載保留、重設、停止清除及靜音切換。18 語系另檢查微調欄及說明視窗寬度。

## v002 滿版與網站設定

- 依使用者回報，手機和平板改以整個動態視窗作為機身，內容避開安全區，橫向平板的拍數與節拍格同列。桌面大視窗保留原有置中機身。以 Edge 觸控模擬 393×852、852×393 等尺寸及 18 種語言，檢查外殼填滿、七段數字、拍數和按鍵，含直向上下 54/34 px 與橫向左右 48 px、底部 21 px 的安全區。實機仍待驗。
- 依使用者指示比照 webTimer。site.js 只在正式 HTTPS 網站上線時載入 taione.goatcounter.com，固定路徑 /webTempo/、標題 webTempo、停用事件。官方腳本另讀查詢參數，故僅統計首頁、index.html 及標準語言網址。獨立檔不含統計與驗證。
- 已從 Search Console 的 https://peterkuo.github.io/webTempo/ 驗證畫面核對 HTML 標記，寫入首頁網站專用區段。保留驗證標記。v002 正式首頁已有驗證標記，GoatCounter 計數請求回應 HTTP 200。仍待後台確認 Search Console 擁有權、sitemap.xml 提交紀錄、網頁收錄與 GoatCounter 收件。

## 本機驗證

- Node.js 24.20.0 共 19 項通過。含四種速度各模擬 10 分鐘、速度變更、跳過漏拍、點拍、重音、設定邊界、語言、下載、圖示與快取隔離。已核對離線檔、MIT 全文、網站地圖及 19 個入口。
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
