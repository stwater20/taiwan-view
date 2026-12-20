# Taiwan View · 台灣即時影像地圖

[開啟 Taiwan View](https://taiwan-view.sectools.tw/) · [回報失效直播](https://github.com/stwater20/taiwan-view/issues)

從地圖探索 22 縣市的 63 路公開 YouTube 風景直播。點地圖上的數字放大鏡頭群，點選景點後按播放鍵，或直接點清單縮圖播放。可以搜尋地名、依縣市和景觀篩選，或用電視牆同時收看四處風景。

## 使用方式

- 按 `/` 搜尋，輸入台或臺都可找到同一地點。播放時用左右方向鍵切換相鄰的鏡頭，按 Esc 關閉。
- 地圖右側按鈕可切換街道與地形、回到本島或顯示自己的位置。手機版可向上滑動下方清單。
- 電視牆可各自換台。四格都需要手動開始播放，預設靜音。
- 收藏、電視牆選擇與主題保存在瀏覽器 localStorage。定位只用於本機計算與調整視野。沒有自設分析追蹤器或後端。
- [直接分享象山直播](https://taiwan-view.sectools.tw/#watch=z_fY1pj1VBw)。這類連結以 YouTube 影片 ID 識別直播。

## 維護

靜態 HTML、CSS 和 ES modules。執行 `python3 -m http.server 8000` 後開啟 http://localhost:8000/ 。GitHub Pages 從 main 分支根目錄發布，CNAME 指向 taiwan-view.sectools.tw。

鏡頭清單存放在 [cameras.json](cameras.json)。每筆包含影片 ID、景點、縣市、鄉鎮市區、概略經緯度、類別、提供者、YouTube 網址與選用的照片路徑。清單依人工選景順序顯示。使用前請核對原頻道的嵌入與署名要求。若頻道重新開台，更新該筆 id 與 source，並確認既有分享連結。地圖上的位置以景點為準，未必是攝影機架設點。清單中的 LIVE 表示直播來源，未持續監測連線，畫面可能延遲、暫停或因地區限制而無法播放。

## 資料來源與授權

- 影音由 [YouTube 嵌入播放器](https://developers.google.com/youtube/player_parameters)提供。作品屬各頻道，完整署名與連結見鏡頭清單。新北市觀光旅遊局 影像提供。合歡山武嶺亭直播由[台灣即時影像監視器](https://www.youtube.com/watch?v=2lVMTs_Fj0M)提供，標示 [CC BY 3.0 TW](https://creativecommons.org/licenses/by/3.0/tw/)。
- 地形為內政部[數值地形模型](https://data.gov.tw/dataset/35430)衍生的分層設色及陰影圖，使用 [OsmHackTW/terrain-rgb](https://github.com/OsmHackTW/terrain-rgb) 整理的高程數據。[縣市界](https://data.gov.tw/dataset/7442)採用 [Taiwan Atlas](https://github.com/dkaoster/taiwan-atlas) 資料。街道圖 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。
- 示意封面取自交通部觀光署[景點－觀光資訊資料庫](https://data.gov.tw/dataset/7777)，[各圖原始連結與署名](assets/photo-credits.json)。政府資料依[政府資料開放授權條款第 1 版](https://data.gov.tw/license)使用。象山及分享封面採用 [george17168 的 Taipei Taiwan Skyline sunset 2017](https://commons.wikimedia.org/wiki/File:Taipei_Taiwan_Skyline_sunset_2017.jpg) (CC0)。無本機照片的景點顯示其 YouTube 影片封面。
- 使用 Leaflet、Lucide、Manrope。授權文件收錄於 [vendor](vendor)。
