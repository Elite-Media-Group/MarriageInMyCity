;(() => {
  const byId=id=>document.getElementById('proposal-'+id)
  const form=byId('form')
  if(!form)return
  const key='mimcProposal1'
  const status=byId('status'), result=byId('result'), steps=byId('steps')
  const load=byId('load'), remove=byId('delete')
  let draft
  const saved=()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
  const refresh=()=>{load.hidden=remove.hidden=!saved()}
  function step(title,body){
    const box=document.createElement('div'),h=document.createElement('h3'),text=document.createElement('p')
    box.className='ep-step'
    h.textContent=title
    text.textContent=body
    box.append(h,text)
    steps.append(box)
  }
  function build(){
    draft=Object.fromEntries(new FormData(form))
    const {audience,setting,gesture,place,when,limit,memory,access}=draft
    const together=audience==='together'
    const free=limit!==''&&Number(limit)===0
    const scene=free&&['dinner','trip'].includes(setting)?'home':setting
    const settings={
      home:['An ordinary evening with one small surprise','Set out two things you already own that tell a story. Start with the older one and let the conversation get to the second.','If the house fills up, keep the objects together and wait for a quieter evening.'],
      walk:['A pause along your favorite route','Walk the route at the same hour beforehand. Pick a comfortable stopping point before the busiest stretch and check for a step-free way back.','If the path is wet or crowded, bring a picture from the walk indoors and tell the story from there.'],
      dinner:['A table for the two of you','Call ahead for a quiet table. Let staff know to skip announcements. Keep the ring with you and ask between courses when no one needs to rush.','If the room feels too busy, enjoy the meal and save the question for a quiet moment at home.'],
      trip:['A slow morning away','Choose a morning after arrival with no tickets or checkout deadline. Keep anything precious with you during the journey.','If travel goes sideways, move the moment to the first calm morning back. Bring one small reminder of the trip to breakfast.']
    }
    const [title,idea,backup]=settings[scene]
    step(together&&scene==='dinner'?'A table for your closest people':title,
      [when.trim(),place.trim()].filter(Boolean).join(' · ')+(when.trim()||place.trim()?' — ':'')+
      (scene!==setting?'Recreate the outing at home with a song or a meal you already have. ':'')+idea)
    step('Decide who gets the news first',{
      private:'Keep the moment between you. Silence both phones and decide together when to call anyone else.',
      after:'Give one trusted person a meeting spot nearby. Have everyone wait until you send an all-clear. You can cancel the gathering if you want more time.',
      together:'Invite only people your partner has said they would welcome. Agree on a signal for them to step away. Ask everyone to wait for permission before filming or posting.',
      unsure:'Start in private. Ask how your partner feels about an audience before arranging photos or bringing anyone else in.'
    }[audience])
    step('Make it sound like you',{
      words:'Write three sentences by hand. Read the first aloud, then put the note down and speak to them.',
      time:'Protect the next hour from calls and reservations. Let the conversation take as long as it needs.',
      care:'Quietly take care of the chore or errand that usually cuts your time together short. Leave the evening free.',
      keepsake:'Bring a small reminder of your first months together, even a sketch on scrap paper. Explain why you kept thinking about it.'
    }[gesture]+' '+(memory.trim()?'Start with “'+memory.trim()+'”. Tell them what that moment taught you about them.':'Name one ordinary thing they do that you hope to see every day.')+' Describe the future you want together, ask the question and give them space to answer.')
    step('Check the arrangements first',(limit===''?'Set a ceiling before reserving anything.':free?'Leave out paid surprises. Use what you have and keep the backup free too.':'Keep the total within '+Number(limit).toLocaleString('en-US',{style:'currency',currency:'USD'})+', including travel, tips and cancellation costs.')+' '+(access.trim()?'Check both locations against your requirement — '+access.trim()+'. ':'Check for a comfortable seat, a quiet exit and a way home. ')+'Agree on marriage together before making the timing a surprise.')
    step('A second way to ask',backup)
    form.hidden=true
    result.hidden=false
    status.textContent=''
    byId('heading').focus()
  }
  function clear(){
    form.reset()
    draft=null
    steps.replaceChildren()
    result.hidden=true
    form.hidden=false
    status.textContent=''
    refresh()
  }
  form.hidden=false
  refresh()
  form.onsubmit=e=>{e.preventDefault();steps.replaceChildren();build()}
  byId('save').onclick=()=>{
    if(!draft)return
    if(saved()&&!confirm('Replace the saved proposal on this browser?'))return
    try{localStorage.setItem(key,JSON.stringify(draft));refresh();status.textContent='Proposal saved on this browser.'}
    catch{status.textContent='Browser storage is unavailable. Your plan is still on screen.'}
  }
  byId('edit').onclick=()=>{
    result.hidden=true
    form.hidden=false
    status.textContent=''
    form.elements.audience.focus()
  }
  byId('clear').onclick=()=>{clear();form.elements.audience.focus()}
  load.onclick=()=>{
    const values=saved()
    if(!values)return refresh()
    clear()
    for(const input of form.elements){
      const value=values[input.name]
      if(input.name&&typeof value==='string'&&(!input.options||Array.from(input.options).some(o=>o.value===value)))input.value=value
    }
    build()
  }
  remove.onclick=()=>{
    if(!confirm('Delete your saved proposal and clear these answers?'))return
    try{localStorage.removeItem(key);clear();status.textContent='Saved proposal deleted.'}
    catch{status.textContent='This browser did not allow deletion.'}
  }
  window.addEventListener('pagehide',clear)
})()
