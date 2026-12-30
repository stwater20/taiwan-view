// The horizon is at y=110. Keep the small details in the same coordinate
// system so the scene scales down as a single print on narrow screens.
let printNumber = 0

function paint(day, night, attr = 'fill') {
  return `${attr}="#${day}" style="${attr}:color-mix(in srgb,#${day},#${night} calc(var(--night,0) * 100%))"`
}

// Short, tapered cuts. Reuse the same set when the language or view changes.
function ripples() {
  let seed = 91
  const sample = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const rows = [[], [], []]
  for (let i = 0; i < 115; i++) {
    const d = sample()
    const x = Math.round(sample() * 482)
    const width = Math.round(3 + (12 + 34 * d) * sample())
    const y = Math.round(112 + d * 72)
    rows[i % 3].push(`M${x} ${y}q${width >> 1} ${d < .5 ? -1.2 : -2.2} ${width} 0l-${width >> 2} .5Z`)
  }
  return rows.map(row => row.join(''))
}
const cuts = ripples()

// Keep the hit target outside the sky button so both have native keyboard
// controls. Position the boat and its control from the same viewBox points.
export function installCoastPlay(horizon) {
  const boat = horizon.querySelector('.coastline .cs-boat')
  if (!boat) return () => {}
  const wake = boat.querySelector('.cs-wake')
  const sail = document.createElement('button')
  const label = {
    en: 'Send the fishing boat out to sea',
    ja: '漁船を出航させる'
  }[document.documentElement.lang.split('-')[0]] || '讓漁船出海'
  sail.type = 'button'
  sail.className = 'cs-sail'
  sail.title = label
  sail.setAttribute('aria-label', label)
  horizon.querySelector('.skyScene').after(sail)

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let animations = []
  function stop() {
    for (const animation of animations) animation.cancel()
    animations = []
    sail.removeAttribute('aria-disabled')
  }

  function launch() {
    if (animations.length) return
    sail.setAttribute('aria-disabled', 'true')
    const still = reduced.matches
    // Turn around behind the headland. The bow faces forward on both legs.
    // [progress, horizontal position, waterline, scale, heading, opacity]
    const course = still ? [
      [0,184,145,1,1,1], [.22,184,145,1,1,0], [.78,184,145,1,1,0], [1,184,145,1,1,1]
    ] : [
      [0,184,145,1,1,1], [.08,210,144,1,1,1], [.35,427,132,.73,1,1],
      [.41,458,128,.66,1,0], [.46,458,127,.66,-1,0], [.53,415,126,.65,-1,1],
      [.8,137,141,.91,-1,1], [.855,116,146,.97,-1,1], [.89,111,148,1,1,1],
      [.95,151,146,1,1,1], [1,184,145,1,1,1]
    ]
    const timing = {duration: still ? 1350 : 9300}
    animations = [
      boat.animate(course.map(([offset,x,y,k,dir,opacity]) => ({
        offset, opacity, transform:`translate(${x-184}px,${y-145}px) scale(${dir*k},${k})`
      })), timing),
      sail.animate(course.map(([offset,x,y,k]) => ({
        offset, left:x/6+'%', top:(y-15*k)/1.9+'%'
      })), timing),
      wake.animate([{opacity:0},{opacity:1,offset:.1},{opacity:.85,offset:.79},{opacity:0}], timing)
    ]
    animations[0].onfinish = stop
  }
  sail.addEventListener('click', launch)
  reduced.addEventListener('change', stop)
  return () => {
    stop()
    reduced.removeEventListener('change', stop)
    sail.remove()
  }
}

export function coastline() {
  const id = 'tv-coast-' + ++printNumber
  const url = name => `url(#${id}-${name})`
  return `<svg class="coastline" width="600" height="190" viewBox="0 0 600 190" preserveAspectRatio="none" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
<style>
  .coastline{display:block;width:100%;height:auto;pointer-events:none;isolation:isolate}
  .coastline .cs-night{opacity:var(--night,0)}
  .coastline .cs-lights{opacity:calc(var(--night,0) + .68 * var(--dusk,0) + .37 * var(--dawn,0))}
  .coastline .cs-sun{opacity:calc(1 - var(--night,0));transform:translateY(calc(24px * var(--dusk,0) + 16px * var(--dawn,0)))}
  .coastline .cs-cloud{opacity:calc(.38 + .54 * var(--day,1) + .36 * var(--dawn,0))}
  .coastline .cs-boat{transform-origin:184px 145px}
  #horizon .cs-sail{
    position:absolute;left:30.6667%;top:68.421%;transform:translate(-50%,-50%);z-index:1;
    width:16.667%;height:31.58%;min-height:36px;min-width:44px;border:0;border-radius:50%;
    padding:0;background:transparent;cursor:pointer;touch-action:manipulation
  }
  #horizon .cs-sail:focus-visible{outline:2px solid #174a40;box-shadow:0 0 0 4px #fffae2}
  #horizon .cs-sail[aria-disabled]{cursor:default}
  #horizon:has(.cs-sail:is(:hover,:focus-visible)) .cs-hull{filter:drop-shadow(0 0 3px #fff3ac)}
  @media (prefers-reduced-motion:no-preference){
    .coastline .cs-gulls{animation:tvCoastSoar 15s ease-in-out infinite alternate}
    .coastline .cs-drift{animation:tvCoastDrift 9s ease-in-out infinite alternate}
    .coastline .cs-hull{transform-origin:184px 145px;animation:tvCoastPitch 4.8s ease-in-out infinite alternate}
    .coastline .cs-glint{animation:tvCoastGlitter 3.4s ease-in-out infinite alternate}
    .coastline .cs-late{animation-delay:-3.4s}
    .coastline .cs-beacon{animation:tvCoastFlare 7s ease-in-out infinite}
    .coastline .cs-cloud{animation:tvCoastMist 32s ease-in-out infinite alternate}
  }
  @keyframes tvCoastSoar{0%{transform:translate(-6px,2px)}46%{transform:translate(6px,-5px)}100%{transform:translate(17px,2px)}}
  @keyframes tvCoastDrift{from{transform:translateX(-5px)}to{transform:translateX(5px)}}
  @keyframes tvCoastPitch{from{transform:rotate(-1.5deg)}to{transform:translateY(1.6px) rotate(1deg)}}
  @keyframes tvCoastGlitter{from{opacity:.42;transform:translateX(-4px)}to{opacity:1;transform:translateX(5px)}}
  @keyframes tvCoastFlare{0%,48%,100%{opacity:.27}72%{opacity:1}}
  @keyframes tvCoastMist{to{transform:translateX(22px)}}
</style>
<defs>
  <linearGradient id="${id}-edge">
    <stop stop-color="white" stop-opacity="0"/><stop offset=".135" stop-color="white"/>
    <stop offset=".87" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="${id}-paper" x2="0" y2="1">
    <stop offset=".69" stop-color="white"/><stop offset=".87" stop-color="white" stop-opacity=".82"/>
    <stop offset="1" stop-color="white" stop-opacity="0"/>
  </linearGradient>
  <mask id="${id}-sides"><path fill="${url('edge')}" d="M0 0H600V190H0Z"/></mask>
  <mask id="${id}-foot"><path fill="${url('paper')}" d="M0 0H600V190H0Z"/></mask>
  <linearGradient id="${id}-sea" x2="0" y2="1">
    <stop ${paint('82c4bf','296076','stop-color')}/>
    <stop offset=".37" ${paint('65b6af','19455e','stop-color')}/>
    <stop offset="1" ${paint('b7ded5','356071','stop-color')}/>
  </linearGradient>
  <linearGradient id="${id}-gold" x2="0" y2="1">
    <stop stop-color="#f8ce72"/><stop offset="1" stop-color="#ed8740"/>
  </linearGradient>
  <radialGradient id="${id}-aura">
    <stop stop-color="#ffeb9e" stop-opacity=".88"/><stop offset="1" stop-color="#ffd582" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="${id}-haze">
    <stop stop-color="#ffac67" stop-opacity=".88"/><stop offset="1" stop-color="#ee9176" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="${id}-beam">
    <stop stop-color="#ffda88" stop-opacity="0"/><stop offset="1" stop-color="#fff0ad" stop-opacity=".65"/>
  </linearGradient>
  <path id="${id}-pine" d="M-1 0Q-3-11-8-12l-8-1 2-2-4-1q1-4 6-4l-2-2 4-1q1-5 5-3l3-3 4 2 4 1 1 3q7-1 8 4l-3 1 6 2-1 3-8 1-4 3L4-8 2 0ZM0-6l3-6-5 1Z" fill-rule="evenodd"/>
  <path id="${id}-star" d="M0-3.6Q.2-.3 3 0 .2.3 0 3.6-.2.3-3 0-.2-.3 0-3.6Z"/>
</defs>
<g mask="${url('sides')}"><g mask="${url('foot')}">
  <!-- Sky, with the paper showing through -->
  <ellipse cx="278" cy="91" rx="259" ry="91" fill="${url('haze')}" style="opacity:calc(.68 * var(--dusk,0) + .35 * var(--dawn,0))"/>
  <g class="cs-sun">
    <circle cx="268" cy="53" r="52" fill="${url('aura')}" opacity=".65"/>
    <circle cx="268" cy="53" r="28.5" fill="${url('gold')}"/>
    <path fill="#ffe3a7" opacity=".65" d="M241 61h38l-16 .9-21 .5Zm9 9 31-.3-6 1-24 .6Z"/>
  </g>
  <g class="cs-night" fill="#fff5d2">
    <circle cx="268" cy="49" r="49" fill="${url('aura')}" opacity=".24"/>
    <path d="M275 26a24 24 0 1 0 16 35c-22 10-44-17-16-35Z"/>
    <use href="#${id}-star" x="86" y="36"/><use href="#${id}-star" x="176" y="16"/>
    <use href="#${id}-star" x="213" y="42"/><use href="#${id}-star" x="327" y="28"/>
    <use href="#${id}-star" x="404" y="55"/><use href="#${id}-star" x="524" y="24"/>
    <path d="M112 19h2v2h-2Zm36 17h1v1h-1Zm64-19h1v1h-1Zm99 42h2v2h-2Zm44-47h1.5v2H355Zm39 24h1v1h-1Zm107 9h2v2h-2Zm36 14h1v1h-1Z"/>
  </g>
  <g class="cs-cloud" ${paint('fffdf1','a8c7cf')}>
    <path d="M116 55q16-3 31-3 4-6 17-5 14-16 36-2 11-2 19 5l40 4-76 1Zm86 9 53-1 17 1-48 1Z"/>
    <path d="M265 72q19-3 35-3 10-10 25-5 8 1 11 5l41 3-44 1Zm183-12q23-4 38-4 12-14 28-13 12 1 17 8 13-1 19 5l46 4Z"/>
  </g>
  <g class="cs-gulls" ${paint('214d48','f8f1d5')}>
    <path d="M340 36q11-3 19 5 5-11 18-11-11 3-15 13l-3 2q-7-8-19-9Z"/>
    <path d="M382 24q6-2 12 3 5-5 12-3-8 0-12 6-4-5-12-6Zm-56 29q8-3 12 1 2-6 9-7-5 3-8 10-6-5-13-4Z"/>
  </g>
  <!-- Successive ridges and ribbons of sea mist -->
  <path ${paint('b7d1bf','426274')} d="M0 58l65-9 26-13 12 3 7-4 6 1 20-10 9 5 11 1 9 10 12 4 7 8 20 7 8 8 11 2 17 13 10 2 16 9 8-1 12 5 26 4 10 7H0Z"/>
  <path ${paint('dfe4c9','527284')} d="m136 26 8 13 15 10-4-6 21 10-12-10-9-11-9-1Zm16 27 14 6 7 7 29 3-18-6-4-5-7 2Z"/>
  <path ${paint('78aaa0','2d5367')} d="M0 69 39 48l9 2 13-8 18 12 6-3 16 11 10-2 12 6 8 1 16-9 9 6 11 4 13 11 11 1 18 11 17 3 8 5 8-2 6 3 10 1 5 4 25 3 6 3H0Z"/>
  <path ${paint('a6caba','42677b')} d="m147 58 10 14 21 13-3-4 20 7-14-8-15-12Zm-14 10 14 8 16 4-13-7Zm-50-2 14 15 26 7-14-8-9-10Z"/>
  <path ${paint('fcf7e4','92aebe')} opacity=".61" d="M100 92q44-6 78-3l9 2 51 2Zm71-15 47-3 20 2 28 1-61 1Zm27 9 83-1-44 2Z"/>
  <path fill="${url('sea')}" d="M0 110q133-2 286 0l314-.6V190H0Z"/>
  <path ${paint('ffffec','abcbd2')} d="M132 110H436l-78 1-113 .5Zm164-3 80-1 45 1Z"/>
  <path ${paint('408779','1b3f50')} d="M0 49 31 58l7 5 17 5 9 10 12-4 18 8 13-2 8 4 4-2 18 4 15 8 23 2 24 9 18 2 13 4-118 4L0 111Z"/>
  <path ${paint('72a787','2a5063')} d="m79 76 22 21 18 2-13-7 18 4 9 5 14 2-15-8-20-5-5-10-13 2Zm38 7 16 10 35 6-13-5-17-7Z"/>
  <path ${paint('225d54','132f40')} d="m0 69 25 9 5 8 6-2 8 4 5-1 14 7 14-1 17 10 13 2 7 6 27 6-22 3-70 3-49-3Z"/>
  <path ${paint('f9edce','819ba3')} d="M44 123l106-6-27 4 66-1-14 2Zm66-10 83-3 22 1 24 1-45 .4Zm99 2 50-1-12 1Z"/>
  <!-- Fishing village -->
  <path ${paint('fff2ce','acbdbb')} d="M118 108v-6h9v6Zm13 0v-4h12v4Zm15 0v-7l3-3 4 3v7Zm13 1v-6h10v6Zm15 0v-3h6v3Zm12 0v-4h7v4Z"/>
  <path ${paint('b8643f','493f46')} d="m116 103 3-3h7l3 3Zm14 2 3-3h10l2 3Zm14-3 5-5 6 5-6-3Zm13 2 3-3h8l4 3Zm29 2 1-2h6l2 2Z"/>
  <g class="cs-lights" fill="#ffde80">
    <path d="M76 102h3v2h-3Zm18 4h5v2h-5Zm9 1h2v2h-2Zm17-3h5v3h-5Zm15 2h5v2h-5Zm13-4h3v4h-3Zm14 3h5v3h-5Zm14 2h3v2h-3Zm12 0h5v2h-5Zm11 0h3v2h-3Zm12 1h3v2h-3Z"/>
    <ellipse cx="149" cy="105" rx="54" ry="12" fill="${url('aura')}" opacity=".46"/>
    <path d="m109 115 54-1-29 2Zm40 4 15-1-7 2Zm22-4 24-1-16 2Zm13 5h7l-3 1Z"/>
  </g>
  <!-- Glints -->
  <path d="${cuts[0]}" ${paint('28796e','a1c9d1')} opacity=".45"/>
  <g class="cs-glint" ${paint('fffbe0','8ec5d4')}><path opacity=".83" d="${cuts[1]}"/></g>
  <g class="cs-glint cs-late" ${paint('f0fae7','85bcc8')}><path opacity=".73" d="${cuts[2]}"/></g>
  <g ${paint('ffe196','e1e6cd')}>
    <path class="cs-glint cs-late" d="M236 112h60l-8 2-37 1Zm12 6 45-1 13 2-46 1Zm-13 8 58-2 9 1-32 2Zm9 7 32-2 12 1-36 3Zm15 6 47-2-4 2-33 2Zm-29 10 50-2-10 2-36 2Zm21 11 46-2-6 2-28 2Zm39 7 16-1-6 2Z"/>
    <path class="cs-glint" d="M229 117h17l-6 1Zm16 6 38-2-9 2Zm11 6 48-2-6 2-32 2Zm-15 10 26-3-5 2Zm-15 6 73-2-42 3Zm60 7 31-1-14 2Zm-57 5 37-2-16 2Zm32 12 24-2-4 3Z"/>
  </g>
  <!-- Squid boat -->
  <g class="cs-boat">
    <g class="cs-drift">
    <path class="cs-wake" opacity="0" ${paint('fffce4','b1d9df')} d="M148 146Q94 147-7 161l94-7-36 5 89-11Zm8 1q-58 7-97 20l62-12-27 8 74-15ZM44 149l66-3-38 5Zm-23 10 50-5-14 4Zm186-13q15-11 21-7l-8 3 16-1-15 4Z"/>
    <path ${paint('377c72','142f41')} d="M129 149q45-5 85-2l15 1-72 3Zm35 6 50-3-19 3Z" opacity=".78"/>
    <g class="cs-hull">
      <path stroke="#25534e" stroke-width="1.4" fill="none" d="M186 135v-24m-7 8h17m-44 18v-10m26 4-10-12m18-2 26 18m-26-15-20 14m-13-1 17-7"/>
      <path fill="#e46937" d="M187 112q7-4 14 0-7 0-14 4Z"/>
      <path fill="#fff2d2" d="M158 137v-9h10v-4h22l4 12Zm-15-2q46 4 81-3l-10 13h-62Z"/>
      <path fill="#164e4c" d="M160 127h9v-4h23v2h-21v4h-11Zm14 0h5v5h-5Zm7 0h4v5h-4Zm6 0h3l2 5h-5Z"/>
      <path fill="#d66b3e" d="M144 136q41 5 79-3l-4 6q-30 5-71 2Z"/>
      <path fill="#173f40" d="M148 141q45 3 71-2l-7 7h-58Z"/>
      <path fill="none" stroke="#183e3f" stroke-width="2" d="M164 137a3 3 0 1 1-.1 0m35 0a3 3 0 1 1-.1 0"/>
      <path class="cs-lights" fill="#ffe69e" d="M174 127h5v5h-5Zm7 0h4v5h-4Zm6 0h3l2 5h-5Z"/>
    </g>
    <path ${paint('fcffec','c0d8d6')} d="M58 148q30-4 69-3l-16-3 42 4 47 1-42 1-17 3-12-2 7-2Zm121 1q24-2 35-6l9 1-4 2 17 2-30-1-10 3Z"/>
    </g>
  </g>
  <!-- Wind-shaped trees and lighthouse -->
  <g ${paint('417a61','163843')}>
    <use href="#${id}-pine" transform="translate(414 117) rotate(-12) scale(.73)"/>
    <use href="#${id}-pine" transform="translate(433 111) rotate(-9) scale(.56)"/>
    <use href="#${id}-pine" transform="translate(535 106) rotate(-8) scale(1.17)"/>
    <use href="#${id}-pine" transform="translate(565 105) rotate(7) scale(1.53)"/>
  </g>
  <path ${paint('81a96b','28555b')} d="M516 80q-6 0-8 5l12-2 4 2-1-3 7-2 10 1-5-5-9 1-4-2Zm19-8 10-9 7 2 10-5 8 6 7 1 1 4-23-3Z"/>
  <path ${paint('faf0d5','a0b7bb')} d="M441 114l10-65h24l9 66Z"/>
  <path ${paint('fffdf1','d4d9cb')} d="M442 113l10-63h9l-2 63Z"/>
  <path ${paint('aac8bc','476a76')} d="M471 54h5l8 59h-16l-2-42-1-14Z"/>
  <path ${paint('5f8679','2d4b5d')} d="M449 55l27 6-1-9h-25Z"/>
  <path fill="#214b46" d="M455 64q2-4 4 0v5h-4Zm-3 16q2-4 4 0v5h-4Zm-2 32V98q4-7 8 0v14Z"/>
  <path fill="#275650" d="M444 47h38l-1 4-4 1-1 3h-26l-2-3-4-1Zm9-5h20v5h-20Zm1-15h18v15h-18Z"/>
  <path fill="#f4cd80" d="M456 30h4v10h-4Zm6 0h5v10h-5Zm7 0h2v10h-2Z"/>
  <path stroke="#234845" stroke-width="1.5" fill="none" d="M463 22V9m-19 39v-8h38v8m-32 0v-8m26 8v-8m-8 8v-8m-10 8v-8m-14 4h38"/>
  <path fill="#16433e" d="M450 29v-2q6-1 11-10h4q4 9 11 10v2Z"/>
  <path ${paint('ca6337','914435')} d="M450 27q6-1 11-10h4q4 9 11 10Z"/>
  <path fill="#ffc067" d="m456 26 6-8-2 8Z"/>
  <g class="cs-lights" fill="#fff2a5">
    <path d="M455 64q2-4 4 0v5h-4Zm-3 16q2-4 4 0v5h-4Zm4-50h15v10h-15Z"/>
    <g class="cs-beacon">
      <path fill="${url('beam')}" d="M460 35 285 6l-9 57Z"/>
      <circle cx="463" cy="35" r="33" fill="${url('aura')}"/>
      <path d="M462 32 463 20l1 12 17 3-17 1-1 11-1-11-19-1Z"/>
    </g>
  </g>
  <!-- Keeper's cottage -->
  <path ${paint('fff2cd','89a5aa')} d="M474 110V93l10-10 36 2 9 9v16Z"/>
  <path ${paint('d0d4bb','53717a')} d="M493 94h36v16h-36Z"/>
  <path ${paint('b54e31','844237')} d="m469 95 14-14h37l13 14h-40l-10-10-10 10Z"/>
  <path fill="#f4975c" d="M483 81h37l3 3h-37l10 10Z"/>
  <path fill="#24514e" d="M480 110V98h7v12Zm18-13h5v7h-5Zm10 0h5v7h-5Zm10 0h5v7h-5Z"/>
  <path class="cs-lights" fill="#ffdf80" d="M498 97h5v7h-5Zm10 0h5v7h-5Zm10 0h5v7h-5Z"/>
  <path fill="none" ${paint('fff8d7','769099','stroke')} stroke-width="2" d="M399 116l48-8m-42 9v-7m10 6v-8m11 6v-8m11 6v-8"/>
  <!-- Basalt and grasses -->
  <path ${paint('194c47','122a39')} d="m318 174 24-8 10-10 13-3 1-6 14-4 11-15 18-7 20-10 14 3 45-3 53-4 59-17v100H306Z"/>
  <path ${paint('428263','1f4650')} d="M358 161l22-18 11-15 18-7 17-10 26-2 38-2 31 1 7-8 14 2 13-10 13 4 18-10 14 4v65l-44-10-20-6-36 9-28 3-29-8-23 7 7-10-12 3-8 9-15 2 12-12-17 9Z"/>
  <path ${paint('90ae66','355e5c')} d="M375 150l16-22 18-7 15-10 27-2 37-2 35 1 20-6-12 12-37 5 10-4-36 5-10 3-8-1-22 6 5-5-25 10 8-7-18 8Z"/>
  <path ${paint('efe1ab','76928a')} d="M461 109q-68 12-5 12 75 0 32 10-49 10-50 28l-19 4q-1-19 59-33 19-6-25-6-68-1 4-15Z"/>
  <path ${paint('2d6950','183646')} d="m375 168 28-19-4 9 13-8 15-3-14 12 14 4 15-5 15-15 12 1 4-9 18 1 16-9 11 2 12-9 21 4 18-13 31 9v70H372Z"/>
  <path ${paint('103e3b','0d2431')} d="M450 189q-6-11-21-16l12 2-10-9 12 6-1-11 6 6q6-17 15-12l12-11 14 2 7-9 8 2 11-4-2 4 16-1 7 4 17-13 20-1 27-10v72Z"/>
  <path ${paint('77a262','406665')} d="m451 164 11-12 6 1 5-7 15-3 7-8 8 3 10-5-1 5 16-2-15 4-12 6 1-5-15 10-13 1 3-3Zm55-40 22-9 16 1-11 4 9 1-13 3 4-4Zm-122 11 13-8-8 7Zm-1 6 12-5-6 6Z"/>
  <path ${paint('418065','1d4552')} d="M474 170q9-17 6-24 6 5 1 13l12-7-9 11 15-4-18 10Zm24-3 17-18-4 10 14-13-3 9 17-5-13 9 10 1-15 3Zm47-26 8-9 17-1-10 3 6 3Zm-187 25 8-9 16-3-11 7 7 2Z"/>
  <path ${paint('aac071','4d6b6e')} d="M367 157l13-8-6 7Zm20-10 8-7-3 6Zm7 1 12-11-4 7Zm30-16 12-5-6 5Zm31 3 6-4-4 4Zm49-10 7-2-5 4Zm20-11 10-7-5 7Zm-41 43 10-9-5 7Zm8 4 8-6-3 5Zm21-11 4-5-2 6Zm5 0 8-4-6 5Z"/>
  <path ${paint('f4c15f','b99759')} d="m421 115 9-2-5 3Zm8 3 5-2-1 2Zm25 9 9-1-6 2Zm27-13 13-1-7 2Zm-24 45 7-5-3 6Zm6 1 8-4-4 4Zm25-22 7-5-4 5Z"/>
  <path ${paint('f9f6d7','9bafb1')} d="M258 176q36-6 56-6l-6-3 22 1 18-4-18 8Zm57-14 28-2-12 3Zm26-8q11-8 16-1Z"/>
</g></g>
</svg>`
}
