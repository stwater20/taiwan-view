import {readFileSync,writeFileSync} from 'node:fs'
const src=readFileSync(new URL('map.html',import.meta.url),'utf8')
const languages=[['','中文','zh-Hant'],['en/','EN','en'],['ja/','日本語','ja']]
for(const [i,[dir]] of languages.entries()){
 const links=languages.filter(([path])=>dir!==path).map(([path,label,lang])=>`<a class="language" href="/${path}" lang="${lang}" hreflang="${lang}">${label}</a>`).join('')
 const body=src.replace('%%LANG%%',links).replace(/\{\{(.*?)\}\}/g,(_,translations)=>{
   const values=translations.split('|')
   if(values.length!==3||!values[i])throw new Error('Incomplete translation '+translations)
   return values[i]
 })
 writeFileSync(new URL('../'+dir+'index.html',import.meta.url),body)
}
