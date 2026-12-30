import {taiwanSky} from './solar.js?v=12'
import {themePools} from './theme-pools.js?v=1'

const minutes = clock => Number(clock.slice(0,2))*60 + Number(clock.slice(3))

// Give the countdown to a view from the corresponding tour. A clear station
// report improves the ranking, but never promises that the sun is visible.
function horizon(slug,sky,kind,tr) {
  if (kind && !['clear','partly','cloudy'].includes(kind)) return
  for (const event of ['sunrise','sunset']) {
    if (!themePools[event].includes(slug)) continue
    const left = minutes(sky[event]) - minutes(sky.clock)
    if (left > 45 || left < -20) continue
    const dawn = event==='sunrise'
    const name = dawn ? tr('日出','Sunrise','日の出') : tr('日落','Sunset','日没')
    const reason = left>0 ?
      tr(`約 ${left} 分鐘後${name}`,`${name} in ~${left} min`,`${name}まで約${left}分`) :
      tr(`${name}約在 ${sky[event]}`,`${name} ~${sky[event]}`,`${name}は${sky[event]}頃`)
    return {tag:dawn?'dawn':'dusk',reason,bonus:60+({clear:8,partly:4,cloudy:-8}[kind]||0)}
  }
}

function report(obs,night,tr) {
  switch (obs?.kind) {
    case 'clear': return {tag:night?'night':'sun',bonus:23,reason:tr('附近測站報晴','Clear nearby','付近の観測は晴れ')}
    case 'rain': return {tag:'rain',bonus:22,reason:tr('附近測站報雨','Rain nearby','付近で雨を観測')}
    case 'storm': return {tag:obs.condition?.includes('雨')?'rain':'cloud',bonus:22,reason:tr('附近測站觀測到雷','Thunder nearby','付近で雷を観測')}
    case 'snow': return {tag:'cloud',bonus:27,reason:tr('測站觀測到雪或冰粒','Snow or ice nearby','付近で雪か氷粒を観測')}
    case 'fog':
      if (obs.condition?.includes('霧')) return {tag:'cloud',bonus:18,reason:tr('附近測站有霧','Fog nearby','付近で霧を観測')}
      break
    case 'partly': return {tag:'cloud',bonus:10,reason:tr('附近測站有雲','Some clouds nearby','付近に雲あり')}
    case 'cloudy': return {tag:'cloud',bonus:8,reason:tr('附近測站報陰','Overcast nearby','付近の観測は曇り')}
  }
}

function scene(slug,category,night,tr) {
  if (slug==='wuling-salmon') return tr('找找水裡的鮭魚','Look for salmon','水中のサケを探す')
  if (slug==='yuanfeng-sky') return night ? tr('山上的夜空','Mountain night sky','山の夜空') : tr('仰望山頂的天空','Sky above the peaks','山の空を見上げる')
  if (slug==='taoyuan-airport') return tr('等一架飛機起飛','Watch for takeoffs','飛行機の離陸を待つ')
  if (slug==='duoliang-station') return tr('在海邊等火車','Trains by the sea','海辺で列車を待つ')
  if (slug==='zhinan-temple') return tr('山林裡的廟宇','A hillside temple','山あいの廟')
  if (night) {
    switch (category) {
      case '城市': return tr('看看城市的燈火','City lights','街の灯りを眺める')
      case '山林': return tr('山裡的夜色','Mountain nights','山の夜')
      case '湖泊': return tr('夜色中的湖畔','Lakeside at night','夜の湖畔')
      case '海岸': return tr('入夜後的海邊','Coast after dark','夜の海辺')
      default: return tr('夜裡的小鎮','Town after dark','夜の街を歩く')
    }
  }
  switch (category) {
    case '海岸': return tr('沿著海岸慢慢看','Along the coast','海沿いをゆっくり')
    case '湖泊': return tr('在湖邊歇一會','Pause by the lake','湖畔でひと休み')
    case '山林': return tr('走進山林','Into the mountains','山へ出かける')
    case '城市': return tr('看看城市的日常','City life','街の日常をのぞく')
    default: return tr('走一趟小鎮','Around town','街を散策する')
  }
}

// observations is a Map keyed by camera slug. Use only reports within the
// same freshness window as weather-data.js, including across Taiwan midnight.
export function pickNow(cams,observations,now=new Date(),lang='zh-Hant') {
  const tr = (zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh
  const candidates = []
  const hour = Math.floor(now.getTime()/3_600_000)
  for (const camera of cams) {
    if (camera.offline || camera.maintenance) continue
    const {slug,lat,lng} = camera
    const city = camera.cityZh || camera.city
    const category = camera.categoryZh || camera.category
    const sky = taiwanSky(now,lat,lng)
    const night = sky.period==='night'
    const obs = observations?.get(slug)
    const age = (now.getTime()-obs?.at)/60_000
    const fresh = age>=-2 && age<=75 ? obs : null
    const solar = horizon(slug,sky,fresh?.kind,tr)
    // The salmon camera is underwater, out of sight of surface weather.
    const weather = slug==='wuling-salmon' ? null : report(fresh,night,tr)
    const fallback = {tag:sky.period,reason:scene(slug,category,night,tr),bonus:0}
    // At night favor lit views over unlit beaches even in interesting weather.
    const score = night ? (themePools['night-view'].includes(slug)?36:category==='城市'?6:0) : 0
    candidates.push({camera,city,category,score,solar,weather,fallback})
  }

  // Rotate equal choices hourly. After each pick favor a different reason,
  // county and landscape so a region-wide shower doesn't fill the whole row.
  const picks = [], counties = new Set(), categories = new Set(), tags = new Set()
  while (picks.length<3) {
    let best, high = -Infinity
    for (let i=0;i<candidates.length;i++) {
      const c = candidates[(i+Math.abs(hour)*7)%candidates.length]
      if (picks.some(p=>p.camera.slug===c.camera.slug)) continue
      const hint = [c.solar,c.weather].find(h=>h&&!tags.has(h.tag)) || c.fallback
      const score = c.score + hint.bonus - (counties.has(c.city)?18:0) - (categories.has(c.category)?6:0)
      if (score>high) { high=score; best={...c,...hint} }
    }
    if (!best) break
    const {camera,reason,tag,category,city} = best
    picks.push({camera,reason,tag})
    counties.add(city)
    categories.add(category)
    tags.add(tag)
  }
  return picks
}
