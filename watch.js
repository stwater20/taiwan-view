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
function renderTime() {
  const { period, sunrise, sunset, clock: now } = taiwanSky(new Date(), +camera.lat, +camera.lng)
  panel.dataset.period = period
  clock.textContent = now
  rise.textContent = sunrise
  set.textContent = sunset
  panel.hidden = false
}

let timer, unsubscribe
function start() {
  renderTime()
  timer = setInterval(renderTime, 30_000)
  // Reuse the weather panel's observation feed and expiry policy.
  unsubscribe = observeStations(camera, air => { panel.dataset.condition = air?.kind || '' })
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
