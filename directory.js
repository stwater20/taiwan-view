// Filter existing links without requiring a second request for the catalog.
const section=document.querySelector('#placeBook')
const field=section.querySelector('input')
const output=section.querySelector('output')
const list=section.querySelector('details')
const rows=[...list.querySelectorAll('a')]
const normalize=s=>s.normalize('NFKC').replaceAll('臺','台').toLowerCase().replace(/[’'\s-]/g,'')
const terms=rows.map(a=>normalize(a.textContent+a.dataset.key))
function search(){
  const q=normalize(field.value)
  let count=0
  rows.forEach((a,i)=>{
    a.hidden=!terms[i].includes(q)
    if(!a.hidden)count++
  })
  list.open=!!q
  output.textContent=count+' / '+rows.length
  section.querySelector('.noPlace').hidden=count!==0
}
section.querySelector('label').hidden=false
field.addEventListener('input',search)
field.addEventListener('keydown',event=>{
  if(event.key==='Enter'&&!event.isComposing){
    const results=rows.filter(a=>!a.hidden)
    if(results.length===1)results[0].click()
    else{list.open=true;results[0]?.focus()}
  }
})
if(field.value)search()
