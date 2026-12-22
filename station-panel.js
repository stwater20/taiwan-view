import {observeStations} from './station-data.js?v=11'
import {weatherArt,weatherArtCSS} from './weather-art.js?v=8'
import {taiwanSky} from './solar.js?v=7'

const lang=document.documentElement.lang
const tr=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh
const source=tr('中央氣象署','Taiwan CWA','台湾中央気象署')
const condition={
  clear:tr('晴','Clear','晴れ'),partly:tr('多雲','Partly cloudy','晴れ時々曇り'),
  cloudy:tr('陰','Overcast','曇り'),rain:tr('雨','Rain','雨'),
  storm:tr('雷雨','Thunderstorm','雷雨'),snow:tr('雪','Snow','雪'),
  fog:tr('霧','Fog','霧'),wind:tr('強風','Windy','強風')
}
const hourly=tr('近 1 小時','Last hour','直近1時間')
const daily=tr('今日累積','Today','今日の累計')
const trace=tr('雨跡','Trace','微量')
const drop=`<svg class="spDrop" aria-hidden="true" viewBox="0 0 32 40" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path d="M16 2C14 10 4 16 4 25a12 12 0 0 0 24 0C28 17 19 10 16 2Z" fill="#cbe4df" stroke="#427a77" stroke-width="1.6"/>
  <path d="M5 25Q10 22 16 25T27 25a11 11 0 0 1-22 0" fill="#7ab3ae"/>
  <path d="M9 23q.6-3.7 5-9" stroke="#ffffed" stroke-width="3"/>
  <path d="M23 18h-4m6 5h-3m3 5h-6" stroke="#326866" stroke-width="1.5"/>
</svg>`
let serial=0,stylesReady=false,names={}
function stylePanel(){
  if(stylesReady)return
  stylesReady=true
  if(!document.querySelector('link[href*="station-panel.css"]')){
    const link=document.createElement('link')
    link.rel='stylesheet'
    link.href='/station-panel.css?v=11'
    document.head.append(link)
  }
  if(![...document.head.querySelectorAll('style')].some(style=>style.textContent.includes('.tv-weather-art .wa-day'))){
    const style=document.createElement('style')
    style.textContent=weatherArtCSS
    document.head.append(style)
  }
}
function tag(name,cls,text){
  const el=document.createElement(name)
  el.className=cls
  if(text!=null)el.textContent=text
  return el
}
function details(row){
  const rainfall=!row.kind
  const type=rainfall?tr('雨量站','Gauge','雨量計'):tr('測站','Station','観測所')
  const place=lang==='en'?(names[row.id]||row.id):row.name
  const km=row.km.toFixed(1)+' km'
  const link=tag('a','spSite')
  link.href='https://opendata.cwa.gov.tw/dataset/observation/'+row.source
  link.target='_blank'
  link.rel='noopener noreferrer'
  const title=[source,type,place,km,row.id].join(' · ')
  link.title=title
  link.setAttribute('aria-label',title)
  link.append(tag('span','spType',type),tag('span','spName',place),tag('span','spDistance',km))
  const iso=new Date(row.at+8*3600_000).toISOString()
  const stamp=iso.slice(5,10).replace('-','/')+' '+iso.slice(11,16)
  const time=tag('time','spTime',stamp)
  time.dateTime=new Date(row.at).toISOString()
  time.title=source+' · '+stamp+' UTC+8'
  return [link,time]
}
function amount(title,n){
  const line=tag('div','spAmount')
  const value=tag('strong','spNumber',n===null?'—':n==='T'?trace:n.toFixed(1))
  if(typeof n==='number')value.append(tag('small','spUnit',' mm'))
  line.append(tag('span','spLabel',title),value)
  return line
}
function reading(row,rain,loading,uid){
  const part=tag('div',rain?'spReading spRain':'spReading spAir')
  const hero=tag('div','spHero')
  if(!row){
    hero.textContent=rain?tr('雨量','Rainfall','雨量'):tr('天氣','Weather','天気')
    part.append(hero,tag('span','spMissing',loading?tr('讀取中…','Loading…','取得中…'):
      tr('附近暫無觀測','No recent data nearby','付近の観測データなし')))
    return part
  }
  const main=tag('div','spValues')
  if(rain){
    hero.innerHTML=drop
    main.append(amount(hourly,row.hour),amount(daily,row.today))
  }else{
    hero.innerHTML=weatherArt(row.kind,uid)
    const label=tr(row.condition,condition[row.kind],condition[row.kind])
    const temp=tag('strong','spTemperature',row.temp===null?'—':row.temp.toFixed(1))
    temp.append(tag('small','spUnit','°C'))
    main.append(tag('span','spCondition',label),temp)
  }
  hero.append(main)
  part.append(hero,...details(row))
  return part
}

export function stationPanel(el,{lat,lng,slug}){
  stylePanel()
  const uid='station-'+(++serial)
  el.classList.add('stationPanel')
  el.hidden=false
  el.setAttribute('role','group')
  el.setAttribute('aria-label',tr('附近觀測 · 中央氣象署','Nearby conditions · Taiwan CWA','周辺の観測値 · 台湾中央気象署'))
  const grid=tag('div','spGrid')
  el.replaceChildren(grid)
  let key,active=true,last
  function render(air,rain,waitAir,waitRain){
    const next=JSON.stringify([air,rain,!air&&waitAir,!rain&&waitRain])
    el.style.setProperty('--night',taiwanSky().night.toFixed(4))
    if(next===key)return
    key=next
    last=[air,rain,waitAir,waitRain]
    grid.replaceChildren(reading(air,false,waitAir,uid),reading(rain,true,waitRain,uid))
  }
  const stop=observeStations({lat,lng,slug},render)
  if(lang==='en')import('./station-names.js?v=11').then(module=>{
    names=module.names
    if(active&&last){key=null;render(...last)}
  }).catch(()=>{}) // Keep station codes if the optional English index is offline.
  return ()=>{active=false;stop()}
}
