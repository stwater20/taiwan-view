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

const boat = `<g class="tv-sail">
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
  </g>
  <path stroke="#fff9df" stroke-width="2.6" stroke-linecap="round" fill="none" d="M-44 3q6-3 12 0t14 0t15 0t14 0t15-1l6-3"/>
</g>`

export function illustrations({left,h,w,bottom,space}) {
  const H=Math.max(h-bottom,1), small=space<510
  const scale=round(Math.min(small?.54:1.18,space/868,H/510))
  const cardWidth=Math.min(190,Math.max(100,Math.min(space*.165,H*.28)))
  const stagger=space<715?0:Math.min(70,space*.068)
  const clearEdge=w-Math.max(100,space*.10)-cardWidth-stagger-57*scale-7
  const cx=round(small?left+space*.71:Math.min(left+space*.61,clearEdge))
  const cy=round(H*(small?.721:.93))
  const bx=round(left+space*(small?.366:.36))
  const by=round(H*(small?.148:.105))
  return `<svg class="tv-coast-sketch" aria-hidden="true" focusable="false" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;inset:0;pointer-events:none;overflow:hidden">
    <style>
      .tv-coast-sketch *{pointer-events:none}
      @media(prefers-reduced-motion:no-preference){
        .tv-sail{animation:tv-voyage 21s ease-in-out infinite alternate}
        .tv-hull{animation:tv-bob 3.7s ease-in-out infinite}
        .tv-flag{transform-origin:6px -40px;animation:tv-pennant 1.8s ease-in-out infinite alternate}
        .tv-tide{animation:tv-current 3.7s linear infinite}
        .tv-ebb{animation-delay:-1.9s}
        .tv-flock{animation:tv-breeze 18s ease-in-out infinite alternate}
        .tv-glide{animation:tv-glide 5s var(--lag) ease-in-out infinite}
        .tv-wing-a,.tv-wing-b{animation:tv-wing 2.6s var(--lag) ease-in-out infinite}
        .tv-wing-b{animation-name:tv-other-wing}
      }
      @keyframes tv-voyage{from{transform:translateX(-18px)}to{transform:translateX(18px)}}
      @keyframes tv-bob{0%,100%{transform:translateY(-1px) rotate(-2deg)}50%{transform:translateY(1.3px) rotate(2deg)}}
      @keyframes tv-pennant{to{transform:skewY(13deg) scaleX(.84)}}
      @keyframes tv-current{0%{opacity:0;transform:translateX(5px)}38%,60%{opacity:.92}100%{opacity:0;transform:translateX(-12px)}}
      @keyframes tv-breeze{from{transform:translate(-10px,4px)}to{transform:translate(14px,-4px)}}
      @keyframes tv-glide{0%,100%{transform:translateY(2px)}50%{transform:translateY(-3px)}}
      @keyframes tv-wing{0%,36%,100%{transform:rotate(0)}17%{transform:rotate(-31deg)}}
      @keyframes tv-other-wing{0%,36%,100%{transform:rotate(0)}17%{transform:rotate(31deg)}}
    </style>
    <g transform="translate(${cx} ${cy}) scale(${scale})">${boat}</g>
    <g transform="translate(${bx} ${by}) scale(${round(scale*1.07)})" fill="#255747" opacity=".87">
      <g class="tv-flock">
        ${gull(-16,6,1,-9,-.2)}
        ${gull(15,-13,.72,7,-1.3)}
        ${small?'':gull(28,12,.55,12,-2)}
      </g>
    </g>
  </svg>`
}
