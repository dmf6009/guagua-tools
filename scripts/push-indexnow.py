#!/usr/bin/env python3
"""One-click IndexNow URL submission for guagua-alvin.top and games.guagua-alvin.top.

Reads canonical URLs directly from sitemap.xml and games/sitemap.xml, verifies the
live IndexNow key file on each host, and submits the full URL batch to api.indexnow.org
(which shares submissions across Bing, Yandex, Naver, Seznam, and Yep).

Usage:
    python3 scripts/push-indexnow.py
    python3 scripts/push-indexnow.py --host main
    python3 scripts/push-indexnow.py --host games
    python3 scripts/push-indexnow.py --dry-run
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEXNOW_KEY = "a4f9c2e7b1834d6fa90e5c3b72d18e46"
INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow"

HOSTS = {
    "main": {
        "host": "guagua-alvin.top",
        "sitemap": ROOT / "sitemap.xml",
    },
    "games": {
        "host": "games.guagua-alvin.top",
        "sitemap": ROOT / "games" / "sitemap.xml",
    },
}


def parse_sitemap_urls(path: Path) -> list[str]:
    text = path.read_text(encoding="utf-8")
    return re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", text)


def verify_key_file(host: str, key: str) -> tuple[bool, str]:
    key_url = f"https://{host}/{key}.txt"
    req = urllib.request.Request(key_url, headers={"User-Agent": "GuaguaBench-IndexNow/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            body = resp.read().decode("utf-8", errors="ignore").strip()
            if resp.status == 200 and body == key:
                return True, f"HTTP 200 verified ({key_url})"
            return False, f"HTTP {resp.status} mismatch (got {body[:40]!r})"
    except urllib.error.HTTPError as exc:
        return False, f"HTTP {exc.code} for {key_url}"
    except Exception as exc:
        return False, f"Error checking {key_url}: {exc}"


def submit_indexnow(host: str, key: str, urls: list[str]) -> tuple[int, str]:
    payload = {
        "host": host,
        "key": key,
        "keyLocation": f"https://{host}/{key}.txt",
        "urlList": urls,
    }
    req = urllib.request.Request(
        INDEXNOW_ENDPOINT,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "User-Agent": "GuaguaBench-IndexNow/1.0",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            body = resp.read().decode("utf-8", errors="ignore").strip()
            return resp.status, body or "Accepted"
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="ignore").strip()
        return exc.code, body or exc.reason


def main() -> int:
    parser = argparse.ArgumentParser(description="Push Guagua Bench & AI Arcade URLs via IndexNow.")
    parser.add_argument("--host", choices=["all", "main", "games"], default="all")
    parser.add_argument("--dry-run", action="store_true", help="Print payload without sending.")
    args = parser.parse_args()

    targets = ["main", "games"] if args.host == "all" else [args.host]
    exit_code = 0

    for target in targets:
        cfg = HOSTS[target]
        host = cfg["host"]
        urls = parse_sitemap_urls(cfg["sitemap"])
        if not urls:
            print(f"[SKIP] {host}: no URLs in {cfg['sitemap']}")
            continue

        if args.dry_run:
            print(f"[DRY-RUN] {host}: {len(urls)} URLs -> keyLocation=https://{host}/{INDEXNOW_KEY}.txt")
            for u in urls[:5]:
                print(f"  - {u}")
            if len(urls) > 5:
                print(f"  ... (+{len(urls) - 5} more)")
            continue

        ok, msg = verify_key_file(host, INDEXNOW_KEY)
        if not ok:
            print(f"[ERR]  {host}: key verification failed -> {msg}")
            exit_code = 1
            continue
        print(f"[KEY]  {host}: {msg}")

        status, body = submit_indexnow(host, INDEXNOW_KEY, urls)
        if status in (200, 202):
            print(f"[OK]   {host}: submitted {len(urls)} URLs to IndexNow -> HTTP {status} ({body})")
        else:
            print(f"[FAIL] {host}: IndexNow returned HTTP {status} ({body})")
            exit_code = 1

    return exit_code


if __name__ == "__main__":
    sys.exit(main())
