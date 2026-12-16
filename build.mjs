// Run node build.mjs in a clean checkout. Netlify publishes dist only.
import {rmSync,readFileSync as read,writeFileSync as write,readdirSync,cpSync,mkdirSync,existsSync} from 'node:fs'
import {corrected,restoreLocal,metadata,interfaceCopy} from './review.mjs'
import assert from 'node:assert/strict'
const root='https://marriageinmycity.com/'
const get=p=>read(p,'utf8')
const put=(p,s)=>write('dist/'+p,s)
mkdirSync('dist',{recursive:true})
cpSync('assets','dist/assets',{recursive:true})
mkdirSync('dist/couples-table',{recursive:true})
const table=get('couples-table/index.html').replaceAll('https://marriagesinmycity.com/',root)
assert.equal(new Set(table.match(/https:\/\/www\.tiktok\.com\/@(?:koatysum|nellesworld)\/video\/\d+/g)).size,20)
put('couples-table/index.html',table)
const files=readdirSync('.')
for(const p of files.filter(p=>/\.(txt|ico|png|webmanifest)$/.test(p)))cpSync(p,'dist/'+p)
const html=Object.fromEntries(files.filter(p=>p.endsWith('.html')).map(p=>[p,get(p)]))
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
import {search,categories,buildFlow} from './flow.mjs'
const privatePages=['account.html','my-bridal-blueprint.html']
const held=new Set(files.filter(p=>/^(vendor|venue)-[\w-]+\.html$/.test(p)))
const articles=corrected(files.filter(p=>/^batch-[\w-]+\.json$/.test(p)).sort().flatMap(p=>JSON.parse(get(p))))
const guide=html['guides.html']
const shell=guide.slice(guide.indexOf('<body'),guide.indexOf('<main'))
const end=guide.slice(guide.indexOf('<footer'))
const url=p=>root+(p==='index.html'?'':p.replace(/\.html$/,''))
const states='Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming'.split('|')
const jurisdictions=states.map(name=>name.toLowerCase().replaceAll(' ','-')).sort((a,b)=>b.length-a.length)
function jurisdiction(slug){
 if(byPath.has(slug+'.html')&&!geoKinds.includes(byPath.get(slug+'.html').kind))return
 const key=slug.replace(/^(state|county)-/,'')
 return jurisdictions.find(s=>key===s||key.startsWith(s+'-'))
}
const titles=new Set(),descs=new Set()
const byPath=new Map(articles.map(a=>[a.slug+'.html',a]))
const labels={'planning':'Wedding planning and budgeting',traditions:'Traditions and ceremonies',relationships:'Life together',travel:'Honeymoons and destination weddings'}
const geoKinds=['state','county','city']
const labelFor=p=>byPath.get(p)?.title||html[p].match(/<title>([^|<]+)/)?.[1].replaceAll('&amp;','&').trim()||p
const cityLabels=new Map()
function linksFor(paths){
 return '<ul>'+paths.map(p=>'<li><a href="'+p+'">'+esc(cityLabels.has(p)?cityLabels.get(p).split(',')[0]+' · '+labelFor(p):labelFor(p))+'</a></li>').join('')+'</ul>'
}
function official(value){
 const u=new URL(value)
 return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(u.hostname.endsWith('.gov')||['www.arlingtonva.us','www.baltimorecitycourt.org','circuitcourt.org','www.accgov.com','dekalbprobatega.com','gwinnettcourts.com'].includes(u.hostname))
}
function sourceBlock(a,sources){
 if(!sources.length)return ''
 const rows=sources.map((s,i)=>{
   const label=a.sourceLabels?.[i]||(i===0&&a.city?'Official guidance for '+a.city:new URL(s).hostname.replace(/^www\./,'')+' · '+decodeURIComponent(new URL(s).pathname.split('/').filter(Boolean).at(-1)||'Reference').replaceAll('-',' '))
   return '<li><a href="'+esc(s)+'">'+esc(label)+'</a></li>'
 })
 return '<aside class="m-sources"><h2>Sources</h2><ul>'+rows.join('')+'</ul><p>Checked <time datetime="'+a.verified+'">'+a.verified+'</time>. Confirm details before booking.</p></aside>'
}
for(const a of articles){
 const {slug,title,answer,sections,city,source,verified,kind}=a
 const p=slug+'.html'
 assert(/^[a-z0-9-]+$/.test(slug)&&!html[p]&&!titles.has(title)&&!descs.has(answer),slug)
 titles.add(title);descs.add(answer)
 assert(sections.length>=3&&sections.map(s=>s[1]).join(' ').split(/\s+/).length>=115,slug)
 const geographic=geoKinds.includes(kind)
 assert(geographic||Object.hasOwn(labels,kind),slug)
 const sources=[...(source?[source]:[]),...(a.localSources||[])]
 if(geographic)assert(city&&source&&official(source)&&jurisdiction(slug),slug)
 if(sources.length){
   assert(/^\d{4}-\d\d-\d\d$/.test(verified)&&new Date(verified).toISOString().slice(0,10)===verified,slug)
   assert(sources.every(s=>new URL(s).protocol==='https:')&&new Set(sources).size===sources.length,slug)
 }
 const stateKey=geographic?jurisdiction(slug):null
 const parent=stateKey&&kind!=='state'?'state-'+stateKey+'.html':null
 const stateLabel=states.find(s=>s.toLowerCase().replaceAll(' ','-')===stateKey)
 const hub=city?'states.html':'guides.html', label=city?'Local guides':'Guides'
 const schema={'@context':'https://schema.org','@graph':[
 {'@type':'Article',headline:title,description:answer,url:url(p),...(sources.length?{citation:sources}:{})},
 {'@type':'BreadcrumbList',itemListElement:[['Home','index.html'],[label,hub],...(parent?[[stateLabel,parent]]:[]),[title,p]].map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:url(path)}))}]}
 html[p]='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+' | Marriage In My City</title><meta name="description" content="'+esc(answer)+'"><link rel="canonical" href="'+url(p)+'"><meta property="og:type" content="article"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(answer)+'"><meta property="og:url" content="'+url(p)+'"><link rel="stylesheet" href="assets/site.css"><script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script></head>'+shell+'<main id="main"><article class="container m-panel"><nav aria-label="Breadcrumb"><a href="index.html">Home</a> / <a href="'+hub+'">'+label+'</a> / '+(parent?'<a href="'+parent+'">'+esc(stateLabel)+'</a> / ':'')+esc(title)+'</nav><h1>'+esc(title)+'</h1><p class="notice">'+esc(answer)+'</p>'+sections.map(([h,b])=>'<h2>'+esc(h)+'</h2><p>'+esc(b)+'</p>').join('')+sourceBlock(a,sources)+'<p><a href="my-bridal-blueprint.html">Open your Bridal Blueprint</a></p></article>'+(city?search(city):'')+'</main>'+end
}
function append(p,s){html[p]=html[p].replace('</main>',s+'</main>')}
for(const p of Object.keys(html)){
 const state=jurisdiction(p.slice(0,-5))
 if(!state)continue
 const parent='state-'+state+'.html'
 assert(html[parent],p)
 const record=byPath.get(p)
 const others=Object.keys(html).filter(q=>q!==p&&jurisdiction(q.slice(0,-5))===state)
 const siblings=others.filter(q=>q!==parent)
 const related=p===parent?siblings.filter(q=>q.startsWith('county-')):[parent,...siblings.filter(q=>{
   const target=byPath.get(q)
   if(record?.related?.includes(q.slice(0,-5))||target?.related?.includes(p.slice(0,-5)))return true
   return siblings.length<=8&&q.startsWith('county-')
 })]
 if(related.length)append(p,'<section class="container m-panel"><h2>'+(p===parent?'County marriage guides':'More local guides')+'</h2>'+linksFor(related)+'</section>')
}
console.log('Missing states:',jurisdictions.filter(s=>!html['state-'+s+'.html']).join(', '))
for(const [kind,label] of Object.entries(labels)){
 const paths=articles.filter(a=>a.kind===kind).map(a=>a.slug+'.html')
 if(paths.length)append('guides.html','<section class="container m-panel m-subject"><h2>'+label+'</h2>'+linksFor(paths)+'</section>')
 for(const p of paths){
   const related=byPath.get(p).related?.map(r=>r+'.html')||[]
   assert(related.every(q=>html[q]&&p!==q),p)
   if(related.length)append(p,'<section class="container m-panel"><h2>Keep planning</h2>'+linksFor(related)+'</section>')
 }
}
for(const [p,s] of Object.entries(html)){
 if(!articles.some(a=>p===a.slug+'.html')&&(p==='vendors.html'||p==='venues.html'||/^(state|new-york|pennsylvania|california|florida|texas)-/.test(p))){
   const city=p.startsWith('state-')?p.slice(6,-5).replaceAll('-',' '):p.match(/^(new-york|pennsylvania|california|florida|texas)-(.+)\.html$/)?.slice(1).reverse().join(', ').replaceAll('-',' ')||''
   html[p]=s.replace('</section>','</section>'+search(city))
 }
}
const flow=buildFlow({html,byPath,states,jurisdiction,held,shell,end,url})
for(const [p,label] of flow.cityNames)cityLabels.set(p,label)
const directory=states.map(name=>{
 const key=name.toLowerCase().replaceAll(' ','-')
 const parent='state-'+key+'.html'
 if(!html[parent])return ''
 const children=Object.keys(html).filter(p=>!held.has(p)&&p!==parent&&jurisdiction(p.slice(0,-5))===key).sort((a,b)=>Number(a.startsWith('county-'))-Number(b.startsWith('county-'))||a.localeCompare(b))
 return '<details><summary>'+esc(name)+'</summary><p><a href="'+parent+'">'+esc(name)+' marriage guide</a></p>'+linksFor(children)+'</details>'
}).join('')
html['states.html']=html['states.html']
 .replace('href="states.html"><img src="assets/state-all-states.png"','href="#directory"><img src="assets/state-all-states.png"')
 .replace('local context.</p>','local context.</p><div class="actions"><a class="btn primary" href="#directory">Search all states and cities</a></div>')
append('states.html','<section id="directory" class="container m-panel m-directory"><h2>Find your state, city or county</h2><nav class="state-jump" aria-label="State guides">'+flow.stateMenu+'</nav>'+directory+'</section>')
const milestones=files.filter(p=>p.startsWith('before-after-')&&p.endsWith('.html')).sort()
assert.equal(milestones.length,5)
for(const p of ['guides.html','before-i-do.html',...milestones]){
 const block='<section class="container m-panel"><h2>Celebrations around the wedding</h2>'+linksFor(milestones.filter(file=>file!==p))+'</section>'
 append(p,block)
}
for(const prefix of ['vendor','venue']){
 const pages=files.filter(p=>p.startsWith(prefix+'-')&&p.endsWith('.html'))
 append(prefix+'s.html','<section class="m-panel container"><h2>Compare by specialty</h2>'+pages.map(p=>'<p><a href="'+p+'">'+esc(html[p].match(/<title>([^|<]+)/)?.[1]||p)+'</a></p>').join('')+'</section>')
}
append('my-bridal-blueprint.html','<section class="container m-panel"><h2>Countdown and budget</h2><p id="summary" role="status"></p><div id="tasks"></div><h2 id="compare">Wedding planning folder</h2><div id="shortlist" class="m-grid"></div><p>Give each option a nickname. Quotes are alternatives and do not change your booked total. Saved on this browser only. Anyone using this browser can read these notes.</p><a href="vendors.html">Search vendors</a><form id="manual-option"><h3>Add a vendor you contacted</h3><label>Category<select name="category">'+categories.map(([,label,c])=>'<option value="'+esc(c)+'">'+esc(label)+'</option>').join('')+'</select></label><label>Business name or nickname<input name="nickname" maxlength="100" required></label><label>Google Maps link (optional)<input type="url" name="maps" maxlength="1200"></label><button class="btn primary">Add to shortlist</button><p role="status" id="manual-status"></p></form></section>')
html['account.html']=html['account.html'].replace(/<main[\s\S]*?<\/main>/,'<main id="main"><section class="container m-panel"><h1>Plan on this device</h1><p>Sign-in and syncing are unavailable. Clearing browser data removes your saved plan.</p><a href="my-bridal-blueprint.html">Open my planner</a></section></main>')
append('privacy.html','<section class="container m-panel"><h2>Planning on this device</h2><p>Plans, saved place IDs, categories, quotes and personal notes stay in this browser until removed or site storage is cleared. Avoid shared devices. Proposal answers stay on this page unless you choose to save on this browser. Searching or opening Maps shares the location and category with Google. Refreshing a business shares its place ID. Names and Maps links you enter yourself stay in this browser. Wendy receives the messages you submit separately. Do not send sensitive information.</p><a href="https://policies.google.com/privacy">Google Privacy Policy</a> · <a href="https://maps.google.com/help/terms_maps/">Google Maps terms</a></section>')
append('terms.html','<section class="container m-panel"><h2>Local search</h2><p>Google Maps results are subject to the <a href="https://maps.google.com/help/terms_maps/">Google Maps terms</a> and <a href="https://policies.google.com/privacy">Google Privacy Policy</a>. A listing does not imply endorsement or availability.</p></section>')
import {integrate} from './editorial.mjs'
const inventory=integrate({html,byPath,states,flow,jurisdiction,held})
for(let [p,s] of Object.entries(html)){
 let shown=false
 s=s.replaceAll('https://marriagesinmycity.com','https://marriageinmycity.com').replace(/https:\/\/marriageinmycity\.com\/([\w-]+)\.html/g,(_,name)=>url(name+'.html'))
 .replace(/This V1 saves[^<]+/,'Your plan stays in this browser. Save changes before leaving.')
 .replace(/<div class="nav-dropdown">[\s\S]*?<\/div>\s*<\/div>/g,'<a href="before-i-do.html">Before I Do</a>')
 .replaceAll('Powered by Google','Google Maps')
 .replace(/<p[^>]*>[^<]*(?:local tiles|tile search|clickable tiles|saved vendor tiles|save local tiles|save promising tiles|saved notes to build|save more than one option)[^<]*<\/p>/gi,()=>shown?'':(shown=true,'<p>Keep your shortlist, quotes and notes in <a href="my-bridal-blueprint.html#compare">your planner</a>.</p>'))
 .replaceAll('Use Wendy to compare saved vendor tiles','Compare your shortlist')
 .replaceAll('Use My Location','Use saved city')
 .replaceAll('Show Tiles','Show local businesses')
 .replace(/<link\b[^>]*rel="canonical"[^>]*>/gi,'')
 .replace('</head>','<link rel="canonical" href="'+url(p)+'"></head>')
 if(held.has(p))s=s.replace(/<meta\b[^>]*name="robots"[^>]*>/gi,'').replace('</head>','<meta name="robots" content="noindex,follow"></head>')
 if(privatePages.includes(p))s=s.replace(/<meta\b[^>]*name="robots"[^>]*>/gi,'').replace('</head>','<meta name="robots" content="noindex,nofollow"></head>')
 s=flow.decorate(p,restoreLocal(p,s))
 if(p==='index.html')s=s.replace(/href="(?:vendors|venues|guides).html"><img src="assets\/((?:vendor|venue|guide)-[\w-]+).png"/g,(all,img)=>{
   const file=categories.find(row=>row[4]===img)?.[3]||({'guide-budget':'guide-wedding-budget','guide-timeline':'guide-wedding-timeline','guide-newlywed':'guide-newlywed-planning'})[img]||img
   return all.replace(/href="\w+.html"/,'href="'+file+'.html"')
 })
 if(p==='my-bridal-blueprint.html')s=s.replace('</h1>','</h1><div class="actions"><a class="btn primary" href="#compare">Wedding planning folder</a><a class="btn secondary" href="before-i-do.html#proposal">Proposal planner</a></div>')
 if(['vendors.html','venues.html'].includes(p))s=s.replace('<h2 data-category-heading>', '<a href="states.html">Browse by state and city</a><h2 data-category-heading>')
 if(p==='venues.html')s=s.replace('data-google-vendor-search','data-google-venue-search')
 s=s.replace(/<div class="links">([\s\S]*?)<\/div>/g,(all,links)=>'<div class="links"><a href="before-i-do.html#proposal">Proposal Planner</a>'+links.replaceAll('<a href="before-i-do.html">Before I Do</a>','')+'</div>')
    .replaceAll('href="before-i-do.html">Before I Do</a>','href="before-i-do.html#proposal">Proposal Planner</a>')
 put(p,metadata(p,byPath.has(p)?s:interfaceCopy(p,s),byPath.get(p)||flow.utilities.get(p),url))
}
import {checkLinks} from './inventory.mjs'
checkLinks(inventory,flow)
const listed=Object.keys(html).filter(p=>!privatePages.includes(p)&&!held.has(p))
put('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+listed.map(p=>'  <url><loc>'+url(p)+'</loc></url>').join('\n')+'\n</urlset>')
// Use a response header, not a robots crawl block, for Netlify preview contexts.
if(process.env.CONTEXT && process.env.CONTEXT!=='production')put('_headers','/*\n  X-Robots-Tag: noindex, nofollow\n')
else rmSync('dist/_headers',{force:true})
// Inspect the actual static routes at two widths on Netlify PR previews only.
if(process.env.CONTEXT==='deploy-preview'){
 const examples=['/','/state-massachusetts','/massachusetts-cambridge','/hawaii-honolulu','/hawaii-honolulu-vendors','/california-napa','/county-oklahoma-grady','/engagement-planner','/states','/new-york-staten-island','/new-york-staten-island-vendors?category=photographers','/before-i-do#proposal','/guides','/state-new-mexico','/vendor-florists','/my-bridal-blueprint']
 const frame=(width,height)=>'<section><h2>'+width+' px</h2><nav>'+examples.map(href=>'<a target="view'+width+'" href="'+href+'">'+(href.slice(1)||'Home')+'</a>').join(' · ')+'</nav><iframe title="Preview at '+width+' pixels" name="view'+width+'" width="'+width+'" height="'+height+'" src="/new-york-staten-island"></iframe></section>'
 put('responsive-review.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Layout review</title><meta name="robots" content="noindex,nofollow"><style>body{display:flex;gap:16px;font:14px system-ui;margin:8px;background:#eee}nav{max-width:350px;min-height:78px}h2{margin:2px}iframe{border:0}</style></head><body>'+frame(360,800)+frame(768,1024)+'</body></html>')
}else rmSync('dist/responsive-review.html',{force:true})
put('robots.txt','User-agent: *\nAllow: /\nSitemap: '+root+'sitemap.xml\n')
put('assets/site.css',get('assets/site.css')+`
.m-panel{max-width:850px;padding:clamp(18px,4vw,48px);margin:2rem auto;background:white;border:1px solid var(--line);border-radius:24px;box-shadow:var(--soft);overflow-wrap:anywhere}
.m-directory summary{cursor:pointer;font-weight:750;color:var(--deep);font-size:1.12rem;padding:14px 0}
.m-directory details{border-top:1px solid var(--line)}
.m-directory li,.m-sources li{margin:10px 0}
.m-sources{border-top:1px solid var(--line);margin-top:24px;font-size:.97rem}
.m-panel h1{font-size:clamp(2rem,5vw,3.4rem);line-height:1.1}
.m-panel h2,.m-panel h3{color:var(--plum);margin-top:1.4em}
.m-panel a,.google-results-grid a{color:var(--deep);text-decoration:underline;text-underline-offset:3px}
.m-panel label,.m-card a,.m-card strong{display:block;margin:12px 0}
.m-panel input:not([type=checkbox]),.m-panel select,.m-panel textarea,.zip-search-row input{display:block;max-width:100%;width:100%;font:inherit;padding:12px;border:1px solid var(--muted);border-radius:10px}
#tasks input[type=checkbox]{float:left;margin:4px 10px 0 0;accent-color:var(--plum);width:19px;height:19px}
.m-grid,.google-results-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px}
.m-card{border:1px solid var(--line);padding:18px;background:var(--cream);border-radius:16px;overflow-wrap:anywhere}
.m-group{grid-column:1/-1}
.m-panel button,.google-search-controls button{min-height:44px;cursor:pointer}
.m-panel .primary,.m-card .primary{background:var(--plum);color:white}
@media(max-width:1050px){.header .nav{height:auto;flex-wrap:wrap}.header .nav .links{display:flex;order:3;flex-basis:100%;overflow:auto;white-space:nowrap;padding:8px 0}.nav .links a{padding:6px}.header{position:static}.m-panel{width:94%}}
`+get('enhance.css'))
const js=get('enhance.js')+';\n'+get('assets/site.js').replace("gtag('config', GA_ID);","gtag('config',GA_ID,{page_location:location.origin+location.pathname,page_referrer:'',allow_google_signals:false,allow_ad_personalization_signals:false});").replace('var GA_ID', "if(!window.mimcMeasure)return; var GA_ID")
assert(js.includes('const forms =')&&js.includes('const chatForm='))
put('assets/proposal.js',get('proposal.js'))
// Budget hold. Both build and function must be explicitly enabled after approval.
const embedded=process.env.CONTEXT==='production'&&process.env.MIMC_ENABLE_PLACES==='true'&&process.env.MIMC_PLACES_BUDGET_APPROVED==='true'
put('assets/site.js',js.slice(0,js.indexOf('const forms ='))+'('+activate.toString()+')('+embedded+');\n'+js.slice(js.indexOf('const chatForm=')))
console.log(Object.keys(html).length,'pages;',articles.length,'new guides;',listed.length,'sitemap entries')
function activate(embedded){
 const one=(s,p=document)=>p.querySelector(s)
 function el(tag,label,parent,cls){
   const n=document.createElement(tag)
   n.textContent=label
   if(cls)n.className=cls
   parent.append(n)
   return n
 }
 function read(key,fallback){
   try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
 }
 function save(key,value,status){
   try{localStorage.setItem(key,JSON.stringify(value));return true}
   catch{status.textContent="Storage unavailable. Changes were not saved.";return false}
 }
 const saved='mimcShortlist2', plan='mimcBridalBlueprint', work='mimcTasks2'
 function list(){
   let items=read(saved,null)
   if(Array.isArray(items))return items
   const legacy=['mimcSavedVenues','mimcSavedVendors'].flatMap(k=>read(k,[])||[])
   return [...new Map(legacy.filter(x=>typeof x?.id==='string'&&/^[\w-]{10,256}$/.test(x.id)).map(x=>[x.id,{id:x.id,style:x.style||'Wedding vendor'}])).values()]
 }
 function profile(parent,id,style){
   const a=el('a','View on Google Maps',parent)
   a.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(style)+'&query_place_id='+encodeURIComponent(id)
   a.target='_blank';a.rel='noopener noreferrer'
 }
 function mapsUrl(value){
   if(!value)return ''
   try{
     const u=new URL(value)
     if(u.protocol!=='https:'||u.username||u.password||u.port)return ''
     if(['maps.app.goo.gl','maps.google.com'].includes(u.hostname)||(['www.google.com','google.com','goo.gl'].includes(u.hostname)&&/^\/maps(\/|$)/.test(u.pathname)))return u.href
   }catch{}
   return ''
 }
 function addOwn(name,style,city,raw,status){
   const link=mapsUrl(raw)
   if(!name){status.textContent='Enter a business name or nickname.';return false}
   if(raw&&!link){status.textContent='Paste a secure Google Maps link, or leave the link blank.';return false}
   const rows=list()
   if(rows.some(r=>(link&&r.maps===link)||(r.label?.toLowerCase()===name.toLowerCase()&&r.style===style&&(r.city||'')===city))){
     status.textContent='Already in your wedding planning folder.'
     return false
   }
   rows.push({id:'own-'+crypto.randomUUID(),manual:true,style,city,label:name,maps:link})
   if(!save(saved,rows,status))return false
   render()
   status.textContent=name+' saved to your wedding planning folder.'
   return true
 }
 function detail(parent,item){
   const header=el('div','',parent,'google-content')
   el('span','Google Maps',header,'maps-credit').setAttribute('translate','no')
   el('h3',item.name,header)
   if(item.address)el('p',item.address,header)
   for(const provider of item.attributions||[]){
     const a=el('a',provider.provider||'Data provider',header)
     if(/^https:\/\//.test(provider.providerUri))a.href=provider.providerUri
   }
 }
 async function lookup(body){
   const response=await fetch('/.netlify/functions/google-places',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'})
   const data=await response.json()
   if(!response.ok||data.note||!Array.isArray(data.places))throw Error()
   return data.places.filter(r=>r.id&&r.name)
 }
 for(const box of document.querySelectorAll('[data-google-vendor-search],[data-google-venue-search]')){
   const input=one('input',box),button=one('[data-search-location]',box),style=one('select',box)
   const out=one('[data-vendor-results],[data-venue-results]',box),msg=one('[data-google-helper]',box)
   if(!button||!out||!input||!msg)continue
   msg.setAttribute('role','status')
   const hub=box.dataset.cityHub
   const category=()=>style?.value||box.dataset.vendorStyle||box.dataset.venueStyle
   function setCategory(changed){
     const chosen=style.selectedOptions[0]
     const guide=one('[data-category-guide]',box)
     if(guide){
       const slug=chosen.dataset.guide
       guide.hidden=!slug
       if(slug)guide.href='/'+slug
     }
     if(!hub&&one('[id^="find-"]',box))one('[data-category-heading]',box).textContent='Find local '+chosen.textContent.toLowerCase()
     if(hub){
       one('[data-category-heading]',box).textContent=chosen.textContent+' in '+hub
       if(changed)history.replaceState(null,'','?category='+chosen.dataset.category)
     }
   }
   if(style){
     if(!hub && one('[id^="find-"]',box)){
       const follow=()=>{
         const option=Array.from(style.options).find(o=>'#find-'+o.dataset.category===location.hash)
         if(option){style.value=option.value;setCategory(false)}
       }
       follow()
       window.addEventListener('hashchange',()=>{follow();reset()})
     }
     if(hub){
       const key=new URLSearchParams(location.search).get('category')
       const option=Array.from(style.options).find(o=>o.dataset.category===key)
       if(option)style.value=option.value
     }
     setCategory(false)
   }
   const locate=one('[data-use-location]',box)
   if(locate){
     locate.textContent='Use saved city'
     locate.onclick=()=>{input.value=read(plan,{}).city||'';reset();if(!input.value)msg.textContent='Enter a city or ZIP to search.'}
   }
   const hint=embedded?'Search Google Maps here. Confirm availability directly with each business.':'On-site Google results are off. Search Maps in a new tab, then save a business here.'
   button.textContent=embedded?'Show local businesses':'Search Google Maps ↗'
   const extra=el('details','',box,'quick-save')
   el('summary','Save a business you found',extra)
   extra.open=!embedded
   const quick=el('form','',extra)
   const title=el('input','',el('label','Business name or nickname',quick))
   title.maxLength=100;title.required=true
   const link=el('input','',el('label','Google Maps link (optional)',quick))
   link.type='url';link.maxLength=1200
   const keep=el('button','Save to wedding folder',quick,'btn primary')
   keep.type='submit'
   const status=el('p','',extra)
   status.setAttribute('role','status')
   quick.onsubmit=e=>{
     e.preventDefault()
     if(addOwn(title.value.trim(),category(),input.value.trim(),link.value.trim(),status))quick.reset()
   }
   if(!one('.folder-link',box)){
     el('a','Open wedding planning folder',box,'folder-link').href='/my-bridal-blueprint#compare'
   }
   input.maxLength=90
   let revision=0
   function reset(){
     revision++
     out.replaceChildren()
     msg.textContent=hint
     status.textContent=''
     if(hub)one('[data-category-heading]',box).textContent=style.selectedOptions[0].textContent+' in '+(input.value.trim()||hub)
   }
   reset()
   input.oninput=reset
   if(style)style.onchange=()=>{setCategory(true);reset()}
   input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();button.click()}}
   button.onclick=async()=>{
     if(button.disabled)return
     const city=input.value.trim(),query=category()
     if(!city){msg.textContent='Enter a city or ZIP.';input.focus();return}
     if(!embedded){
       window.open('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query+' in '+city),'_blank','noopener,noreferrer')
       return
     }
     const request=++revision
     button.disabled=true;out.replaceChildren();msg.textContent='Looking for local options…'
     try{
       const places=await lookup({city,style:query,kind:style?.selectedOptions[0].dataset.kind||(box.hasAttribute('data-google-venue-search')?'venue':'vendor')})
       if(request!==revision)return
       msg.textContent=places.length?'Confirm dates and quotes directly.':'No results. Try a nearby city or a broader category.'
       for(const item of places){
         const card=el('article','',out,'m-card')
         detail(card,item)
         profile(card,item.id,query)
         const nickname=el('input','',el('label','Your nickname (optional)',card))
         nickname.maxLength=100
         const add=el('button','Save to wedding folder',card,'btn primary')
         add.type='button'
         const done=()=>{add.textContent='Saved';add.disabled=true;nickname.disabled=true}
         if(list().some(x=>x.id===item.id))done()
         add.onclick=()=>{
           const rows=list()
           if(!rows.some(x=>x.id===item.id))rows.push({id:item.id,style:query,city,label:nickname.value.trim()})
           if(save(saved,rows,msg)){done();msg.textContent='Saved to your wedding planning folder.';render()}
         }
       }
     }catch{
       if(request!==revision)return
       msg.textContent='Local results are unavailable. Try again later or add a business below.'
       extra.open=true
       const backup=el('a','Search on Google Maps',msg)
       backup.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query+' in '+city)
       backup.target='_blank';backup.rel='noopener noreferrer'
     }
     finally{button.disabled=false}
   }
 }
 const form=one('[data-save-plan]'),notice=one('[data-plan-output]')
 if(form){
   const data=read(plan,{})
   for(const field of form.elements)if(field.name&&typeof data[field.name]==='string')field.value=data[field.name]
   notice.setAttribute('role','status')
   if(data.city)notice.textContent='Planning in '+data.city+' on this browser.'
   form.onsubmit=e=>{
     e.preventDefault()
     if(save(plan,{...data,...Object.fromEntries(new FormData(form))},notice))notice.textContent='Blueprint saved on this browser.'
   }
 }
 const manual=one('#manual-option')
 if(manual)manual.onsubmit=e=>{
   e.preventDefault()
   const name=manual.elements.nickname.value.trim(),style=manual.elements.category.value
   if(addOwn(name,style,'',manual.elements.maps?.value.trim()||'',one('#manual-status')))manual.reset()
 }
 const folder=one('#shortlist')
 function render(){
   if(!folder)return
   folder.replaceChildren()
   const rows=list().sort((a,b)=>a.style.localeCompare(b.style))
   if(!rows.length)el('p','Give a vendor a nickname above to start comparing quotes.',folder)
   let last=''
   rows.forEach((row,i)=>{
     if(last!==row.style){last=row.style;el('h3',last,folder,'m-group')}
     const card=el('article','',folder,'m-card')
     const heading=el('strong',row.label||'Option '+(i+1),card)
     if(row.city)el('p',row.city,card)
     if(!row.manual){
       profile(card,row.id,row.style)
       if(embedded){
         const info=el('div','',card)
         const show=el('button','Show current business details',card,'btn secondary')
         show.onclick=async()=>{
           show.disabled=true
           try{
             const [item]=await lookup({id:row.id})
             if(!item)throw Error()
             info.replaceChildren()
             detail(info,item)
             show.hidden=true
           }catch{info.textContent='Details unavailable. Open Google Maps above.';show.disabled=false}
         }
       }
     }else if(mapsUrl(row.maps)){
       const a=el('a','View on Google Maps',card)
       a.href=mapsUrl(row.maps);a.rel='noopener noreferrer';a.target='_blank'
     }
     for(const [key,title] of [['label','Your nickname'],['quote','Quote in USD'],['notes','What’s included and what to ask']]){
       const field=el(key==='notes'?'textarea':'input','',el('label',title,card))
       if(key==='quote'){field.type='number';field.min=0;field.step='.01'}
       field.value=row[key]||''
       field.oninput=field.onchange=()=>{
         if(field.validity && !field.validity.valid)return
         const current=list(), target=current.find(x=>x.id===row.id)
         if(target){target[key]=field.value;if(key==='label')heading.textContent=field.value||'Option '+(i+1);if(save(saved,current,notice))notice.textContent='Comparison saved.'}
       }
     }
     el('button','Remove option',card,'btn secondary').onclick=()=>{
       if(confirm('Remove this option and its notes?')&&save(saved,list().filter(x=>x.id!==row.id),notice))render()
     }
   })
 }
 render()
 const tasks=one('#tasks')
 if(!tasks)return
 const state=read(work,{})
 const summary=one('#summary')
 function update(){
   const amount=k=>Math.round(Number(state[k]||0)*100)
   const balance=amount('limit')-amount('committed')
   const days=state.day?Math.round((Date.parse(state.day)-Date.UTC(new Date().getFullYear(),new Date().getMonth(),new Date().getDate()))/86400000):null
   summary.textContent=[days===null?'Choose a date':days<0?'Wedding date passed':days+' days to go',state.limit?('$'+(Math.abs(balance)/100).toFixed(2)+(balance<0?' over budget':' remaining')):'Set a spending limit',Object.values(state).filter(x=>x===true).length+' of 6 complete'].join(' · ')
 }
 const fields=[['day','Wedding day','date'],['limit','Spending limit ($)','number'],['committed','Total booked, including unpaid balances ($)','number']]
 ;['Agree on priorities and guest count','Confirm ceremony and reception access','Check the issuing office and license window','Book your essential vendors','Send final counts and access instructions','Confirm paperwork return and final invoices'].forEach((s,i)=>fields.push(['step'+i,s,'checkbox']))
 for(const [key,title,type] of fields){
   const f=el('input','',el('label',title,tasks));f.type=type
   if(type==='number'){f.min=0;f.step='.01'}
   if(type==='checkbox')f.checked=!!state[key];else f.value=state[key]||''
   f.onchange=()=>{
     if(!f.reportValidity())return
     state[key]=type==='checkbox'?f.checked:f.value
     if(save(work,state,summary))update()
   }
 }
 update()
}
