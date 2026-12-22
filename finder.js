import {makeFeed,bulletins,category,located} from './road-data.js?v=11'
import {distance,heading,matches,parsePoint} from './locator.js?v=11'
import {finderMap} from './finder-map.js?v=11'
import {createViewer} from './road-viewer.js?v=11'

const $=key=>document.querySelector(key), $$=key=>[...document.querySelectorAll(key)]
const lang=document.documentElement.lang
const tr=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh
const icon=name=>'<svg class="ic" aria-hidden="true"><use href="/assets/icons.svg#'+name+'"/></svg>'
const safe=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const stamp=date=>new Date(Date.parse(date)+28800000).toISOString().slice(5,16).replace('-','/').replace('T',' ')
const showKm=v=>v<1?Math.round(1000*v)+' m':v.toFixed(v<100?1:0)+' km'
const mile=n=>Math.floor(n)+'K+'+String(Math.round(n*1000)%1000).padStart(3,'0')
const dirs={N:tr('北上','North','北行'),S:tr('南下','South','南行'),E:tr('東行','East','東行'),W:tr('西行','West','西行')}
const compass={N:'北',S:'南',W:'西',E:'東',NE:'東北',NW:'西北',SE:'東南',SW:'西南'}
const chips={all:tr('全部','All','すべて'),collision:tr('車禍','Crashes','事故'),freeway:tr('國道事故','Freeway crashes','高速の事故'),
 works:tr('道路施工','Works','工事'),closure:tr('封閉管制','Closures','通行規制')}
const section=$$('.sections a')
const hasReports=section.some(a=>a.dataset.find==='reports')
const where=$('#where'),input=$('#point'),query=$('#keywords'),route=$('#route'),direction=$('#direction')
const radius=$('#radius'),list=$('#results'),summary=$('#summary span'),note=$('#notice'),gps=$('#gps')
const links={
  highways:['https://168.thb.gov.tw/',tr('交通部公路局','Highway Bureau','公路局')],
  reports:['https://www.pbs.gov.tw/pbs-road',tr('警廣原文','PBS Taiwan','警察広播電台')]
}
const external=key=>'<a href="'+links[key][0]+'" target="_blank" rel="noopener">'+links[key][1]+icon('external-link')+'</a>'
const tabs={nearby:['scenic'],traffic:['highways'],reports:['reports','highways']}
let mode=document.body.dataset.section,point=null,groupIds=null,rows=[],roads=[],limit=40,kind='all',geoRequest=0
let key='',visibleBulletin='',target=null,searchTimer,scrollOnLoad=false
const atlas=finderMap({tr,icon,pick:p=>setPoint(p,false),open:c=>viewer.open(c,rows,roads),group:g=>{
  groupIds=new Set(g.map(c=>c.id))
  render()
  list.focus({preventScroll:true})
}})
const viewer=createViewer({tr,icon,focus:c=>atlas.focus(c)})
const feed=makeFeed(k=>{if(tabs[mode].includes(k))sync()})
function fillRoads(){
  const last=route.value
  const options=new Map()
  for(const c of roads)options.set(c.road,(options.get(c.road)||0)+1)
  const all=tr('全部路線','All routes','全路線')
  route.replaceChildren(new Option(all,''))
  for(const [name,n] of options)route.add(new Option(name+' ('+n+')',name))
  route.value=last
  if(route.selectedIndex===-1)route.selectedIndex=0
}
direction.add(new Option(tr('雙向','All directions','両方向'),''))
for(const [key,d] of Object.entries(dirs))direction.add(new Option(d,key))
if(hasReports)$('#categories').innerHTML=Object.entries(chips).map(([k,text])=>'<button data-kind="'+k+'">'+text+'</button>').join('')
function state(){
  const road=mode==='traffic',reports=mode==='reports'
  const waiting=tabs[mode].some(k=>!feed.get(k)&&feed.pending.has(k))
  const missing=tabs[mode].filter(k=>!feed.get(k)&&!feed.pending.has(k))
  const status=$('#freshness')
  let source=''
  if(reports){
    const reports=feed.get('reports')
    if(reports){
      const label=reports.published?tr('資料','Source','発表'):tr('擷取','Checked','取得')
      source=label+' '+stamp(reports.published||reports.fetched)+' · '+tr('台灣時間','UTC+8','台湾時間')
    }
    note.innerHTML=external('reports')+'<span>'+tr('通報可能延遲，請依現場指示','Reports may lag. Follow local signs.','現地の指示に従ってください')+'</span>'
  }else if(road){
    const checked=feed.get('highways')?.updated
    note.innerHTML=external('highways')+(checked?'<span>'+tr('清單 ','Index ','一覧 ')+checked+'</span>':'')
  }else{
    note.innerHTML=icon('info')+'<span>'+tr('景點為概略位置，距離近也不一定會入鏡。','Pins are approximate. A nearby camera may face away.','地点は目安です。近くても映らない場合があります。')+'</span>'
  }
  status.hidden=!source&&!missing.length
  const failure=missing.map(k=>links[k]?.[1]||tr('風景','Scenery','風景')).join(' / ')
  status.classList.toggle('delayed',!!failure)
  status.innerHTML='<span>'+[source,failure&&failure+tr(' 暫無最新資料',' unavailable',' は更新待ち')].filter(Boolean).join(' · ')+'</span><button id="retry">'+icon('refresh-cw')+tr('更新','Refresh','更新')+'</button>'
  $('#retry').onclick=()=>check(true)
  return {waiting,missing}
}
function itemHTML(c,idx){
  const proximity=c.distance!=null?'<span class="proximity">'+showKm(c.distance)+' <span>'+c.bearing+'</span></span>':''
  const arrow=icon('chevron-right')
  let body
  if(c.slug){
    const src=c.photo?'/'+c.photo:'https://i.ytimg.com/vi/'+c.id+'/mqdefault.jpg'
    body='<span class="peek"><img loading="lazy" src="'+safe(src)+'" alt="">'+icon('play')+'</span>'+
      '<span class="words"><strong>'+safe(c.name)+'</strong><small>'+safe(c.city+' · '+c.district+(c.maintenance?tr(' · 維護中',' · Offline',' · 休止中'):''))+'</small></span>'+proximity
  }else if(c.url){
    const label=c.road.replace('線','')
    const short=c.name.startsWith(c.road+' ')?c.road:c.name
    body='<span class="badge">'+safe(label)+'</span><span class="words"><strong>'+safe(short)+'</strong><small>'+mile(c.km)+' · '+safe(dirs[c.dir]||c.dir)+'</small></span>'+proximity
  }else{
    const title=c.area.replaceAll('((',' (').replaceAll('))',')')
    const status=c.cleared?tr('已排除','Cleared','解消')+' · '+c.kind:c.kind
    body='<span class="words"><span class="meta"><b class="tag '+(c.cleared?'done':c.kind==='事故'?'crash':c.closed?'closure':'')+'">'+safe(status)+'</b>'+
      safe(c.dir||'')+(Number.isFinite(c.km)?' '+mile(c.km):'')+'<time>'+stamp(c.updated||c.at)+'</time></span><strong>'+safe(title)+'</strong>'+
      '<small>'+safe(c.detail)+'</small>'+(c.estimate?'<em>'+tr('依里程估算','Approx. milepost','距離標から推定')+'</em>':point&&!located(c)?'<em>'+tr('無座標','No coordinates','座標なし')+'</em>':'')+'</span>'+proximity
  }
  return '<button class="entry" data-idx="'+idx+'">'+body+arrow+'</button>'
}
function more(from=0){
  $('#more')?.remove()
  list.insertAdjacentHTML('beforeend',rows.slice(from,limit).map((c,i)=>itemHTML(c,i+from)).join(''))
  if(rows.length>limit)list.insertAdjacentHTML('beforeend','<button id="more">'+tr('顯示更多','Show more','もっと見る')+icon('chevron-down')+'</button>')
}
function render(fit=false,preserve=false){
  const {waiting,missing}=state()
  const reports=mode==='reports',road=mode==='traffic'
  const q=query.value.trim(),way=route.value,dir=direction.value,km=Number(radius.value)
  const savedY=preserve?list.scrollTop:0
  if(!preserve)limit=40
  const pool=reports?bulletins(feed.get('reports')?.items||[],roads):road?roads:feed.get('scenic')?.items||[]
  rows=pool.filter(c=>{
    if(groupIds&&!groupIds.has(c.id))return false
    if(q&&!matches(c,q))return false
    if(road&&((way&&c.road!==way)||(dir&&!c.dir.includes(dir))))return false
    if(reports&&!category(c,kind))return false
    return true
  })
  if(point){
    const unplaced=reports&&!km?rows.filter(c=>!located(c)):[]
    rows=rows.filter(located).map(c=>{
      const dist=distance(point,c),h=heading(point,c)
      return {...c,distance:dist,bearing:dist<.02?'':lang==='en'?h:lang==='ja'?h.replace(/[NSEW]/g,v=>compass[v]):compass[h]}
    }).filter(c=>!km||c.distance<=km).sort((a,b)=>a.distance-b.distance).concat(unplaced)
  }
  $('#clearSearch').hidden=!q&&!groupIds&&!km&&(!reports||kind==='all')&&(!road||!way&&!dir)
  for(const b of $$('#categories button'))b.setAttribute('aria-pressed',b.dataset.kind===kind)
  const n=rows.length.toLocaleString('en-US')
  const locatedCount=reports?rows.filter(located).length:null
  const order=reports?locatedCount?tr('可定位 ','Mapped ','位置あり ')+locatedCount:tr('未提供座標','No coordinates','座標なし'):point?tr('距離近到遠','Nearest first','近い順'):road?tr('依路線與里程','By route & km','路線・距離標順'):tr('全台','Taiwan','台湾全域')
  $('#finder').classList.toggle('noMarkers',!!(reports&&kind==='freeway'&&!locatedCount&&!point))
  summary.textContent=waiting&&!rows.length?tr('正在讀取…','Loading…','読み込み中…'):n+tr(reports?' 則通報':' 支鏡頭',reports?' reports':' cameras',reports?' 件':' 台')+' · '+order
  list.replaceChildren()
  if(rows.length)more()
  else{
    const msg=waiting?tr('正在讀取…','Loading…','読み込み中…'):missing.length&&!pool.length?tr('資料尚未更新，暫停顯示。','Waiting for recent data.','新しいデータを待っています。'):
      tr('找不到符合的結果','No matches','一致する結果はありません')
    list.innerHTML='<div class="empty">'+icon(waiting?'clock-3':'map-pin-off')+'<strong>'+msg+'</strong>'+
      (waiting?'':missing.length&&!pool.length?'<button data-action="refresh">'+tr('重新讀取','Retry','再試行')+'</button>':'<button data-action="clear">'+tr('放寬篩選','Clear filters','絞り込み解除')+'</button>')+'</div>'
  }
  list.scrollTop=savedY
  atlas.update(rows,mode,point,km,fit)
  if(target&&!waiting){
    const c=rows.find(c=>target===c.id||target===c.slug)
    target=null
    if(c)viewer.open(c,rows,roads)
  }
}

function sync(fit=false){
  const next=tabs[mode].map(k=>{
    const value=feed.get(k)
    return k+(value?.fetched||value?.checked||value?.items.length||feed.pending.has(k))
  }).join('-')
  if(!fit&&next===key)return
  const changed=key&&key!==next
  const previousRoads=roads
  key=next
  roads=mode==='nearby'?[]:(feed.get('highways')?.items||[])
  if(changed&&$('#viewer').open){
    // Never keep an expired bulletin on screen or play a retired camera.
    const lostIndex=previousRoads.length>roads.length
    if(lostIndex||(mode==='reports'&&(!feed.get('reports')||feed.get('reports').fetched!==visibleBulletin)))viewer.close()
  }
  visibleBulletin=feed.get('reports')?.fetched||''
  if(mode==='traffic')fillRoads()
  const center=new URLSearchParams(location.search).get('center')
  if(mode==='nearby'&&center&&scrollOnLoad&&feed.get('scenic')){
    scrollOnLoad=false
    const c=feed.get('scenic').items.find(c=>c.slug===center)
    if(c){setPoint(c,true);return}
  }
  const first=!!(point||query.value||kind!=='all')&&!rows.some(located)
  render(fit||first,!!changed&&!fit)
}
function check(force=false){
  for(const k of tabs[mode])feed.refresh(k,force)
  sync()
}
function message(text,clear=false){
  where.hidden=!text
  where.innerHTML='<span>'+safe(text)+'</span>'+(clear?'<button id="release">'+tr('清除位置','Clear pin','地点を解除')+icon('x')+'</button>':'')
  if(clear)$('#release').onclick=()=>setPoint(null,true)
}
function setPoint(p,fit=true,accuracy=null){
  geoRequest++
  gps.disabled=false
  if(p&&!located(p)){
    message(tr('請選取台灣本島或離島附近。','Choose a location in Taiwan.','台湾周辺を選択してください。'),!!point)
    return
  }
  scrollOnLoad=false
  point=p?{lat:p.lat,lng:p.lng}:null
  groupIds=null
  radius.hidden=!point
  if(!point)radius.value='0'
  input.value=point?point.lat.toFixed(5)+', '+point.lng.toFixed(5):''
  const u=new URL(location.href)
  u.searchParams.delete('center')
  history.replaceState(null,'',u)
  message(p?(accuracy?tr('定位精度約 ','Accuracy ±','精度 約 ')+showKm(accuracy/1000):tr('從選點出發的直線距離與方位','From your pin, straight-line distance','選択地点からの直線距離と方角')):'',!!p)
  render(p?fit:'home')
}
$('#pointForm').onsubmit=e=>{
  e.preventDefault()
  input.blur()
  const p=parsePoint(input.value)
  if(!p){message(tr('請輸入台灣座標，例如 25.033, 121.565','Try 25.033, 121.565 in Taiwan','例 25.033, 121.565'),!!point);return}
  setPoint(p)
}
gps.onclick=()=>{
  const token=++geoRequest
  const fail=()=>{
    if(token!==geoRequest)return
    gps.disabled=false
    message(tr('無法定位，請貼上座標或點地圖。','Location unavailable. Enter coordinates or tap the map.','現在地を取得できません。座標や地図をご利用ください。'),!!point)
  }
  if(!navigator.geolocation)return fail()
  gps.disabled=true
  message(tr('定位中…','Locating…','測位中…'),!!point)
  navigator.geolocation.getCurrentPosition(({coords})=>{
    if(token===geoRequest)setPoint({lat:coords.latitude,lng:coords.longitude},true,coords.accuracy)
  },fail,{timeout:10000,maximumAge:30000,enableHighAccuracy:true})
}
function clear(){
  query.value='';route.selectedIndex=0;direction.value='';radius.value='0';kind='all';groupIds=null
  clearTimeout(searchTimer)
}
function change(){groupIds=null;render(true)}
$('#clearSearch').onclick=()=>{clear();render(point?true:'home')}
$('#overview').onclick=()=>{groupIds=null;render();atlas.home()}
for(const el of [radius,route,direction])el.onchange=change
query.oninput=()=>{
  clearTimeout(searchTimer)
  searchTimer=setTimeout(change,180)
}
$('#categories').onclick=e=>{
  const b=e.target.closest('button[data-kind]')
  if(b){kind=b.dataset.kind;change()}
}
list.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.id==='more'){const old=limit;limit+=40;more(old);return}
  if(b.dataset.action==='refresh')check(true)
  if(b.dataset.action==='clear')$('#clearSearch').click()
  if(b.dataset.idx!=null)viewer.open(rows[+b.dataset.idx],rows,roads)
}
$('#help').onclick=()=>$('#sources').showModal()
$('#sources .exit').onclick=()=>$('#sources').close()
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!$('dialog[open]')&&e.target.tagName!=='INPUT'){e.preventDefault();query.focus()}
})
function enter(next){
  const tab=section.find(a=>a.dataset.find===next)
  if(!tab){location.replace('../traffic/');return}
  mode=next
  document.body.dataset.section=mode
  for(const a of $$('[data-find]')){
    const active=a.dataset.find===(a.closest('header')&&mode==='reports'?'traffic':mode)
    if(active)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  const title=tab.dataset.title
  $('h1').textContent=title
  document.title=title+' | '+$('.brand strong').textContent
  $('meta[name="description"]').content=tab.dataset.desc
  $('link[rel="canonical"]').href='https://taiwan-view.sectools.tw'+location.pathname
  for(const link of $$('.language, link[rel="alternate"]'))link.href=link.href.replace(/(nearby|traffic|reports)\/$/,next+'/')
  $('#categories').hidden=mode!=='reports'
  $('#roadFilters').hidden=mode!=='traffic'
  query.placeholder=mode==='nearby'?tr('搜尋景點、縣市','Search places or cities','景勝地や都市を検索'):
    mode==='traffic'?tr('搜尋台九線、清境、里程…','Search route, place or km','路線・地名・距離標'):
    tr('搜尋路段、地點、通報內容','Road, place or report','区間・地名・本文')
  clear()
  key=''
  rows=[]
  const params=new URLSearchParams(location.search)
  target=params.get('cam')
  query.value=params.get('q')||''
  if(mode==='reports'&&Object.hasOwn(chips,params.get('type')))kind=params.get('type')
  for(const k of tabs[mode])feed.refresh(k)
  scrollOnLoad=true
  sync(point||query.value?true:'home')
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[data-find]')
  if(!a||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  if(mode!==a.dataset.find)history.pushState(null,'',a.href)
  enter(a.dataset.find)
})
window.addEventListener('popstate',()=>{viewer.close();enter(location.pathname.split('/').filter(Boolean).at(-1))})
window.addEventListener('pagehide',()=>{
  viewer.close()
  if(point)setPoint(null)
  input.value=''
})
window.addEventListener('pageshow',e=>{if(e.persisted)check()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()})
setInterval(()=>{if(!document.hidden)check()},30000)
enter(mode)
