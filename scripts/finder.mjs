import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'

const site='https://taiwan-view.sectools.tw'
// Reports stay off until scheduled runs demonstrate reliable fresh observations.
const modes=['nearby','traffic']
const langs={'zh-Hant':'',en:'/en',ja:'/ja'}
const icon=id=>`<svg class="ic" aria-hidden="true"><use href="/assets/icons.svg#${id}"/></svg>`
export function buildFinders({prefix,id,lang,og}){
  const tr=(zh,en,ja)=>({zh,en,ja})[id]
  const root=new URL('..'+prefix+'/',import.meta.url)
  const header=readFileSync(new URL('index.html',root),'utf8').match(/<header>[\s\S]+?<\/header>/)[0]
    .replace('<h1 class="masthead">','<div class="masthead">').replace('</h1>','</div>')
    .replace(/^[ \t]*<button (?:class="bookBtn"|id="openNow").*?<\/button>\n/gm,'')
    .replace(/<span class="navLong">(.*?)<\/span>/g,'$1')
    .replace('雙景・電視牆','電視牆')
    .replace('href="#journeys"','href="./#journeys"')
    .replaceAll('href="./','href="'+prefix+'/')
    .replace(/<button data-mode="(.*?)".*?>(.*?)<\/button>/g,(_,key,label)=>`<a href="${prefix}/${key==='map'?'':'?mode='+key}">${label}</a>`)
    .replace(/^[ \t]*<button class="iconBtn" id="about".*?<\/button>\n/m,'')
    .replace(/<i data-icon="(.*?)"><\/i>/g,(_,name)=>icon(name))
  const brand=tr('島嶼此刻','Taiwan View','Taiwan View')
  const info={
    nearby:[tr('附近的風景鏡頭','Nearby webcams','周辺の風景カメラ'),tr('風景','Scenery','風景'),
      tr('想知道附近哪裡有景觀監視器？用定位、經緯度或地圖選點，找最近的台灣景點即時影像，對照地標、距離、方位和測站天氣。','Use a map pin, coordinates or your location to find nearby Taiwan webcams. Compare distances, landmarks, local weather and live views.','現在地、緯度経度、地図のピンから台湾の観光ライブカメラを検索。距離や方角、目印、付近の天気を確認できます。')],
    traffic:[tr('省道與快速公路影像','Taiwan traffic cameras','台湾の道路ライブカメラ'),tr('道路影像','Roads','道路映像'),
      tr('用行車方向、里程或目前位置，查台 9 線、台 61 線等省道與快速公路即時影像。國道影像可直接前往高速公路 1968 查看。','Find cameras and rainfall along expressways and provincial roads in Taiwan. Open Freeway 1968 for national highway cameras.','台湾の快速道路と省道のライブ映像。方面、距離標、現在地から道路カメラと降水量を確認できます。高速道路の映像は公式サイト1968へ。')],
    reports:[tr('警廣即時路況','PBS traffic reports','警察広播電台の道路情報'),tr('警廣通報','Reports','交通情報'),
      tr('查看警察廣播電臺的車禍、國道事故、道路施工與封閉管制通報。依路名或地點查詢，對照事發路段附近的公開道路影像。','Read Taiwan Police Broadcasting Service reports on crashes, roadworks and closures in the original Chinese, with nearby road cameras.','台湾の警察広播電台による交通事故、高速道路の事故、工事、通行止めのお知らせを中国語原文で掲載。近くの道路映像も確認できます。')]
  }
  // Retire bookmarked links (including ?type=...) without loading a feed.
  if(!modes.includes('reports')){
    const folder=new URL('reports/',root)
    const next=prefix+'/traffic/'
    const label=tr('查看道路影像','View road cameras','道路映像を見る')
    mkdirSync(folder,{recursive:true})
    writeFileSync(new URL('index.html',folder),`<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,follow">
  <meta http-equiv="refresh" content="0;url=${next}">
  <title>${label} | ${brand}</title>
  <link rel="canonical" href="${site}${next}">
</head>
<body><a href="${next}">${label}</a></body>
</html>\n`)
  }
  return modes.map(mode=>{
    const path=prefix+'/'+mode+'/',url=site+path
    const [title,,desc]=info[mode]
    const full=title+' | '+brand
    const schema={'@context':'https://schema.org','@type':'WebPage',name:title,description:desc,inLanguage:lang,url,isPartOf:{'@type':'WebSite',name:brand,url:site+prefix+'/'}}
    const folder=new URL(mode+'/',root)
    mkdirSync(folder,{recursive:true})
    const nav=header.replaceAll(/(<a class="language" href="[^"]*)"/g,'$1'+mode+'/"')
      .replace('data-find="'+(mode==='reports'?'traffic':mode)+'"','data-find="'+(mode==='reports'?'traffic':mode)+'" aria-current="page"')
    writeFileSync(new URL('index.html',folder),`<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#fbf8ef">
  <meta name="robots" content="max-image-preview:large">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <title>${full}</title>
  <meta name="description" content="${desc}">
  <link rel="canonical" href="${url}">
  ${Object.entries({...langs,'x-default':''}).map(([lng,pre])=>`<link rel="alternate" hreflang="${lng}" href="${site}${pre}/${mode}/">`).join('\n  ')}
  <meta property="og:type" content="website">
  <meta property="og:title" content="${full}">
  <meta property="og:description" content="${desc}">
  <meta property="og:url" content="${url}">
  <meta property="og:locale" content="${og}">
  <meta property="og:image" content="${site}/assets/social.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(schema)}</script>
  <link rel="icon" href="/assets/crest.svg">
  <link rel="stylesheet" href="/vendor/leaflet.css">
  <link rel="stylesheet" href="/base.css?v=16">
  <link rel="stylesheet" href="/style.css?v=16">
  <link rel="stylesheet" href="/station-panel.css?v=11">
  <link rel="stylesheet" href="/finder.css?v=16">
  <link rel="stylesheet" href="/road-viewer.css?v=11">
  <script defer src="/vendor/leaflet.js"></script>
  <script type="module" src="/finder.js?v=16"></script>
</head>
<body data-section="${mode}">
  ${nav}
  <main id="finder">
    <div class="canvas">
      <div id="atlas" aria-label="${tr('點選地圖設定位置','Choose a point on the map','地図で地点を選択')}"></div>
      <button id="overview">${icon('map')}${tr('全台','Taiwan','台湾全域')}</button>
      <div class="mapTip">${icon('map-pin')}${tr('點地圖找附近','Tap the map to explore nearby','地図をタップして検索')}</div>
    </div>
    <section id="panel">
      <div class="sections">${modes.map((key,i)=>`<a data-find="${key}" href="${prefix}/${key}/" data-title="${info[key][0]}" data-desc="${info[key][2]}"${mode===key?' aria-current="page"':''}>${icon(['mountain','route','radio'][i])}${info[key][1]}</a>`).join('')}</div>
      <div class="panelHead">
        <div class="findTitle"><h1>${title}</h1><button id="help" aria-label="${tr('使用說明與資料來源','Help and sources','ヘルプと出典')}">${icon('info')}</button></div>
        <form id="pointForm" autocomplete="off">
          <button type="button" id="gps">${icon('locate-fixed')}${tr('我的位置','Locate me','現在地')}</button>
          <div class="coordinate"><input type="text" id="point" maxlength="65" placeholder="${tr('經緯度','Lat, lng','緯度経度')} 25.03, 121.56" aria-label="${tr('輸入緯度、經度','Latitude and longitude','緯度、経度を入力')}"><button type="submit" aria-label="${tr('用座標搜尋','Use coordinates','座標で検索')}">${icon('arrow-right')}</button></div>
        </form>
        <div id="where" role="status" hidden></div>
        <div class="lookup"><label>${icon('search')}<input type="search" id="keywords" aria-label="${tr('搜尋','Search','検索')}" autocomplete="off"></label><select id="radius" aria-label="${tr('距離範圍','Radius','検索範囲')}" hidden><option value="0">${tr('不限距離','Any distance','全距離')}</option>${[1,5,10,25,50].map(d=>`<option value="${d}">${d} km</option>`).join('')}</select></div>
        <div id="roadFilters" hidden><select id="route" aria-label="${tr('路線','Road','路線')}"></select><select id="direction" aria-label="${tr('方向','Direction','方向')}"></select></div>
        <div id="categories" hidden></div>
        <a class="officialRoad" href="https://1968.freeway.gov.tw/roadcctv" rel="noopener" target="_blank">${icon('route')}${tr('國道即時影像','Freeway cameras','高速道路の映像')}<span>${tr('高公局 1968','Freeway 1968','高速公路局 1968')}</span></a>
        <div id="summary"><span role="status"></span><button id="clearSearch" hidden>${tr('清除篩選','Clear filters','絞り込み解除')}</button></div>
        <div id="freshness" hidden></div>
      </div>
      <div id="results" tabindex="0"><p class="empty">${desc}</p></div>
      <div id="notice"></div>
    </section>
  </main>
  <dialog id="viewer" aria-labelledby="currentName"></dialog>
  <dialog id="sources"><button class="exit" aria-label="${tr('關閉','Close','閉じる')}">${icon('x')}</button>
    <h2>${tr('怎麼看這張地圖','Reading the map','地図の見方')}</h2>
    <p>${tr('點地圖、貼上座標，或按「我的位置」後允許定位。距離與方位從選取點算起。精確位置只在此頁記憶體中使用，不寫入網址。街道圖會向 OpenStreetMap 請求該區域的圖磚。','Tap the map, enter coordinates or allow location access. Distances and bearings start at the pin. Your coordinates stay in page memory, out of the URL. OpenStreetMap receives tile requests for the visible area.','地図、緯度経度、現在地から選択。距離と方角は選択地点が起点です。座標はページのメモリ内でのみ使い、URL には含めません。街路図の表示範囲は OpenStreetMap に送信されます。')}</p>
    <p>${tr('景點座標是概略位置。鏡頭可能轉動、遮擋或延遲，請在開放的步道或廣場比對地標。道路方向指行車方向。請依現場號誌和交管指示通行。','Scenic pins are approximate. Views can rotate, lag or be obstructed. Compare landmarks from public areas. Road directions indicate traffic flow. Follow local signs and officials.','景勝地の位置は目安です。カメラの向きや遅延、遮蔽物に注意し、公共の場所から目印を確認してください。道路の方向は車の進行方向です。現場の標識や指示に従ってください。')}</p>
    <p><a href="https://1968.freeway.gov.tw/roadcctv">高速公路 1968 · 國道即時影像</a><br><a href="https://thbapp.thb.gov.tw/opendata/">交通部公路局 · CCTV</a><br><a href="https://data.gov.tw/license">2026 · 政府資料開放授權條款 1.0</a></p>
    <a href="${prefix}/#about">${tr('關於與其他資料來源','More sources','その他の出典')} ${icon('arrow-right')}</a>
  </dialog>
</body></html>\n`)
    return path
  })
}
