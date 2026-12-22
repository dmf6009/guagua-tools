#!/usr/bin/env python3
"""Run real 1-shot Guagua Bench captures for Claude Opus 5.6 & Claude Sonnet 5.6
using the local logged-in `claude` CLI (OAuth / Keychain in your macOS Terminal).

Usage:
    python3 scripts/run-claude-56-bench.py
    python3 scripts/run-claude-56-bench.py --suites black-hole-shader,christmas-supercar,pelican-bicycle,svg-precision
    python3 scripts/run-claude-56-bench.py --workers 2
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import re
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_JSON = ROOT / "data" / "benchmarks.json"
TELEMETRY_OUT = Path(
    "/Users/yingnanli/.gemini/antigravity/brain/db3bca6a-0ad6-4b32-9475-7cf26269018f/scratch/claude-56-telemetry.json"
)

DEFAULT_MODELS = [
    "claude-opus-5-6",
    "claude-sonnet-5-6",
]

SUITE_PRIORITY = [
    "black-hole-shader",
    "christmas-supercar",
    "pelican-bicycle",
    "svg-precision",
    "spinning-hexagon",
    "one-shot-arcade",
    "ui-dashboard",
]

OUTPUT_SUFFIX = (
    "\n\nIMPORTANT OUTPUT FORMAT: Return ONLY the complete, self-contained HTML document "
    "starting with <!doctype html> and ending with </html>. Do NOT include markdown fences "
    "or any commentary before or after the HTML."
)


def extract_html(raw: str) -> str:
    text = raw.strip()
    # Strip markdown fences if model included them
    m = re.search(r"```(?:html)?\s*\n(.*?)```", text, flags=re.S | re.I)
    if m and ("<html" in m.group(1).lower() or "<!doctype" in m.group(1).lower()):
        text = m.group(1).strip()
    # Slice from <!doctype or <html to </html>
    start = re.search(r"(<!doctype\s+html|<html\b)", text, flags=re.I)
    end = list(re.finditer(r"</html>", text, flags=re.I))
    if start and end:
        return text[start.start() : end[-1].end()].strip() + "\n"
    return ""


def check_auth() -> bool:
    p = subprocess.run(
        ["claude", "auth", "status"],
        capture_output=True,
        text=True,
        timeout=15,
    )
    out = (p.stdout or "") + (p.stderr or "")
    try:
        info = json.loads(p.stdout)
        if info.get("loggedIn"):
            print(f"[auth] OK: logged in via {info.get('authMethod')} ({info.get('email', 'account')})")
            return True
    except Exception:
        pass
    print("[auth] Claude CLI is not logged in in this shell:")
    print(out.strip())
    print("Please run `claude` -> `/login` first, then re-run this script.")
    return False


def run_one(suite_id: str, prompt: str, model_id: str, effort: str, force: bool) -> dict:
    out_path = ROOT / "benchmarks" / suite_id / f"{model_id}.html"
    if out_path.exists() and not force:
        existing = out_path.read_text(errors="ignore")
        if "</html>" in existing.lower() and len(existing) > 1000:
            lines = existing.count("\n")
            print(f"[skip] {suite_id} / {model_id} already exists ({lines} lines)")
            return {
                "suite": suite_id,
                "model": model_id,
                "status": "skipped_existing",
                "lines": lines,
                "path": str(out_path),
            }

    full_prompt = prompt.strip() + OUTPUT_SUFFIX
    cmd = [
        "claude",
        "-p",
        "--model",
        model_id,
        "--tools",
        "",
        "--effort",
        effort,
        "--output-format",
        "json",
        "--no-session-persistence",
    ]
    print(f"[start] {suite_id} / {model_id} (effort={effort}) ...", flush=True)
    t0 = time.time()
    try:
        proc = subprocess.run(
            cmd,
            input=full_prompt,
            capture_output=True,
            text=True,
            timeout=600,
        )
    except subprocess.TimeoutExpired:
        dt = round(time.time() - t0, 1)
        print(f"[FAIL] {suite_id} / {model_id}: timeout after {dt}s", flush=True)
        return {"suite": suite_id, "model": model_id, "status": "timeout", "duration_s": dt}

    dt = round(time.time() - t0, 1)
    stdout = (proc.stdout or "").strip()
    stderr = (proc.stderr or "").strip()

    try:
        payload = json.loads(stdout)
    except Exception:
        print(f"[FAIL] {suite_id} / {model_id} ({dt}s): non-JSON output: {stdout[:200]} {stderr[:200]}", flush=True)
        return {
            "suite": suite_id,
            "model": model_id,
            "status": "parse_error",
            "duration_s": dt,
            "error": (stdout[:300] + " " + stderr[:300]).strip(),
        }

    if payload.get("is_error"):
        err = payload.get("result", "unknown error")
        print(f"[FAIL] {suite_id} / {model_id} ({dt}s): {err[:220]}", flush=True)
        return {
            "suite": suite_id,
            "model": model_id,
            "status": "api_error",
            "duration_s": dt,
            "error": str(err)[:400],
        }

    raw_text = str(payload.get("result") or "")
    cleaned = extract_html(raw_text)
    if not cleaned:
        print(f"[FAIL] {suite_id} / {model_id} ({dt}s): incomplete HTML (len={len(raw_text)})", flush=True)
        return {
            "suite": suite_id,
            "model": model_id,
            "status": "incomplete_html",
            "duration_s": dt,
            "raw_len": len(raw_text),
            "preview": raw_text[:200],
        }

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(cleaned, encoding="utf-8")
    lines = cleaned.count("\n")
    ext_urls = re.findall(r"https?://[^\s\"'<>)]+", cleaned)
    api_s = round((payload.get("duration_api_ms") or payload.get("duration_ms") or dt * 1000) / 1000.0, 1)
    model_usage = payload.get("modelUsage") or {}
    actual_models = list(model_usage.keys())
    print(
        f"[DONE] {suite_id} / {model_id}: {lines} lines, {api_s}s, ext_urls={len(ext_urls)}, models={actual_models}",
        flush=True,
    )
    return {
        "suite": suite_id,
        "model": model_id,
        "status": "ok",
        "lines": lines,
        "bytes": len(cleaned.encode("utf-8")),
        "duration_s": api_s,
        "wall_s": dt,
        "ext_urls": ext_urls,
        "actual_models": actual_models,
        "cost_usd": payload.get("total_cost_usd"),
        "usage": payload.get("usage"),
        "path": str(out_path),
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--models", default=",".join(DEFAULT_MODELS))
    parser.add_argument("--suites", default=",".join(SUITE_PRIORITY))
    parser.add_argument("--workers", type=int, default=2)
    parser.add_argument("--effort", default="high")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()

    if not check_auth():
        return 1

    data = json.loads(DATA_JSON.read_text(encoding="utf-8"))
    prompts = {s["id"]: s["prompt"] for s in data["suites"]}

    models = [m.strip() for m in args.models.split(",") if m.strip()]
    suites = [s.strip() for s in args.suites.split(",") if s.strip()]

    jobs = []
    for s in suites:
        if s not in prompts:
            print(f"[warn] unknown suite: {s}")
            continue
        for m in models:
            jobs.append((s, prompts[s], m))

    print(f"Running {len(jobs)} real 1-shot captures with {args.workers} workers...")
    results = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
        futs = [ex.submit(run_one, s, p, m, args.effort, args.force) for s, p, m in jobs]
        for f in concurrent.futures.as_completed(futs):
            results.append(f.result())

    TELEMETRY_OUT.parent.mkdir(parents=True, exist_ok=True)
    existing = []
    if TELEMETRY_OUT.exists():
        try:
            existing = json.loads(TELEMETRY_OUT.read_text(encoding="utf-8"))
        except Exception:
            existing = []
    # Merge by (suite, model)
    merged = {(r["suite"], r["model"]): r for r in existing if isinstance(r, dict)}
    for r in results:
        merged[(r["suite"], r["model"])] = r
    TELEMETRY_OUT.write_text(json.dumps(list(merged.values()), indent=2, ensure_ascii=False), encoding="utf-8")

    ok = sum(1 for r in results if r["status"] in ("ok", "skipped_existing"))
    print(f"\nFinished: {ok}/{len(results)} succeeded. Telemetry saved to {TELEMETRY_OUT}")
    return 0 if ok == len(results) else 2


if __name__ == "__main__":
    raise SystemExit(main())
