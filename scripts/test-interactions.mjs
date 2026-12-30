// Run after build. A stream repair must leave both the crawlable links and
// the interactive shortcuts usable across all three locales.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {artChoices,crossing} from '../map-art.js'
import {themePools} from '../theme-pools.js'
import {journeys} from './journeys.mjs'

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const pools={}
for(const lang of ['zh','en','ja']){
  const prefix=lang==='zh'?'':'/'+lang
  const data=JSON.parse(read((prefix?lang+'/':'')+'cameras.json'))
  const home=read((prefix?lang+'/':'')+'index.html')
  const guide=journeys(data,lang,prefix)
  assert.ok(home.includes('class="skyScene"'))
  assert.ok(home.includes('class="skyReturn"'))
  assert.deepEqual([...guide.matchAll(/data-journey="([^"]+)"/g)].map(m=>m[1]).sort(),Object.keys(themePools).sort())
  assert.doesNotMatch(guide,/<a [^>]*>(?:(?!<\/a>)[\s\S])*<button/)
  for(const key of Object.keys(themePools)){
    assert.ok(home.includes('class="journey" href="'+prefix+'/'+key+'/"'))
    assert.ok(home.includes('data-journey="'+key+'"'))
  }
  const first=data.find(c=>c.slug==='xiangshan')
  assert.ok(first)
  const retired=journeys(data.map(c=>c===first?{...c,offline:true}:c),lang,prefix)
  assert.ok(!retired.includes('data-stop="xiangshan"'))
  for(const [,slug] of guide.matchAll(/data-stop="([^"]+)"/g)){
    const c=data.find(c=>c.slug===slug)
    assert.ok(c&&!c.offline&&!c.maintenance)
    assert.ok(guide.includes('href="'+prefix+'/camera/'+slug+'/"'))
  }
  for(const key of ['islands','east','all']){
    const list=artChoices(key,data)
    const slugs=list.map(c=>c.slug)
    assert.ok(list.every(c=>!c.offline&&!c.maintenance))
    if(lang==='zh')pools[key]=slugs
    else assert.deepEqual(slugs,pools[key])
    if(list.length>1)assert.ok(!artChoices(key,data,list[0]).includes(list[0]))
    if(list.length)assert.deepEqual(artChoices(key,[list[0]],list[0]),[list[0]])
    assert.deepEqual(artChoices(key,data.map(c=>({...c,offline:true}))),[])
  }
}
assert.ok(!pools.east.includes('xiangshan'))
assert.ok(!pools.islands.includes('anping-sunset-platform'))
assert.deepEqual(artChoices('all',[]),[])
// The fishing boat recedes, changes sides only while invisible, and docks
// at the same coordinates so repeated trips don't drift across the chart.
for(let i=0;i<=100;i++){
  const {x,y,scale,alpha}=crossing(i/100)
  assert.ok(Math.abs(x)<=1&&Math.abs(y)<=1)
  assert.ok(scale>0&&scale<=1&&alpha>=0&&alpha<=1)
}
assert.ok(crossing(.36).x>0&&crossing(.64).x<0)
assert.equal(crossing(.54).alpha,0)
for(const t of [0,1]){
  const {x,y,alpha,scale}=crossing(t)
  assert.ok(Math.abs(x)+Math.abs(y)<1e-6)
  assert.equal(alpha,1)
  assert.equal(scale,1)
}
console.log('Interactive guides and art choices passed for three locales, including unavailable streams.')
