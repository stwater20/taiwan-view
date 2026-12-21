import * as THREE from './vendor/three.module.min.js?v=5'
import {light} from './daylight.js?v=7'

// Geographic units are zoom-10 Web Mercator tiles, relative to the DEM centre.
// +X east, +Y up, +Z south. The heightfield stores 16 metres per sample unit.
const W=448, H=768, rise=16*5.2/35800
const {PI, sin, cos, atan2, hypot, min, max} = Math
const {lerp, clamp, smoothstep} = THREE.MathUtils
const url = name => '/assets/'+name

function point({lat,lng}, data) {
  const x = (lng+180)*1024/360 - 856.5
  const z = (1-Math.asinh(Math.tan(lat*PI/180))/PI)*512 - 443
  const u=(x+3.5)*64, v=(z+6)*64
  let h=0
  if (u>=0 && v>=0 && u<W && v<H) {
    const i=Math.floor(u), j=Math.floor(v), k=j*(W+1)+i
    h=lerp(lerp(data[k],data[k+1],u-i),lerp(data[k+W+1],data[k+W+2],u-i),v-j)*rise
  }
  return new THREE.Vector3(x,h+.026,z)
}

function reliefGeometry(data, stride) {
  // The outer frame extends the sea beyond the far plane, sharing every edge
  // vertex with the inner grid so there are no cracks at low camera angles.
  const cols=W/stride, rows=H/stride
  const mesh=new THREE.PlaneGeometry(1,1,cols+2,rows+2)
  const p=mesh.attributes.position
  for(let row=-1,k=0;row<=rows+1;row++){
    for(let col=-1;col<=cols+1;col++,k++){
      const x=col<0?-125:col>cols?125:col*stride/64-3.5
      const z=row<0?-125:row>rows?125:row*stride/64-6
      const h=col<0||row<0||col>cols||row>rows?0:data[(row*(W+1)+col)*stride]*rise
      p.setXYZ(k,x,h,z)
    }
  }
  mesh.computeVertexNormals()
  mesh.deleteAttribute('uv')
  return mesh
}

const terrainVS = `
  varying vec3 world, slope;
  void main() {
    world=position;
    slope=normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  }
`
// Both rasters use display-referred colours. Blend them in the same space as
// the 2D atlas. A broad, view-dependent reflection keeps the water smooth
// even when the camera skims the horizon on a small screen.
const terrainFS = `
  uniform sampler2D sea, island, nightSea, nightIsland;
  #ifdef RADAR
    uniform sampler2D radar;
    uniform vec4 radarRect;
    uniform bool showRadar;
  #endif
  uniform vec3 period;
  uniform float distanceToFocus;
  varying vec3 world, slope;
  void main(){
    vec2 p=world.xz;
    vec2 a=(p+vec2(20.5,11.))/vec2(40.,28.);
    vec2 b=p/vec2(7.,12.)+.5;
    float dawn=period.x, dusk=period.y, night=period.z;
    vec4 water=texture2D(sea,a);
    vec4 land=texture2D(island,b);
    float edge=min(min(b.x,b.y),min(1.-b.x,1.-b.y));
    land.a*=smoothstep(0.,.007,edge);
    vec3 deep=vec3(.71,.863,.84);
    vec3 blue=mix(deep,water.rgb,water.a);
    vec3 n=normalize(slope);
    vec3 noon=vec3(-.65,.92,-.48);
    vec3 sun=normalize(noon+dawn*vec3(1.6,-.50,.18)+dusk*vec3(-.31,-.6,.64));
    vec3 viewRay=cameraPosition-world;
    float dist=length(viewRay);
    vec3 eye=viewRay/dist;
    float light=dot(n,sun);
    vec3 grass=land.rgb*(.89+.16*light);
    grass+=vec3(.047,.032,.006)*max(0.,light);
    grass+=vec3(.025,.06,.04)*max(0.,.45-light);
    float coast=1.-smoothstep(.55,.97,land.a);
    grass=mix(grass,land.rgb,coast);
    vec3 base=mix(blue,grass,land.a);
    float shimmer=pow(max(0.,dot(normalize(sun+eye),vec3(0.,1.,0.))),16.);
    float ocean=(1.-land.a)*smoothstep(.05,.29,blue.b-blue.r);
    base+=vec3(1.,.95,.80)*ocean*shimmer*.075;
    // Grazing sunlight warms exposed terrain. Cooler shadows on the
    // opposite faces keep the ridgelines distinct at sunrise and sunset.
    float sunlit=smoothstep(-.3,.87,light);
    vec3 morning=mix(vec3(.96,.61,.65),vec3(1.,.83,.58),sunlit);
    vec3 evening=mix(vec3(.33,.24,.49),vec3(1.,.63,.24),sunlit);
    base=mix(base,morning,dawn*.28);
    base=mix(base,evening,dusk*(.53-.17*sunlit));
    base+=vec3(1.,.68,.33)*ocean*shimmer*(.16*dawn+.21*dusk);
    if(night>0.){
      vec4 deepWater=texture2D(nightSea,a);
      vec4 towns=texture2D(nightIsland,b);
      vec3 bay=mix(vec3(.038,.095,.171),deepWater.rgb,deepWater.a);
      float windows=smoothstep(.06,.36,towns.r-towns.b);
      vec3 ridge=towns.rgb*(1.+(.18*light-.06)*(1.-windows));
      vec3 nocturne=mix(bay,ridge,towns.a*smoothstep(0.,.007,edge));
      base=mix(base,nocturne,night);
    }
    #ifdef RADAR
      if(showRadar){
        vec2 uv=(p-radarRect.xy)/radarRect.zw;
        vec2 inside=min(uv,1.-uv);
        vec4 echo=texture2D(radar,uv);
        // Premultiplied colour keeps the edges of small rain cells soft.
        float opacity=.9*step(0.,min(inside.x,inside.y));
        base+=opacity*(echo.rgb-base*echo.a);
      }
    #endif
    float haze=1.-exp(-.029*min(dist,9.)-.57*max(0.,dist/distanceToFocus-1.));
    haze=max(haze,1.-smoothstep(.03,.32,eye.y));
    vec3 mist=vec3(.983,.962,.896)*max(0.,1.-dawn-dusk-night)
      +vec3(1.,.785,.712)*dawn+vec3(.933,.596,.452)*dusk+vec3(.076,.137,.224)*night;
    vec3 col=mix(base,mist,clamp(haze,0.,1.));
    gl_FragColor=vec4(col,1.);
  }
`

// A fine ink line on a cream underlay. Extruding in clip space keeps
// the line weight consistent from the low pass to the overview.
const routeVS = `
  uniform vec3 startPoint, endPoint;
  uniform float altitude;
  uniform vec2 screen;
  varying vec2 v;
  void main(){
    v=position.xy;
    vec3 p=mix(startPoint,endPoint,v.x);
    p.y+=altitude*4.*v.x*(1.-v.x);
    vec3 tangent=endPoint-startPoint;
    tangent.y+=4.*altitude*(1.-2.*v.x);
    mat4 vp=projectionMatrix*viewMatrix;
    vec4 clip=vp*vec4(p,1.);
    vec4 change=vp*vec4(tangent,0.);
    vec2 direction=normalize((change.xy*clip.w-clip.xy*change.w)*screen+vec2(.000001));
    vec2 side=vec2(-direction.y,direction.x);
    clip.xy+=side*v.y*clip.w*6./screen;
    gl_Position=clip;
  }
`
const routeFS = `
  uniform float progress, strength;
  uniform vec3 period;
  varying vec2 v;
  void main(){
    float r=abs(v.y);
    float ahead=smoothstep(progress-.009,progress+.009,v.x);
    float ink=1.-smoothstep(.21,.42,r);
    float paper=1.-smoothstep(.51,.79,r);
    vec3 color=mix(vec3(1.,.988,.925),vec3(.133,.376,.322),ink);
    vec3 moonlit=mix(vec3(.075,.141,.196),vec3(1.,.777,.407),ink);
    gl_FragColor=vec4(mix(color,moonlit,period.z),paper*strength*(.95-.43*ahead));
  }
`
function ribbon(){
  const p=[], faces=[]
  for(let i=0;i<=160;i++){
    p.push(i/160,-1,0, i/160,1,0)
    const k=i*2
    if(i) faces.push(k-2,k-1,k,k,k-1,k+1)
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3))
  geometry.setIndex(faces)
  return geometry
}

// A small ochre bead on the route and an ink ring at each stop.
const beaconVS = `
  uniform vec2 screen;
  uniform float isHead;
  varying vec2 v;
  void main(){
    v=position.xy*2.;
    vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
    vec4 clip=projectionMatrix*center;
    float scale=clamp(min(screen.x,screen.y)/660.,.73,1.22);
    if(isHead>.5) clip.xy+=v*clip.w*21.*scale/screen;
    else {
      float radius=clip.w*39.*scale/(screen.y*projectionMatrix[1][1]);
      vec3 offset=vec3(v.x,0.,v.y)*radius;
      clip+=projectionMatrix*viewMatrix*vec4(offset,0.);
    }
    gl_Position=clip;
  }
`
const beaconFS = `
  uniform float isHead, amplitude;
  uniform vec3 period;
  varying vec2 v;
  void main(){
    float d=length(v);
    vec3 paper=vec3(1.,.986,.925);
    vec3 green=mix(vec3(.133,.376,.322),vec3(.988,.752,.384),period.z);
    vec3 gold=vec3(.843,.573,.216);
    float edge=max(.035,fwidth(d));
    float inner=1.-smoothstep(.49-edge,.49+edge,d);
    float bead=1.-smoothstep(.69-edge,.69+edge,d);
    float dotInk=1.-smoothstep(.29-edge,.29+edge,d);
    float dotPaper=1.-smoothstep(.41-edge,.41+edge,d);
    float ring=1.-smoothstep(.028,.028+edge,abs(d-.79));
    vec3 tone=mix(paper,green,max(dotInk,ring));
    float alpha=max(dotPaper,.82*ring);
    if(isHead>.5){
      tone=mix(paper,gold,inner);
      alpha=bead;
    }
    gl_FragColor=vec4(tone,alpha*amplitude);
  }
`

export async function createFlight(container,radarBounds) {
  const canvas=document.createElement('canvas')
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
  if (!gl) throw new Error('WebGL 2 unavailable')
  const renderer=new THREE.WebGLRenderer({canvas,context:gl,alpha:false,antialias:true})
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(44,1,.04,100)
  const compact=min(innerWidth,innerHeight)<600
  const textures=new Set(), loader=new THREE.TextureLoader()
  function release(tex){
    if(!tex||!textures.delete(tex))return
    tex.dispose()
    tex.image?.close?.()
  }
  let disposed=false, observer
  function destroy(){
    if(disposed) return
    disposed=true
    observer?.disconnect()
    scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
    for(const tex of textures) release(tex)
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
  async function texture(filename){
    const tex=await loader.loadAsync(url(filename))
    if(compact && tex.image && typeof createImageBitmap==='function'){
      const {width,height}=tex.image
      try{
        tex.image=await createImageBitmap(tex.image,{
          resizeWidth:Math.round(width/2),resizeHeight:Math.round(height/2),
          resizeQuality:'high',premultiplyAlpha:'none'
        })
      }catch{/* The original image is also a valid texture. */}
    }
    textures.add(tex)
    if(disposed){release(tex);return}
    tex.flipY=false
    tex.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy())
    return tex
  }
  async function elevation(){
    const response=await fetch(url('elevation.bin'))
    if(!response.ok) throw new Error('Elevation unavailable')
    const data=new Uint8Array(await response.arrayBuffer())
    if(data.length!==(W+1)*(H+1)) throw new Error('Invalid heightfield')
    return data
  }

  try{
    // Keep only the active atlas in GPU memory outside twilight. Both
    // samplers share that pair until the opposite atlas has fully decoded.
    const maps=[null,null], pending=[false,false], retry=[0,0]
    async function loadAtlas(i){
      pending[i]=true
      const prefix=i?'night-':''
      const results=await Promise.allSettled([texture(prefix+'coast.webp'),texture(prefix+'island.webp')])
      pending[i]=false
      if(disposed)return
      if(results.some(r=>r.status==='rejected')){
        for(const r of results)release(r.value)
        retry[i]=performance.now()+30000
        throw new Error('Film atlas unavailable')
      }
      maps[i]=results.map(r=>r.value)
    }
    const [heights]=await Promise.all([elevation(),loadAtlas(light.night>=.5?1:0)])
    const screen=new THREE.Vector2(), distanceToFocus={value:1}
    const period={value:new THREE.Vector3()}
    const shared={screen:{value:screen},period}
    const base={sea:{},island:{},nightSea:{},nightIsland:{},distanceToFocus,period}
    if(radarBounds){
      const [x,y,w,h]=radarBounds
      // The 2D atlas origin is the NW corner of the DEM. WebGL uses its centre.
      base.radarRect={value:new THREE.Vector4(x-3.5,y-6,w,h)}
      base.radar={value:null}
      base.showRadar={value:false}
    }
    function updateRadar(image){
      const old=base.radar.value
      if((old?.image??null)===image)return
      release(old)
      base.radar.value=null
      base.showRadar.value=!!image
      if(!image)return
      const tex=new THREE.CanvasTexture(image)
      tex.flipY=false
      tex.premultiplyAlpha=true
      textures.add(tex)
      base.radar.value=tex
    }
    function updateLight(){
      const {dawn,dusk,night}=light
      for(let i=0;i<2;i++){
        const required=i?night>0:night<1
        if(required&&!maps[i]&&!pending[i]&&performance.now()>=retry[i]){
          loadAtlas(i).catch(()=>{}) // Keep the current map during a transient outage.
        }else if(!required&&maps[i]&&maps[1-i]){
          maps[i].forEach(release)
          maps[i]=null
        }
      }
      const dayMap=maps[0]||maps[1], nightMap=maps[1]||maps[0]
      base.sea.value=dayMap[0]
      base.island.value=dayMap[1]
      base.nightSea.value=nightMap[0]
      base.nightIsland.value=nightMap[1]
      period.value.set(dawn,dusk,maps[1]?maps[0]?night:1:0)
    }
    updateLight()
    renderer.setClearColor(0xfbf5e5)
    canvas.style.cssText='width:100%;height:100%;display:block;pointer-events:none'
    canvas.setAttribute('aria-hidden','true')
    const terrain=new THREE.Mesh(reliefGeometry(heights,compact?2:1),new THREE.ShaderMaterial({
      vertexShader:terrainVS, fragmentShader:terrainFS,
      defines:radarBounds?{RADAR:1}:{},
      uniforms:base
    }))
    scene.add(terrain)
    function lightMesh(geometry,vertexShader,fragmentShader,values,order){
      const material=new THREE.ShaderMaterial({
        vertexShader,fragmentShader,uniforms:{...shared,...values},
        side:THREE.DoubleSide, transparent:true, depthTest:false, depthWrite:false,
        forceSinglePass:true
      })
      const object=new THREE.Mesh(geometry,material)
      object.frustumCulled=false
      object.renderOrder=order
      scene.add(object)
      return object
    }
    const startPoint=new THREE.Vector3(), endPoint=new THREE.Vector3(), focus=new THREE.Vector3()
    const route={
      startPoint:{value:startPoint},endPoint:{value:endPoint},
      altitude:{value:0},progress:{value:0},strength:{value:1}
    }
    lightMesh(ribbon(),routeVS,routeFS,route,1)
    const marker=(head=false)=>lightMesh(new THREE.PlaneGeometry(),beaconVS,beaconFS,
      {isHead:{value:head?1:0},amplitude:{value:1}},head?3:2)
    const origin=marker(), destination=marker(), bead=marker(true)
    function resize(){
      const w=max(1,container.clientWidth), h=max(1,container.clientHeight)
      screen.set(w,h)
      camera.aspect=w/h
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(min(devicePixelRatio||1,1.75,Math.sqrt((compact?1350000:2600000)/(w*h))))
      renderer.setSize(w,h,false)
    }
    resize()
    observer=new ResizeObserver(resize)
    observer.observe(container)
    container.appendChild(canvas)

    let lastFrom,lastTo,length=0,azimuth=0
    function move(from,to,t,angle='fly',radar=null){
      if(disposed) return
      if(gl.isContextLost()) throw new Error('WebGL context lost')
      updateLight()
      if(radarBounds)updateRadar(radar)
      if(lastFrom!==from||lastTo!==to){
        lastFrom=from
        lastTo=to
        startPoint.copy(point(from,heights))
        endPoint.copy(point(to,heights))
        origin.position.copy(startPoint)
        destination.position.copy(endPoint)
        const dx=endPoint.x-startPoint.x, dz=endPoint.z-startPoint.z
        length=hypot(dx,dz)
        // Look across the trajectory, avoiding a head-on shot of the curve.
        azimuth=atan2(-dz,dx)
        if(azimuth>PI/2) azimuth-=PI
        if(azimuth<-PI/2) azimuth+=PI
        route.altitude.value=length<.02?0:min(2.8,.19*length+.17)
      }
      t=clamp(t,0,1)
      const progress=smoothstep(t,0,1), lift=sin(PI*t)**2
      const arc=route.altitude.value*4*progress*(1-progress)
      route.progress.value=progress
      route.strength.value=smoothstep(length,.008,.16)
      origin.material.uniforms.amplitude.value=(1-.76*progress)*route.strength.value
      destination.material.uniforms.amplitude.value=.55+.45*progress
      bead.position.lerpVectors(startPoint,endPoint,progress)
      bead.position.y+=arc
      focus.lerpVectors(startPoint,endPoint,progress)
      focus.y+=arc*.5
      const portrait=max(1,1/camera.aspect)
      let pitch=.59+.37*lift
      let bearing=azimuth-.39+.78*progress
      let radius=2.5+(.95+length*.91*portrait)*lift
      if(angle==='orbit'){
        pitch=.48+.2*lift
        bearing=azimuth-1.21+2.42*progress
        radius=2.06+(.75+length*.8*portrait)*lift
      }else if(angle==='wide'){
        pitch=1.11+.2*lift
        bearing=-.27+.33*progress
        radius=max(13,7.8*portrait)+lift*(2.5+length*.32)
        // Keep the beacon in the safe area even on the outer islands.
        const offset=hypot(focus.x,focus.z)
        const center=1-min(.48,.21*radius/(portrait*max(.01,offset)))
        focus.x*=center
        focus.z*=center
      }
      distanceToFocus.value=radius
      camera.position.set(sin(bearing)*cos(pitch),sin(pitch),cos(bearing)*cos(pitch))
        .multiplyScalar(radius).add(focus)
      camera.lookAt(focus)
      renderer.render(scene,camera)
    }
    return {move,destroy}
  }catch(error){
    destroy()
    throw error
  }
}
