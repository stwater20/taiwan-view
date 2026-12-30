// A screen-printed city from across the river. All geometry lives in this SVG.
export function river() {
  let state=823
  function rnd(){state=(state*16807)%2147483647;return state/2147483647}
  function skyline(depth){
    let x=0, shapes='',windows=''
    while(x<603){
      const w=10+Math.round(32*rnd()),h=Math.floor(8+rnd()*(depth===1?38:26))
      const y=depth===1?124-h:136-h
      shapes+=`M${x} 139V${y}h${w}V139Z`
      if(rnd()>.65)shapes+=`M${x+w/2} ${y}v-5h6v5Z`
      for(let l=x+4;l<x+w-4;l+=6){
        for(let j=y+4;j<132;j+=6)if(rnd()>.52)windows+=`M${l} ${j}h3`
      }
      x+=w+Math.round(rnd()*3)
    }
    return `<path d="${shapes}" fill="var(--r${depth})"/><path d="${windows}" stroke="#ffdc94" stroke-width="2.3" class="rLights"/>`
  }
  let ripples=''
  for(let i=0;i<110;i++){
    const x=Math.round(600*rnd()),y=Math.round(150+rnd()*39)
    ripples+=`M${x} ${y}h${Math.round(2+rnd()*14)}`
  }
  return `<svg class="river" aria-hidden="true" viewBox="0 0 600 190" preserveAspectRatio="none" width="600" height="190">
    <defs>
      <linearGradient id="rvLight" x2="0" y2="1"><stop stop-color="#ffc96a"/><stop offset="1" stop-color="#f29753"/></linearGradient>
      <linearGradient id="rvWater" x2="0" y2="1"><stop stop-color="var(--r1)"/><stop offset="1" stop-color="var(--r0)"/></linearGradient>
      <path id="rvFloor" d="M-14 0h28l-3 10h-22Z" fill="var(--r2)" stroke="var(--r1)" stroke-width="1"/>
      <g id="rvStack"><use href="#rvFloor"/><path class="rLights" stroke="#ffe397" stroke-width="1.6" d="M-11 3H8M-9 6H2m2 0h4"/></g>
    </defs>
    <g opacity="var(--night)" fill="#ffe2a6">
      <path d="M177 9a26 26 0 1 0 28 37 27 27 0 0 1-28-37"/>
      <path d="m275 26 2 7 7 2-7 1-2 7-2-7-7-1 7-2ZM520 49l1 5 5 2-5 1-1 5-1-5-5-1 5-2Z"/>
      <circle cx="86" cy="38" r="1.6"/><circle cx="373" cy="54" r="2"/><circle cx="249" cy="53" r="1.4"/><circle cx="327" cy="16" r="1.8"/>
    </g>
    <g opacity="calc(1 - var(--night))"><circle cx="191" cy="66" r="45" fill="#ffd485" opacity=".25"/><circle cx="191" cy="66" r="36" fill="url(#rvLight)"/></g>
    <path d="M0 48l42 18 31-2 89 24 44-7 67 10 47-14 17 4 36-10 16 3 73-27 25 10 53-7 60-26v122H0" fill="var(--r0)"/>
    <path class="rMist" fill="#fff4cf" opacity=".48" d="M26 69h238l-76-5-24-5-18 3-12-5-12 4ZM267 86h266l-90-6-33-9-33 3-27-4-28 10Z"/>
    ${skyline(1)}
    <g transform="translate(411 0)">
      <path d="M-20 135l10-45h20l10 45ZM-6 30V19h12v11ZM-2 20V3h4v17Z" fill="var(--r2)"/>
      ${Array.from({length:8},(_,i)=>`<use href="#rvStack" y="${28+i*9}"/>`).join('')}
      <path d="M3 29H9l1 72 4 29H4Z" fill="#081e26" opacity=".32"/>
      <circle class="rLights" cx="0" cy="4" r="2.3" fill="#ffac63"/>
    </g>
    ${skyline(2)}
    <path fill="var(--r2)" d="M0 74q60 18 89 36l81 29H0ZM600 65l-43 32-91 41h134Z"/>
    <path d="M0 137h600v53H0Z" fill="url(#rvWater)"/>
    <path d="${ripples}" stroke="#fff0b5" stroke-width="1.3" opacity=".47" class="rRipple"/>
    <path d="M0 137h600" stroke="var(--r2)" stroke-width="7"/>
    <g fill="none" stroke="var(--r2)" stroke-width="5">
      <path d="M79 150V73M293 150V73M15 129h344"/>
      <path stroke-width="1.8" d="M14 122q42-14 65-49c38 67 173 67 214 0q30 39 66 49M53 99v31m45-34v34m18-22v22m23-14v14m135-35v35m-18-24v24m-23-14v14"/>
    </g>
    <path stroke="#ffe8b9" stroke-width="1.7" d="M12 130h354" class="rLights"/>
    <g class="rFerry"><path d="M220 149h60l-9 9h-44Z" fill="var(--r2)"/><path fill="#fff3c8" d="M232 149v-11h30l7 11Z"/><path fill="#c97742" d="M228 138h37v3h-37Z"/><path stroke="#344f4f" stroke-width="4" stroke-dasharray="6 3" d="M234 145h29"/><path stroke="#fff" d="M176 159h92m-52 4h25" opacity=".8"/></g>
    <path d="M0 154q67-18 173 23l53 13H0ZM600 122l-72 19-47 24-140 25h259Z" fill="var(--r2)"/>
  </svg>`
}
