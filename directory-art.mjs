// Location keys are stable URL slugs. A dedicated cover must belong to the exact
// destination. The other choices are illustrations, never proofs of a local venue.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=file=>JSON.parse(readFileSync(file+'.json','utf8'))
const {locations,categories,illustrations}=read('directory-art')
const sizes=read('image-sizes')
const escape=text=>text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
function picture(src,alt='',attrs=''){
  assert(sizes[src],'Missing directory image dimensions for '+src)
  return '<img'+attrs+' src="assets/'+src+'" alt="'+escape(alt)+'">'
}
function location(slug){
  const key=locations[slug]
  assert(key&&(key===slug+'-hero'||Object.hasOwn(illustrations,key)),'Review artwork for '+slug)
  return key
}
export function locationCard(slug){
  const key=location(slug)
  const img=picture('cards/'+key+'.webp','',' loading="lazy"')
  return key.startsWith('brand-')?'<picture class="swatch">'+img+'</picture>':img
}
export function categoryCard(key){
  const name=categories[key]
  assert(name,'Select an illustration for '+key)
  const right=name.startsWith('before-after-')||name==='vendor-limousines'
  return picture('cards/'+name+'.webp','',' loading="lazy"'+(right?' class="focus-right"':''))
}
export function locationCover(slug,mode){
  const key=location(slug)
  const alt=illustrations[key]||'Wedding ceremony illustration'
  const full=key+'.webp'
  const card='cards/'+full
  // Keep the large PNG scenes out of the grid, search and planning pages.
  const src=mode==='utility'||key.startsWith('wedding-challenge-')?card:
    sizes[full]?full:key+'.png'
  const attr=mode==='article'?' data-guide-art':''
  return picture(src,alt,attr+' data-location-cover')
}
export function checkDirectoryArt(slugs,keys){
  assert.deepEqual(Object.keys(locations).sort(),[...slugs].sort(),'Update the location artwork map')
  assert.deepEqual(Object.keys(categories).sort(),[...keys].sort(),'Update the category artwork map')
}
