// CWA county tables publish MM/DD and HH:mm in Taiwan. Use the nearest year
// so that observations just before midnight on New Year's Eve stay valid.
const minute=60_000
export function observedAt(day,time,now=Date.now()){
  if(!/^\d{2}\/\d{2}$/.test(day)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return NaN
  const year=new Date(now+8*60*minute).getUTCFullYear()
  const [m,d]=day.split('/').map(Number), [h,min]=time.split(':').map(Number)
  for(const y of [year,year-1,year+1]){
    const local=new Date(Date.UTC(y,m-1,d,h,min))
    if(local.getUTCMonth()!==m-1||local.getUTCDate()!==d)continue
    const stamp=local.getTime()-8*60*minute
    if(stamp-now<=2*minute&&now-stamp<=75*minute)return stamp
  }
  return NaN
}

// Rain is the day's accumulated amount. A wet morning must not draw rain all afternoon.
export function weatherKind(text){
  if(!text||/無觀測|無資料|不明/.test(text))return null
  if(/雷/.test(text))return 'storm'
  if(/雪|冰雹|霰/.test(text))return 'snow'
  if(/雨|毛毛/.test(text))return 'rain'
  if(/霧|靄|霾|煙|沙塵/.test(text))return 'fog'
  if(/多雲|少雲|晴時|晴有雲/.test(text))return 'partly'
  if(/陰|密雲/.test(text))return 'cloudy'
  if(/晴/.test(text))return 'clear'
  if(/強風/.test(text))return 'wind'
  return null
}

export function nearestWeather(site,rows,now=Date.now()){
  let best
  for(const [id,km] of site.slice(1)){
    const row=rows.get(id)
    if(!row||row.StationStatus!=='1')continue
    const at=observedAt(row.Date,row.Time,now)
    if(!Number.isFinite(at))continue
    const condition=row.Weather?.C, name=row.StationName?.C
    if(typeof condition!=='string'||condition.length>30||!name||typeof name!=='string'||name.length>50)continue
    const kind=weatherKind(condition)
    if(!kind)continue
    const nameEn=row.StationName?.E
    const t=row.Temperature?.C?.C
    const temp=/^-?\d+(\.\d)?$/.test(t)&&+t>=-35&&+t<=55?+t:null
    const wind=row.Wind?.MS?.C
    const ms=/^\d+(\.\d)?$/.test(wind)&&+wind<=100?+wind:null
    // Prefer a nearby station. A fresher report can outweigh a few kilometres.
    const score=km+(temp===null?2:0)+Math.max(0,(now-at)/minute-15)*.18
    if(!best||score<best.score)best={id,km,at,score,kind,temp,ms,condition,name,
      nameEn:typeof nameEn==='string'&&nameEn.length<=64?nameEn:name,day:row.Date,time:row.Time}
  }
  return best
}
