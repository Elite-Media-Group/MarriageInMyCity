// Offline smoke tests. No network, real credentials or user data.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createRequire} from 'node:module'
const read=p=>readFileSync('dist/'+p,'utf8')
let forms=0,links=0,schemas=0
const pages=readdirSync('dist').filter(p=>p.endsWith('.html'))
const sitemap=read('sitemap.xml')
for(const p of pages){
 const s=read(p)
 assert.equal((s.match(/rel="canonical"/g)||[]).length,1,p)
 assert(s.includes('href="https://marriageinmycity.com/'+(p==='index.html'?'':p.slice(0,-5))+'"'),p)
 for(const [,href] of s.matchAll(/href="([^":#?]+\.html)"/g)){
   assert(existsSync('dist/'+href),p+' -> '+href);links++
 }
 for(const [,json] of s.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)){
   JSON.parse(json);schemas++
 }
 if(/data-google-(venue|vendor)-search/.test(s)){
   assert(s.includes('data-search-location')&&s.includes('data-google-helper')&&/data-(vendor|venue)-results/.test(s),p)
   forms++
 }
 if(['account.html','my-bridal-blueprint.html'].includes(p)){
   assert(s.includes('noindex')&&!sitemap.includes('/'+p.slice(0,-5)+'<'))
 }
}
console.log({pages:pages.length,forms,links,schemas})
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
process.env.MIMC_ENABLE_PLACES='true';process.env.GOOGLE_MAPS_API_KEY='test-only'
class Element {
 children=[];dataset={};value=''
 append(n){this.children.push(n)}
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
const js=read('assets/site.js')
const start=()=>runInNewContext(js.slice(js.indexOf('(function activate'),js.indexOf('const chatForm=')).replace('})();','})(true);'),{document,localStorage,confirm:()=>true,fetch:async(url,options)=>{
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
assert.equal(folder.children.length,4);assert(summary.textContent.includes('1 of 6'))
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
