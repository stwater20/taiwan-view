import { themePools } from '../theme-pools.js'

// Each stamp has its own skyline. The same small illustrations double as the
// issue marks on the cover and as signposts in the camera directory.
const stamps = {
  weather: '<circle cx="30" cy="15" r="8" fill="#efb458" stroke="none"/><path d="M9 29a6 6 0 0 1 3-11 8 8 0 0 1 15 2 5 5 0 0 1 3 9Z" fill="#fff7df"/><path d="M14 34h21m-16 4h7"/>',
  rain: '<path d="M6 23a18 16 0 0 1 36 0q-6-5-12 0-6-5-12 0-6-5-12 0Z" fill="#e9b369"/><path d="M18 22Q18 10 24 7q6 3 6 15M24 5v2m0 14v13a4 4 0 0 1-8 0M9 27l-2 5m29-5-2 5m-3 2-2 5m13-9-1 3"/>',
  sunrise: '<circle cx="25" cy="18" r="8" fill="#f2ac53" stroke="none"/><path d="M24 4v3m-9 0 2 3m18-3-2 3m5 5 3-1M4 31l12-11 9 7 8-4 11 7M8 35l13-10m0 13 13-8 6 4"/>',
  sunset: '<path d="M13 24a11 11 0 0 1 22 0" fill="#e79c5d" stroke="none"/><path d="M5 25q5-2 10 0t10 0 10 0 8 0M8 31h11m4 0h14m-24 5h7m4 0h7m-11 4h7M5 14l4-1 3 2 4-3 4-1"/>',
  'sea-of-clouds': '<circle cx="14" cy="13" r="6" fill="#efb458" stroke="none"/><path d="M5 30l13-11 4 2 10-11 11 15M21 28l11-11 4 4M6 33h19q4-6 9-3a6 6 0 0 1 8 4M15 38h15m5 0h3"/>',
  snow: '<path d="M5 34 18 15l4 6 7-12 14 25Z" fill="#b5d8ce"/><path d="m15 21 3-6 4 6 7-12 7 12-6-2-2 3-4-3-4 6-3-3Z" fill="#fffdf4"/><path d="M14 38h17M37 7v7m-3-5 6 3m0-3-6 3M11 9v7m-3-5 6 3m0-3-6 3"/>',
  'night-view': '<path d="M17 5a10 10 0 1 0 11 14A13 13 0 0 1 17 5Z" fill="#efb458" stroke="none"/><path d="M5 35h38M9 35v-7h6v7m5 0V24h6v11m5 0V17h6v18m-3-18v-6m-1 10h3M14 39h21M24 7h6m-3-3v6"/>',
}
const stamp = key => `<svg class="theme-stamp" viewBox="0 0 48 44" width="48" height="44" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">${stamps[key]}</svg>`
const labels = {
  weather: ['即時天氣','Weather','天気'],
  rain: ['哪裡下雨','Rain','雨の地域'],
  sunrise: ['日出','Sunrise','日の出'],
  sunset: ['夕陽','Sunset','夕日'],
  'sea-of-clouds': ['雲海','Sea of clouds','雲海'],
  snow: ['高山雪況','Snow','雪景色'],
  'night-view': ['夜景','After dark','夜景'],
}

export function themeNav(id, prefix, current = '') {
  const tr = (zh,en,ja) => ({zh,en,ja})[id]
  const heading = tr('依主題看台灣','Explore by theme','テーマで探す')
  return `<nav class="theme-nav" aria-label="${heading}">
    <h2>${heading}</h2>
    <div>${Object.keys(labels).map(key => `<a href="${prefix}/${key}/"${key===current?' aria-current="page"':''}>${stamp(key)}${tr(...labels[key])}</a>`).join('')}</div>
  </nav>`
}

function editions(tr) {
  return {
    weather: {
      photo: 'chishang-heaven-road',
      title: tr('台灣即時天氣影像｜各地氣溫、晴雨與景點直播','Taiwan Weather Cameras | Live Views and Temperatures','台湾の天気ライブカメラ｜観光地の気温と空模様'),
      heading: tr('台灣即時天氣影像','Taiwan weather cams','台湾の今の天気'),
      intro: tr('象山看不見台北 101，池上的稻田或許還有陽光。用附近測站的天氣挑一處風景，點進去看現場。','Clouds over Taipei 101? The rice fields in Chishang may still be in sunlight. Pick a view by local weather, then open the camera.','台北101が雲に隠れても、池上の田んぼには日が差しているかもしれません。観測所の天気で行き先を選んでみましょう。'),
      list: tr('各地天空','Skies across Taiwan','各地の空'),
      note: tr('想找一片藍天？','Looking for blue skies?','青空を探すなら'),
      detail: tr('先選「晴朗」，再打開鏡頭找遠方的山稜。如果測站報晴，山腰仍有一條白帶，換到同一座山另一側看看。也可以進入電影模式，依序走訪相同天氣的景點。','Choose Clear and look for the farthest ridge. A station can sit in sunshine while cloud clings to the slope. Try the other side of the mountain or start a film tour of the matching views.','「晴れ」を選び、遠くの稜線を探してみましょう。観測所は晴れでも山腹に雲がかかることがあります。山の反対側をのぞいたり、同じ天気の景色をシネマツアーで巡ったりできます。'),
    },
    rain: {
      photo: 'keelung-plaza',
      title: tr('現在台灣哪裡在下雨？降雨即時影像與雷達回波圖','Where Is It Raining in Taiwan? Live Cameras and Radar','今、台湾のどこで雨が降っている？ライブ映像と雨雲レーダー'),
      heading: tr('台灣哪裡在下雨？','Rain across Taiwan','台湾のどこで雨が降っている？'),
      intro: tr('只挑出附近測站最近有報雨的鏡頭。想知道這場雨正往哪裡走，打開雷達回波圖，看過去幾張圖的變化。','See cameras near stations reporting rain. Open the radar map to follow the movement of the latest echoes.','最寄りの観測所で雨を記録した場所を集めました。レーダーを開いて、雨雲がどちらへ動いているか見てみましょう。'),
      list: tr('附近測站報雨的景點','Places with rain reported nearby','付近の観測所で雨を記録した場所'),
      note: tr('怎麼看這場雨？','Reading a passing shower','雨の様子を見比べる'),
      detail: tr('看基隆港的水面有沒有密集的細紋，再到九份找遠處的海岸線。今日累積雨量包含已經停的雨，所以這裡只看最近的天氣現象。雷達回波和地面實況也可能有差異。','Look for ripples in Keelung Harbor, then see if the coast is still visible from Jiufen. This list uses the latest weather report. Daily rainfall also counts earlier showers, and radar echoes can differ from rain on the ground.','基隆港の水面に細かな波紋が広がる様子と、九份から見える海岸線を比べてみましょう。ここでは一日の累積雨量にかかわらず、直近の観測を使います。レーダーと地上の降り方には差があります。'),
      picks: ['keelung-plaza','jiufen','xiangshan'],
    },
    sunrise: {
      photo: 'sanxiantai',
      title: tr('台灣日出即時影像｜阿里山、三仙台與東海岸日出時間','Taiwan Sunrise Times and Live Cameras | Alishan and the East Coast','台湾の日の出時刻とライブカメラ｜阿里山・三仙台・東海岸'),
      heading: tr('台灣日出即時影像','Sunrise in Taiwan','台湾の日の出'),
      intro: tr('從三仙台橋下的一線晨光，看到阿里山小笠原觀景台前的群峰。查好今天或明天的日出時間，提早一刻鐘來等。','Catch the first glint under the arches at Sanxiantai and watch daylight reach the peaks from Alishan. Pick today or tomorrow and tune in 15 minutes early.','三仙台の橋の下に差す光から、阿里山の小笠原山展望台で迎える朝まで。今日と明日の日の出時刻を調べて、15分前から待ってみましょう。'),
      list: tr('各地日出時間','Local sunrise times','各地の日の出時刻'),
      note: tr('山裡的第一道光，會晚一點嗎？','When does the sun clear the peaks?','山から太陽が顔を出すのはいつ？'),
      detail: tr('三仙台看海平線，阿里山看山稜。比起畫面下方的地面，雲的上緣可能先接到光。日出的位置隨季節改變，鏡頭沒有拍到太陽時，留意稜線的顏色。','A ridge can hide the sun long after the coast turns bright. Look for light on the tops of the clouds. Even if the sun rises outside the frame this season, the changing colour of the ridge can give it away.','海の水平線を望む三仙台と違い、阿里山では山並みの向こうから日が昇ります。季節によって太陽が画面に入らない朝も、雲の縁や山肌の色が変わる瞬間を探してみてください。'),
    },
    sunset: {
      photo: 'dadaocheng',
      title: tr('台灣夕陽直播與日落時間｜安平觀夕平台、淡水漁人碼頭','Taiwan Sunset Times and Live Cameras | Anping and Tamsui','台湾の夕日ライブカメラと日没時刻｜安平・淡水'),
      heading: tr('台灣夕陽直播','Sunset in Taiwan','台湾の夕日'),
      intro: tr('台南安平的浪花、淡水的橋影、王功的潮溝，同一抹夕陽有三種模樣。選好今天或明天的日落時刻，等海面亮起來。','Waves in Anping, the bridge at Tamsui, tidal creeks in Wanggong. Check sunset times for today and tomorrow, then watch each stretch of water catch the light.','安平の波、淡水の橋、王功の干潟。同じ夕日でも水辺ごとに表情が違います。今日と明日の日没時刻を見て、夕暮れのひとときを選びましょう。'),
      list: tr('各地日落時間','Local sunset times','各地の日没時刻'),
      note: tr('日落之後，再看十分鐘','Stay for ten more minutes','日没後も、あと10分'),
      detail: tr('在安平找一條映著晚霞的浪，接著到淡水等橋燈亮起。日落後的幾分鐘，天空還有一點橘，水面已經多了幾道燈影，風一吹就碎成一片。','Start with a wave reflecting the sky at Anping, then switch to Tamsui as the bridge lights come on. In the last wash of orange each reflection breaks into fragments on the breeze.','安平で夕焼けを映す波を見つけたら、淡水に移って橋の明かりを待ちます。空にまだ橙色が残るころ、水に映る光が風で細かくほどけていきます。'),
    },
    'sea-of-clouds': {
      photo: 'ogasawara-lookout',
      title: tr('台灣雲海即時影像｜阿里山二延平、太平山與南橫埡口','Taiwan Sea of Clouds Cameras | Alishan, Taipingshan and Yakou','台湾の雲海ライブカメラ｜阿里山・太平山・南横公路'),
      heading: tr('台灣雲海即時影像','Above the clouds','台湾の雲海'),
      intro: tr('在阿里山二延平等雲越過茶園，到太平山看山頭浮出來。這些鏡頭能望進山谷，今天有沒有雲海，得看現場。','Follow the edge of the cloud above the tea fields at Eryanping, or wait for a ridge to emerge at Taipingshan. Open each camera to see what the valleys hold today.','阿里山の二延平で茶畑を越える雲を待ち、太平山では雲の上に浮かぶ峰を探します。雲海が出ているかどうか、谷を望むカメラで確かめてください。'),
      list: tr('看得見山谷的鏡頭','Views across the valleys','谷を見渡せる場所'),
      note: tr('鏡頭裡是霧，還是雲海？','Mist or a sea of clouds?','霧と雲海の見分け方'),
      detail: tr('先找近處的樹枝，再找遠方的山尖。樹枝模糊時，鏡頭可能就在雲裡。若枝葉清楚、山尖也看得見，兩者之間的谷底卻被一整片白色填滿，就有機會看見雲海。','Find a branch in the foreground and a peak in the distance. If the branch fades, the camera may be inside cloud. If both are sharp but a sheet of white fills the valley between them, you may be looking at a sea of clouds.','まず手前の枝と遠くの峰を探します。枝までかすんでいたら、カメラは雲の中かもしれません。枝も峰もくっきりしていて、間の谷だけが真っ白に埋まれば、雲海かもしれません。'),
    },
    snow: {
      photo: 'wuling-pass',
      title: tr('合歡山、太平山下雪了嗎？武嶺與高山雪況即時影像','Snow in Taiwan? Live Mountain Cameras at Hehuanshan and Taipingshan','台湾で雪は降っている？合歓山・武嶺と太平山のライブカメラ'),
      heading: tr('台灣高山雪況','Snow watch in Taiwan','台湾の山の雪景色'),
      intro: tr('合歡山武嶺、太平山和南橫埡口，寒流來時都值得一看。這裡全年開放看山景，是否正在下雪請打開直播確認。','Check Wuling Pass, Taipingshan and Yakou during a cold spell. These cameras show the mountains year round. Open the live feeds to see whether snow is falling.','寒波が訪れたら合歓山の武嶺、太平山、南横公路の埡口へ。通年で山の景色を紹介しています。雪が降っているかは映像でご確認ください。'),
      list: tr('高山即時影像','Mountain cameras','山のライブカメラ'),
      note: tr('樹梢白了，就是下雪嗎？','Is that snow on the trees?','枝の白いものは雪？'),
      detail: tr('樹梢泛白也可能是霜。找一片背光的樹林，看看有沒有白點持續飄落，再看地面是否慢慢變白。山區測站與鏡頭可能有高度差，出發前請查看官方道路管制。','Frost can turn branches white too. Look for falling flakes against dark trees, then see whether the ground changes colour. Stations can be at a different elevation from the camera. Check official road restrictions before travelling.','霜で枝が白くなることもあります。暗い木立を背景に白い粒が降り続くか、地面が徐々に白くなるかを見ましょう。観測所とカメラには標高差があります。出発前には公的な交通規制情報をご確認ください。'),
    },
    'night-view': {
      photo: 'tamsui-wharf',
      title: tr('台灣夜景直播｜象山看台北 101、九份山城與高雄港','Taiwan Night Views Live | Taipei 101, Jiufen and Kaohsiung Harbor','台湾の夜景ライブカメラ｜台北101・九份・高雄港'),
      heading: tr('台灣夜景直播','Taiwan after dark','台湾の夜景'),
      intro: tr('從象山看台北 101 亮起來，沿著九份的燈火走到港邊。最後把城市留在山下，抬頭看看鳶峰的夜空。','Watch Taipei 101 light up from Elephant Mountain, pass the lanterns of Jiufen and head for the harbour. Leave the city lights behind under the stars at Yuanfeng.','象山から台北101の明かりを眺め、九份の灯をたどって港へ。最後は街の光を山の下に残して、鳶峰の夜空を見上げます。'),
      list: tr('從街燈看到星光','Streetlights to starlight','街の明かりから星空まで'),
      note: tr('白天打開也看得到夜景嗎？','Visiting in daylight?','昼間でも夜景は見られる？'),
      detail: tr('鏡頭跟著台灣時間直播。想看城市亮燈，可以在日落前後打開電影模式。高雄港裡緩慢移動的光點可能是船，鳶峰的星星則要等晴朗、少雲的夜晚。','The feeds follow Taiwan time. Start the film tour around sunset for the first city lights. A moving light in Kaohsiung Harbor may be a ship. For stars over Yuanfeng, come back on a clear night.','台湾の現地時刻に合わせた生中継です。街に明かりがともるころを見たいなら日没前後がおすすめ。高雄港をゆっくり動く光は船かもしれません。鳶峰で星を見るなら、雲の少ない夜にどうぞ。'),
    },
  }
}

export function buildThemes({cameras,id,prefix,tr,home,page,photo,gridLink,cameraPath,icon,itemList,escape}) {
  const brand = tr('島嶼此刻','Taiwan View','Taiwan View')
  const usable = cameras.filter(c=>!c.offline && !c.maintenance)
  const bySlug = new Map(cameras.map(c=>[c.slug,c]))
  function selection(slugs) {
    return slugs.map(slug=>{
      if (!bySlug.has(slug)) throw new Error('Unknown themed camera ' + slug)
      return bySlug.get(slug)
    }).filter(c=>usable.includes(c))
  }
  const dayPicker = `<div class="theme-days" role="group" aria-label="${tr('選擇日期','Select a day','日付を選択')}" hidden>
      <button data-day="0" aria-pressed="true">${tr('今天','Today','今日')}</button>
      <button data-day="1" aria-pressed="false">${tr('明天','Tomorrow','明日')}</button>
    </div>`
  const weatherPicker = `<div class="theme-options" role="group" aria-label="${tr('篩選天氣','Filter weather','天気で絞り込む')}" hidden>
    ${Object.entries({'':tr('全部','All','すべて'), clear:tr('晴朗','Clear','晴れ'), partly:tr('多雲','Partly cloudy','晴れ時々曇り'), cloudy:tr('陰天','Overcast','曇り'), rain:tr('下雨','Rain','雨'), fog:tr('有霧','Mist','霧'), snow:tr('降雪或冰粒','Snow / ice','雪・氷の粒')})
      .map(([key,label])=>`<button data-condition="${key}" aria-pressed="${!key}">${label} <small></small></button>`).join('')}
  </div>`
  for (const [key, guide] of Object.entries(editions(tr))) {
    const group = themePools[key]
    const list = group.length ? selection(group) : usable
    const picks = selection(guide.picks||[])
    const rain = key === 'rain'
    const weather = key === 'weather'
    const solar = key === 'sunset'||key === 'sunrise'
    const path = prefix+'/'+key+'/'
    const cover = bySlug.get(guide.photo)
    const selected = usable.includes(cover) ? cover : list.find(c=>c.photo) || list[0] || cover
    const coverPath = usable.includes(selected)?cameraPath(selected):prefix+'/places/'
    const label = tr(...labels[key])
    const film = home[1]+'?theme='+key+'&amp;film=auto'+(rain?'&amp;weather=rain':'')
    const tourText = rain ? tr('只看雨景','Tour rainy places','雨の場所を巡る') : tr('電影模式','Play film tour','シネマツアー')
    const tools = rain || weather ? `<a href="${home[1]}?radar=1">${icon('layers')}${tr('雷達回波圖','Rain radar','雨雲レーダー')}</a>` :
      key === 'snow' ? `<a href="https://168.thb.gov.tw/" target="_blank" rel="noopener">${icon('square-arrow-out-up-right')}${tr('公路局路況','Road conditions','道路交通情報')}</a>` :
      `<a href="#views">${icon('chevron-down')}${tr('選擇景點','Choose a view','場所を選ぶ')}</a>`
    const cards = list.map((c,i)=>`<div class="theme-view" data-camera="${c.slug}" data-lat="${c.lat}" data-lng="${c.lng}">
      ${gridLink({href:cameraPath(c), cover:photo(c), name:c.name, detail:c.city+' · '+c.district, eager:!rain && i<3})}
      <div class="theme-measures" hidden><div class="theme-observation"></div><div class="theme-solar" hidden></div></div>
    </div>`).join('\n')
    const title = guide.title + tr('｜',' | ','｜') + brand
    const description = guide.intro
    const guidance = solar ?
      tr('依各地座標估算水平線上的時間。山稜、海拔和雲層會影響實際看到的時刻。','Estimates use local coordinates and a flat horizon. Terrain, altitude and cloud can change when the sun is visible.','各地点の座標と水平線から求めた目安です。山並みや標高、雲の影響で実際に見える時刻は変わります。') :
      tr('中央氣象署鄰近測站觀測，現場天氣可能不同。','Observations from nearby CWA stations. Conditions at the camera may differ.','台湾中央気象署の近隣観測所のデータです。現地の天気とは異なる場合があります。')
    const body = `<div class="theme-edition" data-edition="${key}" data-language="${id}">
      <div class="theme-cover">
        <div class="theme-copy">
          <div class="theme-mark">${stamp(key)} ${tr('島嶼選景','Field guide','台湾の風景')} <i></i> ${label}</div>
          <h1>${guide.heading}</h1>
          <p>${guide.intro}</p>
          <div class="theme-tools">
            ${list.length ? `<a class="primary" data-film href="${film}">${icon('circle-play')}${tourText}</a>` : ''}
            ${tools}
          </div>
        </div>
        <a class="theme-landscape" href="${coverPath}">
          <img src="${escape(photo(selected))}" width="640" height="400" alt="" fetchpriority="high">
          <span>${icon('map-pin')}<b>${escape(selected.name)}</b>${icon('arrow-right')}</span>
        </a>
      </div>
      <section class="collection theme-collection" id="views">
        <div class="theme-heading"><h2>${guide.list}</h2>${solar ? dayPicker : ''}</div>
        <p class="theme-sub"><time hidden></time>${guidance}</p>
        ${weather?weatherPicker:''}
        ${(rain||weather) ? `<div class="theme-summary">
          <p role="status"></p>
          <a data-map href="${home[1]}${rain?'?weather=rain':''}">${icon('map')}${tr('在地圖上看','Open map','地図で見る')}</a>
        </div>` : ''}
        ${list.length?'':`<p>${tr('這組鏡頭暫停直播。','This collection is temporarily offline.','現在このテーマの配信は休止中です。')}</p>`}
        ${rain ? `<noscript>${tr('請啟用 JavaScript 讀取降雨觀測。','Enable JavaScript for current rain reports.','雨の観測情報には JavaScript が必要です。')}</noscript><template>${cards}</template>`:''}
        <div class="spots theme-grid">${rain?'':cards}</div>
        <div class="theme-empty" hidden><p></p><a href="${prefix}/${weather?'places':'weather'}/">${tr('瀏覽其他景點','Find other views','ほかの場所を見る')} ${icon('arrow-right')}</a></div>
      </section>
      <div class="theme-notes">
        <h2>${guide.note}</h2>
        <div><p>${guide.detail}</p>
        ${picks.map(c=>`<a href="${cameraPath(c)}">${escape(c.name)} ${icon('arrow-right')}</a>`).join('')}</div>
      </div>
      ${themeNav(id,prefix,key)}
    </div>`
    const links = (rain ? picks : list).map(c=>[c.name,cameraPath(c)])
    page({theme:true, title, description, image:photo(selected), crumbs:[home,[tr('景點索引','Places','一覧'),prefix+'/places/'],[label,path]],
      body, schema:[{'@type':'CollectionPage',name:guide.heading,description,url:'https://taiwan-view.sectools.tw'+path,
        ...(links.length?{mainEntity:itemList(links)}:{})}]})
  }
}
