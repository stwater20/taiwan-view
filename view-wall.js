import {t} from './language.js?v=5'
import {watchWeather} from './weather.js?v=16'
import {pairings,sceneLink,readPair,matchPair} from './pair.js?v=1'
import {home,action,postcard,journalIcon as glyph,cardLabel,duoLabel,say} from './keepsakes.js?v=1'

const pairs=[
  say('日月潭，一湖兩岸','Two views of Sun Moon Lake','日月潭の二つの風景'),
  say('台南海岸線','Tainan coast','台南の海辺'),
  say('從海到山','Sea to summit','海から山へ'),
  say('台北與高雄','Taipei & Kaohsiung','台北と高雄'),
  say('山城與海角','Hill town & cape','山の町と岬')
]
export function createWall({wall,cams,slots,store,showPicker,icon,cover,live,play,frame,heart,ext}){
  const pool=cams.filter(c=>!c.maintenance&&!c.offline)
  const presets=pairings.map(ids=>readPair(pool,ids.join(',')))
  const find=s=>wall.querySelector(s)
  let duo=null,stops=[],shared=false
  const active=()=>duo||slots
  function sync(){
    const url=new URL(location.href)
    for(const k of ['pair','place','mode','film','theme','via'])url.searchParams.delete(k)
    url.hash=''
    url.searchParams.delete('weather')
    if(duo)url.searchParams.set('pair',duo.map(c=>c.slug).join(','))
    else url.searchParams.set('mode','wall')
    history.replaceState(null,'',url)
    for(const a of document.querySelectorAll('.language')){
      const dest=new URL(a.href)
      dest.search=duo?'pair='+duo.map(c=>c.slug).join(','):'mode=wall'
      dest.hash=''
      a.href=dest.href
    }
  }
  function close(){
    stops.forEach(off=>off())
    stops=[]
    wall.replaceChildren()
    for(const el of [null,...document.querySelectorAll('.language')]){
      const url=new URL(el?el.href:location.href)
      url.searchParams.delete('pair')
      url.searchParams.delete('mode')
      if(el)el.href=url.href
      else history.replaceState(null,'',url)
    }
  }
  function draw(i){
    const c=active()[i],tile=find('[data-tile="'+i+'"]')
    stops[i]?.()
    tile.innerHTML=`<div class="frame"><button class="tileCover" data-start="${i}" aria-label="${t('在電視牆播放')+c.name}">${cover(c,false)}${live(c)}${play}</button></div>
      <div class="details">
        <div class="caption"><a class="name" href="./camera/${c.slug}/">${c.name}</a><span class="source">${duo?c.city+' · '+c.district:c.channel}</span></div>
        ${heart(c)}<button data-swap="${i}" title="${t('更換鏡頭')}" aria-label="${t('更換鏡頭')} ${i+1}" class="change">${icon('refresh-cw')}<span>${t('更換')}</span></button>
        ${duo?'':ext(c)}
      </div>${duo?'<div class="duoSky"><div class="weatherLine"></div>'+ext(c)+'</div>':''}`
    if(duo)stops[i]=watchWeather(c,tile.querySelector('.weatherLine'),'spot')
  }
  function controls(){
    const n=wall.querySelectorAll('iframe').length
    find('#wallStop').disabled=!n
    find('#wallStart').disabled=n===active().length
    find('#wallStart').innerHTML=icon('play')+(n?say('播放其餘','Play rest','残りを再生'):say('一起播放','Play together','同時再生'))
    if(duo)for(const b of wall.querySelectorAll('[data-preset]')){
      b.setAttribute('aria-pressed',presets[b.dataset.preset].every(c=>duo.includes(c)))
    }
  }
  function start(i){
    const b=find('[data-start="'+i+'"]')
    if(!b)return
    b.parentElement.innerHTML=frame(active()[i],true)
    if(duo)action(shared?'pair_shared_start':'pair_start',active()[i].slug)
  }
  function replace(i,c){
    const views=active(),j=views.indexOf(c)
    if(j===i)return
    if(j>=0){views[j]=views[i];draw(j)}
    views[i]=c
    if(!duo)store('slots',slots.map(c=>c.slug))
    shared=false
    draw(i);sync();controls()
    const status=find('.wallStatus')
    if(status)status.textContent=''
    find('[data-swap="'+i+'"]').focus({preventScroll:true})
  }
  async function share(){
    const url=sceneLink(duo,home,true),title=duo.map(c=>c.name).join(' × ')
    const status=find('.wallStatus')
    if(navigator.share){
      try{
        await navigator.share({title,url})
        action('pair_share');return
      }catch(err){if(err.name==='AbortError')return}
    }
    try{
      await navigator.clipboard.writeText(url)
      status.textContent=t('連結已複製')
      action('pair_copy')
    }catch{window.prompt(t('複製此直播網址'),url)}
  }
  function paint(){
    stops.forEach(off=>off())
    stops=[]
    wall.classList.toggle('isDuo',!!duo)
    const tabs=pool.length>1?`<div class="wallLayouts">
        <button data-layout="two" aria-pressed="${!!duo}">${glyph('pair')}${duoLabel}</button>
        <button data-layout="four" aria-pressed="${!duo}">${icon('grid-2x2')}${say('四格電視牆','Four views','4画面')}</button>
      </div>`:''
    const choices=presets.map((p,i)=>p?`<button data-preset="${i}">${pairs[i]}</button>`:'').join('')
    const note=say('一起播放時預設靜音，畫面由各頻道提供。','Both streams start muted.','どちらも消音で再生します。')
    wall.innerHTML=`<div class="walltop">${tabs}
      <div class="wallControls"><button id="wallStart" class="primary"></button><button id="wallStop" class="change">${t('全部停止')}</button></div>
      </div>
      <div class="tiles">${active().map((_,i)=>'<section class="tile surface" data-tile="'+i+'"></section>').join('')}</div>
      ${duo?`<div class="pairFoot">
        <div class="pairChoices">${choices}</div>
        <div class="pairTools"><button id="pairCard">${glyph('card')}${cardLabel}</button>
          <button class="primary" id="sharePair">${icon('share-2')}${say('分享雙景','Share pair','2画面を共有')}</button>
        </div></div>
        <p class="wallStatus" role="status">${note}</p>`:''}`
    active().forEach((_,i)=>draw(i))
    controls()
    sync()
  }
  wall.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b)return
    const d=b.dataset
    if(d.layout){
      if((d.layout==='two')===!!duo)return
      duo=duo?null:matchPair(pool,slots[0])
      shared=false;paint()
      find('[data-layout="'+d.layout+'"]').focus({preventScroll:true})
    }else if('preset' in d){
      duo=[...presets[d.preset]]
      shared=false
      paint();wall.scrollTop=0;find('[data-preset="'+d.preset+'"]').focus({preventScroll:true})
    }else if('swap' in d)showPicker(pool,+d.swap,replace)
    else if('start' in d){start(+d.start);controls()}
    else if(b.id==='wallStart'){active().forEach((_,i)=>start(i));controls()}
    else if(b.id==='wallStop'){active().forEach((_,i)=>draw(i));controls()}
    else if(b.id==='pairCard')postcard(duo)
    else if(b.id==='sharePair')share()
  })
  return {close,open(pair,received=false){
    duo=pair||null
    shared=received
    paint()
    wall.scrollTop=0
    if(duo)action(received?'pair_received':'pair_open',duo[0].slug)
  }}
}
