"""Run with python3 -B scripts/test_highways.py. No camera requests are made."""
import unittest
from xml.etree import ElementTree as ET

try:
    from .highways import build
except ImportError:
    from highways import build


def catalog(*changes):
    root = ET.Element("CCTVList")
    ET.SubElement(root, "UpdateTime").text = "2026-12-22T09:00:00+08:00"
    group = ET.SubElement(root, "CCTVs")
    for idx, override in enumerate(changes):
        entry = ET.SubElement(group, "CCTV")
        url = f"https://cctv-ss01.thb.gov.tw/example-{idx}"
        row = {
            "CCTVID": f"CCTV-test-{idx}", "RoadName": "臺9線", "RoadClass": "3",
            "RoadDirection": "S", "LocationMile": "42K+020",
            "PositionLat": "24.8", "PositionLon": "121.6",
            "VideoStreamURL": url, "VideoImageURL": url + "/snapshot",
            "SurveillanceDescription": "公開道路",
        }
        for key, value in {**row, **override}.items():
            ET.SubElement(entry, key).text = value
    return build(ET.tostring(root, encoding="utf-8"))["items"]


class Catalog(unittest.TestCase):
    def test_public_routes(self):
        items = catalog({}, {"RoadClass": "1", "RoadName": "台61線"}, {"RoadClass": "0"},
                        {"RoadName": "國道1號"}, {"RoadClass": "5"})
        self.assertEqual([c["road"] for c in items], ["台9線", "台61線"])
        self.assertEqual(items[0]["km"], 42.02)

    def test_exclusions(self):
        items = catalog({}, *({"SurveillanceDescription": text} for text in
                             ("預設不顯示", "機房內部", "已停用", "非公開，不對外開放", "未開放")))
        self.assertEqual(len(items), 1)

    def test_endpoints_and_positions(self):
        url = "https://cctv-ss01.thb.gov.tw/example-0"
        items = catalog({}, {"VideoStreamURL": url, "VideoImageURL": url + "/snapshot"},
                        {"PositionLat": "0"}, {"PositionLon": "23.3"},
                        {"VideoImageURL": "http://example.com"},
                        {"VideoStreamURL": "https://example.com", "VideoImageURL": "https://example.com/snapshot"})
        self.assertEqual(len(items), 1)
        with self.assertRaises(ValueError):
            catalog({"PositionLon": "nan"})


if __name__ == "__main__":
    unittest.main()
