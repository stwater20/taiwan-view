const button=document.querySelector('.reelInfo button')
const label=button.querySelector('span'),original=label.textContent
const url=document.querySelector('link[rel="canonical"]').href
let timer
button.hidden=false
button.onclick=async()=>{
  if(navigator.share){
    try{await navigator.share({title:document.title,url});return}
    catch(e){if(e.name==='AbortError')return}
  }
  try{
    await navigator.clipboard.writeText(url)
    label.textContent=button.dataset.success
    clearTimeout(timer)
    timer=setTimeout(()=>label.textContent=original,2100)
  }catch{window.prompt(button.dataset.copy,url)}
}

const video=document.querySelector('.reelPlayer video')
const play=document.querySelector('.reelStart')
play.hidden=false
play.onclick=()=>video.play().catch(()=>video.focus())
video.addEventListener('play',()=>{
  play.hidden=true
  if(document.activeElement===play)video.focus({preventScroll:true})
})
video.addEventListener('ended',()=>play.hidden=false)
video.addEventListener('loadedmetadata',()=>{
  // Some players ignore the default subtitle when the browser's UI
  // language differs from this page. Keep a viewer's own track choice.
  const tracks=[...video.textTracks]
  const local=tracks.find(t=>t.language===document.documentElement.lang)
  if(local&&!tracks.some(t=>t.mode==='showing'))local.mode='showing'
},{once:true})
