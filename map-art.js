import {spout} from './sea-art.js?v=20'

// The compass picks a place immediately. Finish its spin above the map.
function farewell(button, layer) {
  const art = button.querySelector('svg')
  const rect = art.getBoundingClientRect()
  const map = layer.parentElement.getBoundingClientRect()
  const echo = document.createElement('div')
  echo.setAttribute('aria-hidden', 'true')
  echo.className = 'map-art-echo'
  echo.dataset.depart = button.dataset.mapArt
  Object.assign(echo.style, {
    left: rect.left - map.left + 'px', top: rect.top - map.top + 'px',
    width: rect.width + 'px', height: rect.height + 'px'
  })
  echo.append(art.cloneNode(true))
  layer.after(echo)
  setTimeout(() => echo.remove(), 950)
}

export function artChoices(kind,cameras,current){
  const pool=cameras.filter(c=>{
    if(c.offline||c.maintenance)return false
    const county=c.cityZh||c.city
    if(kind==='islands')return ['澎湖縣','金門縣','連江縣'].includes(county)||['liuqiu-wanghai-pavilion','green-island-fanchuanbi'].includes(c.slug)
    if(kind==='east')return ['宜蘭縣','花蓮縣','臺東縣'].includes(county)&&((c.categoryZh||c.category)==='海岸'||c.slug==='duoliang-station')
    return kind==='all'
  })
  return pool.length>1?pool.filter(c=>c!==current):pool
}

export function installMapArt({pick,splash}) {
  // The gallery replaces its children as the viewport or page changes.
  const layer = document.getElementById('viewLayer')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let press,hideLink
  layer.addEventListener('pointerdown', e => {
    press = e.target.closest('[data-map-art],[data-explore]') ? {x:e.clientX, y:e.clientY} : null
  }, {passive:true})
  layer.addEventListener('pointermove', e => {
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) press.moved = true
  }, {passive:true})
  layer.addEventListener('pointercancel', () => { press = null })
  layer.addEventListener('click', e => {
    const button = e.target.closest('[data-map-art],[data-explore]')
    if (!button || layer.hidden || (e.detail && press?.moved)) return
    const compact=button.closest('.compactSea')
    if(compact&&!button.dataset.explore){
      clearTimeout(hideLink)
      layer.querySelector('.played')?.classList.remove('played')
      compact.classList.add('played')
      hideLink=setTimeout(()=>compact.classList.remove('played'),6300)
    }
    if(button.dataset.mapArt==='east'){
      spout(button.querySelector('.tv-whale'),splash)
      return
    }
    if(button.dataset.mapArt==='islands'){
      sail(button,layer,splash,reduce)
      return
    }
    if (button.dataset.explore==='all'&&!reduce.matches) farewell(button,layer)
    if (pick(button.dataset.explore) && !e.detail) {
      document.querySelector('#feature .featurePhoto')?.focus({preventScroll:true})
    }
  })
}

// Cross the open stretch of the strait, recede into mist, then arrive from
// the west. The boat and its click area move together. Its place link stays put.
export function crossing(t){
  const p=Math.min(1,Math.max(0,t))
  if(p<.54){
    const f=p/.54
    return {x:f*f, y:-Math.sin(f*Math.PI*.5), scale:1-.59*f*f, alpha:Math.min(1,(1-f)*4.2)}
  }
  const f=(p-.54)/.46
  return {x:-.78*(1-f)**2, y:.35*(1-f), scale:.8+.2*f, alpha:Math.min(1,f*4.5)}
}

function sail(button,layer,splash,reduce){
  if(button.hasAttribute('aria-disabled'))return
  button.setAttribute('aria-disabled','true')
  const rect=button.getBoundingClientRect()
  const {left}=layer.getBoundingClientRect()
  const span=Math.min(rect.width*1.68,(rect.left+rect.width/2-left)*.79)
  const start=performance.now()
  let lastWake=-160
  function restore(){
    button.removeAttribute('aria-disabled')
    button.style.removeProperty('transform')
    button.style.removeProperty('opacity')
    button.style.removeProperty('--wake-alpha')
  }
  function draw(now){
    const t=(now-start)/4800
    if(t>=1||layer.hidden||!button.isConnected||document.hidden||reduce.matches){restore();return}
    const {x,y,scale,alpha}=crossing(t)
    const dx=x*span,dy=y*rect.width*.25
    button.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(${scale})`
    button.style.opacity=alpha
    button.style.setProperty('--wake-alpha',Math.min(1,Math.abs(x)*5)*alpha)
    if(now-lastWake>134&&alpha>.52&&Math.abs(x)>.045){
      const b=button.getBoundingClientRect()
      splash(b.left+b.width*.21,b.top+b.height*.73,.43*scale,-7)
      lastWake=now
    }
    requestAnimationFrame(draw)
  }
  if(reduce.matches){
    button.style.setProperty('--wake-alpha','1')
    setTimeout(restore,700)
  }else draw(start)
}

// The river ferry and the train already have their own printed routes.
// Temporarily change speed while keeping the live CSS animation's position.
export function installCrossing(horizon,surface){
  const ferry=horizon.dataset.scene==='river'
  const ride=horizon.querySelector(ferry?'.rFerry':'.hl-engine')
  const track=document.createElement('div')
  const button=document.createElement('button')
  const label=(ferry?['讓渡輪加速','Speed up the ferry','渡し船を加速させる']:
    ['讓火車加速過橋','Send the train across the bridge','列車で鉄橋を渡る'])[{en:1,ja:2}[document.documentElement.lang]??0]
  button.type='button'
  button.title=label
  button.setAttribute('aria-label',label)
  track.className='printTrack'
  track.append(button)
  horizon.querySelector('.skyScene').after(track)
  let stop,wake
  function coast(){
    clearInterval(wake)
    clearTimeout(stop)
    track.classList.remove('riding')
    for(const el of [track,ride])for(const motion of el.getAnimations())motion.updatePlaybackRate(1)
  }
  button.onclick=()=>{
    coast()
    track.classList.add('riding')
    for(const el of [track,ride])for(const motion of el.getAnimations())motion.updatePlaybackRate(ferry?9:5)
    if(ferry)wake=setInterval(()=>{
      const rect=button.getBoundingClientRect()
      surface.splash(rect.left+rect.width/2,rect.top+rect.height*.68,.52)
    },160)
    stop=setTimeout(coast,2600)
  }
  return ()=>{coast();track.remove()}
}
