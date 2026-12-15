# 全球汽車性能圖鑑（純 HTML + CSS + JavaScript 靜態 SPA）

這是一個完全採用純 **HTML5 + CSS3 + 原生 JavaScript** 建置的全球各國代表性汽車性能比較單頁式應用程式（Single Page Application），**無任何 TypeScript、無前端框架、無須編譯打包**，可直接上傳至 GitHub 並透過 GitHub Pages 部署。

## 專案目錄結構

```text
├── index.html                  # 主頁面與語意化結構
├── .nojekyll                   # 停用 GitHub Pages 預設 Jekyll 處理
├── css/
│   └── styles.css              # 深色競技遙測美學純 CSS 樣式
├── js/
│   ├── data.js                 # 全球十國代表車款規格與雷達分數資料庫
│   ├── charts.js               # 原生 SVG 六軸性能雷達圖與比例條渲染器
│   └── app.js                  # SPA 篩選、對決、排序、彈窗與 CSV 匯出控制
└── images/                     # 依國家分類的本地車輛圖片資料夾
    ├── germany/porsche-911-gt3-rs.jpg
    ├── italy/ferrari-sf90-xx.jpg
    ├── japan/nissan-gtr-nismo.jpg
    ├── usa/corvette-z06.jpg
    ├── uk/mclaren-750s.jpg
    ├── sweden/koenigsegg-jesko.jpg
    ├── france/bugatti-tourbillon.svg
    ├── korea/hyundai-ioniq-5n.svg
    ├── china/yangwang-u9.svg
    └── croatia/rimac-nevera-r.svg
```

## GitHub Pages 部署步驟（Deploy from a branch）

1. 將本專案完整推送（Push）至你的 GitHub 儲存庫（例如 `main` 分支）。
2. 前往 GitHub 儲存庫頁面的 **Settings** → **Pages**。
3. 在 **Build and deployment → Source** 選擇 **Deploy from a branch**。
4. 在 **Branch** 下拉選單選擇 **`main`** 與 **`/ (root)`**，點擊 **Save**。
5. 等待約 1～2 分鐘，即可透過 `https://<你的帳號>.github.io/<儲存庫名稱>/` 瀏覽完整網站。
