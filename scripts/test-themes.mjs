// Run with node scripts/test-themes.mjs. Exercise the generator without writing pages.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {themePools} from '../theme-pools.js'
import {taiwanSky} from '../solar.js'
import {buildThemes,themeNav} from './themes.mjs'

const keys = ['weather','rain','sunrise','sunset','sea-of-clouds','snow','night-view']
assert.deepEqual(Object.keys(themePools),keys)
const titles = new Set()
for (const [i,id] of ['zh','en','ja'].entries()) {
  const prefix = id==='zh'?'':'/'+id
  const tr = (...values)=>values[i]
  const cameras = JSON.parse(readFileSync(new URL('..'+prefix+'/cameras.json',import.meta.url)))
  const home = ['Map',prefix+'/']
  const cameraPath = c=>prefix+'/camera/'+c.slug+'/'
  const nav = themeNav(id,prefix)
  const seen = []
  const page = ({theme,title,description,image,crumbs,body,schema})=>{
    const path = crumbs.at(-1)[1]
    const key = path.slice(prefix.length+1,-1)
    assert.ok(keys.includes(key))
    assert.ok(theme && title && description && image)
    assert.ok(!titles.has(title))
    titles.add(title)
    seen.push(key)
    assert.ok(nav.includes('href="'+path+'"'))
    assert.ok(body.includes('href="'+path+'" aria-current="page"'))
    assert.ok(!body.includes('undefined') && !body.includes('NaN'))
    assert.equal((body.match(/<h1>/g)||[]).length,1)
    assert.equal(schema[0].url,'https://taiwan-view.sectools.tw'+path)
    const slugs = [...body.matchAll(/data-camera="([^"]+)"/g)].map(m=>m[1])
    const requested = themePools[key].length ? themePools[key] : cameras.map(c=>c.slug)
    const available = requested.filter(slug=>{
      const c = cameras.find(c=>c.slug===slug)
      assert.ok(c)
      return !c.offline && !c.maintenance
    })
    assert.deepEqual(slugs,available)
    assert.equal(new Set(slugs).size,slugs.length)
    if (available.length) assert.ok(body.includes('?theme='+key+'&amp;film=auto'))
    if (key==='rain') {
      assert.ok(body.includes('<template>'))
      assert.ok(body.includes('?weather=rain'))
      assert.ok(body.includes('?radar=1'))
    }
    const solar = key==='sunrise' || key==='sunset'
    assert.equal(body.includes('data-day="1"'),solar)
    if (solar) for (const slug of slugs) {
      const {lat,lng}=cameras.find(c=>c.slug===slug)
      assert.match(taiwanSky(new Date('2026-12-31T16:01:00Z'),lat,lng)[key],/^\d\d:\d\d$/)
    }
  }
  // Simulate new stream failures in addition to the catalog's current outages.
  cameras.find(c=>c.slug==='sanxiantai').offline=true
  cameras.find(c=>c.slug==='wuling-pass').maintenance=true
  buildThemes({cameras,id,prefix,tr,home,page,cameraPath,photo:c=>c.photo||c.source,
    gridLink:({href})=>href,icon:x=>x,itemList:x=>x,escape:x=>x})
  assert.deepEqual(seen,keys)
}
assert.equal(titles.size,21)
console.log('Theme tests passed: 21 guides, language links, camera pools, unavailable streams, solar and rain filters.')
