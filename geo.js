import {weatherOnMap} from './weather.js?v=16'
import {lang,t} from './language.js?v=5'
import {composeViews} from './views.js?v=20'
import {installWater} from './water.js?v=1'
// The relief is a Web Mercator raster. Positions stay in WGS84 across layers.
const $ = s => document.querySelector(s)
const coords = c => [c.lat, c.lng]
const clamp = (n,min,max) => Math.max(min,Math.min(n,max))
const labels = [
 ['台北',25.05,121.53,1,-1],['台中',24.16,120.64,-1,0],['台南',22.99,120.18,-1,0],
 ['高雄',22.64,120.29,-1,0],['花蓮',23.99,121.62,1,0],['台東',22.76,121.15,1,0],
 ['新竹',24.8,120.97,-1,0],['宜蘭',24.76,121.75,1,0],['嘉義',23.48,120.43,-1,0],
 ['屏東',22.67,120.49,1,0],['澎湖',23.57,119.57,-1,0],['金門',24.44,118.34,-1,0],
 ['馬祖',26.15,119.92,-1,0],['苗栗',24.56,120.82,-1,0],['南投',23.91,120.68,-1,0],
 ['基隆',25.13,121.74,1,-1],['桃園',24.99,121.3,-1,-1],['綠島',22.66,121.49,1,0],
 ['蘭嶼',22.05,121.55,1,0],['彰化',24.08,120.54,-1,0],['雲林',23.71,120.54,-1,0],
 ['恆春',22,120.74,-1,0],['新北',25.01,121.46,-1,0],['七美',23.21,119.43,-1,0]
]
const bounds = {
 '台灣':[[21.84,119.89],[25.36,122.01]],
 '澎湖':[[23.15,119.35],[23.81,119.76]],
 '金門':[[24.37,118.19],[24.54,118.49]],
 '馬祖':[[25.91,119.88],[26.41,120.54]]
}
const icon = '<svg viewBox="0 0 22 18" aria-hidden="true"><rect x="0.5" y="2" width="14" height="14" rx="3" fill="white"/><path d="M16 6 20.2 3Q21.6 2 21.6 4V14Q21.6 16 20.2 15L16 12Z" fill="white"/></svg>'

export function createMap({mobile, onSelect, onClose, onGroup, viewsChanged, previewCard, toast}){
  const map = L.map('map',{attributionControl:false,zoomControl:false,zoomSnap:0.05,zoomDelta:1,minZoom:6,maxZoom:17,scrollWheelZoom:false,
    maxBounds:[[16,100],[33,139]],maxBoundsViscosity:.92,zoomAnimation:false,fadeAnimation:true})
  // Scrolling the overview reaches the travel guide. Explicit focus enables wheel zoom.
  map.on('focus',()=>map.scrollWheelZoom.enable())
  map.on('blur',()=>map.scrollWheelZoom.disable())
  const overlay=$('#placeLayer'), feature=$('#feature')
  const nearWeather=weatherOnMap(overlay)
  const base=L.layerGroup().addTo(map)
  const street=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,noWrap:true})
  const corner=(x,y)=>map.unproject([x*256,y*256],10)
  const ocean=L.imageOverlay('/assets/coast.webp',[corner(836,432),corner(876,460)],{interactive:false,className:'oceanTiles'}).addTo(base)
  const relief=L.imageOverlay('/assets/island.webp',[corner(853,437),corner(860,449)],{interactive:false}).addTo(base)
  // Composite once so sea and terrain crossfade without a coastline seam.
  map.createPane('night')
  L.imageOverlay('/assets/night-coast.webp',ocean.getBounds(),{pane:'night',interactive:false}).addTo(base)
  L.imageOverlay('/assets/night-island.webp',relief.getBounds(),{pane:'night',interactive:false}).addTo(base)
  map.getContainer().dataset.basemap='island'
  let layer='island',autoStreet='',browsing=true,page=0
  const viewLayer=$('#viewLayer')
  let lastLayout='', coast, borders
  // The relief's alpha channel traces Taiwan. Offshore islands use the
  // same projected borders as the terrain layer.
  const water=installWater(map.getContainer(),viewLayer,(ctx,frame)=>{
    const image=relief.getElement()
    if(!image?.complete||!image.naturalWidth)return false
    const box=image.getBoundingClientRect()
    ctx.drawImage(image,box.left-frame.left,box.top-frame.top,box.width,box.height)
    for(const poly of coast?.getLatLngs()||[]){
      ctx.beginPath()
      for(const ll of poly){
        const p=map.latLngToContainerPoint(ll)
        ctx.lineTo(p.x,p.y)
      }
      ctx.fill()
    }
    const left=size().left
    if(left)ctx.fillRect(0,0,left,frame.height)
  })
  fetch('/assets/borders.json').then(r=>r.json()).then(({isles,lines})=>{
    borders=L.polyline(lines,{color:'#fff',weight:1,opacity:.68,interactive:false})
    coast=L.polygon(isles,{fillColor:'#a9d899',color:'#f7fff0',weight:1,fillOpacity:1,interactive:false})
    water.reset()
    updateBase()
  }).catch(()=>toast(t('縣市界線載入失敗，仍可使用地圖')))
  function updateBase(){
    if(!borders)return
    if(layer==='terrain'){
      base.removeLayer(ocean)
      base.addLayer(borders);base.addLayer(coast)
    }else{
      base.removeLayer(borders);base.removeLayer(coast)
      if(!base.hasLayer(ocean))base.addLayer(ocean)
      ocean.bringToBack()
    }
  }
  let cams=[],selected=null,overview=true,area='台灣',groups=[],raf=0
  const terrain=()=>map.hasLayer(base)
  let radar
  const radarPane=map.createPane('echo')
  radarPane.style.cssText='z-index:425;pointer-events:none'
  function setRadar(next){
    const changed=!!radar!==!!next
    radar=next
    if(!next)radarPane.replaceChildren()
    else if(radarPane.firstChild!==next.layer)radarPane.replaceChildren(next.layer)
    if(changed&&overview)chooseArea(area)
    else draw()
  }
  function locateRadar(){
    const {layer,nw,se}=radar
    const p=map.latLngToLayerPoint(nw),q=map.latLngToLayerPoint(se)
    L.DomUtil.setPosition(layer,p)
    layer.style.width=q.x-p.x+'px'
    layer.style.height=q.y-p.y+'px'
  }
  const size=()=>{
    const {x:w,y:h}=map.getSize()
    const left=mobile()?0:$('#storyRail').offsetWidth+parseFloat(getComputedStyle($('#storyRail')).left)+15
    // Use the actual controls, including the safe-area inset, as the limit
    // for the photos. The map may shrink when a banner appears.
    const dock=$('.islands')
    const bottom=radar?(mobile()?(h<410?109:188):137):
      dock.offsetHeight ? h-dock.offsetTop+12 : mobile()?125:84
    return {w,h,left,bottom,space:w-left}
  }
  function fit(box,domestic=false,limit=13){
    const {h,left,bottom,space}=size()
    const shift=domestic&&!mobile()&&space<800?16:0
    const margin=domestic?(mobile()?clamp(h*.085,31,56):Math.min(h*.052,52)):58
    const padding=domestic?Math.min(space*(mobile()?.432:.38),mobile()?195:228):Math.min(134,space*.31)
    const z=map.getBoundsZoom(box,false,[left+padding,bottom+margin*2])
    const center=map.project(L.latLngBounds(box).getCenter(),Math.min(z,limit))
    const zoom=Math.min(z,limit)
    map.setView(map.unproject(center.subtract([left/2-shift,-bottom/2]),zoom),zoom,{animate:false})
    if(domestic)map.setMinZoom(Math.min(zoom,Math.max(5,zoom-1.65)))
    draw()
  }
  function chooseArea(name){
    area=name;overview=true
    document.querySelectorAll('[data-area]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.area===area))
    fit(bounds[name],name==="台灣");overview=true;draw()
  }
  function setLayer(next,manual=true){
    if(manual)autoStreet=''
    if(next===layer)return
    layer=next
    map.getContainer().dataset.basemap=next
    const local=next!=='street'
    if(local!==terrain()){
      map.removeLayer(local?street:base)
      map.addLayer(local?base:street)
    }
    if(local){
      relief.setUrl('/assets/'+next+'.webp')
      updateBase()
    }
    $('#credits').innerHTML=local?'<button data-about>'+t('圖資來源')+'</button>':'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>'
    document.querySelectorAll('[data-layer]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.layer===next))
    draw()
  }
  function renderViews(frame){
    const {html,ids}=composeViews(cams,frame,c=>map.latLngToContainerPoint(coords(c)),page,previewCard,mobile())
    if(lastLayout!==html){
      water.reset()
      viewLayer.innerHTML=html
      lastLayout=html;viewsChanged(ids)
    }
  }
  viewLayer.addEventListener('click',e=>{
    const dot=e.target.closest('[data-point]')
    if(dot)onSelect(cams.find(c=>c.id===dot.dataset.point))
  })
  // Match each photograph to its line and pin without starting a stream.
  const targetId=node=>{
    const b=node?.closest?.('[data-preview],[data-point]')
    return b?.dataset.preview||b?.dataset.point
  }
  for(const type of ['pointerover','pointerout','focusin','focusout']){
    viewLayer.addEventListener(type,e=>{
      if(e.pointerType==='touch')return
      const enter=type==='pointerover'||type==='focusin'
      const from=targetId(enter?e.relatedTarget:e.target)
      const to=targetId(enter?e.target:e.relatedTarget)
      if(from!==to)hover(to)
    })
  }
  viewLayer.addEventListener('keydown',e=>{
    if(!e.target.matches('[data-point]')||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
    e.preventDefault()
    const dots=[...viewLayer.querySelectorAll('[data-point]')]
    const step=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1
    const next=dots[(dots.indexOf(e.target)+step+dots.length)%dots.length]
    e.target.tabIndex=-1
    next.tabIndex=0
    next.focus({preventScroll:true})
  })
  function cluster(){
    const sorted=selected?[selected,...cams.filter(c=>c!==selected)]:cams
    const result=[]
    for(const c of sorted){
      const p=map.latLngToContainerPoint(coords(c))
      let g=result.find(t=>p.distanceTo(t.p)<(mobile()?38:45))
      if(g)g.items.push(c)
      else result.push({p,items:[c]})
    }
    return result
  }
  function layoutCard(p,frame){
    const {space,w,h,left}=frame
    if(!selected||!p||p.x<left||p.x>w+4||p.y<0||p.y>h){feature.hidden=true;return ''}
    feature.hidden=false
    if(mobile()){feature.removeAttribute('style');return ''}
    const cw=Math.round(clamp(space*.26,223,285))
    feature.style.width=cw+'px'
    const ch=feature.offsetHeight
    const right=w-p.x, west=p.x-left
    const dir=(p.x>=left+space*.45&&right>cw+45)||west<cw+45?1:-1
    const gap=clamp(space*.115,56,136)
    let x=clamp(p.x+(dir>0?gap:-gap-cw),left+14,w-cw-22)
    let y=clamp(p.y-ch*.33,Math.max(20,x+cw>w-148?82:20),h-ch-24)
    if(p.x>x-32&&p.x<x+cw+32)y=p.y+ch+82<h?p.y+50:p.y-ch-49
    if(y<10||y+ch>h-5){ y=clamp(y,10,h-ch-10) }
    if(y+ch>h-125&&h>ch+146)y=h-ch-125
    feature.style.left=x+'px';feature.style.top=y+'px'
    const endX=clamp(p.x,x+5,x+cw-5),endY=clamp(p.y,y+42,y+ch-40)
    return '<svg class="leader" aria-hidden="true"><line x1="'+p.x+'" y1="'+p.y+'" x2="'+endX+'" y2="'+endY+'" stroke="#276453" stroke-width="2" stroke-dasharray="4 5" stroke-linecap="round"/></svg>'
  }
  function draw(){
    const frame=size(), {w,h}=frame
    if(radar)locateRadar()
    const gallery=!radar&&layer==='island'&&browsing&&area==='台灣'&&overview&&!selected
    if(!gallery&&!viewLayer.hidden)water.reset()
    viewLayer.hidden=!gallery
    document.body.classList.toggle('atlas',gallery)
    if(gallery){
      overlay.replaceChildren();feature.hidden=true;groups=[]
      nearWeather([],frame)
      renderViews(frame)
      return
    }
    groups=cluster()
    let html=layoutCard(groups[0]?.p,frame)
    const occupied=groups.map(({p})=>[p.x,p.y])
    if(terrain()){
      const small=map.getZoom()<8
      for(const [name,lat,lng,dx,dy] of labels){
        const p=map.latLngToContainerPoint([lat,lng])
        if(p.x<-100||p.x>w+100||p.y<-30||p.y>h+30)continue
        const positions=[[dx*40,dy*20],[dx*53,dy*26],[dx*36,-24],[dx*36,24],[0,-38],[0,37],[dx*64,0]]
        if(map.getZoom()>=9||!cams.length)positions.unshift([0,0])
        for(const [a,b] of positions){
          const x=p.x+a,y=p.y+b
          if(y<11||x<12||x>w-12||y>h-10)continue
          if(occupied.some(([X,Y])=>Math.abs(X-x)<(small?38:42)&&Math.abs(Y-y)<(small?28:31)))continue
          html+='<span class="geoLabel" style="left:'+x+'px;top:'+y+'px">'+t(name)+'</span>'
          occupied.push([x,y]);break
        }
      }
      if(map.getZoom()<9.5&&!mobile()){
        for(const [name,lat,lng,cls] of [['台灣海峽',24.46,119.64,'strait'],['太平洋',23.08,122.49,'']]){
          const p=map.latLngToContainerPoint([lat,lng])
          html+='<span class="ocean '+cls+'" style="left:'+p.x+'px;top:'+p.y+'px">'+t(name)+'</span>'
        }
      }
    }
    groups.forEach(({p,items},i)=>{
      if(p.x<frame.left+9||p.y<-35||p.x>w-6||p.y>h+35)return
      const focus=items[0]===selected, many=items.length>1&&!focus
      const title=many?items.length+' '+t('個鏡頭・點擊展開'):items[0].name
      html+='<button aria-label="'+title+'" class="marker '+(radar&&items.some(c=>radar.active.has(c.id))?'echo ':'')+(focus?'selected':many?'cluster':'')+'" style="--zone:'+'#097af7'+';left:'+p.x+'px;top:'+p.y+'px" data-group="'+i+'"><span class="pin">'+(many?items.length:icon)+'</span></button>'
    })
    overlay.innerHTML=html
    const region=overview&&area!=='台灣'?L.latLngBounds(bounds[area]):null
    nearWeather(region?groups.filter(g=>region.contains(coords(g.items[0]))):groups,frame)
  }
  function schedule(){
    if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})
  }
  function set(items,focus,action,all){
    if(all!==undefined)browsing=all
    cams=items; selected=focus
    if(action==='reset')chooseArea('台灣')
    if(action==='bounds'&&items.length){
      overview=false
      fit(items.map(coords),false,10.3)
    }
    if(action==='focus'&&focus){
      const p=map.latLngToContainerPoint(coords(focus)),{left,w,h,bottom}=size()
      if(p.x<left+48||p.y<52||p.x>w-55||p.y>h-bottom-54||mobile()){
        overview=false
        fit([coords(focus),coords(focus)],false,Math.max(map.getZoom(),9.25))
      }
    }
    draw()
  }
  overlay.addEventListener('click',e=>{
    const b=e.target.closest('[data-group]')
    if(!b)return
    const {items}=groups[b.dataset.group]
    if(items[0]===selected){if(items.length===1)onSelect(selected,true);else onGroup(items);return}
    if(items.length===1){onSelect(items[0]);return}
    if(map.getZoom()>=13){onGroup(items);return}
    onClose();overview=false
    fit(items.map(coords),false,14)
  })
  function hover(id){
    const i=groups.findIndex(g=>g.items.some(c=>c.id===id))
    overlay.querySelector('.hover')?.classList.remove('hover')
    if(!viewLayer.hidden){
      for(const b of viewLayer.querySelectorAll('[data-preview],[data-point],[data-route-id]')){
        b.classList.toggle('highlight',!!id&&[b.dataset.preview,b.dataset.point,b.dataset.routeId].includes(id))
      }
    }
    if(i>=0)overlay.querySelector('[data-group="'+i+'"]')?.classList.add('hover')
  }
  map.on('click',()=>{if(selected)onClose()})
  map.on('dragstart zoomstart',()=>{overview=false;schedule()})
  map.on('move',schedule)
  map.on('moveend',()=>{
    if(terrain()&&map.getZoom()>10.9){
      autoStreet=layer
      setLayer('street',false)
      toast(t('已切換至街道地圖'))
    }else if(autoStreet&&map.getZoom()<=10.9)setLayer(autoStreet)
    schedule()
  })
  function reset(name='台灣'){
    onClose(true)
    if(name==='台灣')setLayer('island')
    chooseArea(name)
  }
  $('#in').onclick=()=>map.zoomIn()
  $('#out').onclick=()=>map.zoomOut()
  $('#home').onclick=()=>reset()
  document.querySelectorAll('[data-area]').forEach(b=>b.onclick=()=>reset(b.dataset.area))
  document.querySelectorAll('[data-layer]').forEach(b=>b.onclick=()=>{
    const next=b.dataset.layer
    if(next!=='street'&&map.getZoom()>10.9)map.setZoom(10.85)
    setLayer(next)
    if(next==='island')reset()
  })
  function resize(){
    const restore=overview
    map.invalidateSize({pan:false})
    if(restore)chooseArea(area)
    else if(selected)set(cams,selected,'focus')
    else draw()
  }
  chooseArea('台灣')
  let timer
  function queueResize(){clearTimeout(timer);timer=setTimeout(resize,90)}
  if('ResizeObserver' in window){
    const observer=new ResizeObserver(queueResize)
    observer.observe(map.getContainer())
  }else window.addEventListener('resize',queueResize)
  function cycle(){
    page++
    reset()
  }
  return {set,hover,resize,cycle,setRadar,splash:water.splash}
}
