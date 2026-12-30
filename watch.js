import { installWater } from './water.js?v=1'
import { taiwanSky } from './solar.js?v=12'
import { observeStations } from './station-data.js?v=11'

const lang = document.documentElement.lang
const tr = (zh, en, ja) => lang === 'en' ? en : lang === 'ja' ? ja : zh

// A small, decorative view of the landscape. These silhouettes illustrate
// the area, not the direction, weather or visibility of the video itself.
const relief = `
  <path fill="var(--mist)" d="M0 96L23 87L60 91L76 86L108 91L136 85L150 86L178 78L187 79L200 75L209 76L224 72L250 83L278 75L289 76L317 63L328 65L346 53L360 56V130H0Z"/>
  <path fill="var(--ridge)" d="M0 102L47 94L76 95L121 88L156 92L190 87L220 91L245 82L254 83L297 72L313 74L329 68L360 73V130H0Z"/>`

const forest = `
  <path fill="var(--slope)" d="M0 89L21 90L28 95L64 99L97 105L147 107L184 115L230 98L273 96L314 80L339 83L360 74V130H0Z"/>
  <path fill="var(--pine)" d="M0 104L32 107L58 114L105 112L148 118L185 110L226 109L251 105L272 110L312 97L332 101L360 97V130H0Z"/>
  <path id="fir" fill="var(--pine)" d="M0 0L-4 13L-2 12L-6 21L-3 20L-9 31L-1 29V38H1V29L8 31L3 20L6 21L2 12L4 13Z" transform="translate(315 69)"/>
  <use href="#fir" transform="translate(60 19) scale(.76)"/><use href="#fir" transform="translate(220 74) scale(.41)"/>
  <use href="#fir" transform="translate(-369 -9) scale(1.25)"/><use href="#fir" transform="translate(-213 44) scale(.8)"/>`

const water = `
  <path fill="var(--water)" d="M0 95H360V130H0Z"/>
  <path fill="none" stroke="var(--light)" opacity=".76" stroke-linecap="round"
    d="M201 99h23m4 0h2m-39 3h27m8 0h16m-36 4h20m-9 4h35m-60 5h49m9 0h6M0 99h43m6 0h9m71 8h26m6 0h9m123-5h12m17 5h38"/>
  <g class="sail"><path fill="var(--light)" d="M271 82L259 104H271ZM273 87V104H282Z"/>
    <path fill="var(--pine)" d="M256 105H284L279 109H260Z"/><path stroke="var(--mist)" d="M268 112H293"/></g>
  <path fill="var(--pine)" d="M0 118Q40 113 82 120T152 127V130H0Z"/>`

const street = `
  <path fill="var(--slope)" d="M0 96H15V88H32V103H43V97H71V102H88V89H101V104H130V95H156V91H179V100H192V92H201V86H219V93H234V82H248V89H267V80H282V87H314V88H327V73H342V92H360V130H0Z"/>
  <path fill="var(--pine)" d="M0 113H38V103H60V111H112V103H147V115H201V104H228V108H250V97H266V110H280V94H300V107H314V98H354V109H360V130H0Z"/>
  <path class="lit" stroke="#ffcf7d" stroke-width="3" stroke-dasharray="3 4 3 11" d="M22 94h8m12 19h15m33-18h8m17 15h30m40 9h62m7-14h11m22 0h8m37-21h6m-17 21h29"/>`

const scenes = {
  ridge: forest,
  shore: water,
  lake: water + '<path fill="var(--slope)" d="M0 89Q20 93 53 94L145 104H0ZM360 70L321 85L289 97H360Z"/>',
  city: street + '<path fill="var(--pine)" d="M303 105V66H306V58H309V45H310V58H313V66H316V105Z"/><path class="lit" stroke="#ffd989" stroke-width="2" stroke-dasharray="3 3" d="M306 75H314M306 80H314M306 85H314"/>',
  town: street + '<path fill="var(--pine)" d="M233 109V82L250 71L267 82V109ZM277 110V81L297 65L317 81V110Z"/><path fill="#bc6948" d="M226 84L249 67L275 84H258L248 76L238 84ZM270 82L297 60L323 82H307L297 70L283 82Z"/>',
}

function landscape(kind) {
  return `<svg viewBox="0 0 360 130" width="360" height="130" preserveAspectRatio="none">
    <g class="lit" fill="#ffe6a9"><circle cx="26" cy="13" r="1.4"/><circle cx="170" cy="28" r="1.6"/><circle cx="216" cy="16" r="1"/>
      <circle cx="286" cy="37" r="1.8"/><circle cx="310" cy="18" r="1.25"/><circle cx="347" cy="29" r=".9"/><circle cx="135" cy="57" r="1.1"/>
    </g>
    <g class="sun-disc" transform="translate(245 42)" fill="var(--sun)">
      <circle r="30" opacity=".2"/><circle r="24" opacity=".35"/><circle r="18"/>
    </g>
    <path class="high-cloud" fill="var(--light)" d="M154 51Q165 46 178 48Q187 39 199 44Q211 44 217 51ZM255 63Q263 60 274 61Q294 51 300 58Q312 57 319 63Z"/>
    ${relief}${scenes[kind] || forest}
    <path class="precipitation" stroke="#fff" d="M130 4l-4 9M143 61l-3 7M167 45l-4 9M178 82l-3 7M202 24l-4 9M208 66l-3 7M230 47l-4 9M242 5l-3 7M260 61l-4 9M280 24l-3 7M300 60l-4 9M323 28l-3 7M346 54l-4 9"/>
  </svg>`
}

const panel = document.querySelector('.almanac')
const camera = document.getElementById('guideWeather').dataset
const [clock, rise, set] = panel.querySelectorAll('time')
panel.querySelector('.sky-art').innerHTML = landscape(panel.dataset.scene)
const sky = panel.querySelector('.local-sky')
// The launch button is exactly the size of the boat's patch of water.
// Its SVG uses the same scale as the scene, including on narrow screens.
function sailing(scene) {
  const launch = document.createElement('button')
  launch.type = 'button'
  launch.className = 'sail-button'
  launch.title = tr('讓小船出航', 'Send the sailboat out', '帆船を出航させる')
  launch.setAttribute('aria-label', launch.title)
  launch.innerHTML = '<svg viewBox="248 74 44 44" preserveAspectRatio="none" aria-hidden="true"></svg>'
  launch.querySelector('svg').append(sky.querySelector('.sail'))
  sky.append(launch)

  const bank = new Path2D('M0 118Q40 113 82 120T152 127V130H0Z')
  const hills = new Path2D('M0 89Q20 93 53 94L145 104H0ZM360 70L321 85L289 97H360Z')
  const waves = installWater(sky, sky, (ctx, bounds) => {
    ctx.scale(bounds.width / 360, bounds.height / 130)
    ctx.fillRect(0, 0, 360, 95)
    ctx.fill(bank)
    if (scene === 'lake') ctx.fill(hills)
  }, { small: true })

  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let wake, returnTimer
  function dock() {
    clearInterval(wake)
    clearTimeout(returnTimer)
    launch.classList.remove('underway')
  }
  function trail() {
    const box = launch.getBoundingClientRect()
    waves.splash(box.left + box.width * .5, box.top + box.height * .84, .55)
  }
  launch.addEventListener('click', () => {
    if (launch.classList.contains('underway')) return
    launch.classList.add('underway')
    if (!reduce.matches) {
      trail()
      wake = setInterval(trail, 245)
    }
    // Reduced motion uses a brief change of sail color instead of a trip.
    returnTimer = setTimeout(dock, reduce.matches ? 1100 : 6500)
  })
  launch.addEventListener('animationend', event => {
    if (event.animationName === 'watch-crossing') dock()
  })
  reduce.addEventListener?.('change', dock)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) dock()
  })
  window.addEventListener('pagehide', dock)
}
const byWater = panel.dataset.scene === 'lake' || panel.dataset.scene === 'shore'
if (byWater) sailing(panel.dataset.scene)

const clockLabel = clock.previousSibling
const liveLabel = clockLabel.textContent
const previewLabel = tr('天色預覽', 'Sky preview', '空色プレビュー')
const actionHint = byWater
  ? tr('滑過水面、點小船，或拖曳看天色', 'Touch the water, tap the boat or drag the sky', '水面をなぞる・船をタップ・空をスライド')
  : tr('拖曳插畫或點選日出、日落', 'Drag the sky or tap sunrise or sunset', '空をスライド、または日の出・日の入りをタップ')
const previewHint = tr('僅預覽天色，直播與觀測照常', 'Video and weather stay live.', '映像と観測値は現在のままです')
const periods = {
  dawn: tr('黎明', 'Dawn', '夜明け'), day: tr('白天', 'Day', '昼'),
  dusk: tr('黃昏', 'Dusk', '夕暮れ'), night: tr('夜晚', 'Night', '夜'),
}
const controls = document.createElement('div')
controls.className = 'sky-controls'
controls.innerHTML = `<input type="range" min="0" max="1439" step="1" aria-label="${tr('預覽台灣時間的天色', 'Preview the sky in Taiwan time', '台湾時間の空色をプレビュー')}" aria-describedby="sky-hint">
  <div><span id="sky-hint" role="status"></span>
    <button type="button"><svg aria-hidden="true" class="ic"><use href="/assets/icons.svg#refresh-cw"></use></svg>${tr('回到即時', 'Now', '現在に戻る')}</button>
  </div>`
sky.after(controls)
const slider = controls.querySelector('input')
const hint = controls.querySelector('span')
const reset = controls.querySelector('button')
const shortcuts = [rise, set].map(time => {
  const wrapper = time.parentElement
  const button = document.createElement('button')
  button.type = 'button'
  button.append(...wrapper.childNodes)
  wrapper.replaceWith(button)
  button.addEventListener('click', () => preview(minutes(time.textContent)))
  return button
})

// Never change the system clock, viewer, or observation feed. All preview
// state lives in this almanac, and a change of Taiwan date ends the preview.
const minutes = stamp => Number(stamp.slice(0, 2)) * 60 + Number(stamp.slice(3))
const offset = 8 * 3600_000
const midnight = date => Math.floor((date.getTime() + offset) / 86400_000) * 86400_000 - offset
let selected = null, selectedDay, condition = ''
function preview(value) {
  selected = value
  selectedDay = midnight(new Date())
  renderTime()
}
function renderTime() {
  const today = new Date()
  if (selectedDay !== midnight(today)) selected = null
  const live = selected === null
  const date = live ? today : new Date(selectedDay + selected * 60_000)
  const { period, sunrise, sunset, clock: now } = taiwanSky(date, +camera.lat, +camera.lng)
  const at = minutes(now), start = minutes(sunrise), end = minutes(sunset)
  const daylight = at >= start && at <= end
  const progress = daylight ? (at - start) / (end - start) :
    1 - ((at - end + 1440) % 1440) / (1440 - end + start)
  const center = 163 + progress * 141
  const elevation = 68 - 42 * Math.sin(progress * Math.PI)
  panel.style.setProperty('--orb-x', center.toFixed(1) + 'px')
  panel.style.setProperty('--orb-y', elevation.toFixed(1) + 'px')
  panel.style.setProperty('--rise-at', (start / 14.4).toFixed(2) + '%')
  panel.style.setProperty('--set-at', (end / 14.4).toFixed(2) + '%')
  panel.dataset.period = period
  panel.dataset.condition = live ? condition : ''
  panel.toggleAttribute('data-preview', !live)
  clockLabel.textContent = live ? liveLabel : previewLabel
  clock.textContent = now
  rise.textContent = sunrise
  set.textContent = sunset
  slider.value = String(at)
  slider.setAttribute('aria-valuetext', `${now} · ${periods[period]}`)
  shortcuts[0].setAttribute('aria-pressed', String(selected === start))
  shortcuts[1].setAttribute('aria-pressed', String(selected === end))
  const message = live ? actionHint : previewHint
  if (hint.textContent !== message) hint.textContent = message
  reset.hidden = live
  panel.hidden = false
}
slider.addEventListener('input', () => preview(slider.valueAsNumber))
reset.addEventListener('click', () => {
  preview(null)
  slider.focus({ preventScroll: true })
})
panel.addEventListener('keydown', event => {
  if (event.key === 'Escape' && selected !== null) {
    event.preventDefault()
    preview(null)
    slider.focus({ preventScroll: true })
  }
})

// Native range input handles keyboard and touch. The illustration is a
// larger, equivalent pointer target. A vertical swipe still scrolls the page.
let press
function scrub(event) {
  const x = (event.clientX - press.left) / press.width
  preview(Math.round(Math.max(0, Math.min(1, x)) * 1439))
}
sky.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || (byWater && event.target.closest('.sail-button'))) return
  const { left, width } = sky.getBoundingClientRect()
  press = { left, width, x: event.clientX, y: event.clientY, id: event.pointerId }
  sky.setPointerCapture(event.pointerId)
})
sky.addEventListener('pointermove', event => {
  if (press?.id !== event.pointerId) return
  const dx = Math.abs(event.clientX - press.x)
  const dy = Math.abs(event.clientY - press.y)
  if (!press.dragging && dy > 6 && dy > dx) { press = null; return }
  if (!press.dragging && dx < 4) return
  press.dragging = true
  scrub(event)
})
sky.addEventListener('pointerup', event => {
  if (press?.id === event.pointerId) scrub(event)
  press = null
})
sky.addEventListener('lostpointercapture', () => { press = null })

let timer, unsubscribe
function start() {
  renderTime()
  timer = setInterval(renderTime, 30_000)
  // Reuse the weather panel's observation feed and expiry policy.
  unsubscribe = observeStations(camera, air => {
    condition = air?.kind || ''
    if (selected === null) panel.dataset.condition = condition
  })
}
start()
window.addEventListener('pagehide', () => { clearInterval(timer); unsubscribe() })
window.addEventListener('pageshow', event => { if (event.persisted) start() })
document.addEventListener('visibilitychange', () => { if (!document.hidden) renderTime() })

const share = document.getElementById('share-place')
const label = share.querySelector('span')
const normal = label.textContent
let restore
label.setAttribute('aria-live', 'polite')
share.hidden = false
share.addEventListener('click', async () => {
  const url = document.querySelector('link[rel="canonical"]').href
  if (navigator.share) {
    try {
      await navigator.share({ title: document.title, url })
      return
    } catch (err) {
      if (err.name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    label.textContent = tr('已複製', 'Copied', 'コピー済')
    clearTimeout(restore)
    restore = setTimeout(() => { label.textContent = normal }, 2400)
  } catch {
    window.prompt(tr('複製景點連結', 'Copy this link', 'リンクをコピー'), url)
  }
})

// Reading a story alone never fills the passport. The embedded player on
// this page is controlled by the channel, so offer an explicit check-in.
import {home,visit,book,postcard,journalIcon as glyph,duoLabel,cardLabel} from './keepsakes.js?v=1'
import {sceneLink,matchPair} from './pair.js?v=1'
async function souvenirs(){
  const response=await fetch(new URL('cameras.json',home))
  if(!response.ok)return
  const catalog=await response.json()
  const stop=catalog.find(c=>c.slug===camera.slug&&!c.maintenance&&!c.offline)
  if(!stop)return
  const pair=matchPair(catalog,stop)
  const row=document.createElement('div')
  row.className='travelTools'
  row.innerHTML=(pair?'<a href="'+sceneLink(pair,home)+'">'+glyph('pair')+duoLabel+'</a>':'')+
    '<button data-make>'+glyph('card')+cardLabel+'</button>'+
    '<button data-checkin>'+glyph('book')+tr('護照蓋章','Stamp passport','スタンプを押す')+'</button>'
  row.querySelector('[data-make]').onclick=()=>postcard([stop])
  row.querySelector('[data-checkin]').onclick=()=>{visit(stop);book(catalog)}
  document.querySelector('.watch-actions').after(row)
}
if(document.querySelector('.screen iframe'))souvenirs().catch(()=>{})
