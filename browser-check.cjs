// Optional local QA using Playwright and Chromium. Traffic is intercepted before any network access.
const {chromium}=require('playwright')
const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict')
const root='https://marriageinmycity.com/'
const dir=path.resolve(process.argv[2]||'dist')
const paths=['','states','guides','before-i-do','new-york-staten-island-vendors?category=photographers','california-los-angeles','state-new-mexico','county-new-mexico-eddy','new-york-staten-island','vendor-meals-timing','venue-rain-room','vendors','vendor-florists','venues','before-after-i-do','wedding-challenge-budget-fights','my-bridal-blueprint','account','privacy','engagement-planner']
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 const errors=[], requests=[], issues=[]
 let tests=0
 try{
 for(const [width,height] of [[360,800],[768,1024],[1440,960]]){
  const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'})
  const page=await context.newPage()
  page.on('pageerror',e=>errors.push(page.url()+' '+String(e)))
  await context.route('**/*',route=>{
   const u=new URL(route.request().url())
   if(u.origin+'/'!==root||u.pathname.startsWith('/.netlify/')){
    requests.push(u.origin+u.pathname)
    return route.abort()
   }
   let file=path.resolve(dir,'.'+u.pathname)
   if(!file.startsWith(dir+'/')&&dir!==file)return route.abort()
   if(dir===file)file+='/index.html'
   else if(!path.extname(file))file+='.html'
   if(!fs.existsSync(file)){errors.push('missing '+file);return route.abort()}
   return route.fulfill({path:file})
  })
  for(const slug of paths){
   await page.goto(root+slug)
   const out=await page.evaluate(()=>{
    const q=s=>[...document.querySelectorAll(s)]
    const width=document.documentElement.scrollWidth
    const missing=q('input:not([type=hidden]),textarea,select').filter(x=>!x.labels?.length&&!x.getAttribute('aria-label')&&x.getBoundingClientRect().width).map(x=>x.outerHTML.slice(0,70))
    const broken=q('img').filter(x=>x.complete&&!x.naturalWidth).map(x=>x.src)
    const headings=q('h1').length
    const right=q('main *').filter(x=>x.getBoundingClientRect().right>innerWidth+3).slice(0,3).map(x=>x.tagName+'.'+x.className)
    return {width,missing,broken,headings,right}
   })
   if(out.width>width||out.missing.length||out.broken.length||out.headings!==1)issues.push([slug,width,out])
   if(process.env.SHOTS&&['','states','before-i-do','new-york-staten-island-vendors?category=photographers','california-los-angeles','state-new-mexico','my-bridal-blueprint'].includes(slug)&&width!==768)
    await page.screenshot({path:'../'+(slug||'home')+'-'+width+'.png'})
   tests++
  }
  if(!process.env.SCAN_ONLY){
   await page.goto(root+'states')
   await page.fill('#guide-filter','Staten Island')
   assert(await page.locator('details[open] a[href="/new-york-staten-island"]').isVisible())
   await page.fill('#guide-filter','zzzzz')
   assert.match(await page.innerText('#filter-result'),/No matches/)
   await page.goto(root+'guides')
   await page.fill('#guide-filter','rain room')
   assert(await page.locator('.m-subject a[href="/venue-rain-room"]').isVisible())
   await page.goto(root+'my-bridal-blueprint')
   await page.fill('#city','Tampa')
   await page.fill('#notes','<b>Sample</b>')
   await page.locator('[data-save-plan] button').click()
   await page.fill('#manual-option input','Example')
   await page.locator('#manual-option button').click()
   await page.fill('#shortlist textarea','Sample notes')
   await page.fill('#shortlist input[type=number]','700.75')
   await page.fill('#tasks input[type=date]','2027-05-12')
   for(const [i,v] of ['1600','899.25'].entries())await page.locator('#tasks input[type=number]').nth(i).fill(v)
   await page.locator('#tasks input[type=checkbox]').first().check()
   await page.reload()
   assert.match(await page.innerText('#summary'),/\$700.75 remaining.*1 of 6/)
   assert.equal(await page.inputValue('#notes'),'<b>Sample</b>')
   assert.equal(await page.inputValue('#shortlist textarea'),'Sample notes')
   assert.equal(await page.inputValue('#shortlist input[type=number]'),'700.75')
   assert.equal(await page.inputValue('#tasks input[type=date]'),'2027-05-12')
   await page.goto(root+'vendor-florists')
   await page.locator('[data-use-location]').click()
   assert.equal(await page.locator('[data-google-vendor-search] input[name=location]').inputValue(),'Tampa')
   await page.goto(root+'guides')
   await page.focus('#wendy-live-toggle')
   await page.keyboard.press('Space')
   assert(await page.locator('#wendy-question').isVisible())
   await page.keyboard.press('Escape')
   assert(!(await page.locator('#wendy-question').isVisible()))
   assert.equal(requests.length,0,'Unexpected requests before opt-in')
   await page.goto(root+'privacy')
   await page.check('#analytics-choice')
   await page.goto(root+'account')
   assert.equal(requests.length,0,'Analytics on private page')
   await page.goto(root+'states')
   assert.equal(requests.pop(),'https://www.googletagmanager.com/gtag/js')
   await page.goto(root+'privacy')
   await page.uncheck('#analytics-choice')
   await page.goto(root+'states')
   assert.equal(requests.length,0,'Analytics after opt-out')
  }
  await context.close()
 }
 } finally {await browser.close();console.log(JSON.stringify({tests,issues:issues.slice(0,10),total:issues.length,errors:[...new Set(errors)].slice(0,4),blocked:requests.length}))}
 assert.equal(issues.length+errors.length+requests.length,0)
}
run().catch(e=>{console.error(e);process.exitCode=1})
