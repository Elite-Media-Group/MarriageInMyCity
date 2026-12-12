// Run node build.mjs in a clean checkout. Netlify publishes dist only.
import {readFileSync as read,writeFileSync as write,readdirSync,cpSync,mkdirSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const root='https://marriageinmycity.com/'
const get=p=>read(p,'utf8')
const put=(p,s)=>write('dist/'+p,s)
mkdirSync('dist',{recursive:true})
cpSync('assets','dist/assets',{recursive:true})
const files=readdirSync('.')
for(const p of files.filter(p=>/\.(txt|ico|png|webmanifest)$/.test(p)))cpSync(p,'dist/'+p)
const html=Object.fromEntries(files.filter(p=>p.endsWith('.html')).map(p=>[p,get(p)]))
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const categories='Wedding venues and reception halls|Wedding photographers|Wedding videographers|Wedding planners|Wedding coordinators|Wedding florists|Wedding caterers|Wedding cake bakeries|Wedding DJs|Live wedding bands|Bridal boutiques|Wedding formalwear|Jewelers|Bridal hairstylists|Wedding makeup artists|Wedding officiants|Wedding transportation|Hotels|Wedding rentals|Wedding invitations and stationery|Honeymoon travel specialists'.split('|')
function search(city=''){
 return '<section class="container m-panel" data-google-vendor-search><h2>Find local options</h2><label>Category<select>'+categories.map(c=>'<option>'+c+'</option>').join('')+'</select></label><label>City or ZIP<input value="'+esc(city)+'" placeholder="City, state or ZIP"></label><button type="button" class="btn primary" data-search-location>Search Google Maps</button><p data-google-helper>Searching sends your location and category to Google Maps. Only search when ready.</p><div class="m-grid" data-vendor-results></div><a href="my-bridal-blueprint.html#compare">Compare saved options</a></section>'
}
const privatePages=['account.html','my-bridal-blueprint.html']
const articles=files.filter(p=>/^batch-[\w-]+\.json$/.test(p)).sort().flatMap(p=>JSON.parse(get(p)))
const guide=html['guides.html']
const shell=guide.slice(guide.indexOf('<body'),guide.indexOf('<main'))
const end=guide.slice(guide.indexOf('<footer'))
const url=p=>root+(p==='index.html'?'':p.replace(/\.html$/,''))
const states='Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming'.split('|')
const jurisdictions=states.map(name=>name.toLowerCase().replaceAll(' ','-')).sort((a,b)=>b.length-a.length)
function jurisdiction(slug){
 const key=slug.replace(/^(state|county)-/,'')
 return jurisdictions.find(s=>key===s||key.startsWith(s+'-'))
}
const titles=new Set(),descs=new Set()
for(const a of articles){
 const {slug,title,answer,sections,city,source,verified,kind}=a
 const p=slug+'.html'
 assert(/^[a-z0-9-]+$/.test(slug)&&!html[p]&&!titles.has(title)&&!descs.has(answer),slug)
 titles.add(title);descs.add(answer)
 assert(sections.length>=3&&sections.map(s=>s[1]).join(' ').split(/\s+/).length>=115,slug)
 if(['state','county','city'].includes(kind))assert(city&&/^https:\/\/(?:[^/]+\.gov|www\.arlingtonva\.us|www\.baltimorecitycourt\.org|circuitcourt\.org)\//.test(source)&&/^\d{4}-\d\d-\d\d$/.test(verified),slug)
 const hub=city?'states.html':'guides.html', label=city?'Local guides':'Guides'
 const schema={'@context':'https://schema.org','@graph':[
 {'@type':'Article',headline:title,description:answer,url:url(p),...(source?{citation:source}:{})},
 {'@type':'BreadcrumbList',itemListElement:[['Home','index.html'],[label,hub],[title,p]].map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:url(path)}))}]}
 html[p]='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+' | Marriage In My City</title><meta name="description" content="'+esc(answer)+'"><link rel="canonical" href="'+url(p)+'"><meta property="og:type" content="article"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(answer)+'"><meta property="og:url" content="'+url(p)+'"><meta property="og:image" content="'+root+'assets/logo.png"><link rel="stylesheet" href="assets/site.css"><script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script></head>'+shell+'<main id="main"><article class="container m-panel"><nav aria-label="Breadcrumb"><a href="index.html">Home</a> / <a href="'+hub+'">'+label+'</a> / '+esc(title)+'</nav><h1>'+esc(title)+'</h1><p class="notice">'+esc(answer)+'</p>'+sections.map(([h,b])=>'<h2>'+esc(h)+'</h2><p>'+esc(b)+'</p>').join('')+(source?'<p><a href="'+esc(source)+'">Official guidance for '+esc(city)+'</a> · Verified '+verified+'. Recheck before booking.</p>':'')+'<p><a href="my-bridal-blueprint.html">Open your Bridal Blueprint</a></p></article>'+(city?search(city):'')+'</main>'+end
}
function append(p,s){html[p]=html[p].replace('</main>',s+'</main>')}
for(const p of Object.keys(html)){
 const state=jurisdiction(p.slice(0,-5))
 if(!state)continue
 const parent='state-'+state+'.html'
 assert(html[parent],p)
 const related=Object.keys(html).filter(q=>q!==p&&jurisdiction(q.slice(0,-5))===state&&(p===parent||q===parent||q.startsWith('county-')))
 if(related.length)append(p,'<section class="container m-panel"><h2>Plan nearby</h2><ul>'+related.map(q=>'<li><a href="'+q+'">'+esc(html[q].match(/<title>([^|<]+)/)?.[1]||q)+'</a></li>').join('')+'</ul></section>')
}
console.log('Missing states:',jurisdictions.filter(s=>!html['state-'+s+'.html']).join(', '))
for(const [hub,geo] of [['states.html',true],['guides.html',false]]){
 const group=articles.filter(a=>!!a.city===geo)
 if(group.length)append(hub,'<section class="container m-panel"><h2>'+(geo?'More places to marry':'Planning together')+'</h2><ul>'+group.map(a=>'<li><a href="'+a.slug+'.html">'+esc(a.title)+'</a></li>').join('')+'</ul></section>')
}
for(const [p,s] of Object.entries(html)){
 if(!articles.some(a=>p===a.slug+'.html')&&(p==='vendors.html'||p==='venues.html'||/^(state|new-york|pennsylvania|california|florida|texas)-/.test(p))){
   const city=p.startsWith('state-')?p.slice(6,-5).replaceAll('-',' '):p.match(/^(new-york|pennsylvania|california|florida|texas)-(.+)\.html$/)?.slice(1).reverse().join(', ').replaceAll('-',' ')||''
   html[p]=s.replace('</section>','</section>'+search(city))
 }
}
for(const prefix of ['vendor','venue']){
 const pages=files.filter(p=>p.startsWith(prefix+'-')&&p.endsWith('.html'))
 append(prefix+'s.html','<section class="m-panel container"><h2>Compare by specialty</h2>'+pages.map(p=>'<p><a href="'+p+'">'+esc(html[p].match(/<title>([^|<]+)/)?.[1]||p)+'</a></p>').join('')+'</section>')
}
append('my-bridal-blueprint.html','<section class="container m-panel"><h2>Countdown and budget</h2><p id="summary" role="status"></p><div id="tasks"></div><h2 id="compare">Your shortlist</h2><p>Give each option a nickname. Quotes are alternatives and do not change your booked total. Saved on this browser only. Anyone using this browser can read these notes.</p><a href="vendors.html">Search vendors</a><form id="manual-option"><h3>Add a vendor you contacted</h3><label>Category<select name="category">'+categories.map(c=>'<option>'+c+'</option>').join('')+'</select></label><label>Your name for this option<input name="nickname" maxlength="100" required></label><button class="btn primary">Add to shortlist</button><p role="status" id="manual-status"></p></form><div id="shortlist" class="m-grid"></div></section>')
html['account.html']=html['account.html'].replace(/<main[\s\S]*?<\/main>/,'<main id="main"><section class="container m-panel"><h1>Plan on this device</h1><p>Sign-in and syncing are unavailable. Clearing browser data removes your saved plan.</p><a href="my-bridal-blueprint.html">Open my planner</a></section></main>')
append('privacy.html','<section class="container m-panel"><h2>Planning on this device</h2><p>Plans, saved place IDs, categories, quotes and personal notes stay in this browser until removed or site storage is cleared. Avoid shared devices. Opening a Maps search sends the location and category to Google in a new tab. Wendy receives the messages you submit separately. Do not send sensitive information.</p><a href="https://policies.google.com/privacy">Google Privacy Policy</a> · <a href="https://maps.google.com/help/terms_maps/">Google Maps terms</a></section>')
append('terms.html','<section class="container m-panel"><h2>Local search</h2><p>Google Maps results are subject to the <a href="https://maps.google.com/help/terms_maps/">Google Maps terms</a> and <a href="https://policies.google.com/privacy">Google Privacy Policy</a>. A listing does not imply endorsement or availability.</p></section>')
for(let [p,s] of Object.entries(html)){
 let shown=false
 s=s.replaceAll('https://marriagesinmycity.com','https://marriageinmycity.com').replace(/https:\/\/marriageinmycity\.com\/([\w-]+)\.html/g,(_,name)=>url(name+'.html'))
 .replace(/This V1 saves[^<]+/,'Your plan stays in this browser. Save changes before leaving.')
 .replace(/<div class="nav-dropdown">[\s\S]*?<\/div>\s*<\/div>/g,'<a href="before-i-do.html">Before I Do</a>')
 .replaceAll('Powered by Google','Google Maps')
 .replace(/<p[^>]*>[^<]*(?:local tiles|tile search|clickable tiles|saved vendor tiles|save local tiles|save promising tiles|saved notes to build|save more than one option)[^<]*<\/p>/gi,()=>shown?'':(shown=true,'<p>Open Google Maps separately, then enter your own comparison notes in <a href="my-bridal-blueprint.html#compare">your planner</a>.</p>'))
 .replaceAll('Use Wendy to compare saved vendor tiles','Compare your shortlist')
 .replaceAll('Use My Location','Use saved city')
 .replaceAll('Show Tiles','Open Google Maps ↗')
 .replace(/<link\b[^>]*rel="canonical"[^>]*>/gi,'')
 .replace('</head>','<link rel="canonical" href="'+url(p)+'"></head>')
 if(/^(vendor|venue)-/.test(p))s=s.replace(/<meta\b[^>]*name="robots"[^>]*>/gi,'').replace('</head>','<meta name="robots" content="noindex,follow"></head>')
 if(privatePages.includes(p))s=s.replace(/<meta\b[^>]*name="robots"[^>]*>/gi,'').replace('</head>','<meta name="robots" content="noindex,nofollow"></head>')
 put(p,s)
}
const listed=Object.keys(html).filter(p=>!privatePages.includes(p)&&!/^vendor-|^venue-/.test(p))
put('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+listed.map(p=>'  <url><loc>'+url(p)+'</loc></url>').join('\n')+'\n</urlset>')
put('robots.txt','User-agent: *\nAllow: /\nSitemap: '+root+'sitemap.xml\n')
put('assets/site.css',get('assets/site.css')+`
.m-panel{max-width:850px;padding:clamp(18px,4vw,48px);margin:2rem auto;background:white;border:1px solid var(--line);border-radius:24px;box-shadow:var(--soft);overflow-wrap:anywhere}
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
`)
const js=get('assets/site.js').replace('var GA_ID', "if(document.querySelector('[data-save-plan]')) return; var GA_ID")
assert(js.includes('const forms =')&&js.includes('const chatForm='))
put('assets/site.js',js.slice(0,js.indexOf('const forms ='))+'('+activate.toString()+')();\n'+js.slice(js.indexOf('const chatForm=')))
console.log(Object.keys(html).length,'pages;',articles.length,'new guides;',listed.length,'sitemap entries')
function activate(embedded=false){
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
 for(const box of document.querySelectorAll('[data-google-vendor-search],[data-google-venue-search]')){
   const input=one('input',box),button=one('[data-search-location]',box),style=one('select',box)
   const out=one('[data-vendor-results],[data-venue-results]',box),msg=one('[data-google-helper]',box)
   if(!button||!out||!input||!msg)continue
   msg.setAttribute('role','status')
   const locate=one('[data-use-location]',box)
   if(locate){
     locate.textContent='Use saved city'
     locate.onclick=()=>{input.value=read(plan,{}).city||'';if(!input.value)msg.textContent='Enter a city or ZIP to search.'}
   }
   if(!embedded){
     button.textContent='Open Google Maps ↗'
     msg.textContent='Opens a separate tab. Return to your planner to enter a vendor you contacted.'
   }
   input.maxLength=90
   input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();button.click()}}
   button.onclick=async()=>{
     const city=input.value.trim(),category=style?.value||box.dataset.vendorStyle||box.dataset.venueStyle
     if(!city){msg.textContent='Enter a city or ZIP.';input.focus();return}
     if(!embedded){
       window.open('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(category+' in '+city),'_blank','noopener,noreferrer')
       return
     }
     button.disabled=true;out.replaceChildren();msg.textContent='Looking for local options…'
     try{
       const response=await fetch('/.netlify/functions/google-places',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({city,style:category,kind:box.hasAttribute('data-google-venue-search')?'venue':'vendor'})})
       const data=await response.json()
       if(!response.ok||data.note||!Array.isArray(data.places))throw Error()
       msg.textContent=data.places.length?'Results from Google Maps. Confirm dates and quotes directly.':'No results. Try a nearby city or a broader category.'
       for(const item of data.places){
         if(!item.id)continue
         const card=el('article','',out,'m-card')
         el('h3',item.name,card);el('p',item.address,card);profile(card,item.id,category)
         for(const provider of item.attributions||[]){
           const a=el('a',provider.provider||'Data provider',card)
           if(/^https:\/\//.test(provider.providerUri))a.href=provider.providerUri
         }
         const add=el('button','Add to Blueprint',card,'btn primary')
         add.type='button'
         add.onclick=()=>{
           const rows=list()
           if(!rows.some(x=>x.id===item.id))rows.push({id:item.id,style:category})
           if(save(saved,rows,msg)){add.textContent='Saved';add.disabled=true;render()}
         }
       }
     }catch{msg.textContent='Search is unavailable. Try again later or refine your location.'}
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
   if(!name)return
   const rows=list(),status=one('#manual-status')
   if(rows.some(r=>r.label?.toLowerCase()===name.toLowerCase()&&r.style===style)){status.textContent='Already on your list.';return}
   rows.push({id:'own-'+crypto.randomUUID(),manual:true,style,label:name})
   if(save(saved,rows,status)){manual.reset();render();status.textContent='Added to your shortlist.'}
 }
 const folder=one('#shortlist')
 function render(){
   if(!folder)return
   folder.replaceChildren()
   const rows=list().sort((a,b)=>a.style.localeCompare(b.style))
   if(!rows.length)el('p','Save a search result to compare options here.',folder)
   let last=''
   rows.forEach((row,i)=>{
     if(last!==row.style){last=row.style;el('h3',last,folder,'m-group')}
     const card=el('article','',folder,'m-card')
     el('strong','Option '+(i+1),card);if(!row.manual)profile(card,row.id,row.style)
     for(const [key,title] of [['label','Your nickname'],['quote','Quote in USD'],['notes','What’s included and what to ask']]){
       const field=el(key==='notes'?'textarea':'input','',el('label',title,card))
       if(key==='quote'){field.type='number';field.min=0;field.step='.01'}
       field.value=row[key]||''
       field.onchange=()=>{
         if(!field.reportValidity())return
         const current=list(), target=current.find(x=>x.id===row.id)
         if(target){target[key]=field.value;if(save(saved,current,notice))notice.textContent='Comparison saved.'}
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
