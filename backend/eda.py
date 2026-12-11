import csv
import json
import os
import statistics
from typing import Dict, Any, Optional


def analyze_csv(file_path: str, max_rows: int = 5000) -> Optional[Dict[str, Any]]:
    """
    Safely analyzes a CSV file using pure Python and returns structured EDA statistics:
    - row_count, column_count, headers
    - missing_by_column: [{ name, eksik, doluluk }]
    - numeric_summary: [{ column, count, mean, min, max }]
    """
    if not file_path or not os.path.isfile(file_path):
        return None
    if not file_path.lower().endswith(".csv"):
        return None

    try:
        with open(file_path, mode="r", encoding="utf-8-sig", errors="replace", newline="") as f:
            sample = f.read(2048)
            f.seek(0)
            try:
                dialect = csv.Sniffer().sniff(sample, delimiters=",;\t|")
            except csv.Error:
                dialect = csv.excel

            reader = csv.reader(f, dialect)
            headers = next(reader, None)
            if not headers:
                return None

            headers = [h.strip() or f"Sütun_{i+1}" for i, h in enumerate(headers)]
            col_count = len(headers)
            missing_counts = [0] * col_count
            numeric_values = [[] for _ in range(col_count)]
            unique_values = [set() for _ in range(col_count)]
            row_count = 0

            for row in reader:
                if row_count >= max_rows:
                    break
                if not any(cell.strip() for cell in row):
                    continue
                row_count += 1
                for i in range(col_count):
                    val = row[i].strip() if i < len(row) else ""
                    if val == "" or val.lower() in {"na", "n/a", "null", "none", "nan"}:
                        missing_counts[i] += 1
                    else:
                        if len(unique_values[i]) < 500:
                            unique_values[i].add(val)
                        try:
                            numeric_values[i].append(float(val.replace(",", ".")))
                        except ValueError:
                            pass

            missing_by_column = []
            numeric_summary = []
            for i, col in enumerate(headers):
                eksik = missing_counts[i]
                eksik_pct = round((eksik / row_count) * 100, 1) if row_count > 0 else 0.0
                missing_by_column.append({
                    "name": col[:18],
                    "full_name": col,
                    "eksik": eksik,
                    "eksik_pct": eksik_pct,
                    "unique": len(unique_values[i]),
                })

                nums = numeric_values[i]
                if len(nums) >= max(2, int((row_count - eksik) * 0.6)) and len(nums) > 0:
                    numeric_summary.append({
                        "column": col,
                        "count": len(nums),
                        "mean": round(statistics.mean(nums), 2),
                        "min": round(min(nums), 2),
                        "max": round(max(nums), 2),
                    })

            total_cells = row_count * col_count
            total_missing = sum(missing_counts)
            completeness = round(((total_cells - total_missing) / total_cells) * 100, 1) if total_cells > 0 else 100.0

            return {
                "row_count": row_count,
                "column_count": col_count,
                "completeness_pct": completeness,
                "missing_by_column": missing_by_column[:12],
                "numeric_summary": numeric_summary[:6],
            }
    except Exception:
        return None


def preview_csv_file(file_path: str, limit: int = 15) -> Dict[str, Any]:
    with open(file_path, mode="r", encoding="utf-8-sig", errors="replace", newline="") as f:
        sample = f.read(2048)
        f.seek(0)
        try:
            dialect = csv.Sniffer().sniff(sample, delimiters=",;\t|")
        except csv.Error:
            dialect = csv.excel

        reader = csv.reader(f, dialect)
        headers = next(reader, [])
        rows = []
        for i, row in enumerate(reader):
            if i >= limit:
                break
            rows.append(row)
        return {"type": "csv", "headers": headers, "rows": rows}


def preview_notebook_file(file_path: str, max_cells: int = 20) -> Dict[str, Any]:
    with open(file_path, mode="r", encoding="utf-8", errors="replace") as f:
        nb = json.load(f)
    raw_cells = nb.get("cells", [])
    cells = []
    for c in raw_cells[:max_cells]:
        ctype = c.get("cell_type", "code")
        source = c.get("source", [])
        text = "".join(source) if isinstance(source, list) else str(source)
        cells.append({"cell_type": ctype, "source": text[:2500]})
    return {"type": "ipynb", "cells": cells, "total_cells": len(raw_cells)}


def preview_text_file(file_path: str, max_chars: int = 6000) -> Dict[str, Any]:
    with open(file_path, mode="r", encoding="utf-8", errors="replace") as f:
        content = f.read(max_chars)
    return {"type": "text", "content": content}
