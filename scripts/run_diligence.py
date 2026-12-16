#!/usr/bin/env python3
"""Run weekly AI dual-track diligence via official google-genai SDK (Gemini 2.5 Pro + Google Search grounding),
strictly validate 13-row schema and frozen history protection, and write finalized JSON into public/data/.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from validator import (  # noqa: E402
    EXPECTED_LAYER_ORDER,
    ValidationError,
    validate_diligence_output,
    validate_frozen_periods_intact,
)

ROOT_DIR = SCRIPT_DIR.parent
DEFAULT_DATA_DIR = ROOT_DIR / "public" / "data"
DEFAULT_SUMMARY_PATH = ROOT_DIR / "raw_cache" / "latest_summary.json"
DEFAULT_MODEL = "gemini-2.5-pro"

SYSTEM_PROMPT = """你是一位頂級機構級半導體與 AI 產業雙軌盡調首席分析師。你必須嚴格遵守以下 8 項核心盡調治理規則，產出結構嚴謹、零幻覺的當週定稿 JSON：

1. 【自動上線模式與凍結歷史保護】：
   - 產出結果經本地嚴格 Schema 驗證後將直接寫入 public/data/*.json 上線。
   - 嚴禁修改、刪除或覆寫任何既有已凍結歷史期數（例如 2026-W47～2026-W51）。你只負責產出「本期最新一週」的 regime 物件、對應 13 列 dual_track 陣列，以及更新後的 checkpoints 陣列。

2. 【事實與推論分標】：
   - 所有左軌依據必須以「【事實】」開頭，僅限官方一手文件（SEC 10-K/10-Q/8-K/6-K/20-F、TWSE 公告、Federal Register BIS 公報、美國財政部殖利率、FOMC 官方聲明、EIA、SEAJ）。
   - 所有右軌雷達與市場觀察必須以「【推論】」開頭，用於研調轉引（如 TrendForce）、外媒報導、現貨報價與市場定價。

3. 【雙軌隔離原則】：
   - 左軌（稽核燈號）：僅接受官方一手來源，判定四種燈號：`▲ 超越` (lightType="exceed")、`● 符合` (lightType="meet")、`◐ 觀察` (lightType="watch")、`◆ 偏離` (lightType="deviate")。媒體或研調（如 TrendForce）不得單獨判左軌偏離紅燈。
   - 右軌（決策雷達）：可納入研調、現貨報價、信用債（CDS）與升級代理指標，radarLevel 僅限四值：`正常`、`警戒`、`黃燈預警`、`紅燈預警`。

4. 【v2.2 基準治理六步】：
   - Q1：L6（晶圓代工）與季報主導層級可沿用最近一季未被推翻之一手讀數（標記「沿用」）。
   - Q2：L4（記憶體/HBM）明訂含 NAND，研調下修預估最多撐左軌「觀察」，不得單獨判左軌偏離。
   - Q3：L8（電力）無變壓器交期官方一手讀數時預設「觀察」。
   - Q5：韓國半導體出口只記錄不入尺。
   - 暫定層級：標註「暫定」之層級（L2、L5）絕對不適用超越通則（lightType 嚴禁為 "exceed"）。
   - 治理隔離：公司高層人事、內控缺失或股權／合規訴訟等治理事件，隔離記錄於摘要與右軌雷達，不直接改判實體需求層級之左軌燈號。
   - 燈號變色屬性：changeType 必須嚴格為 `不變`、`基本面資料變化` 或 `因規則修正` 三者之一，並於 changeReason 說明原因。

5. 【固定 13 列結構與順序】：
   - 主鏈（10 列，group="主鏈"）：`L0`, `L1`, `L2`, `L3`, `L4`, `L5`, `L6`, `L7a`, `L7b`, `L8`
   - 側軌（3 列，group="側軌"）：`rate`, `reg`, `ref`
   - 嚴禁缺漏、重複或調換順序，且 regime.lights 的 exceed/meet/watch/deviate 必須精確等於 13 列統計總數（總和必為 13）。

6. 【四象限市場體制羅盤】：
   - Q1：實體強 × 金融順（主升擴張期）
   - Q2：實體弱 × 金融順（流動性撐盤期）
   - Q3：實體弱 × 金融緊（全面防禦期）
   - Q4：實體強 × 金融緊（估值壓縮／去槓桿期）

7. 【AI 五層蛋糕現金流品質否決權】：
   - 營收採 AI 相關口徑；毛利／淨利／FCF／CapEx 採全公司口徑。即使原版展望偏多，若全公司 FCF 轉負、CapEx 暴衝且雙率下滑，觸發「否決警告（高資本風險）」；若營收增速放緩、FCF 大衰退且 CapEx 激增，觸發「黃燈警告（資本效率轉弱）」。

8. 【條件化決策與免責】：
   - actionFramework 一律採「若 X 則 Y」條件式風險控管框架，絕不提供個股買賣建議或目標價。

【輸出格式要求】：
僅輸出單一合法 JSON 物件（不要任何額外解釋文字），結構如下：
{
  "regime": {
    "key": "2026-W52",
    "dateRange": "YYYY-MM-DD～MM-DD",
    "ruleVersion": "v2.2",
    "status": "已自動定稿",
    "isFrozen": false,
    "quadrantCode": "Q1|Q2|Q3|Q4",
    "quadrant": "...",
    "physicalMomentum": "...",
    "financialPressure": "...",
    "lights": {"exceed": 0, "meet": 0, "watch": 0, "deviate": 0},
    "actionFramework": "若 ... 則 ...",
    "oneLiner": "...",
    "keyEvents": ["【事實】...", "【推論】..."],
    "updatedAt": "ISO-8601+08:00"
  },
  "dual_track": [ ... 嚴格 13 筆物件，依 L0..L8, rate, reg, ref 順序 ... ],
  "checkpoints": [ ... 更新後完整查核日曆陣列 ... ]
}
"""


def taipei_now() -> dt.datetime:
    return dt.datetime.now(dt.timezone(dt.timedelta(hours=8)))


def default_period_key(now: dt.datetime) -> str:
    iso = now.isocalendar()
    return f"{iso.year}-W{iso.week:02d}"


def extract_json_object(raw_text: str) -> dict[str, Any]:
    """Extract JSON payload from Gemini output, stripping optional markdown fences."""
    cleaned = raw_text.strip()
    fence_match = re.search(r"```(?:json)?\s*(\{.*\})\s*```", cleaned, flags=re.DOTALL)
    if fence_match:
        cleaned = fence_match.group(1).strip()
    else:
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start != -1 and end != -1 and end > start:
            cleaned = cleaned[start : end + 1]
    parsed = json.loads(cleaned)
    if not isinstance(parsed, dict):
        raise ValidationError("解析後的 JSON 根節點不是物件")
    return parsed


def load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def save_json(path: Path, data: Any) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def build_user_prompt(
    period_key: str,
    now: dt.datetime,
    regime_history: list[dict[str, Any]],
    prev_dual_track: list[dict[str, Any]],
    baseline_v22: list[dict[str, Any]],
    checkpoints: list[dict[str, Any]],
    cake_data: dict[str, Any],
    fetch_summary: dict[str, Any] | None,
) -> str:
    latest_regime = regime_history[0] if regime_history else {}
    latest_period_key = latest_regime.get("key", "")
    latest_13_rows = [r for r in prev_dual_track if r.get("periodKey") == latest_period_key]

    return (
        f"請執行 {period_key} 週期之 AI 產業雙軌盡調（執行時間：{now.isoformat(timespec='seconds')}）。\n"
        f"請搭配 Google Search grounding 核實最新官方一手事件與財報進展，並嚴格對照前期（{latest_period_key}）之 13 列燈號與基準尺 v2.2。\n\n"
        f"=== 1. 前期（{latest_period_key}）體制主檔 ===\n"
        f"{json.dumps(latest_regime, ensure_ascii=False, indent=2)}\n\n"
        f"=== 2. 前期（{latest_period_key}）13 列雙軌明細 ===\n"
        f"{json.dumps(latest_13_rows, ensure_ascii=False, indent=2)}\n\n"
        f"=== 3. 基準尺 v2.2（固定 13 列順序：{EXPECTED_LAYER_ORDER}） ===\n"
        f"{json.dumps(baseline_v22, ensure_ascii=False, indent=2)}\n\n"
        f"=== 4. 現行查核日曆（請依最新開獎情況更新狀態與結果，並可新增近期新事件） ===\n"
        f"{json.dumps(checkpoints, ensure_ascii=False, indent=2)}\n\n"
        f"=== 5. 五層蛋糕財務摘要（供交叉檢視資本效率與否決風險） ===\n"
        f"{json.dumps(cake_data.get('summary', {}), ensure_ascii=False, indent=2)}\n\n"
        f"=== 6. 本次 22 個官方一手來源自動抓取摘要 ===\n"
        f"{json.dumps(fetch_summary or {'note': 'skip_fetch 模式或無新快取摘要'}, ensure_ascii=False, indent=2)}\n"
    )


def call_gemini(model_name: str, user_prompt: str) -> str:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("缺少環境變數 GEMINI_API_KEY，無法呼叫 Gemini API")

    from google import genai
    from google.genai import types

    client = genai.Client(api_key=api_key)
    response = client.models.generate_content(
        model=model_name,
        contents=user_prompt,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            tools=[types.Tool(google_search=types.GoogleSearch())],
            temperature=0.2,
        ),
    )
    if not response.text:
        raise RuntimeError("Gemini API 回傳空白內容")
    return response.text


def merge_and_write(
    data_dir: Path,
    ai_payload: dict[str, Any],
    dry_run: bool,
) -> None:
    regime_path = data_dir / "regime.json"
    dual_track_path = data_dir / "dual_track.json"
    checkpoints_path = data_dir / "checkpoints.json"

    existing_regime: list[dict[str, Any]] = load_json(regime_path)
    existing_dual_track: list[dict[str, Any]] = load_json(dual_track_path)

    new_regime = ai_payload["regime"]
    new_rows = ai_payload["dual_track"]
    new_period_key = new_regime["key"]

    # Block overwriting any existing frozen historical period
    for item in existing_regime:
        if item.get("key") == new_period_key and item.get("isFrozen") is True:
            raise ValidationError(f"期數 {new_period_key} 為已凍結歷史期數，嚴禁覆寫！")

    # Prepend newest period at index 0 (replacing only if same non-frozen period reruns)
    updated_regime = [new_regime] + [
        p for p in existing_regime if p.get("key") != new_period_key
    ]
    updated_dual_track = new_rows + [
        r for r in existing_dual_track if r.get("periodKey") != new_period_key
    ]

    # Final frozen-history integrity check before writing a single byte
    validate_frozen_periods_intact(
        existing_regime=existing_regime,
        updated_regime=updated_regime,
        existing_dual_track=existing_dual_track,
        updated_dual_track=updated_dual_track,
    )

    if dry_run:
        print(
            f"[run_diligence] dry-run 驗證通過！期數 {new_period_key} "
            f"象限={new_regime['quadrantCode']} 燈號={new_regime['lights']}（不寫入檔案）"
        )
        return

    save_json(regime_path, updated_regime)
    save_json(dual_track_path, updated_dual_track)
    if "checkpoints" in ai_payload and ai_payload["checkpoints"]:
        save_json(checkpoints_path, ai_payload["checkpoints"])

    print(
        f"[run_diligence] 已通過嚴格 Schema 驗證並寫入 public/data/："
        f"{new_period_key}（{new_regime['quadrantCode']}）"
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="執行每週 AI 雙軌盡調並驗證寫入 public/data/*.json")
    parser.add_argument(
        "--period-override",
        default="",
        help="指定產出期數（例如 2026-W52）；預設自動計算台北時間 ISO 週次",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="呼叫模型並執行嚴格 Schema 驗證，但不寫入 public/data/*.json",
    )
    parser.add_argument(
        "--model",
        default=os.getenv("GEMINI_MODEL", DEFAULT_MODEL),
        help=f"Gemini 模型名稱（預設：{DEFAULT_MODEL}）",
    )
    parser.add_argument(
        "--data-dir",
        type=Path,
        default=DEFAULT_DATA_DIR,
        help="public/data 目錄路徑",
    )
    parser.add_argument(
        "--summary-path",
        type=Path,
        default=DEFAULT_SUMMARY_PATH,
        help="fetch_sources.py 產出之 latest_summary.json 路徑",
    )
    args = parser.parse_args()

    now = taipei_now()
    period_key = args.period_override.strip() or default_period_key(now)

    regime_history = load_json(args.data_dir / "regime.json")
    prev_dual_track = load_json(args.data_dir / "dual_track.json")
    baseline_v22 = load_json(args.data_dir / "baseline_v22.json")
    checkpoints = load_json(args.data_dir / "checkpoints.json")
    cake_data = load_json(args.data_dir / "cake.json")

    fetch_summary = load_json(args.summary_path) if args.summary_path.exists() else None

    user_prompt = build_user_prompt(
        period_key=period_key,
        now=now,
        regime_history=regime_history,
        prev_dual_track=prev_dual_track,
        baseline_v22=baseline_v22,
        checkpoints=checkpoints,
        cake_data=cake_data,
        fetch_summary=fetch_summary,
    )

    print(f"[run_diligence] 呼叫 {args.model}（啟用 Google Search grounding），期數：{period_key}")
    raw_text = call_gemini(args.model, user_prompt)
    ai_payload = extract_json_object(raw_text)

    validate_diligence_output(ai_payload)
    merge_and_write(data_dir=args.data_dir, ai_payload=ai_payload, dry_run=args.dry_run)
    return 0


if __name__ == "__main__":
    sys.exit(main())
