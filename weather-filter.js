import {weatherArt} from './weather-art.js?v=8'

// A station may report thunder without rain. The daily rainfall total is
// unrelated to the phenomenon at observation time.
export function matchesWeather(kind,obs){
  if(!kind)return true
  if(!obs)return false
  if(kind==='rain')return obs.kind==='rain'||(obs.kind==='storm'&&obs.condition.includes('雨'))
  return obs.kind===kind
}

// Subscribe only while the chooser or a filter is in use. County requests
// are shared with the map and the film, even when several places use one site.
export function weatherIndex(cams,observe,changed){
  const available=cams.filter(c=>!c.maintenance)
  const reports=new Map()
  let stops=[],timer
  function start(){
    if(stops.length)return
    stops=available.map(c=>observe(c.slug,(obs,pending)=>{
      if(pending)return
      reports.set(c,obs)
      // Coalesce synchronous cache hits and responses from the same county.
      clearTimeout(timer)
      timer=setTimeout(changed,65)
    }))
  }
  function stop(){
    stops.forEach(off=>off())
    stops=[]
    clearTimeout(timer)
    reports.clear()
  }
  return {start,stop, reports, get ready(){return reports.size===available.length}}
}

export function createWeatherFilter({cams,lang,observe,choose,changed,icon}){
  const tr=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh
  const labels={
    rain:tr('下雨','Rain','雨'),clear:tr('晴朗','Clear','晴れ'),
    partly:tr('多雲','Partly cloudy','晴れ時々曇り'),cloudy:tr('陰天','Overcast','曇り'),
    fog:tr('有霧','Mist','霧'),snow:tr('下雪','Snow','雪')
  }
  const loading=tr('正在查詢附近測站…','Checking nearby stations…','付近の観測データを取得中…')
  const unavailable=tr('附近暫無可用的天氣觀測','No recent observations nearby','付近の観測データがありません')
  const $=s=>document.querySelector(s)
  const dialog=$('#weatherPicker'),grid=$('#weatherGrid')
  let kind='',scope=cams
  const index=weatherIndex(cams,observe,()=>{
    if(dialog.open)renderCounts()
    if(kind)changed()
  })
  const matches=(c,key=kind)=>matchesWeather(key,index.reports.get(c))
  const triggers=Array.from(document.querySelectorAll('[data-weather-picker]'))
  grid.innerHTML=Object.entries(labels).map(([key,text])=>
    '<button data-weather="'+key+'">'+weatherArt(key,'choice-'+key)+'<span>'+text+'</span><small></small></button>'
  ).join('')
  const buttons=grid.querySelectorAll('button')
  function coverage(known){
    const total=scope.filter(c=>!c.maintenance).length
    const pending=scope.some(c=>!c.maintenance&&!index.reports.has(c))
    const count=known.length+' / '+total
    return pending?loading:!total?tr('請先放寬搜尋條件','Widen your search','検索条件を変更してください'):
      !known.length?unavailable:tr(count+' 處有觀測資料',count+' places reporting',count+' か所で観測')
  }
  function renderCounts(){
    const known=scope.filter(c=>index.reports.get(c))
    for(const b of buttons){
      const key=b.dataset.weather
      const n=known.filter(c=>matches(c,key)).length
      b.setAttribute('aria-pressed',key===kind)
      b.querySelector('small').textContent=!index.ready&&!n?'…':!known.length?'—':tr(n+' 處',n+(n===1?' place':' places'),n+' か所')
    }
    $('#weatherCoverage').textContent=coverage(known)
  }
  for(const b of triggers)b.onclick=()=>{
    index.start()
    renderCounts()
    dialog.showModal()
  }
  dialog.addEventListener('close',()=>{if(!kind)index.stop()})
  dialog.addEventListener('click',e=>{
    const choice=e.target.closest('[data-weather]')
    if(!choice)return
    dialog.close()
    choose(choice.dataset.weather)
  })
  $('#removeWeather').onclick=()=>choose('')
  function set(key){
    kind=Object.hasOwn(labels,key)?key:''
    if(kind)index.start()
    else index.stop()
    for(const [i,b] of triggers.entries()){
      const title=kind?labels[kind]:i?tr('不限天氣','Any weather','すべての天気'):tr('天氣','Weather','天気')
      b.innerHTML=weatherArt(kind||'partly','filter-'+i)+'<span>'+title+'</span>'+(kind&&i?'':icon('chevron-down'))
      b.classList.toggle('chosen',!!kind)
    }
    $('#removeWeather').hidden=!kind
    $('#cycle').hidden=!!kind
  }
  function emptyText(){
    if(!index.ready)return loading
    if(!scope.length)return tr('找不到符合的鏡頭','No matching places','該当する場所がありません')
    if(!scope.some(c=>index.reports.get(c)))return unavailable
    return tr('目前沒有符合「'+labels[kind]+'」的鏡頭','No matching places for “'+labels[kind]+'” right now','現在「'+labels[kind]+'」の場所はありません')
  }
  function showEmpty(list,resetLabel){
    const known=scope.filter(c=>index.reports.get(c))
    const other=[]
    if(index.ready){
      for(const [key,text] of Object.entries(labels)){
        const n=known.filter(c=>matches(c,key)).length
        if(n)other.push('<button data-alternate="'+key+'">'+weatherArt(key,'other-'+key)+text+' · '+n+'</button>')
      }
    }
    const detail=!index.ready?'':known.length?coverage(known)+' · '+tr('自動更新','Auto-updating','自動更新'):
      scope.length?tr('稍後會自動重試','Retrying automatically','自動で再取得します'):coverage(known)
    list.innerHTML='<div class="empty weatherEmpty">'+weatherArt(kind,'empty')+'<b role="status">'+emptyText()+
      '</b><span>'+detail+'</span><div>'+other.join('')+'</div><button data-reset>'+resetLabel+'</button></div>'
    for(const b of list.querySelectorAll('[data-alternate]'))b.onclick=()=>choose(b.dataset.alternate)
  }
  function annotate(list,items){
    if(!kind)return
    const captions=list.querySelectorAll('.caption')
    items.forEach((c,i)=>{
      const obs=index.reports.get(c)
      const line=document.createElement('span')
      line.className='observation'
      const name=lang==='zh-Hant'?obs.condition:obs.kind==='storm'?tr('雷雨','Thunderstorm','雷雨'):labels[kind]
      line.textContent=name+' · '+obs.time
      line.title=(lang==='en'?obs.nameEn:obs.name)+' · '+obs.km+' km'
      captions[i].append(line)
    })
  }
  set('')
  return {set, matches, annotate, emptyText, showEmpty, setScope(items){scope=items},
    get kind(){return kind},get label(){return labels[kind]||''},get ready(){return !kind||index.ready}}
}
