import {weatherArt,weatherArtCSS} from './weather-art.js?v=8'
import {observe} from './weather-source.js?v=8'
import {lang} from './language.js?v=5'

const tr=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh
const labels={
  clear:tr('晴','Clear','晴れ'),partly:tr('多雲','Partly cloudy','晴れ時々曇り'),
  cloudy:tr('陰','Overcast','曇り'),rain:tr('雨','Rain','雨'),storm:tr('雷雨','Thunderstorm','雷雨'),
  snow:tr('雪','Snow','雪'),fog:tr('霧','Mist','霧'),wind:tr('強風','Windy','強風')
}
const source=tr('中央氣象署','CWA','台湾中央気象署')
const missing=tr('附近暫無觀測','No recent observation','付近の観測データなし')
const loading=tr('讀取天氣中…','Checking weather…','天気を取得中…')
const css=document.createElement('style')
css.textContent=weatherArtCSS
document.head.append(css)
let serial=0
function textNode(tag,label){
  const el=document.createElement(tag)
  el.textContent=label
  return el
}
function stationURL(id){
  return 'https://www.cwa.gov.tw/V8/'+(lang==='en'?'E':'C')+'/W/OBS_Station.html?ID='+encodeURIComponent(id)
}
function info(obs){
  const {id,day,time,km,temp,condition,kind,ms}=obs
  const label=lang==='zh-Hant'?condition:labels[kind]
  const degrees=temp==null?'':Math.round(temp)+'°'
  const short=label+(degrees?' · '+degrees+'C':'')
  const tempText=temp==null?'':temp.toFixed(1)+'°C'
  const station=lang==='en'?obs.nameEn:obs.name
  const detail=[label,tempText,ms==null?'':tr('風速 ','Wind ','風速 ')+ms+' m/s',source+' · '+station+' ('+km+' km)',day+' '+time+' UTC+8'].filter(Boolean).join(' · ')
  return {id,label,degrees,short,station,detail}
}
function render(el,obs,pending,mode,uid){
  el.replaceChildren()
  const expanded=mode==='detail'||mode==='spot'||mode==='list'
  el.hidden=!obs&&!expanded
  if(!obs){
    if(expanded)el.append(textNode('small',pending?loading:missing))
    el.removeAttribute('title')
    el.removeAttribute('aria-label')
    return
  }
  const {id,label,degrees,short,station,detail}=info(obs)
  el.title=detail
  el.setAttribute('aria-label',detail)
  el.innerHTML=weatherArt(obs.kind,uid)
  if(mode==='list'){
    el.append(textNode('span',label+' '+degrees),textNode('time',obs.time))
  }else if(mode==='spot'||mode==='detail'){
    const meta=document.createElement('a')
    meta.href=stationURL(id)
    meta.target='_blank'
    meta.rel='noopener'
    meta.textContent=tr('測站 ','','観測所 ')+station+' · '+obs.time
    meta.setAttribute('aria-label',detail)
    if(mode==='detail'){
      const copy=document.createElement('div')
      copy.append(textNode('strong',short),meta)
      meta.textContent=source+' · '+station+' ('+obs.km+' km) · '+obs.time
      el.append(copy)
    }else el.append(textNode('span',short),meta)
  }else el.append(textNode('span',mode==='film'?short:degrees))
}
export function watchWeather(c,el,mode='spot'){
  const uid='sky-'+(++serial)
  if(mode==='detail')el.classList.add('weatherDetail')
  return observe(c.slug,(obs,pending)=>render(el,obs,pending,mode,uid))
}

// Rain, mist and pools of sunlight are anchored to the actual camera coordinates.
// Each region has its own observation. Never put an effect on the live video.
function paintArea(el,obs){
  el.replaceChildren()
  el.hidden=!obs
  if(!obs)return
  el.dataset.kind=obs.kind
  el.style.setProperty('--drift',((obs.ms||0)*-.3-2).toFixed(1)+'px')
  const drop=['rain','storm','snow'].includes(obs.kind)
  const count=drop?16:obs.kind==='clear'?0:3
  for(let i=0;i<count;i++){
    const part=document.createElement('i')
    part.style.cssText='--x:'+((i*37+13)%94)+'%;--y:'+((i*23+9)%49)+'%;--lag:-'+(i*.417).toFixed(2)+'s'
    el.append(part)
  }
}

function weatherRow(list,name){
  const uid='sky-'+(++serial)
  const row=document.createElement('div')
  row.className='stationRow'
  const place=document.createElement('span')
  const station=document.createElement('a')
  station.target='_blank'
  station.rel='noopener'
  place.append(textNode('span',name),station)
  const observation=document.createElement('span')
  row.append(place,observation)
  list.append(row)
  return (obs,pending)=>{
    render(observation,obs,pending,'list',uid)
    station.hidden=!obs
    if(obs){
      const data=info(obs)
      row.title=data.detail
      station.href=stationURL(obs.id)
      station.replaceChildren(textNode('span',data.station),textNode('span',obs.km+' km'))
      station.setAttribute('aria-label',data.detail)
    }else{
      row.title=pending?loading:missing
      station.textContent=''
      station.removeAttribute('href')
    }
  }
}

// Keep the illustrations registered to unclustered places when the map moves.
export function weatherOnMap(container){
  const patches=new Map()
  const list=document.getElementById('weatherNearby')
  return function project(groups,frame){
    const visible=[]
    for(const {p,items} of groups){
      if(items.length!==1||p.x<frame.left+15||p.x>frame.w-12||p.y<12||p.y>frame.h-15)continue
      if(visible.some(v=>Math.hypot(v.x-p.x,v.y-p.y)<64))continue
      visible.push({x:p.x,y:p.y,cam:items[0]})
      if(visible.length===6)break
    }
    for(const [id,pair] of patches){
      if(!visible.some(v=>v.cam.id===id)){
        pair.off();pair.area.remove();pair.row.remove();patches.delete(id)
      }
    }
    for(const {x,y,cam} of visible){
      if(!patches.has(cam.id)){
        const area=document.createElement('span')
        area.className='weatherPatch mapped'
        area.setAttribute('aria-hidden','true')
        const row=document.createElement('div')
        list.append(row)
        const drawRow=weatherRow(row,cam.name)
        const off=observe(cam.slug,(obs,pending)=>{
          paintArea(area,obs)
          drawRow(obs,pending)
        })
        patches.set(cam.id,{area,row,off})
      }
      const {area}=patches.get(cam.id)
      area.style.left=x+'px'
      area.style.top=y+'px'
      container.prepend(area)
    }
    list.hidden=!visible.length
  }
}

let detach=[]
export function weatherOverview(cameras){
  for(const off of detach)off()
  detach=[]
  const list=document.getElementById('weatherRows')
  list.replaceChildren()
  for(const cam of cameras){
    const pin=document.querySelector('[data-point="'+cam.id+'"]')
    const card=document.querySelector('[data-preview="'+cam.id+'"]')
    if(!pin||!card)continue
    const badge=document.createElement('span')
    badge.className='weatherStamp'
    badge.setAttribute('aria-hidden','true')
    card.append(badge)
    const area=document.createElement('span')
    area.className='weatherPatch'
    area.setAttribute('aria-hidden','true')
    area.style.left=pin.style.left
    area.style.top=pin.style.top
    pin.before(area)
    const drawRow=weatherRow(list,card.querySelector('.sceneTitle').textContent)
    const uid='sky-'+(++serial),play=card.querySelector('button')||card,baseLabel=play.getAttribute('aria-label')
    detach.push(observe(cam.slug,(obs,pending)=>{
      render(badge,obs,pending,'stamp',uid+'-card')
      drawRow(obs,pending)
      paintArea(area,obs)
      const description=obs?info(obs).detail:pending?loading:missing
      card.title=description
      play.setAttribute('aria-label',baseLabel+' · '+description)
    }))
  }
  // The illustrated boat follows the wind on the south coast.
  const artwork=document.querySelector('.tv-coast-sketch')
  if(artwork){
    detach.push(observe('sail-rock-beach',obs=>{
      const speed=Math.min(12,obs?.ms??3)
      artwork.style.setProperty('--bob',(4.5-speed*.24)+'s')
      artwork.style.setProperty('--flutter',(2.5-speed*.16)+'s')
    }))
  }
}
