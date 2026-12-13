'use strict'
const Guitar = (() => {
  const strings = ['Low E','A','D','G','B','High E']
  const names = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
  const flats = 'C D♭ D E♭ E F G♭ G A♭ A B♭ B'.split(' ')
  const levels = ['Low E + A','Add D','Add G','Add B','Add high E','All chromatic notes']
  const note = (s,f) => ([4,9,2,7,11,4][s]+f)%12
  const label = n => names[n] === flats[n] ? names[n] : names[n]+' / '+flats[n]
  const board = Array.from({length:78},(_,i)=>{
    const s=Math.floor(i/13), f=i%13
    return {s,f,n:note(s,f),key:s+'-'+f}
  })
  const pool = level => board.filter(p=>level===6 || (p.s<=level && names[p.n].length===1))
  function shuffle(items){
    const a=items.slice()
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[a[i],a[j]]=[a[j],a[i]]
    }
    return a
  }
  function choices(level,n){
    const others=names.map((_,i)=>i).filter(i=>i!==n && (level===6 || names[i].length===1))
    return shuffle([n,...shuffle(others).slice(0,5)])
  }
  function pick(db,recent){
    const available=pool(db.level).filter(p=>!recent.includes(p.key))
    const weights=available.map(p=>1+(db.positions[p.key]?.priority || 0))
    let r=Math.random()*weights.reduce((a,b)=>a+b,0)
    return available.find((_,i)=>(r-=weights[i])<0) || available[0]
  }
  function record(db,p,good,seconds){
    for(const [group,key] of [['stats',names[p.n]],['positions',p.key],['strings',p.s],['levels',db.level]]){
      const row=db[group][key] ??= {attempts:0,correct:0}
      row.attempts++
      if(good) row.correct++
      if(group==='positions') row.priority=!good?4:seconds>5?2:Math.max(0,(row.priority||0)-2)
    }
  }
  function complete(db,session){
    db.sessions.push({...session,level:db.level})
    const last=db.sessions.slice(-3)
    if(db.level<6 && last.length===3 && last.every(s=>s.level===db.level &&
        s.attempts>=10 && s.correct/s.attempts>=0.85)) db.level++
  }
  const empty=()=>({version:2,level:1,sessions:[],stats:{},positions:{},strings:{},levels:{}})
  function migrate(data){
    const check=ok=>{if(!ok) throw Error('Invalid or unsupported practice backup')}
    const count=n=>Number.isSafeInteger(n)&&n>=0
    const score=s=>s && count(s.correct)&&count(s.attempts)&&s.correct<=s.attempts
    const level=n=>Number.isInteger(n)&&n>=1&&n<=6
    const legacy=data.version===undefined || data.version===1
    check(legacy || data.version===2)
    const db=empty()
    if(!legacy){check(level(data.level));db.level=data.level}
    check(Array.isArray(data.sessions))
    db.sessions=data.sessions.map(s=>{
      check(score(s)&&typeof s.date==='string'&&s.date.length<=32&&Number.isFinite(s.minutes)&&s.minutes>=0)
      const item={date:s.date,minutes:s.minutes,attempts:s.attempts,correct:s.correct}
      if(!legacy && s.level!==undefined){check(level(s.level));item.level=s.level}
      return item
    })
    const keys={stats:names,strings:Object.keys(strings),positions:board.map(p=>p.key),levels:['1','2','3','4','5','6']}
    for(const [group,allowed] of Object.entries(keys)){
      if(legacy && group!=='stats') continue
      const rows=data[group]
      check(rows && typeof rows==='object' && !Array.isArray(rows))
      for(const [key,row] of Object.entries(rows)){
        check(allowed.includes(key)&&score(row))
        const entry=db[group][key]={attempts:row.attempts,correct:row.correct}
        if(group==='positions'){
          check(count(row.priority)&&row.priority<=4)
          entry.priority=row.priority
        }
      }
    }
    return db
  }
  return {strings,names,flats,levels,note,label,board,pool,choices,pick,record,complete,empty,migrate}
})()
