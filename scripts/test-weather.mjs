import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sites} from '../weather-sites.js'
import {nearestWeather,observedAt,weatherKind} from '../weather-data.js'
import {weatherArt} from '../weather-art.js'
const cams=JSON.parse(readFileSync(new URL('../cameras.json',import.meta.url)))
assert.deepEqual(cams.map(c=>c.slug).sort(),Object.keys(sites).sort())
assert.equal(new Set(Object.values(sites).map(s=>s[0])).size,22)
for(const [code,...places] of Object.values(sites)){
  assert.match(code,/^\d{2,5}$/)
  assert.ok(places.length>0)
  for(const [id,km] of places){
    assert.match(id,/^[A-Z0-9]{4,8}$/)
    assert.ok(km>=0&&km<=12)
  }
}
const now=Date.parse('2026-01-01T00:10:00+08:00')
assert.equal(observedAt('12/31','23:50',now),now-20*60000)
assert.equal(observedAt('01/01','00:10',now),now)
for(const [date,time] of [['12/31','22:54'],['01/01','01:00'],['01/01','24:80'],['11/31','23:59'],['','']]){
  assert.ok(Number.isNaN(observedAt(date,time,now)))
}
for(const [word,kind] of Object.entries({'晴':'clear','晴時多雲':'partly','陰':'cloudy','陰有雨':'rain','多雲有雷雨':'storm','陰有靄':'fog','陰有雪':'snow','強風':'wind'})){
  assert.equal(weatherKind(word),kind)
  assert.ok(weatherArt(kind,'test').includes('viewBox="0 0 64 55"'))
}
for(const value of ['無觀測','-','','無資料'])assert.equal(weatherKind(value),null)
function mock(condition,temp,status='1',time='00:00'){
  return {StationStatus:status,Weather:{C:condition},Temperature:{C:{C:temp}},StationName:{C:'測試站',E:'Test'},
    Rain:{C:'32.5'},Date:'01/01',Time:time,Wind:{MS:{C:'-'}}}
}
const taipei=sites.xiangshan, tainan=sites['anping-sunset-platform']
const data=new Map([[taipei[1][0],mock('陰有雨','14.6')],[tainan[1][0],mock('晴','21.2')]])
assert.equal(nearestWeather(taipei,data,now).kind,'rain')
assert.equal(nearestWeather(tainan,data,now).kind,'clear')
assert.equal(nearestWeather(tainan,data,now).ms,null)
assert.equal(nearestWeather(taipei,data,now+66*60000),undefined)
data.set(taipei[1][0],mock('晴','23','3'))
assert.equal(nearestWeather(taipei,data,now),undefined)
data.set(taipei[2][0],mock('陰有雪','-2.3'))
assert.equal(nearestWeather(taipei,data,now).temp,-2.3)
data.set(taipei[2][0],mock('陰','-'))
assert.equal(nearestWeather(taipei,data,now).temp,null)
data.set(taipei[1][0],mock('陰','0.0'))
assert.equal(nearestWeather(taipei,data,now).temp,0)
console.log('Weather tests passed: '+cams.length+' cameras, 22 counties, localized rain vs sunshine, timestamps, missing data and backup stations.')
