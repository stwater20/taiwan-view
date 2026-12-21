import {latestRadarTime,radarFrame} from './radar-data.js?v=10'
import {width,west,north,motion,chase,interval,usable} from './radar-motion.js?v=10'
import {lang} from './language.js?v=5'

const pollEvery=120_000
const tr=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh
const $=s=>document.querySelector(s)
const clock=at=>new Date(at+8*3600_000).toISOString().slice(11,16)
const nw=[north+.5/80,west-.5/80],se=[north-(width-.5)/80,west+(width-.5)/80]
const mercator=lat=>Math.asinh(Math.tan(lat*Math.PI/180))
const top=mercator(nw[0]),span=top-mercator(se[0])
const height=Math.round(width*span/(Math.PI/180*(se[1]-nw[1])))
const yFraction=y=>(top-mercator(north-y/80))/span
const palette=[
  [86,184,246,140],[25,121,236,185],[45,68,202,208],[0,161,129,210],
  [68,198,78,227],[251,218,51,233],[245,138,28,243],[210,72,109,249],[143,53,174,250]
]
// Each source row represents equal degrees of latitude. Project row edges
// individually so the radar aligns with both the Leaflet and film textures.
function raster(values){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const ctx=canvas.getContext('2d')
  const pixels=ctx.createImageData(width,height)
  for(let y=0;y<width;y++){
    const start=Math.round(yFraction(y-.5)*height),end=Math.round(yFraction(y+.5)*height)
    for(let x=0;x<width;x++){
      const v=values[y*width+x]
      if(v<10)continue
      const color=palette[Math.min(8,Math.floor((v-10)/5))]
      for(let j=start;j<end;j++)pixels.data.set(color,4*(j*width+x))
    }
  }
  ctx.putImageData(pixels,0,0)
  return canvas
}
function direction(v){
  const names=tr(['東','東南','南','西南','西','西北','北','東北'],
    ['E','SE','S','SW','W','NW','N','NE'],['東','南東','南','南西','西','北西','北','北東'])
  if(!v)return ''
  const name=names[(Math.round(Math.atan2(v.dy,v.dx)*4/Math.PI)+8)%8]
  return ' · '+tr('往'+name,'Moving '+name,name+'へ')
}

export function createRadar({map,icon,pool,change,play,toggle}){
  const title=tr('追雨電影','Follow rain','雨を追う')
  const panel=$('#radarPanel'),button=$('#radarToggle'),slider=$('#radarScrub')
  const repeat=$('#radarPlay'),latest=$('#radarLatest'),retry=$('#radarRetry')
  const layer=document.createElement('div')
  layer.className='radarField'
  layer.setAttribute('aria-hidden','true')
  const history=new Map()
  let frames=[],route=[],label='',controller,timer,tick,selected,auto=false,ready=false,loading=false
  const enabled=()=>!panel.hidden
  const newest=()=>frames.at(-1)
  const displayed=()=>frames.find(f=>f.at===selected)||newest()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const state={layer,nw,se,active:new Set()}
  function paint(){
    const frame=displayed()
    const index=frames.indexOf(frame)
    slider.max=Math.max(0,frames.length-1)
    slider.value=Math.max(0,index)
    slider.disabled=repeat.disabled=frames.length<2
    latest.disabled=!frame
    latest.classList.toggle('current',!!frame&&frame===newest())
    $('#radarStart').textContent=frames.length>1?clock(frames[0].at):''
    const yesterday=frame&&new Date(frame.at+8*3600_000).getUTCDate()!==new Date(Date.now()+8*3600_000).getUTCDate()
    $('#radarStamp').textContent=frame?(yesterday?tr('昨 ','−1d ','昨 '):'')+clock(frame.at):'—'
    slider.setAttribute('aria-valuetext',frame?clock(frame.at):'—')
    layer.replaceChildren()
    if(!frame)return
    layer.append(frame.canvas)
    for(const v of frame.arrows){
      const arrow=document.createElement('span')
      arrow.style.cssText='left:'+(v.x+.5)/width*100+'%;top:'+yFraction(v.y)*100+'%;transform:translate(-50%,-50%) rotate('+Math.atan2(v.dy,v.dx)+'rad)'
      arrow.innerHTML=icon('arrow-right')
      layer.append(arrow)
    }
  }
  function animate(){
    clearTimeout(tick)
    if(!enabled()||!auto||frames.length<2||document.hidden||$('dialog[open]'))return
    tick=setTimeout(()=>{
      if($('dialog[open]'))return
      const i=frames.indexOf(displayed())
      selected=frames[(i+1)%frames.length].at
      paint()
      animate()
    },displayed()===newest()?1950:980)
  }
  function playback(run){
    auto=run
    repeat.innerHTML=run?'<i aria-hidden="true"></i>':icon('play')
    repeat.setAttribute('aria-label',run?tr('暫停回波動畫','Pause radar loop','レーダーを一時停止'):tr('播放回波動畫','Play radar loop','レーダーを再生'))
    animate()
  }
  function compute(){
    const frame=newest()
    const match=chase(pool(),frame,frame?.arrows||[])
    route=match.route
    label=c=>tr('追雨','Rain tour','雨を追う')+direction(match.headings?.get(c.id))
    state.active=match.active
    $('#chaseCount').textContent=frame?'· '+route.length:''
    $('#chase').disabled=!route.length||!ready
    const waiting=loading&&!ready
    const old=!usable(frame)
    retry.hidden=loading||(!old&&frames.length>=4)
    $('#radarStatus').textContent=waiting?tr('載入氣象署觀測中…','Loading radar…','レーダー取得中…'):
      old?tr('暫無近期回波資料','No recent radar data','新しいデータがありません'):
      !route.length?tr('目前無符合條件的回波鏡頭','No matching cameras near echoes','条件に合うカメラはありません'):
      frames.length<2?tr('僅單張觀測，無法判斷方向','One scan, motion unknown','1枚のみ・方向不明'):
      tr('依最新回波選站，地面未必有雨','Latest echoes may be above ground','地上の雨と異なる場合があります')
    map.setRadar(state)
  }
  function publish(){
    // The oldest image can predate the freshness cutoff for the latest scan.
    const end=Math.max(...history.keys())
    frames=usable({at:end})?Array.from(history.values())
      .filter(f=>f.at>=end-3*interval).sort((a,b)=>a.at-b.at):[]
    for(const f of history.values())if(!frames.includes(f))history.delete(f.at)
    frames.forEach((f,i)=>{
      const prev=frames[i-1]
      if(!f.arrows||f.compared!==prev?.at){
        f.arrows=motion(prev,f)
        f.compared=prev?.at
      }
    })
    if(!frames.some(f=>f.at===selected))selected=undefined
    paint()
    compute()
    change()
    animate()
  }
  async function scan(){
    if(!enabled()||controller||document.hidden)return
    const job=new AbortController()
    controller=job
    const valid=()=>controller===job&&!job.signal.aborted&&enabled()
    loading=true
    const timeout=setTimeout(()=>job.abort(),45_000)
    try{
      const end=await latestRadarTime(job.signal).catch(()=>null)
      if(!valid()||!usable({at:end}))return
      for(let i=0;i<4&&valid();i++){
        const at=end-i*interval
        if(history.has(at))continue
        // Metadata can precede the XML. Leave gaps rather than duplicating scans.
        const frame=await radarFrame(at,job.signal).catch(()=>null)
        if(!valid())return
        if(frame?.at!==at||frame.values?.length!==width*width)continue
        frame.canvas=raster(frame.values)
        history.set(at,frame)
        if(i>=1)ready=true
        publish()
      }
    }finally{
      clearTimeout(timeout)
      if(controller===job){
        controller=null;ready=true;loading=false
        publish()
      }
    }
  }
  function wake(){
    if(!enabled()||document.hidden){clearTimeout(tick);return}
    if(!usable(newest())&&frames.length)publish()
    scan()
    animate()
  }
  function set(on){
    if(on===enabled())return
    panel.hidden=!on
    button.setAttribute('aria-pressed',on)
    document.body.classList.toggle('radarOn',on)
    clearInterval(timer)
    clearTimeout(tick)
    controller?.abort();controller=null
    if(on){
      ready=false;loading=true;selected=undefined
      playback(!reduced.matches)
      publish()
      wake()
      timer=setInterval(wake,pollEvery)
    }else{
      map.setRadar(null)
      ready=false;loading=false
    }
  }
  button.onclick=()=>toggle(!enabled())
  $('#radarClose').onclick=()=>toggle(false)
  $('#openRadar').onclick=()=>{
    $('#weatherPicker').close()
    toggle(true)
  }
  $('#chase').onclick=play
  retry.onclick=()=>{retry.hidden=true;scan()}
  repeat.onclick=()=>playback(!auto)
  slider.oninput=()=>{playback(false);selected=frames[+slider.value]?.at;paint()}
  latest.onclick=()=>{playback(false);selected=undefined;paint()}
  for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('close',animate)
  document.addEventListener('visibilitychange',wake)
  return {set,title, refresh(){if(enabled())compute()},
    get enabled(){return enabled()},get ready(){return ready},get route(){return route},
    get label(){return label},get latestCanvas(){return usable(newest())?newest().canvas:null}}
}
