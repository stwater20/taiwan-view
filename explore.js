import {lang,t} from './language.js?v=5'
import {themePools} from './theme-pools.js?v=1'
import {observe} from './weather-source.js?v=8'
import {weatherIndex,matchesWeather} from './weather-filter.js?v=9'
import {watchWeather} from './weather.js?v=16'

const tr=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh
const photo=c=>c.photo?'/'+c.photo:'https://i.ytimg.com/vi/'+c.id+'/mqdefault.jpg'
const number=n=>String(n).padStart(2,'0')

// Native dialog leaves anchors, scroll position and browser history intact.
export function installJourneys({cams,icon,heart,frame}){
  const guide=document.querySelector('#journeys')
  const places=cams.filter(c=>!c.maintenance&&!c.offline)
  if(!guide||!places.length)return
  const find=slug=>places.find(c=>c.slug===slug)
  const featured=[...guide.querySelectorAll('[data-stop]')].map(b=>find(b.dataset.stop)).filter(Boolean)
  const panel=document.createElement('dialog')
  panel.id='postcards'
  panel.setAttribute('aria-labelledby','postcardTitle')
  const prev=tr('上一站','Previous stop','前のスポット')
  const next=tr('下一站','Next stop','次のスポット')
  const mapLabel=tr('看地圖','Map','地図')
  panel.innerHTML=`<div class="postcardBar">
      <span>${icon('route')}</span><h2 id="postcardTitle"></h2><small></small>
      <button type="button" data-close aria-label="${t('關閉預覽')}" autofocus>${icon('x')}</button>
    </div>
    <p class="postcardEmpty" role="status" hidden></p>
    <div class="postcardContents">
      <div class="postcardPicture"></div>
      <div class="postcardMeta">
        <div aria-live="polite" aria-atomic="true"><div class="postcardLocation"></div><h3></h3></div>
        <div class="postcardTools"></div>
        <div class="weatherLine"></div>
      </div>
      <div class="postcardNav">
        <button data-move="-1" aria-label="${prev}">${icon('chevron-left')}</button>
        <div class="postcardStrip"></div>
        <button data-move="1" aria-label="${next}">${icon('chevron-right')}</button>
      </div>
    </div>
    <div class="postcardFoot">
      <a class="postcardStory">${t('閱讀故事')} ${icon('arrow-right')}</a>
      <a class="postcardFilm">${icon('play')} ${tr('從這裡巡遊','Tour from here','ここから巡る')}</a>
    </div>`
  document.body.append(panel)
  const get=s=>panel.querySelector(s)
  const picture=get('.postcardPicture'),strip=get('.postcardStrip')
  const story=get('.postcardStory'),film=get('.postcardFilm')
  const empty=get('.postcardEmpty'),content=get('.postcardContents')
  let key,route=[],current,stopWeather,touch
  const rain=weatherIndex(places,observe,()=>{
    if(key!=='rain'||!panel.open)return
    setStops(places.filter(c=>matchesWeather('rain',rain.reports.get(c))))
  })
  function center(){
    const active=strip.querySelector('[aria-current]')
    if(!active)return
    const shift=active.getBoundingClientRect().left-strip.getBoundingClientRect().left
    strip.scrollLeft+=shift+(active.offsetWidth-strip.clientWidth)/2
  }
  new ResizeObserver(center).observe(strip)
  function play(){
    picture.innerHTML=frame(current,true)
    picture.querySelector('iframe').focus({preventScroll:true})
  }
  function show(c){
    current=c
    const index=route.indexOf(c)
    get('.postcardBar small').textContent=number(index+1)+' / '+number(route.length)
    for(const [i,b] of [...strip.children].entries()){
      if(i===index)b.setAttribute('aria-current','true')
      else b.removeAttribute('aria-current')
      b.tabIndex=i===index?0:-1
    }
    center()
    // Late station updates can grow the rain route. Keep the playing iframe.
    if(picture.dataset.slug===c.slug)return
    stopWeather?.()
    picture.dataset.slug=c.slug
    picture.innerHTML=`<button class="postcardPlay">
      <img alt="" draggable="false" src="${photo(c)}">
      <span>${icon('play')}${t('看直播')}</span>
      <small>${c.photo?tr('景點示意照','Scenic photo','現地の参考写真'):tr('頻道封面','Video thumbnail','サムネイル')}</small>
    </button>`
    picture.querySelector('button').onclick=play
    get('h3').textContent=c.name
    get('.postcardLocation').textContent=c.city+' · '+c.district
    get('.postcardTools').innerHTML=heart(c)+`<a href="./?place=${c.slug}" aria-label="${mapLabel}" title="${mapLabel}">${icon('map-pin')}</a>`
    stopWeather=watchWeather(c,get('.weatherLine'))
    story.href='./camera/'+c.slug+'/'
    film.href='./?theme='+key+'&film='+c.slug
  }
  function setStops(stops,first){
    route=stops
    const none=!stops.length
    empty.hidden=!none
    content.hidden=none
    film.hidden=none||!key
    get('.postcardNav').hidden=stops.length<2
    story.innerHTML=(none?tr('查看主題','Open guide','ガイドへ'):t('閱讀故事'))+' '+icon('arrow-right')
    if(none){
      clearScene()
      get('.postcardBar small').textContent=''
      story.href='./'+key+'/'
      const waiting=tr('正在查詢附近測站…','Checking nearby stations…','観測データを取得中…')
      const noRain=tr('目前有回報的測站中，沒有景點附近正在下雨。','No stations near these places are reporting rain.','現在、付近の観測所から降雨の報告はありません。')
      const missing=tr('暫時讀不到測站資料，請稍後再試。','Station data unavailable. Please try again later.','観測データを取得できません。しばらくしてからお試しください。')
      empty.textContent=key!=='rain'?t('找不到符合的鏡頭'):!rain.ready?waiting:[...rain.reports.values()].some(Boolean)?noRain:missing
      return
    }
    const focused=strip.contains(document.activeElement)
    if(stops.length!==strip.children.length||stops.some((c,i)=>strip.children[i].dataset.to!==c.slug)){
      strip.replaceChildren(...stops.map(c=>{
        const b=document.createElement('button')
        b.title=c.name
        b.setAttribute('aria-label',c.name)
        b.dataset.to=c.slug
        b.innerHTML=`<img alt="" src="${photo(c)}" loading="lazy">`
        return b
      }))
    }
    show(first||stops.find(c=>c===current)||stops[0])
    if(focused)strip.querySelector('[aria-current]').focus({preventScroll:true})
  }
  function clearScene(){
    stopWeather?.()
    stopWeather=null
    current=touch=null
    delete picture.dataset.slug
    picture.replaceChildren()
    strip.replaceChildren()
  }
  function move(delta){
    if(route.length<2)return
    const focus=strip.contains(document.activeElement)||picture.contains(document.activeElement)
    show(route[(route.indexOf(current)+delta+route.length)%route.length])
    if(focus)strip.querySelector('[aria-current]').focus({preventScroll:true})
  }
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(b?.dataset.move)move(Number(b.dataset.move))
    if(b?.dataset.to)show(find(b.dataset.to))
  })
  panel.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    move(e.key==='ArrowLeft'?-1:1)
  })
  picture.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true})
  picture.addEventListener('touchcancel',()=>{touch=null})
  picture.addEventListener('touchend',e=>{
    if(!touch)return
    const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY
    touch=null
    if(Math.abs(dx)>44&&Math.abs(dx)>1.4*Math.abs(dy)){
      if(e.cancelable)e.preventDefault()
      move(dx<0?1:-1)
    }
  },{passive:false})
  panel.addEventListener('close',()=>{
    rain.stop()
    clearScene()
    route=[]
  })
  for(const b of guide.querySelectorAll('[data-journey],[data-stop]')){
    const first=find(b.dataset.stop)
    if(!first&&!Object.hasOwn(themePools,b.dataset.journey))continue
    b.hidden=false
    b.onclick=()=>{
      key=b.dataset.journey||''
      const title=key?b.parentElement.querySelector('strong'):guide.querySelector('#stopsHeading')
      get('h2').textContent=title.textContent
      if(!key)setStops(featured,first)
      else if(key==='rain'){setStops([]);rain.start()}
      else setStops(themePools[key].length?themePools[key].map(find).filter(Boolean):places)
      panel.showModal()
      panel.scrollTop=0
      center()
      if(first)play()
    }
  }
}
