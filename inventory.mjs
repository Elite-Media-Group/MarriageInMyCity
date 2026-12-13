// Generate the editorial ledger outside the publish directory and validate the rendered graph.
// Refresh with node build.mjs --inventory after changing relationships.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
export function checkLinks({rows,choices},flow){
 const ids=Object.keys(rows).sort()
 const get=p=>readFileSync(p,'utf8')
 const unique=arr=>[...new Set(arr)].sort()
 const edges={},incoming={},titles=new Set(),orphans=[],bad=[]
 const notes=new Set()
 let categories=0
 for(const id of ids){
   const raw=get('dist/'+id+'.html')
   const body=raw.split(/<main\b[^>]*>/)[1].split('</main>')[0]
   const links=[...body.matchAll(/<a\b[^>]*?href="\/([\w-]+)(?:[?#][^"]*)?"/g)].map(m=>m[1])
   edges[id]=unique(links.filter(target=>target!==id))
   for(const target of edges[id]){
     if(!rows[target])bad.push(id+' → '+target)
     ;(incoming[target]??=[]).push(id)
   }
   for(const target of rows[id].related)assert(links.includes(target),id+' missing related guide '+target)
   if(rows[id].subject==='city vendors'){
     const note=body.match(/<aside class="local-brief">.*?<p>(.*?)<\/p>/)?.[1]
     assert(note&&!notes.has(note)&&body.includes('<time datetime='),id)
     notes.add(note)
     assert(!rows[id].eligible&&raw.includes('noindex,follow'),id)
     assert(body.includes('data-city-hub=')&&body.includes('href="/my-bridal-blueprint#compare"'),id)
     assert(links.includes(id.slice(0,-8)),id+' missing city breadcrumb')
     for(const key in choices)assert(body.includes('data-category="'+key+'"'),id+' missing '+key)
   }
   if(rows[id].subject==='city'){
     for(const key in choices){
       assert(body.includes('href="/'+id+'-vendors?category='+key+'"'),id+' → '+key)
       categories++
     }
     assert(links.includes(rows[id].geography[0]),id+' missing parent')
   }
   if(rows[id].subject==='state')assert(body.includes('id="cities"')&&body.includes('/guides#traditions'),id)
   if(rows[id].subject==='county')assert(links.includes('guide-marriage-license'),id)
   if(rows[id].subject==='specialty')assert(body.includes('wedding planning folder'),id)
   if(id==='index')assert(body.includes('/before-i-do#proposal'))
 }
 const geo=id=>['state','county','city'].includes(rows[id].subject)
 const editorial=id=>!geo(id)&&!['directory or tool','city vendors'].includes(rows[id].subject)
 const lines=[['route','title','subject','geography','vendor categories','stage','intent','commercial context','related reading','local pages served','other editorial referrals','body inbound count','sitemap']]
 for(const id of ids){
   const r=rows[id],refs=incoming[id]||[]
   if((editorial(id)||geo(id))&&r.eligible&&!refs.length)orphans.push(id)
   if(r.subject==='city')assert(refs.includes(r.geography[0]),id+' missing state link')
   const reading=edges[id].filter(editorial)
   if(geo(id))assert(reading.length,id+' missing editorial connections')
   const regions=unique([...r.geography,...edges[id].filter(geo)])
   lines.push([id,r.title,r.subject,regions,r.categories.length?r.categories:r.subject==='city vendors'?'all local categories':'',r.stage,r.intent,r.commercial,reading,refs.filter(geo),refs.filter(editorial),refs.length,r.eligible?'yes':'no'])
 }
 assert.equal(notes.size,flow.cityNames.size)
 assert.deepEqual(orphans,[],'missing body links '+orphans.join(','))
 assert.deepEqual(bad,[])
 const out=lines.map(line=>line.map(value=>String(value).replace(/[\t\r\n]/g,' ')).join('\t')).join('\n')+'\n'
 const file='link-inventory.tsv'
 if(process.argv.includes('--inventory'))writeFileSync(file,out)
 else assert(get(file)===out,'Stale relationships. Rebuild with node build.mjs --inventory and review the ledger.')
 console.log({routes:ids.length,editorial:ids.filter(editorial).length,geo:ids.filter(geo).length,localNotes:notes.size,categoryPaths:categories,orphans,bad})
}
