# AI 產業雙軌盡調與五層蛋糕財務戰情室

> **100% GitHub 原生全自動架構（Git-as-Database + GitHub Actions + GitHub Pages）**  
> 不依賴 Google Sheets、Google Apps Script 或外部資料庫，每週由 GitHub Actions 自動抓取 22 個官方一手來源、呼叫 Gemini 2.5 Pro（啟用 Google Search grounding）完成雙軌盡調與嚴格 Schema 驗證，自動提交 `public/data/*.json` 並重新部署至 GitHub Pages。

---

## 系統架構與檔案清單

- **前端技術棧**：React 19 + TypeScript + Vite 6（`base: './'` 支援任意子路徑部署）+ Tailwind CSS v4 + Recharts 3 + Lucide Icons。
- **Git-as-Database（`public/data/`）**：
  - `public/data/regime.json`：每週體制羅盤與週報主檔（最新期永遠排於陣列 `index 0`，目前已內建凍結歷史期數 `2026-W51`～`2026-W47`）。
  - `public/data/dual_track.json`：歷期固定 13 列雙軌監測明細（`L0`～`L8`、`rate`、`reg`、`ref`）。
  - `public/data/cake.json`：AI 五層蛋糕財務矩陣（32 家核心企業、現金流品質否決權）。
  - `public/data/baseline_v22.json`：13 列基準預期尺 v2.2 與相對 v2.1 異動（Q1–Q4）。
  - `public/data/checkpoints.json`：關鍵查核日曆與打臉條件。
  - `public/data/sources.json`：22 個官方一手來源快取清冊（保留最近 100 筆，最新在上）。
- **自動化後端（`scripts/`）**：
  - `scripts/fetch_sources.py`：抓取 15 家 SEC EDGAR（含合規 `User-Agent` 與 0.25 秒限流間隔）＋ 7 個總經／產業／BIS 官源，計算 SHA-256，原始檔歸檔於 `raw_cache/`（90 天 Artifact，不進入 Git），更新 `public/data/sources.json`。
  - `scripts/run_diligence.py`：使用官方 `google-genai` SDK 呼叫 `gemini-2.5-pro`（啟用 Google Search grounding），內建完整 8 條盡調治理規則，通過 `scripts/validator.py` 驗證後寫入 `public/data/*.json`。
  - `scripts/validator.py` & `scripts/test_validator.py`：強制校驗 13 列結構順序、暫定層級（L2/L5）禁用超越通則、四燈加總一致與歷史凍結期數防篡改。
- **雲端排程與部署（`.github/workflows/`）**：
  - `weekly-pipeline.yml`：台北時間每週一 06:15（UTC `15 22 * * 0`）自動執行，支援 `workflow_dispatch` 手動觸發（附 `dry_run`、`period_override`、`skip_fetch`）。
  - `deploy-pages.yml`：每次 `main` 分支更新或 `Weekly AI Diligence Pipeline` 完成後自動 `npm run build` 並部署至 GitHub Pages。

---

## 本機開發與啟動方式

### 1. 啟動前端戰情室
```bash
npm install
npm run dev
```

編譯正式版並本機預覽：
```bash
npm run build
npm run preview
```

### 2. 執行 Python 自動化管線與單元測試
```bash
python3 -m pip install -r scripts/requirements.txt

# 語法檢查與 13 列結構驗證器單元測試
python3 -m py_compile scripts/fetch_sources.py scripts/run_diligence.py scripts/validator.py
python3 -m unittest scripts/test_validator.py

# 測試抓取 22 個官方一手來源（dry-run 不改寫 sources.json）
SEC_USER_AGENT="YourName your.email@example.com" python3 scripts/fetch_sources.py --dry-run

# 測試 AI 雙軌盡調（dry-run 驗證產出但不覆寫 public/data/）
GEMINI_API_KEY="your-gemini-api-key" python3 scripts/run_diligence.py --dry-run --period-override 2026-W52
```

---

## GitHub 倉庫設定與自動部署步驟

### 1. 推送程式碼至新的 GitHub 倉庫
```bash
git remote add origin https://github.com/<你的帳號>/<新倉庫名稱>.git
git branch -M main
git push -u origin main
```

### 2. 設定 GitHub Repository Secrets
前往倉庫 `Settings` → `Secrets and variables` → `Actions` → `New repository secret`：

| Secret 名稱 | 是否必填 | 說明 |
| :--- | :---: | :--- |
| `GEMINI_API_KEY` | **必填** | Google AI Studio 核發之 Gemini API Key，供 `scripts/run_diligence.py` 呼叫 `gemini-2.5-pro` 與 Google Search grounding。 |
| `SEC_USER_AGENT` | 選填 | SEC EDGAR 合規識別字串（建議格式：`YourName your.email@domain.com`），未設定時預設使用 `AIResearchMonitor research@example.com`。 |

> **選填變數（Repository Variables）**：若欲切換模型，可於 `Variables` 新增 `GEMINI_MODEL`（預設為 `gemini-2.5-pro`）。

### 3. 開啟 GitHub Pages（GitHub Actions 模式）
1. 前往倉庫 `Settings` → `Pages`。
2. 在 **Build and deployment** → **Source** 下拉選單選擇 **`GitHub Actions`**。
3. 推送到 `main` 分支（或手動於 `Actions` 分頁執行 `Deploy to GitHub Pages`）後，約 1–2 分鐘即可於 `https://<你的帳號>.github.io/<新倉庫名稱>/` 檢視線上戰情室。

### 4. 手動測試每週自動化管線
1. 前往倉庫 `Actions` 分頁，點選 **`Weekly AI Diligence Pipeline`** → **`Run workflow`**。
2. 初次測試建議勾選 `dry_run: true` 並填入 `period_override`（例如 `2026-W52`），確認 22 個官源抓取、Artifact 上傳與 Gemini Schema 驗證均通過後，再正式執行寫入。

---

## 免責聲明
本系統所展示之 AI 產業雙軌指標、體制羅盤與五層蛋糕財務統計僅供產業研究與條件化風險控管框架（若 X 則 Y）參考，不構成任何個股買賣建議或目標價。
