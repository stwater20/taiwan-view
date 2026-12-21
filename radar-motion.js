// CWA's 0.0125° grid, cropped to Taiwan and its near-shore waters.
// Approximate TWD67 -> WGS84 shift near Taiwan. The grid itself is ~1.3 km.
export const width=481,west=118.008,north=26.498
const minutes=60_000
export const interval=10*minutes
export const usable=(frame,now=Date.now())=>frame&&frame.at<=now+minutes&&frame.at>=now-35*minutes
export function gridPoint(c){
  return {x:Math.round((c.lng-west)*80),y:Math.round((north-c.lat)*80)}
}

// Match small areas separately so two unrelated showers can move in different
// directions. Compare the energy of translated patches, including empty pixels.
// Only label a shift if it clearly beats the stationary and competing matches.
function match(a,b,cx,cy){
  const x0=Math.max(14,cx-27),x1=Math.min(width-15,cx+27)
  const y0=Math.max(14,cy-27),y1=Math.min(width-15,cy+27)
  let energy=0
  for(let y=y0;y<=y1;y+=2)for(let x=x0;x<=x1;x+=2)energy+=b[y*width+x]**2
  if(energy<650)return
  let best=0,stay=0,dx=0,dy=0
  const scores=[]
  for(let j=-13;j<=13;j++)for(let i=-13;i<=13;i++){
    if(i*i+j*j>169)continue
    const offset=j*width+i
    let product=0,prior=0
    for(let y=y0;y<=y1;y+=2){
      for(let k=y*width+x0,end=y*width+x1;k<=end;k+=2){
        const v=a[k-offset]
        prior+=v*v
        product+=v*b[k]
      }
    }
    const score=2*product/(energy+prior)
    if(!i&&!j)stay=score
    if(score>best){best=score;dx=i;dy=j}
    if(score>.44)scores.push({i,j,score})
  }
  if(best<.5||best-stay<.055||(!dx&&!dy))return
  if(scores.some(s=>best-s.score<.03&&(s.i-dx)**2+(s.j-dy)**2>=16))return
  return {x:cx,y:cy,dx,dy,score:best}
}
export function motion(previous,latest){
  if(!previous||!latest||latest.at-previous.at!==interval)return []
  const signal=v=>Math.min(28,Math.max(0,v-9))
  const a=previous.values.map(signal),b=latest.values.map(signal)
  const vectors=[]
  for(let y=0;y<width;y+=60)for(let x=0;x<width;x+=60){
    let mass=0,sx=0,sy=0,count=0
    for(let j=y;j<Math.min(y+60,width);j++)for(let i=x;i<Math.min(x+60,width);i++){
      const v=b[j*width+i]
      if(v<6)continue
      mass+=v;sx+=i*v;sy+=j*v;count++
    }
    if(count<30)continue
    const v=match(a,b,Math.round(sx/mass),Math.round(sy/mass))
    if(v&&!vectors.some(p=>Math.hypot(p.x-v.x,p.y-v.y)<36))vectors.push(v)
  }
  return vectors
}

// Three echo cells of at least 15 dBZ in a roughly 10 km circle. This is
// a viewing radius, never a claim of rain at the surface or a forecast.
function signalAt(c,frame){
  const {x,y}=gridPoint(c)
  let peak=0,hits=0
  for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){
    if(i*i+j*j>49||x+i<0||x+i>=width||y+j<0||y+j>=width)continue
    const z=frame.values[(y+j)*width+x+i]
    if(z<15)continue
    peak=Math.max(peak,z)
    hits++
  }
  return hits<3?null:{c,x,y,peak,hits}
}
export function chase(cameras,frame,vectors,now=Date.now()){
  const route=[],active=new Set()
  if(!usable(frame,now))return {route,active}
  const stops=cameras.filter(c=>!c.maintenance).map(c=>signalAt(c,frame)).filter(Boolean)
  // Start with the best-covered shower, then travel upwind to downwind within
  // its neighborhood. Regions with no convincing motion stay in strength order.
  stops.sort((a,b)=>b.hits-a.hits||b.peak-a.peak)
  const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
  const headings=new Map()
  let last
  while(stops.length){
    // Avoid a cross-island jump when the next shower is nearby and in the
    // direction of travel. Strength breaks ties between neighboring patches.
    if(last){
      const drift=headings.get(last.c.id)
      const cost=p=>{
        let d=distance(p,last)
        if(drift){
          const along=((p.x-last.x)*drift.dx+(p.y-last.y)*drift.dy)/Math.hypot(drift.dx,drift.dy)
          d-=.35*along
        }
        return d-.1*p.hits
      }
      stops.sort((a,b)=>cost(a)-cost(b))
    }
    const anchor=stops[0]
    const local=vectors.filter(p=>distance(p,anchor)<46).sort((a,b)=>distance(a,anchor)-distance(b,anchor))[0]
    const nearby=stops.filter(p=>distance(p,anchor)<62)
    if(local){
      const {dx,dy}=local
      for(const p of nearby)if(distance(p,local)<46)headings.set(p.c.id,local)
      nearby.sort((a,b)=>(a.x-b.x)*dx+(a.y-b.y)*dy)
    }
    for(const p of nearby){
      route.push(p.c);active.add(p.c.id);stops.splice(stops.indexOf(p),1)
      last=p
    }
  }
  return {route,active,headings}
}
