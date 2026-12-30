// A short train of elliptical waves with broken highlights. Only moving
// water requests animation frames. The canvas never captures map gestures.
const tau=Math.PI*2
function ring(ctx,p,t,gold,night){
  const r=2+p.radius*(1-(1-t)**2)
  const alpha=(1-t)**1.2
  const h=r*p.squash
  const line=(x,y,a,b,width,color,opacity,start=0,end=tau)=>{
    ctx.globalAlpha=alpha*opacity
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.beginPath()
    ctx.ellipse(x,y,a,b,0,start,end)
    ctx.stroke()
  }
  const ink=night?'#6bd8ed':'#236f80', light=gold?'#ffe3a3':'#fffdee'
  const x=p.x+t*p.dx,y=p.y+1.5*t
  line(x,y+1,r,h,2.6,ink,.43)
  line(x,y,r,h,1.25,light,.9)
  const angle=p.seed+.53*t
  for(let i=0;i<3;i++){
    const a=angle+i*tau/3
    line(x,y,r+1,h+1,1.8,'#ffffff',.98,a,a+.68)
    if(t>.11)line(x,y,r*.68,h*.69,1.3,light,.81,a-.52,a+.76)
  }
  if(t<.58){
    line(x,y,r*.39,h*.4,1.2,ink,.64)
    line(x,y-1,r*.39,h*.4,1.1,light,.93)
  }
  if(p.radius>32){
    ctx.fillStyle=light
    for(let i=0;i<6;i++){
      const a=p.seed+i*2.4,d=r*(.7+.09*i)
      ctx.globalAlpha=alpha*Math.abs(Math.sin(13*t+i))
      ctx.beginPath()
      ctx.ellipse(x+Math.cos(a)*d,y+Math.sin(a)*d*p.squash,1.9,1,0,0,tau)
      ctx.fill()
    }
  }
}

// paintLand draws opaque pixels over dry ground in CSS pixels. Reuse the
// same mask for pointer hit testing and for clipping expanding waves.
export function installWater(input,host,paintLand,{small=false}={}){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const canvas=document.createElement('canvas'),mask=document.createElement('canvas')
  canvas.className='seaRipples'
  canvas.setAttribute('aria-hidden','true')
  const ctx=canvas.getContext('2d'),land=mask.getContext('2d',{willReadFrequently:true})
  const sky=host.closest('.almanac')||document.documentElement
  const entries=[]
  let raf=0,last=null,valid=false,lastWidth=0,lastHeight=0
  function reset(){
    valid=false
    last=null
    entries.length=0
    cancelAnimationFrame(raf)
    raf=0
    ctx?.clearRect(0,0,lastWidth,lastHeight)
  }
  function prepare(bounds){
    const w=Math.round(bounds.width),h=Math.round(bounds.height)
    if(!ctx||!land||!w||!h)return false
    if(valid&&canvas.parentNode===host&&w===lastWidth&&h===lastHeight)return true
    if(w!==lastWidth||h!==lastHeight){
      const scale=Math.min(window.devicePixelRatio||1,2,Math.sqrt(3500000/(w*h)))
      canvas.width=Math.ceil(w*scale)
      canvas.height=Math.ceil(h*scale)
      ctx.setTransform(scale,0,0,scale,0,0)
      ctx.lineCap='round'
      mask.width=lastWidth=w
      mask.height=lastHeight=h
    }
    land.clearRect(0,0,w,h)
    land.save()
    valid=paintLand(land,bounds)!==false
    land.restore()
    if(valid&&canvas.parentNode!==host)host.prepend(canvas)
    return valid
  }
  function paint(now){
    raf=0
    if(!canvas.isConnected||host.hidden||reduce.matches||document.hidden){reset();return}
    ctx.clearRect(0,0,lastWidth,lastHeight)
    const period=sky.dataset.period
    for(let i=entries.length-1;i>=0;i--){
      const entry=entries[i],t=Math.max(0,(now-entry.start)/entry.life)
      if(t>=1){entries.splice(i,1);continue}
      ring(ctx,entry,t,period==='dusk'||period==='dawn',period==='night')
    }
    ctx.globalAlpha=1
    if(!entries.length)return
    // A trail occupies only a small part of a desktop map. Composite the
    // shoreline in that patch rather than resampling the whole island.
    const left=Math.max(0,Math.floor(Math.min(...entries.map(p=>p.x-p.radius*1.3-12))))
    const top=Math.max(0,Math.floor(Math.min(...entries.map(p=>p.y-p.radius*.55-6))))
    const w=Math.ceil(Math.max(...entries.map(p=>p.x+p.radius*1.3+12)))-left
    const h=Math.ceil(Math.max(...entries.map(p=>p.y+p.radius*.55+6)))-top
    ctx.globalCompositeOperation='destination-out'
    ctx.drawImage(mask,left,top,w,h,left,top,w,h)
    ctx.globalCompositeOperation='source-over'
    raf=requestAnimationFrame(paint)
  }
  function splash(clientX,clientY,strength=1,dx=0){
    if(reduce.matches||document.hidden||host.hidden||!host.isConnected)return false
    const bounds=host.getBoundingClientRect()
    const x=clientX-bounds.left,y=clientY-bounds.top
    if(x<0||x>=bounds.width||y<0||y>=bounds.height||!prepare(bounds))return false
    if(land.getImageData(Math.floor(x),Math.floor(y),1,1).data[3]>95)return false
    const radius=(small?23:Math.min(49,Math.max(33,bounds.width*.054)))*strength
    entries.push({x,y,dx,radius,squash:small?.25:.39,seed:Math.random()*tau,start:performance.now(),life:520+strength*545})
    if(entries.length>21)entries.shift()
    if(!raf)raf=requestAnimationFrame(paint)
    return true
  }
  function ripple(e){
    if(!e.isPrimary||host.hidden||reduce.matches||e.target.closest('button:not(.skyScene),a,input,select'))return
    const down=e.type==='pointerdown'
    if(down&&e.button!==0||!down&&e.pointerType==='mouse'&&e.buttons)return
    const {clientX:x,clientY:y}=e
    const now=performance.now()
    if(!down&&last&&(now-last.time<63||Math.hypot(x-last.x,y-last.y)<(small?9:18)))return
    const dx=!down&&last?Math.max(-5,Math.min(5,(x-last.x)*.1)):0
    last={x,y,time:now}
    splash(x,y,down?1.35:.84,dx)
  }
  const options={passive:true}
  input.addEventListener('pointermove',ripple,options)
  input.addEventListener('pointerdown',ripple,options)
  document.addEventListener('visibilitychange',reset)
  function destroy(){
    reset()
    input.removeEventListener('pointermove',ripple)
    input.removeEventListener('pointerdown',ripple)
    document.removeEventListener('visibilitychange',reset)
    canvas.remove()
  }
  return {reset,splash,destroy}
}

export function printWater(scene,button){
  if(scene==='highlands')return
  const path=scene==='river'
    ?'M0 141H600V122L528 141L459 166L341 190H226L173 177Q67 136 0 154Z'
    :'M0 123H120V110H425L390 125L370 148L315 176H0Z'
  const area=new Path2D(path)
  return installWater(button,button,(ctx,bounds)=>{
    ctx.scale(bounds.width/600,bounds.height/190)
    ctx.fillRect(0,0,600,190)
    ctx.globalCompositeOperation='destination-out'
    ctx.fill(area)
  },{small:true})
}
