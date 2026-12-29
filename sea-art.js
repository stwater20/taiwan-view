// Sperm whales blow forwards at an angle from a single vent near the brow.
export function oceanWhale() {
  return `<svg xmlns="http://www.w3.org/2000/svg" class="tv-whale" aria-hidden="true" focusable="false"
    width="110" viewBox="0 0 180 85" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <style>
      .tv-whale{display:block;max-width:100%;height:auto;pointer-events:none}
      .tv-whale .tw-moon{opacity:var(--night,0)}
      @media(prefers-reduced-motion:no-preference){
        .tv-whale .tw-back{transform-origin:96px 53px;animation:tw-surface 8s -.7s ease-in-out infinite}
        .tv-whale .tw-flukes{transform-origin:140px 36px;animation:tw-lift 8s -.7s ease-in-out infinite}
        .tv-whale .tw-breath{transform-origin:36px 30px;animation:tw-exhale 8s -.7s ease-out infinite}
        .tv-whale .tw-ripple{animation:tw-current 4s ease-in-out infinite alternate}
        .tv-whale .tw-foam{animation:tw-current 3s -1s ease-in-out infinite alternate-reverse}
        @keyframes tw-surface{
          0%,100%{transform:translateY(0)}
          12%{transform:translateY(-1px) rotate(1deg)}
          60%{transform:translateY(3px) rotate(-2deg)}
        }
        @keyframes tw-lift{0%,100%{transform:rotate(2deg)}55%{transform:rotate(-8deg)}}
        @keyframes tw-exhale{
          0%,100%{transform:scale(.12);opacity:0}
          5%{opacity:1}
          12%{transform:scale(1);opacity:1}
          31%{transform:translate(-5px,-2px) scale(1.04);opacity:0}
        }
        @keyframes tw-current{from{transform:translateX(-3px)}to{transform:translateX(4px)}}
      }
    </style>
    <g class="tw-ripple">
      <path fill="#39777c" opacity=".17" d="M16 57Q68 47 149 54L135 57 157 60Q101 68 30 64L44 61Z"/>
      <path stroke="#468f90" stroke-width="1.5" d="M6 53l11-1m-4 13q10 1 15 0m95-16 18-1m7 0 4 .5m-13 7 25-1m5 0h4"/>
      <path stroke="#fffbe5" stroke-width="1.9" d="M10 51h6m119-5h9m10 6 10-.5"/>
    </g>
    <g class="tw-back">
      <g class="tw-flukes">
        <path fill="#235565" stroke="#183f50" stroke-width="1.6" d="M134 38Q144 26 134 24Q124 22 115 9Q133 7 145 20Q154 8 173 8C167 15 166 23 152 26Q146 27 142 39Z"/>
        <path fill="#549693" d="M117 10Q135 10 145 22Q155 10 171 9Q159 13 150 22L144 26Q136 16 117 10Z"/>
        <path stroke="#acd0bc" stroke-width="1.3" d="M122 11q10 1 16 7m18-3 8-4m-17 15 5-5"/>
        <path class="tw-moon" stroke="#d0fcfc" stroke-width="2" d="M118 9q15 0 23 8m9-2q9-7 21-7M134 24Q144 26 137 34"/>
      </g>
      <path fill="#205264" stroke="#193f50" stroke-width="1.7" d="M143 36Q132 61 83 63Q49 65 28 55L26 51Q20 50 23 36Q24 29 33 29C65 24 81 34 101 35C107 35 109 30 113 33L118 37L123 36L126 38L130 37L132 38L137 34"/>
      <path fill="#387b80" d="M24 45Q22 33 30 31C60 24 80 35 103 36L112 33Q114 38 121 40C87 46 64 33 35 41Z"/>
      <path fill="#71a79b" d="M26 36Q26 31 37 30Q56 27 76 33L56 32Q35 32 26 36Z"/>
      <path fill="#f9e4b9" d="M26 51Q45 52 53 47Q53 52 68 54Q93 59 118 53Q90 69 44 59Q27 56 26 51Z"/>
      <path stroke="#143745" stroke-width="1.7" d="M26 51Q43 52 51 48"/>
      <path stroke="#c7d9bd" stroke-width="1.3" d="M31 32l11-2m6 0h4m17 3 7 1m30 2 5-2m-36 8 4-3m1 4 4-3m2 4 3-3m3 4 2-2"/>
      <path stroke="#efbe74" stroke-width="1.5" d="M31 40l3-2m0 3 3-2m62 7 2-1m5 0 2-1"/>
      <circle cx="57" cy="46" r="2.5" fill="#0e2a39" stroke="#ffe3a4" stroke-width="1.4"/>
      <circle cx="57.7" cy="45.2" r=".8" fill="#fffee9"/>
      <path fill="#2d6975" stroke="#183f50" stroke-width="1.5" d="M66 50Q64 59 87 63Q89 59 76 51"/>
      <path stroke="#6c9e96" stroke-width="1.5" d="M69 53q3 5 13 7"/>
      <path class="tw-moon" stroke="#bdf6ef" stroke-width="2" d="M22 44Q21 31 31 29C60 23 84 36 101 35Q108 34 112 32M115 34l3 3 5-1"/>
      <g class="tw-breath">
        <path fill="#549a9a" opacity=".65" d="M37 29Q32 11 16 16Q27 7 37 29Z"/>
        <path fill="#fffef0" d="M36 31Q28 15 16 17C8 18 12 10 18 12Q30 13 36 31ZM37 29Q32 12 24 9Q21 5 27 6Q35 9 37 29Z"/>
        <path stroke="#fffef0" stroke-width="2.4" d="M39 19l1-5m-16 7-2-1m-12 2-1 1M35 8l-1-2"/>
      </g>
    </g>
    <g class="tw-foam" stroke-width="2.2">
      <path stroke="#458289" d="M20 60q12-3 21 0t16 0m37 3q12-4 22-3t15-1m-76 9 21 1m7 0 8-.5m18-2h14"/>
      <path fill="#fffbe6" d="M14 58Q25 55 18 49Q26 50 27 56Q30 51 35 57L46 60Q28 57 14 58ZM95 62Q117 56 121 49L122 54Q128 48 135 51L129 55Q135 54 143 58Q128 55 117 59Z"/>
      <path stroke="#ffffef" d="M13 46l3 1m17 10q11 0 15 3t15 1m38-1q8-3 17-3m10-10 2-2m-3 15 13-1m-91 7 16 1m15 0h8m16-3 12-1m-46 12h15"/>
      <path stroke="#eebd72" d="M28 68h7m55 5 7-.5m47-10 8-1"/>
    </g>
  </svg>`
}
