function anatomy(i){
 const parts={0:'left-superior-lobar-bronchus',4:'heart-left-ventricle',10:'pulmonary-trunk',11:'right-middle-lobar-bronchus',16:'left-apical-bronchopulmonary-segment',20:'right-cardiac-atrium',28:'right-apical-bronchopulmonary-segment',30:'ascending-aorta',36:'heart-left-ventricle',40:'mitral-valve',42:'left-apical-bronchopulmonary-segment',48:'heart-left-ventricle',49:'left-cardiac-atrium'}
 const part=parts[originalPatterns.indexOf(cases[i].pattern)]
 if(!part)return ''
 const scene=/bronch/.test(part)?'ref-lungs':'ref-heart'
 return '<p><a target="_blank" rel="noopener" href="../#explorer/'+scene+'/vh-'+part+'">Cardia 3D · '+part.replaceAll('-',' ')+'</a></p>'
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