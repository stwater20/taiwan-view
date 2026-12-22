import {weatherKind} from './weather-data.js?v=8'
import {sites} from './weather-sites.js?v=8'

// CWA O-A0003 (10-minute weather), O-A0001 (hourly, more stations),
// O-A0002 (rain gauges). Never infer present weather from accumulated rain.
// Field definitions: https://opendata.cwa.gov.tw/opendatadoc/Observation/O-A0002-001.pdf
const minute=60_000, day=1440*minute, zone=480*minute
const localDay=at=>Math.floor((at+zone)/day)
const scalar=value=>typeof value==='number'||(typeof value==='string'&&/^-?\d+(\.\d+)?$/.test(value))?Number(value):NaN
function rain(raw,hour){
  if(raw==='T')return 'T'
  const n=scalar(raw)
  // -98 means no precipitation for six hours. It says nothing about
  // earlier hours of this calendar day.
  if(hour&&n===-98)return 0
  return n>=0&&n<=3000?n:null
}

export function readStations(id,json){
  const doc=json?.cwaopendata,stations=doc?.dataset?.Station
  if(doc?.dataid?.replace('_','-')!==id||!Array.isArray(stations))throw Error('Unexpected CWA dataset')
  const rows=[]
  for(const station of stations){
    const coords=station?.GeoInfo?.Coordinates
    const pos=Array.isArray(coords)&&coords.find(p=>p?.CoordinateName==='WGS84')
    if(!pos)continue
    const lat=scalar(pos.StationLatitude),lng=scalar(pos.StationLongitude)
    const code=station.StationId,name=station.StationName,iso=station.ObsTime?.DateTime
    if(!(lat>=-90&&lat<=90&&lng>=-180&&lng<=180)||typeof code!=='string'||!/^[A-Z0-9]{5,7}$/.test(code)||
       typeof name!=='string'||!name||name.length>80||typeof iso!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/.test(iso))continue
    const at=Date.parse(iso)
    if(!Number.isFinite(at))continue
    const row={id:code,name,lat,lng,at,source:id}
    if(id==='O-A0002-001'){
      const values=station.RainfallElement
      const hour=rain(values?.Past1hr?.Precipitation,true)
      const today=rain(values?.Now?.Precipitation,false)
      if(hour!==null||today!==null)rows.push({...row,hour,today})
    }else{
      const weather=station.WeatherElement
      const condition=weather?.Weather,t=scalar(weather?.AirTemperature)
      if(typeof condition!=='string'||condition.length>32)continue
      const kind=weatherKind(condition)
      const temp=t>=-35&&t<=55?t:null
      if(kind)rows.push({...row,condition,kind,temp})
    }
  }
  return rows
}

const rad=Math.PI/180
function distance(lat,lng,row){
  const a=Math.sin((row.lat-lat)*rad/2)**2
    +Math.cos(lat*rad)*Math.cos(row.lat*rad)*Math.sin((row.lng-lng)*rad/2)**2
  return 12742*Math.asin(Math.min(1,Math.sqrt(a)))
}

export function stationMatch(camera,rows,now=Date.now()){
  const lat=scalar(camera.lat),lng=scalar(camera.lng)
  if(!(lat>=-90&&lat<=90&&lng>=-180&&lng<=180))return null
  // On known scenic routes keep the same mountain and island safeguards as
  // the map. Road cameras use coordinates alone, as do all rain gauges.
  const nearby=sites[camera.slug]
  let best=null,score=Infinity
  for(const row of rows){
    const age=(now-row.at)/minute
    if(age< -2||age>(row.source==='O-A0001-001'?90:35))continue
    if(Math.abs(lat-row.lat)>.1||Math.abs(lng-row.lng)>.11)continue
    const km=distance(lat,lng,row)
    if(km>10)continue
    let rank=km
    if(row.kind){
      if(Array.isArray(nearby)&&!nearby.some(item=>Array.isArray(item)&&item[0]===row.id.slice(0,5)))continue
      // Prefer more recent weather when stations are similarly close.
      rank+=Math.max(0,age-15)*.04+(row.temp===null?10:0)
    }else{
      // Midnight in Taiwan can occur while the most recent gauge report
      // still refers to yesterday. Keep its rolling hour, never its total.
      const today=localDay(row.at)===localDay(now)?row.today:null
      if(today===null&&row.hour===null)continue
      if(today===null||row.hour===null)rank+=10
    }
    if(rank<score||(rank===score&&row.at>best.at)){
      score=rank
      best={...row,km}
    }
  }
  if(best&&!best.kind&&localDay(best.at)!==localDay(now))best.today=null
  return best
}

// A single request per feed serves every mounted panel. Keep the last
// successful reports across brief outages, subject to stationMatch's TTLs.
const feeds=[
  {id:'O-A0003-001',period:10,lag:13},
  {id:'O-A0001-001',period:60,lag:29},
  {id:'O-A0002-001',period:10,lag:6}
].map(feed=>({...feed,rows:[],next:0,checked:false}))
const listeners=new Set()
let timer
function update(entries=listeners){
  if(!listeners.size||document.hidden)return
  const now=Date.now(),[fast,hourly,gauges]=feeds
  const air=fast.rows.concat(hourly.rows)
  for(const {camera,render} of entries){
    render(stationMatch(camera,air,now),stationMatch(camera,gauges.rows,now),
      !fast.checked||!hourly.checked,!gauges.checked)
  }
}
async function fetchFeed(feed){
  const request=feed.request=new AbortController()
  const timeout=setTimeout(()=>request.abort(),15_000)
  let delay=2*minute
  try{
    const response=await fetch('https://cwaopendata.s3.ap-northeast-1.amazonaws.com/Observation/'+feed.id+'.json',
      {cache:'no-cache',signal:request.signal})
    if(!response.ok)throw Error('CWA observation unavailable')
    const rows=readStations(feed.id,await response.json())
    if(feed.request!==request||!rows.length)return
    const at=Math.max(...rows.map(row=>row.at))
    if(at>Date.now()+2*minute||at<(feed.latest||0))return
    feed.latest=at
    feed.rows=rows
    const nextReport=at+(feed.period+feed.lag)*minute
    delay=Math.min(feed.period*minute,Math.max(delay,nextReport-Date.now()))
  }catch{
    // Network errors leave the other panel and still-current rows usable.
  }finally{
    clearTimeout(timeout)
    if(feed.request===request){
      feed.request=null
      feed.checked=true
      feed.next=Date.now()+delay
      update()
    }
  }
}
function loadIfDue(){
  if(document.hidden||!listeners.size)return
  for(const feed of feeds)if(!feed.request&&Date.now()>=feed.next)fetchFeed(feed)
}
function refresh(){
  update()
  loadIfDue()
}
export function observeStations(camera,render){
  const entry={camera,render}
  listeners.add(entry)
  if(listeners.size===1){
    timer=setInterval(refresh,30_000)
    document.addEventListener('visibilitychange',refresh)
    window.addEventListener('pageshow',refresh)
  }
  update([entry])
  loadIfDue()
  return ()=>{
    if(!listeners.delete(entry)||listeners.size)return
    clearInterval(timer)
    document.removeEventListener('visibilitychange',refresh)
    window.removeEventListener('pageshow',refresh)
    // Switching cameras in one task should reuse in-flight requests.
    queueMicrotask(()=>{
      if(listeners.size)return
      for(const feed of feeds){
        feed.request?.abort()
        feed.request=null
      }
    })
  }
}
