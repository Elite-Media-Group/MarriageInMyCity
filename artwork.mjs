// Choose editorial art before adding social or Article metadata. Never borrow an
// illustration from a related link, search control, category tile or the footer.
import assert from 'node:assert/strict'
const art={
  'engagement-photo':'A camera ready to photograph a couple by the water',
  'engagement-family':'Family and friends celebrating an engagement',
  'engagement-hero':'A sunset proposal under a floral arch',
  'engagement-ring':'An engagement ring in an open box',
  'engagement-intimate':'A candlelit place setting and handwritten note',
  'engagement-after':'Flowers arranged for an evening away together',
  'engagement-scenic':'Wedding inspiration by a mountain lake',
  'engagement-journey':'A couple walking together at sunset',
  'engagement-intro':'A notebook beside coffee and flowers',
  'engagement-timeline':'A planning calendar with a date marked',
  'home-beach-wedding':'A wedding arch beside the water',
  'home-outdoor-reception':'An outdoor dinner under string lights',
  'home-bride-bouquet':'A bouquet of white flowers',
  'home-elegant-table':'A dinner table set with candles and flowers',
  'home-couple-on-coast':'A couple looking out over the coast',
  'brand-bridal-blueprint':'A Bridal Blueprint planning notebook',
  'brand-wedding-rings':'Two wedding bands',
  'wendy-consultation':'Wendy reviewing plans with a couple',
  'guide-budget.png':'Wendy working on a budget',
  'guide-marriage-license.png':'Wendy holding a marriage license guide',
  'guide-timeline.png':'Wendy checking a planning calendar',
  'guide-registry.png':'Wendy reviewing a registry',
  'guide-newlywed.png':'Wendy with a passport and luggage',
  'guide-venue-booking.png':'Wendy comparing venue arrangements',
  'vendor-dj.png':'A DJ at the mixing console',
  'vendor-planner.png':'A planner consulting with a couple',
  'vendor-photographer.png':'A photographer behind a camera',
  'vendor-beauty.png':'A makeup artist preparing a bride',
  'vendor-florist.png':'A wedding flower arrangement',
  'california-napa-hero':'An illustrated Napa vineyard set for a wedding'
}
function selectArt({kind,slug,title,answer}){
  const question=title+' '+answer
  if(slug==='california-napa')return 'california-napa-hero'
  if(kind==='county'||kind==='city'){
    if(/photograph|portrait|family picture/i.test(title))return 'vendor-photographer.png'
    if(/waiting period|wait time|how long|how soon|how early|expires?|holiday|monday|friday|saturday|weekend|hours?|calendar|ahead|how late|which day|what day/i.test(title))return 'engagement-timeline'
    if(/fees?|cost|payment|paying|how much|cash/i.test(title))return 'guide-budget.png'
    if(/civil ceremony|civil wedding|courthouse wedding|judge|vows|justice of the peace/i.test(title))return 'brand-wedding-rings'
    if(/appointment|book a time|interview|walk-in|visit together/i.test(title))return 'wendy-consultation'
    if(kind==='county'||/license|marriage application|marriage intentions|clerk|court|signing|registrar/i.test(question))return 'guide-marriage-license.png'
    if(/beach|ocean|seaside/i.test(question))return 'home-beach-wedding'
    if(/meal|buffet|banquet|restaurant|food|dinner|tables/i.test(question))return 'home-elegant-table'
    if(/garden|roses|flower/i.test(question))return 'home-bride-bouquet'
    if(/park|shelter|pavilion|picnic|gazebo|outdoor/i.test(question))return 'home-outdoor-reception'
    if(/venue|museum|room|capacity|guests|hall|seated/i.test(question))return 'guide-venue-booking.png'
    return 'brand-bridal-blueprint'
  }
  if(kind==='travel'){
    if(/beach|coastal|shore|ocean|island|cape cod|seashore|cliff walk/i.test(title))return 'home-couple-on-coast'
    if(/ceremony|wedding|vows|elope/i.test(title)){
      if(/mountain|mount |glacier|lake|alpine/i.test(title))return 'engagement-scenic'
      return 'brand-wedding-rings'
    }
    if(/walk|hike|trail|stroll/i.test(title))return 'engagement-journey'
    return 'guide-newlywed.png'
  }
  if(kind==='traditions'){
    // These are planning illustrations, not depictions of a particular faith or ritual.
    if(/wedding-band|claddagh|after-the-rings/.test(slug))return 'brand-wedding-rings'
    if(/garland|lei-giving|confetti/.test(slug))return 'home-bride-bouquet'
    if(/cake|tea-|table|dinner|drink|bread|cup|korovai/.test(slug))return 'home-elegant-table'
    if(/read|certificate|program|prayer|witness|family-names|pledge|inscription|ketubah/.test(slug))return 'engagement-intro'
    if(/family|guest|procession|greeting|blessing/.test(slug))return 'home-outdoor-reception'
    return 'brand-bridal-blueprint'
  }
  if(kind==='relationships'){
    if(/gift|registry/.test(slug))return 'guide-registry.png'
    if(/meal|holiday|dinner|kitchen|cook|recipe|hosting/.test(slug))return 'home-elegant-table'
    if(/anniversary|renewal|first-dance/.test(slug))return /trip|weekend/.test(slug)?'engagement-after':'engagement-intimate'
    if(/calendar|schedule|time-zone|shift|schedules|birthday|weekend|vacation-days/.test(slug))return 'guide-timeline.png'
    if(/photos|story|letters|thank-you|notes/.test(slug))return 'engagement-intro'
    if(/project|purchase|housework|work-trip|car-|job-offer|move|office/.test(slug))return 'wendy-consultation'
    return 'engagement-journey'
  }
  assert.equal(kind,'planning')
  const topics=[
    [/proposal-photographer/,'engagement-photo'],[/ring-box|wedding-rings/,'engagement-ring'],
    [/photograph|photo-|album|first-look|film|livestream|slideshow/,'vendor-photographer.png'],
    [/table|linen|napkin|cake|cater|tasting|dessert|food|meals?|dinner|glassware|menu|bar-package|meal-key/,'home-elegant-table'],
    [/hair|beauty|veil/,'vendor-beauty.png'],[/band-|music|piano|song|audio|dj-|dance/,'vendor-dj.png'],
    [/flowers|bouquet/,'vendor-florist.png'],[/bridal|fitting|jacket|train|fabric|bustle|formalwear/,'home-bride-bouquet'],
    [/invitation|envelope|announcement|guest-book|toast|program|speech|postage/,'engagement-intro'],
    [/deposit|budget|cost|package-credit|payment|quote|savings|overtime|buy-|fee-/,'guide-budget.png'],
    [/block-|calendar|release-date|checkout|deadline|order-ahead|timing|hours/,'engagement-timeline'],
    [/hotel|travel/,'guide-newlywed.png'],[/coordinator|rehearsal|handoff|shuttle/,'vendor-planner.png'],
    [/rain-|venue|room|chair|seating|delivery|entrance|sightline|aisle/,'guide-venue-booking.png']
  ]
  return topics.find(([pattern])=>pattern.test(slug))?.[1]||'brand-bridal-blueprint'
}
export function restoreArt(html,record){
  let s=html.replaceAll('assets/wendy-home-hero.png','assets/wendy-home-hero.webp')
    .replace(/assets\/engagement-(?:hero|family)\.png" alt="Navigating wedding challenges together"/g,'assets/wendy-consultation.webp" alt="Wendy reviewing plans with a couple"')
    .replace(/assets\/engagement-(?:intro|family)\.png" alt="Planning guides for couples"/g,'assets/engagement-timeline.webp" alt="A planning calendar with a date marked"')
    .replace(/assets\/(engagement-(?:hero|intro|family))\.png/g,'assets/$1.webp')
  if(!record?.kind||record.kind==='state')return s
  const key=selectArt(record)
  assert(art[key],record.slug)
  const path='assets/'+key+(key.includes('.')?'':'.webp')
  const img='<img data-guide-art src="'+path+'" alt="'+art[key]+'">'
  if(key==='california-napa-hero'){
    const picture='<figure class="napa-view">'+img+'<figcaption>Napa Valley wedding inspiration · vineyard illustration</figcaption></figure>'
    return s.replace(/<div class="local-actions">[\s\S]*?<\/div>/,x=>x+picture)
  }
  return s.replace(/<p class="notice">[\s\S]*?<\/p>/,x=>'<div class="guide-answer">'+x+img+'</div>')
}
export function representativeImage(s){
  const main=s.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]||''
  const tag=main.match(/<img data-guide-art\b[^>]*>/)?.[0]||
    main.match(/<section class="banner(?: national-banner)?">\s*(<img\b[^>]*>)/)?.[1]||
    main.match(/<div class="hero-art">\s*(<img\b[^>]*>)/)?.[1]
  if(!tag)return null
  const path=tag.match(/src="(assets\/[^"]+)"/)?.[1]
  assert(path&&!/(?:logo|avatar-)/.test(path),tag)
  return {path,alt:tag.match(/alt="([^"]*)"/)?.[1]||''}
}
