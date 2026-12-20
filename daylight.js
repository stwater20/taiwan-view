import {taiwanSky} from './solar.js?v=7'

// Keep a single object so a tour already in progress follows the same sky.
export const light=taiwanSky()
const periods=['dawn','day','dusk','night']
const requested=new URLSearchParams(location.search).get('sky')
let mode=periods.includes(requested)?requested:'auto'
const root=document.documentElement

function paint(values){
  for(const key of periods){
    light[key]=values[key]
    root.style.setProperty('--'+key,light[key].toFixed(5))
  }
  root.dataset.period=periods.reduce((a,b)=>light[b]>light[a]?b:a)
}

function syncLinks(){
  for(const a of document.querySelectorAll('.language')){
    const url=new URL(a.href)
    if(mode==='auto')url.searchParams.delete('sky')
    else url.searchParams.set('sky',mode)
    a.href=url.href
  }
}

export function initDaylight(){
  const box=document.getElementById('sky')
  const toggle=document.getElementById('skyToggle')
  const panel=document.getElementById('skyMenu')
  const choices=[...box.querySelectorAll('[data-sky-mode]')]
  const title=toggle.title
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let frame,timer

  function sync(animate=false){
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    const current=taiwanSky()
    const auto=mode==='auto'
    const period=auto?current.period:mode
    const target=auto?current:Object.fromEntries(periods.map(key=>[key,+(key===mode)]))
    for(const b of choices)b.setAttribute('aria-pressed',b.dataset.skyMode===mode)
    const name=choices.find(b=>b.dataset.skyMode===period).textContent.trim()
    const clock=auto?current.clock:box.dataset.preview
    box.querySelector('time').textContent=clock
    box.querySelector('time').hidden=!auto
    box.querySelector('.skyLead').textContent=auto?box.dataset.taiwan:clock
    box.querySelector('.skyName').textContent=name
    box.querySelector('.skyIcon use').setAttribute('href','/assets/icons.svg#'+(period==='night'?'moon':period==='day'?'sun':'sun-medium'))
    toggle.setAttribute('aria-label',title+' · '+clock+' · '+name)
    panel.querySelector('.sunrise').textContent=current.sunrise
    panel.querySelector('.sunset').textContent=current.sunset
    Object.assign(light,{period,clock:current.clock,sunrise:current.sunrise,sunset:current.sunset})
    if(animate&&!document.hidden&&!reduced.matches){
      const from={...light}, start=performance.now()
      let last=-100
      function step(now){
        const v=Math.max(0,Math.min(1,(now-start)/1250))
        if(v>=1){paint(target);return}
        if(now-last>30){
          const k=v*v*(3-2*v)
          paint(Object.fromEntries(periods.map(key=>[key,from[key]+(target[key]-from[key])*k])))
          last=now
        }
        frame=requestAnimationFrame(step)
      }
      frame=requestAnimationFrame(step)
    }else paint(target)
    if(!document.hidden){
      const interval=auto&&target[period]<1?15000:60000
      const next=interval-Date.now()%interval+30
      timer=setTimeout(()=>sync(),animate&&next<1300?1300:next)
    }
  }
  function show(open){
    panel.hidden=!open
    toggle.setAttribute('aria-expanded',open)
  }
  toggle.onclick=()=>show(panel.hidden)
  for(const b of choices)b.onclick=()=>{
    mode=b.dataset.skyMode
    const url=new URL(location.href)
    if(mode==='auto')url.searchParams.delete('sky')
    else url.searchParams.set('sky',mode)
    history.replaceState(history.state,'',url)
    syncLinks()
    sync(true)
    show(false)
    toggle.focus({preventScroll:true})
  }
  document.addEventListener('pointerdown',e=>{if(!box.contains(e.target))show(false)})
  box.addEventListener('focusout',e=>{if(e.relatedTarget&&!box.contains(e.relatedTarget))show(false)})
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||panel.hidden)return
    e.stopImmediatePropagation()
    show(false)
    toggle.focus()
  },true)
  document.addEventListener('visibilitychange',()=>sync())
  window.addEventListener('pageshow',()=>sync())
  syncLinks()
  sync()
  box.hidden=false
}
