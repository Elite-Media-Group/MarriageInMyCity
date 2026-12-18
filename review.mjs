import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

import {restoreArt,representativeImage} from './artwork.mjs'
const local = JSON.parse(readFileSync('local-review.json','utf8'))
const sizes = JSON.parse(readFileSync('image-sizes.json','utf8'))
const brand = 'Marriages In My City'
const checked = '2026-12-13'
const root = 'https://marriageinmycity.com/'
const esc = s => s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const plain = s => s.replace(/<[^>]+>/g,'').replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").trim()
const image = root+'assets/mimc-og-image.jpg'

// Keep numbered source snapshots immutable. Run the same corrections in smoke tests.
export function corrected(records) {
  const get = slug => {
    const a = records.find(r=>r.slug===slug)
    assert(a,slug)
    return a
  }
  const nm = get('state-new-mexico')
  const eddy = get('county-new-mexico-eddy')
  assert(nm.sections[0][1].includes('$25') && eddy.answer.includes('$55'))
  nm.sections[0] = ['Which fee should we take to the Eddy County clerk?',
    'Bring $55 in cash. The $25 on Eddy’s older checklist conflicts with both the clerk’s fee schedule and the enacted state fee. Use that checklist for ID instructions. Both applicants normally appear together with proof of age and identity, such as government photo ID. If one of you can’t attend, ask the clerk about judicial authorization before making the trip.']
  nm.sourceLabels[0]='Eddy County · identity and return instructions (fee superseded)'
  nm.localSources.push(eddy.source,eddy.localSources[0])
  nm.sourceLabels.push(...eddy.sourceLabels.slice(0,2))
  nm.verified=checked
  const cecil=get('county-maryland-cecil')
  cecil.sections[1]=['Can one of us bring the paperwork?',
    'Maryland Courts’ Cecil County page says one person can apply with photo identification for both partners and the information on its worksheet. If another checklist tells you both to come, ask the clerk to reconcile the instructions before taking time off. Choose a weekday between 8:30 a.m. and 3:30 p.m., excluding holidays. Ask about a legally translated copy if a divorce decree or death certificate is in another language.']
  cecil.verified=checked
  const oconee=get('county-south-carolina-oconee')
  oconee.sections[2]=['Would a Friday walk-in work for Friday vows?',
    'No. Even if you reach the Walhalla counter before four and the court has an opening that afternoon, a new application needs a full 24 hours on file before the license can issue. Ask the court for a ceremony appointment and a pickup time that work together, especially when a weekend falls between the two.']
  oconee.verified=checked
  return records
}

export function restoreLocal(p,s) {
  const entry=local[p.slice(0,-5)]
  if(!entry)return s
  const {answer,question,sections,sources,verified}=entry
  const state=p.startsWith('state-')
  const content='<section id="field-report"><h2>'+esc(question)+'</h2><p class="notice">'+esc(answer)+'</p></section>'+
    sections.map(([h,b])=>'<section><h2>'+esc(h)+'</h2><p>'+esc(b)+'</p></section>').join('')+
    (p==='state-texas.html' ? '<section><h2>Two checks before booking a Texas wedding date</h2><ol><li>Review the <a href="https://guides.sll.texas.gov/marriage-in-texas/marriage-licenses">Texas State Law Library marriage license guide</a> and confirm the application process with the clerk you plan to use.</li><li>Once you have a workable date, compare venues on the same guest count and event hours with the <a href="guide-wedding-budget.html">wedding budget checklist</a>.</li></ol></section>' : '')+
    '<aside class="m-sources"><h2>Official sources</h2><ul>'+sources.map(([title,link])=>
      '<li><a href="'+esc(link)+'">'+esc(title)+'</a></li>').join('')+
    '</ul><p>Checked <time datetime="'+verified+'">'+verified+'</time>. Confirm arrangements with the office before traveling.</p></aside>'
  assert(s.includes('<div class="editorial-wrap">') && s.includes('</aside></div></div></div>'),p)
  const pattern=/<div class="editorial-wrap">[\s\S]*?<\/aside><\/div><\/div><\/div>/
  const match=s.match(pattern)
  assert(match && match[0].includes('id="license"'),p)
  // Keep the original banner and imagery. Lead with the answer before the Maps control.
  s=s.replace(pattern,'').replace(/(<\/h1>)[\s\S]*?(<div class="actions">)/,'$1<p>'+esc(question)+'</p>$2')
    .replace('</section>','</section><article class="container m-panel">'+content+'</article>')
  if(state)s=s.replace('<h2>Cities and counties</h2>','<h2 id="cities">Cities and counties</h2>')
  return s
}

const descriptions={
  index:'Explore local marriage license steps, ceremony options and wedding guides across all 50 states and Washington, D.C. Save a shortlist and budget on this device.',
  guides:'Find practical answers about wedding budgets, family traditions, travel and life together. Browse by topic or filter the guide library.',
  states:'Find marriage license offices and local wedding guidance for all 50 states and Washington, D.C. Filter by state, city or county.',
  account:'See how to use the planner on this browser. Account sign-in and syncing are unavailable.',
  'my-bridal-blueprint':'Track a wedding date, budget and checklist. Keep vendor comparisons and personal notes on this browser.',
  'before-after-i-do':'Coordinate showers, pre-wedding gatherings and honeymoon plans with the people hosting each event.',
  'before-after-bachelor-parties':'Make a bachelor party plan everyone can afford, from choosing a host to arranging rides home.',
  'before-after-bachelorette-parties':'Talk through the bachelorette guest list, travel, shared costs and what the guest of honor actually wants.',
  'before-after-honey-moons':'Compare honeymoon dates, travel plans and costs alongside the wedding budget.',
  'before-after-bridal-showers':'Sort out who will host a shower, set the guest list and share costs before invitations go out.'
}
const pageNames={index:'Local Wedding Planning & Marriage License Guides',states:'Marriage Guides by State, City and County',guides:'Wedding, Honeymoon and Marriage Guides',account:'Planning on This Device'}
const articleParents={
  'wedding-challenge-':['Wedding challenges','wedding-challenges'],
  'before-after-':['Before and after the wedding','before-after-i-do'],
  'guide-':['Wedding guides','guides'],
  'venue-':['Venues','venues'],
  'vendor-':['Vendors','vendors']
}
const breadcrumb = (name,slug) => [name,root+slug]
function inherited(slug,s,headline,description){
  const entry=local[slug]
  const path=root+(slug==='index'?'':slug)
  const hierarchy=[breadcrumb('Home','')]
  if(slug==='index')return [s,[{'@type':'WebSite',name:brand,url:root,publisher:{'@id':root+'#publisher'}},
    {'@type':'Organization','@id':root+'#publisher',name:brand,url:root,logo:root+'assets/logo.png',parentOrganization:{'@type':'Organization',name:'Elite Media Group'}}]]
  const family=Object.keys(articleParents).find(k=>slug.startsWith(k))
  if(entry){
    hierarchy.push(breadcrumb('Local guides','states'))
    if(!slug.startsWith('state-')){
      const state=slug.match(/^(california|new-york|texas|pennsylvania|florida)-/)[1]
      hierarchy.push(breadcrumb(state.split('-').map(x=>x[0].toUpperCase()+x.slice(1)).join(' '),'state-'+state))
    }
  }else if(family && slug!==articleParents[family][1]){
    hierarchy.push(breadcrumb(...articleParents[family]))
  }else if(slug==='before-after-i-do'||slug==='wedding-challenges')hierarchy.push(breadcrumb('Guides','guides'))
  const nav='<nav class="m-trail" aria-label="Breadcrumb">'+hierarchy.map(([name,u])=>
    '<a href="'+(u.slice(root.length)||'index')+'.html">'+esc(name)+'</a>').join(' / ')+' / '+esc(headline)+'</nav>'
  hierarchy.push([headline,path])
  const entity=entry||family ? {'@type':'Article',headline,description,url:path} :
    {'@type':['guides','states','wedding-challenges','vendors','venues'].includes(slug)?'CollectionPage':'WebPage',name:headline,description,url:path}
  if(entry){
    entity.citation=entry.sources.map(x=>x[1])
    entity.dateModified=entry.verified
  }
  if(family==='wedding-challenge-'&&s.includes('By Francesca Brugnolotti'))
    entity.author={'@type':'Person',name:'Francesca Brugnolotti'}
  return [s.replace('<main id="main">','<main id="main">'+nav),[entity,{'@type':'BreadcrumbList',itemListElement:
    hierarchy.map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))}]]
}

export function metadata(p,s,a,url){
  const slug=p.slice(0,-5)
  const entry=local[slug]
  s=restoreArt(s,a)
  const href=url(p)
  // Never rewrite the body of a researched batch to normalize inherited branding.
  if(!a)s=s.replaceAll('MarriagesInMyCity.com','MarriageInMyCity.com')
  const headline=plain(s.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)[1])
  const oldTitle=plain(s.match(/<title>(.*?)<\/title>/)[1])
  const oldDesc=plain(s.match(/<meta\b[^>]*name="description"[^>]*>/)[0].match(/content="([^"]+)"/)[1])
  const title=pageNames[slug]?pageNames[slug]+' | '+brand:oldTitle
  const desc=a?.answer||entry?.answer||descriptions[slug]||oldDesc.replace(/A 3,000(?:\+ word editorial|-word) Marriage In My City guide to /,'A guide to ').replace('local search tiles','Google Maps search')
  const scripts=/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g
  let graph
  if(a)graph=JSON.parse([...s.matchAll(scripts)][0][1])['@graph']
  else [s,graph]=inherited(slug,s,headline,desc)
  const article=graph.find(e=>e['@type']==='Article')
  const cover=representativeImage(s)
  const dimensions=cover?sizes[cover.path.slice('assets/'.length)]:null
  if(cover)assert(dimensions?.length===2,'Missing dimensions for '+cover.path)
  if(article){
    assert(cover,'Editorial art missing on '+slug)
    Object.assign(article,{mainEntityOfPage:href,inLanguage:'en-US',publisher:{'@type':'Organization','@id':root+'#publisher',name:brand,url:root},image:root+cover.path})
  }
  // Keep the wide branded social card when the source is a small illustration.
  const share=cover&&dimensions[0]>=600&&dimensions[1]>=315&&dimensions[0]>dimensions[1]
  const social=share?root+cover.path:image
  const [width,height]=share?dimensions:[1200,630]
  const alt=share?(cover.alt||headline):brand
  const tags={description:desc,'og:type':article?'article':'website','og:title':title,'og:description':desc,'og:url':href,'og:site_name':brand,'og:image':social,'og:image:width':String(width),'og:image:height':String(height),'og:image:alt':alt,'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':desc,'twitter:image':social,'twitter:image:alt':alt}
  const head=Object.entries(tags).map(([k,v])=>'<meta '+(k.startsWith('og:')?'property':'name')+'="'+k+'" content="'+esc(v)+'">').join('\n')
  s=s.replace(scripts,'').replace(/<meta\b[^>]*(?:name="(?:twitter:[^"]+|description)"|property="(?:og|twitter):[^"]+")[^>]*>/g,'')
     .replace(/<title>.*?<\/title>/,()=>'<title>'+esc(title)+'</title>\n'+head)
     .replace('</head>',()=>'<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')+'</script></head>')
  if(!s.includes('rel="icon"'))s=s.replace('</head>','<link rel="icon" href="assets/favicon.svg" type="image/svg+xml"></head>')
  // Match the extensionless sitemap and canonical destinations, including fragments.
  s=s.replace(/(<a\s[^>]*?href=")([\w-]+)\.html(?=["#?])/gi,(_,tag,name)=>tag+'/'+(name==='index'?'':name))
  s=s.replace(/(src|href)="assets\//g,'$1="/assets/')
  let first=true
  return s.replace(/<img\b[^>]*>/g,tag=>{
    const file=tag.match(/src="\/?assets\/([^"]+)"/)?.[1]
    if(!sizes[file])return tag
    const [w,h]=sizes[file]
    const priority=first&&!['logo.png','avatar-1.png'].includes(file)
    if(priority)first=false
    const extra=(tag.includes('width=')?'':' width="'+w+'" height="'+h+'"')+(!priority&&file!=='logo.png'&&!tag.includes('loading=')?' loading="lazy"':'')+
      (priority&&!tag.includes('fetchpriority=')?' fetchpriority="high"':'')
    return tag.replace(/\/?>$/,extra+'>')
  })
}

export function interfaceCopy(p,s){
  const symbol={'account.html':'notes','privacy.html':'privacy','terms.html':'terms','ai-disclosure.html':'assistant'}[p]
  if(symbol)s=s.replace('<h1>', '<img class="section-symbol" src="assets/symbol-'+symbol+'.png" alt=""><h1>')
  if(p==='about.html')s=s.replace('<p class="eyebrow">About this site', '<img class="about-art" src="assets/wendy-consultation.webp" alt="Wendy reviewing wedding plans with a couple"><p class="eyebrow">About this site')
  if(p==='privacy.html'){
    s=s.replace('</main>','<section class="container m-panel" id="analytics"><h2>Optional analytics</h2><p>Allow Google Analytics to measure page visits on this browser. Analytics stays off by default. Change this choice here at any time. Clear site data to remove existing cookies and local plans.</p><label><input type="checkbox" id="analytics-choice"> Allow audience measurement</label><p role="status" id="analytics-status"></p></section></main>')
  }
  if(p==='states.html'||p==='guides.html'){
    const places=p==='states.html'
    const filter='<div hidden><label for="guide-filter">'+(places?'Filter by state, city or county':'Filter by topic or keyword')+'</label><input type="search" id="guide-filter" autocomplete="off" placeholder="'+(places?'Try Staten Island or New Mexico':'Try budget or honeymoon')+'"><p id="filter-result" role="status"></p></div>'
    s=places?s.replace('<h2>Find your state, city or county</h2>','$&'+filter):s.replace('<section class="container m-panel m-subject">','<section class="container m-panel"><h2>Browse the full guide library</h2>'+filter+'</section>$&')
  }
  // Suppress unfinished forms and obsolete descriptions of the old embedded search.
  return s.replace(/<h3>Get planning notes from Wendy<\/h3>[\s\S]*?<\/form>/g,'<h3>What comes next?</h3><a class="btn primary" href="guides.html">Explore planning guides</a>')
    .replaceAll('This V1 may store planning details on your device through local browser storage. If account sync, email reminders, or partner integrations are connected later, those features should be governed by an updated policy and consent flow.','Your planner uses local browser storage. We do not offer account sync or email reminders.')
    .replaceAll('Checklists, timelines, and reminders keep everything on track.','Use your wedding countdown and six planning steps to track progress.')
    .replaceAll('Plan Anywhere','Save Your Plan')
    .replaceAll('Access your plan, guest list, and budget from any device.','Keep your notes, vendor quotes and budget together on this browser.')
    .replaceAll('Notes for Wendy','Personal notes on this browser')
    .replaceAll('Tell Wendy what matters most, what is stressing you out, or what you already booked.','What do you want to remember?')
    .replaceAll('Start with the essentials. Wendy will help organize your city, date, guest count, priorities, license path, venue notes, registry, and timeline.','Save the essentials here. Use the countdown below for your exact date and spending totals.')
    .replace(/<p>This is where couples need a local, practical lens[^<]*<\/p>/g,'')
    .replace(/<p>Wendy should turn this section into a working lane[^<]*<\/p>/g,'')
    .replace(/<p>Use Google-powered tiles[^<]*<\/p>/g,'<p>Look up local options in Google Maps, then use your planner to compare quotes.</p>')
    .replace(/<p>(Use the (?:vendor|venue) tile finder|The Google-powered tile section|After saving a few options, ask Wendy)[^<]*<\/p>/gi,'')
    .replace(/<p>Until Marriage In My City has independent venue listings[^<]*<\/p>/g,'<p>Open the search in Google Maps. Use a name you recognize for each venue in your private comparison.</p>')
    .replace(/<p>This is where Google-powered discovery[^<]*<\/p>/g,'')
    .replace(/<p>The planning guide should become a living comparison[^<]*<\/p>/g,'<p>Enter a nickname, a written quote and the exclusions in your <a href="my-bridal-blueprint.html#compare">venue comparison</a>. Save a competing quote separately. Only add a booking to your committed total after you choose it.</p>')
    .replace(/<h2>How this becomes a real local listing system later<\/h2>\s*<p>The Google tile layer[^<]*<\/p>\s*<p>The practical rollout[^<]*<\/p>/g,'')
    .replace(/<p>Wendy can help turn [^<]*\btiles?\b[^<]*<\/p>/gi,'<p>Ask Wendy for questions to take on a tour. Keep addresses, contracts and private financial details out of the chat.</p>')
    .replace(/<h2>How to use Google-powered tiles<\/h2>[\s\S]*?(?=<h2>Questions to ask before booking)/g,'<h2>Will everyone have a way home?</h2><p>Compare the last stop with the place each guest is sleeping. If the group splits between a hotel and a rental, get a quote for both stops. Ask who will wait with a friend leaving early and how that person will get home, too.</p>')
    .replace(/<p>Use the Google-powered tiles to search[^<]*<\/p>/g,'<p>Try a local brunch search in Google Maps, then call about separate checks and deposits. Give the group a price for coming to brunch alone so skipping the rest of the weekend feels like a real option.</p>')
    .replace(/<p>The Google-powered tiles on this page[^<]*<\/p>/g,'<p>Call the shower venue about table access before guests arrive. Find out whether the host can bring in a cake, where gifts can wait and who can pull up to the door for loading afterward.</p>')
    .replace(/<p>Local context changes the search[^<]*\btiles?\b[^<]*<\/p>/gi,'<p>Give the dispatcher the loading entrance and ask for the exact pickup point in writing. Check whether that vehicle can turn around at both locations.</p>')
    .replace(/<p>The hard part of wedding planning is not simply[^<]*\btiles?\b[^<]*<\/p>/gi,'<p>In your transportation comparison, record the minimum hours and the charge for waiting after the reception. Check what happens if the band plays an encore.</p>')
    .replace(/<p>Wendy’s planning logic is simple[^<]*\btiles?\b[^<]*<\/p>/gi,'<p>Give one guest at each pickup the driver’s contact information. Ask them to check the passenger count before the car leaves.</p>')
    .replace(/<p>The Google-powered search tiles[^<]*<\/p>/g,'<p>Try searching Google Maps for two dinner options close to the last activity. Call both about the size of the table, a quiet seat for anyone who needs one and the deposit if the group shrinks.</p>')
    .replaceAll('Google Maps — save promising tiles into your Blueprint.','Google Maps')
    .replaceAll('Tip: ZIP codes work best for nearby tiles; city names work for broader discovery.','Enter a city or ZIP code to open Google Maps.')
    .replaceAll('Search first, save promising options, then use the guide below to compare with more confidence.','Use the questions below when you contact each business.')
    .replaceAll('Use the Google-powered tiles below, then save promising results into your Bridal Blueprint.','Search Google Maps and enter your own notes in the planner.')
    .replaceAll('search local Google-powered tiles below, save promising options into your Bridal Blueprint','search Google Maps, add your own notes in the planner')
    .replaceAll('Ask Wendy to Compare','Compare in My Planner')
    .replaceAll('Tell me your city, date, guest count, or what feels overwhelming. I’ll help you sort the next step.','Ask a planning question. Submitted messages may go to an AI provider. Leave out names and private details.')
    .replace(/<a href="privacy.html">Privacy Policy<\/a><a href="terms.html">Terms of Use<\/a><a href="about.html">About<\/a>(?=<a href="privacy.html">)/g,'')
    .replace('</footer>','<div class="container"><a href="privacy.html#analytics">Analytics preferences</a></div></footer>')
}
