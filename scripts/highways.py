"""Build assets/highways.json from the THB open CCTV feed or a saved XML file.

Run python3 scripts/highways.py daily, or pass the path to an existing XML.
Source terms and attribution: https://thbapp.thb.gov.tw/opendata/
"""

import argparse
import json
import re
import xml.etree.ElementTree as ET
from datetime import date
from pathlib import Path
from urllib.request import urlopen


SOURCE = "https://cctv-maintain.thb.gov.tw/opendataCCTVs.xml"
DEST = Path(__file__).resolve().parents[1] / "assets/highways.json"
STREAM = re.compile(r"https://cctv-ss\d+\.thb\.gov\.tw(?::443)?/[\w.+()-]+")
MILE = re.compile(r"(\d+)[Kk]\+(\d{1,3})")
BRANCHES = "甲乙丙丁戊己庚辛壬癸"
ROUTE = rf"[台臺]\d+[{BRANCHES}]?線?"


def sort_key(item):
    number, suffix = re.fullmatch(r"台(\d+)(.*)", item["road"]).groups()
    branch = 0 if suffix.startswith("線") else 1 + BRANCHES.index(suffix[0])
    return int(number), branch, suffix, item["km"], item["id"]


def place(description, road, meters):
    # Strip inventory codes, installation details and duplicate direction tags.
    text = description.split("|")[0].replace("（", "(").replace("）", ")").strip()
    text = re.sub(r"^快速公路\d+號|^(?:南向北|北向南)(?=\()", "", text)
    text = re.sub(r"^CCTV-[A-Z\d.-]+-(?=\d?[\u4e00-\u9fff])", "", text)
    text = re.sub(r"^重點路段\d+ 車流監看\s*|^\d{3}(?=.{2}[市縣])", "", text)
    text = re.sub(r"\((?:[NSEWwC]|[順逆]樁?|[東西南北][向上下行]?|照CMS|原桿件[^)]*)\)", "", text)
    text = re.sub(r"[順逆][樁椿]路側(?:立桿)?|，(?:附掛|監看|中央分隔島立桿).*", "", text)
    text = re.sub(r"(?:，中央分隔島)?CMS.*|^\d{3}\s+|^\d+\.\d+(?=[南北][上下])", "", text)
    # Keep both road numbers for intersections identified by two mileposts.
    if len(MILE.findall(text)) > 1:
        text = MILE.sub("", text)
    else:
        text = re.sub(rf"(?:{ROUTE}[- ]*)?(?:[東西南北]向)?\d+[Kk]\+\d+(?:-\d+)?", "", text)
    text = re.sub(r"^(?:T-?\d+線?-?)?\d+(?:\.\d+)?[Kk](?:\.\d+)?\s*", "", text)
    text = re.sub(rf"^{ROUTE}-|\((?:門架)?\)", "", text).replace("(;", " ")
    text = re.sub(r"^\((.+)\)$", r"\1", text.strip(" -。，"))
    text = re.sub(r"\s+|=|(?<!\d)-", " ", text).strip()
    if not re.search(r"[\u4e00-\u9fff]", text) or re.fullmatch(
            r"[順逆]樁?|[東西南北][向上下]?(?:路側)?|順向|平面|橋下|門架上", text):
        return f"{road} {meters // 1000}K+{meters % 1000:03d}"
    return text.replace("(", "（").replace(")", "）")


def build(data):
    root = ET.fromstring(data)
    updated = date.fromisoformat(root.findtext("{*}UpdateTime")[:10])
    items = []
    seen = set()
    for node in root.findall("{*}CCTVs/{*}CCTV"):
        row = {field.tag.split("}")[-1]: (field.text or "").strip() for field in node}
        # 1 = provincial expressway, 3 = provincial highway. Exclude freeways
        # and local roads that share the same open-data feed.
        if row.get("RoadClass") not in {"1", "3"}:
            continue
        road = row.get("RoadName", "").replace("臺", "台")
        if not re.fullmatch(rf"台\d+[{BRANCHES}]?線.*", road):
            continue
        description = row.get("SurveillanceDescription", "")
        if re.search("[不未](?:顯示|開放|對外|公開)|機房內部|已停用|已下架", description):
            continue
        url = row.get("VideoStreamURL", "")
        snap = row.get("VideoImageURL", "")
        if not STREAM.fullmatch(url) or snap != url + "/snapshot" or url in seen:
            continue
        try:
            lat, lng = float(row["PositionLat"]), float(row["PositionLon"])
        except (KeyError, ValueError):
            continue
        if not (20.5 <= lat <= 26.5 and 118 <= lng <= 124):
            continue
        # A few locations report "+0". The stream path includes the milepost.
        match = MILE.fullmatch(row.get("LocationMile", "")) or MILE.search(url)
        if not match:
            continue
        meters = int(match[1]) * 1000 + int(match[2])
        direction = row.get("RoadDirection", "")
        code = row["CCTVID"].removeprefix("CCTV-").replace("-", "").lower()
        items.append({
            "id": "h" + code,
            "lat": lat, "lng": lng,
            "road": road, "km": meters / 1000 if meters % 1000 else meters // 1000,
            "dir": direction if re.fullmatch(r"[NSEW]{1,2}", direction) else "",
            "name": place(description, road, meters),
            "url": url, "snap": snap,
        })
        seen.add(url)
    ids = {item["id"] for item in items}
    if not items or len(ids) != len(items) or any(not re.fullmatch("h[a-z0-9]+", i) for i in ids):
        raise ValueError("Missing cameras or invalid camera IDs, keeping the previous index")
    return {"source": SOURCE, "updated": updated.isoformat(), "items": sorted(items, key=sort_key)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("xml", nargs="?", type=Path, help="use a saved XML instead of downloading")
    args = parser.parse_args()
    if args.xml:
        data = args.xml.read_bytes()
    else:
        with urlopen(SOURCE, timeout=60) as response:
            data = response.read()
    index = build(data)
    DEST.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")) + "\n",
                    encoding="utf-8")
    print(f"{index['updated']} · {len(index['items'])} cameras · {DEST.name}")


if __name__ == "__main__":
    main()
