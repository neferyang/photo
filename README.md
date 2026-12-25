# 楊敏寬 攝影

Yang Ming-kuan Photography 作品網站。純靜態網頁（HTML／CSS／JS），以 GitHub Pages 發布。

- `index.html`：主頁、關於、聯絡及展廳互動框架。
- `sakura/`、`memory/`、`people/`、`flower/`：各展廳獨立網頁，含 canonical、社群預覽、作品描述及無 JavaScript 展覽內容。舊 `#sakura` 等連結仍可使用。
- `assets/series.json`：四個系列的原有文字、排列與逐件替代文字；`assets/gallery.js` 與 `assets/style.css`：共用互動與樣式。
- `img/w/`：含浮水印的作品 WebP，每張兩種尺寸。索引、輪播保留原本 480 長邊縮圖；響應式 `srcset` 的 `w` 由實際檔案寬度產生，不用檔名推算。未修改現有較大作品圖。
- `img/h/home-01.jpg`：社群分享預覽圖；`img/about-01.jpg`：關於頁肖像。

新增作品：依原有 3:2 / 2:3 比例產生含浮水印的 800、1600 長邊 WebP，更新 `assets/series.json` 的 `shape` 與 `alt`，執行 `python scripts/build-galleries.py`（Python 3 + Pillow）重建寬度表、靜態展廳及 sitemap。若更換封面，同步更新 `index.html` 的靜態封面及 build script 與 `gallery.js` 的 COVER。

圖片保護：公開網頁的圖片可被下載，不應把停用右鍵視為防下載。依使用者要求，原有 241 張圖檔、既定尺寸及裁切比例不變；`img/t/` 480 長邊縮圖原本無浮水印。本版不改圖面，未新增浮水印。浮水印是署名與嚇阻，不是 DRM；Git 歷史、第三方快取或舊下載複本可能仍保留。

本地驗證：GitHub Pages 路徑為 `/photo/`，需在其父目錄提供靜態 HTTP 服務。執行 `python scripts/verify-gallery.py` 進行靜態回歸驗證；另需瀏覽器測試各模式、返回、重試與手機導航。

瀏覽器回歸：在本機可使用 Playwright（免費、僅測試工具；網站本身不依賴它），啟動本地 HTTP 服務於 `/photo/`，執行 `node scripts/browser-test.cjs`。如需其他測試網址，設定 `PHOTO_BASE_URL`；若使用替代 Chromium 包，設定 `CHROMIUM_RUNTIME` 指向相容模組。涵蓋四系列三模式、燈箱／鍵盤、歷史返回、直接網址、故障重試、390px 手機模擬、無 JavaScript。實體 iPhone Safari 仍須另行驗收。
