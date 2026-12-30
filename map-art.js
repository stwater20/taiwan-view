// Selecting a place hides the overview immediately. Let the drawing finish
// its gesture above the map, without delaying the preview or blocking input.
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

export function installMapArt({pick}) {
  // The gallery replaces its children as the viewport or page changes.
  const layer = document.getElementById('viewLayer')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let press
  layer.addEventListener('pointerdown', e => {
    press = e.target.closest('[data-map-art]') ? {x:e.clientX, y:e.clientY} : null
  }, {passive:true})
  layer.addEventListener('pointermove', e => {
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) press.moved = true
  }, {passive:true})
  layer.addEventListener('pointercancel', () => { press = null })
  layer.addEventListener('click', e => {
    const button = e.target.closest('[data-map-art]')
    if (!button || layer.hidden || (e.detail && press?.moved)) return
    if (!reduce.matches) farewell(button, layer)
    if (pick(button.dataset.mapArt) && !e.detail) {
      document.querySelector('#feature .featurePhoto')?.focus({preventScroll:true})
    }
  })
}
