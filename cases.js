const app=document.querySelector('main'),levels=['Premedical','EMT / Paramedic','Medical student','Resident','Healthcare professional'],modes=['Learn','Practice','Test'],difficulty=['Standard','Challenge']
const tracks=[
 ['Recognize the pattern','Identify a likely diagnosis from a familiar presentation and explain one key finding.','Look for the detail that distinguishes the most likely cause from the other choices.'],
 ['Spot the warning signs','Pick out the important field observations, interpret a change and explain what belongs in the handoff.','Separate the first clues from signs of deterioration.'],
 ['Weigh the evidence','Choose the finding that would narrow the differential, then use the result to explain the diagnosis.','Which finding would separate two plausible causes of this presentation?'],
 ['Challenge the diagnosis','Interpret conflicting evidence and explain why an apparently reassuring clue can mislead.','Identify a finding that your leading diagnosis explains better than its closest rival.'],
 ['Reassess as events unfold','Integrate the initial workup, interpret a later change and distinguish a new complication from the original problem.','Ask which parts of the new picture the initial diagnosis can still explain.']]
let state={page:0,level:0,mode:1,diff:0,topic:0,scores:[{},{}],run:null}
try{
 const {level,mode,diff,done}=JSON.parse(localStorage.resus3||localStorage.resus2||'{}')
 if(level!=null)Object.assign(state,{level,mode,diff})
 if(localStorage.resus3)state.previous=done
 const old=JSON.parse(localStorage.resus4||'{}')
 if(old.topic)old.topic=subjectList.indexOf(legacyTopics[old.level][old.topic-1])+1
 const last=JSON.parse(localStorage.resus5||'{}')
 // Retain score history. An unfinished old run refers to a different question order.
 Object.assign(state,old,last,{run:null},JSON.parse(localStorage.resus6||'{}'))
}catch{}
function display(html){
 try{localStorage.resus6=JSON.stringify(state)}catch{}
 window.stopHeart?.()
 app.innerHTML=html
 window.showHeart?.()
 window.scrollTo(0,0)
}
function select(key,title,list){
 return '<label>'+title+'<select onchange="changeSetting(\''+key+'\',this.selectedIndex)">'+list.map((v,i)=>'<option '+(i===state[key]?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
}
function changeSetting(key,index){
 state[key]=index
 if(key==='level'||key==='topic')state.page=0
 home()
}
function topics(){return ['All topics',...subjectList]}
function visibleCases(){
 const selected=topics()[state.topic]
 return levelLists[state.level].filter(i=>!state.topic||cases[i].topic===selected)
}
function pageTo(page){
 state.page=page
 home()
 if(typeof document.getElementById==='function')document.getElementById('case-list').scrollIntoView()
}
function nextCase(i,done){
 const ids=visibleCases(),pos=ids.indexOf(i)
 for(let step=1;step<ids.length;step++){
 const id=ids[(pos+step)%ids.length]
 if(!done[id])return id
 }
}
function randomCase(){
 const ids=visibleCases()
 start(ids[Math.floor(Math.random()*ids.length)])
}
function home(){
 state.run=null
 const {level:l,mode,diff,topic}=state,t=tracks[l],done=state.scores[diff]
 const count=levelLists[l].filter(i=>done[i]).length
 const ids=visibleCases()
 const pages=Math.ceil(ids.length/10)
 state.page=Math.max(0,Math.min(state.page,pages-1))
 const startIndex=state.page*10,completed=ids.filter(i=>done[i]).length
 const prev=Object.keys(state.previous||{}).length
 display(`<article class=hero><div class=scene aria-hidden=true><div class=orbit></div><div class=orbit></div><svg viewBox="0 0 600 170"><path d="M0 95H74l10-9 10 9h20l11-35 15 83 13-120 12 72h30l14-15 15 15h157l12-9 11 9h20l11-35 15 83 13-120 12 72h30l14-15 15 15h66"/></svg><canvas id=heart></canvas></div>
 <div class=tag>Level ${l+1} of 5 · ${levels[l]}</div><h1>${t[0].split(' ').slice(0,-1).join(' ')} <span>${t[0].split(' ').pop()}</span></h1><p>${t[1]}</p><button class=primary onclick="randomCase()"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><path stroke-linecap="round" stroke-width="3" d="M8 8h.1M12 12h.1M16 16h.1"/></svg>Random case</button></article>
 <div class=settings>${select('level','Learner level',levels)}${select('topic','Topic',topics())}${select('mode','Mode',modes)}${select('diff','Difficulty',difficulty)}</div>
 <p>${['Get coaching prompts and immediate feedback.','Get feedback after each scored answer.','Review your answers only at the end.'][mode]} ${diff?'Make an unscored first call, weigh more diagnoses and reason through a change in the case.':'Use the findings to identify the diagnosis and explain the key clues.'}</p>
 <div class=row id=case-list><h2>${topic?topics()[topic]:levels[l]} cases</h2><small>${difficulty[diff]} · ${count} / 200 this level · ${Object.keys(done).length.toLocaleString("en-US")} / 1,000 overall</small></div><progress max=${ids.length} value=${completed} aria-label="Progress in current selection"></progress>
 <div class="row filterline"><b>${topic?completed+' / 10 completed in '+topics()[topic]:'Showing '+(startIndex+1)+'–'+(startIndex+10)+' of '+ids.length}</b>${topic?`<button onclick="changeSetting('topic',0)">Clear filter</button>`:''}</div>
 <div class=grid>${ids.slice(startIndex,startIndex+10).map((i,j)=>{const {title,story,topic:name}=cases[i],v=visit(i);return `<article><div class=tag>${topic?'Case '+(j+1):name} · ${questions(i).length} questions</div><h3>${title}</h3><small class=patient>${v.name}${v.age?' · '+v.age:''}</small><p class=history>“${v.voice}”</p>${done[i]?'<small>Last score · '+done[i]+'</small>':''}<button class=primary onclick="start(${i})">${done[i]?'Replay':'Start'} case</button><button onclick="manageVisit(${i})">Manage patient</button></article>`}).join('')}</div>
 ${pages>1?`<nav class=pager aria-label="Case pages"><button onclick="pageTo(${state.page-1})" ${state.page===0?'disabled':''}>Previous</button><b>Page ${state.page+1} of ${pages}</b><button onclick="pageTo(${state.page+1})" ${state.page===pages-1?'disabled':''}>Next page</button></nav>`:''}
 ${prev?'<details><summary>Previous edition · '+prev+' completed</summary><p>Earlier scores combined both difficulties. New scores are tracked separately.</p>'+Object.entries(state.previous).map(([i,v])=>'<p>'+cases[i].title+' · '+v+'</p>').join('')+'</details>':''}`)
}
function anatomy(i){
 const parts={0:'left-superior-lobar-bronchus',4:'heart-left-ventricle',10:'pulmonary-trunk',11:'right-middle-lobar-bronchus',16:'left-apical-bronchopulmonary-segment',20:'right-cardiac-atrium',28:'right-apical-bronchopulmonary-segment',30:'ascending-aorta',36:'heart-left-ventricle',40:'mitral-valve',42:'left-apical-bronchopulmonary-segment',48:'heart-left-ventricle',49:'left-cardiac-atrium'}
 const part=parts[originalPatterns.indexOf(cases[i].pattern)]
 if(!part)return ''
 const scene=/bronch/.test(part)?'ref-lungs':'ref-heart'
 return '<p><a target="_blank" rel="noopener" href="cardia/#explorer/'+scene+'/vh-'+part+'">Cardia 3D · '+part.replaceAll('-',' ')+'</a></p>'
}
function questions(i,hard=state.diff){
 const c=cases[i],l=c.level
 if(c.generated)return newQuestions(i,hard)
 const qs=[]
 const [extra,question,best,b,cAlt,why]=challenges[i]
 if(l===1)qs.push(['Which detail from the scene helps narrow the cause of '+encounters[c.pattern].focus+'?',field[i-10].split(';'),fieldWhy[i-10]])
 if(l>=2)qs.push([evidencePrompt(i),c.clues.split(';'),c.clues.split(';')[0]+'. '+c.why])
 const options=[c.dx,...c.other.split(';')]
 if(hard)options.push(extra)
 qs.push([diagnosticPrompt(i),options,c.update])
 qs.push([c.question,c.answers.split(';'),c.why])
 if(c.late){
 const [update,q,a,b,d,why]=c.late.split(';')
 qs.push([q,[a,b,d],why,update])
 }
 if(hard){
 // Present the harder branch immediately after diagnosis unless it depends on a later update.
 const position=qs.length
 qs.splice(position,0,[question,[best,b,cAlt],why,null,'Apply the evidence'])
 }
 if(hard&&c.pivot){
 const [alternative,a,b,d]=c.pivot.split(';')
 qs.push(['Suppose the original workup were different. Which replacement finding would favor '+alternative+'?',[a,b,d],'The alternative would fit this finding — '+a+'. Compare it with the original evidence. '+c.update])
 }
 return qs
}
function shuffle(values){
 const order=values.map((_,k)=>k)
 for(let k=order.length-1;k>0;k--){let j=Math.floor(Math.random()*(k+1));[order[j],order[k]]=[order[k],order[j]]}
 return order
}
function start(i){
 state.page=Math.floor(visibleCases().indexOf(i)/10)
 const qs=questions(i),order=qs.map(q=>shuffle(q[1]))
 state.run={i,a:[],feedback:false,order,initial:null,firstOrder:shuffle(qs[cases[i].level?1:0][1])}
 render()
}
function pick(j){
 const r=state.run
 if(state.diff&&r.initial===null)r.initial=j
 else{r.a.push(j);r.feedback=state.mode!==2}
 render()
}
function render(){
 if(!state.run)return home()
 if(state.run.sim)return drawSim(state.run.i,state.run.sim)
 const {i,a,feedback,order,initial,firstOrder}=state.run,c=cases[i],l=c.level,n=a.length-Number(feedback),qs=adapt(i,questions(i),state.run),v=visit(i)
 const provisional=state.diff&&initial===null,dxIndex=l?1:0
 const bar=`<nav><button onclick="home()">Case library</button><small>${levels[l]} · ${modes[state.mode]} · ${difficulty[state.diff]} · ${c.topic} · Case ${visibleCases().indexOf(i)+1}/${visibleCases().length}</small></nav>`
 const vitals='<small>Arrival observations</small><div class=vitals>'+c.vitals.split(' ').map((v,k)=>'<div><small>'+['Pulse / min','Breaths / min','SpO₂','BP · mmHg'][k]+'</small><b>'+v+(k===2?'%':'')+'</b></div>').join('')+'</div>'
 function review(k){
 const [,values,why]=qs[k]
 return `<div class=hint>${a[k]?'<p class=bad>Your answer · '+values[a[k]]+'</p>':''}<b>${a[k]?'Best answer':'Correct'} · ${values[0]}</b><p>${why}</p>${decisionNote(i,qs,k,a[k])}</div>`
 }
 if(n===qs.length){
 const score=a.filter(v=>v===0).length
 const done=state.scores[state.diff]
 done[i]=score+' / '+n
 const next=nextCase(i,done)
 const dx=qs[dxIndex][1]
 const change=state.diff?`<div class=finding><b>${initial===a[dxIndex]?'You kept your first impression':'You revised your diagnosis'}</b><span>Initial · ${dx[initial]}</span><span>After workup · ${dx[a[dxIndex]]}</span></div>`:''
 display(bar+`<article class=case><div class=tag>Debrief · ${score} of ${n} correct · ${c.topic}</div><h2>${c.dx}</h2><p><b>${v.name}</b> · ${v.when} · ${v.route}</p>${c.generated?c.title+'. ':''}${c.story}${vitals}${change}<p>${c.update}</p>${qs.map(([q,,,update],k)=>(update?'<div class=finding>'+update+'</div>':'')+'<h3>'+q+'</h3>'+review(k)).join('')}${anatomy(i)}${reading[i]?'<p><a href="'+reading[i]+'" target="_blank" rel=noopener>Further reading</a></p>':''}<div class=row><button onclick="start(${i})">Retry</button>${next===undefined?'<button class=primary onclick="home()">'+(state.topic?'Back to filtered cases':'Level complete · Library')+'</button>':'<button class=primary onclick="start('+next+')">Next case</button>'}</div></article>`);return
 }
 const [q,values,,update,kind]=provisional?[initialPrompt(i),qs[dxIndex][1]]:qs[n]
 const evidence=provisional||n<dxIndex?'':n===dxIndex?'<div class=finding><b>Workup · Results available</b>'+c.update+'</div>':'<details class=note open><summary>Review initial findings</summary><p>'+c.update+'</p></details>'
 const stage=provisional?'First impression · Unscored':('Question '+(n+1)+' of '+qs.length+' · '+(n<dxIndex?'Initial assessment':n===dxIndex?(state.diff?'Reassess':'Diagnosis'):kind?kind:update?'Change in condition':state.diff&&c.pivot&&n===qs.length-1?'Alternative scenario':'Clinical reasoning'))
 display(bar+`<article class=case><div class=tag>${stage}</div>${intake(i)}${vitals}${evidence}${(update||(kind&&c.late))?'<p class=finding><b>'+(c.generated?kind:'Later in the visit')+'</b><br>'+(update||c.late.split(';')[0])+'</p>':''}
 ${state.mode===0?'<details class=note><summary>Show a hint</summary><p>'+(update?'Compare the change with the initial report of '+v.e.focus+'.':tracks[l][2])+'</p>'+(n>=dxIndex&&!provisional?anatomy(i):'')+'</details>':''}
 <h3>${q}</h3>${feedback?review(n)+'<button class=primary onclick="state.run.feedback=false;render()">'+(n+1===qs.length?'View debrief':'Continue')+'</button>':(provisional?firstOrder:order[n]).map(j=>'<button class=answer onclick="pick('+j+')">'+values[j]+'</button>').join('')}</article>`)
}
render()
