// At postcard scale the silhouette does most of the work. Use two washes and
// a hand-drawn lower edge instead of a separate SVG filter for every station.
export const weatherArtCSS = `
.tv-weather-art{display:block;pointer-events:none;flex-shrink:0}
.tv-weather-art .wa-day{opacity:calc(1 - var(--night,0))}
.tv-weather-art .wa-night{opacity:var(--night,0)}
@media(prefers-reduced-motion:no-preference){
  .tv-weather-art .wa-drop{animation:wa-shower 1.25s linear var(--lag) infinite}
  .tv-weather-art .wa-flake{animation:wa-flurry 3.4s ease-in-out var(--lag) infinite}
  .tv-weather-art .wa-mist{animation:wa-fog 5.8s ease-in-out infinite alternate}
  .tv-weather-art .wa-mist-back{animation-direction:alternate-reverse;animation-delay:-2s}
  .tv-weather-art .wa-leaf{transform-origin:27px 12px;animation:wa-gust 3.3s ease-in-out infinite alternate}
  .tv-weather-art .wa-star{animation:wa-starlight 3.1s ease-in-out infinite alternate}
}
@keyframes wa-shower{
  0%{opacity:0;transform:translate(2px,-7px)}
  22%,68%{opacity:1}
  100%{opacity:0;transform:translate(-3px,8px)}
}
@keyframes wa-flurry{
  0%{opacity:0;transform:translate(-1px,-6px)}
  24%{opacity:1;transform:translate(1px,-3px)}
  70%{opacity:1;transform:translate(-1px,2px)}
  100%{opacity:0;transform:translate(1px,6px)}
}
@keyframes wa-fog{from{transform:translateX(-3px)}to{transform:translateX(3px)}}
@keyframes wa-gust{from{transform:translate(-6px,1px) rotate(-10deg)}to{transform:translate(6px,-1px) rotate(12deg)}}
@keyframes wa-starlight{from{opacity:.54}to{opacity:1}}
`

function sky(id, transform) {
  return `<g transform="${transform}">
    <g class="wa-day" stroke-linecap="round">
      <path d="M0-24v5M17-17l-4 4M24 0h-5M17 17l-4-4M0 24v-5M-17 17l4-4M-24 0h5M-17-17l4 4" stroke="#dc872f" stroke-width="3.8"/>
      <circle r="14.6" fill="url(#${id}-sun)" stroke="#c8772a" stroke-width="1.6"/>
      <path d="M-10-4Q-8-10-2-11" stroke="#fff5bc" stroke-width="2.6"/>
    </g>
    <g class="wa-night" opacity="0" stroke-linejoin="round">
      <path d="M-1-19A20 20 0 1 0 19 8C0 15-10-7-1-19Z" fill="url(#${id}-moon)" stroke="#a66a36" stroke-width="1.4"/>
      <path d="M-17-1q0 10 10 15" stroke="#fff8d7" stroke-width="2.4" stroke-linecap="round"/>
      <path class="wa-star" fill="#ffe39d" stroke="#bc8742" stroke-width=".8" d="M11-19Q12-13 17-12Q12-11 11-5Q10-11 5-12Q10-13 11-19ZM22-6l1.4 3.4L27-1l-3.6 1.4L22 4l-1.5-3.6L17-1l3.5-1.6Z"/>
    </g>
  </g>`
}

function cloud(id, transform) {
  return `<g transform="${transform}" stroke-linejoin="round">
    <path d="M12 32C-1 31-3 13 11 11C15-4 37-3 40 12C55 11 57 32 42 32Z" fill="#2c4d4c" opacity=".24" transform="translate(.4 2.6)"/>
    <path d="M12 32C-1 31-3 13 11 11C15-4 37-3 40 12C55 11 57 32 42 32Q26 33 12 32Z" fill="url(#${id}-cloud)" stroke="#486662" stroke-width="1.9"/>
    <path d="M6 20Q7 15 14 15Q16 4 26 4" stroke="#fff9e5" stroke-width="2.9" stroke-linecap="round"/>
    <path d="M9 26Q17 30 25 27T46 25Q43 30 35 29H16Q11 29 9 26Z" fill="#557a7d" opacity=".19"/>
  </g>`
}

function drops(xs, snow = false) {
  return xs.map((x,i) => {
    const y = i % 2 ? 43 : 41
    const mark = snow
      ? '<path d="M0-4V4M-3.5-2l7 4m-7 0 7-4" stroke="#46758a" stroke-width="2.8"/><path d="M0-4V4M-3.5-2l7 4m-7 0 7-4" stroke="#fffef6" stroke-width="1.4"/>'
      : '<path d="M2-4L-1 4" stroke="#effaf5" stroke-width="5.6"/><path d="M2-4L-1 4" stroke="#317996" stroke-width="3.5"/>'
    return `<g transform="translate(${x} ${y})" stroke-linecap="round">
      <g class="${snow ? 'wa-flake' : 'wa-drop'}" style="--lag:${-(i * (snow ? 1.06 : .43) + .28)}s">${mark}</g>
    </g>`
  }).join('')
}

const wind = `<g stroke-linecap="round" stroke-linejoin="round">
  <path d="M9 19H41C57 19 52 3 43 8Q40 9 40 12M5 28H50C62 28 61 17 57 15M13 37H38C54 37 49 52 41 48Q37 46 38 44" stroke="#fffbdd" stroke-width="6"/>
  <path d="M9 19H41C57 19 52 3 43 8Q40 9 40 12M5 28H50C62 28 61 17 57 15M13 37H38C54 37 49 52 41 48Q37 46 38 44" stroke="#39776a" stroke-width="3"/>
  <g class="wa-leaf">
    <path d="M17 12Q20 2 34 4Q31 15 17 12Z" fill="#edb74e" stroke="#ae6e2b" stroke-width="1.4"/>
    <path d="M14 13l13-5" stroke="#8a5e30" stroke-width="1.5"/>
  </g>
</g>`

const fog = `<g stroke-linecap="round">
  <g class="wa-mist wa-mist-back">
    <path d="M7 29H44m7 0h5M10 45h10m8 0h21" stroke="#fffbe8" stroke-width="7"/>
    <path d="M7 29H44m7 0h5M10 45h10m8 0h21" stroke="#688c8b" stroke-width="3.2"/>
  </g>
  <g class="wa-mist">
    <path d="M16 37h40" stroke="#fffbe8" stroke-width="7"/>
    <path d="M16 37h40" stroke="#607e7e" stroke-width="3.2"/>
  </g>
</g>`

// The caller supplies a unique ID prefix so a map and several players can
// show the same conditions at once without sharing gradient definitions.
export function weatherArt(kind, id) {
  let art
  const shower = cloud(id, 'translate(6 2)')
  switch (kind) {
    case 'clear':
      art = sky(id, 'translate(32 27.5)')
      break
    case 'partly':
      art = sky(id, 'translate(22 21) scale(.77)') + cloud(id, 'translate(12 19) scale(.94)')
      break
    case 'cloudy':
      art = cloud(id, 'translate(5 6) scale(.8)') + cloud(id, 'translate(10 16)')
      break
    case 'rain':
      art = drops([17, 32, 47]) + shower
      break
    case 'storm':
      art = drops([15, 51]) + shower +
        '<path fill="#ffda57" stroke="#955022" stroke-width="1.8" stroke-linejoin="round" d="M32 25H43L34 36H42L24 53L29 40H22Z"/>'
      break
    case 'fog':
      art = sky(id, 'translate(31 22) scale(.72)') + fog
      break
    case 'snow':
      art = drops([16, 32, 48], true) + shower
      break
    case 'wind':
      art = wind
      break
    default:
      art = cloud(id, 'translate(6 10)') +
        '<path d="M26 22C26 14 39 15 38 22Q38 25 34 27Q32 28 32 30M32 36v.1" stroke="#416462" stroke-linecap="round" stroke-width="3.7"/>'
  }
  const wet = kind === 'rain' || kind === 'storm'
  const gradients = kind === 'wind' ? '' : `<defs>
    <linearGradient id="${id}-sun" x2=".3" y2="1"><stop stop-color="#fff2a1"/><stop offset=".6" stop-color="#ffce56"/><stop offset="1" stop-color="#f09b3e"/></linearGradient>
    <linearGradient id="${id}-moon" x2=".5" y2="1"><stop stop-color="#fffce3"/><stop offset="1" stop-color="#ffdb88"/></linearGradient>
    <linearGradient id="${id}-cloud" x2=".1" y2="1"><stop stop-color="${wet ? '#dfe4d9' : '#fffae4'}"/><stop offset=".55" stop-color="${wet ? '#adc3c1' : '#fff2d4'}"/><stop offset="1" stop-color="${kind === 'storm' ? '#678291' : wet ? '#84a3aa' : '#d2dacd'}"/></linearGradient>
  </defs>`
  return `<svg class="tv-weather-art" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" width="64" height="55" viewBox="0 0 64 55" fill="none">${gradients}${art}</svg>`
}
