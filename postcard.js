import {lang, t} from './language.js?v=5'
import {taiwanSky} from './solar.js?v=12'
import {observe} from './weather-source.js?v=8'

const tr=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh
const brand=tr('島嶼此刻','Taiwan View','Taiwan View')
const title=tr('風景明信片','Scenic postcard','風景の絵はがき')
const conditions={
  clear:tr('晴','Clear','晴れ'),partly:tr('多雲','Partly cloudy','晴れ時々曇り'),
  cloudy:tr('陰','Overcast','曇り'),rain:tr('雨','Rain','雨'),storm:tr('雷雨','Thunderstorm','雷雨'),
  snow:tr('雪','Snow','雪'),fog:tr('霧','Mist','霧'),wind:tr('強風','Windy','強風')
}
const ink='#16493f',paper='#fcf7e9',gold='#dd883a'
const serif='Georgia, Island, "Songti TC", "Noto Serif TC", "Yu Mincho", serif'
const sans='Work, "PingFang TC", "Hiragino Sans", sans-serif'

// Print at story resolution. All layers are drawn locally, including the
// skyline and water. No video frame, thumbnail or cross-origin bitmap is read.
function brush(g){
  function shape(d,color,width=0){
    const p=new Path2D(d)
    if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke(p)}
    else{g.fillStyle=color;g.fill(p)}
  }
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function dot(x,y,r,c){g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill()}
  function fade(y,to,...colors){
    const grad=g.createLinearGradient(0,y,0,to)
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c))
    return grad
  }
  return {shape,rect,dot,fade}
}

// Each place gets a repeatable set of contours. Only the sky, weather and
// water colours change with the time of the visit.
function panorama(g,cam,sky,kind,h){
  let seed=17
  for(const ch of cam.slug)seed=(seed*31+ch.charCodeAt(0))%2147483647
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647
  const {shape,rect,dot,fade}=brush(g)
  const group=cam.categoryZh||cam.category
  const town=group==='人文',city=group==='城市',forest=group==='山林'
  const coast=group==='海岸',lake=group==='湖泊',night=sky.period==='night'
  const pagoda=cam.slug==='cien-pagoda'
  const platform=cam.slug==='anping-sunset-platform',beach=cam.slug==='tainan-gold-coast'
  const wet=['rain','storm','snow','fog','cloudy'].includes(kind)
  const warm=['dawn','dusk'].includes(sky.period)
  const [top,haze,far,mid,slope,shadow,water,sun]={
    night:['#10233e','#9cabc0','#637f9a','#39627a','#1c4759','#092734','#49929e','#fff5c9'],
    dawn:['#83bace','#ffd8ad','#cda393','#958995','#416f7a','#203f4c','#8ab4b7','#fffae1'],
    day:['#58b4c5','#fff5d8','#a5c6b8','#6d9c8e','#326e65','#123e3c','#67c0b3','#fff5c2'],
    dusk:['#697ca6','#ffbb79','#d57d62','#9d6371','#514865','#252f43','#d28970','#ffedb0']
  }[sky.period]
  const bank=h*(city ? .78 : coast ? .54 : .61)
  const terrainSeed=seed
  const sx=cam.slug==='xiangshan'?719:220+rnd()*545
  const sy=bank*(warm ? .65 : .38),radius=Math.min(122,h*.135)
  g.lineCap='round';g.lineJoin='round'
  rect(0,0,1000,h,fade(0,bank,top,haze))
  if(night&&!wet){
    for(let i=0;i<115;i++)dot(rnd()*1000,rnd()*bank,1+rnd()*1.5,'#fffdeaab')
    for(let i=0;i<6;i++)shape('M'+rnd()*1000+' '+(21+rnd()*bank*.57)+'l2 9 8 2-8 2-2 10-2-10-8-2 8-2Z',paper)
  }
  if(!wet){
    for(const r of [1.52,1.26,1.1])dot(sx,sy,radius*r,sun+'24')
    dot(sx,sy,radius,sun)
  }
  // Long ribbons and layers of billowing clouds.
  for(let i=0;i<(wet?13:6);i++){
    const x=(i%2?1000:0)+(rnd()-.5)*500,y=(.1+.79*rnd())*bank
    g.save();g.translate(x,y);g.scale(.7+rnd(),.35+rnd()*.68)
    shape('M-355 0Q-326-14-230-15Q-220-43-170-41Q-119-93-41-68Q10-152 96-103Q114-88 122-69Q223-84 241-22Q340-20 400 0Z',night?'#bedae32a':'#fff8dd83')
    shape('M-70 14H332L130 21Z',night?'#bedae341':'#fff8dda0')
    g.restore()
  }
  if(wet)rect(0,0,1000,bank,night?'#213b5566':'#68869076')
  if(!wet&&!night){
    for(let i=0;i<5;i++){
      g.save();g.translate((sx<500?670:170)+rnd()*151,bank*(.14+rnd()*.23))
      const s=.4+rnd()*.73;g.scale(s,s)
      shape('M-27-10Q-7-11 0 0Q9-15 29-14Q9-9 0 6Q-9-6-27-10',slope)
      g.restore()
    }
  }
  seed=terrainSeed
  function ridge(base,amp,color){
    let d='M-50 '+base
    const phase=rnd()*6
    for(let x=0;x<=1050;x+=25){
      const a=.44+.23*Math.sin(phase+x*.007)+.103*Math.sin(phase+x*.02)+rnd()*.14
      d+='L'+x+' '+(base-amp*a)
    }
    shape(d+'V'+(base+4)+'H-50Z',color)
  }
  if(!coast){
    ridge(bank,bank*(forest ? .69 : .51),far)
    ridge(bank,bank*(forest ? .53 : .39),mid)
    if(!lake)ridge(bank,bank*.3,slope)
    if(lake){
      g.save();g.translate(0,bank)
      shape('M0 0V-171L157-115L238-97L380-34L460 0ZM596 0L739-49L809-61L952-153L1000-161V0Z',slope)
      g.restore()
    }
  }
  const lamp=night||warm?'#ffc563':'#fee2ab'
  if(city){
    for(const color of [mid,slope,shadow]){
      let x=-10
      while(x<1000){
        const w=22+Math.floor(rnd()*57)
        const size=(color===shadow ? .18 : color===slope ? .32 : .42)*bank*(rnd()*.76+.24)
        const y=bank-size
        rect(x,y,w,size,color)
        rect(x+w*.24,y-9,w*.3,10,color)
        rect(x,y,w*.24,size,'#cbebde23')
        for(let a=x+6;a<x+w-6;a+=11)for(let b=y+10;b<bank;b+=13)
          if(rnd()>.72)rect(a,b,6,3,night||warm?lamp:'#9ad3bf87')
        x+=w+5*rnd()
      }
    }
    if(cam.slug==='xiangshan'){
      g.save();g.translate(339,bank)
      const k=Math.min(1.6,bank/420);g.scale(k,k)
      rect(-34,-99,68,99,shadow)
      rect(-18,-310,36,60,slope);rect(-8,-325,16,24,shadow)
      rect(-2,-364,4,41,shadow);dot(0,-364,4,lamp)
      for(let i=0;i<8;i++){
        g.translate(0,-24)
        if(!i)g.translate(0,-67)
        shape('M-26 0L-32-25H32L26 0Z',shadow)
        shape('M-26 0L-32-25H-8V0Z',slope)
        shape('M-32-24H32',lamp,2.5)
        for(let x=-23;x<25;x+=6)rect(x,-19,2,15,'#b3d9c54f')
      }
      g.restore()
    }
  }
  if(town){
    rect(0,bank,1000,h,shadow)
    for(let j=0;j<3;j++){
      for(let x=-30;x<1060;x+=110){
        const y=bank*(.81+j*.2)+Math.sin(x*.007)*47+rnd()*36
        g.save();g.translate(x,y)
        const k=.84+j*.25;g.scale(k,k)
        rect(-54,0,108,266,[slope,shadow,slope][j])
        rect(-40,0,44,120,'#0d233750')
        shape('M-75-26Q-40-4-9-46H9Q43-4 75-26L53 2H-53Z',shadow)
        shape('M-75-26Q-40-4-9-46H9Q43-4 75-26',warm?gold:'#d98d60',4)
        for(let a=0;a<5;a++)rect(-39+a*17,19,11,24,rnd()>.22?lamp:shadow)
        rect(38,6,3,45,shadow);dot(40,41,11,'#ec783c');rect(38,51,4,9,lamp)
        g.restore()
      }
    }
  }
  if(forest||town){
    if(forest){
      rect(0,bank,1000,h,haze)
      rect(0,bank*.67,1000,bank*.33,fade(bank*.67,bank,haze+'00',haze))
      for(let i=0;i<14;i++){
        const x=rnd()*1000,y=bank*(.91+rnd()*.21)
        shape('M'+x+' '+y+'q-350 -17 -382 9q321 9 694 -6Z',paper+'4a')
      }
    }
    for(let j=0;j<3;j++){
      const base=h*(town ? .86+j*.09 : .69+j*.14)
      const color=[mid,slope,shadow][j]
      let d='M-15 '+h
      for(let x=-15;x<1030;x+=6){
        const y=base+Math.sin(x*.004+j*3)*h*.08
        d+='L'+x+' '+y
        if(forest&&rnd()>.32){
          const height=(14+35*rnd())*(1+j*.68)
          g.save();g.translate(x,y+9);g.scale(height/100,height/100)
          shape('M0-100L-17-58L-8-62L-25-28L-12-33L-34 0H34L12-33L25-28L8-62L17-58Z',color)
          g.restore()
        }
      }
      shape(d+'V'+(h+10)+'H-15Z',color)
    }
  }else{
    rect(0,bank,1000,h-bank,fade(bank,h,water,slope,shadow))
    for(let i=0;i<425;i++){
      const z=rnd(),x=rnd()*1000,y=bank+(h-bank)*z
      const w=6+rnd()*z*115
      const reflection=!wet&&Math.abs(x-sx)<(1+z)*rnd()*radius
      shape('M'+x+' '+y+'q'+w*.5+' -5 '+w+' 0l-'+w*.72+' 2Z',reflection?sun+'c7':i%2?paper+'55':shadow+'52')
    }
    // Landmarks distinguish two viewpoints on the same lake or coastline.
    if(pagoda){
      g.save();g.translate(672,bank+(h-bank)*.31)
      const k=Math.min(1.35,h/705);g.scale(k,k)
      shape('M-249 8L-162-23L-128-45L-71-59L22-67L97-50L154-26L254 8Z',shadow)
      rect(-43,-84,86,32,shadow)
      for(let j=0;j<9;j++){
        g.translate(0,j?-22:-78)
        g.save();g.scale(1-j*.036,1)
        rect(-41,-26,82,28,shadow)
        for(let a=-29;a<=29;a+=14)rect(a,-19,4,12,lamp)
        shape('M-63-31Q-49-22-21-34H21Q49-22 63-31L48-21H-48Z',shadow)
        shape('M-63-31Q-49-22-21-34H21Q49-22 63-31',lamp,2.8)
        g.restore()
      }
      shape('M-29-33L0-58L29-33Z',shadow)
      rect(-2,-87,4,38,shadow);dot(0,-85,4,lamp)
      g.restore()
    }
    if(coast&&!platform&&!beach){
      g.save();g.translate(0,bank)
      shape('M0 4V-76L66-83L111-60L183-53L225-18L327 3Z',slope)
      shape('M695 6L768-22L788-75L810-81L843-32L888-48L910-115L949-127L980-65L1000-74V5Z',slope)
      if(cam.slug==='sanxiantai'){
        shape('M0 0L59 19L135 59L0 64ZM733 50L824 15L876-13L1000-28V51Z',slope)
        for(let x=56;x<792;x+=92){
          shape('M'+x+' 38q46-98 92 0',shadow,14)
          shape('M'+x+' 28q46-98 92 0',lamp,4)
          rect(x-8,30,16,29,shadow)
        }
      }
      g.restore()
    }
    if(platform){
      g.save();g.translate(0,bank+(h-bank)*.31)
      shape('M0 6L304-9H475L386 14H0Z',shadow)
      shape('M0-22L302-33H475V-6M302-33V8',shadow,5)
      for(let x=5;x<466;x+=57){
        rect(x,-24-(x<302?x/34:9),5,40,shadow)
        rect(x,8,9,22+(466-x)/12,shadow)
        dot(x,-24-(x<302?x/34:9),4,lamp)
      }
      g.restore()
    }
    if((lake||coast)&&!pagoda){
      g.save();g.translate(platform?680:263+rnd()*430,bank+(h-bank)*.49)
      const k=Math.min(h/870,1.15);g.scale(k,k)
      shape('M-97 0H93L62 25H-67Z',shadow)
      shape('M-97 0H92',gold,7)
      rect(-5,-169,5,165,shadow)
      shape('M-12-158Q-43-64-99-18H-12Z','#fff5d8')
      shape('M6-135L69-19H6Z','#ffb558')
      shape('M-5-170L-48-157L-5-150Z','#d15f38')
      shape('M-126 32H99M-56 45H39M-16 53H58',paper+'99',4)
      g.restore()
    }
  }
  if(beach){
    g.save();g.translate(0,h)
    shape('M0 0V-150Q258-74 514-92T1000-32V0Z',night?mid:'#cea06a')
    shape('M0-150Q258-74 514-92T1000-32',paper+'cd',15)
    shape('M0-192Q258-116 514-134T1000-74',paper+'69',6)
    g.restore()
  }
  // A rough cliff edge with fine, wind-bent grasses.
  g.save();g.translate(0,h)
  if(beach)g.scale(.6,.6)
  if(sx<500){g.translate(1000,0);g.scale(-1,1)}
  shape('M0 0V-209L69-154L143-150L261-78L305-84L411-19L575 0Z',shadow)
  for(let i=0;i<32;i++){
    const x=rnd()*354,y=x*.42-144,height=32+rnd()*93
    shape('M'+x+' '+y+'q20 -'+height+' 61 -'+height+'q-35 18-61 '+height,i%3?shadow:slope)
  }
  g.restore()
  if(kind==='fog')rect(0,0,1000,h,fade(0,h,'#e7eddf20','#e7eddf9e','#e7eddf20'))
  if(['rain','storm','snow'].includes(kind))for(let i=0;i<142;i++){
    const x=1000*rnd(),y=h*rnd()
    if(kind==='snow')dot(x,y,1+rnd()*4,paper+'d9')
    else shape('M'+x+' '+y+'l-8 23',paper+'6b',2)
  }
}

function printCard(canvas,cameras,weather,date){
  const g=canvas.getContext('2d',{alpha:false})
  const {shape,rect,dot}=brush(g)
  const duo=cameras.length===2
  const day=new Date(date.getTime()+8*3600000).toISOString().slice(0,10).replaceAll('-','.')
  const clock=taiwanSky(date).clock
  function text(s,x,y,max,size,color=ink,font=sans,weight=550,align='left'){
    g.font=weight+' '+size+'px '+font
    g.textAlign=align
    g.fillStyle=color
    g.fillText(s,x,y,max)
  }
  rect(0,0,1080,1920,paper)
  // Reprise the mountain and the three tide lines of the site masthead.
  g.save();g.translate(48,44);g.scale(1.58,1.58)
  dot(39,14,11,'#eba845')
  shape('M15 30L34 14L56 32Q30 27 15 30','#578a73')
  shape('M1 34L22 8L43 30C29 27 17 35 1 34',ink)
  shape('M13 21L22 10L29 18L23 15L20 19L19 17Z',paper)
  shape('M4 38Q17 39 28 35T57 36M10 44Q20 45 30 41T51 42M19 49Q26 49 32 47T45 48','#368b86',3)
  g.restore()
  text(brand,166,106,399,57,ink,serif,700)
  text(day+'   '+clock,1034,101,470,38,ink,sans,500,'right')
  cameras.forEach((c,i)=>{
    const obs=weather[i],y=164+i*804,h=duo?586:1210
    const base=y+h,sky=taiwanSky(date,c.lat,c.lng)
    g.save()
    g.translate(40,y);g.beginPath();g.rect(0,0,1000,h);g.clip()
    panorama(g,c,sky,obs?.kind,h)
    g.restore()
    const titleWidth=966
    let size=duo?66:88
    g.font='700 '+size+'px '+serif
    size=Math.max(duo?46:50,Math.min(size,size*titleWidth/g.measureText(c.name).width))
    text(c.name,54,base+(duo?85:129),titleWidth,size,ink,serif,700)
    const line=base+(duo?151:220)
    const location=c.city+' · '+c.district
    const value=obs&&[conditions[obs.kind],obs.temp==null?'':Math.round(obs.temp)+'°C'].filter(Boolean).join('  ')
    text(location,56,line,duo?(obs?470:966):725,duo?36:42,'#43665c')
    if(obs){
      const report='CWA '+obs.time+'   '+value
      if(duo)text(report,1024,line,471,32,'#43665c',sans,480,'right')
      else text(report,56,line+77,700,37,'#43665c')
    }
    if(!duo){
      // Two concentric rings, the island silhouette and three cancellation lines.
      g.save();g.translate(915,base+255);g.rotate(-.21)
      const seal='#bf6737'
      shape('M100 0A100 100 0 1 0-100 0A100 100 0 1 0 100 0M91 0A91 91 0 1 0-91 0A91 91 0 1 0 91 0',seal,4)
      shape('M21-70L47-58L36-44L35-30L26 2L16 20L0 38L-3 67L-11 69L-17 49L-32 37L-37 19L-31-4L-25-12L-21-29L-8-43L4-66Z',seal)
      dot(-37,-46,15,seal)
      for(let j=-1;j<=1;j++)shape('M-233 '+(j*17)+'q39-15 80 0t91 0',seal,4)
      g.restore()
    }
  })
  rect(54,1777,972,2,'#30594765')
  text('taiwan-view.sectools.tw',54,1859,590,40,ink,sans,600)
  text('TAIWAN  /  UTC+8',1026,1859,382,33,'#43665c',sans,500,'right')
  // One pass of fine paper grain through the ink. Keep text edges intact.
  const pixels=g.getImageData(0,0,1080,1920)
  const data=pixels.data
  let seed=23
  for(let i=0;i<data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const grain=(seed>>>28)-7
    data[i]+=grain;data[i+1]+=grain;data[i+2]+=grain
  }
  g.putImageData(pixels,0,0)
}

function snapshot(c){
  let off,timer
  return new Promise(resolve=>{
    off=observe(c.slug,(obs,loading)=>{if(!loading)resolve(obs)})
    timer=setTimeout(()=>resolve(null),1250)
    // observe() also calls synchronously on cache hits.
  }).finally(()=>{clearTimeout(timer);off?.()})
}

export async function openPostcard(cameras,url){
  if(!cameras?.length||document.querySelector('dialog.postcard'))return
  const date=new Date()
  const record=action=>document.dispatchEvent(new CustomEvent('island-action',{detail:{action,slug:cameras[0].slug}}))
  const name=cameras.map(c=>c.name).join(' × ')
  const icon=key=>'<svg aria-hidden="true" class="ic"><use href="/assets/icons.svg#'+key+'"/></svg>'
  const ready=tr('長按圖片也可以儲存。複製連結，讓朋友看直播。','Save the artwork or copy the link to the live view.','画像の長押しでも保存できます。リンクからライブ映像を見られます。')
  const dialog=document.createElement('dialog')
  dialog.className='postcard'
  dialog.setAttribute('aria-labelledby','postcardHeading')
  dialog.setAttribute('aria-describedby','postcardPlaces')
  dialog.innerHTML=`
    <button class="pcExit" autofocus aria-label="${t('關閉')}">${icon('x')}</button>
    <div class="pcLayout">
      <div class="pcPaper" aria-busy="true"><img hidden alt=""></div>
      <div class="pcBody">
        <h2 id="postcardHeading">${title}</h2>
        <p id="postcardPlaces"></p>
        <div class="pcActions">
          <button class="pcShare" hidden>${icon('share')}${tr('分享圖片','Share image','画像を共有')}</button>
          <button class="pcSave" disabled><svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6"/></svg>${tr('儲存圖片','Save image','画像を保存')}</button>
          <button class="pcCopy">${icon('copy')}${t('複製分享連結')}</button>
        </div>
        <input type="text" readonly aria-label="${t('複製此直播網址')}" hidden>
        <div class="pcMessage" role="status">${tr('正在印製…','Printing…','印刷中…')}</div>
      </div>
    </div>`
  const $=s=>dialog.querySelector(s)
  const sharing=$('.pcShare'),save=$('.pcSave'),img=$('img'),status=$('.pcMessage'),field=$('input')
  $('p').textContent=name
  img.alt=title+' · '+name
  let src
  $('.pcExit').onclick=()=>dialog.close()
  dialog.addEventListener('keydown',e=>e.stopPropagation())
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
  })
  dialog.addEventListener('close',()=>{
    if(src)URL.revokeObjectURL(src)
    dialog.remove()
  },{once:true})
  $('.pcCopy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(url)
      status.textContent=t('連結已複製')
      record('postcard_copy')
    }catch{
      field.hidden=false;field.value=url;field.focus();field.select()
      status.textContent=t('複製此直播網址')
    }
  }
  document.body.append(dialog)
  dialog.showModal()
  try{
    const fonts=Promise.allSettled([document.fonts.load('700 60px Island'),document.fonts.load('500 38px Work')])
    const [weather]=await Promise.all([Promise.all(cameras.map(snapshot)),Promise.race([fonts,new Promise(r=>setTimeout(r,1250))])])
    if(!dialog.open)return
    const canvas=document.createElement('canvas')
    canvas.width=1080;canvas.height=1920
    printCard(canvas,cameras,weather,date)
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    if(!dialog.open)return
    src=URL.createObjectURL(blob)
    img.src=src;img.hidden=false
    $('.pcPaper').setAttribute('aria-busy','false')
    if(field.hidden&&status.textContent!==t('連結已複製'))status.textContent=ready
    const filename='taiwan-view-'+cameras.map(c=>c.slug).join('-')+'.png'
    save.disabled=false
    save.onclick=()=>{
      const link=document.createElement('a')
      link.href=src;link.download=filename
      dialog.append(link);link.click();link.remove()
      record('postcard_save')
    }
    if(navigator.share&&navigator.canShare&&typeof File==='function'){
      const payload={files:[new File([blob],filename,{type:'image/png'})],title:name+' · '+brand}
      if(!navigator.canShare(payload))return
      sharing.hidden=false
      sharing.onclick=async()=>{
        try{
          await navigator.share(payload)
          record('postcard_share')
        }catch(error){
          if(error.name!=='AbortError')status.textContent=tr('請先儲存圖片再分享。','Save the image to share it.','画像を保存してから共有してください。')
        }
      }
    }
  }catch{
    if(!img.hidden)return
    $('.pcPaper').hidden=true
    save.hidden=true
    status.textContent=tr('圖片製作失敗，仍可複製直播連結。','Image unavailable. You can still copy the live link.','画像を作成できません。ライブリンクはコピーできます。')
  }
}
