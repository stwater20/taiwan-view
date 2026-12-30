// Validate the published HTML, not just the template. No requests to providers.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {themePools} from '../theme-pools.js'
const root=new URL('../',import.meta.url)
const file=path=>new URL('.'+path,root)
const read=path=>readFileSync(file(path),'utf8')
const site='https://taiwan-view.sectools.tw'
const locales={'zh-Hant':'',en:'/en',ja:'/ja','x-default':''}
const paths=[...read('/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>{
  const url=new URL(m[1])
  assert.equal(url.origin,site)
  assert.equal(url.search+url.hash,'')
  return url.pathname
})
const unique=new Set(paths),titles=new Set(),edges=new Map()
assert.equal(unique.size,paths.length)
assert.match(read('/robots.txt'),/User-agent: \*\s+Allow: \//)
for(const path of paths){
  const html=read(path+'index.html')
  const canonical=site+path
  assert.ok(html.includes(`rel="canonical" href="${canonical}"`),path)
  assert.equal((html.match(/<h1[ >]/g)||[]).length,1,path)
  const title=html.match(/<title>([^<]+)<\/title>/)?.[1]
  assert.ok(title&&!titles.has(title),title+' — '+path)
  titles.add(title)
  assert.match(html,/<meta name="description" content="[^"]+"/)
  assert.doesNotMatch(html,/noindex|%%[A-Z]+%%|\{\{|\bundefined\b|\/reports\//)
  const base=path.replace(/^\/(en|ja)\//,'/')
  for(const [lang,prefix] of Object.entries(locales)){
    assert.ok(unique.has(prefix+base),path)
    assert.ok(html.includes(`hreflang="${lang}" href="${site+prefix+base}"`),path+' '+lang)
  }
  const graphs=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  assert.ok(graphs.length,path)
  for(const [,json] of graphs)JSON.parse(json)
  const links=new Set()
  for(const [,attr,target] of html.matchAll(/\s(href|src)="([^"]+)"/g)){
    const u=new URL(target.replaceAll('&amp;','&'),canonical)
    if(u.origin!==site)continue
    if(u.pathname.endsWith('/')){
      assert.ok(unique.has(u.pathname),path+' → '+target)
      if(attr==='href'&&u.pathname!==path)links.add(u.pathname)
    }else assert.ok(existsSync(file(u.pathname)),path+' → '+target)
  }
  edges.set(path,links)
}
for(const prefix of ['', '/en','/ja']){
  const home=prefix+'/',directory=home+'places/',catalog=JSON.parse(read(home+'cameras.json'))
  const homeSource=read(home+'index.html')
  const featured=[...homeSource.matchAll(/<a class="stop" href="([^"]+)"/g)]
  for(const theme of Object.keys(themePools))assert.ok(edges.get(home).has(home+theme+'/'))
  const usable=catalog.filter(c=>!c.offline&&!c.maintenance)
  assert.ok(featured.length>=Math.min(6,usable.length))
  for(const [,path] of featured)assert.ok(usable.some(c=>path===home+'camera/'+c.slug+'/'))
  for(const c of catalog)assert.ok(edges.get(directory).has(home+'camera/'+c.slug+'/'),home+c.slug)
  assert.ok(edges.get(home).has(directory))
}
console.log(`Validated ${unique.size} canonical pages, internal links, assets, language alternates, JSON-LD and camera directory.`)
