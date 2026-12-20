// English editorial fields live alongside the generated guide pages.
// Keep camera URLs, geography, source dates and maintenance in sync.
import {readFileSync,writeFileSync} from 'node:fs'
const root=new URL('../',import.meta.url)
const read=file=>JSON.parse(readFileSync(new URL(file,root),'utf8'))
const regions={
 '臺北市':'Taipei City','新北市':'New Taipei City','基隆市':'Keelung City','桃園市':'Taoyuan City','新竹市':'Hsinchu City','新竹縣':'Hsinchu County','苗栗縣':'Miaoli County','臺中市':'Taichung City','彰化縣':'Changhua County','南投縣':'Nantou County','雲林縣':'Yunlin County','嘉義市':'Chiayi City','嘉義縣':'Chiayi County','臺南市':'Tainan City','高雄市':'Kaohsiung City','屏東縣':'Pingtung County','宜蘭縣':'Yilan County','花蓮縣':'Hualien County','臺東縣':'Taitung County','澎湖縣':'Penghu County','金門縣':'Kinmen County','連江縣':'Lienchiang County'
}
const themes={城市:'City',山林:'Mountains',海岸:'Coast',湖泊:'Lakes',人文:'Culture'}
const japan={臺北市:'台北市',臺中市:'台中市',臺南市:'台南市',臺東縣:'台東県',連江縣:'連江県'}
const themesJa={城市:'街並み',山林:'山と森',海岸:'海岸',湖泊:'湖',人文:'文化'}
for (const locale of ['en','ja']){
const file=locale+'/cameras.json'
const local=Object.fromEntries(read(file).map(c=>[c.slug,c]))
const data=read('cameras.json').map(c=>{
 const source=local[c.slug]
 const story={}
 for(const k of ['name','district','landmark','channel','tip','story']){
  if(!source?.[k])throw new Error('Missing '+locale+' '+k+' for '+c.slug)
  story[k]=source[k]
 }
 if(!regions[c.city]||!themes[c.category])throw new Error('Missing region or category translation')
 return {...c,...story,city:locale==='en'?regions[c.city]:japan[c.city]||c.city.replace('縣','県'),category:(locale==='en'?themes:themesJa)[c.category],cityZh:c.city,categoryZh:c.category,nameZh:c.name}
})
writeFileSync(new URL(file,root),JSON.stringify(data,null,2)+'\n')
}
