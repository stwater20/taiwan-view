// Run with node scripts/test_picks.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pickNow} from '../picks.js'
import {taiwanSky} from '../solar.js'
import {themePools} from '../theme-pools.js'

const catalog = (prefix='')=>JSON.parse(readFileSync(new URL('..'+prefix+'/cameras.json',import.meta.url)))
const cams = Object.freeze(catalog().map(Object.freeze))
const camera = slug=>({...cams.find(c=>c.slug===slug),offline:false,maintenance:false})
const noon = new Date('2027-01-01T12:00:00+08:00')
const midnight = new Date('2026-12-31T16:00:00Z')
const slugs = result=>result.map(p=>p.camera.slug)
const minute = 60_000
const east = camera('sanxiantai'), west = camera('anping-sunset-platform')
const limited = [east,west,east,{...camera('tamsui-wharf'),maintenance:true},{...camera('xiangshan'),offline:true}]
assert.deepEqual(pickNow([],null,noon),[])
assert.deepEqual(pickNow(limited.slice(-2),null,noon),[])
assert.deepEqual(slugs(pickNow(limited,null,noon)).sort(),[west.slug,east.slug])

// Local solar times use the individual viewpoint, not the central Taiwan clock.
for (const [cam,event,tag,zh,ja] of [[east,'sunrise','dawn','日出','日の出'],[west,'sunset','dusk','日落','日没']]) {
  const clock = taiwanSky(noon,cam.lat,cam.lng)[event]
  const peak = new Date('2027-01-01T'+clock+':00+08:00')
  const before = new Date(peak-12*minute)
  const reports = new Map([[cam.slug,{kind:'clear',at:+before}]])
  for (const [lang,label] of [['zh-Hant','約 12 分鐘後'+zh],['en',event==='sunrise'?'Sunrise in ~12 min':'Sunset in ~12 min'],['ja',ja+'まで約12分']]) {
    const [top] = pickNow([east,west],reports,before,lang)
    assert.equal(top.camera,cam)
    assert.equal(top.tag,tag)
    assert.equal(top.reason,label)
    assert.ok(pickNow([cam],null,peak,lang)[0].reason.includes(clock))
  }
  reports.set(cam.slug,{kind:'rain',at:+before})
  assert.equal(pickNow([cam],reports,before)[0].tag,'rain')
}

const observations = new Map([
  [east.slug,{kind:'clear',at:+noon}],
  [west.slug,{kind:'rain',at:+noon}],
  ['taipingshan',{kind:'fog',condition:'霧',at:+noon}],
])
const subset = [east,west,camera('taipingshan'),camera('xiangshan')]
const day = pickNow(subset,observations,noon)
assert.deepEqual(day.map(p=>p.tag),['sun','cloud','rain'])
assert.deepEqual(slugs(day),[east.slug,'taipingshan',west.slug])
assert.deepEqual(day,pickNow(subset,observations,noon))
assert.equal(new Set(day.map(p=>p.camera.city)).size,3)
const single = (kind,age,now=noon,c=east)=>pickNow([c],new Map([[c.slug,{kind,at:now-age*minute}]]),now)[0]
assert.equal(single('rain',75).tag,'rain')
for (const age of [76,-3,NaN]) assert.equal(single('rain',age).tag,'day')
assert.equal(single('rain',10,midnight).tag,'rain')
assert.equal(single('clear',10,midnight).tag,'night')
assert.equal(single('rain',0,noon,camera('wuling-salmon')).tag,'day')
assert.ok(!single('storm',0).reason.includes('雨'))

// A dark beach with a report should not displace a camera from the night tour.
const night = pickNow([east,...themePools['night-view'].map(camera)],new Map([[east.slug,{kind:'rain',at:+midnight}]]),midnight)
assert.equal(night.length,3)
assert.ok(night.every(p=>themePools['night-view'].includes(p.camera.slug)))
const localized = [['zh-Hant',cams],['ja',catalog('/ja')],['en',catalog('/en')]]
const rotation = new Set()
for (let hour=0;hour<24;hour++) {
  const now = new Date(+midnight+hour*60*minute)
  const expected = slugs(pickNow(cams,null,now))
  rotation.add(expected.join())
  for (const [lang,list] of localized) {
    const picked = pickNow(list,null,now,lang)
    assert.equal(new Set(slugs(picked)).size,3)
    assert.deepEqual(slugs(picked),expected)
    for (const {camera,tag,reason} of picked) {
      assert.ok(!camera.offline&&!camera.maintenance)
      assert.match(tag,/^(dawn|day|dusk|night)$/)
      assert.ok(reason.length>0&&reason.length<=24&&!reason.includes('\n'))
    }
  }
}
assert.ok(rotation.size>3)
console.log('Picks passed: local sun times, report freshness, contrasting views, overnight curation, availability, rotation and three languages.')
