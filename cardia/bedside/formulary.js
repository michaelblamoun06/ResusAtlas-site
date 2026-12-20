// Fictional order entry. Amounts and time gates are exercise limits, not prescribing guidance.
// id | name | route | preset amounts | response group | corresponding scenario IDs
const extraDrugs=Object.fromEntries(`
ibu|Ibuprofen|Oral|400 mg,600 mg|NSAID|10 20 43 90 95 99 105 154 165 180 181 182 183 184 186 187 188
nap|Naproxen|Oral|250 mg,500 mg|NSAID|10 20 43 90 95 99 105 154 165 181 182 183 184 186 187 188
ket|Ketorolac|IV|15 mg|NSAID|10 20 60 165 181 182 183 184 186 187 188
morph|Morphine|IV|2 mg,3 mg,4 mg|analgesia|20 21 27 30 31 34 35 38 60 83 152 160 180 181 182 184 185 188 190
fent|Fentanyl|IV|50 mcg|analgesia|20 21 27 30 31 34 35 38 60 83 152 160 180 181 182 184 185 188 190
ond|Ondansetron|IV|4 mg|nausea|10 19 30 31 34 60 71 109 129 147 160 165
pro|Prochlorperazine|IV|5 mg,10 mg|nausea|10 19 34 60 129
reg|Metoclopramide|IV|5 mg,10 mg|nausea|10 19 30 31 34 60 129 147
panto|Pantoprazole|IV|80 mg|acid|120 122
cet|Cetirizine|Oral|5 mg,10 mg|allergy|101 104 105 106
dip|Diphenhydramine|IV|25 mg,50 mg|allergy|101 104 105 106
hyd|Hydrocortisone|IV|100 mg|adrenal|170 172 173 178
mg|Magnesium sulfate|IV infusion|1 g,2 g|magnesium|0 138
glucagon|Glucagon|IM|1 mg|glucose|130 179
cal|Calcium gluconate|IV|1 g,2 g|calcium|133 137
b1|Thiamine|IV|100 mg|vitamin|139 147
nitro|Nitroglycerin|Sublingual|0.3 mg,0.4 mg,0.6 mg|nitrate|6 46
metop|Metoprolol|IV|2.5 mg,5 mg|rate|41 47
atr|Atropine|IV|1 mg|slow|45
amio|Amiodarone|IV infusion|150 mg|rhythm|49
txa|Tranexamic acid|IV infusion|1 g|clot|23 26 28 146
lor|Lorazepam|IV|2 mg,4 mg|seizure|15
lev|Levetiracetam|IV infusion|60 mg/kg (max 4.5 g)|seizure|15
nac|Acetylcysteine|IV infusion|150 mg/kg|antidote|115
fom|Fomepizole|IV infusion|15 mg/kg|antidote|113 114
az|Azithromycin|IV|500 mg|infection|3 5 8 190
doxy|Doxycycline|Oral|100 mg|infection|3 5 50 162
amox|Amoxicillin|Oral|1 g|infection|3
ceph|Cephalexin|Oral|500 mg|infection|50 69
cefaz|Cefazolin|IV|1 g|infection|50 56
clind|Clindamycin|IV|900 mg|infection|54 57 163
metro|Metronidazole|IV|500 mg|infection|30 31 33 36 37 57 123 162 163
pip|Piperacillin–tazobactam|IV infusion|3.375 g,4.5 g|infection|30 31 33 36 37 51 54 61 123
amp|Ampicillin|IV|50 mg/kg|infection|14 51 77 149
`.trim().split('\n').map(line=>{
 const [id,name,route,amounts,kind,ids]=line.split('|')
 return [id,{name,route,doses:amounts.split(','),kind,patterns:ids.split(' ').map(Number)}]
}))
const isBolus=id=>['saline','lr'].includes(id)
const pediatricOptions=(age,options)=>{
 const n=parseInt(age),months=age.includes('week')?n/4:age.includes('month')?n:n*12
 const ids=['amp','gluc']
 options.gluc=['Dextrose 10%','IV',['2 mL/kg']]
 for(const id of ['saline','lr'])options[id]=[options[id][0],'IV',['5 mL/kg','10 mL/kg']]
 if(months<3)return ids
 options.apap=['Acetaminophen','Oral',['15 mg/kg (max 1 g)']]
 options.cef=['Ceftriaxone','IV',['50 mg/kg (max 2 g)']]
 options.ibu=['Ibuprofen','Oral',['10 mg/kg (max 400 mg)']]
 options.ond=['Ondansetron','Oral',['0.15 mg/kg (max 8 mg)']]
 options.epi=['Epinephrine','IM',['0.01 mg/kg (max 0.5 mg)']]
 options.ipra=['Ipratropium','Nebulized',['0.25 mg']]
 options.alb=['Albuterol','Nebulized',['0.15 mg/kg (max 5 mg)']]
 options.nal=['Naloxone','IV',['0.01 mg/kg']]
 ids.push('apap','cef','dex','epi','nal')
 if(months>=6)ids.push('ond','ibu')
 if(months>=24)ids.push('alb','ipra')
 return ids
}
// Earliest simulated interval and maximum administrations in this exercise.
const repeats={alb:[20,3],ipra:[20,3],epi:[5,3],nal:[5,4],nitro:[5,3],metop:[5,3],atr:[5,3],morph:[10,3],gluc:[15,2]}
function administered(g){return !g.held&&!g.label.endsWith('· held')}
function records(a,id){return a.given.filter(g=>g.id===id&&administered(g))}
const fmtDose=n=>String(Math.round(n*1000)/1000)
function fluidCount(a){return a.given.filter(g=>isBolus(g.id)&&administered(g)).reduce((t,g)=>t+parseFloat(g.label.split(' · ')[2]),0)}
function restriction(s,x){
 const given=records(s.chart,x.id)
 if(isBolus(x.id)||!given.length)return ''
 const rule=repeats[x.id]
 if(!rule)return 'Single administration in this exercise'
 if(given.length>=rule[1])return 'Exercise limit reached'
 const wait=given.at(-1).time+rule[0]-5*s.turn
 return wait>0.000001?'Repeat at +'+elapsedLabel(given.at(-1).time+rule[0]):''
}
function ledger(s){
 const a=s.chart,fluid=fluidCount(a),lines=[]
 for(const id of new Set(a.given.map(g=>g.id))){
  const gs=records(a,id),last=gs.at(-1)
  if(!last)continue
  const [name,route,dose]=last.label.split(' · ')
  if(!dose||!/^\d/.test(dose))continue
  const unit=dose.split(' ')[1]
  const total=gs.reduce((sum,g)=>sum+parseFloat(g.label.split(' · ')[2].replace(',','')),0)
  const wait=restriction(s,{id})
  const more=!s.end&&(repeats[id]||isBolus(id))
  lines.push('<div class="lab row"><div><b>'+name+' · '+fmtDose(total)+' '+unit+'</b><br><small>'+gs.length+' × administered · Last '+dose+' at +'+elapsedLabel(last.time)+(more&&wait?' · '+wait:'')+'</small></div>'+(more&&!wait?'<button onclick="reviewDose(\''+id+'\')">Repeat or adjust</button>':'')+'</div>')
 }
 if(!lines.length)return ''
 return '<details class="note doses" open><summary>Given so far'+(fluid?' · '+fluid+' '+(a.given.find(g=>isBolus(g.id)).label.includes('mL/kg')?'mL/kg':'mL')+' total crystalloid':'')+'</summary>'+lines.join('')+'</details>'
}
function reviewDose(id){
 const {i,sim:s}=state.run,group=isBolus(id)?1:0
 s.tab=2
 orderPick(group,orderList(i,group).findIndex(x=>x.id===id))
}
function filterOrders(input){
 const q=input.value.trim().toLowerCase()
 for(const b of input.parentElement.querySelectorAll('button'))b.hidden=!b.textContent.toLowerCase().includes(q)
}
function drugResponse(x,p,a,prior,later,notes){
 const {id,k}=x,d=extraDrugs[id],kind=d.kind
 const [pulse,breaths,oxygen,blood]=prior,pressure=parseInt(blood)
 const hold=msg=>{notes.push('Order held · '+msg);return {}}
 if(!d.patterns.includes(p))return hold('No matching indication modeled for this patient. No dose given.')
 if(x.route==='Oral'&&(pressure<90||breaths<10||[71,109].includes(p)))return hold('Oral route requires reassessment.')
 if(kind==='NSAID'&&['ibu','nap','ket','asa'].some(j=>records(a,j).some(g=>g!==a.given.at(-1))))return hold('Prior anti-inflammatory or aspirin exposure flagged.')
 if(kind==='analgesia'){
  if(pressure<95||breaths<13||parseInt(oxygen)<94||records(a,id==='morph'?'fent':'morph').length)return hold('Respiration, perfusion or prior opioid exposure requires review.')
  a.relief+=k+1
  a.slow=(a.slow||0)+1+k
  a.volume-=2+k
  notes.push('Pain eases. Breathing slows after analgesia. Review cumulative sedation before another dose.')
 }else if(kind==='rate'||kind==='nitrate'){
  if(pressure<105||pulse<65||kind==='rate'&&pulse<105)return hold('Current pressure or pulse limits further treatment in this exercise.')
  a.volume-=kind==='rate'?4+k*3:6+k*3
  if(kind==='rate')a.pulse-=10+8*k
  else a.relief++
  notes.push(kind==='rate'?'Ventricular rate slows. Check pressure before repeating.':'Pressure falls and discomfort eases. Review perfusion before repeating.')
 }else if(kind==='slow'){
  if(pulse>=55)return hold('Rate has recovered.')
  a.pulse+=3
  notes.push('Minimal rate response. High-grade block persists.')
 }else if(kind==='rhythm'){
  if(pressure<90)return hold('Unstable rhythm needs immediate team review.')
  later(2,'Infusion completed. Rhythm still needs reassessment.','rhythm')
  notes.push('Infusion started. No immediate conversion.')
 }else if(kind==='magnesium'){
  later(3,p===0?'Air movement improves slightly after adjunct therapy.':'Magnesium replaced. Recheck rhythm and levels.',p===0?'airway':'review')
  notes.push('Infusion started. Monitor perfusion.')
 }else if(kind==='adrenal'){
  later(3,'Pressure begins to recover with steroid coverage.','pressure')
  notes.push('Steroid started. Shock still requires supportive care.')
 }else if(kind==='glucose'){
  later(2,'Attention improves. Glucose needs rechecking.','glycemia')
  notes.push('Waiting for a metabolic response.')
 }else if(kind==='calcium'){
  notes.push(p===133?'ECG changes lessen. Potassium remains elevated.':'Spasms lessen. Recheck calcium.')
 }else if(kind==='seizure'){
  if(!a.convulsing)return hold('No ongoing convulsions at this assessment.')
  if(id==='lev'&&!records(a,'lor').length)return hold('Review first-line seizure management with the team.')
  a.slow=(a.slow||0)+(id==='lor'?k+1:0)
  if(id==='lor'&&!k)notes.push('Jerking slows but continues. Breathing is slower.')
  else{a.seizureControlled=true;a.convulsing=false;notes.push('Convulsions stop. Reassess breathing and consciousness.')}
 }else if(['nausea','NSAID','allergy'].includes(kind)){
  const text=kind==='allergy'?'Itching eases, with no change to airway status.':kind==='NSAID'?'Pain eases on repeat assessment.':'Nausea improves on reassessment.'
  later(x.route==='Oral'?4:2,text,'pain')
  notes.push('No immediate relief. Check symptoms again after onset.')
 }else{
  notes.push(({infection:'Antibiotic started. Source control and coverage still require review.',clot:'Antifibrinolytic infusion started. Blood loss continues pending source control.',antidote:'Antidote started. Existing organ injury still requires monitoring.',vitamin:'Vitamin replacement recorded. No immediate hemodynamic change.',acid:'Acid suppression started. Reassess for ongoing hemorrhage.'})[kind])
 }
 return {partial:!['NSAID','analgesia','nausea','allergy','vitamin'].includes(kind)}
}
