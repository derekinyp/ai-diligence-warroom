#!/usr/bin/env python3
"""Unit tests verifying 13-row schema enforcement, provisional layer rules, and frozen history protection."""

from __future__ import annotations

import copy
import json
import sys
import unittest
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT_DIR = SCRIPT_DIR.parent
DATA_DIR = ROOT_DIR / "public" / "data"

if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from validator import (  # noqa: E402
    EXPECTED_LAYER_ORDER,
    ValidationError,
    validate_checkpoints,
    validate_diligence_output,
    validate_dual_track_period_rows,
    validate_frozen_periods_intact,
    validate_regime_entry,
)


def make_valid_payload(period_key: str = "2026-W52") -> dict:
    rows = []
    for layer_id in EXPECTED_LAYER_ORDER:
        is_main = layer_id not in {"rate", "reg", "ref"}
        if layer_id in {"L1", "L3", "L6", "L7a"}:
            light_type, curr = "exceed", "▲ 超越"
        elif layer_id in {"L2", "L5", "rate"}:
            light_type, curr = "meet", "● 符合"
        elif layer_id in {"reg", "ref"}:
            light_type, curr = "deviate", "◆ 偏離"
        else:
            light_type, curr = "watch", "◐ 觀察"

        rows.append(
            {
                "periodKey": period_key,
                "layerId": layer_id,
                "layerName": f"{layer_id} 測試層級",
                "group": "主鏈" if is_main else "側軌",
                "prevLight": curr,
                "currLight": curr,
                "lightType": light_type,
                "changeType": "不變",
                "changeReason": "不變",
                "factBasis": "【事實】官方一手申報核實無異常。",
                "radarLevel": "正常",
                "radarLabel": "正常",
                "radarNote": "【推論】市場報價與信用利差穩定。",
            }
        )

    return {
        "regime": {
            "key": period_key,
            "dateRange": "2026-12-15～12-21",
            "ruleVersion": "v2.2",
            "status": "已自動定稿",
            "isFrozen": False,
            "quadrantCode": "Q4",
            "quadrant": "實體強 × 金融緊（估值壓縮／去槓桿期）",
            "physicalMomentum": "強",
            "financialPressure": "緊",
            "lights": {"exceed": 4, "meet": 3, "watch": 4, "deviate": 2},
            "actionFramework": "若 Oracle 未下修 CapEx，則主鏈維持支撐。",
            "oneLiner": "測試期數一句話結論。",
            "keyEvents": ["【事實】測試事件"],
            "updatedAt": "2026-12-21T06:15:00+08:00",
        },
        "dual_track": rows,
    }


class TestDiligenceValidator(unittest.TestCase):
    def test_seed_json_files_are_valid(self) -> None:
        regime = json.loads((DATA_DIR / "regime.json").read_text(encoding="utf-8"))
        dual_track = json.loads((DATA_DIR / "dual_track.json").read_text(encoding="utf-8"))
        checkpoints = json.loads((DATA_DIR / "checkpoints.json").read_text(encoding="utf-8"))

        self.assertGreaterEqual(len(regime), 4)
        self.assertEqual(regime[0]["key"], "2026-W51")

        for period in regime:
            validate_regime_entry(period)
            period_rows = [r for r in dual_track if r["periodKey"] == period["key"]]
            if period_rows:
                counts = validate_dual_track_period_rows(period_rows, period["key"])
                self.assertEqual(period["lights"], counts)

        validate_checkpoints(checkpoints)

    def test_valid_payload_passes(self) -> None:
        payload = make_valid_payload("2026-W52")
        validate_diligence_output(payload)

    def test_rejects_missing_row(self) -> None:
        payload = make_valid_payload()
        payload["dual_track"].pop()  # Only 12 rows left
        with self.assertRaisesRegex(ValidationError, "必須剛好為 13 列"):
            validate_diligence_output(payload)

    def test_rejects_wrong_layer_order(self) -> None:
        payload = make_valid_payload()
        payload["dual_track"][0], payload["dual_track"][1] = (
            payload["dual_track"][1],
            payload["dual_track"][0],
        )
        with self.assertRaisesRegex(ValidationError, "層級順序錯誤"):
            validate_diligence_output(payload)

    def test_rejects_missing_required_field(self) -> None:
        payload = make_valid_payload()
        payload["dual_track"][3]["factBasis"] = "   "
        with self.assertRaisesRegex(ValidationError, "缺少必填非空字串欄位：factBasis"):
            validate_diligence_output(payload)

    def test_rejects_provisional_layer_exceed(self) -> None:
        payload = make_valid_payload()
        # L2 is at index 2 and is provisional under v2.2
        payload["dual_track"][2]["lightType"] = "exceed"
        payload["regime"]["lights"] = {"exceed": 5, "meet": 2, "watch": 4, "deviate": 2}
        with self.assertRaisesRegex(ValidationError, "不適用超越通則"):
            validate_diligence_output(payload)

    def test_rejects_invalid_radar_level(self) -> None:
        payload = make_valid_payload()
        payload["dual_track"][0]["radarLevel"] = "超級紅燈"
        with self.assertRaisesRegex(ValidationError, "radarLevel 無效"):
            validate_diligence_output(payload)

    def test_rejects_mismatched_light_counts(self) -> None:
        payload = make_valid_payload()
        payload["regime"]["lights"] = {"exceed": 5, "meet": 2, "watch": 4, "deviate": 2}
        with self.assertRaisesRegex(ValidationError, "不一致"):
            validate_diligence_output(payload)

    def test_rejects_tampering_with_frozen_history(self) -> None:
        existing_regime = json.loads((DATA_DIR / "regime.json").read_text(encoding="utf-8"))
        existing_dual = json.loads((DATA_DIR / "dual_track.json").read_text(encoding="utf-8"))

        tampered_regime = copy.deepcopy(existing_regime)
        tampered_regime[0]["oneLiner"] = "被惡意篡改的凍結期數結論"

        with self.assertRaisesRegex(ValidationError, "嚴禁修改已凍結歷史期數主檔"):
            validate_frozen_periods_intact(
                existing_regime=existing_regime,
                updated_regime=tampered_regime,
                existing_dual_track=existing_dual,
                updated_dual_track=existing_dual,
            )


class TestFetchAndExtractionParsers(unittest.TestCase):
    def test_22_official_sources_configured(self) -> None:
        import datetime as dt
        from fetch_sources import SEC_COMPANIES, build_macro_sources

        self.assertEqual(len(SEC_COMPANIES), 15)
        self.assertEqual(len(build_macro_sources(dt.date(2026, 12, 16))), 7)

    def test_sec_recent_10_day_detection(self) -> None:
        import datetime as dt
        from fetch_sources import parse_sec_submissions

        raw_new = json.dumps(
            {
                "filings": {
                    "recent": {
                        "form": ["4", "10-Q", "8-K"],
                        "filingDate": ["2026-12-15", "2026-12-09", "2026-11-01"],
                    }
                }
            }
        ).encode("utf-8")
        note = parse_sec_submissions(raw_new, today=dt.date(2026, 12, 16))
        self.assertIn("★ 近10日有新申報：10-Q (2026-12-09)", note)

        raw_old = json.dumps(
            {
                "filings": {
                    "recent": {
                        "form": ["10-Q"],
                        "filingDate": ["2026-11-01"],
                    }
                }
            }
        ).encode("utf-8")
        note_old = parse_sec_submissions(raw_old, today=dt.date(2026, 12, 16))
        self.assertEqual(note_old, "最新申報：10-Q (2026-11-01)")

    def test_macro_parsers(self) -> None:
        from fetch_sources import (
            parse_bis_23529,
            parse_bis_recent,
            parse_treasury_csv,
            parse_twse_tsmc,
        )

        csv_bytes = (
            "Date,2 Yr,10 Yr\n12/10/2026,4.42,4.85\n12/11/2026,4.46,4.89\n"
        ).encode("utf-8")
        self.assertIn("12/11/2026｜10Y: 4.89%｜2Y: 4.46%", parse_treasury_csv(csv_bytes))

        twse_bytes = json.dumps(
            [
                {
                    "公司代號": "2330",
                    "資料年月": "11511",
                    "營業收入-當月營收": "561910000",
                    "營業收入-上月比較增減(%)": "-4.3",
                    "營業收入-去年同月增減(%)": "63.5",
                }
            ]
        ).encode("utf-8")
        self.assertIn("561910000", parse_twse_tsmc(twse_bytes))

        bis_recent = json.dumps(
            {
                "count": 2,
                "results": [
                    {"document_number": "2026-26104", "title": "Global Quantum Rule"}
                ],
            }
        ).encode("utf-8")
        self.assertIn("近14日共 2 筆", parse_bis_recent(bis_recent))

        bis_23529 = json.dumps({"corrections": [{"id": "c1"}]}).encode("utf-8")
        self.assertIn("corrections 陣列長度：1", parse_bis_23529(bis_23529))

    def test_extract_json_object_from_fenced_markdown(self) -> None:
        from run_diligence import extract_json_object

        sample = '```json\n{"regime": {"key": "2026-W52"}, "dual_track": []}\n```'
        parsed = extract_json_object(sample)
        self.assertEqual(parsed["regime"]["key"], "2026-W52")


if __name__ == "__main__":
    unittest.main(verbosity=2)
