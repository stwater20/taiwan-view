import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

// Exercise the dialog and its real RAF clock with local stand-ins for WebGL,
// weather subscriptions and YouTube. No network or browser required.
let now=0,raf=null,watching,imports=0,created=0,destroyed=0,createDelay
const settle=()=>new Promise(resolve=>setImmediate(resolve))
const events={},nodes={},streams=[],selected=[],moves=[]
const node=selector=>nodes[selector]??={
  style:{},setAttribute(){},removeAttribute(){},replaceChildren(){}
}
const room={
  ...node('room'),open:false,querySelector:node,
  classList:{add(){},remove(){}},
  addEventListener(type,handler){events[type]=handler},
  showModal(){this.open=true},
  close(){this.open=false;events.close()}
}
const src=readFileSync(new URL('../movie.js',import.meta.url),'utf8')
  .replace(/^import .*$/gm,'')
  .replace(/import\('\/flight\.js[^']*'\)/,'importFlight()')
  .replace('export function cinema','function cinema')
const cinema=runInNewContext(src+'\ncinema',{
  URL,location:{href:'https://taiwan-view.sectools.tw/'},
  document:{documentElement:{lang:'zh-TW'},addEventListener(){}},
  window:{addEventListener(){}},performance:{now:()=>now},
  requestAnimationFrame(fn){assert.equal(raf,null);raf=fn;return 1},
  cancelAnimationFrame(){raf=null},
  async importFlight(){
    imports++
    return {async createFlight(){
      created++
      await createDelay
      return {move(a,b){moves.push([a.slug,b.slug])},destroy(){destroyed++}}
    }}
  },
  watchWeather(c){
    assert.equal(watching,undefined)
    watching=c.slug
    return ()=>{watching=undefined}
  }
})
function advance(seconds){
  for(let i=0;i<seconds*10;i++){
    now+=100
    const tick=raf
    raf=null
    tick?.(now)
  }
}
const a={slug:'a',lat:25},b={slug:'b',lat:24},c={slug:'c',lat:23}
const offline={slug:'off',lat:26,maintenance:true}
const start=cinema({
  room,cams:[a,b,c,offline],icon:()=>'',
  frame(c){streams.push(c.slug);return ''},
  selectSpot(c){selected.push(c.slug)}
})
await start(a,[offline])
assert(!room.open)
await start(a,[b,offline],'下雨')
assert(node('.routeWord').textContent.startsWith('下雨'))
assert(node('.forward').disabled)
assert.equal(imports,0)
assert.equal(raf,null)
advance(80)
node('.forward').onclick()
room.onkeydown({target:room,key:'ArrowLeft'})
start.updatePool([{...b}])
assert.deepEqual(streams,['b'])
assert.equal(watching,'b')
start.updatePool([a,b])
await settle()
assert.equal(imports,1)
assert.equal(created,1)
assert(!node('.forward').disabled)
advance(20)
start.updatePool([a,b])
advance(5)
assert.equal(watching,'a')
assert.deepEqual(moves.at(-1),['b','a'])
advance(9)
assert.deepEqual(streams,['b','a'])
start.updatePool([a])
assert.equal(raf,null)
assert.equal(destroyed,1)
advance(40)
assert.deepEqual(streams,['b','a'])
start.updatePool([c,b,offline])
assert.equal(watching,'b')
node('.back').onclick()
assert.equal(watching,'c')
node('.forward').onclick()
assert.equal(watching,'b')
start.updatePool([c])
assert.equal(watching,'c')
assert.deepEqual(streams,['b','a','c'])
start.updatePool([])
assert(!room.open)
assert.equal(watching,undefined)
assert.deepEqual(selected,[])
await start(c,[b,c])
node('.hold').onclick()
start.updatePool([c])
assert.equal(streams.at(-1),'c')
start.updatePool([b,c])
await settle()
advance(25)
assert.equal(watching,'b')
room.close()
assert.deepEqual(selected,['b'])
assert.equal(watching,undefined)
assert.equal(raf,null)
assert.equal(created,destroyed)

// A solo viewer may explicitly switch to the map, then back to the live feed.
await start(a,[a])
node('.jump').onclick()
await settle()
assert(raf)
assert.deepEqual(moves.at(-1),['a','a'])
node('.jump').onclick()
assert.equal(raf,null)
assert.equal(created,destroyed)
room.close()

// Leave during import, before any WebGL resources are allocated.
const count=created
const closing=start(a,[a,b])
room.close()
await closing
assert.equal(created,count)
assert.equal(raf,null)
const shrinking=start(b,[a,b])
start.updatePool([b])
await shrinking
assert.equal(created,count)
assert.equal(raf,null)

// A pending renderer is shared across refreshes, and destroyed if no longer needed.
let release
createDelay=new Promise(resolve=>{release=resolve})
start.updatePool([b,c])
start.updatePool([b,c])
await settle()
assert.equal(created,count+1)
start.updatePool([b])
release()
await settle()
assert.equal(created,destroyed)
assert.equal(raf,null)
room.close()

// A renderer that completes after reopening must not hijack the new session.
createDelay=new Promise(resolve=>{release=resolve})
const stale=start(a,[a,b])
await settle()
room.close()
createDelay=null
await start(c,[b,c])
release()
await stale
assert.equal(created,destroyed+1)
advance(1)
assert.deepEqual(moves.at(-1),['b','c'])
room.close()
assert.equal(raf,null)
assert.equal(created,destroyed)
console.log('Cinema pool passed for filtering, solo playback, lazy map loading and cleanup.')
