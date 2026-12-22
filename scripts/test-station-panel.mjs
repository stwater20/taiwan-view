import assert from 'node:assert/strict'
import {readStations,stationMatch} from '../station-data.js'

const quick='O-A0003-001',slow='O-A0001-001',rain='O-A0002-001'
const now=Date.parse('2026-01-01T00:10:00+08:00')
const cam={lat:'25.1',lng:'121.5',slug:'road-1'}
const station=(id='C0A100',iso='2026-01-01T00:00:00+08:00',lat=25.1)=>({
  StationName:'測試站',StationId:id,ObsTime:{DateTime:iso},
  GeoInfo:{Coordinates:[
    {CoordinateName:'TWD67',StationLatitude:'19',StationLongitude:'112'},
    {CoordinateName:'WGS84',StationLatitude:lat,StationLongitude:'121.5'}
  ]},
  WeatherElement:{Weather:'多雲',AirTemperature:'18.3'},
  RainfallElement:{Past1hr:{Precipitation:'0.0'},Now:{Precipitation:'5.5'},Past24hr:{Precipitation:'32.0'}}
})
const payload=(id,rows)=>({cwaopendata:{dataid:id===quick?'O-A0003_001':id,dataset:{Station:rows}}})
const read=(id,...rows)=>readStations(id,payload(id,rows))
const nearest=(rows,at=now)=>stationMatch(cam,rows,at)
assert.throws(()=>readStations(rain,payload(quick,[station()])))
assert.deepEqual(read(quick,null,{},station('???')),[])
const data=read(quick,station())
assert.equal(nearest(data).temp,18.3)
assert.equal(nearest(data).kind,'partly')
assert.equal(nearest(data).km,0)
assert.equal(nearest(data,now+26*60000),null)
assert.equal(nearest(data,now-13*60000),null)
assert.equal(stationMatch({lat:null,lng:121.5},data,now),null)
assert.equal(nearest(read(quick,station('C0A000',undefined,25.2))),null)
assert.equal(nearest(read(quick,station('C0A000',undefined,25.11))).km.toFixed(1),'1.1')
assert.equal(nearest(read(slow,station()),now+61*60000).temp,18.3)
assert.equal(nearest(read(slow,station()),now+81*60000),null)
const bad=station()
bad.WeatherElement.AirTemperature='-99'
assert.equal(nearest(read(quick,bad)).temp,null)
assert.equal(nearest(read(quick,bad,station('C0A101',undefined,25.12))).id,'C0A101')
bad.WeatherElement.Weather='-99'
assert.deepEqual(read(slow,bad),[])
const gauge=station('C1A100')
assert.equal(nearest(read(rain,gauge)).hour,0)
assert.equal(nearest(read(rain,gauge)).today,5.5)
const previous=station('C1A120','2025-12-31T23:50:00+08:00')
assert.equal(nearest(read(rain,previous)).today,null)
assert.equal(nearest(read(rain,previous)).hour,0)
assert.equal(nearest(read(rain,gauge),now+26*60000),null)
gauge.RainfallElement.Past1hr.Precipitation='T'
gauge.RainfallElement.Now.Precipitation='X'
assert.equal(nearest(read(rain,gauge)).hour,'T')
assert.equal(nearest(read(rain,gauge)).today,null)
gauge.RainfallElement.Past1hr.Precipitation='-98'
assert.equal(nearest(read(rain,gauge)).hour,0)
for(const marker of ['-99','-990.0','X',null,'']){
  gauge.RainfallElement.Past1hr.Precipitation=marker
  assert.equal(nearest(read(rain,gauge)),null)
}

// Render all languages against the same mocked HTTP cache. Check that the
// real subscriptions share in-flight loads and clean up on unmount.
const make=()=>({
  children:[],style:{setProperty(){}},classList:{add(){}},setAttribute(){},
  append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items},
  querySelectorAll(){return []}
})
const text=node=>[node.textContent,...node.children.map(text)].filter(Boolean).join('')
const events=new Map()
const listeners={
  addEventListener(k,f){events.set(k,f)},
  removeEventListener(k,f){if(events.get(k)===f)events.delete(k)}
}
globalThis.document={...listeners,documentElement:{},head:make(),querySelector:()=>null,createElement:make}
globalThis.window=listeners
let requests=0
Date.now=()=>now
globalThis.fetch=async url=>{
  requests++
  const id=url.split('/').at(-1).slice(0,-5)
  return {ok:true,json:async()=>payload(id,[station('466920')])}
}
const panels=[],stops=[]
try{
  for(const lang of ['zh-Hant','en','ja']){
    document.documentElement.lang=lang
    const {stationPanel}=await import('../station-panel.js?lang='+lang)
    const el=make()
    stops.push(stationPanel(el,cam))
    panels.push(el)
    if(lang==='zh-Hant'){
      const stop=stationPanel(make(),cam)
      stop()
    }
  }
  await import('../station-names.js?v=11')
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(requests,3)
  for(const el of panels){
    assert.match(text(el),/18\.3°C/)
    assert.match(text(el),/01\/01 00:00/)
    assert.match(text(el),/5\.5 mm/)
    assert.doesNotMatch(text(el),/32\.0 mm/)
  }
  assert.match(text(panels[0]),/近 1 小時/)
  assert.match(text(panels[1]),/Taipei/)
  assert.match(text(panels[1]),/Last hour/)
  assert.match(text(panels[2]),/今日の累計/)
}finally{
  stops.forEach(stop=>stop())
}
assert.equal(events.size,0)
console.log('Station panel passed for weather, rainfall, midnight, distance, missing reports, three languages and shared requests.')
