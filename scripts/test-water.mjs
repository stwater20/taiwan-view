// Water masks, input and idle cleanup without a browser or external images.
import assert from 'node:assert/strict'
import {installWater} from '../water.js'

let frame=null,strokes=0,composites=0,masks=0
const noop=()=>{}
const events=new Map()
const settings={matches:false}
globalThis.window={devicePixelRatio:2}
globalThis.matchMedia=()=>settings
globalThis.requestAnimationFrame=callback=>{
  assert.equal(frame,null)
  frame=callback
  return 1
}
globalThis.cancelAnimationFrame=()=>{frame=null}
const step=ms=>{
  const callback=frame
  frame=null
  callback(performance.now()+ms)
}
const context={
  save:noop,restore:noop,clearRect:noop,setTransform:noop,
  beginPath:noop,ellipse:noop,stroke(){strokes++},fill:noop,
  drawImage(){assert.equal(this.globalCompositeOperation,'destination-out');composites++},
  getImageData(x){return {data:[0,0,0,x>=200?255:0]}}
}
const listeners={
  addEventListener(type,handler){events.set(type,handler)},
  removeEventListener(type){events.delete(type)}
}
globalThis.document={
  ...listeners,documentElement:{dataset:{period:'night'}},hidden:false,
  createElement:()=>({
    setAttribute:noop,getContext:()=>context,remove(){this.isConnected=false}
  })
}
let width=350
const host={
  ...listeners,isConnected:true,hidden:false,closest:()=>null,
  getBoundingClientRect:()=>({left:100,top:50,width,height:300}),
  prepend(canvas){canvas.parentNode=this;canvas.isConnected=true}
}
const sea=installWater(host,host,()=>{masks++})
const pointer={clientX:208,clientY:164,isPrimary:true,target:host,pointerType:'mouse',type:'pointermove'}
assert.equal(sea.splash(55,170),false)
assert.equal(sea.splash(338,100),false,'land')
assert.equal(frame,null)
events.get('pointermove')({...pointer,buttons:1})
assert.equal(frame,null,'panning the map')
events.get('pointermove')(pointer)
assert.equal(masks,1)
step(200)
assert.ok(strokes>0)
assert.equal(composites,1)
step(2000)
assert.equal(frame,null,'idle after fading')
width=500
events.get('pointerdown')({...pointer,type:'pointerdown',pointerType:'touch',button:0})
assert.equal(masks,2,'resize projects a fresh mask')
assert.ok(frame)
sea.reset()
assert.equal(frame,null)
settings.matches=true
assert.equal(sea.splash(150,100),false,'reduce motion')
settings.matches=false
assert.ok(sea.splash(150,100))
document.hidden=true
events.get('visibilitychange')()
assert.equal(frame,null)
sea.destroy()
assert.equal(events.size,0)
console.log('Water passed for land, sea, pointer, touch, resize, reduced motion and idle cleanup.')
