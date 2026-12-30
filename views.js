import {t} from './language.js?v=5'
import {illustrations} from './illustrations.js?v=20'
// The overview fans previews out from their actual WGS84 locations. Nearby
// points are ordered by latitude to avoid crossing leader lines.
const west=['shihmen-reservoir','ita-thao-pier','anping-sunset-platform','ogasawara-lookout']
const east=['xiangshan','sanxiantai','duoliang-station','shitiping']
const clamp=(v,a,b)=>Math.min(Math.max(a,v),b)
function split(c){
  return c.lng < 120.91+(c.lat-23.4)*.237
}
export function composeViews(cams,{left,h,w,bottom,space},point,page,previewCard,mobile){
  const H=h-bottom
  const packed=space<715
  const narrow=space<510
  const n=H<305?2:3
  const top=mobile?(narrow?14:44):64
  const span=Math.max(100,H-top-6)
  const width=Math.round(narrow?clamp(space*.257,80,120):clamp(Math.min(space*.193,span*.336),98,228))
  const height=Math.round(Math.min(width*(narrow?.79:.68),span/(n+.5)))
  const mid=left+space/2
  const visible=cams.filter(c=>{
    const p=point(c)
    return p.x>left+9&&p.x<w-9&&p.y>0&&p.y<H+4
  })
  const chosen=new Set()
  let paths='',pics='',dots=''
  const sorted=visible.filter(c=>!c.maintenance&&!c.offline).sort((a,b)=>b.lat-a.lat)
  for(const dir of [-1,1]){
    const first=(dir<0?west:east).map(slug=>sorted.find(c=>c.slug===slug)).filter(Boolean)
    const rest=sorted.filter(c=>(dir<0)===split(c)&&!first.includes(c)&&!chosen.has(c.id))
    const pool=page===0?[...first,...rest]:sorted.filter(c=>(dir<0)===split(c)&&!chosen.has(c.id))
    const pick=[]
    for(let i=0;i<Math.min(pool.length,n);i++)pick.push(pool[(i+page*n)%pool.length])
    pick.sort((a,b)=>b.lat-a.lat)
    pick.forEach((c,i)=>{
      chosen.add(c.id)
      const p=point(c)
      const gutter=dir<0?space*.045:mobile?space*.05:
        i===0 && h>=535?space*.076:Math.max(space*.105,w*.026+68)
      const offset=width/2+(narrow?8:gutter)
      const stagger=packed?0:Math.min(74,space*.072)*(dir<0?[1,0,.36]:[.19,0,.88])[i]
      let x=Math.round(mid+dir*(space/2-offset-stagger))
      const y=Math.round(top+(pick.length===1?span*.5:
        height/2+4+(span-height-8)*i/(pick.length-1)))
      x=clamp(x,left+width/2+6,w-width/2-6)
      const startX=x-dir*(width/2-2),startY=y
      const cx=(p.x+startX)*.5,cy=(p.y+startY)*.5-Math.min(72,Math.abs(startX-p.x)*.19)
      const route='M'+p.x+' '+p.y+'Q'+cx+' '+cy+' '+startX+' '+startY
      paths+='<path class="thread" data-route-id="'+c.id+'" d="'+route+'"/>'
      pics+='<div class="floatingView" data-preview="'+c.id+'" style="--angle:'+(dir*(narrow?.55:1)*[1.4,-.9,1.1][i])+'deg;width:'+width+'px;height:'+height+'px;left:'+x+'px;top:'+y+'px">'+previewCard(c)+'</div>'
    })
  }
  for(const [i,c] of visible.entries()){
    const {x,y}=point(c)
    const active=chosen.has(c.id)
    dots+='<button type="button" tabindex="'+(i?-1:0)+'" data-caption="'+c.name+'" aria-label="'+t('預覽') + c.name+'" class="lightPoint '+(active?'beacon':'')+'" data-point="'+c.id+'" style="left:'+x+'px;top:'+y+'px"></button>'
  }
  const html=illustrations({left,h,w,bottom,space,top,span,height,n})+'<svg class="routes" aria-hidden="true">'+paths+'</svg>'+dots+pics
  return {html,ids:chosen}
}
