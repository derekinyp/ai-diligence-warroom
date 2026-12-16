"""Strict schema & governance validator for AI Diligence War Room JSON outputs."""

from __future__ import annotations

from typing import Any

EXPECTED_LAYER_ORDER: list[str] = [
    "L0",
    "L1",
    "L2",
    "L3",
    "L4",
    "L5",
    "L6",
    "L7a",
    "L7b",
    "L8",
    "rate",
    "reg",
    "ref",
]

MAIN_CHAIN_LAYERS = set(EXPECTED_LAYER_ORDER[:10])
SIDE_TRACK_LAYERS = set(EXPECTED_LAYER_ORDER[10:])
PROVISIONAL_LAYERS = {"L2", "L5"}

VALID_QUADRANTS = {"Q1", "Q2", "Q3", "Q4"}
VALID_LIGHT_TYPES = {"exceed", "meet", "watch", "deviate"}
VALID_CHANGE_TYPES = {"不變", "基本面資料變化", "因規則修正"}
VALID_RADAR_LEVELS = {"正常", "警戒", "黃燈預警", "紅燈預警"}
VALID_QUALITY_STATUSES = {"pass", "warn", "veto", "na"}


class ValidationError(ValueError):
    """Raised when generated diligence JSON violates schema or governance rules."""


def _require_non_empty_str(obj: dict[str, Any], field: str, ctx: str) -> str:
    val = obj.get(field)
    if not isinstance(val, str) or not val.strip():
        raise ValidationError(f"[{ctx}] 缺少必填非空字串欄位：{field}")
    return val


def validate_regime_entry(entry: Any) -> None:
    if not isinstance(entry, dict):
        raise ValidationError("regime 單期資料必須為 JSON 物件")

    ctx = f"regime:{entry.get('key', 'UNKNOWN')}"
    for field in (
        "key",
        "dateRange",
        "ruleVersion",
        "status",
        "quadrantCode",
        "quadrant",
        "physicalMomentum",
        "financialPressure",
        "actionFramework",
        "oneLiner",
        "updatedAt",
    ):
        _require_non_empty_str(entry, field, ctx)

    if not isinstance(entry.get("isFrozen"), bool):
        raise ValidationError(f"[{ctx}] isFrozen 必須為布林值")

    if entry["quadrantCode"] not in VALID_QUADRANTS:
        raise ValidationError(
            f"[{ctx}] quadrantCode 無效：{entry['quadrantCode']}，必須為 {sorted(VALID_QUADRANTS)}"
        )

    lights = entry.get("lights")
    if not isinstance(lights, dict):
        raise ValidationError(f"[{ctx}] lights 必須為物件")

    total = 0
    for key in ("exceed", "meet", "watch", "deviate"):
        val = lights.get(key)
        if not isinstance(val, int) or isinstance(val, bool) or val < 0:
            raise ValidationError(f"[{ctx}] lights.{key} 必須為非負整數")
        total += val

    if total != 13:
        raise ValidationError(f"[{ctx}] lights 四燈總和必須為 13，目前為 {total}")

    key_events = entry.get("keyEvents")
    if not isinstance(key_events, list) or not all(
        isinstance(e, str) and e.strip() for e in key_events
    ):
        raise ValidationError(f"[{ctx}] keyEvents 必須為非空字串陣列")


def validate_dual_track_period_rows(rows: Any, expected_period_key: str) -> dict[str, int]:
    """Validate a single period's 13-row dual-track payload and return computed light counts."""
    if not isinstance(rows, list):
        raise ValidationError("dual_track 期別明細必須為陣列")

    if len(rows) != 13:
        raise ValidationError(
            f"dual_track 期別 {expected_period_key} 必須剛好為 13 列，目前為 {len(rows)} 列"
        )

    actual_order = [r.get("layerId") if isinstance(r, dict) else None for r in rows]
    if actual_order != EXPECTED_LAYER_ORDER:
        raise ValidationError(
            f"dual_track 13 列層級順序錯誤！\n預期：{EXPECTED_LAYER_ORDER}\n實際：{actual_order}"
        )

    counts = {"exceed": 0, "meet": 0, "watch": 0, "deviate": 0}

    for idx, row in enumerate(rows):
        if not isinstance(row, dict):
            raise ValidationError(f"dual_track 第 {idx} 列必須為 JSON 物件")

        layer_id = row["layerId"]
        ctx = f"dual_track:{expected_period_key}:{layer_id}"

        period_key = _require_non_empty_str(row, "periodKey", ctx)
        if period_key != expected_period_key:
            raise ValidationError(
                f"[{ctx}] periodKey ({period_key}) 與主檔期數 ({expected_period_key}) 不符"
            )

        for field in (
            "layerName",
            "group",
            "prevLight",
            "currLight",
            "lightType",
            "changeType",
            "changeReason",
            "factBasis",
            "radarLevel",
            "radarLabel",
            "radarNote",
        ):
            _require_non_empty_str(row, field, ctx)

        expected_group = "主鏈" if layer_id in MAIN_CHAIN_LAYERS else "側軌"
        if row["group"] != expected_group:
            raise ValidationError(
                f"[{ctx}] group 應為 '{expected_group}'，實際為 '{row['group']}'"
            )

        light_type = row["lightType"]
        if light_type not in VALID_LIGHT_TYPES:
            raise ValidationError(f"[{ctx}] lightType 無效：{light_type}")

        # v2.2 governance rule: provisional layers (L2, L5) cannot receive 'exceed'
        if layer_id in PROVISIONAL_LAYERS and light_type == "exceed":
            raise ValidationError(
                f"[{ctx}] 違反 v2.2 治理規則：標註「暫定」之層級（{layer_id}）不適用超越通則（exceed）"
            )

        if row["changeType"] not in VALID_CHANGE_TYPES:
            raise ValidationError(f"[{ctx}] changeType 無效：{row['changeType']}")

        if row["radarLevel"] not in VALID_RADAR_LEVELS:
            raise ValidationError(f"[{ctx}] radarLevel 無效：{row['radarLevel']}")

        counts[light_type] += 1

    return counts


def validate_diligence_output(payload: Any) -> None:
    """Validate the full AI-generated weekly diligence JSON payload before writing to disk."""
    if not isinstance(payload, dict):
        raise ValidationError("AI 輸出根節點必須為 JSON 物件")

    if "regime" not in payload or "dual_track" not in payload:
        raise ValidationError("AI 輸出缺少必填頂層鍵：regime 或 dual_track")

    regime_entry = payload["regime"]
    dual_track_rows = payload["dual_track"]

    validate_regime_entry(regime_entry)
    computed_counts = validate_dual_track_period_rows(
        dual_track_rows, expected_period_key=regime_entry["key"]
    )

    if regime_entry["lights"] != computed_counts:
        raise ValidationError(
            f"regime.lights ({regime_entry['lights']}) 與 13 列明細統計 ({computed_counts}) 不一致"
        )

    if "checkpoints" in payload and payload["checkpoints"] is not None:
        validate_checkpoints(payload["checkpoints"])


def validate_checkpoints(items: Any) -> None:
    if not isinstance(items, list) or len(items) == 0:
        raise ValidationError("checkpoints 必須為非空陣列")
    for idx, item in enumerate(items):
        if not isinstance(item, dict):
            raise ValidationError(f"checkpoints[{idx}] 必須為物件")
        ctx = f"checkpoints[{idx}]"
        for field in (
            "id",
            "date",
            "event",
            "layer",
            "category",
            "falsificationCondition",
            "status",
            "outcome",
        ):
            _require_non_empty_str(item, field, ctx)
        if item["category"] not in {"主鏈", "外生"}:
            raise ValidationError(f"[{ctx}] category 必須為 '主鏈' 或 '外生'")
        if item["status"] not in {"已開獎", "待開獎"}:
            raise ValidationError(f"[{ctx}] status 必須為 '已開獎' 或 '待開獎'")
        if not isinstance(item.get("triggeredFalsification"), bool):
            raise ValidationError(f"[{ctx}] triggeredFalsification 必須為布林值")


def validate_frozen_periods_intact(
    existing_regime: list[dict[str, Any]],
    updated_regime: list[dict[str, Any]],
    existing_dual_track: list[dict[str, Any]],
    updated_dual_track: list[dict[str, Any]],
) -> None:
    """Guarantee that frozen historical periods (e.g. W47~W51) are never altered or deleted."""
    frozen_keys = {
        p["key"] for p in existing_regime if isinstance(p, dict) and p.get("isFrozen") is True
    }
    if not frozen_keys:
        return

    existing_regime_by_key = {p["key"]: p for p in existing_regime if p["key"] in frozen_keys}
    updated_regime_by_key = {p["key"]: p for p in updated_regime if p.get("key") in frozen_keys}

    for key in sorted(frozen_keys):
        if key not in updated_regime_by_key:
            raise ValidationError(f"嚴禁刪除已凍結歷史期數：{key}")
        if updated_regime_by_key[key] != existing_regime_by_key[key]:
            raise ValidationError(f"嚴禁修改已凍結歷史期數主檔：{key}")

        old_rows = [r for r in existing_dual_track if r.get("periodKey") == key]
        new_rows = [r for r in updated_dual_track if r.get("periodKey") == key]
        if old_rows != new_rows:
            raise ValidationError(f"嚴禁修改已凍結歷史期數 13 列明細：{key}")
