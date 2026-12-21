import assert from 'node:assert/strict'
import {chase,motion,width,interval,west,north,usable} from '../radar-motion.js'
const now=Date.now()
const spot=(x,y,id)=>({lng:west+x/80,lat:north-y/80,id})
const cams=[spot(272,204,'east'),spot(99,387,'dry'),spot(260,204,'west'),spot(266,204,'middle'),{...spot(264,204,'closed'),maintenance:true}]
function frame(dx=0,dy=0,at=now){
  const values=new Uint8Array(width*width)
  for(let j=-8;j<=8;j++)for(let i=-12;i<=12;i++){
    if(i*i/144+j*j/64<1)values[(204+dy+j)*width+266+dx+i]=i>2&&j>2?36:24
  }
  return {values,at}
}
const current=frame()
for(const [dx,dy] of [[5,0],[-5,0],[0,6],[2,-4]]){
  const arrows=motion(frame(-dx,-dy,now-interval),current)
  assert.equal(arrows.length,1)
  assert.deepEqual([arrows[0].dx,arrows[0].dy],[dx,dy])
  const {route}=chase(cams,current,arrows,now)
  assert.equal(route.length,3)
  if(dx)assert.deepEqual(route.map(c=>c.id),dx>0?['west','middle','east']:['east','middle','west'])
}
const groups=frame()
for(const [x,v] of [[176,24],[450,36]])for(let j=0;j<3;j++)for(let i=0;i<3;i++)groups.values[(204+j)*width+x+i]=v
const region=chase([cams[2],spot(176,204,'near'),spot(450,204,'far')],groups,[],now)
assert.deepEqual(region.route.map(c=>c.id),['west','near','far'])
assert.deepEqual(motion(frame(0,0,now-interval),current),[])
assert.deepEqual(motion(frame(-5,0,now-2*interval),current),[])
assert(!usable(current,now+4*interval))
assert(!usable(current,now-interval))
assert.deepEqual(chase(cams,current,[],now+4*interval).route,[])
const blank={at:now,values:new Uint8Array(width*width)}
blank.values[width*204+266]=36
assert.equal(chase(cams,blank,[],now).route.length,0)
console.log('Radar motion passed: cardinal and diagonal movement, reversed tours, weak echoes, missing and stale frames.')
