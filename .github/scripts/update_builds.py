"""Fetch latest public Steam Build IDs and Thai Baht (THB) Store prices for all games
in assets/config.js, tracking check time separately from data changes.
Uses public https://api.steamcmd.net/v1/info/<appid> and Steam Store API (no auth)."""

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


def clean_baht(s: str) -> str:
    """Turn '฿359.00' into '฿359' while keeping '฿107.70' intact."""
    s = (s or "").strip()
    return s[:-3] if s.endswith(".00") else s


def fetch_prices_thb(appids: list[int]) -> dict[int, dict]:
    """Batch-fetch THB price_overview from Steam Store API, plus is_free fallback."""
    prices: dict[int, dict] = {}
    ids_str = ",".join(str(a) for a in appids)
    url = f"https://store.steampowered.com/api/appdetails?appids={ids_str}&cc=th&filters=price_overview"
    req = urllib.request.Request(url, headers={"User-Agent": "TripleT-Translate-BuildCheck/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except Exception as e:
        print(f"  WARN batch price fetch failed: {e}", file=sys.stderr)
        return prices

    missing_price = []
    for appid in appids:
        entry = data.get(str(appid), {})
        if not entry.get("success"):
            continue
        po = (entry.get("data") or {}).get("price_overview")
        if po and po.get("final_formatted"):
            disc = int(po.get("discount_percent") or 0)
            p: dict = {"final": clean_baht(po["final_formatted"])}
            if disc > 0:
                p["discount"] = disc
                p["initial"] = clean_baht(po.get("initial_formatted", ""))
            prices[appid] = p
        else:
            missing_price.append(appid)

    # For games without price_overview (e.g. free-to-play like Helltaker), check is_free
    for appid in missing_price:
        try:
            u2 = f"https://store.steampowered.com/api/appdetails?appids={appid}&cc=th&filters=basic"
            r2 = urllib.request.Request(u2, headers={"User-Agent": "TripleT-Translate-BuildCheck/1.0"})
            with urllib.request.urlopen(r2, timeout=15) as resp:
                d2 = json.loads(resp.read().decode("utf-8"))
            if (d2.get(str(appid), {}).get("data") or {}).get("is_free"):
                prices[appid] = {"free": True}
        except Exception:
            pass
        time.sleep(0.2)
    return prices


def main() -> int:
    games = parse_games_from_config(CONFIG_JS.read_text(encoding="utf-8"))
    if not games:
        print("ERROR: no games found in config.js", file=sys.stderr)
        return 1

    prev = {}
    previous = {}
    if OUT_JSON.exists():
        try:
            previous = json.loads(OUT_JSON.read_text(encoding="utf-8"))
            prev = previous.get("games", {})
        except Exception:
            prev = {}

    prices = fetch_prices_thb(list(games.values()))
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
            entry: dict = {"appid": appid, "build": bid}
            if ts:
                entry["updated"] = ts
        elif mod_id in prev:
            entry = {k: v for k, v in prev[mod_id].items() if k != "price"}
        else:
            entry = {"appid": appid}

        if appid in prices:
            entry["price"] = prices[appid]
        elif mod_id in prev and "price" in prev[mod_id]:
            entry["price"] = prev[mod_id]["price"]

        result[mod_id] = entry
        p_txt = (
            "FREE" if entry.get("price", {}).get("free")
            else (f"-{entry['price']['discount']}% {entry['price']['final']}" if entry.get("price", {}).get("discount") else entry.get("price", {}).get("final", "-"))
        )
        print(f"  OK   {mod_id:16s} build={entry.get('build', '-'):<10s} price={p_txt}")
        time.sleep(0.2)

    if not ok_count or not prices:
        print("::error::Steam builds or prices unavailable. Keeping previous snapshot.")
        return 1
    if ok_count < len(games) or len(prices) < len(games):
        print(f"::warning::Partial Steam data: {ok_count}/{len(games)} builds, {len(prices)}/{len(games)} prices")

    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    payload = {
        "checkedAt": now,
        "changedAt": now if result != prev else previous.get("changedAt", previous.get("checkedAt", now)),
        "games": result,
    }
    OUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUT_JSON.name} ({ok_count}/{len(games)} builds, {len(prices)}/{len(games)} prices).")
    return 0 if ok_count > 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
