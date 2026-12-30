// No last-known incident snapshot is bundled with the site.
const base='https://raw.githubusercontent.com/stwater20/taiwan-view/live-data/'
const minute=60_000
export const located=c=>Number.isFinite(c?.lat)&&Number.isFinite(c?.lng)&&c.lat>20&&c.lat<27&&c.lng>=118&&c.lng<=124
export function current(key,data,now=Date.now()){
  if(!Array.isArray(data?.items)||!data.items.length)return false
  const age=stamp=>now-Date.parse(stamp)
  const fresh=(stamp,limit)=>age(stamp)>=-5*minute&&age(stamp)<limit
  if(key==='reports')return fresh(data.fetched,45*minute)&&fresh(data.published,60*minute)
  return [data.checked,data.updated].every(day=>/^\d{4}-\d\d-\d\d$/.test(day)&&fresh(day+'T00:00:00+08:00',72*60*minute))
}
export function makeFeed(changed){
  const cache={},pending=new Set(),due={}
  function get(key){
    if(current(key,cache[key]))return cache[key]
    return null
  }
  function refresh(key,force=false){
    if(pending.has(key)||(!force&&Date.now()<due[key]))return
    pending.add(key)
    const cancel=new AbortController(),timer=setTimeout(()=>cancel.abort(),20000)
    const remote=key!=='scenic'
    const path=remote?base+key+'.json':'../cameras.json?v=16'
    fetch(path,{credentials:'omit',signal:cancel.signal,referrerPolicy:'no-referrer',cache:'no-cache'}).then(r=>{
      if(!r.ok)throw Error(r.status)
      return r.json()
    }).then(data=>{
      if(!remote)cache.scenic={items:data}
      else{
        if(!current(key,data))throw Error('expired')
        if(key!=='reports'){
          const valid=url=>/^https:\/\/cctv-ss\d+\.thb\.gov\.tw(:443)?\//.test(url)
          data.items=data.items.filter(c=>located(c)&&valid(c.url)&&valid(c.snap))
        }
        const previous=cache[key]
        if(!previous||(key==='reports'?previous.fetched<=data.fetched:previous.checked<=data.checked))cache[key]=data
      }
      due[key]=Date.now()+(key==='reports'?5*minute:60*minute)
    }).catch(()=>{due[key]=Date.now()+2*minute}).finally(()=>{
      pending.delete(key)
      clearTimeout(timer)
      changed(key)
    })
  }
  return {get:key=>key==='scenic'?cache.scenic:get(key),refresh,pending}
}
export function bulletins(reports,cameras){
  const roads=new Map()
  for(const c of cameras){
    if(!roads.has(c.road))roads.set(c.road,[])
    roads.get(c.road).push(c)
  }
  return reports.map(r=>{
    if(located(r)||!r.road||!Number.isFinite(r.km))return r
    const pool=roads.get(r.road)
    if(!pool)return r
    const nearest=pool.reduce((a,b)=>Math.abs(b.km-r.km)<Math.abs(a.km-r.km)?b:a)
    // A road name on its own is not a location. Show approximate pins only
    // for reports that have a camera on the same road within two kilometres.
    if(Math.abs(nearest.km-r.km)>2)return r
    return {...r,lat:nearest.lat,lng:nearest.lng,estimate:true}
  })
}
export function category(r,group){
  switch(group){
    case 'collision':return r.kind==='事故'
    case 'freeway':return r.kind==='事故'&&/^國道/.test(r.road||r.area)
    case 'works':return r.kind.includes('施工')
    case 'closure':return r.closed
    default:return true
  }
}
export function closeCameras(r,cameras){
  const dir={'南下':'S','北上':'N','東行':'E','西行':'W','東向':'E','西向':'W'}[r.dir]
  if(!r.road||!Number.isFinite(r.km))return []
  const diff=c=>Math.abs(c.km-r.km)
  return cameras.filter(c=>c.road===r.road&&diff(c)<=5)
    .sort((a,b)=>diff(a)-diff(b)||Number(b.dir===dir)-Number(a.dir===dir)).slice(0,4)
}
