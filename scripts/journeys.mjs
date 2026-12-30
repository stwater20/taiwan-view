// Each permanent URL is present in the original document, even without JS.
const icon=name=>`<svg class="ic" aria-hidden="true"><use href="/assets/icons.svg#${name}"></use></svg>`
const themed=[
 ['sunrise','ogasawara-lookout','日出','Sunrise','日の出','在山稜等第一道光','First light on the ridges','稜線に差す朝の光'],
 ['sunset','anping-sunset-platform','夕陽','Sunset','夕日','從西岸看日落','Dusk on the west coast','西海岸の日暮れ'],
 ['night-view','xiangshan','夜景','After dark','夜景','從街燈看到星空','City lights and starry skies','街の明かりと星空'],
 ['sea-of-clouds','eryanping-trail','雲海','Cloud seas','雲海','沿著稜線看雲流動','Mists along the ridges','山々を渡る雲'],
 ['rain','shifen-falls','雨景','Rain','雨の風景','現在台灣哪裡在下雨？','Where is it raining now?','いま雨が降っている場所'],
 ['snow','wuling-pass','雪景','Snow','雪景色','看看合歡山有沒有下雪','Check the high peaks for snow','合歓山の雪を確かめる'],
 ['weather','chishang-heaven-road','各地天氣','Local weather','各地の天気','比一比山海之間的天氣','From the peaks to the shore','山と海の空模様']
]
const firstStops=['taipingshan','xiangshan','jiufen','ita-thao-pier','duoliang-station','sanxiantai','ogasawara-lookout','anping-sunset-platform','keelung-plaza','nanliao-coast','shihmen-reservoir','lala-mountain']
const esc=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
function destinations(cameras,id,prefix){
  const t=(...values)=>values[['zh','en','ja'].indexOf(id)]
  const list=firstStops.map(slug=>cameras.find(c=>c.slug===slug)).filter(c=>c&&!c.offline&&!c.maintenance)
  return `<section class="destinations" aria-labelledby="stopsHeading">
    <div class="journeyHead"><h2 id="stopsHeading">${t('精選景點','Places to explore','おすすめの旅先')}</h2>
      <a href="${prefix}/places/">${t('所有縣市','All places','全エリア')} ${icon('arrow-right')}</a>
    </div>
    <div class="stops">${list.map(c=>`<div class="stopTile"><a class="stop" href="${prefix}/camera/${c.slug}/">
      <img src="/${c.photo}" loading="lazy" alt="" width="76" height="56">
      <span><small>${esc(c.city)} · ${esc(c.district)}</small><strong>${esc(c.name)}</strong></span>${icon('chevron-right')}</a>
      <button type="button" hidden data-stop="${c.slug}" aria-haspopup="dialog" aria-label="${t('播放','Watch','ライブ再生')} · ${esc(c.name)}">${icon('play')}</button></div>`).join('\n')}</div>
  </section>`
}
export function journeys(cameras,id,prefix){
  const t=(...values)=>values[['zh','en','ja'].indexOf(id)]
  return `<section id="journeys" aria-labelledby="journeyHeading" tabindex="-1">
    <div class="journeyBook">
      <div class="journeyHead"><div><p>TAIWAN &nbsp; / &nbsp; ${t('主題旅行','Field guide','テーマの旅')}</p>
        <h2 id="journeyHeading">${t('跟著天色去旅行','Follow the light','空の色をたどる旅')}</h2></div>
        <a class="returnMap" href="#top">${icon('map')}${t('回地圖','Back to map','地図へ')}${icon('chevron-up')}</a>
      </div>
      <div class="mobileHorizon"></div>
      <div class="journeyGrid">
        ${themed.map(([key,slug,...strings])=>{
          const c=cameras.find(c=>c.slug===slug)
          return `<div class="journeyTile"><a class="journey" href="${prefix}/${key}/">
            <img src="/${c.photo}" loading="lazy" alt="" width="640" height="360">
            <span><strong>${t(...strings)}</strong><small>${t(...strings.slice(3))}</small></span>${icon('arrow-right')}
          </a>
          <button type="button" hidden data-journey="${key}" aria-haspopup="dialog" aria-label="${t('預覽','Preview','プレビュー')} · ${t(...strings)}">
            ${icon('list-video')}${t('預覽','Preview','プレビュー')}
          </button></div>`
        }).join('\n')}
      </div>
      ${destinations(cameras,id,prefix)}
      <div class="journeyFoot">
        <span>${t('照片為景點示意，實景請看直播。','Scenic photos are illustrative. Open a stream for current views.','写真はイメージです。現在の様子はライブ映像でご確認ください。')}</span>
        <a href="${prefix}/trailer/">${t('20 秒短片','20-second film','20秒ムービー')}</a>
        <a href="${prefix}/#about">${t('資料來源','Credits','出典')}</a>
        <a href="https://sectools.tw/?utm_source=taiwan-view&amp;utm_medium=referral&amp;utm_campaign=journeys_${id}" rel="noopener" target="_blank">SecTools.tw</a>
        <a href="#top">${t('回到地圖','Map','地図へ')} ${icon('chevron-up')}</a>
      </div>
    </div>
  </section>`
}
