import {readPair} from '../pair.js'
export function trailer({cameras,page,tr,id,home,abs,icon}){
  const here=home[1]+'trailer/'
  const title=tr('島嶼此刻｜20 秒看台灣，從三仙台到阿里山','Taiwan View in 20 seconds | From Sanxiantai to Alishan','Taiwan View｜三仙台から阿里山へ、20秒で旅する台湾')
  const description=tr('想看三仙台的海，還是阿里山的雲？跟著插畫看 20 秒的台灣，再親手選兩地直播，做一張風景明信片。','Start by the sea at Sanxiantai and climb into the clouds at Alishan. Watch this short film, then pair two live cameras and make an illustrated postcard.','三仙台の海から阿里山の雲へ。20秒の映像を見たら、台湾のライブカメラを二つ選んで、あなただけの絵はがきを作りましょう。')
  const label=tr('20 秒短片','Short film','ショートムービー')
  const image='/assets/island-now.jpg'
  const video='/assets/island-now.mp4'
  const pair='sanxiantai,ogasawara-lookout'
  const available=readPair(cameras,pair)
  const cta=available?
    tr('一起看三仙台和阿里山','See both places live','三仙台と阿里山を同時に見る'):
    tr('探索此刻推薦','See today’s picks','いまのおすすめを見る')
  const body=`<section class="reel">
    <div class="reelPlayer">
    <video playsinline controls preload="none" width="720" height="1280" poster="${image}" aria-label="${title}">
      <source src="${video}" type="video/mp4">
      <track kind="subtitles" label="English" srclang="en" src="/assets/island-now.en.vtt"${id==='en'?' default':''}>
      <track kind="subtitles" label="日本語" srclang="ja" src="/assets/island-now.ja.vtt"${id==='ja'?' default':''}>
      <a href="${video}">${label}</a>
    </video>
      <button hidden class="reelStart" aria-label="${tr('播放短片','Play film','動画を再生')}">${icon('play')} 0:20</button>
    </div>
    <div class="reelInfo">
      <span>TAIWAN VIEW &nbsp; / &nbsp; 00:20</span>
      <h1>${tr('這一刻，想去哪裡？','Where to, right now?','いま、どこへ行こう？')}</h1>
      <p>${description}</p>
      <div><a class="primary" href="${home[1]}${available?'?pair='+pair:'?mode=now'}">${icon('play')}${cta}</a>
        <button hidden type="button" data-success="${tr('已複製連結','Copied','コピーしました')}" data-copy="${tr('複製短片連結','Copy film link','リンクをコピー')}">${icon('share-2')}<span aria-live="polite">${tr('分享短片','Share film','共有')}</span></button>
      </div>
    </div>
  </section>`
  const schema=[{
    '@type':'VideoObject',name:title,description,thumbnailUrl:abs(image),contentUrl:abs(video),
    url:abs(here),duration:'PT20S',inLanguage:'zh-Hant',uploadDate:'2026-12-31',
    captionLanguage:['en','ja'],isFamilyFriendly:true
  }]
  page({title,description,crumbs:[home,[label,here]],image,body,schema,trailer:true})
}
