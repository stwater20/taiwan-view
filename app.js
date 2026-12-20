import {createMap} from './geo.js?v=4'
import {floatingPlayers} from './float.js?v=4'

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const mobile=()=>matchMedia('(max-width: 800px)').matches
const icon=name=>'<svg class="ic" aria-hidden="true"><use href="assets/icons.svg#'+name+'"/></svg>'
const live=c=>'<span class="live">'+(c.maintenance?'維護中':'LIVE')+'</span>', play='<span class="play">'+icon('play')+'</span>'
const close='<button data-close class="iconBtn" aria-label="關閉">'+icon('x')+'</button>'
function store(key,value){try{localStorage.setItem('twview.'+key,JSON.stringify(value))}catch{toast('瀏覽器未允許儲存設定')}}
function load(key,fallback){try{return JSON.parse(localStorage.getItem('twview.'+key))??fallback}catch{return fallback}}
let timeout
function toast(msg){
  const bar=$('#toast')
  bar.textContent=msg;bar.hidden=false;clearTimeout(timeout);timeout=setTimeout(()=>bar.hidden=true,2800)
}
function theme(dark){
  document.documentElement.classList.toggle('dark',dark)
  $('#theme').innerHTML=icon(dark?'sun':'moon')
  $('#theme').title=dark?'切換淺色模式':'切換深色模式'
  $('#theme').setAttribute('aria-label',$('#theme').title)
  $('meta[name=theme-color]').content='#050e19'
}
const twTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Taipei',hour:'2-digit',minute:'2-digit',second:'2-digit'})
function tick(){$('time').textContent=twTime.format(Date.now())}
tick();setInterval(tick,1000)
$$('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))
theme(load('dark',false))
$('#theme').onclick=()=>{const dark=!document.documentElement.classList.contains('dark');theme(dark);store('dark',dark)}
const cams=await fetch('cameras.json?v=4').then(r=>r.json()).catch(()=>{
  $('#list').innerHTML='<div class="empty">鏡頭資料暫時無法載入<a href="./">重新整理</a></div>'
  return []
})
const byId=id=>cams.find(c=>c.id===id)
const saved=new Set(load('saved',[]).filter(byId))
const slots=load('slots',[]).map(byId).filter(Boolean)
for(const c of cams)if(slots.length<4&&!slots.includes(c))slots.push(c)
let mode='map',topic='全部',city='',selection=null,results=cams,playing=null
const view=$('#feature'),list=$('#list'),query=$('#query'),wall=$('#wall'),player=$('#player'),picker=$('#picker')
const normalize=s=>s.replace(/臺/g,'台').replace(/\s+/g,'').toLowerCase()
const matches=(c,q)=>normalize(c.city+c.district+c.name+c.category+c.channel+(c.id==='z_fY1pj1VBw'?'台北101':'')).includes(normalize(q))
const place=c=>'<span class="location">'+icon('map-pin')+c.city+' '+c.district+'</span>'
const label=c=>'<span class="name">'+c.name+'</span>'+place(c)
const cover=(c,lazy=true)=>'<img class="cover" alt="" '+(lazy?'loading="lazy"':'')+' src="'+(c.photo||'https://i.ytimg.com/vi/'+c.id+'/mqdefault.jpg')+'">'
const heart=c=>'<button class="heart" data-save="'+c.id+'" aria-pressed="'+saved.has(c.id)+'" aria-label="收藏'+c.name+'">'+icon('heart')+'</button>'
const ext=c=>'<a href="'+c.source+'" target="_blank" rel="noopener">YouTube '+icon('external-link')+'</a>'
const row=c=>'<div class="row'+(c===selection?' active':'')+'" data-id="'+c.id+'"><button class="thumb" data-play="'+c.id+'" aria-label="播放'+c.name+'">'+cover(c)+live(c)+'</button><button class="caption" data-select="'+c.id+'" title="在地圖上看'+c.name+'">'+label(c)+'</button>'+heart(c)+'</div>'
function previewCard(c){
  const title=c.name.replace('日月潭伊達邵碼頭','日月潭').replace('阿里山小笠原觀景台','阿里山').replace('阿里山二延平步道','二延平步道').replace('奎壁山摩西分海','摩西分海')
  return '<span class="pane">'+cover(c,false)+live(c)+'<span class="sceneTitle">'+title+'</span><span class="watchNow">'+icon('play')+'</span></span>'
}
const floats=floatingPlayers({frame,icon,openPlayer,toast})
function clearMap(reset){
  if(reset){
    if(mode==='favorites')switchMode('map')
    city='';topic='全部';query.value='';selection=null
    expand(false);refresh()
  }else select(null)
}
let spotlight=cams[0],sequence=[]
const link=c=>'./camera/'+c.slug+'/'
function featureSpot(c){
  if(!c)return
  spotlight=c
  $('#spotlight').innerHTML='<div class="heroTitle"><h2>'+c.name+'</h2>'+heart(c)+'</div><div class="local">'+icon('map-pin')+c.city+' · '+c.district+'</div><button class="heroImage" data-play="'+c.id+'" aria-label="收看'+c.name+'">'+cover(c,false)+'<span>'+icon('play')+'</span></button><p>'+(c.story?.split('。')[0]||c.name)+'。</p><div class="railLinks"><button class="primary" data-play="'+c.id+'">'+icon('play')+'看直播</button><a href="'+link(c)+'">景點故事 '+icon('arrow-right')+'</a></div><small>'+c.lat.toFixed(4)+'° N　'+c.lng.toFixed(4)+'° E</small>'
  $('#now').innerHTML='<a href="'+link(c)+'">'+c.name+'</a><span>'+c.city+'　'+c.district+'</span>'
  $('#cue').innerHTML=sequence.map(k=>'<button title="'+k.name+'" aria-label="選擇'+k.name+'" aria-pressed="'+(k===c)+'" data-cue="'+k.id+'"><b></b></button>').join('')
  $$('[data-preview]').forEach(el=>el.classList.toggle('current',el.dataset.preview===c.id))
}
function viewsChanged(ids){
  sequence=[...ids].map(byId)
  featureSpot(sequence.includes(spotlight)?spotlight:sequence[0])
}
function cueStep(delta){
  if(!sequence.length)return
  featureSpot(sequence[(sequence.indexOf(spotlight)+delta+sequence.length)%sequence.length])
}
$('#prev').onclick=()=>cueStep(-1)
$('#next').onclick=()=>cueStep(1)
$('#listen').onclick=()=>openPlayer(spotlight)
$('#mobileSearch').onclick=()=>$('#showList').click()
const map=createMap({mobile,previewCard,viewsChanged,onSelect:(c,open)=>open?openPlayer(c):select(c),onClose:clearMap,onGroup:group=>showPicker(group),toast})
function renderPreview(){
  if(!selection){view.hidden=true;view.innerHTML='';return}
  const c=selection
  view.innerHTML='<button class="featurePhoto" data-play="'+c.id+'" aria-label="收看'+c.name+'直播">'+cover(c,false)+live(c)+play+'</button><button class="closePreview" aria-label="關閉預覽" data-dismiss>'+icon('x')+'</button><div class="details"><button class="caption" data-play="'+c.id+'">'+label(c)+'</button>'+heart(c)+'</div>'
}
function select(c){
  selection=c
  if(c)featureSpot(c)
  $$('#list .row').forEach(row=>row.classList.toggle('active',row.dataset.id===c?.id))
  if(c){
    expand(false)
    const item=list.querySelector('[data-id="'+c.id+'"]')
    if(item){const y=item.offsetTop-list.offsetTop
      if(y<list.scrollTop||y+item.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=y-9}
  }
  renderPreview()
  map.set(results,c,c?'focus':'')
}
const cities='臺北市 新北市 基隆市 桃園市 新竹市 新竹縣 苗栗縣 臺中市 彰化縣 南投縣 雲林縣 嘉義市 嘉義縣 臺南市 高雄市 屏東縣 宜蘭縣 花蓮縣 臺東縣 澎湖縣 金門縣 連江縣'.split(' ')
$('#cityOptions').innerHTML=['',...cities].map(s=>'<button data-city="'+s+'">'+(s||'全台')+'</button>').join('')
$('#topics').innerHTML=['全部','城市','山林','海岸','湖泊','人文'].map(s=>'<button data-topic="'+s+'">'+s+'</button>').join('')
function refresh(action=''){
  const faves=mode==='favorites'
  results=cams.filter(c=>(!faves||saved.has(c.id))&&(topic==='全部'||c.category===topic)&&(!city||city===c.city)&&matches(c,query.value))
  if(!results.includes(selection))selection=null
  $('#count').textContent=results.length
  $('#listHeading').textContent=faves?'我的收藏':'探索鏡頭'
  $('#random').disabled=!results.length
  $('#total').textContent=results.length
  $('#filter').classList.toggle('active',!!city)
  $('#cityTag').hidden=!city
  $('#cityTag').innerHTML=city?'<button data-city="">'+city+icon('x')+'</button>':''
  $$('[data-city]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.city===city))
  $$('[data-topic]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.topic===topic))
  const empty=faves&&!saved.size
  list.innerHTML=results.length?results.map(row).join(''):'<div class="empty">'+icon(empty?'heart':'map-pin-off')+'<b>'+(empty?'還沒有收藏鏡頭':'找不到符合的鏡頭')+'</b><span>'+(empty?'點景點旁的愛心，就能在這裡找到它。':'試試其他地名，或清除篩選條件。')+'</span><button data-reset>'+(empty?'回地圖探索':'清除篩選')+'</button></div>'
  if(action)list.scrollTop=0
  renderPreview()
  map.set(results,selection,action,mode==='map'&&results.length===cams.length)
}
function filter(){
  selection=null
  refresh(city||query.value.trim()||mode==='favorites'?'bounds':'reset')
  if(results.length===1&&!mobile())select(results[0])
}
function save(c){
  const add=!saved.has(c.id)
  if(add)saved.add(c.id);else saved.delete(c.id)
  store('saved',[...saved])
  $$('[data-save="'+c.id+'"]').forEach(el=>el.setAttribute('aria-pressed',add))
  if(mode==='favorites')refresh()
  if(!player.open)toast((add?'已收藏 · ':'已取消收藏 · ')+c.name)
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
  $('#collapse').setAttribute('aria-expanded',!closed)
  $('#collapse').title=closed?'展開清單':'收起清單'
  $('#collapse').setAttribute('aria-label',$('#collapse').title)
  map.resize()
}
function switchMode(next){
  floats.closeAll()
  if(mode==='wall')wall.replaceChildren()
  mode=next
  $$('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode))
  wall.hidden=mode!=='wall'
  document.body.classList.toggle('watch',!wall.hidden)
  for(const el of $('main').children)if(el!==wall)el.inert=!wall.hidden
  if(!wall.hidden){renderWall();return}
  city='';topic='全部';query.value='';selection=null
  collapse(mode==='map');expand(mode==='favorites')
  refresh(mode==='favorites'&&saved.size?'bounds':'reset')
}
function frame(c,mute=false){
  const q=new URLSearchParams({autoplay:'1',playsinline:'1',rel:'0',origin:location.origin,hl:'zh-TW',mute:mute?'1':'0'})
  return '<iframe title="'+c.name+' YouTube 直播" src="https://www.youtube-nocookie.com/embed/'+c.id+'?'+q+'" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>'
}
function urlWith(c){
  const url=new URL(location.href)
  url.hash=c?'watch='+c.id:''
  return url
}
function openPlayer(c,fromURL=false){
  if(!c)return
  playing=c
  featureSpot(c)
  if(!fromURL)history.replaceState(null,'',urlWith(c))
  const pool=results.includes(c)?results:cams
  const buttons=pool.length>1?'<button data-step="-1" aria-label="上一支直播" class="iconBtn">'+icon('chevron-left')+'</button><button data-step="1" aria-label="下一支直播" class="iconBtn">'+icon('chevron-right')+'</button>':''
  player.innerHTML='<div class="titleBar"><div class="by">'+live(c)+'<h2>'+c.name+'</h2></div><div class="actions">'+buttons+close+'</div></div><div class="frame">'+frame(c)+'</div><div class="details"><div class="caption">'+place(c)+'<div class="source">'+c.channel+'</div></div>'+heart(c)+'<button data-share class="iconBtn" title="複製分享連結" aria-label="複製分享連結">'+icon('share-2')+'</button></div><div class="foot"><a href="'+link(c)+'">景點故事與位置 '+icon('arrow-right')+'</a>'+ext(c)+'</div>'
  if(!player.open)player.showModal()
}
player.addEventListener('close',()=>{
  playing=null;player.replaceChildren()
  if(location.hash.startsWith('#watch='))history.replaceState(null,'',urlWith(null))
})
function step(n){
  const pool=results.includes(playing)?results:cams
  openPlayer(pool[(pool.indexOf(playing)+n+pool.length)%pool.length])
}
function checkHash(){
  const c=byId(new URLSearchParams(location.hash.slice(1)).get('watch'))
  if(location.hash==='#about'&&!$('#info').open)$('#info').showModal()
  if(c){if(mode==='wall')switchMode('map');select(c);openPlayer(c,true)}
  else if(player.open)player.close()
}
window.addEventListener('hashchange',checkHash)
async function share(button){
  const url=new URL(link(playing),location.href).href
  try{
    await navigator.clipboard.writeText(url)
    button.innerHTML=icon('check');button.title='連結已複製'
    setTimeout(()=>{button.innerHTML=icon('share-2');button.title='複製分享連結'},1700)
  }catch{window.prompt('複製此直播網址',url)}
}
function tile(i){
  const c=slots[i]
  return '<div class="frame"><button class="tileCover" data-start="'+i+'" aria-label="在電視牆播放'+c.name+'">'+cover(c,false)+live(c)+play+'</button></div><div class="details"><div class="caption"><span class="name">'+c.name+'</span><span class="source">'+c.channel+'</span></div>'+heart(c)+'<button data-swap="'+i+'" title="更換鏡頭" aria-label="更換第 '+(i+1)+' 格鏡頭" class="change">'+icon('refresh-cw')+'<span>更換</span></button>'+ext(c)+'</div>'
}
function renderWall(){
  wall.innerHTML='<div class="walltop"><div><h2>電視牆</h2><p>點選畫面開始直播，各路預設靜音。</p></div><button id="wallStop" class="change" disabled>全部停止</button></div><div class="tiles">'+slots.map((_,i)=>'<section class="tile surface">'+tile(i)+'</section>').join('')+'</div>'
  $('#wallStop').onclick=renderWall
}
function showPicker(items,index){
  const isWall=Number.isInteger(index)
  picker.innerHTML='<div class="titleBar"><h2>'+(isWall?'更換第 '+(index+1)+' 格鏡頭':'附近的鏡頭')+'</h2>'+close+'</div><div class="searchBox">'+icon('search')+'<input type="search" aria-label="搜尋鏡頭" placeholder="搜尋地點或頻道"></div><div class="pickerList"></div>'
  const field=$('#picker input'),choices=$('.pickerList')
  function options(){
    const found=items.filter(c=>matches(c,field.value))
    choices.innerHTML=found.map(c=>'<button data-pick="'+c.id+'" class="row"><span class="thumb">'+cover(c)+'</span><span class="caption">'+label(c)+'</span>'+icon('chevron-right')+'</button>').join('')||'<div class="empty">沒有相符的鏡頭</div>'
  }
  field.oninput=options;options()
  choices.onclick=e=>{
    const b=e.target.closest('button[data-pick]')
    if(!b)return
    const c=byId(b.dataset.pick)
    picker.close()
    if(!isWall){select(c);return}
    const prev=slots.indexOf(c)
    if(prev===index)return
    if(prev>=0){slots[prev]=slots[index];$$('.tile')[prev].innerHTML=tile(prev)}
    slots[index]=c;store('slots',slots.map(c=>c.id))
    $$('.tile')[index].innerHTML=tile(index)
    $('#wallStop').disabled=!$('#wall iframe')
  }
  picker.showModal()
}
const full=$('#full')
if(!document.fullscreenEnabled)full.hidden=true
full.onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{toast('此瀏覽器不支援全螢幕')}
}
document.addEventListener('fullscreenchange',()=>{
  full.innerHTML=icon(document.fullscreenElement?'minimize':'maximize')
  full.title=document.fullscreenElement?'離開全螢幕':'全螢幕'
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
  if(d.preview){featureSpot(byId(d.preview));floats.launch(byId(d.preview),b)}
  else if(d.cue)featureSpot(byId(d.cue))
  else if(d.mode){switchMode(d.mode);if(d.mode==='map')$('#home').click()}
  else if(d.save)save(byId(d.save))
  else if(d.play)openPlayer(byId(d.play))
  else if(d.select)select(byId(d.select))
  else if(d.topic){topic=d.topic;filter();if(mobile())expand(true)}
  else if('city' in d){city=d.city;filter();if(mobile())expand(true)}
  else if('reset' in d)switchMode(mode==='favorites'&&saved.size?'favorites':'map')
  else if('dismiss' in d)select(null)
  else if('close' in d)b.closest('dialog').close()
  else if('about' in d||b.id==='about')$('#info').showModal()
  else if('share' in d)share(b)
  else if(d.step)step(+d.step)
  else if('start' in d){
    b.parentElement.innerHTML=frame(slots[+d.start],true)
    $('#wallStop').disabled=false
  }else if('swap' in d)showPicker(cams,+d.swap)
})
$('#showList').onclick=()=>{collapse(false);if(mobile())expand(true);else query.focus()}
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
  if(player.open&&['ArrowLeft','ArrowRight'].includes(e.key)){step(e.key==='ArrowLeft'?-1:1);return}
  if($('dialog[open]')||mode==='wall')return
  if(e.key==='Escape'){menu('filter',false);menu('layers',false);collapse(true);expand(false);select(null)}
  if(e.key==='/'&&document.activeElement!==query){e.preventDefault();collapse(false);if(mobile())expand(true);query.focus()}
})
matchMedia('(max-width: 800px)').addEventListener('change',()=>{if(mode!=='wall'){collapse(true);expand(false);select(null)}})
if(!sequence.length)viewsChanged(cams.slice(0,6).map(c=>c.id))
collapse(true)
refresh()
checkHash()
const requested=cams.find(c=>c.slug&&c.slug===new URLSearchParams(location.search).get('place'))
if(requested)select(requested)

import {cinema} from './movie.js?v=4'
const film=cinema({room:$('#cinemaRoom'),cams,icon,frame,selectSpot:featureSpot})
function launchFilm(first){
  floats.closeAll()
  const pool=results.length?results:cams
  if(first?.maintenance)toast('此景點近期維護中，將從其他景點開始巡遊')
  film(pool.includes(first)&&!first?.maintenance?first:pool.find(c=>!c.maintenance)||cams[0],pool)
}
$('#cinema').onclick=()=>launchFilm(spotlight)
const filmSlug=new URL(location.href).searchParams.get('film')
if(filmSlug)launchFilm(cams.find(c=>c.slug===filmSlug)||cams[0])
