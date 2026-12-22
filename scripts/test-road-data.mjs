import assert from 'node:assert/strict'
import {current,located,category,bulletins,closeCameras} from '../road-data.js'

const minute=60000, now=Date.parse('2026-12-22T11:30:00+08:00')
const reports={items:[{}],published:new Date(now-10*minute).toISOString(),fetched:new Date(now).toISOString()}
assert.ok(current('reports',reports,now))
assert.equal(current('reports',reports,now+45*minute),false)
assert.equal(current('reports',{...reports,published:new Date(now-61*minute).toISOString()},now),false)
assert.equal(current('reports',{...reports,items:[]},now),false)
assert.equal(current('reports',reports,now-6*minute),false)
const catalog={updated:'2026-12-21',checked:'2026-12-22',items:[{}]}
assert.ok(current('highways',catalog,now))
assert.equal(current('highways',catalog,now+48*60*minute),false)
assert.equal(current('highways',{...catalog,checked:null},now),false)
const row={km:20.1,road:'國道3號',dir:'北上',kind:'事故',lat:null,lng:null}
const roads=[{km:20,dir:'S'},{km:20,dir:'N'},{km:25.2,dir:'N'},{km:21,dir:'E'}].map(c=>({...c,road:row.road,lat:24,lng:121}))
roads.push({km:20.1,road:'國道1號',dir:'N',lat:25,lng:121})
assert.equal(category(row,'freeway'),true)
assert.equal(category({...row,road:'台1線'},'freeway'),false)
assert.equal(category({...row,closed:true},'closure'),true)
assert.equal(category({...row,kind:'道路施工'},'works'),true)
const [estimate,exact,distant,unknown]=bulletins([row,{...row,lat:25,lng:121},{...row,km:33},{...row,km:null}],roads)
assert.ok(estimate.estimate&&located(estimate))
assert.equal(estimate.lat,24)
assert.equal(exact.lat,25)
assert.ok(!exact.estimate&&!located(distant)&&!located(unknown))
assert.deepEqual(closeCameras(row,roads),[roads[1],roads[0],roads[3]])
assert.deepEqual(closeCameras(unknown,roads),[])
console.log('Traffic indexes, report expiry, categories, marker estimates and nearby cameras passed.')
