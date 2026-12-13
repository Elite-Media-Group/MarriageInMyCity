// Mock every external request before loading any endpoint.
import {readFileSync as read} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const root='https://marriageinmycity.com/'
const traffic=[]
globalThis.fetch=async(url,opts)=>{
  traffic.push(url)
  if(url===root+'sitemap.xml')return {ok:true,text:()=>read('dist/sitemap.xml','utf8')}
  assert.equal(url,'https://api.indexnow.org/indexnow')
  assert.deepEqual(JSON.parse(opts.body).urlList,[root+'vendor-meals-timing'])
  return {ok:true,status:202,text:()=>''}
}
const {handler:places}=createRequire(import.meta.url)('./netlify/functions/google-places.js')
const {handler:send}=await import('./netlify/functions/indexnow.js')
const {handler:wendy}=await import('./netlify/functions/wendy.js')
const {handler:account}=await import('./netlify/functions/account.js')
const request={httpMethod:'POST',body:JSON.stringify({city:'Test',style:'Test',kind:'venue',message:'Test'})}
const token='x'.repeat(32)
Object.assign(process.env,{CONTEXT:'branch-deploy',MIMC_ENABLE_INDEXNOW:'true',MIMC_INDEXNOW_TOKEN:token,
 MIMC_ENABLE_WENDY:'true',ANTHROPIC_API_KEY:'mock',MIMC_ENABLE_PLACES:'true',GOOGLE_MAPS_API_KEY:'mock'})
const submit=(...urls)=>send({...request,headers:{authorization:'Bearer '+token},body:JSON.stringify({urls})})
assert.equal((await submit(root)).statusCode,404)
assert.equal((await wendy(request)).statusCode,503)
assert.equal(JSON.parse((await account(request)).body).ok,false)
assert(JSON.parse((await places(request)).body).note)
process.env.CONTEXT='production'
assert.equal((await send(request)).statusCode,403)
assert.equal((await submit(root+'states?x=1')).statusCode,400)
assert.equal((await submit('https://example.org/')).statusCode,400)
assert.equal(traffic.length,0)
for(const slug of ['account','my-bridal-blueprint','vendor-florists','missing']){
  assert.equal((await submit(root+slug)).statusCode,400)
}
assert(traffic.every(u=>u===root+'sitemap.xml'))
assert.equal((await submit(root+'vendor-meals-timing',root+'vendor-meals-timing')).statusCode,200)
assert.equal(traffic.filter(u=>u.includes('indexnow.org')).length,1)
console.log('Mock preview gates, device-only account and manual sitemap allowlist passed')

const source=read('dist/assets/site.js','utf8')
const js=source.slice(0,source.indexOf('(function activate')).trim().replace(/\(function\(\)\{$/,'')
const storage=new Map()
function visit({privacy=false,blocked=false,noindex=false,dnt=false}={}){
 const option=privacy?{}:null
 const nodes={'#analytics-choice':option,'#analytics-status':{},'meta[name="robots"][content*="noindex"]':noindex}
 const loaded=[]
 const window={dataLayer:[]}
 runInNewContext(js,{
   navigator:{globalPrivacyControl:blocked,doNotTrack:dnt?'1':'0'},window,dataLayer:window.dataLayer,
   document:{querySelector:q=>nodes[q]||null,head:{appendChild:x=>loaded.push(x)},createElement:()=>({})},
   location:{origin:root.slice(0,-1),pathname:'/states'},
   localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
 })
 return {option,loaded,window}
}
assert.equal(visit().loaded.length,0)
const choice=visit({privacy:true}).option
choice.checked=true
choice.onchange()
assert.equal(visit().loaded.length,1)
for(const options of [{noindex:true},{dnt:true},{privacy:true},{blocked:true}]){
 assert.equal(visit(options).loaded.length,0)
}
const disable=visit({privacy:true}).option
disable.checked=false
disable.onchange()
assert.equal(visit().loaded.length,0)
console.log('Analytics default, opt-in, opt-out, private pages, GPC and DNT passed')

for(const [directory,name,slug,label,search] of [
 [true,'New York','new-york-staten-island','Getting married in Staten Island','staten island'],
 [false,'Planning','venue-rain-room','Can your rain room hold both the ceremony and dinner?','rain room']
]){
 const input={closest:()=>({hidden:true}),addEventListener:(event,fn)=>input.run=fn}
 const link={textContent:label,querySelector:()=>({getAttribute:()=>'/'+slug})}
 const group={tagName:directory?'DETAILS':'SECTION',querySelector:()=>({textContent:name}),querySelectorAll:()=>[link]}
 const output={}
 const document={querySelector:s=>s==='#guide-filter'?input:s==='#filter-result'?output:null,querySelectorAll:()=>[group]}
 runInNewContext(read('enhance.js','utf8'),{document,window:{},navigator:{}})
 input.value=search
 input.run()
 assert(!link.hidden&&!group.hidden)
 if(directory)assert(group.open)
 input.value='zzzzz'
 input.run()
 assert(group.hidden&&link.hidden)
 input.value=''
 input.run()
 assert(!group.hidden&&!link.hidden)
}
console.log('Both filters, empty states and clear passed')
