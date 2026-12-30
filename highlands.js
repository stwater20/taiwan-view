// Forest railway, designed for the same paper strip as the coast print.
// The skyline, viaduct and train share a 600 × 190 coordinate system.
let serial = 0

function ink(day, night, prop = 'fill') {
  return `${prop}="#${day}" style="${prop}:color-mix(in srgb,#${day},#${night} calc(var(--night,0) * 100%))"`
}

export function highlands() {
  const id = 'tv-highlands-' + ++serial
  const url = key => `url(#${id}-${key})`
  const use = (key, x, y, size = 1) =>
    `<use href="#${id}-${key}" transform="translate(${x} ${y}) scale(${size})"/>`

  // A fixed seed keeps the line of trees identical between views.
  let seed = 502
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  function grove(x, y, end, base, size) {
    let out = ''
    for (let at = x; at < end; at += 3 + Math.ceil(12 * size * rand())) {
      const foot = y + (base - y) * (at - x) / (end - x)
      out += use('fir', at, Math.round(foot + rand() * 4), (size * (.4 + rand() * .7)).toFixed(2))
    }
    return out
  }

  return `<svg class="highlands" width="600" height="190" viewBox="0 0 600 190" preserveAspectRatio="none" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
<style>
  .highlands{display:block;width:100%;height:auto;isolation:isolate;pointer-events:none}
  .highlands .hl-night{opacity:var(--night,0)}
  .highlands .hl-lamps{opacity:calc(var(--night,0) + .85 * var(--dusk,0) + .51 * var(--dawn,0))}
  .highlands .hl-sun{opacity:calc(1 - var(--night,0));transform:translateY(calc(23px * var(--dusk,0) + 15px * var(--dawn,0)))}
  .highlands .hl-rose{opacity:calc(.78 * var(--dusk,0) + .42 * var(--dawn,0))}
  @media (prefers-reduced-motion:no-preference){
    .highlands .hl-cloud{animation:tvHighlandCloud 33s ease-in-out infinite alternate}
    .highlands .hl-fog{animation:tvHighlandFog 21s ease-in-out infinite alternate}
    .highlands .hl-engine{animation:tvHighlandCrossing 24s linear -12s infinite}
    .highlands .hl-halo{animation:tvHighlandLight 3.4s ease-in-out infinite alternate}
  }
  @keyframes tvHighlandCloud{from{transform:translateX(-35px)}to{transform:translateX(32px)}}
  @keyframes tvHighlandFog{from{transform:translateX(26px);opacity:.7}to{transform:translateX(-48px);opacity:.95}}
  @keyframes tvHighlandCrossing{from{transform:translateX(-266px)}to{transform:translateX(266px)}}
  @keyframes tvHighlandLight{from{opacity:.64}to{opacity:1}}
</style>
<defs>
  <linearGradient id="${id}-edge">
    <stop stop-color="#fff" stop-opacity="0"/><stop offset=".14" stop-color="#fff"/>
    <stop offset=".86" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="${id}-paper" x2="0" y2="1">
    <stop offset=".68" stop-color="#fff"/><stop offset=".84" stop-color="#fff" stop-opacity=".85"/>
    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>
  <mask id="${id}-sides"><path fill="${url('edge')}" d="M0 0H600V190H0Z"/></mask>
  <mask id="${id}-foot"><path fill="${url('paper')}" d="M0 0H600V190H0Z"/></mask>
  <radialGradient id="${id}-aura">
    <stop stop-color="#fff1a7" stop-opacity=".9"/><stop offset="1" stop-color="#ffd477" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="${id}-rose">
    <stop stop-color="#ffd386"/><stop offset=".5" stop-color="#ffac69" stop-opacity=".6"/><stop offset="1" stop-color="#df8380" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="${id}-sun" x2="0" y2="1">
    <stop stop-color="#ffd67a"/><stop offset="1" stop-color="#e77f42"/>
  </linearGradient>
  <linearGradient id="${id}-beam">
    <stop stop-color="#fff2b2" stop-opacity=".77"/><stop offset="1" stop-color="#ffce70" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="${id}-valley" x2="0" y2="1">
    <stop ${ink('84b6a4','3a6272','stop-color')}/>
    <stop offset=".57" ${ink('d8e3c6','7292a0','stop-color')}/>
    <stop offset="1" ${ink('f8f2d7','bdd4cc','stop-color')}/>
  </linearGradient>
  <path id="${id}-star" d="M-3 0Q0-.2 0-4Q.2 0 3 0Q.1 0 0 4Q0 .1-3 0Z"/>
  <g id="${id}-fir">
    <path d="M-1 0v-9l-10 2 5-6-8 1 7-8-4 1 6-8-5 1 7-10-3 1 4-8-2 1 4-15 4 15-2-2 4 9-3-1 6 9-4-1 6 9-5-1 8 9-7-2 5 6L1-9V0Z"/>
    <path fill="#bad491" opacity=".34" d="M-1-44l-5 9 4-3-5 8 6-4-2 5 4-4-3-8Zm-2 19-6 6 4-1 4-6Zm-2 7-5 6 4-2 3-5Z"/>
  </g>
  <path id="${id}-truss" d="M0 0L17 12 34 0M0 12 17 0 34 12M17 0V12" fill="none" stroke-width="1.65"/>
  <g id="${id}-wheels" fill="#192f32">
    <path d="M4-4H19V-1H4ZM37-4H52V-1H37Z"/>
    <circle cx="7" cy="-2" r="2.2"/><circle cx="16" cy="-2" r="2.2"/>
    <circle cx="40" cy="-2" r="2.2"/><circle cx="49" cy="-2" r="2.2"/>
  </g>
  <g id="${id}-coach">
    ${use('wheels',0,0)}
    <path fill="#273e3b" d="M-2-8H58V-4H-2ZM0-20Q1-24 5-24H51Q56-24 56-20Z"/>
    <path ${ink('c34d32','9a4333')} d="M0-21H56V-5H0Z"/>
    <path ${ink('fbeaca','cfbc95')} d="M0-20H56V-12H0ZM0-10H56V-9H0Z"/>
    <path fill="#973827" d="M2-20H8V-6H2ZM48-20H54V-6H48Z"/>
    <path fill="#183e41" d="M3-18H7V-13H3ZM49-18H53V-13H49Z"/>
    <path fill="#26474a" d="M10-19H15V-13H10ZM17-19H22V-13H17ZM24-19H30V-13H24ZM32-19H38V-13H32ZM40-19H46V-13H40Z"/>
    <path class="hl-lamps" fill="#ffdc86" d="M10-19H15V-13H10ZM17-19H22V-13H17ZM24-19H30V-13H24ZM32-19H38V-13H32ZM40-19H46V-13H40Z"/>
  </g>
  <clipPath id="${id}-tunnels"><path d="M140 127V107Q140 90 156 90H448Q464 90 464 107V127Z"/></clipPath>
</defs>
<g mask="${url('sides')}"><g mask="${url('foot')}">
  <ellipse class="hl-rose" cx="241" cy="87" rx="252" ry="87" fill="${url('rose')}"/>
  <g class="hl-sun">
    <circle fill="${url('aura')}" cx="232" cy="42" r="46"/>
    <circle fill="${url('sun')}" cx="232" cy="42" r="26"/>
    <path fill="#ffeaa8" d="M207 49h41l-13 1-27 .6Zm4 8 41-1-4 2-36 .5Z"/>
  </g>
  <g class="hl-night" fill="#fff5d3">
    <circle fill="${url('aura')}" cx="232" cy="39" r="44" opacity=".38"/>
    <path d="M240 17a22 22 0 1 0 12 33c-22 7-36-17-12-33Z"/>
    ${use('star',75,32)}${use('star',152,14)}${use('star',185,36,.68)}
    ${use('star',293,29,.84)}${use('star',345,12,.58)}${use('star',444,37,.72)}${use('star',527,15)}
    <path d="M100 14h2v2h-2Zm76 9h1v1h-1Zm119-13h1v1h-1Zm21 26h1v1h-1Zm116-15h2v2h-2Zm62 13h1v1h-1Zm46-7h2v2h-2Z"/>
  </g>
  <g class="hl-cloud" ${ink('fffdf0','7090a1')}>
    <path d="M86 39q15-3 33-3 13-11 24-7 10-9 29-3 6 2 9 7 13-2 18 2l23 3-34 1Zm67 9 57-2 16 1-33 2Z"/>
    <path d="M243 55q7-3 26-2 3-5 14-4 17-14 36-1 16 0 20 5l22 1-60 2Z"/>
    <path d="M361 36q25-3 31-2 6-9 19-6 16-14 32-3 14-1 20 8l34 3Z"/>
  </g>
  <!-- Serrated east ridge and the shaded folds under its summits -->
  <path ${ink('b4cfc1','45677c')} d="M0 75 35 62 44 65 84 42 91 46 113 53 137 43 149 50 165 55 173 62 190 61 201 67 229 72 252 65 260 68 280 55 289 58 310 49 324 33 335 36 348 26 355 27 368 15 375 16 399 39 407 38 426 51 438 46 462 56 489 39 516 54 540 45 572 57 600 49V154H0Z"/>
  <path ${ink('e6e8d1','72919e')} d="M368 15 355 41 348 39 337 50 343 33 349 26 355 27ZM363 34 374 26 372 34 366 36 359 46 348 54ZM324 33 326 45 300 62 307 54ZM381 51 389 39 396 45 394 45 409 59ZM137 43 151 64 130 56 122 57Z"/>
  <path ${ink('82afa5','2c5367')} d="M75 76 132 58 147 72 166 67 202 82 239 80 268 72 275 76 292 68 302 70 328 51 338 59 368 49 381 60 407 47 428 62 450 58 464 61 500 46 540 63 600 44V148H70Z"/>
  <path ${ink('a5c7aa','45697b')} d="M328 51 321 65 296 76 314 72 283 86 263 89 296 71ZM368 49 359 63 352 60 342 68 346 59ZM407 47 431 77 411 64 409 70 394 57Z"/>
  <path fill="${url('valley')}" d="M0 75 48 66 93 55 119 63 143 77 172 74 198 75 220 90 233 88 256 99 294 91 312 92 359 74 375 80 433 58 465 68 533 47 600 52V190H0Z"/>
  <g class="hl-fog" ${ink('fffce6','8aa7b2')}>
    <path opacity=".76" d="M106 75q20-7 48-3 25-13 62-4 31-2 46 6l65 3-146 1Zm92 10q32-3 60 0l23 1-53 1Z"/>
    <path opacity=".63" d="M234 91q26-5 76-4 12-6 39-5 29-12 72-1 16 3 31 3l43 5-174 3Zm39 6 56-2 23 2-48 2Z"/>
  </g>
  <path ${ink('4f8e7a','25495b')} d="M0 67 75 56 120 80 149 78 175 89 196 89 246 114 277 118 298 126 370 139H0ZM600 48 543 42 489 58 473 78 420 94 394 98 383 107 352 109 325 117 296 121 257 136H600Z"/>
  <path ${ink('96b798','416777')} d="M132 90l63 11 23 11 40 10-61-9-34-15Zm298 4-67 24 32-5 38-14 20-12Z"/>
  <path ${ink('ecf0d3','5e7e89')} d="M145 119Q235 105 316 119L440 109 462 166 139 173Z"/>
  <path ${ink('89b4a4','335465')} d="M178 134Q294 118 380 136L445 159 181 160Z"/>
  <path ${ink('6eaa9e','30516a')} d="M151 150H446V190H151Z"/>
  <path ${ink('f7ebc2','92b9bf')} d="M226 155h147l-34 2-60 1Zm43 7h49l-33 2Zm38 6h51l-42 2Zm-15 9h44l-41 1Z"/>
  <!-- Timbered slopes, stone portals, and steel viaduct -->
  <g ${ink('36765e','173846')}>
    ${grove(30,69,147,89,.73)}${grove(455,93,579,53,.81)}
    <path d="M0 72 78 56 104 69 116 67 167 88 184 109 198 128 240 142 267 149 190 171 0 165ZM600 44 554 44 517 56 439 87 424 112 398 133 368 140 324 149H600Z"/>
  </g>
  <path ${ink('89a365','365961')} d="M62 66 108 75 134 83 116 84 143 93 105 85ZM425 113 439 87 474 73 489 77 460 84 442 91Z"/>
  <path ${ink('d5bc8a','657b82')} d="M127 125V106A29 29 0 0 1 185 106V125ZM419 125V106A29 29 0 0 1 477 106V125Z"/>
  <path fill="#172f34" d="M134 125V106A22 22 0 0 1 178 106V125ZM426 125V106A22 22 0 0 1 470 106V125Z"/>
  <path ${ink('927d5a','435665','stroke')} fill="none" stroke-width="2" d="M132 108h-5m7-12-5-3m16-6-4-5m15 2v-7m10 10 4-5m6 14 5-4m-2 14h5m242 0h-6m8-11-5-4m14-4-3-5m14 2v-7m10 10 4-5m6 14 5-4m-3 14h6"/>
  <g ${ink('775340','3a4651','stroke')} fill="none">
    ${Array.from({length:8},(_,i)=>use('truss',166+i*34,126)).join('')}
    <path stroke-width="3" d="M154 138H450M224 170Q302 113 380 170M233 139 226 175M369 139 376 175M250 139V154M267 139V147M302 139V142M337 139V147M354 139V154"/>
  </g>
  <path ${ink('384c41','0d2938')} d="M143 123H462V127H143ZM220 159H238V180H220ZM366 159H384V180H366Z"/>
  <path ${ink('d79a58','8d7455')} d="M151 123H447V124H151ZM177 136H420V137H177Z"/>
  <g clip-path="${url('tunnels')}">
    <g class="hl-engine">
      ${use('coach',212,123)}${use('coach',270,123)}
      <g transform="translate(328 123)">
        ${use('wheels',0,0)}
        <path fill="#223a39" d="M0-7H58V-3H0ZM0-22H33V-25H57V-20H0ZM9-25H16V-20H9Z"/>
        <path ${ink('c94626','a5432f')} d="M1-21H35V-24H54L57-14V-5H1Z"/>
        <path fill="#ffdfaa" d="M1-13H56V-10H1ZM34-23H54L56-15H34Z"/>
        <path fill="#1c4144" d="M36-22H43V-16H36ZM45-22H52L54-16H45ZM4-19H12V-15H4ZM14-19H22V-15H14Z"/>
        <path fill="#ffefb4" d="M54-14H58V-11H54Z"/>
        <g class="hl-lamps" fill="#ffdf89">
          <path d="M36-22H43V-16H36ZM45-22H52L54-16H45Z"/>
          <g class="hl-halo"><path fill="${url('beam')}" d="M57-14 124-22V0L57-11Z"/><circle cx="57" cy="-12" r="17" fill="${url('aura')}"/></g>
        </g>
      </g>
    </g>
  </g>
  <!-- Framing cedars hide the ends of the rail as it enters each tunnel. -->
  <g ${ink('205949','112f40')}>
    ${grove(18,111,127,136,1.15)}${grove(481,133,595,85,1.09)}
    <path d="M0 88 73 98 96 105 124 110 136 122 182 125 195 132 210 140 270 157 284 173 270 190H0ZM600 72 532 87 506 110 477 104 465 122 437 124 398 135 367 151 338 160 324 178 320 190H600Z"/>
  </g>
  <path ${ink('458464','214b58')} d="M69 118 142 123 177 126 222 146 196 141 208 153 168 139 120 129ZM451 124 506 117 535 124 483 127 455 133 411 135 373 150 394 135Z"/>
  <g ${ink('17483f','0c2531')}>
    ${grove(28,135,85,148,1.52)}${grove(90,150,244,174,.71)}
    ${grove(382,177,495,149,.75)}${grove(508,162,594,131,1.33)}
    ${use('fir',87,154,1.91)}${use('fir',117,147,1.31)}
    ${use('fir',499,143,1.57)}${use('fir',530,134,1.91)}
    <path d="M0 123 104 147 151 152 211 166 254 171 306 190H0ZM600 128 555 127 526 129 493 142 444 164 402 170 352 181 333 190H600Z"/>
  </g>
  <path ${ink('9fba6c','35616b')} d="M121 160l16-8-6 8 13-3-15 8Zm45 12 16-13-5 10 10-4-7 8Zm248 3 20-13-5 8 14-2-19 9Zm54-18 16-10-5 9 17-5-15 10Z"/>
</g></g>
</svg>`
}
