import {readFileSync,writeFileSync} from 'node:fs'
import {journeys} from './journeys.mjs'
import {createHash} from 'node:crypto'
const src=readFileSync(new URL('map.html',import.meta.url),'utf8')
const languages=[['','中文','zh-Hant'],['en/','EN','en'],['ja/','日本語','ja']]
for(const [i,[dir]] of languages.entries()){
 const links=languages.filter(([path])=>dir!==path).map(([path,label,lang])=>`<a class="language" href="/${path}" lang="${lang}" hreflang="${lang}">${label}</a>`).join('')
 const raw=readFileSync(new URL('../'+dir+'cameras.json',import.meta.url),'utf8')
 const cameras=JSON.parse(raw)
 const version=createHash('sha256').update(raw).digest('hex').slice(0,10)
 const body=src.replace('%%JOURNEYS%%',journeys(cameras,['zh','en','ja'][i],dir?'/'+dir.slice(0,-1):''))
   .replaceAll('%%COUNT%%',cameras.filter(c=>!c.offline&&!c.maintenance).length)
   .replace('%%REV%%',version).replace('%%LANG%%',links).replace(/\{\{(.*?)\}\}/g,(_,translations)=>{
   const values=translations.split('|')
   if(values.length!==3||!values[i])throw new Error('Incomplete translation '+translations)
   return values[i]
 })
 writeFileSync(new URL('../'+dir+'index.html',import.meta.url),body)
}
