import {sites} from './weather-sites.js?v=8'
import {nearestWeather} from './weather-data.js?v=8'

const counties=new Map()
const allowed=new Set(Object.values(sites).map(site=>site[0]))
const period=600_000
// These are the public data files behind the CWA county observation tables.
// They are classic scripts, not JSON. Run each in an ephemeral opaque origin.
// No access to the map's DOM, cookies, storage, navigation, popups or network APIs.
function loadCounty(code){
  return new Promise(resolve=>{
    if(!allowed.has(code)||!/^\d{2,5}$/.test(code)){resolve(null);return}
    const frame=document.createElement('iframe')
    frame.hidden=true
    frame.setAttribute('sandbox','allow-scripts')
    frame.setAttribute('credentialless','')
    frame.referrerPolicy='no-referrer'
    const nonce=crypto.getRandomValues(new Uint32Array(4)).join('')
    const url='https://www.cwa.gov.tw/Data/js/Observe/County/'+code+'.js?T='+Math.floor(Date.now()/period)
    frame.srcdoc=`<!doctype html><meta charset="utf-8">
      <meta name="referrer" content="no-referrer">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}' https://www.cwa.gov.tw/Data/js/Observe/County/${code}.js; base-uri 'none'; form-action 'none'">
      <script src="${url}"></script>
      <script nonce="${nonce}">parent.postMessage(window.ST?.['${code}'] || null, '*')</script>`
    const timeout=setTimeout(()=>done(null),12000)
    function done(data){
      clearTimeout(timeout)
      window.removeEventListener('message',receive)
      frame.remove()
      resolve(data)
    }
    function receive(event){
      if(event.source!==frame.contentWindow||event.origin!=='null')return
      const results=new Map()
      if(event.data&&typeof event.data==='object'){
        for(const row of Object.values(event.data).slice(0,200)){
          if(typeof row?.StationID==='string')results.set(row.StationID,row)
        }
      }
      done(results.size?results:null)
    }
    window.addEventListener('message',receive)
    document.body.append(frame)
  })
}
function update(group){
  const now=Date.now()
  for(const entry of [...group.listeners]){
    const obs=nearestWeather(entry.site,group.rows,now)
    const key=obs?[obs.id,obs.at,obs.temp,obs.condition,obs.ms].join(':'):group.checked?'missing':'loading'
    if(entry.key!==key){
      entry.key=key
      entry.render(obs,key==='loading')
    }
  }
}
function refresh(group){
  if(document.hidden||!group.listeners.size)return
  update(group)
  const now=Date.now()
  if(group.inflight||now<group.next)return
  group.inflight=true
  loadCounty(group.code).then(rows=>{
    group.inflight=false
    group.checked=true
    if(rows)group.rows=rows
    group.next=Date.now()+(rows?period:120_000)
    update(group)
  })
}
function refreshVisible(){
  for(const group of counties.values())refresh(group)
}
setInterval(refreshVisible,30_000)
document.addEventListener('visibilitychange',refreshVisible)
window.addEventListener('pageshow',refreshVisible)

export function observe(slug,render){
  const site=sites[slug]
  if(!Array.isArray(site)){render(null,false);return ()=>{}}
  const code=site[0]
  if(!counties.has(code))counties.set(code,{code,rows:new Map(),next:0,listeners:new Set()})
  const group=counties.get(code)
  const entry={site,render}
  group.listeners.add(entry)
  refresh(group)
  return ()=>group.listeners.delete(entry)
}
