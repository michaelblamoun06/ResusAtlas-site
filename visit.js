// Narrative and question composition. Keep the same person throughout an encounter.
const given='Jordan Alex Taylor Quinn Avery Cameron Rowan Remy Jamie Drew Riley Morgan Casey Devon Kai Robin Peyton Jules Charlie Sam Reese Parker Jesse Sage Skyler Finley Blake Hayden Lee Ari Sidney Logan Marlowe Mika Jay Blair Frankie Jo Alexi Ren Kit Lou Ash Elliot Eden Chris Shiloh Max Harper Cody'.split(' ')
const surnames='Chen Brooks Patel Green Kim Ahmed Rivera Walker Singh Ali Nguyen Ortiz Scott Liu Reed Torres Grant Park Santos Baker Davis Tran Evans Flores Shah Cruz Reyes Brown Wilson Moore King Hill Lane Harris Mason Lopez Gray Jones Taylor Murphy'.split(' ')
const clockLabel=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
function visit(i){
 const c=cases[i],p=c.pattern,l=c.level,r=patterns[p],e=encounters[p]
 const first=given[(i*17)%given.length]
 const last=surnames[(Math.floor(i/given.length)*7+i*3)%surnames.length]
 const age=c.generated?patient(p,l):({12:'42 years',18:'25 years',25:'34 years',40:'66 years'}[i]||(c.story.match(/(\d+)-(year|month)-old/)||[]).slice(1).join(' ').replace(/(month|year)$/,'$1s'))
 const arrival=(i*67+362)%1330
 const critical=+c.vitals.split(' ')[3].split('/')[0]<90||+c.vitals.split(' ')[2]<90||[11,12,18,22,26,28,44,45,49,51,54,72,77,81,86,89,100,110,111,145,150,151,159,171,172,193].includes(p)
 const pediatric=age.includes('month')||age.includes('week')||parseInt(age)<13
 const route=[40,42,49].includes(i)?'Hospital handoff':critical?'EMS arrival':pediatric?'Pediatric ED':p>=140&&p<150?'Obstetric triage':i%4===1?'EMS arrival':'ED triage'
 const voice=e.voice.replace(/^\*/,'')
 const source=e.voice.startsWith('*')?(pediatric?'Caregiver':'Witness account'):pediatric?'History from family':'Patient history'
 const name=first+' '+last
 const when=clockLabel(arrival)
 return {first,name,age,route,voice,source,when,arrival,e,r,critical}
}
function intake(i){
 const c=cases[i],v=visit(i)
 const line=c.generated?c.story.replace(/^Age [^·]+· /,''):c.story
 return `<div class="identity"><span>${v.route} · ${v.when}</span><strong>${v.name}${v.age?' · '+v.age:''}</strong></div>
 <h2>${c.title}</h2><blockquote>“${v.voice}”<small>${v.source}</small></blockquote><p>${line}</p>`
}
function initialPrompt(i){
 const {e,first}=visit(i)
 return [
  'What would you suspect first from '+e.focus+'?',
  'Before the ED workup, what would you flag in the handoff for '+e.focus+'?',
  'With '+e.focus+', which diagnosis leads your differential before results return?',
  'What is your working diagnosis for '+first+' before you investigate '+e.focus+'?',
  'Which condition could account for '+e.focus+' before the first results are available?'
 ][cases[i].level]
}
function evidencePrompt(i){
 const c=cases[i],{first,e,r,voice}=visit(i)
 if(c.generated&&c.level===1)return ['The crew hears “'+voice+'” What else would fit the scene?','Which observation would you expect to accompany this report? “'+voice+'”','The handoff begins with “'+voice+'” Which further observation fits?'][c.pattern%3]
 const stems=[
  ['What additional history fits '+e.focus+'?','What else would the crew expect to hear about '+e.focus+'?','What would you listen for in the handoff about '+e.focus+'?'],
  ['What result would connect '+e.focus+' to a single diagnosis?','Given '+e.focus+', which result would you predict before opening the chart?','What additional evidence would best account for '+e.focus+'?'],
  ['Which result would help separate '+e.focus+' from a presentation of ','Which finding in the workup for '+e.focus+' would argue for a different process than ','What would support an alternative explanation for '+e.focus+' beyond '],
  ['What result could explain why '+first+' developed '+e.focus+'?','With '+e.focus+', which new observation would most change your confidence in the leading diagnosis?','What objective result would best reconcile the bedside exam with '+e.focus+'?']
 ]
 if(c.generated&&c.level===2)return ['Given that '+lowerStart(r.bedside)+', what would you expect the workup to show?',r.sign+'. Which result would strengthen your leading diagnosis?', 'The team notes that '+lowerStart(r.bedside)+'. Which finding would fit that history?'][c.pattern%3]
 if(c.generated&&c.level===4)return ['Which result would help you reconcile “'+voice+'” with the bedside exam?',r.bedside+'. Which result would best support a single explanation for the presentation?', 'What would you expect to find if the history and exam have the same cause? “'+voice+'”'][c.pattern%3]
 if(c.generated&&c.level===3)return [r.bedside+'. Which result would best explain this presentation if the suspicion of '+lowerStart(c.others[0].dx)+' is wrong?', 'Given the report “'+voice+'” which finding would most strongly favor an alternative to '+lowerStart(c.others[0].dx)+'?', r.sign+'. Which result would most strongly support the leading alternative to '+lowerStart(c.others[0].dx)+'?'][c.pattern%3]
 if(c.level===3)return 'Which result would most narrow the differential for '+e.focus+'?'
 return stems[Math.max(0,c.level-1)][c.pattern%3]
}
function diagnosticPrompt(i){
 const c=cases[i],{first,e,r}=visit(i),f=e.focus
 if(c.level===0)return diagnosticLines[c.pattern]
 if(c.level===3)return ['What diagnosis would you defend on rounds for '+f+'?', 'The working problem is '+f+'. Where does the latest result put your differential?', 'What is the most likely cause of '+f+' in light of the workup?', 'What diagnosis accounts for '+f+' better than '+lowerStart(c.others[0].dx)+'?'][c.pattern%4]
 const dx=[
 ['What would cause '+f+'?','What ties together '+f+' and the new exam findings?','What diagnosis would you explain to '+first+' after evaluating '+f+'?','What best accounts for '+f+' in this patient?'],
 ['Which diagnosis now belongs in the handoff for '+f+'?','What does the ED report suggest was behind '+f+' at the scene?','Which condition best connects the crew’s observations with '+f+'?','What was the likely cause of '+f+' on arrival?'],
 ['How would you account for '+f+' on rounds?','Which diagnosis unifies '+f+' with the workup you just received?','Where does the new evidence point in your differential for '+f+'?','What diagnosis fits both the objective findings and '+f+'?'],
 ['Is '+c.others[0].dx+' still the strongest explanation for '+f+', or does another diagnosis fit better?','What best explains '+f+' when you weigh the new result against '+c.others[0].dx+'?','What should lead your assessment of '+f+' now that you can compare it with '+c.others[0].dx+'?','A colleague raised '+c.others[0].dx+'. What diagnosis now best explains '+f+'?'],
 ['Which diagnosis integrates the workup with '+f+' without requiring a second process?','What would you document as the underlying cause of '+f+' at this stage?','Which diagnosis best reconciles '+f+' with the latest evidence?','What is your leading explanation for '+f+' after reassessing '+first+'?']
 ]
 return dx[c.level][(c.pattern+Math.floor(c.pattern/10))%4]
}
function peersFor(c){
 const p=c.pattern,group=groups[Math.floor(p/10)]
 return [...new Set([...rivals[Math.floor(p/10)].split(' ')[p%10],...'0123456789'].map(Number))].filter(k=>k!==p%10).map(k=>group[k])
}
cases.forEach(c=>c.others=peersFor(c))
function newQuestions(i,hard){
 const c=cases[i],{first,e,r,voice}=visit(i),l=c.level
 const peers=c.others.slice(0,(l>=2?3:2)+Number(hard))
 const options=k=>[r[k],...peers.map(x=>x[k])]
 const qs=[]
 const clinical=e.focus,contrast=peers[0]
 if(l===1)qs.push([evidencePrompt(i),options('sign'),r.sign+'. '+r.bedside+'. These observations belong together in the handoff.',null,'Field handoff'])
 if(l>=2)qs.push([evidencePrompt(i),options('result'),r.bedside+'. '+r.result+'.',null,'Predict the workup'])
 qs.push([diagnosticPrompt(i),options('dx'),r.result+'. '+r.mechanism+'.',null,'Working diagnosis'])
 const mechanism=[
  '“'+voice+'” How would you explain that symptom in terms of what changed in the body?',
  'What could account for the crew’s observation that '+lowerStart(r.bedside)+'?',
  'What process produces this pattern? '+r.result+'.',
  'What mechanism would produce the charted finding “'+r.result+'”?',
  'What physiological process links “'+voice+'” to the workup you just reviewed?'
 ][l]
 const mech=[mechanism,options('mechanism'),r.mechanism+'. This fits '+clinical+'. '+r.result+'.',null,'Explain the finding']
 // A new event is revealed only once the initial clinical decision has been recorded.
 const follow=[
 [e.question,e.options,e.why,e.event,'Reassessment'],
 ['At handoff, the nurse reports a change. '+e.question,e.options,e.why,e.event,'ED handoff'],
 [e.event+' '+e.question,e.options,e.why,null,'Interpret the change'],
 ['The team calls you back about '+clinical+'. '+e.question,e.options,e.why,e.event,'Return to bedside'],
 [e.question+' Weigh the change against the earlier report of '+clinical+'.',e.options,e.why,e.event,'Reassessment']
 ][l]
 const second=['What change would make you revisit '+clinical+' and consider '+contrast.dx+'?',
 'Which later test would favor '+lowerStart(contrast.dx)+' over '+lowerStart(r.dx)+'?',
 'How would the report differ if this were '+lowerStart(contrast.dx)+' instead of '+lowerStart(r.dx)+'?',
 'Which result would tip the balance toward '+lowerStart(contrast.dx)+' rather than '+lowerStart(r.dx)+'?',
 'A colleague favors '+lowerStart(contrast.dx)+' over '+lowerStart(r.dx)+'. Which replacement result would support that opinion?'][l]
 const pivot=[second,[contrast.result,r.result,...peers.slice(1).map(x=>x.result)],contrast.mechanism+'. '+contrast.result+'. The actual finding was different. '+r.result+'.',null,'Reconsider the differential']
 if(l<3)qs.push(follow)
 if(l===3)qs.push(pivot,follow)
 if(l===4)qs.push(mech,pivot,follow)
 if(hard){
 if(l<4)qs.splice(l?2:1,0,mech)
 if(l===1||l===2)qs.splice(qs.length-1,0,pivot)
 if(l>=3){
 const alt=peers[1]
 if(l===4){
 const explanation=alt.mechanism+'. '+alt.result+'.'
 qs.splice(qs.length-1,0,['Review the consultant’s note before signing it. Which claim about '+clinical+' is absent from this patient’s record?',
 [alt.result,r.bedside,r.sign,r.result],explanation+' That is a different clinical pattern from the findings recorded here.',null,'Chart review'])
 }else
 qs.splice(qs.length-1,0,['If the report instead showed “'+alt.result+'”, what would explain it in place of '+lowerStart(r.dx)+'?', [alt.mechanism,r.mechanism,contrast.mechanism,peers[2].mechanism],alt.mechanism+'. You would look for this evidence. '+alt.result+'.',null,'Consult discussion'])
 }
 }
 return qs
}
function lowerStart(s){return /^(Achilles|Bell|Bartholin|Crohn|Kawasaki|Lisfranc|Mallory|Stanford|Stevens|Shiga|Horner|Addison)/.test(s)?s:/^[A-Z][a-z]/.test(s)?s[0].toLowerCase()+s.slice(1):s}
// Tailor the comparison to an actual choice. Do not indicate correctness in Test mode.
function adapt(i,qs,run){
 const c=cases[i],l=c.level,d=l?1:0
 if(!run||run.i!==i)return qs
 const dx=qs[d][1],prior=dx[run.initial],selected=dx[run.a[d]]
 if(prior){
 qs[d][0]='You considered '+prior+'. '+qs[d][0]

 }


 if(c.generated&&l>=1){
 const reason=c.others.find(o=>o.dx===prior)||c.others.find(o=>o.dx===selected)
 const k=qs.findIndex(q=>q[4]==='Reconsider the differential')
 if(reason&&k>=0&&reason!==c.others[0]&&run.a[d]!==undefined){
 const alternatives=[c.others[0],...c.others.filter(o=>o!==reason&&o!==c.others[0])].slice(0,qs[k][1].length-2)
 qs[k]=['You considered '+reason.dx+'. Which piece of evidence would make that diagnosis more persuasive in the workup of '+encounters[c.pattern].focus+'?',
 [reason.result,patterns[c.pattern].result,...alternatives.map(x=>x.result)],reason.mechanism+'. '+reason.result+'. Compare that with the original report. '+c.update,null,'Reconsider the differential']
 }
 }
 return qs
}
function decisionNote(i,qs,k,choice){
 const c=cases[i],d=c.level?1:0
 if(k!==d||choice===0)return ''
 const other=patterns.find(r=>r.dx===qs[d][1][choice])
 if(!other)return ''
 return '<p><b>Why the alternatives differ</b></p><p>'+other.dx+' would fit a different pattern. '+other.result+'.</p><p>In this visit, '+lowerStart(c.update)+'</p>'
}
