import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pairings,readPair,sceneLink,matchPair} from '../pair.js'
for(const prefix of ['','en/','ja/']){
  const base='https://taiwan-view.sectools.tw/'+prefix
  const cams=JSON.parse(readFileSync(new URL('../'+prefix+'cameras.json',import.meta.url)))
  const a=cams.find(c=>!c.offline&&!c.maintenance)
  for(const ids of pairings){
    const pair=readPair(cams,ids.join(','))
    if(pair){
      assert.deepEqual(pair.map(c=>c.slug),ids)
      assert.equal(sceneLink(pair,base+'?lat=23&weather=rain#foo'),base+'?pair='+ids.join(','))
      assert.equal(sceneLink(pair,base,true),base+'?pair='+ids.join(',')+'&via=share')
      assert.equal(sceneLink([pair[0]],base),base+'camera/'+ids[0]+'/')
      assert.equal(readPair([{...pair[0],offline:true},pair[1]],ids.join(',')),null)
      assert.equal(readPair([pair[0],{...pair[1],maintenance:true}],ids.join(',')),null)
    }
  }
  for(const v of [null,'',',',a.slug,a.slug+','+a.slug,'../,'+a.slug,'x,y,z'])assert.equal(readPair(cams,v),null)
  assert.equal(matchPair([a]),null)
  for(const first of cams.filter(c=>!c.offline&&!c.maintenance)){
    const [one,two]=matchPair(cams,first)
    assert.equal(first,one)
    assert.notEqual(one,two)
    assert.ok(!two.maintenance&&!two.offline)
  }
  for(const path of ['nearby/','traffic/']){
    const finder=readFileSync(new URL('../'+prefix+path+'index.html',import.meta.url),'utf8')
    assert.doesNotMatch(finder,/id="openNow"|data-book/)
  }
}
console.log('Passed multilingual view sharing, privacy and unavailable-pair checks.')
