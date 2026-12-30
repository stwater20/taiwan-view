import {watchWeather} from './weather.js?v=16'
import {t} from './language.js?v=5'
export function floatingPlayers({frame,icon,openPlayer,toast}){
  const root=document.querySelector('#floats')
  const clamp=(n,max)=>Math.min(Math.max(6,n),Math.max(6,max-6))
  let top=1
  function move(box,x,y){
    box.style.left=clamp(x,root.clientWidth-box.offsetWidth)+'px'
    box.style.top=clamp(y,root.clientHeight-box.offsetHeight)+'px'
  }
  const subscriptions=new WeakMap()
  function removeBox(box){
    subscriptions.get(box)?.()
    box.remove()
  }
  function closeAll(){for(const box of [...root.children])removeBox(box)}
  function launch(c,from){
    const prior=document.getElementById('float-'+c.id)
    if(prior){prior.style.zIndex=++top;return}
    const limit=root.clientWidth<580?2:4
    if(root.children.length>=limit){removeBox(root.firstElementChild);toast(t('已關閉最早開啟的浮動視窗'))}
    const box=document.createElement('section')
    box.className='floatingPlayer surface'
    box.id='float-'+c.id
    box.innerHTML='<div class="grab"><span>'+c.name+'</span><a title="'+t('在 YouTube 收看')+'" aria-label="'+t('在 YouTube 收看')+'" href="'+c.source+'" target="_blank" rel="noopener">'+icon('play')+'</a><button title="'+t('放大直播')+'" aria-label="'+t('放大直播')+'">'+icon('maximize')+'</button><button title="'+t('關閉直播')+'" aria-label="'+t('關閉') + c.name+'">'+icon('x')+'</button></div><div class="stream"></div><div class="provider"><a href="./camera/'+c.slug+'/">'+t('閱讀故事')+'</a>'+c.channel+'</div>'
    root.append(box)
    const weather=document.createElement('div')
    weather.className='weatherMini'
    box.querySelector('.grab span').after(weather)
    subscriptions.set(box,watchWeather(c,weather,'mini'))
    box.style.zIndex=++top
    const hit=from.getBoundingClientRect(),area=root.getBoundingClientRect()
    let x=hit.left-area.left+(hit.width-box.offsetWidth)/2
    let y=hit.top-area.top+(hit.height-box.offsetHeight)/2
    const others=[...root.children].filter(a=>a!==box)
    const maxX=root.clientWidth-box.offsetWidth-10,maxY=root.clientHeight-box.offsetHeight-18
    const occupied=(x,y)=>others.some(a=>Math.abs(a.offsetLeft-x)<box.offsetWidth+6&&Math.abs(a.offsetTop-y)<box.offsetHeight+6)
    x=clamp(x,maxX);y=clamp(y,maxY)
    if(occupied(x,y)){
      const candidates=[[10,7],[maxX,7],[10,maxY],[maxX,maxY],[maxX/2,7],[maxX/2,maxY]]
      const best=candidates.filter(p=>!occupied(...p)).sort((a,b)=>Math.hypot(a[0]-x,a[1]-y)-Math.hypot(b[0]-x,b[1]-y))[0]
      if(best)[x,y]=best
      else {x=others[0].offsetLeft>maxX/2?7:maxX;y=others[0].offsetTop>maxY/2?7:maxY}
    }
    move(box,x,y)
    box.querySelector('.stream').innerHTML=frame(c,true)
    const handle=box.querySelector('.grab')
    let pos
    handle.onpointerdown=e=>{
      box.style.zIndex=++top
      if(e.target.closest('button,a'))return
      handle.setPointerCapture(e.pointerId)
      pos=[e.clientX-box.offsetLeft,e.clientY-box.offsetTop]
    }
    handle.onpointermove=e=>{if(pos)move(box,e.clientX-pos[0],e.clientY-pos[1])}
    handle.onlostpointercapture=()=>{pos=null}
    const [max,close]=handle.querySelectorAll('button')
    close.onclick=()=>removeBox(box)
    max.onclick=()=>{removeBox(box);openPlayer(c)}
  }
  window.addEventListener('resize',()=>{for(const box of root.children)move(box,box.offsetLeft,box.offsetTop)})
  return {launch,closeAll}
}
