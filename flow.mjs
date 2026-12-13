import {readFileSync} from 'node:fs'
const data=file=>JSON.parse(readFileSync(file+'.json','utf8'))
const notes=data('vendor-notes'), workspaces=data('city-workspaces'), legacy=data('local-review')
// Keep the directory, the city pages, the query and the folder on one taxonomy.
// key, label, search text, optional editorial guide, optional existing artwork
export const groups=[
 ['Places to celebrate',[
  ['venues','Venues & reception halls','Wedding venues and reception halls','guide-venue-booking'],
  ['waterfront','Beach & waterfront','Waterfront wedding venues','venue-beach-waterfront','venue-beach'],
  ['ballrooms','Ballrooms','Wedding ballrooms','venue-ballrooms','venue-ballroom'],
  ['gardens','Estates & gardens','Estate and garden wedding venues','venue-estates-gardens','venue-estate'],
  ['vineyards','Vineyards','Vineyard wedding venues','venue-vineyards','venue-vineyard'],
  ['rustic','Barn & rustic','Barn wedding venues','venue-barn-rustic','venue-barn']]],
 ['Your wedding team',[
  ['photographers','Photographers','Wedding photographers','vendor-photographers','vendor-photographer'],
  ['videographers','Videographers','Wedding videographers'],
  ['florists','Florists','Wedding florists','vendor-florists','vendor-florist'],
  ['music','DJs & music','Wedding DJs','vendor-djs-music','vendor-dj'],
  ['bands','Live entertainment','Live wedding bands','vendor-djs-music'],
  ['planners','Wedding planners','Wedding planners','vendor-planners','vendor-planner'],
  ['coordinators','Coordinators','Wedding coordinators','vendor-planners'],
  ['officiants','Officiants','Wedding officiants'],
  ['catering','Caterers','Wedding caterers'],
  ['bakeries','Cakes & bakeries','Wedding cake bakeries'],
  ['rentals','Event rentals','Wedding rentals'],
  ['stationery','Invitations & stationery','Wedding invitations and stationery']]],
 ['Attire, beauty & rings',[
  ['beauty','Hair & makeup','Bridal hair and makeup','vendor-beauty','vendor-beauty'],
  ['hair','Hairstylists','Bridal hairstylists','vendor-beauty'],
  ['makeup','Makeup artists','Wedding makeup artists','vendor-beauty'],
  ['bridal','Bridal boutiques','Bridal boutiques'],
  ['formalwear','Formalwear','Wedding formalwear'],
  ['jewelers','Jewelers','Jewelers']]],
 ['Getting there & staying over',[
  ['limousines','Limousine services','Wedding limousine services','vendor-limousines','vendor-limousines'],
  ['transportation','Shuttles & transport','Wedding transportation','vendor-limousines'],
  ['hotels','Hotels & lodging','Hotels']]],
 ['Before & After I Do',[
  ['showers','Bridal showers','Bridal shower venues','before-after-bridal-showers','before-after-bridal-showers'],
  ['bachelor','Bachelor parties','Bachelor party activities','before-after-bachelor-parties','before-after-bachelor-parties'],
  ['bachelorette','Bachelorette parties','Bachelorette party activities','before-after-bachelorette-parties','before-after-bachelorette-parties'],
  ['honeymoons','Honeymoon travel','Honeymoon travel specialists','before-after-honey-moons','before-after-honey-moons']]]
]
export const categories=groups.flatMap(([,rows])=>rows)
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const opts=groups.map(([label,rows],i)=>'<optgroup label="'+esc(label)+'">'+rows.map(([key,title,query,article])=>
 '<option data-category="'+key+'" data-kind="'+(i?'vendor':'venue')+'" data-guide="'+(article||'')+'" value="'+esc(query)+'">'+esc(title)+'</option>').join('')+'</optgroup>').join('')
export function search(city='',hub=false){
 return '<section class="container m-panel local-finder" data-google-vendor-search'+(hub?' data-city-hub="'+esc(city)+'"':'')+'>'+
  '<h2 data-category-heading>Find local options</h2><div class="finder-fields"><label>Category<select>'+opts+'</select></label><label>City or ZIP<input value="'+esc(city)+'" placeholder="City, state or ZIP"></label></div>'+
  '<button type="button" class="btn primary" data-search-location>Show local businesses</button> <a hidden href="guides.html" data-category-guide>Read the category guide</a>'+
  '<p data-google-helper>Search sends your city and category to Google Maps.</p><div class="m-grid" data-vendor-results></div>'+
  '<a class="folder-link" href="my-bridal-blueprint.html#compare">Open wedding planning folder</a></section>'
}
export function cards(slug){
 return '<div class="category-groups" id="categories">'+groups.map(([label,rows])=>
  '<h3>'+esc(label)+'</h3><div class="choice-grid">'+rows.map(([key,title,,,art])=>
    '<a class="local-choice" href="'+slug+'-vendors.html?category='+key+'">'+(art?'<img src="assets/'+art+'.png" alt="" loading="lazy">':'')+'<span>'+esc(title)+'</span></a>').join('')+'</div>').join('')+'</div>'
}
// These places have a planning workspace, but no standalone researched article.
// They stay out of the editorial count and sitemap.
const workspaceCities={
 alaska:['Anchorage, AK','Fairbanks, AK','Juneau, AK'],
 hawaii:['Honolulu, HI','Hilo, HI','Kailua-Kona, HI'],
 'new-hampshire':['Concord, NH','Manchester, NH','Portsmouth, NH'],
 vermont:['Burlington, VT','Montpelier, VT','Stowe, VT'],
 'district-of-columbia':['Washington, DC']
}
const codes={'new-york':'NY',florida:'FL',california:'CA',texas:'TX',pennsylvania:'PA'}
export function buildFlow({html,byPath,states,jurisdiction,held,shell,end,url}){
 const cityNames=new Map(), inserts=new Map(), utilities=new Map(), stateMenu=[]
 const pages=Object.keys(html)
 function page(slug,ancestors,headline,answer,body){
   const p=slug+'.html'
   if(html[p])throw Error('Duplicate city route '+p)
   const trail=[['Home','index'],['States','states'],...ancestors]
   const nav='<nav class="m-trail" aria-label="Breadcrumb">'+trail.map(([label,path])=>'<a href="'+path+'.html">'+esc(label)+'</a>').join(' / ')+' / '+esc(headline)+'</nav>'
   const graph=[{'@type':'WebPage',url:url(p),name:headline,description:answer},
   {'@type':'BreadcrumbList',itemListElement:[...trail,[headline,slug]].map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:url(path+'.html')}))}]
   html[p]='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(headline)+' | Marriage In My City</title><meta name="description" content="'+esc(answer)+'"><link rel="stylesheet" href="assets/site.css"><script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')+'</script></head>'+shell+'<main id="main">'+nav+'<div class="local-title container"><h1>'+esc(headline)+'</h1></div>'+body+'</main>'+end
   held.add(p)
   utilities.set(p,{answer})
 }
 for(const state of states){
   const key=state.toLowerCase().replaceAll(' ','-'), parent='state-'+key
   const places=pages.filter(p=>jurisdiction(p.slice(0,-5))===key&&p!==parent+'.html'&&!p.startsWith('county-'))
   for(const p of places){
     const label=byPath.get(p)?.city||html[p].match(/<h1[^>]*>Getting married in ([^<]+)<\/h1>/i)?.[1]+', '+codes[key]
     if(!label||label.includes('undefined')||!/, [A-Z]{2}$/.test(label))throw Error('City label '+p)
     cityNames.set(p,label)
   }
   for(const label of workspaceCities[key]||[]){
     const p=key+'-'+label.split(',')[0].toLowerCase().replaceAll(' ','-')+'.html'
     places.push(p)
     cityNames.set(p,label)
   }
   if(!places.length)throw Error('Empty state '+parent)
   places.sort((a,b)=>cityNames.get(a).localeCompare(cityNames.get(b)))
   const links=places.map(p=>'<a class="local-choice" href="'+p+'">'+((legacy[p.slice(0,-5)]||p==='california-napa.html')?'<img loading="lazy" src="assets/'+p.slice(0,-5)+'-hero.webp" alt="">':'')+'<span>'+esc(cityNames.get(p).split(',')[0])+'</span></a>').join('')
   inserts.set(parent+'.html','<section class="city-choices" id="cities"><h2>Choose your city in '+esc(state)+'</h2><div class="choice-grid">'+links+'</div><a href="#local-search">Search another city or ZIP</a></section>')
   stateMenu.push('<a href="'+parent+'.html">'+esc(state)+'</a>')
   for(const p of places){
     const city=cityNames.get(p), slug=p.slice(0,-5), short=esc(city.split(',')[0])
     const hub=slug+'-vendors'
     const cta='<div class="local-actions"><a class="btn primary" href="'+hub+'.html">Explore '+short+' vendors</a><a href="#categories">Browse categories</a><a href="my-bridal-blueprint.html#compare">Wedding planning folder</a></div>'
     const extra=workspaces[slug]
     const entry=byPath.get(p)||legacy[slug]
     const source=extra?.url||entry.source||entry.sources[0][1]
     const date=extra?.checked||entry.verified
     const note=extra?.note||notes[slug]
     const sources=extra?[source]:entry.sources?entry.sources.map(pair=>pair[1]):[source,...(entry.localSources||[])]
     if(!note||!source||!date)throw Error('Missing local brief '+p)
     const credit='<p class="note-source">Local references · '+sources.map((href,i)=>'<a href="'+esc(href)+'">'+esc(entry?.sourceLabels?.[i]||entry?.sources?.[i]?.[0]||new URL(href).hostname.replace(/^www\./,''))+'</a>').join(' · ')+' · Checked <time datetime="'+date+'">'+date+'</time></p>'
     const brief='<aside class="local-brief"><h2>Before you book in '+short+'</h2><p>'+esc(note)+'</p>'+credit+'</aside>'
     const grid='<section class="container m-panel category-panel"><h2>Wedding vendors in '+short+'</h2>'+cards(slug)+'</section>'
     if(html[p]){
       inserts.set(p,cta)
       html[p]=html[p].replace('<section class="container m-panel local-finder"',grid+'<section class="container m-panel local-finder"')
     }else{
       page(slug,[[state,parent]],'Plan a wedding in '+city,'Choose a wedding service in '+city+', save options to compare and check the '+state+' marriage guide.',
         '<section class="container m-panel"><h2>'+esc(extra.title)+'</h2><p>'+esc(extra.body)+'</p>'+credit+cta+'<p><a href="'+parent+'.html">Read the '+esc(state)+' marriage guide and official sources</a></p><a href="guide-wedding-timeline.html">Build your timeline</a> · <a href="guide-wedding-budget.html">Set a budget</a></section>'+grid)
     }
     page(hub,[[state,parent],[city,slug]],'Wedding vendors in '+city,'Choose venues, photographers and other wedding services in '+city+'. Save businesses to your wedding planning folder.',search(city,true).replace('<h2 data-category-heading>',brief+'<h2 data-category-heading>')+
       '<section class="container m-panel category-panel"><h2>All categories in '+short+'</h2>'+cards(slug)+'<p><a href="'+slug+'.html">Back to '+short+'</a> · <a href="before-after-i-do.html">Before &amp; After I Do</a></p></section>')
   }
 }
 return {cityNames,utilities,stateMenu:stateMenu.join(''),decorate(p,s){
   const part=inserts.get(p)
   if(!part)return s
   const state=p.startsWith('state-')
   const legacy=!byPath.has(p)
   if(legacy)s=s.replace('</section>','</section><div class="container m-panel city-tools">'+part+'</div>')
   else s=s.replace(/<p class="notice">[\s\S]*?<\/p>/,'$&'+part)
   if(!legacy&&state){
     const key=p.slice(6,-5)
     const name=states.find(x=>x.toLowerCase().replaceAll(' ','-')===key)
     const art=/^(alaska|hawaii|maine|maryland|michigan|minnesota|new-jersey|rhode-island|south-carolina|delaware|north-carolina)$/.test(key)?'beach':
       /^(vermont|montana|kentucky|wyoming|iowa|kansas|nebraska|wisconsin|tennessee|new-hampshire)$/.test(key)?'barn':
       /^(district-of-columbia|illinois|nevada|massachusetts|connecticut|louisiana|georgia|missouri)$/.test(key)?'ballroom':
       /^(virginia|oregon|washington|colorado|idaho|new-mexico)$/.test(key)?'vineyard':'estate'
     const hero='<section class="banner national-banner"><img src="assets/venue-'+art+'.png" alt=""><div class="container"><div class="banner-copy"><div class="eyebrow">State wedding planning</div><h1>Getting married in '+esc(name)+'</h1><div class="actions"><a class="btn primary" href="#cities">Explore cities</a><a class="btn secondary" href="#state-guide">Read the guide</a></div></div></div></section>'
     s=s.replace(/<h1>([\s\S]*?)<\/h1>/,'<h2 id="state-guide">$1</h2>').replace('<main id="main">','<main id="main">'+hero)
   }
   if(!s.includes(part))throw Error('Missing entry point '+p)
   if(state)s=s.replace('class="container m-panel local-finder"','id="local-search" class="container m-panel local-finder"')
   else s=s.replace(/(<section class="container m-panel local-finder"[\s\S]*?<input value=")[^"]*"/,'$1'+esc(cityNames.get(p))+'"')
   return s
 }}
}
