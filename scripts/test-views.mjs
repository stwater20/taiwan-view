// Run with node scripts/test-views.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

globalThis.document={documentElement:{lang:'zh-Hant'}}
const {composeViews}=await import('../views.js')
const {coastline}=await import('../coastline.js')
const {highlands}=await import('../highlands.js')
const {river}=await import('../river.js')
const cameras=JSON.parse(readFileSync(new URL('../cameras.json',import.meta.url)))
const preview=c=>c.name

// H is the remaining map height above the area selector, after banners.
const frames=[
  [320,370,0],[375,302,0],[390,548,0],[430,608,0],[760,229,0],
  [820,825,301],[844,240,302],[1024,536,340],[1280,448,402],
  [1440,620,450],[1440,740,450],[1920,920,512]
]
for(const [w,H,left] of frames){
  const space=w-left, bottom=left?82:123, h=H+bottom
  const frame={left,h,w,bottom,space}
  const point=c=>({x:left+space*(.5+(c.lng-121)/12),y:H*(.5-(c.lat-23.5)/6)})
  for(const page of [0,1,4,10]){
    const run=()=>composeViews(cameras,frame,point,page,preview,!left)
    const {html,ids}=run()
    assert.ok(html===run().html,'Unchanged views must not reset the weather observers')
    assert.doesNotMatch(html,/undefined|NaN|Infinity/)
    const cards=Array.from(html.matchAll(/data-preview="([^"]+)" style="[^"]*width:(\d+)px;height:(\d+)px;left:(\d+)px;top:(\d+)px"/g))
    assert.equal(cards.length,ids.size)
    assert.equal(cards.length,H<305?4:6)
    const edges=[]
    for(const [,id,width,height,x,y] of cards){
      const l=x-width/2,r=Number(x)+width/2,t=y-height/2,b=Number(y)+height/2
      assert.ok(ids.has(id))
      assert.ok(l>=left && r<=w && t>=0 && b<=H,`Card outside map at ${w}x${H}`)
      if(left && h<535)assert.ok(r<=w-70,'Keep controls clear in landscape')
      if(left)assert.ok(t>51,'Space above the top row for the sky controls')
      for(const prior of edges)assert.ok(l>prior.r || r<prior.l || t>prior.b || b<prior.t,'Overlapping cards')
      edges.push({l,r,t,b})
    }
    assert.equal(html.match(/class="thread"/g)?.length,cards.length)
    assert.equal(html.match(/class="lightPoint beacon"/g)?.length,cards.length)
    for(const kind of ['east','islands']){
      if(!html.includes('data-map-art="'+kind+'"'))continue
      const controls=[...html.matchAll(/<button [^>]*>/g)].map(match=>match[0])
      const art=controls.find(tag=>tag.includes('data-map-art="'+kind+'"'))
      const destination=controls.find(tag=>tag.includes('data-explore="'+kind+'"'))
      assert.ok(art&&destination&&art!==destination)
      assert.ok(!art.includes('aria-controls="feature"'))
      assert.ok(destination.includes('aria-controls="feature"'))
    }
  }
}
for(const svg of [coastline(),coastline(),highlands(),river()]){
  for(const [,id] of svg.matchAll(/(?:url\(#|href="#)([\w-]+)/g))assert.ok(svg.includes('id="'+id+'"'))
  assert.match(svg,/prefers-reduced-motion|class="river"/)
  assert.doesNotMatch(svg,/undefined|NaN|Infinity/)
}
console.log('Overview passed for '+frames.length+' viewport sizes, four preview groups, and illustration references.')
