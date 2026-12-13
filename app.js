'use strict'
const $=id=>document.getElementById(id)
const G=Guitar
const key='fretboard15_v2'
const percent=row=>row?.attempts ? Math.round(100*row.correct/row.attempts)+'%' : '—'
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
let db=G.empty(), blocked=false
function warn(message){
  $('warning').hidden=false
  $('warning').textContent=message
}
function save(data=db){
  if(blocked) return false
  try{
    localStorage.setItem(key,JSON.stringify(data))
    $('warning').hidden=true
    return true
  }catch{
    warn('Cannot save locally. Export your progress before closing this page.')
    return false
  }
}
try{
  const current=localStorage.getItem(key)
  const raw=current ?? localStorage.getItem('fretboard15_v1')
  if(raw!==null){
    db=G.migrate(JSON.parse(raw))
    if(current===null) save()
  }
}catch{
  blocked=true
  warn('Saved data unavailable or invalid. Local saving is off to protect existing data. Export new practice or import a valid backup.')
}
$('export').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}))
  a.download='fretboard15-'+dateKey(new Date())+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('import').onclick=()=>$('file').click()
$('file').onchange=async e=>{
  const file=e.target.files[0]
  if(!file) return
  e.target.value=''
  try{
    const next=G.migrate(JSON.parse(await file.text()))
    if(!$('session').hidden || !confirm('Replace local progress with '+next.sessions.length+' sessions from this backup?')) return
    const previous=blocked
    blocked=false
    if(!save(next)){blocked=previous;return}
    db=next
    home()
    $('status').textContent='Backup imported.'
  }catch{$('status').textContent='Invalid or unsupported backup. Progress unchanged.'}
}
function line(container,message){
  const div=document.createElement('div')
  div.textContent=message
  $(container).append(div)
}
function dashboard(){
  const dates=new Set(db.sessions.map(s=>s.date))
  const d=new Date()
  let streak=0
  for(let i=0;i<=dates.size;i++){
    if(dates.has(dateKey(d))||dates.has(d.toLocaleDateString('en-CA'))) streak++
    else if(i>0) break
    d.setDate(d.getDate()-1)
  }
  $('streak').textContent=streak
  $('count').textContent=db.sessions.length
  $('level').textContent='Level '+db.level+' · '+G.levels[db.level-1]
  const mastered=G.names.filter(n=>db.stats[n]?.attempts>=10 && db.stats[n].correct/db.stats[n].attempts>=.9)
  $('mastery').textContent=mastered.length+'/12'
  $('notes').textContent='Mastered (90% over at least 10 tries): '+(mastered.map(n=>G.label(G.names.indexOf(n))).join(', ')||'None yet')
  $('rule').textContent=db.level===6?'All levels unlocked.':'Unlock the next level with 85% or better on 10+ questions in each of three consecutive sessions.'
  $('accuracy').replaceChildren()
  G.strings.forEach((name,i)=>{
    const row=db.strings[i]
    const div=document.createElement('div')
    div.className='stat'
    div.innerHTML='<span>'+name+'</span><progress aria-label="'+name+' accuracy" max="100" value="'+(parseInt(percent(row))||0)+'"></progress><span>'+percent(row)+'</span>'
    $('accuracy').append(div)
  })
  $('breakdown').replaceChildren()
  function report(name,row){
    if(row) line('breakdown',name+' · '+row.correct+'/'+row.attempts+' · '+percent(row))
  }
  G.levels.forEach((name,i)=>report('Level '+(i+1)+' '+name,db.levels[i+1]))
  G.names.forEach((name,i)=>report(G.label(i),db.stats[name]))
  G.board.forEach(p=>report(position(p),db.positions[p.key]))
  const recent=db.sessions.slice(-7)
  $('summary').textContent=recent.length?recent.reduce((n,s)=>n+s.correct,0)+' correct answers in the last '+recent.length+' sessions.':'No completed sessions yet.'
  $('history').replaceChildren()
  recent.reverse().forEach(s=>line('history',s.date+' · '+s.correct+'/'+s.attempts+' correct · '+Math.round(s.minutes*10)/10+' min'))
}
const position=p=>G.strings[p.s]+' (string '+(6-p.s)+'), '+(p.f?'fret '+p.f:'open · fret 0')
const stages=['Warm-up','Note quiz','Apply & review'], durations=[180,480,240]
let stage,left,elapsed,running,last,timer,attempts,correct,current,recent,missed,delay,locked,age
const cells=new Map()
function makeBoard(){
  const grid=$('fretboard')
  function heading(text,id){
    const el=document.createElement('span')
    el.textContent=text
    el.id=id
    grid.append(el)
  }
  heading('Fret','corner')
  for(let f=0;f<=12;f++) heading(f,'f'+f)
  for(let s=5;s>=0;s--){
    heading((6-s)+' '+G.names[G.note(s,0)],'s'+s)
    for(const p of G.board.filter(p=>p.s===s)){
      const b=document.createElement('button')
      b.setAttribute('aria-label',position(p))
      b.style.setProperty('--gauge',(3.5-s*.5)+'px')
      if(!p.f) b.className='open'
      b.onclick=()=>explore(p,b)
      grid.append(b)
      cells.set(p.key,b)
    }
  }
}
function explore(p,b){
  if(!running) return
  if(stage===1){
    $('feedback').textContent='Name the highlighted note using the answers below.'
    return
  }
  document.querySelector('.selected')?.classList.remove('selected')
  if(p.key!==current.key) b.classList.add('selected')
  $('feedback').textContent=position(p)+' = '+G.label(p.n)+(stage===2 && p.n===current.n && p.key!==current.key?' · Match!':'')
}
function center(){
  const neck=$('neck'),cell=cells.get(current.key)
  neck.scrollLeft+=cell.getBoundingClientRect().left-neck.getBoundingClientRect().left-neck.clientWidth/2
}
window.addEventListener('resize',()=>{if(!$('session').hidden) center()})
function promptNote(){
  locked=false
  age=0
  const review=missed.filter(p=>!recent.includes(p.key))
  current=stage===2 && review.length ? G.shuffle(review)[0] : G.pick(db,recent)
  recent=[current.key,...recent.slice(0,4)]
  const p=current
  $('question').textContent=stage===1?'Name this note':(stage===0?'Play and say ':'Build a riff on ')+G.label(p.n)
  $('details').textContent=position(p)+(stage===0?' · Say E A D G B E, then play the marked note. Tap to check.':stage===2?' · Say the root, then tap the same note on another string.':'')
  $('feedback').textContent=''
  document.querySelectorAll('#fretboard .lit,.target,.selected').forEach(el=>el.classList.remove('lit','target','selected'))
  $('s'+p.s).classList.add('lit')
  $('f'+p.f).classList.add('lit')
  cells.get(p.key).classList.add('target')
  center()
  const answers=$('answers')
  const focus=answers.contains(document.activeElement)
  answers.replaceChildren()
  if(stage===1){
    for(const n of G.choices(db.level,p.n)){
      const b=document.createElement('button')
      b.textContent=(Math.random()<.5?G.names:G.flats)[n]
      b.onclick=()=>answer(n,b)
      b.dataset.pitch=n
      answers.append(b)
    }
    if(focus) answers.firstChild.focus({preventScroll:true})
  }
  delay=stage===0?15:stage===2?30:Infinity
}
function score(){ $('score').textContent=correct+'/'+attempts+' correct' }
function answer(n,b){
  if(locked||!running||stage!==1) return
  const good=n===current.n
  locked=true
  attempts++
  if(good) correct++
  else{
    b.classList.add('wrong')
    if(!missed.includes(current)) missed.push(current)
  }
  for(const el of $('answers').children){
    el.setAttribute('aria-disabled','true')
    if(+el.dataset.pitch===current.n) el.classList.add('correct')
  }
  $('feedback').textContent=(good?'Correct! ':'The note is ')+G.label(current.n)
  G.record(db,current,good,age)
  save()
  score()
  delay=good?1:2
}
function clock(){
  const sec=Math.ceil(left)
  $('clock').textContent=[Math.floor(sec/60),sec%60].map(n=>String(n).padStart(2,'0')).join(':')
  $('progress').value=1-left/durations[stage]
}
function advance(){
  stage++
  if(stage===3){
    running=false
    clearInterval(timer)
    const session={date:dateKey(new Date()),attempts,correct,minutes:elapsed/60}
    const level=db.level
    G.complete(db,session)
    save()
    $('session').hidden=true
    $('complete').hidden=$('dashboard').hidden=false
    $('results').textContent=Math.round(elapsed/6)/10+' min · '+correct+' of '+attempts+' correct ('+percent(session)+').'+(db.level>level?' Level '+db.level+' unlocked!':'')
    dashboard()
    $('back').focus()
    return
  }
  left=durations[stage]
  $('stage').textContent=(stage+1)+' / 3 · '+stages[stage]
  $('next').textContent=stage===2?'Finish':'Next stage'
  $('neck').inert=stage===1
  promptNote()
  clock()
}
function tick(){
  if(!running) return
  const now=Date.now()
  let delta=Math.max(0,(now-last)/1000)
  last=now
  while(delta>=left){
    delta-=left
    elapsed+=left
    advance()
    if(stage===3) return
  }
  elapsed+=delta
  left-=delta
  age+=delta
  delay-=delta
  if(delay<=0) promptNote()
  clock()
}
$('pauseBtn').onclick=()=>{
  if(running) tick()
  if(stage===3) return
  running=!running
  last=Date.now()
  $('pauseBtn').textContent=running?'Pause':'Resume'
  $('answers').inert=!running
}
$('next').onclick=()=>{
  const before=stage
  tick()
  if(stage===before) advance()
}
$('start').onclick=()=>{
  $('home').hidden=$('dashboard').hidden=true
  $('session').hidden=false
  $('status').textContent=''
  $('answers').inert=false
  $('pauseBtn').textContent='Pause'
  stage=-1
  elapsed=attempts=correct=0
  recent=[]
  missed=[]
  running=true
  score()
  advance()
  last=Date.now()
  timer=setInterval(tick,150)
  window.scrollTo(0,0)
}
function home(){
  $('home').hidden=false
  $('complete').hidden=true
  dashboard()
  window.scrollTo(0,0)
}
$('back').onclick=home
makeBoard()
dashboard()
