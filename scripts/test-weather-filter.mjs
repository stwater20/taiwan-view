import assert from 'node:assert/strict'
import {weatherKind} from '../weather-data.js'
import {matchesWeather,weatherIndex} from '../weather-filter.js'
const report=condition=>({kind:weatherKind(condition),condition})
for(const word of ['雨','陰有雨','陣雨','毛毛雨','多雲有雷雨','雷陣雨']){
  assert(matchesWeather('rain',report(word)),word)
}
for(const word of ['陰','晴','多雲','陰有霧','雪','雷聲','無觀測']){
  assert(!matchesWeather('rain',report(word)),word)
}
assert(!matchesWeather('rain',undefined))
assert(matchesWeather('',undefined))
for(const [key,condition] of Object.entries({clear:'晴',partly:'晴時多雲',cloudy:'陰',fog:'靄',snow:'雪'}))
  assert(matchesWeather(key,report(condition)))
const cams=[{slug:'north'},{slug:'south'},{slug:'off',maintenance:true}]
const monitors=new Map()
const index=weatherIndex(cams,(slug,render)=>{
  monitors.set(slug,render)
  render(slug==='north'?report('陰有雨'):null,slug==='south')
  return ()=>monitors.delete(slug)
},()=>{})
const matches=()=>cams.filter(c=>matchesWeather('rain',index.reports.get(c))).map(c=>c.slug)
index.start()
assert.deepEqual([...monitors.keys()],['north','south'])
assert(!index.ready)
assert.deepEqual(matches(),['north'])
monitors.get('south')(report('雷雨'),false)
assert(index.ready)
assert.deepEqual(matches(),['north','south'])
monitors.get('north')(report('晴'),false)
assert.deepEqual(matches(),['south'])
monitors.get('south')(undefined,false)
assert(index.ready)
assert.deepEqual(matches(),[])
index.stop()
assert.equal(monitors.size,0)
assert.equal(index.reports.size,0)
console.log('Weather filters passed: phenomena, missing reports, maintenance, live changes and cleanup.')
