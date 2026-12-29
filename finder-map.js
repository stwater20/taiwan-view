import {taiwanSky} from './solar.js?v=7'
import {located} from './road-data.js?v=11'
export function finderMap({tr,icon,pick,open,group}){
  const map=L.map('atlas',{zoomControl:false,attributionControl:false,minZoom:5.5,maxZoom:18,zoomSnap:.1,zoomAnimation:false,
    maxBounds:[[15,108],[32,135]],maxBoundsViscosity:.94})
  const corners=(x,y)=>map.unproject([x*256,y*256],10)
  const paper=L.layerGroup().addTo(map),pins=L.layerGroup().addTo(map),position=L.layerGroup().addTo(map)
  const street=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,noWrap:true,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'})
  L.control.zoom({position:'topright'}).addTo(map)
  const credits=L.control.attribution({prefix:false}).addTo(map)
  credits.addAttribution('<a href="../#about">© Taiwan View</a>')
  map.createPane('night').style.zIndex=410
  function light(){
    const sky=taiwanSky()
    document.documentElement.dataset.period=sky.period
    document.documentElement.style.setProperty('--night',sky.night)
  }
  light()
  setInterval(light,60_000)
  const sea=[corners(836,432),corners(876,460)],land=[corners(853,437),corners(860,449)]
  for(const [name,bounds] of [['coast',sea],['island',land]]){
    L.imageOverlay('/assets/'+name+'.webp',bounds,{interactive:false}).addTo(paper)
    L.imageOverlay('/assets/night-'+name+'.webp',bounds,{pane:'night',interactive:false}).addTo(paper)
  }
  const home=()=>{
    const {y:h}=map.getSize()
    map.fitBounds([[21.8,119.78],[25.42,122.18]],{
      paddingTopLeft:[10,17],paddingBottomRight:[10,h>480?76:17],animate:false
    })
  }
  home()
  let results=[],mode,point,limit,focused
  function draw(){
    const zoom=map.getZoom()
    if(zoom>=10){
      paper.remove()
      if(!map.hasLayer(street))street.addTo(map)
    }else{
      street.remove()
      if(!map.hasLayer(paper))paper.addTo(map)
    }
    pins.clearLayers()
    const groups=new Map(),bounds=map.getBounds().pad(.04),step=zoom<8?45:54
    for(const c of results){
      if(!located(c)||!bounds.contains(c))continue
      const {x,y}=map.latLngToContainerPoint(c)
      const cell=Math.floor(x/step)+','+Math.floor(y/step)
      if(!groups.has(cell))groups.set(cell,[])
      groups.get(cell).push(c)
    }
    // Merge adjacent centroids so two clusters on the same interchange stay tappable.
    const packed=[]
    for(const list of groups.values()){
      const center=L.latLngBounds(list.map(c=>[c.lat,c.lng])).getCenter()
      const xy=map.latLngToContainerPoint(center)
      const overlap=packed.find(p=>p.xy.distanceTo(xy)<(zoom<8?32:38))
      if(overlap)overlap.list.push(...list)
      else packed.push({list,center,xy})
    }
    for(const {list,center} of packed){
      const c=list[0],many=list.length>1
      const title=many?list.length+tr(' 個地點，放大查看',' locations, zoom in',' 件を拡大'):c.name||c.area
      const contents=many?list.length:icon(mode==='nearby'?'video':mode==='traffic'?'route':'radio')
      const large=list.length>=100
      const marker=L.marker(center,{title,alt:title,riseOnHover:true,icon:L.divIcon({
        className:'atlasMark '+mode+(many?' count':'')+(large?' big':'')+(focused&&list.some(e=>e.id===focused)?' focused':''),
        html:'<span>'+contents+'</span>',iconSize:[34,34]
      })}).addTo(pins)
      marker.on('click',()=>{
        if(!many){open(c);return}
        const box=L.latLngBounds(list.map(c=>[c.lat,c.lng]))
        if(zoom>=17.9||box.getNorthEast().distanceTo(box.getSouthWest())<3)group(list)
        else map.setView(box.getCenter(),Math.min(18,Math.max(zoom+1,map.getBoundsZoom(box,false,[100,100]))),{animate:false})
      })
    }
  }
  map.on('moveend',draw)
  map.on('click',e=>pick(e.latlng))
  const observer=new ResizeObserver(()=>{map.invalidateSize();draw()})
  observer.observe(map.getContainer())
  return {
    update(rows,kind,origin,radius,fit){
      results=rows;mode=kind;point=origin;limit=radius;focused=null
      position.clearLayers()
      if(point){
        if(limit)L.circle(point,{radius:limit*1000,color:'#257d89',opacity:.65,weight:1.6,dashArray:'5 5',fillOpacity:.08,interactive:false}).addTo(position)
        L.marker(point,{draggable:true,title:tr('選取位置，可拖曳','Drag to move your pin','ドラッグで移動'),zIndexOffset:900,
          icon:L.divIcon({className:'herePin',html:'<span></span>',iconSize:[18,18]})}).addTo(position).on('dragend',e=>pick(e.target.getLatLng()))
      }
      if(fit){
        const items=rows.filter(located)
        if(point){
          const d=limit||Math.max(.4,Math.min(28,items[0]?.distance*1.35||4))
          map.fitBounds(L.latLng(point).toBounds(2000*d),{padding:[22,24],maxZoom:16,animate:false})
        }else if(items.length&&fit!=='home'){
          map.fitBounds(items.map(c=>[c.lat,c.lng]),{maxZoom:15,padding:[36,35],animate:false})
        }else home()
      }
      draw()
    },
    focus(c){
      if(!located(c))return
      focused=c.id
      if(!map.getBounds().pad(-.08).contains(c)||map.getZoom()<11)map.setView(c,14,{animate:false})
      draw()
    },
    home
  }
}
