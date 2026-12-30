import { themePools } from '../theme-pools.js'

// The location and viewing angle are stable across stream restarts.
// Keep live readings and local times out of prebuilt metadata.
const notes = {
  taipingshan: {
    title: ['太平山即時影像｜太平山莊天氣、雲霧與景觀平台直播', 'Taipingshan Live Cam | Villa Lookout, Weather & Fog', '太平山ライブカメラ｜太平山荘の天気と展望台の霧'],
    tip: [
      '太平山莊附近起霧了嗎？景觀平台前的樹梢還看得清楚，後方山稜卻消失時，留意霧何時越過樹頂。想看蹦蹦車站，可切換到園區的另一支鏡頭。',
      'Is it foggy at Taipingshan Villa? Compare the treetops by the lookout with the ridge behind them. The park also has a separate camera at the Bong Bong Train station.',
      '太平山荘の霧の深さは、展望台の手前にある梢と奥の稜線を見比べると分かります。トロッコ列車の駅は園内の別のカメラでご覧ください。'
    ],
    link: ['https://tps.forest.gov.tw/TPSWeb/wSite/ct?ctNode=381&mp=1&xItem=5370', '園區即時影像與蹦蹦車站', 'Park and station cameras', '園内とトロッコ駅の映像'],
  },
  'anping-sunset-platform': {
    title: ['安平觀夕平台即時影像｜台南海邊夕陽、天氣與雨量', 'Anping Sunset Live Cam | Tainan Coast, Weather & Rain', '台南・安平観夕平台のライブカメラ｜海辺の夕日と天気'],
    tip: [
      '從安平海邊往西看，夕陽會在海面留下一道亮光。日落前先找雲縫，再看看南邊的黃金海岸，哪一段海岸的晚霞更鮮明？',
      'Look west from Anping for a trail of sunlight across the waves. Just before sunset, compare the clouds here with those farther south on Tainan’s Gold Coast.',
      '安平の浜から西を見ると、海面に夕日が一筋の光を描きます。日没前には南の黄金海岸と見比べて、雲の切れ間を探してみましょう。'
    ],
    link: ['tainan-gold-coast', '對照台南黃金海岸', 'Compare Tainan Gold Coast', '台南・黄金海岸と見比べる'],
    reference: 'https://twtainan.net/zh-tw/attractions/detail/810/',
  },
  'dongyin-zhongzhu-harbor': {
    title: ['中柱港即時影像｜馬祖東引港口直播與附近天氣', 'Zhongzhu Harbor Live Cam | Dongyin, Matsu Islands', '馬祖・東引の中柱港ライブカメラ｜港の様子と天気'],
    tip: [
      '中柱港三面環山。順著山腳一路往外看，港口開闊處的細浪常比岸邊明顯。要等船入港，請查馬祖船班動態，海面看來平靜也可能停航。',
      'Hills shelter Zhongzhu Harbor on three sides. Compare the ripples at the harbor entrance with the water by the quay. Check the ferry board for cancellations, even in calm conditions.',
      '三方を山に囲まれた中柱港。港の入り口と岸壁のそばで波の立ち方がどう違うか見比べてみましょう。海が穏やかに見えても、運航状況は船便案内でご確認ください。'
    ],
    link: ['https://etravel.matsu.gov.tw/ferry', '馬祖船班即時動態', 'Matsu ferry departures', '馬祖の船便案内'],
  },
  'yuanfeng-sky': {
    title: ['鳶峰觀景台即時影像｜合歡山全天域星空直播', 'Yuanfeng All-Sky Live Cam | Stargazing on Hehuanshan', '合歓山・鳶峰展望台ライブカメラ｜全天の星空'],
    tip: [
      '鳶峰的全天域鏡頭朝上，圓心是頭頂，圓周是山影。白天看雲從哪個方向飄進來，入夜後找找星光。想看合歡山的公路和山坡，可切換到武嶺亭。',
      'The Yuanfeng camera looks straight up. The center is overhead and the rim follows the mountains. Watch clouds by day and stars at night. For the road and slopes, switch to Wuling Pass.',
      '鳶峰の全天カメラは真上を向いています。円の中心は頭上、縁は山の稜線。昼は雲、夜は星を探してみましょう。合歓山の道路や斜面は武嶺亭から見渡せます。'
    ],
    link: ['wuling-pass', '改看武嶺亭山景', 'View Wuling Pass', '武嶺亭からの山景色'],
  },
  'ogasawara-lookout': {
    title: ['阿里山即時影像｜小笠原山觀景台日出、雲海與天氣', 'Alishan Sunrise Live Cam | Ogasawara Lookout & Weather', '阿里山のご来光ライブカメラ｜小笠原山の雲海と天気'],
    tip: [
      '想看阿里山日出，試著在預估時間前十五分鐘打開小笠原山的直播。山稜可能遮住初升的太陽，先留意哪一段雲邊開始透光。',
      'Open the Ogasawara Lookout stream about 15 minutes before sunrise. Watch for light along the edges of clouds. The first glimpse of the sun can come later as it clears the ridge.',
      '阿里山の朝日は、日の出予想時刻の15分前から小笠原山の映像で。山の稜線から太陽が顔を出す前に、雲の端が光り始めます。'
    ],
    link: ['eryanping-trail', '再看二延平步道的雲海', 'Clouds at Eryanping Trail', '二延平歩道の雲海も見る'],
  },
  xiangshan: {
    title: ['象山即時影像｜台北 101 夜景、信義區天氣與日落時間', 'Taipei 101 Live Cam | Elephant Mountain Skyline & Weather', '象山ライブカメラ｜台北101の夜景と信義区の天気'],
    link: ['dadaocheng', '到大稻埕看河岸亮燈', 'See the lights at Dadaocheng', '大稲埕の川沿いの灯り'],
  },
  'keelung-plaza': {
    title: ['基隆海洋廣場即時影像｜基隆港船景、天氣與雨量', 'Keelung Harbor Live Cam | Maritime Plaza & Local Weather', '基隆海洋広場ライブカメラ｜基隆港の船と天気'],
    link: ['dongyin-zhongzhu-harbor', '看海的另一端，東引中柱港', 'Across the water to Dongyin', '海の向こうの東引・中柱港'],
  },
  'nanliao-coast': {
    title: ['新竹南寮即時影像｜海岸天氣、雨量與夕陽', 'Hsinchu Live Cam | Nanliao Coast, Weather & Sunset', '新竹・南寮海岸ライブカメラ｜夕日と天気'],
    link: ['yongan-harbor', '往北看永安漁港', 'North to Yong’an Harbor', '北へ、永安漁港を見る'],
  },
  'wuling-pass': {
    title: ['合歡山武嶺即時影像｜武嶺亭天氣與冬季雪景', 'Hehuanshan Live Cam | Wuling Pass Weather & Winter Snow', '合歓山・武嶺亭ライブカメラ｜峠の天気と冬の雪景色'],
    link: ['yuanfeng-sky', '看鳶峰的全天域星空', 'See the sky over Yuanfeng', '鳶峰の全天カメラを見る'],
  },
  'eryanping-trail': {
    title: ['阿里山二延平步道即時影像｜茶園雲海與夕陽', 'Eryanping Trail Live Cam | Alishan Clouds & Sunset', '阿里山・二延平歩道のライブカメラ｜茶畑と雲海、夕焼け'],
    link: ['ogasawara-lookout', '到小笠原山等日出', 'Sunrise at Ogasawara Lookout', '小笠原山で朝日を待つ'],
  },
  jiufen: {
    title: ['九份即時影像｜九份山城夜景、天氣與雨量', 'Jiufen Live Cam | Hillside Lights, Weather & Rain', '九份ライブカメラ｜山あいの夜景と天気'],
    link: ['keelung-plaza', '再看基隆港夜景', 'See Keelung Harbor at night', '基隆港の夜景も見る'],
  },
  'duoliang-station': {
    title: ['多良車站即時影像｜台東海景、火車與日出時間', 'Duoliang Station Live Cam | Coastal Trains & Taitung Sunrise', '多良駅ライブカメラ｜台東の海と列車、日の出時刻'],
    link: ['sanxiantai', '往北看三仙台日出', 'North to Sanxiantai at sunrise', '三仙台の日の出を見る'],
  },
}

const topics = {
  sunrise: ['日出', 'Sunrise', '日の出'],
  sunset: ['夕陽', 'Sunset', '夕日'],
  'sea-of-clouds': ['雲海', 'Sea of clouds', '雲海'],
  snow: ['雪景', 'Snow', '雪景色'],
  'night-view': ['夜景', 'Night views', '夜景'],
  weather: ['全台天氣', 'Taiwan weather', '台湾の天気'],
  rain: ['哪裡下雨', 'Rain now', '雨の地域'],
}

export function spotlight(c, tr) {
  const note = notes[c.slug]
  const [to, ...label] = note?.link || []
  return {
    title: note?.title && tr(...note.title),
    tip: note?.tip ? tr(...note.tip) : c.tip,
    reference: note?.reference || c.reference,
    link: to && { to, label: tr(...label) },
    topics: Object.entries(topics)
      .filter(([key]) => !themePools[key].length || themePools[key].includes(c.slug))
      .map(([key, title]) => [key, tr(...title)]),
  }
}
