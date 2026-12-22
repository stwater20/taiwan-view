#!/usr/bin/env python3
"""Build a public traffic bulletin from Police Broadcasting Service, data.gov.tw/dataset/15221."""

import argparse
import hashlib
import html
from html.parser import HTMLParser
from http.client import HTTPException
import json
from pathlib import Path
import re
import sys
from datetime import datetime, timedelta, timezone
from urllib.request import urlopen


API = "https://rtr.pbs.gov.tw/NMP103_PbsWS/resources/roadData/opendata"
PAGE = "https://www.pbs.gov.tw/pbs-road"
TW = timezone(timedelta(hours=8))
REGIONS = {"A": "全臺", "N": "北部", "M": "中部", "S": "南部", "E": "東部"}
ASSETS = Path(__file__).resolve().parents[1] / "assets"
# National incident classification remains available even if the camera
# index cannot be reached. A named road alone does not supply a location.
ROADS = {f"國道{n}號" for n in (1,2,3,4,5,6,8,10)}
ROADS.update(("國道2甲", "國道3甲", "國道1號五股楊梅高架道路", "國道1號汐止五股高架道路"))
for filename in ("freeways.json", "highways.json"):
    path = ASSETS / filename
    if path.is_file():
        ROADS.update(c["road"] for c in json.loads(path.read_text(encoding="utf-8"))["items"])

# Fold width for digits and Latin characters without changing Chinese punctuation.
WIDTH = str.maketrans({n: n - 0xfee0 for n in range(0xff01, 0xff5f)
                       if chr(n).isalnum() or chr(n) in "－＋／＠"})
PRIVATE = re.compile(
    r"https?://\S+|www\.\S+|[\w.+-]+@[\w.-]+"
    r"|(?:聯絡人|聯繫人|姓名|電話|手機|住址|身分證|車牌|車號|LINE\s*ID)[^，。；;、,]*"
    r"|[\u4e00-\u9fff〇○某]{1,4}(?:先生|小姐|女士|太太|同學)"
    r"|[A-Z][12]\d{8}"
    r"|(?:\+?886[- .]?|\(?0)[2-9]\d?\)?(?:[ .-]?\d){7,8}(?:#\d+)?"
    r"|(?<!\d)(?!(?:[01]\d|2[0-3])[0-5]\d-(?:[01]\d|2[0-3])[0-5]\d)\d{3,4}[- ]\d{4}(?!\d)"
    r"|(?<![A-Z0-9])(?:[A-Z]{2,3}[- ]?\d{2,4}|\d{2,4}[- ]?[A-Z]{2,3}|"
    r"(?:[A-Z]\d|\d[A-Z])-\d{3,4}|\d{3,4}-(?:[A-Z]\d|\d[A-Z]))(?<!KM)(?![A-Z0-9])", re.I)


def clean(text):
    text = re.sub(r"<[^>]*>", " ", html.unescape(text or "")).translate(WIDTH)
    return " ".join(PRIVATE.sub("〔遮蔽〕", text).split())


def timestamp(value):
    # The public page uses ROC years, the feed uses Gregorian dates and seven
    # fractional digits in happentime. Keep Taipei time independent of runner TZ.
    value = re.sub(r"^(\d{3})-", lambda m: str(int(m[1]) + 1911) + "-", value)
    return datetime.fromisoformat(value.split(".")[0]).replace(tzinfo=TW)


def road_name(area, detail, km):
    text = (area + " " + detail).replace("臺", "台")
    match = re.search(r"(國道|國|台)\s*(\d{1,3})([甲乙丙丁戊己庚辛]?)", text)
    if not match:
        return ""
    prefix, number, branch = match.groups()
    if prefix == "台":
        road = f"台{number}{branch}線"
    else:
        road = f"國道{number}" + (branch or "號")
        if road == "國道1號" and re.search(r"高架|汐五|五楊", area):
            if "五楊" in text or "五股楊梅" in text or (km is not None and km >= 33):
                road += "五股楊梅高架道路"
            elif "汐五" in text or "汐止五股" in text or km is not None:
                road += "汐止五股高架道路"
            else:
                return ""
    return road if road in ROADS else ""


def distance(text):
    match = re.search(r"(?<![\d.])(\d{1,3}(?:\.\d+)?)\s*(?:至\s*\d+(?:\.\d+)?)?"
                      r"\s*(?:公里|km|k(?:\s*\+\s*(\d{1,3}))?)", text, re.I)
    if not match or re.search(r"回堵|車流|綿延|長度|壅塞|速度", text[max(0, match.start()-6):match.start()]):
        return None
    return round(float(match[1]) + int(match[2] or 0) / 1000, 3)


def coordinates(row):
    try:
        lat, lng = float(row.get("y1")), float(row.get("x1"))
        if 21 < lat < 27 and 118 < lng < 123:
            return round(lat, 6), round(lng, 6)
    except (ValueError, TypeError):
        pass
    return None, None


def report(row, now):
    at = timestamp(row["happendate"] + " " + row["happentime"])
    updated = timestamp(row["modDttm"]) if row.get("modDttm") else None
    if max(at, updated or at) > now + timedelta(minutes=5):
        return None
    kind, detail = clean(row["roadtype"]), clean(row["comment"])
    if not kind or not detail:
        return None
    area = clean(row.get("areaNm") or row.get("road")) or REGIONS.get(row.get("region"), "全臺")
    area = area.replace("((", " (").replace("))", ")")
    direction = clean(row.get("direction"))
    km = distance(row.get("mile") or detail)
    road = road_name(area, detail, km)
    closed = bool(re.search(r"封閉|封路|封鎖|管制|交管|禁止通行|不開放通行|中斷|禁行", kind + detail))
    status = re.sub(r"(?:預計|預定|估計|預估)[^。，,；;*]{0,20}(?:排除|結束|解除管制)"
                    r"|(?:未|待|將|前往|協助|進行|儘速|加速)(?:排除|結束|解除管制)"
                    r"|(?:排除|結束)中", "", detail)
    cleared = bool(row.get("canceled") or re.search(
        r"排除|已解除|解除管制|恢復正常通行|已恢復通車|結束(?!時間)|處理完畢", status))
    # HTML has no per-item modification time. Retain ongoing works only when
    # the public bulletin explicitly marks them as continuing.
    ongoing = row.get("ongoing") and not cleared and (closed or "施工" in kind)
    if (updated or at) < now - timedelta(hours=6) and not ongoing:
        return None
    lat, lng = coordinates(row)
    key = row.get("UID") or "|".join((at.isoformat(), kind, area, direction, str(km), detail))
    return dict(id=hashlib.blake2s(key.encode(), digest_size=8).hexdigest(),
                at=at.isoformat(), updated=updated.isoformat() if updated else None,
                area=area, road=road, dir=direction, km=km, kind=kind, detail=detail,
                closed=closed, cleared=cleared, lat=lat, lng=lng)


class Bulletin(HTMLParser):
    """Extract only traffic columns, never the source or reporter column."""
    def __init__(self):
        super().__init__()
        self.rows = []
        self.row = None
        self.column = None
        self.status = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = attrs.get("class", "").split()
        if tag == "tr" and "road-row" in classes:
            self.row = {}
        elif self.row is not None:
            if tag == "td":
                self.column = attrs.get("data-th")
            if tag == "span" and any(c.startswith("status-") for c in classes):
                self.status = True
                if "status-canceled" in classes or "status-cleared" in classes:
                    self.row["canceled"] = True
                if "status-continued" in classes:
                    self.row["ongoing"] = True

    def handle_data(self, text):
        if self.column in ("類別", "地點", "路況說明", "日期", "時間") and not self.status:
            self.row[self.column] = self.row.get(self.column, "") + text

    def handle_endtag(self, tag):
        if tag == "span":
            self.status = False
        if tag == "td":
            self.column = None
        if tag == "tr" and self.row is not None:
            row = self.row
            self.row = None
            place = " ".join(row.get("地點", "").translate(WIDTH).split())
            match = re.search(r"\[([^\]]*)\]\s*([^\d\s]*)(.*)", place)
            if match:
                area, direction, mile = match.groups()
                self.rows.append(dict(roadtype=row["類別"], areaNm=area or place.split()[0],
                                      direction=direction, mile=mile, comment=row["路況說明"],
                                      happendate=row["日期"].strip(), happentime=row["時間"].strip(),
                                      ongoing=row.get("ongoing"), canceled=row.get("canceled")))


def parse(data, source, now):
    """Parse downloaded bytes or local test fixtures with an explicit reference time."""
    if source == API:
        rows = json.loads(data)["result"]
        if not isinstance(rows, list) or not rows:
            raise ValueError("Empty traffic API")
        newest = max(timestamp(r["modDttm"]) for r in rows if r.get("modDttm"))
    else:
        page = data.decode("utf-8-sig") if isinstance(data, bytes) else data
        meta = re.search(r"本頁更新時間[：:]\s*([\d-]+ [\d:]+)", page)
        if not meta:
            raise ValueError("Missing bulletin timestamp")
        newest = timestamp(meta[1])
        parser = Bulletin()
        parser.feed(page)
        parser.close()
        rows = parser.rows
    if not now - timedelta(hours=1) <= newest <= now + timedelta(minutes=5):
        raise ValueError("Stale or future traffic bulletin")
    items = {}
    for row in rows:
        item = report(row, now)
        if item:
            items[item["id"]] = item
    if not items:
        raise ValueError("No current reports")
    ordered = sorted(items.values(), key=lambda r: (r["updated"] or r["at"], r["at"]), reverse=True)
    return {"fetched": now.isoformat(timespec="seconds"), "published": newest.isoformat(),
            "source": source, "items": ordered}


def download(url):
    with urlopen(url, timeout=15) as response:
        return response.read(5_000_000)


def collect(now, fetch=download):
    try:
        return parse(fetch(API), API, now)
    except (OSError, HTTPException, ValueError, TypeError, KeyError, AttributeError) as exc:
        print(f"Police API unavailable ({type(exc).__name__}), trying the bulletin.", file=sys.stderr)
        return parse(fetch(PAGE), PAGE, now)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    now = datetime.now(TW)
    if args.output.is_file():
        existing = json.loads(args.output.read_text(encoding="utf-8"))
    else:
        existing = {}
    result = collect(now)
    if existing.get("published", "") > result["published"] and existing["published"] <= now.isoformat():
        raise ValueError("Refusing an older bulletin")
    if (existing.get("published") == result["published"] and existing.get("items") == result["items"]
            and timestamp(existing["fetched"]) > now - timedelta(minutes=20)):
        print("No changes since last check")
        sys.exit(0)
    args.output.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n",
                           encoding="utf-8")
    print(f"PBS {result['source']} · {len(result['items'])} reports · {result['fetched']}")
