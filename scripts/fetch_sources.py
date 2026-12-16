#!/usr/bin/env python3
"""Fetch all 22 official primary sources (15 SEC EDGAR + 7 Macro/Industry/BIS),
compute SHA-256 digests, archive raw files into raw_cache/, and update public/data/sources.json.
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import gzip
import hashlib
import io
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "public" / "data"
RAW_CACHE_DIR = ROOT_DIR / "raw_cache"
SOURCES_JSON_PATH = DATA_DIR / "sources.json"

MAX_SOURCE_RECORDS = 100
SEC_TARGET_FORMS = {"10-K", "10-Q", "8-K", "6-K", "20-F"}
SEC_REQUEST_INTERVAL_SEC = 0.25

SEC_COMPANIES: list[dict[str, str]] = [
    {"ticker": "MSFT", "layer": "L2 雲端", "cik": "0000789019", "name": "Microsoft Corp."},
    {"ticker": "GOOGL", "layer": "L2 雲端", "cik": "0001652044", "name": "Alphabet Inc."},
    {"ticker": "AMZN", "layer": "L2 雲端", "cik": "0001018724", "name": "Amazon.com Inc."},
    {"ticker": "META", "layer": "L2 雲端", "cik": "0001326801", "name": "Meta Platforms Inc."},
    {"ticker": "ORCL", "layer": "L2 雲端", "cik": "0001341439", "name": "Oracle Corp."},
    {"ticker": "NVDA", "layer": "L1 / L3", "cik": "0001045810", "name": "NVIDIA Corp."},
    {"ticker": "AMD", "layer": "L3 晶片", "cik": "0000002488", "name": "Advanced Micro Devices"},
    {"ticker": "AVGO", "layer": "L3 晶片", "cik": "0001730168", "name": "Broadcom Inc."},
    {"ticker": "MU", "layer": "L4 記憶體", "cik": "0000723125", "name": "Micron Technology Inc."},
    {"ticker": "TSM", "layer": "L6 代工", "cik": "0001046179", "name": "TSMC ADR"},
    {"ticker": "AMAT", "layer": "L7a 設備", "cik": "0000006951", "name": "Applied Materials Inc."},
    {"ticker": "LRCX", "layer": "L7a 設備", "cik": "0000707549", "name": "Lam Research Corp."},
    {"ticker": "KLAC", "layer": "L7a 設備", "cik": "0000319201", "name": "KLA Corp."},
    {"ticker": "ASML", "layer": "L7a 設備", "cik": "0000937966", "name": "ASML Holding N.V."},
    {"ticker": "CRWV", "layer": "反射性", "cik": "0001769628", "name": "CoreWeave Inc."},
]


def taipei_now() -> dt.datetime:
    tz_taipei = dt.timezone(dt.timedelta(hours=8))
    return dt.datetime.now(tz_taipei)


def default_period_key(now: dt.datetime) -> str:
    iso = now.isocalendar()
    return f"{iso.year}-W{iso.week:02d}"


def sha256_hex(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()


def parse_sec_submissions(raw_bytes: bytes, today: dt.date) -> str:
    """Inspect top 30 filings in filings.recent; flag 10-day new filings among target forms."""
    data = json.loads(raw_bytes.decode("utf-8", errors="replace"))
    recent = data.get("filings", {}).get("recent", {})
    forms: list[str] = recent.get("form", [])[:30]
    dates: list[str] = recent.get("filingDate", [])[:30]

    cutoff = today - dt.timedelta(days=10)
    new_matches: list[str] = []
    latest_summary = "無近期申報紀錄"

    for idx, (form, fdate_str) in enumerate(zip(forms, dates)):
        if idx == 0:
            latest_summary = f"最新申報：{form} ({fdate_str})"
        if form not in SEC_TARGET_FORMS:
            continue
        try:
            fdate = dt.date.fromisoformat(fdate_str)
        except ValueError:
            continue
        if fdate >= cutoff:
            new_matches.append(f"{form} ({fdate_str})")

    if new_matches:
        return f"★ 近10日有新申報：{', '.join(new_matches[:5])}"
    return latest_summary


def parse_treasury_csv(raw_bytes: bytes) -> str:
    """Parse latest row date, 10Y and 2Y Treasury yields from daily-treasury-rates CSV."""
    text = raw_bytes.decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(text))
    rows = [r for r in reader if r.get("Date")]
    if not rows:
        return "CSV 無有效資料列"

    # Treasury CSV is usually newest-first; sort by parsed MM/DD/YYYY date to be certain
    def parse_date(row: dict[str, str]) -> dt.date:
        raw_d = row.get("Date", "").strip()
        for fmt in ("%m/%d/%Y", "%Y-%m-%d"):
            try:
                return dt.datetime.strptime(raw_d, fmt).date()
            except ValueError:
                continue
        return dt.date.min

    latest = max(rows, key=parse_date)
    y10 = latest.get("10 Yr", "N/A").strip()
    y2 = latest.get("2 Yr", "N/A").strip()
    return f"最新日期 {latest.get('Date', 'N/A')}｜10Y: {y10}%｜2Y: {y2}%"


def parse_twse_tsmc(raw_bytes: bytes) -> str:
    """Parse TSMC (2330) latest monthly revenue and YoY change from TWSE OpenAPI."""
    items = json.loads(raw_bytes.decode("utf-8", errors="replace"))
    if not isinstance(items, list):
        return "TWSE 回傳格式非陣列"

    for row in items:
        code = str(row.get("公司代號", "")).strip()
        if code == "2330":
            ym = str(row.get("資料年月", "")).strip()
            rev = str(row.get("營業收入-當月營收", "N/A")).strip()
            mom = str(row.get("營業收入-上月比較增減(%)", "N/A")).strip()
            yoy = str(row.get("營業收入-去年同月增減(%)", "N/A")).strip()
            return f"台積電 (2330) {ym} 當月營收 {rev} 仟元（MoM {mom}%, YoY {yoy}%）"
    return "未於 TWSE 清單尋獲 2330 資料"


def parse_bis_recent(raw_bytes: bytes) -> str:
    """Parse count and top 3 document numbers + titles from Federal Register BIS API."""
    data = json.loads(raw_bytes.decode("utf-8", errors="replace"))
    count = data.get("count", 0)
    results = data.get("results", [])[:3]
    if not results:
        return f"近14日共 {count} 筆 BIS 公告（無新增條目）"
    summaries = [
        f"{item.get('document_number', 'N/A')} {str(item.get('title', ''))[:65]}"
        for item in results
    ]
    return f"近14日共 {count} 筆：{'；'.join(summaries)}"


def parse_bis_23529(raw_bytes: bytes) -> str:
    """Parse corrections array length for Federal Register document 2026-23529."""
    data = json.loads(raw_bytes.decode("utf-8", errors="replace"))
    corrections = data.get("corrections")
    corr_len = len(corrections) if isinstance(corrections, list) else 0
    return f"corrections 陣列長度：{corr_len}（遠端算力新規更正追蹤）"


def build_macro_sources(today: dt.date) -> list[dict[str, Any]]:
    year = today.year
    since14 = (today - dt.timedelta(days=14)).isoformat()
    return [
        {
            "ticker": "UST",
            "layer": "外生｜利率",
            "name": f"美國財政部 {year} 每日殖利率曲線 CSV",
            "url": (
                f"https://home.treasury.gov/resource-center/data-chart-center/"
                f"interest-rates/daily-treasury-rates.csv/{year}/all"
                f"?type=daily_treasury_yield_curve&field_tdr_date_value={year}&page&_format=csv"
            ),
            "filename": f"treasury_yield_curve_{year}.csv",
            "parser": parse_treasury_csv,
        },
        {
            "ticker": "WTI",
            "layer": "外生｜能源",
            "name": "EIA WTI 月度油價歷史檔",
            "url": "https://www.eia.gov/dnav/pet/hist_xls/RWTCM.xls",
            "filename": "eia_wti_RWTCM.xls",
            "parser": lambda b: f"原始歷史 XLS 快取歸檔完成（{len(b):,} bytes）",
        },
        {
            "ticker": "BRENT",
            "layer": "外生｜能源",
            "name": "EIA Brent 每日油價官方頁",
            "url": "https://www.eia.gov/dnav/pet/hist/RBRTED.htm",
            "filename": "eia_brent_RBRTED.htm",
            "parser": lambda b: f"每日油價官方頁歸檔完成（{len(b):,} bytes）",
        },
        {
            "ticker": "2330.TW",
            "layer": "L6 / L2",
            "name": "臺灣證券交易所 上市公司每月營業收入 OpenAPI",
            "url": "https://openapi.twse.com.tw/v1/opendata/t187ap05_L",
            "filename": "twse_t187ap05_L.json",
            "parser": parse_twse_tsmc,
        },
        {
            "ticker": "SEAJ",
            "layer": "L7a 設備",
            "name": "SEAJ 日本製半導體設備 3MMA 歷史檔",
            "url": "https://www.seaj.or.jp/statistics/89972134349027.xls",
            "filename": "seaj_3mma.xls",
            "parser": lambda b: f"SEAJ 設備歷史 XLS 歸檔完成（{len(b):,} bytes）",
        },
        {
            "ticker": "BIS",
            "layer": "外生｜管制",
            "name": "Federal Register BIS 近 14 日新規 API",
            "url": (
                "https://www.federalregister.gov/api/v1/documents.json"
                f"?conditions%5Bpublication_date%5D%5Bgte%5D={since14}"
                "&conditions%5Bagencies%5D%5B%5D=industry-and-security-bureau&per_page=20"
            ),
            "filename": "fr_bis_recent_14d.json",
            "parser": parse_bis_recent,
        },
        {
            "ticker": "FR-23529",
            "layer": "外生｜管制",
            "name": "Federal Register 2026-23529 遠端算力新規更正追蹤",
            "url": "https://www.federalregister.gov/api/v1/documents/2026-23529.json",
            "filename": "fr_2026_23529.json",
            "parser": parse_bis_23529,
        },
    ]


def fetch_single_source(
    url: str,
    headers: dict[str, str],
    cache_path: Path,
    timeout: int = 30,
) -> tuple[int, bytes, str | None]:
    req = urllib.request.Request(url, headers=headers, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read()
            if resp.headers.get("Content-Encoding", "").lower() == "gzip":
                raw = gzip.decompress(raw)
            status = getattr(resp, "status", 200)
            cache_path.parent.mkdir(parents=True, exist_ok=True)
            cache_path.write_bytes(raw)
            return int(status), raw, None
    except urllib.error.HTTPError as exc:
        body = exc.read() if hasattr(exc, "read") else b""
        cache_path.parent.mkdir(parents=True, exist_ok=True)
        cache_path.write_bytes(body)
        return int(exc.code), body, None
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        return 0, b"", str(exc)


def run_fetch(period_key: str, dry_run: bool = False) -> list[dict[str, Any]]:
    now = taipei_now()
    today = now.date()
    sec_user_agent = os.getenv("SEC_USER_AGENT", "AIResearchMonitor research@example.com").strip()
    if not sec_user_agent:
        sec_user_agent = "AIResearchMonitor research@example.com"

    run_cache_dir = RAW_CACHE_DIR / period_key
    run_cache_dir.mkdir(parents=True, exist_ok=True)

    new_records: list[dict[str, Any]] = []

    print(f"[fetch_sources] 開始抓取 22 個官方一手來源（期數：{period_key}）")

    # A. 15 SEC EDGAR companies
    sec_headers = {
        "User-Agent": sec_user_agent,
        "Accept-Encoding": "gzip",
        "Accept": "application/json",
    }
    for idx, company in enumerate(SEC_COMPANIES):
        ticker = company["ticker"]
        cik = company["cik"]
        url = f"https://data.sec.gov/submissions/CIK{cik}.json"
        cache_file = run_cache_dir / f"sec_{ticker}_CIK{cik}.json"

        status, content, err = fetch_single_source(url, sec_headers, cache_file)
        digest = sha256_hex(content) if content else ""
        if err:
            note = f"抓取失敗：{err}"
        elif status == 200:
            try:
                note = parse_sec_submissions(content, today)
            except Exception as parse_exc:
                note = f"HTTP 200 但解析失敗：{parse_exc}"
        else:
            note = f"HTTP {status} 非預期回應"

        record = {
            "id": f"{period_key}-{ticker}-{now.strftime('%H%M%S')}",
            "fetchedAt": now.isoformat(timespec="seconds"),
            "periodKey": period_key,
            "sourceType": "SEC_EDGAR",
            "ticker": ticker,
            "layer": company["layer"],
            "name": f"{company['name']} (CIK {cik})",
            "url": url,
            "httpStatus": status,
            "sha256": digest,
            "note": note,
        }
        new_records.append(record)
        print(f"  [SEC {idx + 1:02d}/15] {ticker:<5} HTTP={status} | {note}")

        if idx < len(SEC_COMPANIES) - 1:
            time.sleep(SEC_REQUEST_INTERVAL_SEC)

    # B. 7 Macro / Industry / BIS Official Sources
    macro_headers = {
        "User-Agent": sec_user_agent,
        "Accept": "*/*",
    }
    macro_sources = build_macro_sources(today)
    for idx, src in enumerate(macro_sources):
        cache_file = run_cache_dir / src["filename"]
        status, content, err = fetch_single_source(src["url"], macro_headers, cache_file)
        digest = sha256_hex(content) if content else ""
        if err:
            note = f"抓取失敗：{err}"
        elif status == 200:
            try:
                note = src["parser"](content)
            except Exception as parse_exc:
                note = f"HTTP 200 但解析失敗：{parse_exc}"
        else:
            note = f"HTTP {status} 非預期回應"

        record = {
            "id": f"{period_key}-{src['ticker']}-{now.strftime('%H%M%S')}",
            "fetchedAt": now.isoformat(timespec="seconds"),
            "periodKey": period_key,
            "sourceType": "MACRO_OFFICIAL",
            "ticker": src["ticker"],
            "layer": src["layer"],
            "name": src["name"],
            "url": src["url"],
            "httpStatus": status,
            "sha256": digest,
            "note": note,
        }
        new_records.append(record)
        print(f"  [官源 {idx + 1:02d}/07] {src['ticker']:<8} HTTP={status} | {note}")

    # Save latest summary into raw_cache/latest_summary.json for run_diligence.py
    summary_payload = {
        "periodKey": period_key,
        "fetchedAt": now.isoformat(timespec="seconds"),
        "totalSources": len(new_records),
        "successCount": sum(1 for r in new_records if 200 <= r["httpStatus"] < 300),
        "records": new_records,
    }
    RAW_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    (RAW_CACHE_DIR / "latest_summary.json").write_text(
        json.dumps(summary_payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    if dry_run:
        print("[fetch_sources] dry-run 模式：不寫入 public/data/sources.json")
        return new_records

    existing: list[dict[str, Any]] = []
    if SOURCES_JSON_PATH.exists():
        try:
            loaded = json.loads(SOURCES_JSON_PATH.read_text(encoding="utf-8"))
            if isinstance(loaded, list):
                existing = loaded
        except json.JSONDecodeError:
            existing = []

    merged = (new_records + existing)[:MAX_SOURCE_RECORDS]
    SOURCES_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
    SOURCES_JSON_PATH.write_text(
        json.dumps(merged, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"[fetch_sources] 已更新 {SOURCES_JSON_PATH}（目前共保留 {len(merged)} 筆，最新在上）")
    return new_records


def main() -> int:
    parser = argparse.ArgumentParser(description="抓取 22 個官方一手來源並更新 sources.json")
    parser.add_argument(
        "--period-override",
        default="",
        help="手動指定期數代碼（例如 2026-W52）；留空則自動計算台北時間 ISO 週次",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="僅測試抓取並輸出至 raw_cache/，不寫入 public/data/sources.json",
    )
    args = parser.parse_args()

    period_key = args.period_override.strip() or default_period_key(taipei_now())
    run_fetch(period_key=period_key, dry_run=args.dry_run)
    return 0


if __name__ == "__main__":
    sys.exit(main())
