#!/usr/bin/env python3
"""Fill eval cases with expected answers computed from the sample database."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CASES = ROOT / "evals" / "cases.json"
DB = ROOT / "data" / "store.sqlite"


def main() -> None:
    cases = json.loads(CASES.read_text())
    conn = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    conn.row_factory = sqlite3.Row
    for case in cases:
        if case["kind"] != "answer":
            continue
        rows = [dict(row) for row in conn.execute(case["gold_sql"]).fetchall()]
        case["expected_rows"] = rows
        if case["match"] == "scalar":
            case["expected"] = list(rows[0].values())[0]
        elif case["match"] == "label":
            case["expected"] = list(rows[0].values())[0]
        elif case["match"] in {"ordered_labels", "set_labels"}:
            case["expected"] = [list(row.values())[0] for row in rows]
    conn.close()
    CASES.write_text(json.dumps(cases, indent=2) + "\n")
    print(f"Updated {CASES}")


if __name__ == "__main__":
    main()
