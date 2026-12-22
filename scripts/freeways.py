#!/usr/bin/env python3
"""Refresh assets/freeways.json with python3 scripts/freeways.py [local-CCTV.xml]."""

import argparse
import hashlib
import json
import re
import sys
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from http.client import HTTPException
from pathlib import Path
from urllib.request import urlopen


SOURCE = "https://data.gov.tw/dataset/37665"
FEED = "https://tisvcloud.freeway.gov.tw/history/motc20/CCTV.xml"
MAP = "https://1968.freeway.gov.tw"
MAP_FEED = (MAP + "/api/getStaticFreeWayData?action=cctv&version=20170814103000"
            "&area=A&isgis=true&diff_update=1")
OUTPUT = Path(__file__).resolve().parents[1] / "assets" / "freeways.json"
SECTIONS = OUTPUT.with_name("sections.json")
TAIWAN = timezone(timedelta(hours=8))
RESTRICTED = re.compile(r"[不未](?:顯示|開放|對外|公開)|機房內部|已停用|已下架")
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


def camera_id(camera):
    # CCTVID is stable across host changes. Mile markers and coordinates can repeat.
    return "f" + hashlib.blake2s(camera.encode(), digest_size=5).hexdigest()


def finish(source, updated, items):
    if not items or len({item["id"] for item in items}) != len(items):
        raise ValueError("Missing or duplicate freeway camera IDs")
    return {"source": source, "updated": updated, "items": sorted(items, key=sort_key)}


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
        if RESTRICTED.search(" ".join(fields.values())):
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
        items.append({
            "id": camera_id(camera),
            "lat": round(lat, 6), "lng": round(lng, 6), "road": road,
            "km": (km * 1000 + metres) / 1000 if metres else km, "dir": direction,
            "name": fields["Start"] + "－" + fields["End"], "url": url, "snap": snap,
        })
    return finish(SOURCE, updated, items)


def route(code, km):
    if code == "N1H":
        return "國道1號汐止五股高架道路" if km < 32.99 else "國道1號五股楊梅高架道路"
    if code in ("N2A", "N3A"):
        return f"國道{code[1]}甲"
    if code.isdigit():
        return f"國道{code}號"
    return None


def map_catalog(payload):
    """1968 carries the same cameras but omits the XML's road section names."""
    data = json.loads(payload)
    if data.get("status") is not True or data.get("action") != "cctv":
        raise ValueError("Invalid 1968 response")
    updated = datetime.strptime(data["version"], "%Y%m%d%H%M%S").date().isoformat()
    # Only include IDs verified in the NFB open-data feed. The 1968 map also
    # contains duplicate feeds and other roads. Never publish its raw records.
    names = json.loads(SECTIONS.read_text(encoding="utf-8"))
    previous = {}
    if OUTPUT.is_file():
        previous = {row["id"]: row for row in json.loads(OUTPUT.read_text(encoding="utf-8"))["items"]}
    items = []
    for row in data["response"]["cctv"]:
        camera = row.get("uniqueid")
        if not camera or row.get("enabled") != 1 or row.get("restricted"):
            continue
        if any(RESTRICTED.search(v) for v in row.values() if isinstance(v, str)):
            continue
        key = camera_id(camera)
        old = previous.get(key, {})
        name = old.get("name") or names.get(key)
        direction = {"北向": "N", "南向": "S", "東向": "E", "西向": "W"}.get(row.get("web_direction"))
        if not name or RESTRICTED.search(name) or not direction:
            continue
        try:
            lat, lng = float(row["latitude"]), float(row["longitude"])
            metres = int(row["mileage"])
            url, snap = image_urls(row["videourl"])
        except (KeyError, TypeError, ValueError):
            continue
        if not location_ok(camera, lat, lng) or not 0 <= metres <= 500_000:
            continue
        km = metres / 1000 if metres % 1000 else metres // 1000
        road = route(str(row.get("freewayid")), km)
        if not road:
            continue
        items.append({
            "id": key, "lat": round(lat, 6), "lng": round(lng, 6),
            "road": old.get("road") or road, "km": km, "dir": direction,
            "name": name, "url": url, "snap": snap,
        })
    return finish(MAP + "/roadcctv", updated, items)


def download(url):
    with urlopen(url, timeout=15) as response:
        return response.read()


def refresh():
    try:
        return catalog(download(FEED))
    except (OSError, HTTPException, ET.ParseError, ValueError, TypeError, KeyError) as exc:
        print(f"NFB XML unavailable ({type(exc).__name__}), using the 1968 map.", file=sys.stderr)
        return map_catalog(download(MAP_FEED))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("xml", nargs="?", type=Path, help="Local copy of the NFB feed")
    args = parser.parse_args()
    data = catalog(args.xml.read_bytes()) if args.xml else refresh()
    OUTPUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n",
                      encoding="utf-8")
    print(f"{data['updated']} · {len(data['items'])} cameras · {OUTPUT.name}")


if __name__ == "__main__":
    main()
