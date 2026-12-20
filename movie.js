const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const circuits=['fly','orbit','wide']
const angles=['自動鏡位','跟飛','環繞','俯瞰']
const path=['xiangshan','jiufen','waiao-beach','shitiping','sanxiantai','duoliang-station','sail-rock-beach','shoushan-love-lookout','anping-sunset-platform','ogasawara-lookout','ita-thao-pier','wuling-pass','shihmen-reservoir','tamsui-wharf']
const pair=c=>[(c.lng+180)*1024/360-853,(1-Math.asinh(Math.tan(c.lat*Math.PI/180))/Math.PI)*512-437]
function fallback(div){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),tiles=new Image(),tw=new Image()
  tiles.src='assets/ocean.webp';tw.src='assets/sunrise.webp'
  div.append(canvas)
  const move=(a,b,t,mode)=>{
    const w=div.clientWidth,h=div.clientHeight
    if(!w||!h)return
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const [x,y]=pair(a), [u,v]=pair(b),d=Math.hypot(x-u,y-v)
    const f=t*t*(3-2*t),s=Math.sin(Math.PI*f)
    const scale=Math.min(w/6,h/8)*(mode==='wide'?.7:2.6/(1+s*d*.26))
    const X=x+(u-x)*f,Y=y+(v-y)*f
    ctx.save();ctx.fillStyle='#11588b';ctx.fillRect(0,0,w,h)
    ctx.translate(w/2,h/2);ctx.rotate((f-.5)*(mode==='orbit'?1.48:.32));ctx.scale(scale,scale);ctx.translate(-X,-Y)
    if(tiles.naturalWidth)ctx.drawImage(tiles,-17,-5,40,28)
    if(tw.naturalWidth)ctx.drawImage(tw,0,0,7,12)
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((u+x)/2,(v+y)/2-.21*d,u,v)
    ctx.strokeStyle='#aaffff';ctx.lineWidth=2/scale;ctx.shadowColor='#67fafa';ctx.shadowBlur=10;ctx.stroke()
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(X,Y-.42*d*f*(1-f),6/scale,0,Math.PI*2);ctx.fill()
    for(const size of [13,22]){ctx.beginPath();ctx.arc(u,v,size/scale,0,Math.PI*2);ctx.lineWidth=1/scale;ctx.stroke()}
    ctx.restore()
  }
  return {move,destroy:()=>canvas.remove()}
}
export function cinema({room,cams,icon,frame,selectSpot}){
  let renderer,queue,raf,token=0,index=0,elapsed=0,angle=0,liveSeconds=24,paused=false,live=false,then=0,seconds=8,shot=0
  const q=sel=>room.querySelector(sel)
  const current=()=>queue[index]
  const prior=()=>queue[(index+queue.length-1)%queue.length]
  const lens=()=>circuits[angle?angle-1:shot%3]
  const duration=()=>live?(liveSeconds||24):seconds
  function paint(){
    if(!room.open)return
    const t=clamp(elapsed/duration(),0,1)
    if(!live&&renderer){
      try{renderer.move(prior(),current(),t,lens())}
      catch{renderer.destroy();renderer=fallback(q('.world'));renderer.move(prior(),current(),t,lens())}
    }
    q('.meter i').style.transform='scaleX('+t+')'
    q('.countdown').textContent=paused?'已暫停':Math.ceil(duration()-elapsed)+' s'
  }
  function startLeg(delta){
    index=(index+delta+queue.length)%queue.length
    if(delta)shot=(shot+1)%3
    const c=current()
    live=false;elapsed=0;then=performance.now()
    room.classList.remove('airing')
    q('.theater').replaceChildren()
    q('.arrive').textContent=c.name
    q('.clue').textContent=c.city+' · '+c.district+'　 '+c.lat.toFixed(3)+'° N　'+c.lng.toFixed(3)+'° E'
    q('.routeWord').textContent=prior().name+'　→　'+c.name
    q('.chapter').textContent=String(index+1).padStart(2,'0')+'  /  '+String(queue.length).padStart(2,'0')
    q('.note').textContent=c.landmark
    q('.storyLink').href='./camera/'+c.slug+'/'
    q('.jump').textContent='看直播'
    q('.statusText').textContent=angles[circuits.indexOf(lens())+1]
    q('.angle').disabled=false
    q('.station').textContent=c.name
    if(renderer)paint()
  }
  function showStream(){
    live=true;elapsed=0;then=performance.now()
    room.classList.add('airing')
    q('.jump').textContent='回到航線'
    q('.statusText').textContent='LIVE'
    q('.angle').disabled=true
    const c=current()
    q('.routeWord').textContent=c.channel
    q('.theater').innerHTML='<div class="liveHeading"><span></span><h2></h2></div>'+frame(c,true)+'<div class="liveCaption"><h3></h3><p></p></div>'
    q('.liveHeading span').textContent=c.city+' · '+c.district
    q('.liveHeading h2').textContent=c.name
    q('.liveCaption h3').textContent=c.landmark
    q('.liveCaption p').textContent=c.tip
    paint()
  }
  function loop(now){
    if(!room.open)return
    const delta=clamp((now-then)/1000,0,.12)
    then=now
    if(!paused&&!document.hidden){
      elapsed+=delta
      if(elapsed>=duration()){
        if(!live&&liveSeconds)showStream()
        else startLeg(1)
      }
      paint()
    }
    raf=requestAnimationFrame(loop)
  }
  function pause(){
    paused=!paused
    q('.hold').innerHTML=paused?icon('play'):'<span class="pauseMark"></span>'
    q('.hold').title=paused?'繼續巡遊':'暫停巡遊'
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
      q('.statusText').textContent=angles[circuits.indexOf(lens())+1];paint()
    }
    q('.jump').onclick=()=>live?startLeg(0):showStream()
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
  room.addEventListener('close',()=>{
    token++;cancelAnimationFrame(raf)
    renderer?.destroy();renderer=null
    room.replaceChildren()
    if(queue)selectSpot(current())
    const url=new URL(location.href)
    if(url.searchParams.has('film')){
      url.searchParams.delete('film')
      history.replaceState(null,'',url)
    }
  })
  window.addEventListener('resize',()=>{if(paused)paint()})
  async function start(first,pool){
    if(room.open||!first)return
    const id=++token
    angle=0;liveSeconds=24;seconds=8;paused=false;shot=0
    const available=pool.filter(c=>!c.maintenance)
    const route=available.length>1?available:cams.filter(c=>!c.maintenance)
    if(!route.length)return
    const featured=path.map(k=>route.find(c=>c.slug===k)).filter(Boolean)
    queue=[...featured,...route.filter(c=>!featured.includes(c)).sort((a,b)=>b.lat-a.lat)]
    index=Math.max(0,queue.indexOf(first))
    room.innerHTML='<div class="world"></div><div class="scrim"></div><div class="filmHead"><div class="filmLogo"><img src="assets/mark.svg" alt="">TAIWAN VIEW</div><span class="statusText"></span><button class="angle">'+icon('video')+'<span>自動鏡位</span></button><select class="speed" aria-label="運鏡速度"><option value="8">標準運鏡</option><option value="14">慢速運鏡</option><option value="5">快速運鏡</option></select><button class="big" aria-label="全螢幕">'+icon('maximize')+'</button><button class="exit" aria-label="退出電影模式">'+icon('x')+'</button></div><div class="locationTitle"><span class="clue"></span><h2 class="arrive"></h2><p class="note"></p></div><div class="theater"></div><div class="console"><div class="meter"><i></i></div><div class="filmBtns"><button class="back" aria-label="上一站">'+icon('skip-back')+'</button><button class="hold" title="暫停巡遊" aria-label="暫停巡遊"><span class="pauseMark"></span></button><button class="forward" aria-label="下一站">'+icon('skip-forward')+'</button></div><div class="filmCopy"><b class="station"></b><span class="routeWord"></span></div><span class="chapter"></span><span class="countdown"></span><a class="storyLink">景點故事</a><select class="stay" aria-label="直播停留時間"><option value="24">直播 24 秒</option><option value="60">直播 1 分鐘</option><option value="180">直播 3 分鐘</option><option value="0">只看地圖</option></select><button class="jump"></button></div>'
    room.showModal()
    controls();startLeg(0)
    const canvas=q('.world')
    let next
    try{const lib=await import('./flight.js?v=4');next=await lib.createFlight(canvas)}
    catch{next=fallback(canvas)}
    if(id!==token||!room.open){next.destroy();return}
    renderer=next;then=performance.now();paint();raf=requestAnimationFrame(loop)
  }
  return start
}
