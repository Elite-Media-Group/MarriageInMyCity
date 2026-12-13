// Offline smoke tests. No network, real credentials or user data.
import {corrected} from './review.mjs'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createRequire} from 'node:module'
const read=p=>readFileSync('dist/'+p,'utf8')
let forms=0,links=0,schemas=0,covers=0
const sitemap=read('sitemap.xml')
const pages=readdirSync('dist').filter(p=>p.endsWith('.html'))
if(process.env.CONTEXT==='deploy-preview'){
 assert(pages.includes('responsive-review.html') && read('responsive-review.html').includes('noindex,nofollow'))
 assert(!sitemap.includes('responsive-review') && read('_headers').includes('noindex'))
 pages.splice(pages.indexOf('responsive-review.html'),1)
}else assert(!pages.includes('responsive-review.html'))
for(const p of pages){
 const s=read(p)
 assert(!/src="\/?assets\/(?:engagement-(?:hero|family|intro)|wendy-home-hero)\.png"/.test(s),p)
 const main=s.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]||''
 assert(/<img\b[^>]*src="\/assets\//.test(main),'No main content artwork on '+p)
 const social=s.match(/property="og:image" content="([^"]+)"/)?.[1]
 assert(social && s.includes('name="twitter:image" content="'+social+'"'),p)
 assert.equal((s.match(/rel="canonical"/g)||[]).length,1,p)
 assert(s.includes('href="https://marriageinmycity.com/'+(p==='index.html'?'':p.slice(0,-5))+'"'),p)
 for(const [,name] of s.matchAll(/<a\s[^>]*?href="\/([\w-]*)(?=["?#])/g)){
   const href=(name||'index')+'.html'
   assert(existsSync('dist/'+href),p+' -> '+href);links++
 }
 for(const [,json] of s.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)){
   for(const article of JSON.parse(json)['@graph'].filter(n=>n['@type']==='Article')){
     const path=article.image.replace('https://marriageinmycity.com','')
     assert(path.startsWith('/assets/')&&!/\/(?:logo|avatar-)/.test(path)&&existsSync('dist'+path),p)
     const lead=main.match(/<img data-guide-art\b[^>]*>/)?.[0]||main.match(/<section class="banner(?: national-banner)?">\s*(<img\b[^>]*>)/)?.[1]
     assert(lead?.includes('src="'+path+'"'),p+' image must match the visible lead')
     covers++
   }
   schemas++
 }
 if(/data-google-(venue|vendor)-search/.test(s)){
   assert(s.includes('data-search-location')&&s.includes('data-google-helper')&&/data-(vendor|venue)-results/.test(s),p)
   forms++
 }
 if(['account.html','my-bridal-blueprint.html'].includes(p)){
   assert(s.includes('noindex')&&!sitemap.includes('/'+p.slice(0,-5)+'<'))
 }
}
assert(covers>=1176)
for(const [p,file] of Object.entries({index:'wendy-home-hero','california-napa':'california-napa-hero','before-i-do':'engagement-hero','engagement-planner':'engagement-intro'})){
 assert(read(p+'.html').includes('src="/assets/'+file+'.webp"'),p)
}
console.log({pages:pages.length,forms,links,schemas,covers})
const {handler}=createRequire(import.meta.url)('./netlify/functions/google-places.js')
const request={httpMethod:'POST',body:JSON.stringify({city:'Alexandria, VA',kind:'vendor',style:'Wedding photographers'})}
process.env.MIMC_ENABLE_PLACES='false'
assert(JSON.parse((await handler(request)).body).note)
assert.equal((await handler({httpMethod:'GET'})).statusCode,405)
assert.equal((await handler({...request,body:'{}'})).statusCode,400)
let calls=0
globalThis.fetch=async (url,options)=>{
 calls++
 assert.equal(url,'https://places.googleapis.com/v1/places:searchText')
 assert(!/rating|website|phone/i.test(options.headers['X-Goog-FieldMask']))
 return {ok:true,json:async()=>({places:[{id:'ChIJtest123456',displayName:{text:'Fixture only'},formattedAddress:'Private test address'}]})}
}
process.env.CONTEXT='production';process.env.MIMC_PLACES_BUDGET_APPROVED='true';process.env.MIMC_ENABLE_PLACES='true';process.env.GOOGLE_MAPS_API_KEY='test-only'
class Element {
 children=[];dataset={};value=''
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(){this.children=[]}
 focus(){}
 setAttribute(){}
 querySelector(k){return this[k]||null}
 hasAttribute(){return false}
 reportValidity(){return true}
}
const el=()=>new Element()
const box=el(),input=el(),button=el(),results=el(),folder=el(),tasks=el(),summary=el(),notice=el()
Object.assign(box,{input,'[data-search-location]':button,'[data-vendor-results],[data-venue-results]':results,'[data-google-helper]':el(),dataset:{vendorStyle:'Wedding photographers'}})
const document=Object.assign(el(),{createElement:el,querySelectorAll:()=>[box],'#shortlist':folder,'#tasks':tasks,'#summary':summary,'[data-plan-output]':notice})
const cache=new Map([['mimcSavedVenues','[{"id":"ChIJtest000000","name":"Old entry","style":"Ballrooms"}]']])
const localStorage={getItem:k=>cache.get(k)||null,setItem:(k,v)=>cache.set(k,v)}
const js=read('assets/site.js').replace('})(true);','})(false);')
const start=()=>runInNewContext(js.slice(js.indexOf('(function activate'),js.indexOf('const chatForm=')).replace('})(false);','})(true);'),{document,localStorage,confirm:()=>true,fetch:async(url,options)=>{
 assert.equal(url,'/.netlify/functions/google-places')
 const res=await handler(request.body===options.body?request:{httpMethod:'POST',body:options.body})
 return {ok:res.statusCode===200,json:async()=>JSON.parse(res.body)}
}})
start()
assert.equal(folder.children.length,2)
await button.onclick();assert.equal(calls,0)
input.value='Alexandria, VA'
await button.onclick();assert.equal(calls,1)
const add=results.children[0].children.at(-1)
add.onclick();add.onclick()
assert.equal(JSON.parse(cache.get('mimcShortlist2')).length,2)
assert(!/Fixture only|Private test address|Old entry/.test(cache.get('mimcShortlist2')))
const update=(i,value)=>{const f=tasks.children[i].children[0];f.value=value;f.onchange()}
update(1,'1000');update(2,'250.75')
assert(summary.textContent.includes('$749.25'))
const task=tasks.children[3].children[0];task.checked=true;task.onchange()
assert(summary.textContent.includes('1 of 6'))
tasks.replaceChildren();start()
assert.equal(folder.children.length,4)
const savedNote=folder.children.at(-1).children.at(-2).children[0]
savedNote.value='Test seating'
savedNote.oninput()
assert(JSON.parse(cache.get('mimcShortlist2')).some(r=>r.notes==='Test seating'))
assert(summary.textContent.includes('1 of 6'))
folder.children.at(-1).children.at(-1).onclick()
assert.equal(folder.children.length,2)
console.log('Mocked Places, legacy IDs, duplicate save, reload, removal, budget and progress passed')

const manual=el(),nickname={value:'Option A'}
manual.elements={nickname,category:{value:'Florists'}}
manual.reset=()=>{}
document['#manual-option']=manual;document['#manual-status']=el()
let outbound=''
runInNewContext(js.slice(js.indexOf('(function activate'),js.indexOf('const chatForm=')),{document,localStorage,crypto:{randomUUID:()=>'test'},window:{open:url=>{outbound=url}}})
await button.onclick()
assert(outbound.includes('google.com/maps/search/?api=1&query=Wedding%20photographers%20in%20Alexandria%2C%20VA'))
manual.onsubmit({preventDefault(){}})
manual.onsubmit({preventDefault(){}})
assert.equal(JSON.parse(cache.get('mimcShortlist2')).filter(r=>r.manual).length,1)
console.log('Default outbound Maps and manual shortlist tests passed')

const inputs=readdirSync('.').filter(p=>/^batch-[\w-]+\.json$/.test(p))
const articles=corrected(inputs.flatMap(p=>JSON.parse(readFileSync(p,'utf8'))))
const locs=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
const titleSet=new Set(),canonicalSet=new Set(),descSet=new Set()
assert.equal(locs.length,new Set(locs).size,'duplicate sitemap URL')
for(const p of pages){
 const s=read(p)
 const canonical=s.match(/rel="canonical" href="([^"]+)"/)?.[1]
 const title=s.match(/<title>(.*?)<\/title>/)?.[1]
 const desc=s.match(/<meta [^>]*name="description"[^>]*>/)?.[0].match(/content="([^"]+)"/)?.[1]
 for(const [key,set] of [[canonical,canonicalSet],[title,titleSet],[desc,descSet]]){
   assert(key&&!set.has(key),p+' missing or duplicated metadata')
   set.add(key)
 }
 assert.equal(locs.includes(canonical),!/<meta [^>]*noindex/i.test(s),p+' robots/sitemap')
 assert.equal((s.match(/<h1\b/g)||[]).length,1,p+' heading')
}
assert(locs.every(loc=>canonicalSet.has(loc)))
const local=read('states.html'),guides=read('guides.html')
for(const a of articles){
 const p=a.slug+'.html',s=read(p),index=a.city?local:guides
 assert(index.includes('href="/'+a.slug+'"'),p+' missing from index')
 for(const source of [a.source,...a.localSources||[]].filter(Boolean)){
  assert(s.includes('href="'+source.replaceAll('&','&amp;')+'"')&&s.includes(a.verified),p+' citation')
 }
 if(a.city)assert(s.includes('data-google-vendor-search'),p)
 for(const related of a.related||[])assert(s.includes('href="/'+related+'"'),p+' missing related entry '+related)
}
console.log({articles:articles.length,sitemap:locs.length,metadata:canonicalSet.size})
// Simulate the real city route and the manual card without a browser or Maps traffic.
{
 const screen=el(),places=el(),listBox=el(),ctx=el(),info=el(),term=el(),search=el(),title=el()
 const first={value:'Wedding venues',textContent:'Venues',dataset:{category:'venues',kind:'venue'}}
 const photo={value:'Wedding photographers',textContent:'Photographers',dataset:{category:'photographers',kind:'vendor'}}
 const select={value:first.value,options:[first,photo],get selectedOptions(){return [this.options.find(o=>o.value===this.value)]}}
 Object.assign(places,{select,input:term,'[data-search-location]':search,'[data-vendor-results],[data-venue-results]':listBox,'[data-google-helper]':info,'[data-category-heading]':title,dataset:{cityHub:'Staten Island, NY'}})
 Object.assign(screen,{createElement:el,querySelectorAll:()=>[places],'#shortlist':ctx,'[data-plan-output]':el()})
 term.value='Staten Island, NY'
 const bag=new Map()
 const store={getItem:k=>bag.get(k),setItem:(k,v)=>bag.set(k,v)}
 const start=()=>runInNewContext(js.slice(js.indexOf('(function activate'),js.indexOf('const chatForm=')),{document:screen,localStorage:store,crypto:{randomUUID:()=>'42'},location:{search:'?category=photographers'},URL,URLSearchParams})
 start()
 assert.equal(title.textContent,'Photographers in Staten Island, NY')
 const quick=places.children[0].children[1]
 quick.reset=()=>{}
 quick.children[0].children[0].value='Test nickname'
 const link=quick.children[1].children[0]
 link.value='https://maps.google.com.example.org/maps'
 quick.onsubmit({preventDefault(){}})
 assert(!bag.size)
 link.value='https://maps.app.goo.gl/test'
 quick.onsubmit({preventDefault(){}})
 quick.onsubmit({preventDefault(){}})
 const rows=JSON.parse(bag.get('mimcShortlist2'))
 assert.equal(rows.length,1)
 assert.equal(rows[0].style,'Wedding photographers')
 assert.equal(rows[0].city,'Staten Island, NY')
 start()
 assert.equal(ctx.children[1].children[0].textContent,'Test nickname')
 assert.equal(ctx.children[1].children[2].href,link.value)
 console.log('Category deep link, manual city card, hostname validation, deduplication and folder reload passed')
}
{
 const nodes={}
 const node=k=>nodes[k]??=el()
 const form=node('form')
 const data={setting:'walk',gesture:'words',audience:'private',when:'Sunday',place:'Test park',memory:'<b>Breakfast</b>',limit:'0',access:'Seat'}
 form.elements=Object.entries(data).map(([name,value])=>Object.assign(el(),{name,value}))
 form.elements.audience=form.elements[2]
 form.reset=()=>form.elements.forEach(n=>n.value='')
 const memory=new Map()
 const storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}
 runInNewContext(read('assets/proposal.js'),{document:{getElementById:id=>node(id.slice(9)),createElement:el},confirm:()=>true,localStorage:storage,window:{addEventListener(){}},FormData:class{constructor(f){return f.elements.map(n=>[n.name,n.value])}}})
 form.onsubmit({preventDefault(){}})
 const response=()=>node('steps').children.map(n=>n.children[1].textContent).join(' ')
 assert.equal(memory.size,0)
 assert(response().includes('<b>Breakfast</b>')&&response().includes('Test park')&&response().includes('free'))
 node('save').onclick()
 node('clear').onclick()
 assert(node('result').hidden)
 node('load').onclick()
 assert(response().includes('Breakfast'))
 node('edit').onclick()
 assert(!form.hidden)
 node('delete').onclick()
 assert.equal(memory.size,0)
 assert(node('result').hidden)
 console.log('Private proposal generation, no automatic storage, opt-in save, clear, reopen, edit and delete passed')
}
process.env.MIMC_PLACES_BUDGET_APPROVED='false'
const countBefore=calls
assert(JSON.parse((await handler(request)).body).note)
assert(JSON.parse((await handler({httpMethod:'POST',body:'{"id":"ChIJtest123456"}'})).body).note)
assert.equal(calls,countBefore)
console.log('Budget hold blocks both search and refresh with a configured mock key')

// The previous completeness test counted footer art, or any one illustration.
// Verify every card in context and require the same choice on both city routes.
const atlas=JSON.parse(readFileSync('directory-art.json','utf8'))
const places=Object.keys(atlas.locations)
const states=places.filter(s=>s.startsWith('state-'))
const cities=places.filter(s=>!s.startsWith('state-'))
const keys=Object.keys(atlas.categories)
assert.equal(states.length,51)
assert(cities.length>=313&&keys.length>=31)
const cards=new Set()
function checkCard(html,href,name){
 const card=html.split('href="/'+href+'">').slice(1).map(x=>x.split('</a>')[0]).find(x=>x.includes('src="/assets/cards/'+name+'.webp"'))
 assert(card && card.includes('loading="lazy"') && card.includes('alt=""') && /width="\d+" height="\d+"/.test(card),'Missing card art for '+href)
 cards.add(name)
}
const directory=read('states.html').split('class="state-jump"')[1].split('</nav>')[0]
for(const state of states)checkCard(directory,state,atlas.locations[state])
const cityRoutes=new Set()
for(const state of states){
 const choices=read(state+'.html').split('class="city-choices"')[1].split('</section>')[0]
 const cityImages=new Set()
 for(const [,slug] of choices.matchAll(/class="local-choice" href="\/([\w-]+)"/g)){
   assert(cities.includes(slug)&&!cityRoutes.has(slug),slug)
   checkCard(choices,slug,atlas.locations[slug])
   assert(!cityImages.has(atlas.locations[slug]),'Review repeated city thumbnail on '+state+': '+slug)
   cityImages.add(atlas.locations[slug])
   cityRoutes.add(slug)
 }
}
assert.equal(cityRoutes.size,cities.length)
for(const slug of cityRoutes){
 for(const id of [slug,slug+'-vendors']){
   const html=read(id+'.html').split('<main')[1]
   const lead=html.split('class="container m-panel category-panel"')[0]
   assert(lead.includes('/'+atlas.locations[slug]+'.webp"')||lead.includes('/'+atlas.locations[slug]+'.png"'),'Missing cover '+id)
   const grid=html.split('class="category-groups"')[1].split('</section>')[0]
   for(const key of keys)checkCard(grid,slug+'-vendors?category='+key,atlas.categories[key])
 }
}
for(const file of cards)assert(existsSync('dist/assets/cards/'+file+'.webp'),file)
console.log({stateCards:states.length,cityCards:cityRoutes.size,categoryCards:2*keys.length*cityRoutes.size,cardFiles:cards.size})
