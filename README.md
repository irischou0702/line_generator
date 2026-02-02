# Project Specification: Abstract Sticker AI Platform
**Version:** 2.0.0
**Date:** 2026-02-02
**Status:** Ready for Development

## 1. 專案概述 (Executive Summary)
本專案旨在建立一個極簡、藝術風格的 Web 應用程式，結合 AI 生成技術與電商展示美學。用戶可輸入提示詞生成 LINE 貼圖，系統將自動處理圖像以符合 LINE Store 上架規範。平台採用「先審核後上架」機制，並提供類似精品電商 (如 INVINCIBLE) 的互動式網格展示體驗。

---

## 2. 技術架構 (System Architecture)

### 2.1 技術棧 (Tech Stack)
| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend** | **Next.js 14+ (App Router)** | 支援 SSR/SSG，SEO 友善，適合圖像密集型網站。 |
| **Styling** | **Tailwind CSS** | 快速構建極簡、黑白風格的 Utility-first CSS 框架。 |
| **Animation** | **Framer Motion** | 處理 Hover 浮動、輪播與平滑轉場效果。 |
| **Backend / DB** | **Firebase Firestore** | NoSQL 資料庫，適合存儲非結構化貼圖資料。 |
| **Storage** | **Firebase Storage** | 存儲原始圖片與處理後的 PNG/APNG 檔案。 |
| **Serverless** | **Firebase Cloud Functions** | 處理圖片去背、裁切、格式轉換後端邏輯。 |
| **Hosting** | **Firebase Hosting** | 全球 CDN 部署，支援 CI/CD。 |
| **AI Core** | **OpenAI DALL-E 3 API** | 高品質圖像生成 (亦可保留擴充 Stable Diffusion 的彈性)。 |

### 2.2 系統流程圖 (Data Flow)
1. **User Input:** 前端輸入 Prompt -> 觸發 API。
2. **Generation:** Cloud Function 調用 AI 生成圖片。
3. **Processing:** - 去背 (Background Removal)。
   - 縮放 (Resize) 至 $370 \times 320$ px 內。
   - 留白 (Padding) 四周增加 10px。
4. **Storage:** 存入 Firebase Storage，寫入 Firestore (Status: `pending`)。
5. **Admin Review:** 管理員審核通過 (Status: `approved`)。
6. **Display:** 前端 Query 僅顯示 `approved` 貼圖。

---

## 3. UI/UX 設計規範 (Design System)

### 3.1 視覺風格 (Visual Identity)
* **核心關鍵字：** Abstract (抽象), Minimalist (極簡), Meme (迷因), Artistic (藝術)。
* **色彩計畫：**
    * Background: `#FFFFFF` (純白)
    * Text / Lines: `#000000` (純黑)
    * Alerts: `#FF0000` (極少量使用，僅用於錯誤提示)
* **排版 (Typography)：**
    * 無襯線字體 (Helvetica Neue, Inter, 或 Roboto)。
    * 字重僅使用 Regular 與 Bold，避免過多層次。

### 3.2 互動行為 (Interactions)
#### A. 貼圖展示網格 (Product Grid)
* **佈局：** 類似附圖的商品卡片設計，每個 Cell 包含圖片區域與下方資訊區。
* **靜態貼圖 (Static)：**
    * **Default:** 顯示第一張圖片。
    * **Hover:** 觸發 `CSS Carousel` 或 JS 輪播，快速切換展示該系列的其他圖片。
* **動態貼圖 (Animated)：**
    * **Default:** 顯示第一幀靜止圖。
    * **Hover:** 1. 圖片產生輕微 **Floating (漂浮位移)** 效果。
        2. 開始播放 APNG/GIF 動畫。

#### B. 資訊區塊 (Info Section)
* 位於圖片下方，包含：
    * **Title:** 貼圖系列名稱 (如 "HUMAN MADE PINS SET")。
    * **Price:** 純文字顯示 (如 "$910 TWD")，目前不串接金流。
    * **Description:** 藝術/迷因風格的短文案。

#### C. 生成介面 (Generator Input)
* 極簡對話框，置於頁面顯著位置。
* 樣式：單一黑線底線 (`border-bottom: 1px solid black`)，無圓角，無背景色。

---

## 4. 資料庫設計 (Firestore Schema)

### Collection: `stickers`
存儲單個貼圖生成的完整資料。

```json
{
  "id": "UUID (Auto-generated)",
  "created_at": "Timestamp",
  "creator_id": "String (User UID or Anonymous ID)",
  "prompt": "String (原始提示詞)",
  "status": "String ('pending' | 'approved' | 'rejected')",
  
  // 顯示資訊
  "display_info": {
    "title": "String (預設為提示詞的前幾字或 AI 生成標題)",
    "description": "String (預設藝術文案)",
    "price_text": "String (e.g., '$910 TWD')"
  },

  // 檔案類型與連結
  "type": "String ('static' | 'animated')",
  "assets": {
    "original_url": "URL (AI 生成原圖)",
    "processed_url": "URL (符合 LINE 規格的圖)",
    "preview_url": "URL (縮圖)"
  },

  // 統計數據 (未來擴充用)
  "downloads": "Number"
}

```

---

## 5. 功能需求詳解 (Functional Requirements)

### 5.1 圖像處理引擎 (Image Processing Pipeline)

這是後端最核心的功能，需透過 Cloud Functions (Python/Node.js) 執行：

1. **尺寸規範 (Resizing):**
* 畫布最大限制： px。
* 圖像本體縮放：保持長寬比，縮放至最大邊為  px (預留留白)。


2. **強制留白 (Padding):**
* 在圖像四周增加至少 **10px** 的透明像素，確保不被 LINE 介面裁切。


3. **格式輸出:**
* **Static:** 輸出為 `PNG` (24-bit/32-bit), 檔案大小 < 1MB。
* **Animated:** 輸出為 `APNG`, 循環次數 (Loop count) 設為 0 (無限) 或 1-4 次 (視 LINE 規範調整)，單幀時長需一致。



### 5.2 下載功能 (Download)

* 每個展示卡片需有一個隱藏或顯眼的 **[DOWNLOAD]** 按鈕。
* 點擊後觸發瀏覽器下載行為。
* 下載的檔案必須是 `assets.processed_url` (即符合 LINE 規格的檔案)。

### 5.3 管理員審核 (Admin Dashboard)

* 由於目前不需完整的後台 UI，初期可直接操作 **Firebase Console**。
* **操作邏輯：** 1. 開發者進入 Firestore。
2. 篩選 `status == 'pending'` 的文件。
3. 檢查 `processed_url` 圖片是否合規。
4. 將 `status` 欄位手動改為 `approved`。
5. 前端頁面自動更新顯示。

---

## 6. 安全與權限 (Security Rules)

### Firestore Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // 公開讀取：任何人都能讀取已審核通過的貼圖
    match /stickers/{stickerId} {
      allow read: if resource.data.status == 'approved';
      // 寫入權限：限制為後端 Function 或已驗證用戶 (初期開發可先設為寬鬆)
      allow create: if true; 
      allow update, delete: if request.auth.uid == 'ADMIN_UID';
    }
  }
}

```

---

## 7. 開發里程碑 (Roadmap)

### Phase 1: 骨架與靜態展示 (Week 1)

* [ ] 初始化 Next.js + Tailwind 專案。
* [ ] 實作「白底黑字」Grid Layout。
* [ ] 寫死 (Mock) 幾組資料，完成前端 Hover 動畫與輪播效果。

### Phase 2: 後端與 AI 串接 (Week 2)

* [ ] 設定 Firebase 專案。
* [ ] 開發 Cloud Function：接收 Prompt -> 呼叫 OpenAI API。
* [ ] 實作圖片處理腳本 (Resize / Padding / Rembg)。

### Phase 3: 資料流與審核 (Week 3)

* [ ] 將生成結果寫入 Firestore。
* [ ] 實作前端 `Download` 按鈕。
* [ ] 測試「審核 -> 上架」流程。

### Phase 4: 優化與部署 (Week 4)

* [ ] 優化動態貼圖 (APNG) 的生成效果。
* [ ] 部署至 Firebase Hosting。
* [ ] 域名綁定與最終測試。
