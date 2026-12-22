#!/usr/bin/env python3
"""Refresh assets/freeways.json with python3 scripts/freeways.py [local-CCTV.xml]."""

import argparse
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.request import urlopen


SOURCE = "https://data.gov.tw/dataset/37665"
FEED = "https://tisvcloud.freeway.gov.tw/history/motc20/CCTV.xml"
OUTPUT = Path(__file__).resolve().parents[1] / "assets" / "freeways.json"
TAIWAN = timezone(timedelta(hours=8))
CAMERA = re.compile(
    r"https?://(cctv(?:n5|n|c|s)\.freeway\.gov\.tw)"
    r"(/abs2mjpg/bmjpg|/live-view/mjpg/video\.cgi)\?camera=([a-zA-Z0-9-]+)"
)


def image_urls(url):
    """The four NFB servers also publish a single JPEG for each MJPEG feed."""
    match = CAMERA.fullmatch(url)
    if not match:
        raise ValueError(f"Unexpected NFB stream URL: {url}")
    host, path, camera = match.groups()
    still = "/live-view/jpg/image.cgi" if path.endswith("video.cgi") else "/abs2mjpg/jpg"
    # One southern stream is still listed as HTTP. The same server supports TLS.
    base = "https://" + host
    suffix = "?camera=" + camera
    return base + path + suffix, base + still + suffix


def location_ok(camera, lat, lng):
    if not (21 < lat < 26 and 119 < lng < 123):
        return False
    # N3 307K+610 (Baihe) was placed on N1 306K+987, ~30 km away.
    # Admit it again when the source corrects the coordinates.
    return not (camera == "CCTV-N3-S-307.610-M"
                and abs(lat - 23.156349) < 0.001 and abs(lng - 120.230545) < 0.001)


def sort_key(item):
    number = int(re.match(r"國道(\d+)", item["road"])[1])
    return number, item["km"], item["road"], item["dir"], item["id"]


def catalog(xml):
    root = ET.fromstring(xml)
    if root.findtext("{*}AuthorityCode") != "NFB":
        raise ValueError("Expected the Freeway Bureau CCTV feed")
    stamp = datetime.fromisoformat(root.findtext("{*}UpdateTime"))
    updated = stamp.astimezone(TAIWAN).date().isoformat()
    items = []
    for node in root.findall("{*}CCTVs/{*}CCTV"):
        fields = {e.tag.rsplit("}", 1)[-1]: (e.text or "").strip() for e in node.iter()}
        # Some connectors use a national road's RoadID. Use the published road name.
        road = fields["RoadName"]
        if re.search(r"[不未](?:顯示|開放|對外|公開)|機房內部|已停用|已下架", " ".join(fields.values())):
            continue
        if not re.match(r"國道\d+", road):
            continue
        camera = fields["CCTVID"]
        lat, lng = float(fields["PositionLat"]), float(fields["PositionLon"])
        if not location_ok(camera, lat, lng):
            continue
        direction = fields["RoadDirection"]
        distance = re.fullmatch(r"(\d+)K\+(\d{3})", fields["LocationMile"])
        if (not camera or not fields["Start"] or not fields["End"]
                or not distance or direction not in {"N", "S", "E", "W"}):
            raise ValueError(f"Invalid NFB location for {camera}")
        km, metres = map(int, distance.groups())
        url, snap = image_urls(fields["VideoStreamURL"])
        # CCTVID is stable across host changes. Mile markers and coordinates can repeat.
        items.append({
            "id": "f" + hashlib.blake2s(camera.encode(), digest_size=5).hexdigest(),
            "lat": round(lat, 6), "lng": round(lng, 6), "road": road,
            "km": (km * 1000 + metres) / 1000 if metres else km, "dir": direction,
            "name": fields["Start"] + "－" + fields["End"], "url": url, "snap": snap,
        })
    if not items or len({item["id"] for item in items}) != len(items):
        raise ValueError("Missing or duplicate freeway camera IDs")
    return {"source": SOURCE, "updated": updated, "items": sorted(items, key=sort_key)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("xml", nargs="?", type=Path, help="Local copy of the NFB feed")
    args = parser.parse_args()
    if args.xml:
        xml = args.xml.read_bytes()
    else:
        with urlopen(FEED, timeout=30) as response:
            xml = response.read()
    data = catalog(xml)
    OUTPUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n",
                      encoding="utf-8")
    print(f"{data['updated']} · {len(data['items'])} cameras · {OUTPUT.name}")


if __name__ == "__main__":
    main()
