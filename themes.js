import {taiwanSky} from './solar.js?v=12'
import {weatherIndex, matchesWeather} from './weather-filter.js?v=9'
import {weatherArt, weatherArtCSS} from './weather-art.js?v=8'
import {observe} from './weather-source.js?v=8'

const root = document.querySelector('.theme-edition')
if (root) init(root)

function init(root) {
  const {edition,language} = root.dataset
  const tr = (zh,en,ja) => ({zh,en,ja})[language]
  const labels = {
    clear:tr('晴','Clear','晴れ'), partly:tr('多雲','Partly cloudy','晴れ時々曇り'),
    cloudy:tr('陰','Overcast','曇り'), rain:tr('雨','Rain','雨'),
    storm:tr('雷','Thunder','雷'), fog:tr('霧','Mist','霧'),
    snow:tr('雪或冰粒','Snow or ice','雪・氷の粒'), wind:tr('強風','Windy','強風'),
  }
  const rain = edition==='rain'
  const solar = edition==='sunrise' || edition==='sunset'
  const date = root.querySelector('.theme-sub time')
  const grid = root.querySelector('.theme-grid')
  // Rain cards remain inert until a station actually reports rain.
  const container = rain ? root.querySelector('template').content : grid
  const cameras = [...container.querySelectorAll('[data-camera]')].map(el=>({
    slug:el.dataset.camera, lat:Number(el.dataset.lat), lng:Number(el.dataset.lng), el,
    observation:el.querySelector('.theme-observation'), sun:el.querySelector('.theme-solar'),
  }))
  if (!cameras.length) return
  const status = root.querySelector('[role=status]')
  const empty = root.querySelector('.theme-empty')
  const film = root.querySelector('[data-film]')
  const map = root.querySelector('[data-map]')
  const cover = root.querySelector('.theme-landscape')
  const picture=cover.querySelector('img'), caption=cover.querySelector('b')
  const original={src:picture.src,href:cover.href,title:caption.textContent}
  function setCover(src,href,title){
    if(picture.src!==src)picture.src=src
    cover.href=href
    caption.textContent=title
  }
  function syncCover(visible){
    if(!condition){setCover(original.src,original.href,original.title);return}
    if(!visible.length){
      const radar=root.querySelector('.theme-tools a[href*="radar="]')
      setCover(new URL('/assets/hills.svg',location.href).href,radar.href,radar.textContent.trim())
      return
    }
    const chosen=visible.find(c=>c.el.querySelector('a.spot').href===cover.href)||visible[0]
    const link=chosen.el.querySelector('a.spot')
    setCover(link.querySelector('img').src,link.href,link.querySelector('h3').textContent.trim())
  }
  const dayButtons = root.querySelectorAll('[data-day]')
  const conditionButtons = root.querySelectorAll('[data-condition]')
  const index = weatherIndex(cameras, observe, render)
  let day = 0, condition = rain?'rain':''
  const css = document.createElement('style')
  css.textContent = weatherArtCSS
  document.head.append(css)
  for (const el of root.querySelectorAll('.theme-days, .theme-options')) el.hidden=false
  for (const c of cameras) c.observation.parentElement.hidden = false
  for (const button of dayButtons) button.onclick = () => {
    day = Number(button.dataset.day)
    for (const b of dayButtons) b.setAttribute('aria-pressed',b===button)
    updateClock()
  }
  for (const button of conditionButtons) button.onclick = () => {
    condition = button.dataset.condition
    for (const b of conditionButtons) b.setAttribute('aria-pressed',b===button)
    for (const a of [film,map]) {
      const url = new URL(a.href)
      if (condition) url.searchParams.set('weather',condition)
      else url.searchParams.delete('weather')
      a.href = url.href
    }
    render()
  }

  function updateClock() {
    const now = new Date()
    const target = new Date(now.getTime() + day*86400000)
    const localDay = new Date(target.getTime()+8*3600000).toISOString().slice(0,10)
    const taiwan = taiwanSky(now)
    root.style.setProperty('--night',taiwan.night)
    date.hidden = false
    date.dateTime = localDay
    date.textContent = localDay.slice(5).replace('-','/')+' '+(solar?'':taiwan.clock+' ')+'UTC+8'
    if (!solar) return
    const label = edition==='sunrise'?tr('日出','Sunrise','日の出'):tr('日落','Sunset','日没')
    for (const c of cameras) {
      const value = taiwanSky(target,c.lat,c.lng)[edition]
      const t = document.createElement('time')
      t.dateTime = localDay+'T'+value+':00+08:00'
      t.textContent = value
      c.sun.hidden=false
      c.sun.replaceChildren(label+' ', t)
      // Tomorrow's sun time must never be paired with today's weather.
      c.observation.hidden = day!==0
    }
  }
  function updateStation(c,obs) {
    if (c.updated && c.last === obs) return
    c.updated=true
    c.last=obs
    if (!obs) {
      c.observation.textContent = obs===undefined ?
        tr('查詢測站中…','Checking stations…','観測データを取得中…') :
        tr('附近暫無觀測','No recent report','付近の観測なし')
      return
    }
    const {name,nameEn,id,kind,condition,temp,km,time,day} = obs
    const nearby = language==='en'?nameEn:name
    const label = language==='zh'?condition:
      kind==='storm' && condition.includes('雨') ? tr('雷雨','Thunderstorm','雷雨') : labels[kind]
    const link = document.createElement('a')
    link.href = 'https://www.cwa.gov.tw/V8/'+(language==='en'?'E':'C')+'/W/OBS_Station.html?ID='+encodeURIComponent(id)
    link.target='_blank'
    link.rel='noopener'
    const text = document.createElement('strong')
    text.textContent=label+(temp==null?'':' '+temp.toFixed(1)+'°C')
    const station = document.createElement('span')
    station.textContent=nearby+' · '+km+' km · '+time
    link.title=tr('中央氣象署','CWA','台湾中央気象署')+' · '+nearby+' · '+day+' '+time+' UTC+8'
    link.append(text,station)
    c.observation.innerHTML=weatherArt(kind,'station-'+c.slug)
    c.observation.append(link)
  }

  function render() {
    const visible = []
    let known=0
    for (const c of cameras) {
      const obs = index.reports.get(c)
      if (obs) known++
      const show = matchesWeather(condition,obs)
      if (rain) {
        if (show && c.el.parentNode!==grid) grid.append(c.el)
        if (!show && c.el.parentNode===grid) c.el.remove()
      } else c.el.hidden = !show
      if (show) {
        visible.push(c)
        updateStation(c,obs)
      }
    }
    if (!status) return
    syncCover(visible)
    const n = visible.length
    grid.hidden = n===0
    film.hidden = n===0 && index.ready
    for (const b of conditionButtons) {
      const key = b.dataset.condition
      const count = key ? cameras.filter(c=>matchesWeather(key,index.reports.get(c))).length : cameras.length
      b.querySelector('small').textContent = key && !index.ready && !count ? '…' : count
    }
    const coverage = known+'/'+cameras.length
    const message = !index.ready ? tr('正在查詢各地測站…','Checking local stations…','各地の観測データを取得中…'):
      tr(coverage+' 處有觀測',coverage+' places reporting',coverage+' か所の観測あり')
    const next = tr('顯示 '+n+' 處',n+(n===1?' place':' places'),n+' か所を表示')+' · '+message
    if (status.textContent!==next) status.textContent=next
    empty.hidden = n!==0 || !index.ready
    if (!empty.hidden) empty.querySelector('p').textContent = !known ?
      tr('暫時收不到測站資料，稍後會自動重試。','No recent weather data. Retrying automatically.','観測データがありません。自動で再取得します。') :
      rain ? tr('目前有資料的景點附近都沒有報雨。','No rain reported near the available cameras.','現在、観測データのある場所で雨の報告はありません。') :
      tr('目前沒有符合這種天氣的景點。','No matching weather reports right now.','現在この天気に当てはまる場所はありません。')
  }
  updateClock()
  render()
  index.start()
  setInterval(updateClock,60_000)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateClock()})
}
