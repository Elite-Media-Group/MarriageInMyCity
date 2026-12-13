// Relationships use article IDs, never a title search against an entire page of navigation.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {categories} from './flow.mjs'
const json=n=>JSON.parse(readFileSync(n+'.json','utf8'))
const specialties=json('specialties')
const travel=json('travel-states'),notes=json('vendor-notes'),extra=json('city-workspaces')
const codes='AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ')
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const choices={
 venues:'guide-venue-booking venue-rain-room wedding-package-credit seating-two-wheelchairs-at-dinner quiet-room-at-a-wedding sightlines-for-a-wedding-interpreter ceremony-seating-for-an-early-exit rehearsal-dinner-room-shape winter-wedding-coat-check wedding-friday-saturday-costs',
 waterfront:'rain-decision-message ceremony-audio-handoff',
 ballrooms:'dance-floor-from-the-guest-list room-divider-quote',
 gardens:'flowers-ceremony-to-dinner venue-rain-room',
 vineyards:'guest-shuttle-round-trips wedding-bar-package-break-even',
 rustic:'wedding-delivery-dock wedding-rental-return-plan',
 photographers:'photography-coverage-hours second-photographer-decision wedding-family-photo-list proposal-photographer-signal wedding-album-spread-count first-look-without-an-audience wedding-entrance-photo-directions',
 videographers:'wedding-film-full-vows wedding-film-private-share wedding-livestream-remote-guest audio-guest-book-or-film reception-slideshow-runtime',
 florists:'wedding-flowers-by-recipe flowers-ceremony-to-dinner two-bouquets-one-heirloom',
 music:'wedding-dj-name-read wedding-processional-song-length ceremony-audio-handoff two-language-wedding-toast welcome-speech-without-a-stage',
 bands:'wedding-band-breaks live-first-dance-arrangement cocktail-musicians-two-spaces two-piano-questions',
 planners:'guide-wedding-budget checking-a-revised-wedding-quote wedding-payment-calendar wedding-overtime-decision wedding-table-count-savings travel-fee-two-day-wedding shared-wedding-deposit-ledger',
 coordinators:'coordinator-room-handoff wedding-final-count guide-wedding-timeline missing-person-at-rehearsal wedding-without-a-smartphone wedding-lineup-without-standing wedding-gift-table-handoff',
 officiants:'two-officiants-ceremony-script guide-marriage-license',
 catering:'compare-catering-minimums catering-service-pace wedding-tasting-for-two wedding-child-meal-timing vendor-meals-timing wedding-menu-cards-per-table place-card-meal-key rehearsal-dinner-order-ahead reception-glassware-turns',
 bakeries:'cake-cutting-and-serving wedding-cake-topper-return dessert-truck-window',
 rentals:'rental-table-mockup wedding-chair-transfer-cost wedding-rental-box-count wedding-table-linen-drop wedding-decor-rental-damage-hold wedding-rent-or-buy-napkins wedding-output-size-photo-booth photo-booth-print-quantities',
 stationery:'invitation-proof-reading invitation-postage-sample invitation-envelope-count large-print-wedding-program seating-chart-or-cards an-rsvp-that-invites-access-requests wedding-seating-chart-last-edit wedding-announcement-after-elopement',
 beauty:'wedding-beauty-chair-order hair-trial-veil-removal',
 hair:'hair-trial-veil-removal wedding-beauty-chair-order',
 makeup:'wedding-beauty-chair-order getting-ready-room-keys',
 bridal:'bridal-boutique-sample-call wedding-fitting-movement wedding-bustle-rehearsal who-carries-the-train wedding-party-fabric-swatches',
 formalwear:'formalwear-rental-swap borrowed-wedding-jacket',
 jewelers:'wedding-rings-at-the-counter wedding-ring-box-rehearsal',
 limousines:'car-service-wait-or-return wedding-last-shuttle-passengers',
 transportation:'guest-shuttle-round-trips wedding-last-shuttle-passengers car-service-wait-or-return',
 hotels:'hotel-block-release-dates wedding-hotel-two-night-test welcome-bag-hotel-delivery hotel-checkout-before-wedding-brunch',
 showers:'guide-registry invitation-envelope-count',
 bachelor:'wedding-challenge-bachelor-party-boundaries wedding-challenge-alcohol-boundaries',
 bachelorette:'wedding-challenge-wedding-party-boundaries guest-shuttle-round-trips',
 honeymoons:'first-shared-vacation-days hotel-checkout-before-wedding-brunch'
}
const hints=[
 [/snow|winter|coat station|boots/,'winter-wedding-coat-check'],
 [/shuttle|van |pickup|passengers|driver|car service|transport|MARC/,'car-service-wait-or-return'],
 [/portraits?|photograph|camera|photo /,'photography-coverage-hours'],
 [/park.*(rain|wet)|indoor|bad weather|backup|fallback/,'venue-rain-room'],
 [/flori|bouquet|flowers|greenery/,'flowers-ceremony-to-dinner'],
 [/chair|seat|layout|pavilion|shelter/,'wedding-chair-transfer-cost'],
 [/menu|dinner|brunch|breakfast|lunch|cater|buffet/,'compare-catering-minimums'],
 [/DJ|sound|speaker|music|microphone/,'ceremony-audio-handoff'],
 [/setup|rental|deliver|cleanup|equipment/,'wedding-rental-return-plan'],
 [/printing|printer|proof|stationer/,'invitation-proof-reading'],
 [/witness|guests|party size/,'wedding-final-count'],
 [/fee|pay|retainer|deposit/,'wedding-payment-calendar'],
 [/language|bilingual/,'two-language-wedding-toast'],
 [/officiant|clerk|court|ceremony time|license|appointment/,'guide-marriage-license']
]
const manual={
 'before-i-do':['proposal-photographer-signal','wedding-rings-at-the-counter','before-marriage-where-to-live'],
 'engagement-planner':['guide-wedding-timeline','shared-wedding-deposit-ledger','guide-wedding-budget'],
 'guide-newlywed-planning':['first-month-housework','wedding-thank-you-notes-together','two-households-one-kitchen'],
 'guide-registry':['sharing-wedding-gifts-decisions','wedding-gift-table-handoff'],
 'guide-wedding-budget':['shared-wedding-deposit-ledger','wedding-package-credit','wedding-table-count-savings'],
 'guide-wedding-timeline':['wedding-payment-calendar','wedding-final-count','wedding-overtime-decision'],
 'guide-venue-booking':['venue-rain-room','wedding-delivery-dock','compare-catering-minimums'],
 'guide-marriage-license':['two-officiants-ceremony-script','wedding-announcement-after-elopement'],
 'before-after-i-do':['rehearsal-dinner-room-shape','first-shared-vacation-days'],
 'pennsylvania-pittsburgh':['pittsburgh-cookie-table-family-trays'],
 'louisiana-new-orleans':['new-orleans-second-line-guest'],
 'state-hawaii':['hawaii-wedding-lei-giving'],
 'state-louisiana':['new-orleans-second-line-guest'],
 'state-pennsylvania':['pittsburgh-cookie-table-family-trays']
}
const specific={'bar-harbor-carriage-roads':'maine-bar-harbor','west-seattle-honeymoon-water-taxi':'washington-seattle','san-antonio-mission-reach-for-two':'texas-san-antonio','san-francisco-alcatraz-evening':'california-san-francisco','presque-isle-sidewalk-trail':'pennsylvania-erie','boston-georges-island-picnic':'massachusetts-boston','charleston-fort-sumter-docks':'south-carolina-charleston','gatlinburg-roaring-fork-drive':'tennessee-gatlinburg','kenilworth-lotus-morning':'district-of-columbia-washington'}
export function integrate({html,byPath,states,flow,jurisdiction,held}){
 const slug=p=>p.slice(0,-5),stateCode=new Map(states.map((s,i)=>[codes[i],'state-'+s.toLowerCase().replaceAll(' ','-')]))
 const route=(id,label)=>'<a href="'+id+'.html">'+escape(label)+'</a>'
 const rows={},topics={},destinations={},labels={}
 const isVenue=key=>categories.slice(0,6).some(r=>r[0]===key)
 const categoryPage=key=>isVenue(key)?'venues':'vendors'
 const find=key=>categories.find(r=>r[0]===key)
 for(const [key,label,,article] of categories){
   const group=choices[key].split(' ')
   for(const id of group){
     assert(html[id+'.html'],id)
     ;(topics[id]??=[]).push(key)
   }
   if(article && !article.startsWith('guide-')){
     ;(manual[article]??=[]).push(...group.slice(0,2))
     ;(topics[article]??=[]).push(key)
   }
   labels[key]=label
 }
 for(const [id,regions] of Object.entries(travel)){
   assert(byPath.get(id+'.html')?.kind==='travel',id)
   for(const code of regions.split(',')){
     const state=stateCode.get(code)
     assert(state,code)
     ;(destinations[state]??=[]).push(id)
   }
 }
 for(const [id,city] of Object.entries(specific))(manual[city]??=[]).push(id)
 const names={}
 for(const [p,s] of Object.entries(html))names[slug(p)]=byPath.get(p)?.title||s.match(/<title>([^|<]+)/)?.[1].replaceAll('&amp;','&').trim()||slug(p)
 const summary=(id,label)=>route(id,label||names[id])
 const localExamples={}
 const stateLabel=key=>states[codes.indexOf([...stateCode.keys()].find(k=>stateCode.get(k)===key))]
 const action=(key,label)=>'<a href="'+categoryPage(key)+'.html#find-'+key+'">'+escape(label)+'</a>'
 for(const [file,city] of flow.cityNames){
   const id=slug(file),text=notes[id]||extra[id].note
   const matches=hints.filter(([re])=>re.test(text)).map(([,dest])=>dest)
   const selections=[...new Set([...manual[id]||[],...matches,'guide-wedding-timeline'])].slice(0,2)
   manual[id]=selections
   for(const target of selections)(localExamples[target]??=[]).push(id)
   manual[id+'-vendors']=selections
 }
 for(const [p,raw] of Object.entries(html)){
   const id=slug(p),record=byPath.get(p)
   const hub=flow.utilities.has(p)&&id.endsWith('-vendors')
   const city=flow.cityNames.has(p)
   const state=id.startsWith('state-'),county=record?.kind==='county'
   const region=state?id:city||county||hub?'state-'+jurisdiction(id):null
   const type=hub?'city vendors':city?'city':state?'state':county?'county':record?.kind||
     (/^(vendor|venue)-/.test(id)?'specialty':id.startsWith('wedding-challenge-')?'family decisions':
     /^(guide-|before-|engagement-)/.test(id)?'planning':'directory or tool')
   let s=raw,heading='',lead='',links=[],local=[],vendor=topics[id]||[]
   const own=manual[id]||[]
   if(state){
     heading='Planning your wedding in '+stateLabel(id)
     lead='Use the state guidance above for requirements. For general preparation, '+route('guide-marriage-license','make a list of questions for the issuing office')+' or <a href="guides.html#traditions">explore religious and cultural traditions</a>.'
     links=[...own,'guide-wedding-timeline']
     local=destinations[id]||[]
   }else if(county){
     heading='Before the appointment'
     const civil=/civil ceremon|courthouse wedding|judge|justice of the peace|civil wedding/i.test(record.answer+' '+record.title)
     lead='For general preparation, '+route('guide-marriage-license','review the license checklist')+'. Confirm '+(civil?'ceremony scheduling':'the paperwork')+' with the office linked in this county guide.'
     links=civil?['wedding-announcement-after-elopement']:[]
   }else if(city||hub){
     heading=hub?'Before you compare quotes':'Helpful wedding planning guides'
     lead='These national guides cover planning decisions. Check local details with the offices and venues in '+(hub?route(id.slice(0,-8),flow.cityNames.get(id.slice(0,-8)+'.html')):'the city guide')+'.'
     local=own.filter(k=>travel[k])
     links=own.filter(k=>!travel[k])
     if(hub&&!links.includes('checking-a-revised-wedding-quote'))links.push('checking-a-revised-wedding-quote')
   }else if(type==='travel'){
     heading='Planning around this trip'
     links=travel[id].split(',').map(c=>stateCode.get(c))
     if(specific[id])links.push(specific[id])
     lead='Combining the trip with a ceremony? Check the local marriage guide before choosing dates.'
   }else if(type==='traditions'){
     heading='Planning the ceremony'
     lead='Agree on the details with the people leading the ceremony, then '+route('states','check the civil requirements where you will marry')+'.'
     if(!record.related?.length)links=['two-officiants-ceremony-script']
   }else if(type==='relationships'){
     if(/renewal|anniversary/.test(id)){
       heading='Celebrating together'
       links=id.includes('renewal')?['anniversary-letters-from-wedding-guests']:['vow-renewal-promises']
     }else if(/before-marriage/.test(id)){
       heading='As you plan together'
       links=['before-i-do','one-night-off-wedding-talk']
     }
   }else if(type==='family decisions'){
     heading='Working through the details'
     links=/budget|pay|vendor/.test(id)?['shared-wedding-deposit-ledger','checking-a-revised-wedding-quote']:
       /guest|kids|invited|rsvp|party/.test(id)?['wedding-final-count','an-rsvp-that-invites-access-requests']:['taking-a-break-and-coming-back','family-news-together']
   }else if(type==='specialty'||type==='planning'){
     heading=type==='specialty'?'Before you book':'Continue your wedding planning'
     links=[...own]
     if(type==='specialty'){
       const [title,first,second]=specialties[id]
       const advice='<section class="container m-panel"><h2>'+escape(title)+'</h2><p>'+escape(first)+'</p><p>'+escape(second)+'</p></section>'
       s=s.replace('<article class="article">',x=>x+advice)
       assert(s.includes(advice),id)
       lead='Use '+route('states','your city guide')+' to narrow the location. Keep the quote and exclusions in your <a href="my-bridal-blueprint.html#compare">wedding planning folder</a>.'
     }else if(id==='guide-marriage-license'){
       lead='Start with '+route('states','the state and county where you plan to marry')+' for the current office, documents and deadlines.'
     }else if(vendor.length){
       const key=vendor[0]
       lead='When you’re ready, '+action(key,'find local '+labels[key].toLowerCase())+' or '+route('states','choose a city')+'. Save options to your <a href="my-bridal-blueprint.html#compare">wedding planning folder</a>.'
     }else if(record){
       lead='Bring these decisions to your <a href="my-bridal-blueprint.html">checklist and budget</a>.'
     }
     if(localExamples[id])local=localExamples[id].slice(0,2)
   }
   if(id==='proposal-photographer-signal')links.push('before-i-do')
   if(id==='pittsburgh-cookie-table-family-trays')links.push('pennsylvania-pittsburgh')
   if(id==='new-orleans-second-line-guest')links.push('louisiana-new-orleans')
   if(id==='hawaii-wedding-lei-giving')links.push('state-hawaii')
   if(id==='vendors'||id==='venues'){
     const section=categories.filter(([key])=>categoryPage(key)===id).map(([key,title])=>{
       const anchors=choices[key].split(' ').slice(0,2).map(k=>summary(k)).join(' · ')
       return '<div class="category-reading"><h3>'+action(key,title)+'</h3>'+anchors+'</div>'
     }).join('')
     s=s.replace('</main>','<section class="container m-panel"><h2>Before you book</h2><div class="m-grid">'+section+'</div></section></main>')
     const targets=categories.filter(([key])=>categoryPage(key)===id).map(([key])=>'<span id="find-'+key+'"></span>').join('')
     s=s.replace('<h2 data-category-heading>',targets+'<h2 data-category-heading>')
   }
   const normalized=list=>[...new Set(list)].filter(item=>item!==id&&!(record?.related||[]).includes(item))
   links=normalized(links)
   local=normalized(local)
   for(const target of [...links,...local])assert(html[target+'.html'],id+' → '+target)
   if(heading&&(lead||links.length||local.length)){
     const list=items=>items.length?'<ul>'+items.map(k=>'<li>'+summary(k)+'</li>').join('')+'</ul>':''
     const module='<aside class="container m-panel related-reading"><h2>'+escape(heading)+'</h2>'+(lead?'<p>'+lead+'</p>':'')+list(links)+
       (local.length?'<h3>'+(state||hub||city?'Destinations and regional guides':'Local examples')+'</h3>'+list(local):'')+'</aside>'
     const point=city||state||county?'<section '+(state?'id="local-search" ':'')+'class="container m-panel local-finder"':'</main>'
     s=s.replace(s.includes(point)?point:'</main>',x=>module+x)
     if(record)s=s.replace('<p><a href="my-bridal-blueprint.html">Open your Bridal Blueprint</a></p>','')
   }
   // Link a phrase only within original body paragraphs, preserving visible wording and citations.
   if(record?.kind==='planning'||city||state||county||type==='specialty'){
     const terms=[['wedding budget','guide-wedding-budget'],['rain plan','venue-rain-room'],['family photos','wedding-family-photo-list'],['guest count','wedding-final-count'],['hotel block','hotel-block-release-dates'],['final payment','wedding-payment-calendar'],['shuttle','guest-shuttle-round-trips'],['photography coverage','photography-coverage-hours'],['wedding timeline','guide-wedding-timeline']]
     let linked=false
     s=s.replace(/<p>([^<>]+)<\/p>/g,(block,txt)=>{
       if(linked||txt.length<95)return block
       for(const [term,target] of terms){
         const re=new RegExp('\\b'+term+'\\b','i')
         if(target!==id&&re.test(txt)&&!s.includes('href="'+target+'.html"')){
           linked=true
           return block.replace(re,part=>route(target,part))
         }
       }
       return block
     })
   }
   if(id==='guides')s=s.replace('<h2>Traditions and ceremonies</h2>','<h2 id="traditions">Traditions and ceremonies</h2>')
   html[p]=s
   const stage=state||county?'license and ceremony':hub||type==='specialty'?'vendor selection':city?'local planning':
     type==='travel'?(/wedding|ceremony|chairs|ramada/.test(id)?'destination ceremony':'honeymoon'):
     type==='relationships'?(/anniversary|renewal/.test(id)?'anniversary or renewal':/before-marriage/.test(id)?'marriage preparation':'life together'):
     type==='traditions'?'ceremony':/proposal|before-i-do/.test(id)?'proposal':'wedding planning'
   rows[id]={title:names[id],subject:type,geography:region?[region]:travel[id]?.split(',').map(c=>stateCode.get(c))||[],categories:vendor,stage,
     intent:hub?'local discovery':city?'local guidance':county||state?'official requirements':type==='specialty'||vendor.length?'compare and plan':type==='directory or tool'?'navigation':'informational',
     commercial:hub||type==='specialty'?'vendor discovery':vendor.length?'category research':city?'local services':type==='travel'?'destination research':'editorial',
     related:[...new Set([...(record?.related||[]),...links,...local])],eligible:!held.has(p)&&!['account','my-bridal-blueprint'].includes(id)}
 }
 return {rows,choices}
}
