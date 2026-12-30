import {light} from './daylight.js?v=7'
import {watchWeather} from './weather.js?v=16'
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const circuits=['fly','orbit','wide']
const en=document.documentElement.lang==='en'
const ja=document.documentElement.lang==='ja'
const say=(zh,eng,jp)=>ja?jp:en?eng:zh
const angles=ja?['自動','追従','旋回','俯瞰']:en?['Auto','Flyover','Orbit','Aerial']:['自動鏡位','跟飛','環繞','俯瞰']
const pauseText=say('暫停巡遊','Pause tour','ツアーを一時停止')
const resumeText=say('繼續巡遊','Resume tour','ツアーを再開')
const angleText=say('切換鏡位','Change camera angle','視点を切り替える')
const fullscreenText=say('全螢幕','Full screen','全画面表示')
const exitFullscreenText=say('退出全螢幕','Exit full screen','全画面表示を終了')
const locationName=c=>en?c.district+' · '+c.city:c.city+' · '+c.district
const path=['xiangshan','jiufen','waiao-beach','shitiping','sanxiantai','duoliang-station','sail-rock-beach','shoushan-love-lookout','anping-sunset-platform','ogasawara-lookout','ita-thao-pier','wuling-pass','shihmen-reservoir','tamsui-wharf']
const pair=c=>[(c.lng+180)*1024/360-853,(1-Math.asinh(Math.tan(c.lat*Math.PI/180))/Math.PI)*512-437]
// Both renderers use zoom-10 tile units. Extend the outermost radar sample
// centres by half a grid cell to match the edges of the projected canvas.
const [west,north]=pair({lng:118.008-.00625,lat:26.498+.00625})
const [east,south]=pair({lng:124.008+.00625,lat:20.498-.00625})
const radarBounds=[west,north,east-west,south-north]
function fallback(div){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  const maps=[null,null]
  function atlas(i){
    if(!maps[i]){
      const path='/assets/'+(i?'night-':'')
      maps[i]=['coast.webp','island.webp'].map(file=>{
        const image=new Image()
        image.src=path+file
        return image
      })
    }
    return maps[i].every(image=>image.naturalWidth)?maps[i]:null
  }
  div.append(canvas)
  const move=(a,b,t,mode,radar)=>{
    const w=div.clientWidth,h=div.clientHeight
    if(!w||!h)return
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const [x,y]=pair(a), [u,v]=pair(b),d=Math.hypot(x-u,y-v)
    const f=t*t*(3-2*t),s=Math.sin(Math.PI*f)
    const scale=Math.min(w/6,h/8)*(mode==='wide'?.7:2.6/(1+s*d*.26))
    const X=x+(u-x)*f,Y=y+(v-y)*f
    const {night,dawn,dusk}=light
    if(night===0)maps[1]=null
    if(night===1)maps[0]=null
    const dayMap=night<1&&atlas(0),nightMap=night>0&&atlas(1)
    const dark=night>=.5
    ctx.save()
    ctx.fillStyle='#b5dcd6';ctx.fillRect(0,0,w,h)
    ctx.globalAlpha=night;ctx.fillStyle='#0a182b';ctx.fillRect(0,0,w,h)
    ctx.globalAlpha=1
    ctx.translate(w/2,h/2);ctx.rotate((f-.5)*(mode==='orbit'?1.48:.32));ctx.scale(scale,scale);ctx.translate(-X,-Y)
    function draw(map,opacity){
      if(!map)return
      ctx.globalAlpha=opacity
      ctx.drawImage(map[0],-17,-5,40,28)
      ctx.drawImage(map[1],0,0,7,12)
    }
    draw(dayMap,1)
    draw(nightMap,dayMap?night:1)
    if(dawn||dusk){
      ctx.save();ctx.resetTransform()
      const wash=ctx.createLinearGradient(0,0,w,h)
      wash.addColorStop(0,dusk>dawn?'#f2a251':'#fcbbba')
      wash.addColorStop(1,dusk>dawn?'#503576':'#ffe5b7')
      ctx.fillStyle=wash;ctx.globalAlpha=dawn*.32+dusk*.47
      ctx.fillRect(0,0,w,h);ctx.restore()
    }
    if(radar){
      ctx.globalAlpha=.9
      ctx.drawImage(radar,...radarBounds)
    }
    ctx.globalAlpha=1
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((u+x)/2,(v+y)/2-.21*d,u,v)
    ctx.strokeStyle=dark?'#10213cbd':'#fff9e6bc';ctx.lineWidth=4/scale;ctx.stroke()
    ctx.strokeStyle=dark?'#ffd684':'#226052';ctx.lineWidth=1.8/scale;ctx.stroke()
    for(const [cx,cy,size,color] of [[x,y,4,'#226052'],[u,v,6,'#226052'],[X,Y-.42*d*f*(1-f),6,'#d79237']]){
      ctx.beginPath();ctx.arc(cx,cy,size/scale,0,Math.PI*2)
      ctx.fillStyle=color;ctx.fill()
      ctx.strokeStyle='#fffaf1';ctx.lineWidth=2/scale;ctx.stroke()
    }
    ctx.restore()
  }
  return {move,destroy:()=>canvas.remove()}
}
function tour(pool,ordered){
  const route=pool.filter(c=>!c.maintenance)
  if(ordered)return route
  const featured=path.map(slug=>route.find(c=>c.slug===slug)).filter(Boolean)
  return [...featured,...route.filter(c=>!featured.includes(c)).sort((a,b)=>b.lat-a.lat)]
}
export function cinema({room,icon,frame,selectSpot}){
  let renderer,queue=[],label='',raf,token=0,index=0,elapsed=0,angle=0,liveSeconds=24,paused=false,live=false,then=0,seconds=8,shot=0
  let weatherCamera,unwatch,loading,readRadar,keepOrder=false
  const q=sel=>room.querySelector(sel)
  const current=()=>queue[index]
  const findStop=spot=>queue.findIndex(c=>(c.slug||c.id)===(spot?.slug||spot?.id))
  // A radar loop starts over in the first shower, without flying backwards
  // from the last camera and suggesting that the rain reversed direction.
  const prior=()=>keepOrder&&index===0?current():queue[(index+queue.length-1)%queue.length]
  const routeLabel=()=>typeof label==='function'?label(current()):label
  const lens=()=>circuits[angle?angle-1:shot%3]
  const duration=()=>live?(liveSeconds||24):seconds
  const needsFlight=()=>room.open&&(!live||queue.length>1)
  function stopFlight(){
    if(raf!=null)cancelAnimationFrame(raf)
    raf=null
    renderer?.destroy();renderer=null
  }
  async function loadFlight(id){
    // The dialog can close, reopen or shrink to one live feed during either await.
    const needed=()=>id===token&&needsFlight()
    const canvas=q('.world')
    let next
    try{
      const lib=await import('/flight.js?v=10')
      if(!needed())return
      next=await lib.createFlight(canvas,readRadar?radarBounds:null)
    }catch{
      if(!needed())return
      next=fallback(canvas)
    }finally{
      if(id===token)loading=null
    }
    if(!needed()){next.destroy();return}
    renderer=next;then=performance.now();paint();raf=requestAnimationFrame(loop)
  }
  function updateStatus(){
    const status=live?say('現場直播','Live','ライブ'):angles[circuits.indexOf(lens())+1]
    // Short landscape screens hide the route line in the bottom controls.
    q('.statusText').textContent=keepOrder&&routeLabel()&&window.innerHeight<=520?routeLabel():status
  }
  function updateRoute(){
    const c=current(),solo=queue.length===1
    const route=live?c.channel:solo?locationName(c):prior()===c?c.name:prior().name+'  →  '+c.name
    const word=q('.routeWord')
    word.textContent=[routeLabel(),route].filter(Boolean).join(' · ')
    word.title=word.textContent
    updateStatus()
    q('.chapter').textContent=String(index+1).padStart(2,'0')+'  /  '+String(queue.length).padStart(2,'0')
    for(const selector of ['.back','.forward','.hold'])q(selector).disabled=solo
    q('.stay').hidden=q('.meter').hidden=solo
    if(!needsFlight())stopFlight()
    else if(!renderer&&!loading)loading=loadFlight(token)
  }
  function paint(){
    if(!room.open||!queue.length)return
    const t=clamp(elapsed/duration(),0,1)
    if(!live&&renderer){
      const radar=readRadar?.()
      try{renderer.move(prior(),current(),t,lens(),radar)}
      catch{renderer.destroy();renderer=fallback(q('.world'));renderer.move(prior(),current(),t,lens(),radar)}
    }
    q('.meter i').style.transform='scaleX('+t+')'
    q('.countdown').textContent=queue.length===1?'':paused?say('已暫停','Paused','停止中'):Math.ceil(duration()-elapsed)+say(' 秒','s','秒')
  }
  function startLeg(delta,mapOnly=false){
    if(!queue.length||(delta&&queue.length===1))return
    index=(index+delta+queue.length)%queue.length
    if(delta)shot=(shot+1)%3
    const c=current()
    if(weatherCamera!==c){
      unwatch?.()
      const weather=q('.filmWeather')
      weather.hidden=true
      weather.replaceChildren()
      weather.removeAttribute('title')
      weatherCamera=c
      unwatch=watchWeather(c,weather,'film')
    }
    live=false;elapsed=0;then=performance.now()
    room.classList.remove('airing')
    q('.theater').replaceChildren()
    q('.arrive').textContent=c.name
    q('.clue').textContent=locationName(c)
    q('.note').textContent=c.landmark
    q('.storyLink').href='./camera/'+c.slug+'/'
    q('.jump').textContent=say('看直播','Watch live','ライブへ')
    q('.angle').disabled=false
    q('.station').textContent=c.name
    if(queue.length===1&&liveSeconds&&!mapOnly)showStream()
    else{updateRoute();paint()}
  }
  function showStream(){
    if(live||!queue.length)return
    live=true;elapsed=0;then=performance.now()
    room.classList.add('airing')
    q('.jump').textContent=say('回到航線','View route','地図へ')
    q('.angle').disabled=true
    const c=current()
    updateRoute()
    q('.theater').innerHTML='<div class="liveHeading"><span></span><h2></h2></div>'+frame(c,true)+'<div class="liveCaption"><h3></h3><p></p></div>'
    const stream=q('.theater iframe')
    if(stream)stream.title=c.name+say(' YouTube 直播',' on YouTube Live','のライブ映像')
    q('.liveHeading span').textContent=locationName(c)
    q('.liveHeading h2').textContent=c.name
    q('.liveCaption h3').textContent=c.landmark
    q('.liveCaption p').textContent=c.tip
    paint()
  }
  function loop(now){
    if(!needsFlight())return
    const delta=clamp((now-then)/1000,0,.12)
    then=now
    if(!paused&&!document.hidden){
      if(queue.length>1)elapsed+=delta
      if(queue.length>1&&elapsed>=duration()){
        if(!live&&liveSeconds)showStream()
        else startLeg(1)
      }
      paint()
    }
    raf=requestAnimationFrame(loop)
  }
  function pause(){
    if(queue.length<2&&!paused)return
    paused=!paused
    q('.hold').innerHTML=paused?icon('play'):'<span class="pauseMark"></span>'
    q('.hold').title=paused?resumeText:pauseText
    q('.hold').setAttribute('aria-label',q('.hold').title);paint()
  }
  function controls(){
    q('.exit').onclick=()=>room.close()
    q('.hold').onclick=pause
    q('.back').onclick=()=>startLeg(-1)
    q('.forward').onclick=()=>startLeg(1)
    q('.angle').onclick=()=>{
      angle=(angle+1)%4
      q('.angle span').textContent=angles[angle]
      q('.angle').setAttribute('aria-label',angleText+' · '+angles[angle])
      updateStatus();paint()
    }
    q('.jump').onclick=()=>live?startLeg(0,true):showStream()
    q('.stay').onchange=e=>{
      liveSeconds=+e.target.value
      if(live&&!liveSeconds)startLeg(1)
      paint()
    }
    q('.speed').onchange=e=>{
      const n=+e.target.value
      if(!live)elapsed=elapsed/seconds*n
      seconds=n;paint()
    }
    if(!document.fullscreenEnabled)q('.big').hidden=true
    else refreshFullscreen()
    q('.big').onclick=async()=>{
      try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{q('.big').hidden=true}
    }
    room.onkeydown=e=>{
      if(e.target.tagName==='SELECT')return
      if(e.key==='ArrowRight')startLeg(1)
      else if(e.key==='ArrowLeft')startLeg(-1)
      else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();pause()}
    }
  }
  function refreshFullscreen(){
    const button=q('.big')
    if(!button)return
    button.title=document.fullscreenElement?exitFullscreenText:fullscreenText
    button.setAttribute('aria-label',button.title)
  }
  document.addEventListener('fullscreenchange',refreshFullscreen)
  room.addEventListener('close',()=>{
    token++;loading=null;readRadar=null;stopFlight()
    unwatch?.();unwatch=null;weatherCamera=null
    room.replaceChildren()
    if(current())selectSpot(current())
    queue=[]
    const url=new URL(location.href)
    if(url.searchParams.has('film')){
      url.searchParams.delete('film')
      history.replaceState(null,'',url)
    }
  })
  window.addEventListener('resize',()=>{
    if(room.open&&keepOrder)updateStatus()
    if(paused)paint()
  })
  async function start(first,pool,weatherLabel='',ordered=false,getRadar){
    if(room.open)return
    keepOrder=ordered===true
    queue=tour(pool,keepOrder)
    if(!queue.length)return
    token++
    readRadar=getRadar
    label=weatherLabel
    angle=0;liveSeconds=24;seconds=8;paused=false;shot=0
    index=Math.max(0,findStop(first))
    room.setAttribute('aria-label',say('電影模式','Cinema mode','シネマツアー'))
    room.innerHTML=`
      <div class="world" aria-hidden="true"></div><div class="scrim"></div>
      <div class="filmHead">
        <a class="filmLogo" href="./" aria-label="${say('島嶼此刻，回首頁','Taiwan View home','Taiwan View ホームへ')}"><img src="/assets/crest.svg" alt=""><span>${say('島嶼此刻','Taiwan View','Taiwan View')}</span></a>
        <span class="statusText"></span>
        <div class="filmWeather" hidden></div>
        <button class="angle" title="${angleText}" aria-label="${angleText} · ${angles[0]}">${icon('video')}<span>${angles[0]}</span></button>
        <select class="speed" aria-label="${say('運鏡速度','Camera speed','カメラの移動速度')}">
          <option value="8">${say('標準運鏡','Normal','標準')}</option>
          <option value="14">${say('慢速運鏡','Slow','ゆっくり')}</option>
          <option value="5">${say('快速運鏡','Fast','速め')}</option>
        </select>
        <button class="big" aria-label="${fullscreenText}">${icon('maximize')}</button>
        <button class="exit" aria-label="${say('退出電影模式','Exit cinema mode','シネマツアーを終了')}">${icon('x')}</button>
      </div>
      <div class="locationTitle">
        <span class="clue"></span><h2 class="arrive"></h2><p class="note"></p>
      </div>
      <div class="theater"></div>
      <div class="console">
        <div class="meter"><i></i></div>
        <div class="filmBtns">
          <button class="back" aria-label="${say('上一站','Previous stop','前のスポット')}">${icon('skip-back')}</button>
          <button class="hold" title="${pauseText}" aria-label="${pauseText}"><span class="pauseMark"></span></button>
          <button class="forward" aria-label="${say('下一站','Next stop','次のスポット')}">${icon('skip-forward')}</button>
        </div>
        <div class="filmCopy"><b class="station"></b><span class="routeWord"></span></div>
        <span class="chapter"></span><span class="countdown"></span>
        <a class="storyLink">${say('景點故事','Read story','旅の読み物')}${icon('arrow-right')}</a>
        <select class="stay" aria-label="${say('直播停留時間','Time at each live view','ライブ映像の表示時間')}">
          <option value="24">${say('直播 24 秒','Live 24s','ライブ 24秒')}</option>
          <option value="60">${say('直播 1 分鐘','Live 1 min','ライブ 1分')}</option>
          <option value="180">${say('直播 3 分鐘','Live 3 min','ライブ 3分')}</option>
          <option value="0">${say('只看地圖','Map only','地図のみ')}</option>
        </select>
        <button class="jump"></button>
      </div>`
    room.showModal()
    controls();startLeg(0)
    return loading
  }
  start.updatePool=(pool,weatherLabel=label)=>{
    if(!room.open)return
    const before=current(),wasSolo=queue.length===1
    label=weatherLabel
    queue=tour(pool,keepOrder)
    if(!queue.length){room.close();return}
    const match=findStop(before),solo=queue.length===1
    index=Math.max(0,match)
    if(solo&&paused)pause()
    if(match<0){startLeg(0);return}
    if(!wasSolo&&solo&&!live&&liveSeconds){showStream();return}
    if(wasSolo!==solo){elapsed=0;then=performance.now()}
    updateRoute()
    paint()
  }
  return start
}
