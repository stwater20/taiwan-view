// Links refer to permanent place slugs, independent of broadcast IDs.
export const pairings=[
  ['ita-thao-pier','cien-pagoda'],
  ['anping-sunset-platform','tainan-gold-coast'],
  ['sanxiantai','ogasawara-lookout'],
  ['xiangshan','great-harbor-bridge'],
  ['jiufen','sail-rock-beach']
]
export function readPair(catalog,value){
  const ids=value?.split(',')||[]
  if(ids.length!==2||ids[0]===ids[1])return null
  const pair=ids.map(id=>catalog.find(c=>c.slug===id&&!c.offline&&!c.maintenance))
  return pair.every(Boolean)?pair:null
}
export function matchPair(catalog,first){
  const pool=catalog.filter(c=>!c.offline&&!c.maintenance)
  if(pool.length<2)return null
  const partner=pairings.find(ids=>ids.includes(first?.slug))?.find(id=>id!==first.slug)
  const a=pool.find(c=>c.slug===first?.slug)||pool.find(c=>c.slug===pairings[0][0])||pool[0]
  const b=pool.find(c=>c!==a&&c.slug===(partner||pairings[0][1]))||
    pool.find(c=>c.city!==a.city&&c.category!==a.category)||pool.find(c=>c!==a)
  return [a,b]
}
export function sceneLink(cameras,home,shared=false){
  const url=new URL(home)
  url.search=url.hash=''
  if(cameras.length===2)url.search='pair='+cameras.map(c=>c.slug).join(',')
  else url.pathname+='camera/'+cameras[0].slug+'/'
  if(shared&&cameras.length===2)url.search+='&via=share'
  return url.href
}
