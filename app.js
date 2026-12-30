import {visit,book,bindStamps,postcard,journalIcon as glyph,cardLabel,duoLabel,say} from './keepsakes.js?v=1'
import {createWall} from './view-wall.js?v=1'
import {readPair,matchPair} from './pair.js?v=1'
import {installNow} from './now.js?v=1'
import {stationPanel} from './station-panel.js?v=11'
import {weatherOverview,watchWeather} from './weather.js?v=16'
import {observe} from './weather-source.js?v=8'
import {createWeatherFilter} from './weather-filter.js?v=9'
import {cinema} from './movie.js?v=16'
import {createRadar} from './radar.js?v=10'
import {themePools} from './theme-pools.js?v=1'
import {initDaylight,light} from './daylight.js?v=7'
import {lang,t} from './language.js?v=5'
import {river} from './river.js?v=1'
import {highlands} from './highlands.js?v=1'
import {coastline,installCoastPlay} from './coastline.js?v=20'
import {printWater} from './water.js?v=1'
import {createMap} from './geo.js?v=20'
import {artChoices,installMapArt,installCrossing} from './map-art.js?v=2'
import {installJourneys} from './explore.js?v=1'
import {floatingPlayers} from './float.js?v=16'

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const mobile=()=>matchMedia('(max-width: 800px)').matches
const icon=name=>'<svg class="ic" aria-hidden="true"><use href="/assets/icons.svg#'+name+'"/></svg>'
const live=c=>'<span class="live">'+(c.maintenance?t('維護中'):'LIVE')+'</span>', play='<span class="play">'+icon('play')+'</span>'
const close='<button data-close class="iconBtn" aria-label="'+t('關閉')+'">'+icon('x')+'</button>'
function store(key,value){try{localStorage.setItem('twview.'+key,JSON.stringify(value))}catch{toast(t('瀏覽器未允許儲存設定'))}}
function load(key,fallback){try{return JSON.parse(localStorage.getItem('twview.'+key))??fallback}catch{return fallback}}
let timeout
function toast(msg){
  const bar=$('#toast')
  bar.textContent=msg;bar.hidden=false;clearTimeout(timeout);timeout=setTimeout(()=>bar.hidden=true,2800)
}
$$('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))
initDaylight()
const horizon=$('#horizon')
const skyScene=$('.skyScene'),skyReturn=$('.skyReturn')
const periods=['dawn','day','dusk','night']
const changeSky=key=>{
  const choice=$('[data-sky-mode="'+key+'"]')
  choice.click()
  skyScene.focus({preventScroll:true})
  toast(choice.textContent.trim())
}
function skyCue(){
  skyReturn.hidden=$('[data-sky-mode="auto"]').getAttribute('aria-pressed')==='true'
  const cue=skyScene.querySelector('span')
  if(!cue)return
  const next=periods[(periods.indexOf(light.period)+1)%periods.length]
  const name=$('[data-sky-mode="'+next+'"]').textContent.trim()
  skyScene.dataset.next=next
  skyScene.title=skyScene.getAttribute('aria-label')+' · '+name
  cue.innerHTML=icon(next==='night'?'moon':next==='day'?'sun':'sun-medium')+name+icon('chevron-right')
}
skyScene.onclick=()=>changeSky(skyScene.dataset.next)
skyReturn.onclick=()=>changeSky('auto')
$$('[data-sky-mode]').forEach(btn=>btn.addEventListener('click',skyCue))
new MutationObserver(skyCue).observe($('.skyName'),{childList:true})
const landscapes={river,highlands,coastline}
// Only one SVG is mounted. Shift it into the field guide on small screens.
function dockPrint(){
  if(mobile())$('.mobileHorizon').append(horizon)
  else $('#storyRail .intro').after(horizon)
}
dockPrint()
matchMedia('(max-width: 800px)').addEventListener('change',dockPrint)
let stopScene
function illustrate(c){
  const group=c.categoryZh||c.category
  const scene=group==='山林'||group==='湖泊'?'highlands':group==='城市'?'river':'coastline'
  if(scene===horizon.dataset.scene)return
  stopScene?.()
  horizon.dataset.scene=scene
  skyScene.innerHTML=landscapes[scene]()+'<span></span>'
  const surface=printWater(scene,skyScene)
  const stopRide=scene==='coastline'?installCoastPlay(horizon):installCrossing(horizon,surface)
  stopScene=()=>{stopRide();surface?.destroy()}
  skyCue()
}
const catalog=await fetch($('link[rel="preload"][as="fetch"]').href).then(r=>r.json()).catch(()=>{
  $('#list').innerHTML='<div class="empty">'+t('鏡頭資料暫時無法載入')+'<a href="./">'+t('重新整理')+'</a></div>'
  return []
})
const cams=catalog.filter(c=>!c.offline)
const byId=id=>cams.find(c=>c.id===id)
const storedCamera=key=>catalog.find(c=>key && (c.slug===key || c.id===key || c.previousId===key))
const saved=new Set(load('saved',[]).map(storedCamera).filter(Boolean).map(c=>c.slug))
const slots=load('slots',[]).map(storedCamera).filter(c=>c&&!c.offline&&!c.maintenance)
if(saved.size)store('saved',[...saved])
if(slots.length)store('slots',slots.map(c=>c.slug))
for(const c of cams)if(slots.length<4&&!c.maintenance&&!slots.includes(c))slots.push(c)
let mode='map',topic='全部',city='',selection=null,results=cams,playing=null
const view=$('#feature'),list=$('#list'),query=$('#query'),wall=$('#wall'),player=$('#player'),picker=$('#picker')
const normalize=s=>s.replace(/臺/g,'台').replace(/[\s’'\-]+/g,'').toLowerCase()
const matches=(c,q)=>normalize(c.city+c.district+c.name+c.category+c.channel+(c.cityZh||'')+(c.nameZh||'')+(c.slug||'')+(c.slug==='xiangshan'?'台北101Taipei101':'')).includes(normalize(q))
const place=c=>'<span class="location">'+icon('map-pin')+c.city+' · '+c.district+'</span>'
const label=c=>'<span class="name">'+c.name+'</span>'+place(c)
const cover=(c,lazy=true)=>'<img class="cover" alt="" '+(lazy?'loading="lazy"':'')+' src="'+(c.photo?'/'+c.photo:'https://i.ytimg.com/vi/'+c.id+'/mqdefault.jpg')+'">'
const heart=c=>'<button class="heart" data-save="'+c.id+'" aria-pressed="'+saved.has(c.slug)+'" aria-label="'+t('收藏') + c.name+'">'+icon('heart')+'</button>'
const ext=c=>'<a href="'+c.source+'" target="_blank" rel="noopener">YouTube</a>'
const row=c=>'<div class="row'+(c===selection?' active':'')+'" data-id="'+c.id+'"><button class="thumb" data-play="'+c.id+'" aria-label="'+t('播放') + c.name+'">'+cover(c)+live(c)+'</button><button class="caption" data-select="'+c.id+'" title="'+t('在地圖上看') + c.name+'">'+label(c)+'</button>'+heart(c)+'</div>'
function previewCard(c){
  const short={xiangshan:'Taipei', 'ita-thao-pier':'Sun Moon Lake', 'ogasawara-lookout':'Alishan', 'duoliang-station':'Duoliang', 'shihmen-reservoir':'Shihmen', 'anping-sunset-platform':'Anping'}
  const ja={xiangshan:'象山と台北', 'ita-thao-pier':'日月潭', 'ogasawara-lookout':'阿里山','anping-sunset-platform':'安平の夕日'}
  const title=lang==='ja'?(ja[c.slug]||c.name):lang==='en'?(short[c.slug]||c.name):c.name.replace('日月潭伊達邵碼頭','日月潭').replace('阿里山小笠原觀景台','阿里山').replace('阿里山二延平步道','二延平步道').replace('奎壁山摩西分海','摩西分海')
  return '<button class="pane" aria-label="'+t('浮動播放')+c.name+'">'+cover(c,false)+'<span class="watchNow">'+icon('play')+'</span></button><a class="sceneTitle" href="./camera/'+c.slug+'/" title="'+c.name+'">'+title+'</a>'
}
const weather=createWeatherFilter({cams,lang,observe,icon,choose:chooseWeather,changed:weatherChanged})
const heading=$('#featureHeader span'),originalHeading=heading.textContent
const room=$('#cinemaRoom')
const film=cinema({room,icon,frame,selectSpot:featureSpot})
const floats=floatingPlayers({frame,icon,openPlayer,toast})
function clearMap(reset){
  if(reset){
    artOrigin=null
    if(mode==='favorites')switchMode('map')
    city='';topic='全部';query.value='';selection=null
    expand(false);refresh()
  }else select(null)
}
const opening={day:'ita-thao-pier',night:'xiangshan',dusk:'anping-sunset-platform',dawn:'sanxiantai'}
let spotlight=cams.find(c=>c.slug===opening[light.period])||cams[0],sequence=[],stopSpot,stopPreview,stopPlayer
const link=c=>'./camera/'+c.slug+'/'
function languageLinks(c){
  $$('.language').forEach(a=>{
    const next=new URL(a.href)
    next.hash=location.hash==='#journeys'?'journeys':''
    next.searchParams.delete('place')
    if(weather.kind)next.searchParams.set('weather',weather.kind)
    else next.searchParams.delete('weather')
    if(c&&selection===c&&next.hash!=='#journeys')next.searchParams.set('place',c.slug)
    a.href=next.href
  })
}
function featureSpot(c){
  if(!c||(weather.kind&&!results.includes(c)))return
  spotlight=c
  illustrate(c)
  const preview=c.story.split(/(?<=[。!?]|\. )/)[0]
  const placeName=lang==='en'?c.district+', '+c.city:c.city+' · '+c.district
  $('#spotlight').innerHTML=`<div class="print">
    <button class="heroImage" data-play="${c.id}" aria-label="${t('收看') + c.name}">
      ${cover(c,false)}<span>${icon('play')}</span>
    </button>
    <div class="heroTitle"><h2><a href="${link(c)}">${c.name}</a></h2>${heart(c)}</div>
    <div class="local">${icon('map-pin')}${placeName}</div>
  </div>
  <div class="weatherLine"></div><p></p>
  <div class="railLinks">
    <a href="${link(c)}">${t('閱讀故事')} ${icon('arrow-right')}</a>
    <button data-play="${c.id}">${icon('play')}${t('看直播')}</button>
  </div>`
  $('#spotlight p').textContent=preview
  stopSpot?.()
  const stopLine=watchWeather(c,$('#spotlight .weatherLine'))
  const stopSky=observe(c.slug,obs=>horizon.dataset.weather=obs?.kind||'')
  stopSpot=()=>{stopLine();stopSky()}
  languageLinks(c)
  $$('#viewLayer .thread').forEach((el,i)=>el.classList.toggle('selected',c===sequence[i]))
  $$('#viewLayer [data-preview],#viewLayer [data-point]').forEach(el=>el.classList.toggle('current',(el.dataset.preview||el.dataset.point)===c.id))
}
function viewsChanged(ids){
  sequence=[...ids].map(byId)
  weatherOverview(sequence)
  featureSpot(sequence.includes(spotlight)?spotlight:sequence[0])
}
function cueStep(delta){
  const pool=radar.enabled&&radar.route.length?radar.route:weather.kind?results:sequence
  if(!pool.length)return
  featureSpot(pool[(pool.indexOf(spotlight)+delta+pool.length)%pool.length])
}
$('#prev').onclick=()=>cueStep(-1)
$('#next').onclick=()=>cueStep(1)
const map=createMap({mobile,previewCard,viewsChanged,onSelect:(c,open)=>open?openPlayer(c):select(c),onClose:clearMap,onGroup:group=>showPicker(group),toast})
let artOrigin=null
installMapArt({splash:map.splash,pick(kind){
  const choices=artChoices(kind,results,spotlight)
  if(!choices.length){toast(t('找不到符合的鏡頭'));return false}
  select(choices[Math.floor(Math.random()*choices.length)])
  artOrigin=kind
  return true
}})
let chasing=false,activeRoute=null
const radar=createRadar({map,icon,pool:()=>results,change:radarChanged,play:playRain,toggle:toggleRadar})
function renderPreview(){
  stopPreview?.()
  if(!selection){view.hidden=true;view.innerHTML='';return}
  const c=selection
  view.innerHTML='<button class="featurePhoto" data-play="'+c.id+'" aria-label="'+t('收看') + c.name+'">'+cover(c,false)+live(c)+play+'</button><button class="closePreview" aria-label="'+t('關閉預覽')+'" data-dismiss>'+icon('x')+'</button><div class="details"><button class="caption" data-play="'+c.id+'">'+label(c)+'</button>'+heart(c)+'</div>'
  const weather=document.createElement('div')
  weather.className='weatherMini'
  view.querySelector('.caption').append(weather)
  stopPreview=watchWeather(c,weather,'film')
}
function select(c){
  if(c&&weather.kind&&!results.includes(c))return
  const origin=artOrigin
  artOrigin=null
  const restoreFocus=origin&&view.contains(document.activeElement)
  selection=c
  if(c)featureSpot(c)
  $$('#list .row').forEach(row=>row.classList.toggle('active',row.dataset.id===c?.id))
  if(c){
    collapse(true);expand(false)
    const item=list.querySelector('[data-id="'+c.id+'"]')
    if(item){const y=item.offsetTop-list.offsetTop
      if(y<list.scrollTop||y+item.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=y-9}
  }
  renderPreview()
  map.set(results,c,c?'focus':origin?'reset':'')
  if(!c&&restoreFocus)$('#viewLayer [data-explore="'+origin+'"]')?.focus({preventScroll:true})
}
const cityOrder='臺北市 新北市 基隆市 桃園市 新竹市 新竹縣 苗栗縣 臺中市 彰化縣 南投縣 雲林縣 嘉義市 嘉義縣 臺南市 高雄市 屏東縣 宜蘭縣 花蓮縣 臺東縣 澎湖縣 金門縣 連江縣'.split(' ')
const cities=cityOrder.map(city=>cams.find(c=>(c.cityZh||c.city)===city)?.city).filter(Boolean)
$('#cityOptions').innerHTML=['',...cities].map(s=>'<button data-city="'+s+'">'+(s||t('全台'))+'</button>').join('')
$('#topics').innerHTML=['全部','城市','山林','海岸','湖泊','人文'].map(s=>'<button data-topic="'+s+'">'+t(s)+'</button>').join('')
function weatherSpotlight(){
  const active=!!weather.kind
  heading.textContent=active?weather.label+' · '+results.length:originalHeading
  $('#prev').disabled=$('#next').disabled=active&&results.length<2
  if(active&&!results.length){
    stopSpot?.()
    horizon.removeAttribute('data-weather')
    spotlight=null
    $('#spotlight').textContent=weather.emptyText()
  }else if(!spotlight||(active&&!results.includes(spotlight))){
    featureSpot(results[0]||sequence[0])
  }
  languageLinks(spotlight)
}
function refresh(action=''){
  const faves=mode==='favorites'
  const scope=cams.filter(c=>(!faves||saved.has(c.slug))&&(topic==='全部'||(c.categoryZh||c.category)===topic)&&(!city||city===c.city)&&matches(c,query.value))
  weather.setScope(scope)
  results=weather.kind?scope.filter(c=>weather.matches(c)):scope
  if(!results.includes(selection))selection=null
  $('#cinema').disabled=$('#listFilm').disabled=!results.some(c=>!c.maintenance)
  weatherSpotlight()
  $('#count').textContent=results.length
  $('#listHeading').textContent=faves?t('我的收藏'):t('探索鏡頭')
  $('#random').disabled=!results.length
  $('#filter').classList.toggle('active',!!city)
  $('#cityTag').hidden=!city
  $('#cityTag').innerHTML=city?'<button data-city="">'+city+icon('x')+'</button>':''
  $$('[data-city]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.city===city))
  $$('[data-topic]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.topic===topic))
  const empty=faves&&!cams.some(c=>saved.has(c.slug))
  if(weather.kind&&!results.length&&!empty){
    weather.showEmpty(list,t('清除篩選'))
  }else if(results.length){
    list.innerHTML=results.map(row).join('')
    weather.annotate(list,results)
  }else list.innerHTML='<div class="empty">'+icon(empty?'heart':'map-pin-off')+'<b>'+(empty?t('還沒有收藏鏡頭'):t('找不到符合的鏡頭'))+'</b><span>'+(empty?t('點景點旁的愛心，就能在這裡找到它。'):t('試試其他地名，或清除篩選條件。'))+'</span><button data-reset>'+(empty?t('回地圖探索'):t('清除篩選'))+'</button></div>'
  if(action)list.scrollTop=0
  renderPreview()
  map.set(results,selection,action,!weather.kind&&mode==='map'&&results.length===cams.length)
  radar.refresh()
  if(radar.enabled)radarSpotlight()
}
function filter(){
  selection=null
  refresh(weather.kind||city||query.value.trim()||mode==='favorites'?'bounds':'reset')
  if(results.length===1&&spotlight!==results[0])featureSpot(results[0])
}
function save(c){
  const add=!saved.has(c.slug)
  if(add)saved.add(c.slug);else saved.delete(c.slug)
  store('saved',[...saved])
  $$('[data-save="'+c.id+'"]').forEach(el=>el.setAttribute('aria-pressed',add))
  if(mode==='favorites')refresh()
  if(!player.open)toast((add?t('已收藏')+' · ':t('已取消收藏')+' · ')+c.name)
}
function expand(open){
  if(mobile()&&document.body.classList.contains('closed')===open)collapse(!open)
  document.body.classList.toggle('expanded',open)
  $('#handle').setAttribute('aria-expanded',open)
  if(open&&mobile()&&selection)select(null)
}
function collapse(closed){
  document.body.classList.toggle('closed',closed)
  $('#sidebar').inert=closed
  $('#storyRail').inert=!closed
  $('#collapse').setAttribute('aria-expanded',!closed)
  $('#collapse').title=closed?t('展開清單'):t('收起清單')
  $('#collapse').setAttribute('aria-label',$('#collapse').title)
  map.resize()
}
const screenWall=createWall({wall,cams,slots,store,showPicker,icon,cover,live,play,frame,heart,ext})
function switchMode(next,pair,received=false){
  floats.closeAll()
  if(next==='wall'&&location.hash==='#journeys')history.replaceState(null,'',location.pathname+location.search)
  if(next==='wall'&&radar.enabled)toggleRadar(false)
  if(mode==='wall')screenWall.close()
  mode=next
  $$('nav button[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode))
  wall.hidden=mode!=='wall'
  document.body.classList.toggle('watch',!wall.hidden)
  for(const el of $('main').children)if(el!==wall)el.inert=!wall.hidden
  if(!wall.hidden){screenWall.open(pair,received);window.scrollTo({top:0,behavior:'instant'});return}
  city='';topic='全部';query.value='';selection=null
  collapse(mode==='map');expand(mode==='favorites')
  refresh(weather.kind||(mode==='favorites'&&saved.size)?'bounds':'reset')
}
function frame(c,mute=false){
  visit(c)
  const q=new URLSearchParams({autoplay:'1',playsinline:'1',rel:'0',origin:location.origin,hl:lang==='zh-Hant'?'zh-TW':lang,mute:mute?'1':'0'})
  return '<iframe title="'+c.name+' YouTube Live" src="https://www.youtube-nocookie.com/embed/'+c.id+'?'+q+'" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>'
}
function urlWith(c){
  const url=new URL(location.href)
  url.hash=c?'watch='+c.id:''
  return url
}
function openPlayer(c,fromURL=false){
  if(!c||(weather.kind&&!results.includes(c)))return
  playing=c
  featureSpot(c)
  if(!fromURL)history.replaceState(null,'',urlWith(c))
  const pool=weather.kind||results.includes(c)?results:cams
  const buttons=pool.length>1?'<button data-step="-1" aria-label="'+t('上一支直播')+'" class="iconBtn">'+icon('chevron-left')+'</button><button data-step="1" aria-label="'+t('下一支直播')+'" class="iconBtn">'+icon('chevron-right')+'</button>':''
  player.innerHTML='<div class="titleBar"><div class="by">'+live(c)+'<h2>'+c.name+'</h2></div><div class="actions">'+buttons+close+'</div></div><div class="frame">'+frame(c)+'</div><div class="details"><div class="caption">'+place(c)+'<div class="source">'+c.channel+'</div></div>'+heart(c)+'<button data-share class="iconBtn" title="'+t('複製分享連結')+'" aria-label="'+t('複製分享連結')+'">'+icon('share-2')+'</button></div><div class="foot"><a href="'+link(c)+'">'+t('景點故事與位置')+' '+icon('arrow-right')+'</a>'+ext(c)+'</div>'
  stopPlayer?.()
  const line=document.createElement('div')
  player.querySelector('.details').before(line)
  stopPlayer=stationPanel(line,c)
  const near=document.createElement('a')
  near.href='./nearby/?center='+c.slug
  near.textContent=lang==='en'?'Nearby':lang==='ja'?'周辺のカメラ':'附近鏡頭'
  player.querySelector('.foot a').after(near)
  if(!c.maintenance){
    const tools=document.createElement('div')
    tools.className='travelTools'
    tools.innerHTML='<button data-duo>'+glyph('pair')+duoLabel+'</button><button data-make>'+glyph('card')+cardLabel+'</button><button class="bookBtn" data-book>'+glyph('book')+'<span data-stamps></span></button>'
    player.querySelector('.foot').before(tools)
    tools.querySelector('[data-make]').onclick=()=>postcard([c])
    tools.querySelector('[data-duo]').onclick=()=>{player.close();compare(matchPair(cams,c))}
    updateBook()
  }
  if(!player.open)player.showModal()
}
player.addEventListener('close',()=>{
  stopPlayer?.()
  playing=null;player.replaceChildren()
  if(location.hash.startsWith('#watch='))history.replaceState(null,'',urlWith(null))
})
function step(n){
  const pool=weather.kind||results.includes(playing)?results:cams
  if(pool.length<2)return
  openPlayer(pool[(pool.indexOf(playing)+n+pool.length)%pool.length])
}
function checkHash(){
  const c=storedCamera(new URLSearchParams(location.hash.slice(1)).get('watch'))
  if(c?.offline){location.replace(link(c));return}
  if(location.hash==='#about'&&!$('#info').open)$('#info').showModal()
  if(c){if(mode==='wall')switchMode('map');select(c);openPlayer(c,true)}
  else if(player.open)player.close()
}
window.addEventListener('hashchange',()=>{
  if(['#journeys','#top'].includes(location.hash))languageLinks(spotlight)
  checkHash()
})
async function share(button){
  const url=new URL(link(playing),location.href).href
  try{
    await navigator.clipboard.writeText(url)
    button.innerHTML=icon('check');button.title=t('連結已複製')
    setTimeout(()=>{button.innerHTML=icon('share-2');button.title=t('複製分享連結')},1700)
  }catch{window.prompt(t('複製此直播網址'),url)}
}
function showPicker(items,index,replace){
  const isWall=Number.isInteger(index)
  picker.innerHTML='<div class="titleBar"><h2>'+(isWall?t('更換鏡頭')+' '+(index+1):t('附近的鏡頭'))+'</h2>'+close+'</div><div class="searchBox">'+icon('search')+'<input type="search" aria-label="' +t('搜尋鏡頭')+'" placeholder="' +t('搜尋地點或頻道')+'"></div><div class="pickerList"></div>'
  const field=$('#picker input'),choices=$('.pickerList')
  function options(){
    const found=items.filter(c=>matches(c,field.value))
    choices.innerHTML=found.map(c=>'<button data-pick="'+c.id+'" class="row"><span class="thumb">'+cover(c)+'</span><span class="caption">'+label(c)+'</span>'+icon('chevron-right')+'</button>').join('')||'<div class="empty">'+t('沒有相符的鏡頭')+'</div>'
  }
  field.oninput=options;options()
  choices.onclick=e=>{
    const b=e.target.closest('button[data-pick]')
    if(!b)return
    const c=byId(b.dataset.pick)
    picker.close()
    if(!isWall){select(c);return}
    replace(index,c)
  }
  picker.showModal()
}
const full=$('#full')
if(!document.fullscreenEnabled)full.hidden=true
full.onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{toast(t('此瀏覽器不支援全螢幕'))}
}
document.addEventListener('fullscreenchange',()=>{
  full.innerHTML=icon(document.fullscreenElement?'minimize':'maximize')
  full.title=document.fullscreenElement?t('離開全螢幕'):t('全螢幕')
  full.setAttribute('aria-label',full.title)
})
function menu(name,open){
  $('#'+name).setAttribute('aria-expanded',open)
  $(name==='layers'?'#layerOptions':'#cityOptions').hidden=!open
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!e.target.closest('#filter'))menu('filter',false)
  if(!e.target.closest('#layers'))menu('layers',false)
  if(e.target.tagName==='DIALOG'){
    const r=e.target.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()
  }
  if(!b)return
  const d=b.dataset
  const preview=byId(b.closest('.floatingView[data-preview]')?.dataset.preview)
  if(preview){featureSpot(preview);floats.launch(preview,b)}
  else if('book' in d)book(catalog)
  else if(d.mode==='wall'){
    if(mode!=='wall')switchMode('wall',load('slots',[]).length?null:matchPair(cams))
  }
  else if(d.mode){switchMode(d.mode);if(d.mode==='map')$('#home').click()}
  else if(d.save)save(byId(d.save))
  else if(d.play)openPlayer(byId(d.play))
  else if(d.select)select(byId(d.select))
  else if(d.topic){topic=d.topic;filter();if(mobile())expand(true)}
  else if('city' in d){city=d.city;filter();if(mobile())expand(true)}
  else if('reset' in d){
    if(weather.kind)setWeather('')
    switchMode(mode==='favorites'&&saved.size?'favorites':'map')
  }
  else if('dismiss' in d)select(null)
  else if('close' in d)b.closest('dialog').close()
  else if('about' in d||b.id==='about')$('#info').showModal()
  else if('share' in d)share(b)
  else if(d.step)step(+d.step)
})
$('#showList').onclick=()=>{if(mode==='favorites')switchMode('map');collapse(false);if(mobile())expand(true);else query.focus()}
$('#closeList').onclick=()=>{collapse(true);expand(false)}
$('#cycle').onclick=()=>{if(mode!=='map')switchMode('map');collapse(true);map.cycle()}
$('#filter').onclick=()=>{if(mobile())expand(true);menu('filter',$('#cityOptions').hidden)}
$('#layers').onclick=()=>menu('layers',$('#layerOptions').hidden)
$('#collapse').onclick=()=>collapse(!document.body.classList.contains('closed'))
$('#random').onclick=()=>{
  const pool=results.length===1?results:results.filter(c=>c!==selection)
  const pick=pool[Math.floor(Math.random()*pool.length)]
  if(pick){select(pick);openPlayer(pick)}
}
$('#handle').ontouchstart=e=>{touchY=e.touches[0].clientY}
$('#handle').ontouchend=e=>{const dy=e.changedTouches[0].clientY-touchY;if(Math.abs(dy)>25)expand(dy<0)}
$('#handle').onclick=()=>expand(!document.body.classList.contains('expanded'))
$('.heading').onclick=e=>{if(mobile()&&!e.target.closest('button'))$('#handle').click()}
let touchY=0
$('.filters').addEventListener('touchstart',e=>{touchY=e.touches[0].clientY},{passive:true})
$('.filters').addEventListener('touchend',e=>{const dy=e.changedTouches[0].clientY-touchY;if(Math.abs(dy)>30)expand(dy<0)})
query.oninput=filter
query.onfocus=()=>{if(mobile())expand(true)}
query.onkeydown=e=>{if(e.key==='Enter'&&results.length){query.blur();select(results[0])}}
list.addEventListener('mouseover',e=>map.hover(e.target.closest('.row')?.dataset.id))
list.addEventListener('mouseleave',()=>map.hover())
document.addEventListener('keydown',e=>{
  if(player.open&&!$('dialog[open]:not(#player)')&&['ArrowLeft','ArrowRight'].includes(e.key)){step(e.key==='ArrowLeft'?-1:1);return}
  if($('dialog[open]')||mode==='wall')return
  if(e.key==='Escape'){menu('filter',false);menu('layers',false);collapse(true);expand(false);select(null)}
  if(e.key==='/'&&document.activeElement!==query){e.preventDefault();window.scrollTo(0,0);collapse(false);if(mobile())expand(true);query.focus()}
})
matchMedia('(max-width: 800px)').addEventListener('change',()=>{if(mode!=='wall'){collapse(true);expand(false);select(null)}})
function openResults(){
  collapse(false)
  if(mobile())expand(true)
}
function setWeather(key){
  weather.set(key)
  fittingWeather=!weather.ready
  const url=new URL(location.href)
  if(weather.kind)url.searchParams.set('weather',weather.kind)
  else url.searchParams.delete('weather')
  url.searchParams.delete('film')
  url.searchParams.delete('place')
  url.searchParams.delete('theme')
  history.replaceState(null,'',url)
  pendingLink=null
}
function chooseWeather(key){
  floats.closeAll()
  setWeather(key)
  filter()
  openResults()
  const focus=$('#listFilm').disabled?$('#sidebar [data-weather-picker]'):$('#listFilm')
  focus.focus({preventScroll:true})
}
function weatherChanged(){
  if(mode==='wall')return
  const before=results
  const ready=weather.ready
  refresh()
  // A county may finish before the rest. Fit the complete set once all have
  // answered, and refit when the set changes, never for a temperature change.
  const moved=results.length!==before.length||results.some((c,i)=>c!==before[i])
  if(!selection&&ready&&(moved||fittingWeather)){
    map.set(results,null,results.length?'bounds':'reset')
  }
  if(ready)fittingWeather=false
  if(room.open){
    if(chasing)film.updatePool(radar.route,radar.label)
    else{
      const remaining=activeRoute?.length?activeRoute.map(slug=>results.find(c=>c.slug===slug)).filter(Boolean):results
      film.updatePool(remaining)
      if(!remaining.length)openResults()
    }
  }
  if(picker.open&&moved&&$$('#picker [data-pick]').some(b=>!results.includes(byId(b.dataset.pick))))picker.close()
  if(player.open&&!results.includes(playing)){
    player.close()
    openResults()
  }
  followLink()
}
function syncRadarURL(active){
  for(const el of [null,...$$('.language')]){
    const url=new URL(el?el.href:location.href)
    if(active)url.searchParams.set('radar','1')
    else url.searchParams.delete('radar')
    if(!active&&url.searchParams.get('film')==='rain')url.searchParams.delete('film')
    if(el)el.href=url.href
    else history.replaceState(null,'',url)
  }
}
function toggleRadar(active){
  pendingLink=null
  if($('#skyToggle').getAttribute('aria-expanded')==='true')$('#skyToggle').click()
  if(active){
    floats.closeAll()
    collapse(true)
    expand(false)
    if(selection)select(null)
  }
  syncRadarURL(active)
  radar.set(active)
  if(!active){
    weatherSpotlight()
    if(!weather.kind&&!selection&&sequence.length&&!sequence.includes(spotlight))featureSpot(sequence[0])
  }
}
function radarSpotlight(){
  const stops=radar.route
  if(stops.length&&!selection){
    heading.textContent=radar.title+' · '+stops.length
    $('#prev').disabled=$('#next').disabled=stops.length===1
    if(!stops.includes(spotlight))featureSpot(stops[0])
  }else if(!selection)weatherSpotlight()
}
function radarChanged(){
  radarSpotlight()
  if(chasing&&room.open)film.updatePool(radar.route,radar.label)
  followLink()
}
function playRain(){
  pendingLink=null
  const url=new URL(location.href)
  if(!radar.route.length||!radar.ready){
    url.searchParams.delete('film')
    history.replaceState(null,'',url)
    return
  }
  floats.closeAll()
  chasing=true
  url.searchParams.set('film','rain')
  history.replaceState(null,'',url)
  film(radar.route[0],radar.route,radar.label,true,()=>radar.latestCanvas)
}
room.addEventListener('close',()=>{
  chasing=false
  activeRoute=null
  const url=new URL(location.href)
  url.searchParams.delete('film')
  url.searchParams.delete('theme')
  history.replaceState(null,'',url)
})
function launchFilm(first,theme){
  const route=Object.hasOwn(themePools,theme)?themePools[theme]:null
  const available=results.filter(c=>!c.maintenance)
  const pool=route?.length?route.map(slug=>available.find(c=>c.slug===slug)).filter(Boolean):available
  if(!pool.length){
    openResults()
    const url=new URL(location.href)
    url.searchParams.delete('film')
    history.replaceState(null,'',url)
    return
  }
  floats.closeAll()
  if(first?.maintenance)toast(t('此景點近期維護中，將從其他景點開始巡遊'))
  activeRoute=route
  const title=route?document.querySelector('.journey[href$="/'+theme+'/"] strong')?.textContent:''
  // Keep chapter numbers and next/previous stops consistent with the guide.
  film(pool.includes(first)?first:pool[0],pool,weather.label||title||'',route!==null)
}
function followLink(){
  // The station index can finish before its debounced results reach the map.
  if(!pendingLink||!weather.ready||fittingWeather)return
  const params=pendingLink
  if(params.get('film')==='rain'){
    if(radar.enabled&&radar.ready)playRain()
    return
  }
  pendingLink=null
  if(params.has('pair')){
    const pair=readPair(cams,params.get('pair'))
    if(pair){compare(pair,params.get('via')==='share');return}
    const url=new URL(location.href)
    url.searchParams.delete('pair')
    history.replaceState(null,'',url)
    toast(say('這組雙景目前無法播放，請重新選擇。','This pair is unavailable. Choose two other views.','この組み合わせは視聴できません。ほかの映像をお選びください。'))
    return
  }
  if(['now','passport'].includes(params.get('mode'))){
    const url=new URL(location.href)
    url.searchParams.delete('mode')
    history.replaceState(null,'',url)
    if(params.get('mode')==='now')$('#openNow').click()
    else book(catalog)
    return
  }
  const slug=params.get('film')
  if(slug){launchFilm(cams.find(c=>c.slug===slug),params.get('theme'));return}
  if(['favorites','wall'].includes(params.get('mode'))){switchMode(params.get('mode'));return}
  checkHash()
  const requested=results.find(c=>c.slug===params.get('place'))
  if(requested)select(requested)
  else if(catalog.some(c=>c.slug===params.get('place')&&c.offline))location.replace(link({slug:params.get('place')}))
}
function playResults(){
  pendingLink=null
  launchFilm(spotlight)
}
$('#cinema').onclick=$('#listFilm').onclick=playResults
function compare(pair,received=false){
  if(pair?.length!==2)return
  pendingLink=null
  switchMode('wall',pair,received)
}
const updateBook=bindStamps()
$('.tools .bookBtn').insertAdjacentHTML('afterbegin',glyph('book'))
installNow({cams,icon,cover,compare,play(c){
  if(mode==='wall')switchMode('map')
  if(weather.kind&&!results.includes(c)){setWeather('');filter()}
  openPlayer(c)
}})
installJourneys({cams,icon,heart,frame})
let pendingLink=new URLSearchParams(location.search)
const requestedWeather=pendingLink.get('theme')==='rain'?'rain':pendingLink.get('weather')
if(requestedWeather)weather.set(requestedWeather)
let fittingWeather=!weather.ready
if(requestedWeather&&!weather.kind)pendingLink.delete('film')
collapse(true)
refresh(weather.kind?'bounds':'')
if(pendingLink.get('radar')==='1'||pendingLink.get('film')==='rain'){
  syncRadarURL(true)
  radar.set(true)
}else if(weather.kind)openResults()
followLink()
