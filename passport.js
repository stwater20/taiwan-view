import {lang,t} from './language.js?v=5'

const tr=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh
const root=lang==='en'?'/en/':lang==='ja'?'/ja/':'/'
const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const inks=['#216c68','#ba5937','#395f8b','#8b6431','#516d37','#8b4663']
const swell='M19 62q5-3 10 0t10 0 10 0 10 0 10 0 10 0M30 67q5-2 10 0t10 0 10 0 10 0'
const hills='M18 54l15-11 11 6 17-17 19 19M25 59l20-12 17 12M51 47l8-4 9 6 13 3'
const sun='<circle cx="31" cy="34" r="6" fill="currentColor"/>'
const solid=d=>'<path fill="currentColor" d="'+d+'"/>'
const lines=d=>'<path d="'+d+'"/>'
const sea=lines(swell)
// A small woodcut for each county, in local travelling order. The caption
// and playable stop come from the localized catalog, independent of the art.
const prints={
  臺北市:[0, sun+lines('M17 54l12-9 12 8 9-5M59 53l11-12 13 11M20 62h60M29 58V52h6v6m30 0v-7h8v7M51 29V17m-3 12v-5h6v5')+
    solid('M43 31h16l-2 5H45zm0 8h16l-2 5H45zm0 8h16l-2 5H45zm2 8h12l2 6H43z')],
  新北市:[1, lines('M17 36q37-4 58-9M26 35v5m26-10v7m15-8v5M18 57l10-8 20 13 10-5 3 1 19-15M25 65l7-3 7 4m16 1 15-9 6 3M44 46q0-10 8-10t8 10-8 10-8-10zm8-9q-7 10 0 19 7-9 0-19M48 57h8m-4 0v4')+
    solid('M20 45q0-6 6-6t6 6-6 6-6-6zm41-5q0-7 6-7t6 7-6 7-6-7z')],
  基隆市:[2, lines('M36 48V36h25v12m-21-6h3m4 0h3m4 0h3m-13-6v-4h12v4m-6-4v-8l7 2-7 2M23 39l4 2 4-3m35-6 4 2 3-3')+
    solid('M25 48l24 4 25-4-7 10H32Z')+sea],
  桃園市:[3, solid('M23 49l15-1 12-8-16-8 5-3 21 5 9-6q12-6 8 2L63 41l-6 21-6 3 2-19-12 7-4 9-4 1v-9z')+
    lines('M18 57h7m-2 5h5m36-9h17M64 58h10M20 43h9M35 39H22q2-4 5-3 0-5 5-5')],
  新竹市:[2, lines('M33 59V36l-14 6 12-9-1-14 5 14 12 8-14-5m25 23V43l-12 5 11-7-3-12 7 11 13 1-14 2m-39 7h7M38 48h5m20 2h12m-9 6h12')+sea],
  新竹縣:[0, sun+lines('M18 53l19-10 4 3M57 45l12-11 14 15M66 47l7-3m-50 12h8m34 0h14M50 54V27L35 54zm5-13v13h8')+
    solid('M32 58h37l-5 5H38z')+lines('M30 68h19m5 0h16')],
  苗栗縣:[5, Array.from({length:5},(_,i)=>'<path transform="rotate('+i*72+' 50 44)" d="M47 40C29 21 43 14 50 21 57 14 71 21 53 40M50 37v-5"/>').join('')+
    solid('M54 44a4 4 0 1 1-8 0 4 4 0 1 1 8 0M31 30q-10 1-10 10 9-3 10-10M69 30q10 1 10 10-9-3-10-10')],
  臺中市:[0, lines('M25 43q28-29 44-2l11-6v20l-11-6Q40 66 25 43zm12-8q9 10 0 16m-17-1 6-1m16-15 12-10 7 11m-7 19 7 5 4-8m-18-9h4m6 0h3m-11 5h2m-2-10h1M25 30a3 3 0 1 1-6 0 3 3 0 1 1 6 0M33 42h-1')+sea],
  彰化縣:[2, sun+lines('M43 59l4-22h10l4 22M44 37h16m-12 0v-7h8v7m-12-7 8-6 8 6zM20 57h59m-53-9 5 4 5-4m26-16 7-4m-7 8 10 1')+
    solid('M47 42h11l1 4H46zm-1 9h13l1 5H45z')+sea],
  南投縣:[4, sun+lines('M18 50l10-6 11 7M62 46l8-8 13 12M38 59h24M50 27V18m-5 20v-4h10v4m-11 9v-4h12v4m-13 12V48h14v11')+
    solid('M39 32l11-7 11 7zm-3 9 9-4h10l9 4zm-2 8 10-4h12l10 4z')+sea],
  雲林縣:[1, lines('M19 41q7 5 20-4h22q13 9 20 4l-7 7H26zM28 29q8 5 14 0l8-6 8 6q6 5 14 0l-7 7H35zM18 65h64M27 60h46m-42-3v-9m8 9v-9m22 9v-9m8 9v-9M27 35l-4-3m50 3 4-3')+
    solid('M46 59v-5a4 4 0 0 1 8 0v5z')],
  嘉義市:[3, lines(hills+'M23 62q22-18 54 1M28 66q23-14 44 0M37 68q14-9 27 0')+sun],
  嘉義縣:[1, lines('M37 49V34q0-8 13-8t13 8v15zm-3-7h-6v-6h8m28 6h7v-6h-7M37 49l-4 9h34l-4-9M40 58l-9 9m29-9 9 9M38 63h24M25 53V32l-7 17h12m45 4V31l8 18H70M42 52v3m8-3v3m8-3v3')+
    solid('M42 34h5v7h-5zm11 0h5v7h-5z')],
  臺南市:[1, lines('M18 57h64M32 57q1-14-5-25m0 0q1-11 9-10m-9 10q10-9 16 0m-16 0q10-2 12 7m-12-7q-9 1-10 8m10-8q-8-5-10 1M41 49h37M58 27v5m10 3 3-3m-24 3-4-4m31 11 4-1m-38 2-3-1')+
    solid('M45 48a13 13 0 0 1 26 0zM48 53h21')+sea],
  高雄市:[2, lines('M17 55h66M49 56l10-34 2 33m-2-33L21 55m37-24-26 24m23-16L42 55m17-33 20 33M61 37l10 18M28 38l6-8 5 4M24 43v-8')+sea],
  屏東縣:[0, lines('M26 44q15-27 37-5l4 4q12-9 13 0t-13 4Q43 66 26 44zm18-7 9 2 3 6-9 6-8-6zM33 38l6 7-6 3m23-3 6-2m-15 8v4m-3-18-3-5m12 7 5-4M19 35h6m2-6h5m32 28h14')+
    solid('M54 33q7-15 13-11l-6 15zM33 37q-10-6-11-13 10 1 17 10zM51 55q6 8 13 5l-4-8z')+sea],
  宜蘭縣:[3, sun+lines('M17 56h66M53 28l4 3 5-4m6 8 4 2 4-3')+
    solid('M23 55q9-12 18-11l6-7 7 3 8 10 8-5 8 10z')+sea],
  花蓮縣:[5, lines('M51 67Q42 37 37 38 26 36 21 23q14 0 22 10-2-11 11-14-10 14-4 17 14-11 27-3-17 1-23 10 14-6 21 6-20-5-25-2m-8-5q-12-1-20 9 19-7 24-3m3 14Q38 50 25 55l16 9m7 1q9-14 25-9L53 67M42 34l-9-5m14 2 2-6m7 11 9-3')],
  臺東縣:[1, lines('M45 54C5 13 93 6 56 54ZM48 54C32 12 69 12 52 54ZM35 33h30M36 41h28M43 58h15M28 43h-9q2-4 5-3 1-4 4-4m42 7q4-8 7 0 4-1 5 4H68M25 59h10m27 5h12')+
    solid('M46 61h9l-2 5h-5z')],
  澎湖縣:[2, lines('M46 40C28 15 10 41 46 58 75 44 64 23 50 37l-4 3m8 4C38 22 26 46 54 60 85 44 70 24 57 41l-3 3M24 27l4 2 5-3m30-3 4 3 5-3')+sea],
  金門縣:[1, lines('M20 40q10-6 9-16 6 10 21 10t21-10q-1 10 9 16l-6 5H26zM31 45v16m39-16v16m-45 0h50M36 40h29M30 66h40M38 50v5m25-5v5M46 44l4-4 4 4')+
    solid('M46 60v-9a4 4 0 0 1 8 0v9z')],
  連江縣:[5, lines('M21 60q14-3 22-10l10-1 15 5 10 6M45 49l1-15h7l2 15M42 34h16m-12 0v-8l4-4 4 4v8m-12-6 3-2h10l3 2M18 41h9m-5-4v9m9-17h7m-4-4v9m30 4h10m-5-5v10')+
    solid('M39 24a8 8 0 0 1-7-9 8 8 0 1 0 7 9')+sea]
}
const cities=Object.keys(prints)
const prefix='twview.passport.'
const memory=new Map()
let temporary=false

// Separate keys keep stamps from concurrent tabs. Save only the first Taiwan
// date per county, never a full record of cameras or playback times.
function dateFor(city){
  if(!temporary)try{
    const value=localStorage.getItem(prefix+city)
    if(/^\d{4}-\d{2}-\d{2}$/.test(value))memory.set(city,value)
    else memory.delete(city)
  }catch{temporary=true}
  return memory.get(city)
}
export function stampCount(){
  return cities.filter(dateFor).length
}
function change(city){
  if(book?.open)render()
  document.dispatchEvent(new CustomEvent('island-stamp',{detail:{city,count:stampCount()}}))
}
export function markVisit(c){
  const city=c?.cityZh||c?.city
  if(!c?.slug||c.offline||c.maintenance||!cities.includes(city)||dateFor(city))return
  const day=new Date(Date.now()+8*3600000).toISOString().slice(0,10)
  memory.set(city,day)
  if(!temporary)try{localStorage.setItem(prefix+city,day)}catch{temporary=true}
  change(city)
}
window.addEventListener('storage',e=>{
  if(e.key===null||e.key.startsWith(prefix))change(null)
})

const panorama=`<svg class="ppPanorama" aria-hidden="true" viewBox="0 0 430 148" fill="none">
  <circle cx="260" cy="78" r="38" fill="#f4c077"/>
  <path d="M0 138L55 125 73 126 152 87 175 94 208 80 249 97 278 85 329 95 430 58V148H0Z" fill="#c2d6be"/>
  <path d="M15 148L127 120 184 102 195 106 235 97 248 101 313 82 337 94 356 89 406 112 430 120V148Z" fill="#8eb6a2"/>
  <path d="M58 148L157 123 177 128 239 108 255 114 309 97 368 103 384 98 430 120V148Z" fill="#559789"/>
  <path d="M83 148H430V117H286L227 127 217 131Z" fill="#d7e8d8"/>
  <path d="M288 121h57m4 0h12m-72 4h45m-80 5h43m14 5h79m-156 1h23m24 6h78" stroke="#faf6de" stroke-width="2"/>
  <path d="M264 148L331 139 373 123 393 106 409 89 430 85V148Z" fill="#236659"/>
  <g class="ppAir" transform="translate(0 7)">
  <path d="M94 51q36-42 84-25t-8 36Q135 43 237 16" stroke="#3d7365" stroke-dasharray="3 5" stroke-linecap="round"/>
  <path d="M232 16l32-8-17 19-4-9zM315 37q6-5 12 1 5-7 13-6-9 2-13 10-7-6-12-5m-13 13q5-3 10 1 3-5 8-4-5 1-8 7-5-4-10-4" fill="#21675e"/>
  <path d="M246 18l14-8" stroke="#eff2d9"/>
  </g>
</svg>`

let book,cameras=[]
function destination(city,index){
  const places=cameras.filter(c=>(c.cityZh||c.city)===city)
  const stop=places.find(c=>!c.offline&&!c.maintenance)
  const title=escape(places[0]?.city||city)
  return {city,index,stop,title,date:dateFor(city)||''}
}
function stamp({city,index,stop,title,date}){
  const [ink,woodcut]=prints[city]
  const status=date?tr('已收集','Collected','獲得済み'):tr('未收集','Uncollected','未獲得')
  const target=escape(stop?.name||tr('暫停直播','Offline','配信休止中'))
  const label=[title,status,date,target].filter(Boolean).join(' · ')
  const tag=stop?'a':'span'
  const href=stop?'href="'+root+'#watch='+encodeURIComponent(stop.slug)+'"':'role="img"'
  const serial=String(index+1).padStart(2,'0')
  const angle=[-6,5,-2,7,-4,2][index%6]
  return `<${tag} class="ppStamp ${date?'ppEarned':''}" ${href} title="${target}" aria-label="${label}"
      style="--pp-ink:${inks[ink]};--pp-tilt:${angle}deg">
    <svg aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
      <circle cx="50" cy="50" r="46" stroke-dasharray="${date?'none':'3 4'}"/>
      <circle cx="50" cy="50" r="42" stroke-width="1"/>
      ${woodcut}
      <text x="50" y="81" text-anchor="middle" fill="currentColor" stroke="none">${date?date.slice(2).replaceAll('-','.'): 'Nº '+serial}</text>
    </svg>
    <strong>${title}</strong>
    <small>${stop&&date?'✓ '+status:target}</small>
  </${tag}>`
}
function render(){
  const ordered=cities.map(destination).sort((a,b)=>b.date.localeCompare(a.date))
  const count=ordered.filter(entry=>entry.date).length
  const complete=count===cities.length
  const caughtUp=count>0&&ordered.every(entry=>entry.date||!entry.stop)
  const headline=complete?tr('環島完成！','All stamps collected!','台湾一周達成！'):tr('探索護照','Island passport','旅のパスポート')
  const hint=complete?tr('點選郵戳，重遊台灣各地。','Pick a stamp to revisit a place.','スタンプを選ぶと、あの景色にもう一度。'):
    caughtUp?tr('已集滿目前開放的郵戳！','You’ve collected every stamp available now!','現在獲得できるスタンプをすべて集めました！'):
    tr('選一枚郵戳，播放直播就能蓋章。','Pick a stamp. Play the live view to collect it.','スタンプを選び、ライブを再生すると獲得できます。')
  const privacy=temporary?tr('瀏覽器未允許儲存，新郵戳只保留到離開這一頁。','Storage unavailable. New stamps last until you leave this page.','保存できないため、新しいスタンプはページを離れると消えます。'):
    tr('免登入，郵戳只存在這台裝置的瀏覽器裡。','No sign-in. Stamps stay in this browser on this device.','ログイン不要。スタンプはこの端末のブラウザにのみ保存されます。')
  const focus=book.querySelector(':focus')?.getAttribute('href')
  const offset=book.open?book.querySelector('.ppScroll').scrollTop:0
  book.innerHTML=`<div class="ppCover">
      ${panorama}
      <button type="button" class="ppClose" aria-label="${t('關閉')}" autofocus>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 4l12 12M4 16L16 4"/></svg>
      </button>
      <h2 id="passportTitle">${headline}</h2>
      <p id="passportHint">${hint}</p>
      <div class="ppTally"><strong>${count} / ${cities.length}</strong>
        <progress max="${cities.length}" value="${count}" aria-label="${tr('已收集的郵戳','Collected stamps','獲得スタンプ数')}"></progress>
      </div>
    </div>
    <div class="ppScroll">
      <div class="ppGrid">${ordered.map(stamp).join('')}</div>
      <div class="ppPrivacy"><p>${privacy}</p>
        <button type="button" class="ppClear" ${count?'':'disabled'}>${tr('清除郵戳','Clear stamps','スタンプを消去')}</button>
      </div>
    </div>`
  book.querySelector('.ppClose').onclick=()=>book.close()
  if(book.open){
    book.querySelector('.ppScroll').scrollTop=offset
    const target=Array.from(book.querySelectorAll('a')).find(a=>a.getAttribute('href')===focus)
    const control=target||book.querySelector('.ppClose')
    control.focus({preventScroll:true})
  }
  book.querySelector('.ppClear').onclick=()=>{
    if(!window.confirm(tr('確定清除所有郵戳嗎？收藏會保留。','Clear all passport stamps? Your favorites will be kept.','スタンプをすべて消去しますか？お気に入りは残ります。')))return
    for(const city of cities)try{localStorage.removeItem(prefix+city)}catch{temporary=true}
    memory.clear()
    change(null)
    book.querySelector('.ppScroll').scrollTop=0
  }
}
export function openPassport(catalog){
  cameras=catalog
  if(!book){
    book=document.createElement('dialog')
    book.id='islandPassport'
    book.setAttribute('aria-labelledby','passportTitle')
    book.setAttribute('aria-describedby','passportHint')
    book.onclick=e=>{
      if(e.target.closest('a.ppStamp')&&!e.altKey&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey)book.close()
      if(e.target!==book)return
      const b=book.getBoundingClientRect()
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)book.close()
    }
    document.body.append(book)
  }
  render()
  if(!book.open)book.showModal()
}
