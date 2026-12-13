// Progressive enhancement. All directory links remain in the initial HTML.
;(function(){
  const input=document.querySelector('#guide-filter')
  if(input){
    const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
    const groups=Array.from(document.querySelectorAll('.m-directory details, .m-subject'),node=>{
      const heading=normalize(node.querySelector('summary,h2').textContent)
      const items=Array.from(node.querySelectorAll('li'),el=>({
        el,text:normalize(heading+' '+el.textContent+' '+el.querySelector('a').getAttribute('href'))
      }))
      return {node,heading,items}
    })
    const output=document.querySelector('#filter-result')
    input.closest('[hidden]').hidden=false
    input.addEventListener('input',()=>{
      const text=normalize(input.value)
      const jump=document.querySelector('.state-jump')
      if(jump)jump.hidden=Boolean(text)
      const words=text.split(' ')
      let count=0
      for(const {node,heading,items} of groups){
        let matches=0
        for(const {el,text} of items){
          el.hidden=!words.every(w=>text.includes(w))
          if(!el.hidden)matches++
        }
        node.hidden=!matches&&!words.every(w=>heading.includes(w))
        if(node.tagName==='DETAILS')node.open=Boolean(text)&&!node.hidden
        if(!node.hidden)count+=matches+Number(node.tagName==='DETAILS')
      }
      output.textContent=!text?'':count?count+(count===1?' guide shown':' guides shown'):'No matches. Try a state name or a shorter phrase.'
    })
  }
  const toggle=document.querySelector('#wendy-live-toggle')
  if(toggle){
    const question=document.querySelector('#wendy-question')
    const dialog=document.querySelector('.wendy-live-popover')
    toggle.setAttribute('aria-controls',dialog.id='wendy-dialog')
    function show(){
      toggle.setAttribute('aria-expanded',String(toggle.checked))
      dialog.inert=!toggle.checked
      if(toggle.checked)question?.focus()
    }
    toggle.checked=false
    show()
    toggle.addEventListener('change',show)
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&toggle.checked){toggle.checked=false;show();toggle.focus()}
    })
  }
  // Analytics is opt-in. Never load on private pages or include a query or fragment.
  const option=document.querySelector('#analytics-choice')
  const key='mimcAnalyticsOptIn'
  const protectedPreference=navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'
  let enabled=false
  try{enabled=localStorage.getItem(key)==='yes'}catch{}
  if(option){
    const status=document.querySelector('#analytics-status')
    option.disabled=protectedPreference
    option.checked=enabled&&!protectedPreference
    if(protectedPreference)status.textContent='Analytics is off because of your browser privacy preference.'
    option.onchange=()=>{
      try{
        localStorage.setItem(key,option.checked?'yes':'no')
        if(!option.checked)window['ga-disable-G-ZTG56RYGFR']=true
        status.textContent='Preference saved for this browser. The change applies on your next page.'
      }catch{option.checked=false;status.textContent='This browser could not save your choice.'}
    }
  }
  window.mimcMeasure=enabled&&!protectedPreference&&!option&&!document.querySelector('meta[name="robots"][content*="noindex"]')
})()
