# 島嶼此刻 · Taiwan View

[繁體中文](https://taiwan-view.sectools.tw/) · [English](https://taiwan-view.sectools.tw/en/) · [日本語](https://taiwan-view.sectools.tw/ja/) · [電影模式](https://taiwan-view.sectools.tw/?film=xiangshan) · [景點索引](https://taiwan-view.sectools.tw/places/) · [回報失效直播](https://github.com/stwater20/taiwan-view/issues)

探索 22 縣市的 63 處公開 YouTube 風景鏡頭。在地圖上找一段山脊、一條鐵道或一座港口，再走進每個景點的故事。

## 看台灣

- 在[主題旅行](https://taiwan-view.sectools.tw/#journeys)挑選[即時天氣](https://taiwan-view.sectools.tw/weather/)、[下雨地點](https://taiwan-view.sectools.tw/rain/)、[日出](https://taiwan-view.sectools.tw/sunrise/)、[夕陽](https://taiwan-view.sectools.tw/sunset/)、[雲海](https://taiwan-view.sectools.tw/sea-of-clouds/)、[雪況](https://taiwan-view.sectools.tw/snow/)或[夜景](https://taiwan-view.sectools.tw/night-view/)。主題電影只走訪該路線的可用鏡頭。日出、日落可查今天或明天的水平線估計值。山稜、地形和雲層會影響實際時間。
- 點預覽圖播放，點地名進入故事。在[景點索引](https://taiwan-view.sectools.tw/places/)用地名搜尋或展開完整清單。照片和插畫作為景點示意。

- 地圖、漁船插畫和電影模式預設跟隨台灣時間。點時間可預覽[晨曦](https://taiwan-view.sectools.tw/?sky=dawn)、[白天](https://taiwan-view.sectools.tw/?sky=day)、[黃昏](https://taiwan-view.sectools.tw/?sky=dusk)、[夜晚](https://taiwan-view.sectools.tw/?sky=night)。點電影模式左上角的站名即可回首頁。
- 照片上的天氣插畫與溫度來自附近測站。點地圖上方的時間可查觀測時間、測站及與鏡頭的概略距離。日夜預覽不會改變氣象資料。
- 點「天氣」查看[哪裡在下雨](https://taiwan-view.sectools.tw/?weather=rain)，也可以直接開始[雨景電影模式](https://taiwan-view.sectools.tw/?weather=rain&film=auto)。雨景包含雷雨。只剩一處時會留在該處，沒有符合的鏡頭時會回到清單。測站觀測與鏡頭現場可能有差異。
- 天氣可搭配地名、縣市、景觀類別和收藏。網址中的 `weather` 支援 `rain`、`clear`、`partly`、`cloudy`、`fog`、`snow`。選擇天氣時，地圖和巡遊會排除維護中或缺乏有效觀測的鏡頭。
- 點地圖上的預覽照打開浮動直播，拖曳標題列重新排列。最多同時開四個，窄螢幕為兩個。電視牆可以指定四個景點，各格獨立播放。
- 點「電影模式」沿著航線跟飛、環繞、俯瞰。預設運鏡 8 秒，抵達後以靜音播放 24 秒，再前往下一站。可指定運鏡方式、調整速度、延長停留、只看地圖或暫停換站。直播的攝影機角度由原頻道控制。
- 按 `/` 搜尋地名，台和臺都能找到。以左右鍵切換單一播放器的鏡頭或電影模式的站點，按 Esc 退出。
- [象山故事頁](https://taiwan-view.sectools.tw/camera/xiangshan/)有位置、觀景提示、原始頻道與鄰近景點。可以從這裡[回地圖定位](https://taiwan-view.sectools.tw/?place=xiangshan)，或從象山開始巡遊。
- 收藏和電視牆選擇存於瀏覽器 localStorage。沒有自設分析追蹤器。播放器與部分封面連線到 YouTube，切換至街道地圖會向 OpenStreetMap 要求圖磚。

## 附近鏡頭與路況

- [附近的風景鏡頭](https://taiwan-view.sectools.tw/nearby/)可輸入十進位座標、點地圖，或按「我的位置」授權一次定位。座標只用於目前頁面的距離與方位計算，不寫入儲存空間或網址。街道圖向 OpenStreetMap 請求可見範圍的圖磚。景點座標與拍攝範圍都只供參考。
- [道路影像](https://taiwan-view.sectools.tw/traffic/)使用[交通部公路局](https://thbapp.thb.gov.tw/opendata/)省道與快速公路資料。按路線、方向、里程或鄰近地名查詢，僅連線到正在觀看的鏡頭。失敗時改用標明為單張的快照。國道影像直接連到[高速公路 1968](https://1968.freeway.gov.tw/roadcctv)。
- 警廣通報暫停開放。舊連結導向同語言的道路影像頁。需要查詢事故或封路時，請看[警廣官方公告](https://www.pbs.gov.tw/pbs-road)。
- [GitHub Actions 更新工作](.github/workflows/live-data.yml)設定每 10 分鐘檢查警廣來源，每日檢查公路局清單。警廣資料只在執行環境驗證，摘要記錄觸發方式、來源時間與筆數，不發布通報內容。檢查定時執行時請只計入 [schedule 事件](https://github.com/stwater20/taiwan-view/actions/workflows/live-data.yml?query=event%3Aschedule)。道路清單自來源日期或最後同步日的台灣時間零點起滿 72 小時後隱藏。
- 播放器、景點故事與道路影像分別從氣象署逐時與 10 分鐘觀測、雨量資料取值。氣溫與雨量站可能不同，各自顯示距離和台灣觀測時間。交通與觀測資料依[政府資料開放授權條款第 1 版](https://data.gov.tw/license)使用。

## 維護

網站使用靜態 HTML、CSS 和 ES modules。GitHub Pages 從 main 分支根目錄發布，CNAME 指向 taiwan-view.sectools.tw。執行以下指令後在瀏覽器開啟 http://localhost:8000/ 。

```sh
node scripts/test-locator.mjs
node scripts/test-road-data.mjs
node scripts/test-station-panel.mjs
python3 -B scripts/test_pbs.py
python3 -B scripts/test_highways.py
node scripts/test-solar.mjs
node scripts/test-views.mjs
node scripts/test-weather.mjs
node scripts/test-radar-data.mjs
node scripts/test-radar-motion.mjs
node scripts/test-weather-filter.mjs
node scripts/test-movie-pool.mjs
node scripts/build.mjs
node scripts/test-pages.mjs
node scripts/test-watch.mjs
node scripts/test-themes.mjs
python3 -B scripts/test_streams.py
python3 -m http.server 8000
```

主資料在 [cameras.json](cameras.json)，英文與日文的景點名稱、鄉鎮區、影片提供者、標題、故事與提示分別在 [en/cameras.json](en/cameras.json) 和 [ja/cameras.json](ja/cameras.json)。三種語言的 slug 一一對應。建置時自動同步影片編號、位置、維護狀態與來源。

首頁模板是 `scripts/map.html`。每一組雙大括號裡依序放入繁體中文、英文、日文，以直線分隔。互動功能的文字在 `language.js` 與 `movie.js`。建置後一起提交三語的首頁、`camera/`、`places/`，以及全站 `sitemap.xml` 和 `robots.txt`。主題頁的文案和路線由 scripts/themes.mjs 和 theme-pools.js 產生。全站共 288 個獨立網址，三語以 hreflang 互連。

導覽、贊助與頁尾的 SecTools.tw 連結使用 `utm_source=taiwan-view`、`utm_medium=referral`。utm_campaign 區分地圖和景點頁及語系，utm_content 區分導覽、頁尾、關於和贊助。建置程式檢查必填欄位與相片，產出各頁的標題、描述、正式網址、分享資訊、麵包屑及結構化資料。每個鏡頭有固定 slug。更換頻道直播時請保留 slug、核對授權並更新 id、source、channelUrl 與 uploadDate，並檢查 scripts/stream-rules.json 的頻道及地點條件。首頁會依各語言清單內容產生版本參數。

地圖標示景點概略座標，三維模型為簡化並放大起伏的示意地形。直播來源可能受延遲、維護或地區限制影響。發現頻道維護時可設 `maintenance: true`，巡遊會跳過該站。恢復後移除此欄並重新建置。此標記適用於頻道播出維修圖卡等情況，與自動檢查的 offline 欄位分開。

## 直播來源自動更新

[GitHub Actions 直播檢查](https://github.com/stwater20/taiwan-view/actions/workflows/streams.yml)設定為每 3 小時的第 27 分執行，實際排程視 GitHub 佇列而定。每次檢查原頻道公開的直播分頁，輪流抽查播放器，並另外查核缺漏、已停播和待更新的來源。程式只讀公開狀態，不下載影像。

- [路況資料工作流程](https://github.com/stwater20/taiwan-view/actions/workflows/live-data.yml)在 main 分支排程或手動執行時，會另外檢查直播巡檢紀錄。若距上次成功已超過 3 小時或查無成功紀錄，且沒有巡檢正在執行或排隊，就自動補跑一次。查詢失敗時不觸發補跑。補跑會在直播檢查紀錄中顯示為 `workflow_dispatch`，可從 `stream-watchdog` 工作日誌確認觸發原因。兩個排程都由 GitHub 執行，實際間隔可能超過 3 小時。
- [來源規則](scripts/stream-rules.json)用固定頻道 ID 和景點詞配對。以等號開頭的條件要求完整標題一致。只有唯一符合的直播且通過嵌入與來源核對，才會替換。擬變更的鏡頭會在 45 秒後再檢查一次。
- 確認停播且找不到相符來源時，自動標為 offline，保留故事、附近景點和網址。恢復直播或有可靠新來源時，重新開放。同一景點以 slug 儲存收藏。資料不足、連線遭阻擋或只從頻道清單消失時保留原狀。若全站可確認直播少於七成，這次不寫入。
- 變動會自動重建三語頁面、檢查站內連結、影片與主題資料，提交 main 後主動要求 GitHub Pages 建置並確認版本。YouTube 未提供上傳日的直播先顯示播放器，查到日期後再加上 VideoObject。
- 在本機執行 python3 -B scripts/streams.py 可以預覽檢查結果。手動執行 GitHub 工作流程時可勾選 rebuild，即使沒有變動也會重新發布。

## 氣象觀測

資料來自[交通部中央氣象署縣市測站列表](https://www.cwa.gov.tw/V8/C/W/OBS_County.html)，使用測站回報的天氣現象、氣溫與風速。降雨插畫只在天氣現象有雨時顯示，當日累積雨量不代表現在正在下雨。漁船的旗幟和波浪隨船帆石附近的風速變化，只作景觀示意。

- 執行 `node scripts/weather-sites.mjs` 可依[測站分布](https://www.cwa.gov.tw/Data/js/Observe/OSM/C/STMap.json)重建 `weather-sites.js`。每個景點只選同縣市、一定距離內的候選站。高山另設高度條件，離島限制跨海取樣。依觀測新鮮度、距離與氣溫缺值選站。
- 網頁以隔離的 iframe 讀取氣象署公開網頁使用的縣市資料檔，僅在分頁可見時按需更新，各鏡頭共用同一縣市的回應。正常約每十分鐘重新讀取一次，故障後兩分鐘重試。個別測站觀測間隔不一，超過 75 分鐘、儀器故障或無天氣現象時不推測當地天氣。
- 觀測時間採台灣時間。地圖與景點頁會連線至 www.cwa.gov.tw。氣象署官網資料格式若有變動，請核對 `weather-source.js` 和 `weather-data.js`。天氣服務中斷時仍可瀏覽直播及景點故事。

## 雷達與追雨電影

- 開啟[雷達回波圖](https://taiwan-view.sectools.tw/?radar=1)可暫停、拖曳回看最近半小時或回到最新觀測。時間為台灣時間。箭頭由相隔十分鐘的局部回波比對推估，方向不明時省略。此為觀測回放，不能預測未來雨勢。
- [追雨電影](https://taiwan-view.sectools.tw/?radar=1&film=rain)以最新回波選站，在約 10 公里內至少三格達 15 dBZ 的景點中，先看回波覆蓋較廣的區域，再按當地回波移動方向巡遊。褐色標記表示該點或群組中有符合的鏡頭。高空回波未必在地面形成降雨，另可[限定附近測站也回報有雨](https://taiwan-view.sectools.tw/?radar=1&weather=rain&film=rain)。沒有符合的鏡頭或最新資料超過 35 分鐘時會停止追雨。
- 使用[交通部中央氣象署 O-A0059-001 雷達整合回波格點資料](https://data.gov.tw/dataset/76629)，依[政府資料開放授權條款第 1 版](https://data.gov.tw/license)。經由[氣象署 AWS 開放資料](https://registry.opendata.aws/cwa_opendata/)查詢 O-A0058-006 發布時間及歷史格點。採原始 0.0125 度 TWD67 網格，近似平移並轉為 Web Mercator，顏色為本站自訂。與實際鏡頭位置可能有差異。
- 只有開啟雷達時才分段讀取上述資料。每張約 4.9 MB，初次四張約 20 MB。瀏覽器若允許 Cache Storage，會保留四張裁切後的格點，佔用約 0.9 MB。分頁可見且雷達啟用期間約每兩分鐘檢查更新。

## 資料來源與授權

- 影音由 [YouTube 嵌入播放器](https://developers.google.com/youtube/player_parameters)提供。作品屬各頻道，完整署名與連結見鏡頭清單。新北市觀光旅遊局 影像提供。合歡山武嶺亭直播由[台灣即時影像監視器](https://www.youtube.com/watch?v=2lVMTs_Fj0M)提供，標示 [CC BY 3.0 TW](https://creativecommons.org/licenses/by/3.0/tw/)。
- 地形為內政部[數值地形模型](https://data.gov.tw/dataset/35430)衍生的分層設色及陰影圖，使用 [OsmHackTW/terrain-rgb](https://github.com/OsmHackTW/terrain-rgb) 整理的高程數據。[縣市界](https://data.gov.tw/dataset/7442)採用 [Taiwan Atlas](https://github.com/dkaoster/taiwan-atlas) 資料。街道圖 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。
- 示意封面取自交通部觀光署[景點－觀光資訊資料庫](https://data.gov.tw/dataset/7777)，[各圖原始連結與署名](assets/photo-credits.json)。政府資料依[政府資料開放授權條款第 1 版](https://data.gov.tw/license)使用。象山及分享封面採用 [george17168 的 Taipei Taiwan Skyline sunset 2017](https://commons.wikimedia.org/wiki/File:Taipei_Taiwan_Skyline_sunset_2017.jpg) (CC0)。無本機照片的景點顯示其 YouTube 影片封面。
- [太陽位置公式](https://gml.noaa.gov/grad/solcalc/solareqns.PDF)以台灣中部（23.7°N、120.96°E）為基準，每天在日出、日落前後各 45 分鐘漸變。城市燈火依 [NASA Black Marble 2016](https://earthobservatory.nasa.gov/features/NightLights) 的夜光分布繪製，僅供示意。
- 海底地形使用 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)，依[圖資署名說明](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)列示如下。
  - Terrain Tiles was accessed on 2026-12-20 from https://registry.opendata.aws/terrain-tiles.
  - Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration.
  - United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey.
- 使用 Leaflet、Three.js、Lucide、Work Sans 與 Noto Serif TC 字型子集。授權文件收錄於 [vendor](vendor)。

## 此刻推薦、雙景與旅行紀念

- [此刻推薦](https://taiwan-view.sectools.tw/?mode=now)開啟後，依台灣時間、各地日出日落估時、中央氣象署附近測站與可用鏡頭挑選最多三景。關閉後停止額外的觀測訂閱。過期或缺少觀測時改用時段和地景。
- [雙景同看](https://taiwan-view.sectools.tw/?pair=sanxiantai,ogasawara-lookout)以兩個永久景點代號組成。打開連結後按「一起播放」，或單獨開播。若有停播或維修，不會換成其他地方冒充。原有四格電視牆存放在本機，雙景分享不會覆寫。分享網址不含個人定位、搜尋和收藏。
- 在播放器、雙景、推薦或景點頁開啟「做明信片」。插畫在裝置上繪成 1080 × 1920 PNG，依製作時的台灣時間與可用測站觀測調整，不擷取直播影像。可直接存圖，裝置支援時亦可分享檔案。連結開啟後是當時可用的直播，不是回放。
- [探索護照](https://taiwan-view.sectools.tw/?mode=passport)按縣市收集郵戳。地圖上啟動播放器或在景點頁按「護照蓋章」即可收集，並非實地到訪或成功播放的證明。只在瀏覽器儲存縣市和首次蓋章的台灣日期，可單獨清除。沒有可用鏡頭的縣市會標示暫停。
- 新功能沿用主機現有分析介面，沒有新增追蹤代碼。僅由分享按鈕產生的雙景連結帶有 via=share，與站內切換分開。未載入分析介面時不傳送事件。
- 建置後執行 `node scripts/test_picks.mjs`、`node scripts/test-pair.mjs` 和 `node scripts/test-pages.mjs`，分別驗證挑選規則、分享網址及全站靜態連結。

## 20 秒短片

[繁體中文](https://taiwan-view.sectools.tw/trailer/) · [English](https://taiwan-view.sectools.tw/en/trailer/) · [日本語](https://taiwan-view.sectools.tw/ja/trailer/)

原創三仙台與台北插畫搭配站內操作示範。示範畫面以 2027 年元旦清晨為情境，使用站內景點示意照，非當日實況。攝影、地圖與地形資料來源同上。影片檔和字幕僅由短片頁引用，不隨地圖下載。
