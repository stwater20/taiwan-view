"""Offline checks: python3 scripts/test_pbs.py"""

from datetime import datetime
import json
import unittest
from unittest.mock import Mock, patch

try:
    from . import pbs
except ImportError:
    import pbs


NOW = datetime(2026, 12, 22, 11, 36, tzinfo=pbs.TW)
ROW = dict(UID="sample1", happendate="2026-12-22", happentime="09:20:00.0000000",
           modDttm="2026-12-22 11:15:10.397", roadtype="事故", areaNm="中山高速公路-國道１號",
           direction="北上", comment="北上在97.5公里*北控:已排除*內線事故", x1="121.00149", y1="24.76664")
HTML = """<p>本頁更新時間：2026-12-22 11:35:00（每 60 秒自動更新）</p><table>
<tr class="road-row row-bg-odd">
<td data-th="類別">道路施工</td>
<td data-th="地點"><span>北部</span>&nbsp;[台９線((台北楓港))] <span>雙向</span>0 至 3.6km</td>
<td data-th="路況說明">封閉一線&lt;br&gt;車道施工<span class="status-continued">持續</span></td>
<td data-th="日期">114-12-31</td><td data-th="時間">08:34</td></tr>
<tr class="road-row row-bg-even">
<td data-th="類別">交通障礙</td>
<td data-th="地點">南部 [國道３號(福爾摩沙高速公路)] 北上15.3km</td>
<td data-th="路況說明">路面障礙<span class="status-canceled">排除</span></td>
<td data-th="日期">115-12-22</td><td data-th="時間">10:30</td>
<td data-th="消息來源">不留來源姓名</td></tr></table>"""


def feed(*rows):
    return json.dumps({"result": rows}).encode()


class Reports(unittest.TestCase):
    def setUp(self):
        roads = {"國道1號", "國道3號", "台9線", "台14甲線", "國道1號五股楊梅高架道路"}
        self.catalog = patch.object(pbs, "ROADS", roads)
        self.catalog.start()
        self.addCleanup(self.catalog.stop)

    def test_recent(self):
        old = dict(ROW, UID="old", modDttm="2026-12-22 05:35:59", happentime="03:30:00")
        new = dict(ROW, UID="new", modDttm="2026-12-22 11:25:01.07", x1="0",
                   comment="南下8K+075，事故尚未排除，預計12:00結束")
        result = pbs.parse(feed(old, ROW, ROW, new), pbs.API, NOW)
        self.assertEqual(result["fetched"], "2026-12-22T11:36:00+08:00")
        first, second = result["items"]
        self.assertEqual(first["km"], 8.075)
        self.assertIsNone(first["lat"])
        self.assertIsNone(first["lng"])
        self.assertFalse(first["cleared"])
        self.assertTrue(second["cleared"])
        self.assertEqual(second["at"], "2026-12-22T09:20:00+08:00")
        self.assertEqual(second["updated"], "2026-12-22T11:15:10+08:00")
        self.assertEqual((second["road"], second["dir"], second["km"]), ("國道1號", "北上", 97.5))
        self.assertEqual((second["lat"], second["lng"]), (24.76664, 121.00149))

    def test_fallback(self):
        stale = feed(dict(ROW, modDttm="2026-12-22 10:35:59"))
        for bad in (stale, b"invalid", b"{}", feed(), TimeoutError()):
            fetch = Mock(side_effect=[bad, HTML.encode()])
            result = pbs.collect(NOW, fetch)
            self.assertEqual(result["source"], pbs.PAGE)
            first, second = result["items"]
            self.assertEqual(first["road"], "國道3號")
            self.assertEqual(first["detail"], "路面障礙")
            self.assertTrue(first["cleared"])
            self.assertEqual(second["at"], "2025-12-31T08:34:00+08:00")
            self.assertEqual(second["km"], 0)
            self.assertTrue(second["closed"])
            self.assertEqual(second["road"], "台9線")
            self.assertIsNone(second["updated"])
            self.assertIsNone(first["lat"])
            self.assertIsNone(first["lng"])
            self.assertNotIn("不留來源姓名", str(result))
        with self.assertRaises(ValueError):
            pbs.parse(HTML.replace("11:35:00", "09:00:00"), pbs.PAGE, NOW)

    def test_redaction(self):
        secrets = ["王先生", "0912-345-678", "(02) 1234-5678", "ＡＢＣ－１２３４",
                   "1234-AB", "B1-0234", "A123456789", "test@example.org", "車號 0123"]
        for value in secrets:
            self.assertEqual(pbs.clean(value), "〔遮蔽〕")
        self.assertEqual(pbs.clean("台９線 120km 0900-1700"), "台9線 120km 0900-1700")

    def test_matching(self):
        self.assertEqual(pbs.road_name("台14甲", "", None), "台14甲線")
        self.assertEqual(pbs.road_name("國道1號高架", "*五楊*", None), "國道1號五股楊梅高架道路")
        self.assertEqual(pbs.road_name("台98線", "", 0), "")
        self.assertIsNone(pbs.distance("回堵約4公里"))


if __name__ == "__main__":
    unittest.main()
