import {lang,t} from './language.js?v=5'
import {pickNow} from './picks.js?v=1'
import {weatherIndex} from './weather-filter.js?v=9'
import {observe} from './weather-source.js?v=8'
import {say,duoLabel,cardLabel,postcard,journalIcon as glyph,action} from './keepsakes.js?v=1'

export function installNow({cams,icon,cover,play,compare}){
  const panel=document.createElement('dialog')
  panel.id='nowPanel'
  panel.setAttribute('aria-labelledby','nowTitle')
  const heading=say('此刻推薦','Right now','いまのおすすめ')
  panel.innerHTML=`<div class="nowMast">
    <div><small></small><h2 id="nowTitle">${heading}</h2></div>
    <button class="iconBtn" autofocus data-close aria-label="${t('關閉')}">${icon('x')}</button>
  </div>
  <div class="nowList"></div>
  <div class="nowFoot"><p>${say('依台灣時間與附近測站挑選。照片為示意，點開看現場。','Picked by Taiwan time and nearby observations. Tap a photo to watch live.','台湾時間と付近の観測をもとに選んでいます。写真を押すとライブ映像が開きます。')}</p>
    <button class="primary" id="nowPair" hidden>${glyph('pair')}${duoLabel}</button>
  </div>`
  document.body.append(panel)
  const list=panel.querySelector('.nowList'),pair=panel.querySelector('#nowPair')
  const index=weatherIndex(cams,observe,update)
  const time=new Intl.DateTimeFormat(lang,{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Taipei'})
  let picks=[],timer
  function update(){
    if(!panel.open||document.hidden)return
    const now=new Date()
    panel.querySelector('small').textContent='TAIWAN  /  '+time.format(now)
    const next=pickNow(cams,new Map([...index.reports].map(([c,obs])=>[c.slug,obs])),now,lang)
    if(next.length&&next.length===picks.length&&next.every((p,i)=>p.camera===picks[i].camera&&p.reason===picks[i].reason))return
    const focused=document.activeElement
    const restore=list.contains(focused)?focused.dataset.action:null
    picks=next
    pair.hidden=picks.length<2
    list.innerHTML=picks.map(({camera:c,reason,tag},i)=>`<div class="nowScene">
      <button class="nowPlay" data-action="watch${i}" data-now="${i}" aria-label="${t('收看')+c.name}">
        <span class="nowPhoto">${cover(c,false)}<i>${icon('play')}</i></span>
        <span class="nowText"><small>${c.city} · ${c.district}</small><strong>${c.name}</strong>
        <span>${icon(({night:'moon',cloud:'layers',rain:'droplet',sun:'sun',dusk:'sun-medium',dawn:'sun-medium'})[tag]||'compass')}${reason}</span></span>
      </button>
      <div class="nowTools">
        <a data-action="story${i}" href="./camera/${c.slug}/">${t('閱讀故事')}${icon('arrow-right')}</a>
        <button data-action="card${i}" data-card="${i}">${glyph('card')}${cardLabel}</button>
      </div></div>`).join('')
    if(!picks.length)list.textContent=t('找不到符合的鏡頭')
    if(restore)list.querySelector('[data-action="'+restore+'"]')?.focus({preventScroll:true})
  }
  pair.onclick=()=>{panel.close();compare(picks.slice(0,2).map(p=>p.camera))}
  list.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if('card' in b.dataset){postcard([picks[b.dataset.card].camera]);return}
    const {camera:c}=picks[b.dataset.now]
    panel.close()
    action('recommendation_start',c.slug)
    play(c)
  }
  panel.onclose=()=>{clearInterval(timer);index.stop()}
  document.addEventListener('visibilitychange',update)
  document.querySelector('#openNow').onclick=()=>{
    action('recommendations_open')
    panel.showModal()
    index.start()
    update()
    timer=setInterval(update,30000)
  }
}
