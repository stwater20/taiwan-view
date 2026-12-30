import {lang} from './language.js?v=5'
import {markVisit,openPassport,stampCount} from './passport.js?v=1'
import {sceneLink} from './pair.js?v=1'

export const say=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh
export const home=new URL(lang==='en'?'/en/':lang==='ja'?'/ja/':'/',location.origin)
export const cardLabel=say('做明信片','Postcard','絵はがき')
export const duoLabel=say('雙景同看','Two views','2画面')
export const passportLabel=say('探索護照','Passport','旅のパスポート')
export const journalIcon=kind=>'<svg class="ic" aria-hidden="true" viewBox="0 0 24 24">'+({
  card:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 16 5-5 5 5m-1-2 2-2 3 3M16 7h3v4h-3z"/><circle cx="11" cy="9" r="1"/>',
  pair:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M12 4v16M2 16l5-5 5 6m0 0 4-4 6 5"/><circle cx="17" cy="9" r="1.4"/>',
  book:'<rect x="4" y="2" width="16" height="20" rx="2.5"/><circle cx="12" cy="10" r="4.3"/><path d="M8.5 17.5h7M8 10h8m-4-4q-3 4 0 8 3-4 0-8"/>'
})[kind]+'</svg>'

// Forward only public place IDs and explicit actions if the host has an
// analytics integration. Do not add tracking scripts, local IDs or coordinates.
export function action(name,slug){
  const data={page_language:lang,...(slug?{place:slug}:{})}
  if(typeof window.gtag==='function')window.gtag('event',name,data)
  else if(window.zaraz?.track)window.zaraz.track(name,data)
  else if(Array.isArray(window.dataLayer))window.dataLayer.push({event:name,...data})
}
document.addEventListener('island-action',e=>action(e.detail.action,e.detail.slug))
export function visit(c){
  markVisit(c)
}
export function book(catalog){
  action('passport_open')
  openPassport(catalog)
}
export function bindStamps(){
  function render(){
    for(const counter of document.querySelectorAll('[data-stamps]')){
      const count=stampCount()
      counter.textContent=count+' / 22'
      counter.closest('button').setAttribute('aria-label',passportLabel+' · '+count+' / 22')
    }
  }
  render()
  document.addEventListener('island-stamp',render)
  window.addEventListener('pageshow',render)
  window.addEventListener('storage',render)
  return render
}
export async function postcard(cameras){
  const url=sceneLink(cameras,home,true)
  try{
    const {openPostcard}=await import('./postcard.js?v=1')
    action('postcard_open',cameras[0].slug)
    await openPostcard(cameras,url)
  }catch{
    window.prompt(say('明信片暫時無法開啟，可以先複製風景連結。','Postcard unavailable. Copy this view instead.','絵はがきを表示できません。リンクをコピーできます。'),url)
  }
}
