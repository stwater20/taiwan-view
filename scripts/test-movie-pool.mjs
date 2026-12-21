import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import * as three from '../vendor/three.module.min.js'

// Exercise the dialog and its real RAF clock with local stand-ins for WebGL,
// weather subscriptions and YouTube. No network or browser required.
let now=0,raf=null,watching,imports=0,created=0,destroyed=0,createDelay
const settle=()=>new Promise(resolve=>setImmediate(resolve))
const events={},nodes={},streams=[],selected=[],moves=[]
const viewport={innerHeight:900,addEventListener(type,handler){events[type]=handler}}
let flightModule
const light={night:0,dawn:0,dusk:0}
const doc={documentElement:{lang:'zh-TW'},addEventListener(){}}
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
  document:doc,light,Image:class{},
  window:viewport,performance:{now:()=>now},
  requestAnimationFrame(fn){assert.equal(raf,null);raf=fn;return 1},
  cancelAnimationFrame(){raf=null},
  async importFlight(){
    imports++
    if(flightModule)return flightModule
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

// A radar route follows the supplied order, including after a live re-sort.
const hill={slug:'xiangshan',lat:25,name:'象山',channel:'臺北'}
const south={...c,name:'南站',channel:'南方'},north={...a,name:'北站',channel:'北方'}
await start(south,[south,offline,hill,north],'追雨 · 往東北',true)
assert.deepEqual(moves.at(-1),['c','c'])
assert.equal(node('.routeWord').textContent,'追雨 · 往東北 · 南站')
advance(9)
assert.equal(streams.at(-1),'c')
assert.equal(node('.routeWord').textContent,'追雨 · 往東北 · 南方')
const streamCount=streams.length
const remaining=node('.countdown').textContent
viewport.innerHeight=400
events.resize()
assert.equal(node('.statusText').textContent,'追雨 · 往東北')
start.updatePool([hill,{...south},north],'追雨 · 往南')
assert.equal(node('.statusText').textContent,'追雨 · 往南')
assert.equal(node('.routeWord').textContent,'追雨 · 往南 · 南方')
assert.equal(node('.chapter').textContent,'02  /  03')
assert.equal(node('.countdown').textContent,remaining)
assert.equal(streams.length,streamCount)
advance(24)
assert.deepEqual(moves.at(-1),['c','a'])
node('.back').onclick()
assert.deepEqual(moves.at(-1),['xiangshan','c'])
start.updatePool([north,hill])
assert.equal(watching,'a')
assert.equal(node('.routeWord').textContent,'追雨 · 往南 · 北站')
start.updatePool([north,hill],c=>c===north?'追雨 · 往西':'追雨')
assert.equal(node('.routeWord').textContent,'追雨 · 往西 · 北站')
start.updatePool([north,hill],'')
assert.equal(node('.routeWord').textContent,'北站')
room.close()

// Ordered mode is scoped to one session. Default routes still favor featured sites.
await start(undefined,[south,north,hill])
assert.deepEqual(moves.at(-1),['c','xiangshan'])
room.close()
assert.equal(raf,null)
assert.equal(created,destroyed)

// Run the actual terrain code with in-memory assets. Inspect the uniforms
// submitted to WebGL and record the 2D fallback's draw calls.
let uniforms,reads=0,disposals=0,latest=null
const draws=[]
const ctx=new Proxy({drawImage(...args){draws.push(args)}},{get:(obj,key)=>obj[key]??(()=>{})})
doc.createElement=()=>({
  style:{},setAttribute(){},remove(){},
  getContext:type=>type==='2d'?ctx:{isContextLost:()=>false}
})
Object.assign(node('.world'),{clientWidth:720,clientHeight:480,append(){},appendChild(){}})
const flightSource=readFileSync(new URL('../flight.js',import.meta.url),'utf8')
  .replace(/^import .*$/gm,'').replace('export async function','async function')
const createFlight=runInNewContext(flightSource+'\ncreateFlight',{
  document:doc,light,innerWidth:720,innerHeight:480,devicePixelRatio:1,
  ResizeObserver:class{observe(){} disconnect(){}},
  fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(449*769)}),
  THREE:{...three,
    TextureLoader:class{async loadAsync(){return new three.Texture()}},
    WebGLRenderer:class{
      capabilities={getMaxAnisotropy:()=>1}
      setClearColor(){} setPixelRatio(){} setSize(){} dispose(){} forceContextLoss(){}
      render(scene){uniforms=scene.children[0].material.uniforms}
    }}
})
const readRadar=()=>{reads++;return latest}
const to={...south,lng:121},from={...north,lng:121.5}
flightModule={createFlight}
await start(to,[to,from],'追雨',true,readRadar)
assert.equal(uniforms.showRadar.value,false)
latest={width:481,height:481}
advance(1)
const texture=uniforms.radar.value
assert.equal(texture.image,latest)
assert.equal(texture.flipY,false)
assert.equal(texture.premultiplyAlpha,true)
texture.addEventListener('dispose',()=>disposals++)
advance(1)
assert.equal(uniforms.radar.value,texture)
latest={...latest}
advance(1)
assert.equal(disposals,1)
assert.equal(uniforms.radar.value.image,latest)
node('.jump').onclick()
const beforeLive=reads
advance(4)
assert.equal(reads,beforeLive)
latest=null
node('.jump').onclick()
assert.equal(uniforms.radar.value,null)
latest={width:481,height:481}
advance(1)
uniforms.radar.value.addEventListener('dispose',()=>disposals++)
const rect=uniforms.radarRect.value.toArray()
room.close()
assert.equal(disposals,2)

flightModule={createFlight:async()=>{throw new Error('No WebGL')}}
await start(to,[to,from],'追雨',true,readRadar)
const [image,x,y,w,h]=draws.at(-1)
assert.equal(image,latest)
assert.deepEqual(rect,[x-3.5,y-6,w,h])
const rounded=n=>Math.round(n*1000)/1000
assert.deepEqual([x,y,x+w,y+h].map(rounded),[-5.351,-3.232,11.752,15.428])
room.close()
console.log('Cinema pool passed for radar ordering, overlay projection, live playback and cleanup.')
