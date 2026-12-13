"""Fetch latest public Steam Build IDs for all games in assets/config.js
and write assets/builds.json (only changes when build IDs actually change).
Uses public https://api.steamcmd.net/v1/info/<appid> (no auth required)."""

import json
import re
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONFIG_JS = ROOT / "assets" / "config.js"
OUT_JSON = ROOT / "assets" / "builds.json"


def parse_games_from_config(text: str) -> dict[str, int]:
    """Extract {mod_id: appid} from window.SITE.mods in config.js."""
    games: dict[str, int] = {}
    # Match each mod block: <id>: { ... store: ".../app/<appid>/" ... }
    for m in re.finditer(
        r"^\s{4}([a-z0-9_]+):\s*\{(.*?)^\s{4}\},",
        text,
        flags=re.MULTILINE | re.DOTALL,
    ):
        mod_id, block = m.group(1), m.group(2)
        sm = re.search(r"store\.steampowered\.com/app/(\d+)", block)
        if sm:
            games[mod_id] = int(sm.group(1))
    return games


def fetch_latest_build(appid: int) -> tuple[str | None, int | None]:
    """Return (buildid, timeupdated) for the public branch, or (None, None) on failure."""
    url = f"https://api.steamcmd.net/v1/info/{appid}"
    req = urllib.request.Request(url, headers={"User-Agent": "TripleT-Translate-BuildCheck/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    pub = (
        data.get("data", {})
        .get(str(appid), {})
        .get("depots", {})
        .get("branches", {})
        .get("public", {})
    )
    bid = pub.get("buildid")
    ts = pub.get("timeupdated")
    return (str(bid) if bid else None, int(ts) if ts else None)


def main() -> int:
    games = parse_games_from_config(CONFIG_JS.read_text(encoding="utf-8"))
    if not games:
        print("ERROR: no games found in config.js", file=sys.stderr)
        return 1

    prev = {}
    if OUT_JSON.exists():
        try:
            prev = json.loads(OUT_JSON.read_text(encoding="utf-8")).get("games", {})
        except Exception:
            prev = {}

    result = {}
    ok_count = 0
    for mod_id, appid in games.items():
        bid, ts = None, None
        for attempt in range(2):
            try:
                bid, ts = fetch_latest_build(appid)
                if bid:
                    break
            except Exception as e:
                print(f"  WARN {mod_id} ({appid}) attempt {attempt + 1}: {e}", file=sys.stderr)
                time.sleep(1.5)
        if bid:
            ok_count += 1
            entry = {"appid": appid, "build": bid}
            if ts:
                entry["updated"] = ts
            result[mod_id] = entry
            print(f"  OK   {mod_id:16s} appid={appid:<8d} latest={bid}")
        elif mod_id in prev:
            result[mod_id] = prev[mod_id]
            print(f"  KEEP {mod_id:16s} (kept previous {prev[mod_id].get('build')})")
        else:
            print(f"  MISS {mod_id:16s} appid={appid}")
        time.sleep(0.25)

    # Only rewrite file if builds changed or file doesn't exist yet (avoids noisy git commits)
    if result == prev and OUT_JSON.exists():
        print(f"No build changes ({ok_count}/{len(games)} checked).")
        return 0

    payload = {
        "checkedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "games": result,
    }
    OUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUT_JSON.name} ({ok_count}/{len(games)} fetched).")
    return 0 if ok_count > 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
