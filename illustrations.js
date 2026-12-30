import {oceanWhale} from './sea-art.js?v=20'
import {lang} from './language.js?v=5'

// All positions use the same available map rectangle as the postcard layer.
const round = n => Math.round(n * 100) / 100

function gull(x, y, scale, tilt, delay) {
  return `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${scale})" style="--lag:${delay}s">
    <g class="tv-glide">
      <path class="tv-wing-a" d="M1 1Q-3-8-12-8L-21-6Q-11-6-6-1L0 4Z"/>
      <path class="tv-wing-b" d="M-1 2Q5-11 14-11L22-10Q13-9 9-5L2 4Z"/>
      <path d="M-3 2Q1-2 4 1L7 2 3 3Q1 6-3 4L-7 5Z"/>
      <path fill="#fdf7de" d="M-2 2Q2 3 4 1.6Q3 4-1 4Z"/>
      <path fill="#ca852b" d="M4 1L8 2 4 3Z"/>
    </g>
  </g>`
}

// Soft washes use SVG gradients rather than blurred filters. All three skies
// share the little patch of open water northwest of the island.
const pigments = `<defs>
  <radialGradient id="tv-halo">
    <stop stop-color="#ffce6a" stop-opacity=".85"/>
    <stop offset=".52" stop-color="#ffda8a" stop-opacity=".36"/>
    <stop offset="1" stop-color="#ffdc8f" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="tv-sunrise" x2="0" y2="1">
    <stop stop-color="#fff7be"/><stop offset=".55" stop-color="#ffcd5b"/><stop offset="1" stop-color="#f69347"/>
  </linearGradient>
  <linearGradient id="tv-sunset" x2="0" y2="1">
    <stop stop-color="#ffdc85"/><stop offset=".55" stop-color="#fa9956"/><stop offset="1" stop-color="#e56c4a"/>
  </linearGradient>
  <linearGradient id="tv-moonlight" x2=".35" y2="1">
    <stop stop-color="#fffce2"/><stop offset=".57" stop-color="#fff2b6"/><stop offset="1" stop-color="#ffc970"/>
  </linearGradient>
</defs>`

function star(x, y, radius, delay) {
  return `<g transform="translate(${x} ${y}) scale(${radius})">
    <g class="tv-star" style="--lag:${delay}s">
      <circle r="1.9" fill="url(#tv-halo)" opacity=".42"/>
      <path fill="#fff7ce" d="M0-1.35Q.11-.1 1 0Q.1.14 0 1.35Q-.1.12-1 0Q-.1-.14 0-1.35Z"/>
    </g>
  </g>`
}

const nightSky = `<g class="tv-night">
  <circle cx="-5" cy="1" r="37" fill="url(#tv-halo)" opacity=".46"/>
  <path fill="url(#tv-moonlight)" d="M0-22A22 22 0 1 0 18 10C-2 15-14-8 0-22Z"/>
  <path fill="none" stroke="#fff9dc" stroke-width="1.4" stroke-linecap="round" d="M-16-9Q-21 5-9 14"/>
  ${star(14,-12,5.7,-1.2)}
  ${star(-34,-11,3.5,-3.8)}
  ${star(34,5,4.2,-2.4)}
  <g fill="#fff2b8">
    <circle cx="30" cy="-20" r="1.6"/><circle cx="-30" cy="15" r="1.7"/><circle cx="23" cy="18" r="1.2"/>
  </g>
</g>`

function lowSun(morning) {
  const color = morning ? 'sunrise' : 'sunset'
  return `<g class="tv-${color}" transform="scale(${morning ? 1 : -1} 1)">
    <circle cy="-1" r="37" fill="url(#tv-halo)"/>
    <g transform="translate(0 ${morning ? -5 : 1})">
      <circle r="18" fill="url(#tv-${color})" stroke="#fff2bb" stroke-width="1.2"/>
      <path d="M-26-4l-4-1m7-9-4-3m12-6-2-4M0-26v-5m14 8 3-4m6 13 4-3m-1 13 4-1"
        stroke="${morning ? '#fff2b2' : '#ffda99'}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    </g>
    <g class="tv-wisp">
      <path fill="#fff7de" d="M-38 4Q-34-1-26 0Q-20-9-11-2Q-6-3-2 2L10 4Q-12 7-38 4Z"/>
      <path fill="#ffdbb2" d="M-38 4Q-25 2-12 4L9 4Q-12 8-38 4Z"/>
    </g>
    <g class="tv-wisp tv-far">
      <path fill="#fff5d6" d="M-22 13L-2 11Q4 4 11 7Q19 0 26 10Q34 9 38 13Q9 17-22 13Z"/>
      <path fill="#f8b392" d="M-21 13Q11 12 38 13Q7 17-21 13Z"/>
    </g>
    <path stroke="#ffefbb" stroke-linecap="round" fill="none" stroke-width="2.2" d="M-29 18h13m6 1h29m5 0h8m-41 5H4"/>
  </g>`
}

const boat = `<g class="tv-sail">
  <g class="chartFoam" fill="none" stroke-linecap="round" stroke-width="2">
    <path stroke="#fdfbe2" d="M-22 1Q-61-3-105 6M-20 3Q-63 5-92 17M-35 5l-24 4m-23 4-23 6"/>
    <path stroke="#55979a" d="M-41 4l-30 2m-6 2-14 4m-9 2-6 1M-25 1l-17-2m-7 0-39 2"/>
    <path stroke="#fff" stroke-width="3" d="M-30 1l-25 1m-5 6-12 2m-12-5-7 2m14 6-2 1"/>
  </g>
  <g class="tv-lanterns">
    <ellipse cx="-5" cy="11" rx="37" ry="18" fill="url(#tv-halo)" opacity=".58"/>
    <g fill="none" stroke-linecap="round">
      <path class="tv-shimmer" stroke="#ffd36a" stroke-width="2.6" d="M-26 7l7 1 12-1m4 1h15m-33 5 8-1m9 1 8-1 13 1m-28 6h8m5 0h8"/>
      <path class="tv-shimmer tv-far" stroke="#fff3b7" stroke-width="2" d="M-17 10h7m6 0 10 1m-17 5h4m8 0h12m-18 7h8"/>
    </g>
  </g>
  <g fill="none" stroke-linecap="round">
    <path class="tv-tide" stroke="#539286" stroke-width="1.7" d="M-54 8q6 2 13 0t13 0m5 7q6-2 12 0t12 0m22-4q4 2 11 0t9 0"/>
    <path class="tv-tide tv-ebb" stroke="#fffae8" stroke-width="2.1" d="M-67 2h11m4 0q6-3 13 0t13 0m-11 10h6m19-2q6-2 11 0t11 0m5 7h6M38 5h9"/>
  </g>
  <g class="tv-hull" stroke-linejoin="round" stroke-linecap="round">
    <path stroke="#285a4d" fill="none" stroke-width="1.5" d="M-23-9v-14h22m-19 0L-9-11M7-12v-31M-1-30h15M7-39l20 26"/>
    <path class="tv-flag" fill="#db8932" d="M6-42q-6-3-14 0l4 2-5 4q9-3 15-1Z"/>
    <path fill="#fdf6db" stroke="#295849" stroke-width="1.3" d="M-8-11v-12h20l5 12Z"/>
    <path fill="#28584e" d="M-5-21h6v6h-6zm9 0h6l2 6H4Z"/>
    <path stroke="#d7912e" stroke-width="3" d="M-10-24h23M-26-23h19"/>
    <path fill="#246353" stroke="#1d4c43" stroke-width="1.6" d="M-31-11Q5-8 34-15L25 1Q-1 6-25 1Z"/>
    <path fill="#fff3d0" d="M-30-11Q6-8 33-15L31-11Q5-6-29-8Z"/>
    <path stroke="#edb44e" stroke-width="2.4" d="M-24 0Q0 4 25-1"/>
    <circle cx="-15" cy="-9" r="4.2" stroke="#fff9e0" stroke-width="2.5" fill="#286153"/>
    <path stroke="#d99233" stroke-width="2.6" d="M-15-13v1m0 6v1m-4-4h1m6 0h1"/>
    <g class="tv-lanterns">
      <path fill="#ffdc77" d="M-5-21h6v6h-6zm9 0h6l2 6H4Z"/>
      <ellipse cx="3" cy="-18" rx="14" ry="9" fill="url(#tv-halo)" opacity=".55"/>
      <circle cx="-22" cy="-19" r="14" fill="url(#tv-halo)"/>
      <circle cx="-22" cy="-19" r="3.2" fill="#fffecc" stroke="#ffb449" stroke-width=".8"/>
      <circle cx="7" cy="-31" r="11" fill="url(#tv-halo)"/>
      <circle cx="7" cy="-31" r="2.4" fill="#fff8cb"/>
    </g>
  </g>
  <path stroke="#fff9df" stroke-width="2.6" stroke-linecap="round" fill="none" d="M-44 3q6-3 12 0t14 0t15 0t14 0t15-1l6-3"/>
</g>`

// A printed north arrow is only used in the unrotated overview.
const compass = `<g class="north" fill="currentColor">
    <text y="-35" text-anchor="middle" font-family="Georgia,serif" font-size="13">N</text>
    <g fill="none" stroke="currentColor">
      <circle r="26" stroke-width=".85"/>
      <circle r="22.5" stroke-dasharray="1 3" stroke-width="1.8"/>
      <path stroke-width=".7" d="M-20-20 20 20M-20 20 20-20M-31 0H31"/>
    </g>
    <g class="north-needle">
      <path fill="var(--sheet)" stroke="currentColor" d="M0-31 4-4 31 0 4 4 0 31-4 4-31 0-4-4Z"/>
      <path d="M0-31 4-4 0 0Zm0 62-4-27 4-4ZM-31 0l27-4 4 4Zm62 0L4 4 0 0Z"/>
    </g>
    <circle r="4" fill="#ebac60" stroke="currentColor"/>
  </g>`

const destinations = {
  islands:['搭船去離島','Sail to an island','離島へ出航'],
  east:['跟著鯨魚去東海岸','Explore the east coast','クジラと東海岸へ'],
  all:['隨機看一處風景','Surprise me','おまかせの旅']
}
function artButton(kind,x,y,width,art,hint=false){
  const i={en:1,ja:2}[lang]??0
  const label=destinations[kind][i]
  const action={islands:['離島','Islands','離島'],east:['東海岸','East coast','東海岸'],all:['隨機','Shuffle','おまかせ']}[kind][i]
  const style=`left:${round(x)}px;top:${round(y)}px;--art-width:${round(width)}px`
  if(kind==='all')return `<button type="button" data-map-art="all" data-explore="all" aria-label="${label}" aria-controls="feature"
    style="${style}">${art}${hint?'<span aria-hidden="true">'+action+' ↗</span>':''}</button>`
  const play=kind==='east'?['讓鯨魚噴水','Make the whale spout','クジラの潮吹き'][i]:['讓小船出航','Set the boat sailing','小船を出航させる'][i]
  return `<div class="seaFigure${hint?'':' compactSea'}" style="${style}">
    <button type="button" data-map-art="${kind}" aria-label="${play}">${art}</button>
    <button type="button" data-explore="${kind}" aria-controls="feature" aria-label="${label}">${action} <span aria-hidden="true">↗</span></button>
  </div>`
}

// Place the boat and the whale in the water between successive rows of
// photographs. Keeping the same geometry as the cards protects small screens.
export function illustrations({left,h,w,bottom,space,top,span,height,n}) {
  const H=Math.max(h-bottom,1), small=space<510
  const gap=(span-height-8)/(n-1)-height
  const scale=round(Math.min(1.04,space/735,H/550,Math.max(.28,gap/78)))
  const cx=round(left+space*(small?.169:.221))
  const cy=round(top+span*.5-(n===3?(gap+height)*.5:0)+12*scale)
  const bx=round(left+space*(small?.40:.399))
  const by=round(small?Math.min(H*.188,86):Math.min(66,H*.107))
  const wx=round(left+space*(small?.817:.738))
  const wy=round(top+span*.5+(n===3?(gap+height)*.5:0))
  const whaleSize=round(Math.min(space*.182,140,gap*1.53))
  const hint=gap>=(small?96:106)
  const lift=hint?9:0
  const whale=whaleSize>=44?artButton('east',wx,wy-lift,whaleSize,oceanWhale(),hint):''
  const vessel=gap>=28?artButton('islands',cx,cy-lift-12*scale,88*scale,
    `<svg aria-hidden="true" focusable="false" viewBox="-44 -46 88 68">${boat}</svg>`,hint):''
  const above=left && space>740 && H>410
  const size=above?Math.min(1,space/1090):.6
  const north=above || (n===3 && gap>=62)?artButton('all',above?bx:cx,above?by-6*size:wy,68*size,
    `<svg aria-hidden="true" focusable="false" viewBox="-34 -46 68 80">${compass}</svg>`,small&&hint):''
  const skyScale=round(Math.min(scale*1.32,space/650,H/410,1.4))
  return `<div class="tv-coast-sketch">
  <svg aria-hidden="true" focusable="false" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;inset:0;pointer-events:none;overflow:hidden">
    <style>
      .tv-night{opacity:var(--night,0)}
      .tv-sunrise{opacity:var(--dawn,0)}
      .tv-sunset{opacity:var(--dusk,0)}
      .tv-day{opacity:calc((1 - var(--night,0) - var(--dawn,0) - var(--dusk,0)) * .87)}
      .tv-lanterns{opacity:calc(var(--night,0) + var(--dawn,0) * .32 + var(--dusk,0) * .68)}
      @media(prefers-reduced-motion:no-preference){
        .tv-hull{animation:tv-bob var(--bob,3.7s) ease-in-out infinite}
        .tv-flag{transform-origin:6px -40px;animation:tv-pennant var(--flutter,1.8s) ease-in-out infinite alternate}
        .tv-tide{animation:tv-current var(--bob,3.7s) linear infinite}
        .tv-ebb{animation-delay:-1.9s}
        .tv-flock{animation:tv-breeze 18s ease-in-out infinite alternate}
        .tv-glide{animation:tv-glide 5s var(--lag) ease-in-out infinite}
        .tv-wing-a,.tv-wing-b{animation:tv-wing 2.6s var(--lag) ease-in-out infinite}
        .tv-wing-b{animation-name:tv-other-wing}
        .tv-star{animation:tv-twinkle 4.6s var(--lag) ease-in-out infinite}
        .tv-wisp{animation:tv-drift 10s ease-in-out infinite alternate}
        .tv-shimmer{animation:tv-ripple 3.5s ease-in-out infinite alternate}
        .tv-far{animation-direction:alternate-reverse;animation-delay:-.8s}
      }
      @keyframes tv-twinkle{0%,100%{opacity:.56;transform:scale(.81)}45%{opacity:1;transform:scale(1.06)}}
      @keyframes tv-drift{from{transform:translateX(-4px)}to{transform:translateX(4px)}}
      @keyframes tv-ripple{from{opacity:.55;transform:translate(-3px,1px) scaleX(.85)}to{opacity:1;transform:translate(2px,-1px) scaleX(1.06)}}
      @keyframes tv-bob{0%,100%{transform:translateY(-1px) rotate(-2deg)}50%{transform:translateY(1.3px) rotate(2deg)}}
      @keyframes tv-pennant{to{transform:skewY(13deg) scaleX(.84)}}
      @keyframes tv-current{0%{opacity:0;transform:translateX(5px)}38%,60%{opacity:.92}100%{opacity:0;transform:translateX(-12px)}}
      @keyframes tv-breeze{from{transform:translate(-10px,4px)}to{transform:translate(14px,-4px)}}
      @keyframes tv-glide{0%,100%{transform:translateY(2px)}50%{transform:translateY(-3px)}}
      @keyframes tv-wing{0%,36%,100%{transform:rotate(0)}17%{transform:rotate(-31deg)}}
      @keyframes tv-other-wing{0%,36%,100%{transform:rotate(0)}17%{transform:rotate(31deg)}}
    </style>
    ${pigments}
    <g class="map-sun" transform="translate(${bx} ${by}) scale(${skyScale})">
      ${lowSun(true)}
      ${lowSun(false)}
      ${nightSky}
    </g>
    <g class="tv-day map-sun" transform="translate(${bx} ${by}) scale(${round(scale*1.07)})" fill="#255747">
      <g class="tv-flock">
        ${gull(-16,6,1,-9,-.2)}
        ${gull(15,-13,.72,7,-1.3)}
        ${small?'':gull(28,12,.55,12,-2)}
      </g>
    </g>
  </svg>${north}${vessel}${whale}</div>`
}
