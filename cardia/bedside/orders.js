// Single procedures and referrals available within each clinical topic.
// @ references an order elsewhere in the formulary. A referral never performs a procedure.
const focusOrders=`
@alb|Call pulmonary embolism response team|Pleural aspiration|@cef|Thoracentesis|@alb|Stop transfusion|Bronchoscopic extraction|Airway clearance physiotherapy|Initiate lung-protective ventilation
@apap|Activate stroke team|Call neurovascular surgery|Activate stroke team|@cef|Place in recovery position when safe|Protect exposed cornea|Request urgent plasma exchange|Initiate ventilatory support|Canalith repositioning
Ankle splint|Initiate ventilatory support|Call neurosurgery|Activate trauma surgery|@fluid|Call neurosurgery|Tube thoracostomy|@oxygen|Apply pelvic binder|Continuous telemetry
Call general surgery|Call general surgery|Call vascular surgery|Request urgent biliary drainage|@fluid|Nasogastric decompression|Call general surgery|@apap|Call general surgery|Request endoscopic detorsion
Supine positioning|Request rhythm specialist assessment|Call valve surgery|Call cardiology|Emergency pericardial drainage|Transcutaneous pacing|Activate cath lab|Request rhythm specialist assessment|Call valve team|Activate ventricular arrhythmia response
Mark skin margins|@cef|@cef|Call spine surgery|Request emergency debridement|Collect blood cultures|Joint drainage|Drain peritonsillar collection|Call ophthalmology|Contact isolation
@apap|Request emergency urinary drainage|Bladder catheterization|@fluid|Review nephrotoxic exposures|Stop suspected drug|Call nephrology|Call nephrology|Call vascular surgery|Collect urine culture
@dex|Request image-guided enema reduction|Call pediatric cardiac ICU|Call pediatric nephrology|Nasal suction|Call pediatric surgery|Request pediatric immunoglobulin therapy|Activate expert airway team|Observe neurologic recovery|Call pediatric surgery
Active external cooling|Rapid immersion cooling|Active rewarming|Controlled limb rewarming|Assisted descent|Assisted descent|Assisted descent|Request hyperbaric transfer|Initiate ventilatory support|Continuous telemetry
Corneal protection|Call emergency ophthalmology|Call retinal surgery|Activate stroke team|Call retinal service|Call emergency ophthalmology|Collect corneal scraping|Call neuro-ophthalmology|Call retinal service|Call emergency ophthalmology
@epi|Remove suspected trigger|Stop ACE inhibitor|Request C1 inhibitor replacement|Wash exposed skin|Apply cold compress|Stop suspected drug|Stop suspected drug|Stop suspected drug|@fluid
@oxygen|@nal|Request toxicology assessment|Request fomepizole|Request fomepizole|Request N-acetylcysteine|Bladder catheterization|Stop serotonergic agent|Remove contaminated clothing with PPE|Hold lithium
Activate hemorrhage team|Request endoscopic banding|Request endoscopic hemostasis|Call thoracic surgery|Endoscopic bolus removal|Call interventional radiology|@fluid|Call gastroenterology|Call gastroenterology|@fluid
@gluc|@fluid|@fluid|Activate emergency potassium protocol|Continuous telemetry|Serial neurologic checks|@fluid|Continuous telemetry|Continuous telemetry|Pause nutrition escalation
Call emergency obstetrics|Call emergency obstetrics|Activate obstetric hemorrhage team|Activate obstetric hemorrhage team|Request emergency delivery|Request emergency laparotomy|Uterine massage|@fluid|Initiate fetal monitoring|Call emergency obstetrics
Call cardiac surgery|Call vascular surgery|Call vascular surgery|Request anticoagulation assessment|Apply warm compress|Activate stroke team|Call emergency ophthalmology|Call vascular surgery|Elevate head of bed|Call vascular surgery
Request operative detorsion|Serial abdominal exams|@cef|Request abscess drainage|Drain vulvar abscess|@apap|Call gynecology|Remove retained material|Call gynecology|@apap
Request emergency hydrocortisone|Activate endocrinology response|Initiate ventilatory support|Call neurosurgery|Strict fluid balance monitoring|Serial sodium checks|Call intensive care|@fluid|Request emergency hydrocortisone|@gluc
Request emergency fasciotomy|Supervised shoulder reduction|Supervised shoulder reduction|Immobilize wrist|Forearm splint|Call orthopedics|Plantar flexion splint|Knee extension immobilizer|Non-weight-bearing foot splint|Call spine surgery
@oxygen|Call hematology|Request emergency plasma exchange|Call hematology|Request factor replacement|Local compression|Stop transfusion|Withdraw oxidant exposure|Call hematology|Call hematology
`.trim().split(/[|\n]/)
const sharedOrders={
 oxygen:['Supplemental oxygen','Inhaled',['Low flow','High concentration']],
 bag:['Assist ventilation','Bag-mask',['Start']],
 line:['Peripheral IV access','Vascular access',['Place']],
 tele:['Cardiac monitoring','Continuous ECG',['Start']],
 saline:['0.9% sodium chloride','IV',['250 mL','500 mL','100 mL']],
 lr:['Lactated Ringer’s','IV',['250 mL','500 mL','100 mL']],
 apap:['Acetaminophen','Oral',['500 mg','1,000 mg']],
 alb:['Albuterol','Nebulized',['2.5 mg','5 mg']],
 ipra:['Ipratropium','Nebulized',['0.5 mg']],
 pred:['Prednisone','Oral',['40 mg','60 mg']],
 epi:['Epinephrine','IM',['0.3 mg','0.5 mg','0.4 mg']],
 nal:['Naloxone','IV',['0.4 mg','2 mg','1 mg']],
 gluc:['Dextrose','IV',['25 g']],
 cef:['Ceftriaxone','IV',['1 g','2 g']],
 asa:['Aspirin','Oral',['162 mg','325 mg']],
 lasix:['Furosemide','IV',['20 mg','40 mg']],
 dex:['Dexamethasone','Oral',['0.15 mg/kg','0.6 mg/kg']]
}
function orderList(i,group){
 const p=cases[i].pattern,age=visit(i).age,child=!age.includes('year')||parseInt(age)<18
 const options={...sharedOrders}
 for(const [id,d] of Object.entries(extraDrugs))options[id]=[d.name,d.route,d.doses]
 const meds=child?pediatricOptions(age,options):['apap','alb','asa','cef','gluc','epi','lasix','ipra','nal','pred',...Object.keys(extraDrugs).filter(id=>id!=='amp')]
 const ids=[meds,['saline','lr'],['oxygen','bag','line','tele'],[]][group]
 if(group===3){
  const base=p-p%10
  for(const name of new Set(focusOrders.slice(base,base+10))){
   if(name.startsWith('@'))continue
   const id='p'+focusOrders.indexOf(name)
   options[id]=[name,/^(Call |Activate |Request )/.test(name)?'Consult':'Procedure',['Select']]
   ids.push(id)
  }
 }
 return ids.map(id=>({id,name:options[id][0],route:options[id][1],doses:options[id][2]})).sort((a,b)=>a.name.localeCompare(b.name))
}
function initChart(s){
 if(s.chart)return
 s.chart={given:[],risk:0,oxygen:0,air:0,volume:0,pulse:0,relief:0,group:0,selected:null,goal:false}
 s.stage=0
}
function readings(i,s){
 const [hr,rr,sat,bp,dbp]=cases[i].vitals.split(/[ /]/).map(Number)
 if(!s.chart)return [hr,rr,sat+'%',bp+'/'+dbp]
 const p=cases[i].pattern,a=s.chart
 const respiratory=p<10||[17,18,21,26,27,70,74,77,85,88,100,102,103,111,118,190].includes(p)
 const shock=bp<90||[1,23,26,28,33,42,44,45,51,54,61,72,100,109,120,121,125,140,142,145,146,170,196].includes(p)
 const stress=a.risk
 const perf=(a.pumpPressure||0)+(shock?-6*stress:0)+a.volume
 const breathing=(respiratory?stress:0)-a.air
 const rate=hr+(a.pumpPulse||0)+(hr<55?-5:5)*stress+a.pulse-(hr>90?Math.min(10,a.relief*3):0)
 const cap=(x,min,max)=>Math.max(min,Math.min(max,Math.round(x)))
 return [cap(rate,24,220),cap(rr+(rr<10?-2:2)*breathing-(a.slow||0),3,65),cap(sat-3*breathing+a.oxygen-(a.slow||0),50,100)+'%',cap(bp+perf,45,250)+'/'+cap(dbp+perf/2,20,160)]
}
function orderPanel(i,s){
 const a=s.chart,items=orderList(i,a.group)
 const tabs=['Medications','IV fluids','Support','Procedures & consults']
 const item=items.find(x=>x.id===a.selected)
 const locked=x=>!!restriction(s,x)
 const last=item&&records(a,item.id).at(-1)
 const action=(text,fn,style='',disabled=false)=>'<button class="'+style+'" onclick="'+fn+'" '+(disabled?'disabled':'')+'>'+text+'</button>'
 return '<h3>Individual orders</h3><div class="orders">'+tabs.map((label,j)=>action(label,'orderPick('+j+')',j===a.group?'primary':'')).join('')+'</div>'+
 '<p><small>The clock runs while you place orders. Repeat windows and dose options are specific to this exercise.</small></p>'+
 (item?'<div class=note><b>'+item.name+' · '+item.route+'</b>'+(last?'<p>Last given at +'+elapsedLabel(last.time)+' · '+last.label.split(' · ')[2]+'</p>':'')+(a.group<2?doseForm(item,a.group,last):'<div class=orders>'+item.doses.map((d,k)=>action((item.route==='Consult'?'Request now':item.route==='Procedure'?'Perform now':d),'orderGive('+k+')','primary')).join('')+action('Cancel','orderPick('+a.group+')')+'</div>')+'</div>':
 '<div class="orders medList">'+(a.group===0?'<input aria-label="Search medications" placeholder="Search '+items.length+' medications" type=search oninput="filterOrders(this)">':'')+items.map((x,k)=>action((records(a,x.id).length?'✓ ':'')+x.name+(a.group===0?' · '+x.route:'')+(locked(x)?' · '+restriction(s,x):''),'orderPick('+a.group+','+k+')','',locked(x))).join('')+'</div>')+
 (a.given.length?'<h3>Orders placed</h3>'+a.given.map(g=>'<div class=lab>+'+elapsedLabel(g.time)+' · '+g.label+'</div>').join(''):'')
}
function orderPick(group,k){
 const {i,sim:s}=state.run
 s.chart.group=group
 s.chart.selected=orderList(i,group)[k]?.id||null
 drawSim(i,s,true)
 document.querySelector('.sim .tabs').scrollIntoView?.({block:'start'})
}
function orderGive(k){
 const {i,sim:s}=state.run,a=s.chart
 const x=orderList(i,a.group).find(x=>x.id===a.selected)
 if(!x||!x.doses[k]||s.end)return
 a.selected=null
 advance(s,i,{...x,k})
 drawSim(i,s,true)
 document.querySelector('.sim .tabs').scrollIntoView?.({block:'start'})
}
function advance(s,i,x,tick){
 if(s.end)return
 initChart(s)
 const a=s.chart,c=cases[i],p=c.pattern,r=plans[p],target=focusOrders[p]
 const [hr,rr,sat,bp]=c.vitals.split(/[ /]/).map(Number)
 const urgent=r.urgent||bp<90,has=(...ids)=>a.given.some(g=>ids.includes(g.id))
 const fluid=x&&['lr','saline'].includes(x.id)
 if(x&&restriction(s,x))return
 const prior=readings(i,s)
 const notes=[]
 let label='Reassessment',benefit=false,partial=false
 const boundary=!!tick?.boundary
 if(x){
  const {id,k,name,route,doses}=x
  const dose=x.entered||doses[k],amount=parseFloat(dose.replace(',',''))
  const strength=x.strength??(k===2&&['nal','epi'].includes(id)?1.5:k+1)
  label=name+' · '+route+(dose==='Select'?'':' · '+dose)
  const g={id,k,strength,label,time:5*s.turn}
  a.given.push(g)
  const match=target===name||target==='@'+id||fluid&&target==='@fluid'
  const later=(turns,msg,effect)=>Object.assign(g,{due:s.turn+turns,msg,effect})
  if(x.small){notes.push('Order held · Below the amount modeled for this exercise. No dose given.')}else if(extraDrugs[id]){
   const result=drugResponse(x,p,a,prior,later,notes)
   partial=!!result.partial
  }else if(id==='line')notes.push('IV access established. No fluid or drug has been given through this line.')
  else if(id==='tele')notes.push('Continuous tracing started. Current pulse '+prior[0]+'/min. Monitoring alone does not change the rhythm.')
  else if(id==='oxygen'){
   if(p===110){
    notes.push('The pulse oximeter is unreliable in this exposure. '+(k?'High concentration oxygen started.':'Exposure still requires targeted care.'))
    benefit=!!k
   }else if(parseInt(prior[2])<95){
    a.oxygen+=3*strength
    notes.push('Oxygenation improves with support. Recheck breathing effort separately.')
    partial=true
    benefit=match
   }else{
    notes.push('Little change in saturation. Check whether ongoing oxygen is needed.')
    partial=match
   }
  }else if(id==='bag'){
   if(rr<10||[9,17,18,21,77,88,111,118,172].includes(p)){
    a.air+=3
    notes.push('Assisted breaths improve ventilation while support continues. The cause still needs assessment.')
    partial=true
   }else notes.push('The airway team holds assisted ventilation pending assessment of spontaneous breathing.')
  }else if(fluid){
   const kg=dose.includes('/kg'),total=fluidCount(a),unit=kg?' mL/kg':' mL'
   const load=amount/(kg?10:250),priorLoad=(total-amount)/(kg?10:250)
   const excess=total>(kg?30:1500)
   if([6,9,42,67,72,85,175].includes(p)||excess){
    a.air-=Math.min(2,load)
    a.goal=false
    a.overload=true
    notes.push('New crackles and increased work of breathing after the bolus. Review cumulative intake.')
   }else if(match||[23,24,26,28,33,51,61,75,80,81,100,109,120,121,125,129,131,132,136,140,142,145,146,147,170,178].includes(p)){
    const gain=Math.max(0,Math.round(load*5*(1-priorLoad/4)))
    a.volume+=gain
    if(gain)a.relief++
    notes.push((gain>=5?'Peripheral perfusion improves.':gain?'Only a small pressure response.':'No further pressure response.')+' Reassess for ongoing losses.')
    partial=!!gain
    benefit=match&&partial
   }else notes.push('No clear perfusion response.')
   notes.push('Crystalloid total '+total+unit+'.')
  }else if(id==='alb'){
   a.pulse+=strength*4
   if([0,5].includes(p)){
    const gain=Math.max(0,Math.min(strength,Math.ceil((prior[1]-16)/2)))
    a.air+=gain
    notes.push(gain?'Wheeze decreases. Air entry improves with a pulse rise.':'Minimal further airway response. Pulse rises again.')
    benefit=true
   }else notes.push('Pulse rises without a clear change in airflow.')
  }else if(id==='ipra'){
   if([0,5].includes(p)){a.air++;partial=true;notes.push('Less bronchospasm. Some obstruction persists.')}
   else notes.push('No clear bronchodilator response.')
  }else if(id==='epi'){
   if(p===100&&!(records(a,id).length>1&&parseInt(prior[3])>=100&&parseInt(prior[2])>=95)){
    a.air+=Math.min(strength,Math.max(0,(prior[1]-16)/2))
    a.volume+=Math.min(strength*8,Math.max(0,110-parseInt(prior[3])))
    a.pulse+=strength*4
    benefit=true
    notes.push('Voice strengthens and perfusion improves. Monitor for recurrent swelling.')
   }else notes.push('Indication unclear. The team holds epinephrine for immediate review.')
  }else if(id==='nal'){
   if(p===111&&prior[1]<14){
    g.vent=Math.min(2+strength,Math.max(0,(16-prior[1])/2))
    g.totalVent=g.vent+(records(a,'nal').at(-2)?.due>=s.turn?(records(a,'nal').at(-2).totalVent||0):0)
    a.air+=g.vent
    a.pulse+=10*strength
    benefit=true
    notes.push(!g.vent?'No further respiratory improvement. Agitation increases.':k>0?'Breathing improves with agitation.':'Breathing deepens. The patient remains drowsy.')
    later(3,'Sedation returns as the simulated reversal wanes. Reassess ventilation.','sedation')
   }else notes.push('No opioid reversal response observed.')
  }else if(id==='gluc'){
   if([130,170,179].includes(p)&&(!records(a,id).slice(0,-1).length||p===179&&!a.goal)){
    a.relief+=2
    notes.push('Attention improves after glucose. Repeat glucose monitoring is needed.')
    benefit=match
    partial=true
    if(p===179)later(3,'Confusion recurs with recurrent hypoglycemia.','recur')
   }else notes.push('Dextrose held pending evidence of hypoglycemia.')
  }else if(id==='lasix'){
   if([6,67].includes(p)){
    notes.push('No immediate diuresis. Follow urine output.')
    later(2,k>0?'Brisk urine output. Recheck volume status.':'Urine output begins to increase.','diuresis')
   }else notes.push('Diuretic held for volume status review.')
  }else if(id==='cef'){
   if([3,14,30,31,33,36,51,52,56,57,58,61,149,162,163].includes(p)){
    notes.push('Antibiotic started. No immediate vital sign change. Review coverage, dose and source control.')
    partial=true
    later(3,'Antibiotic exposure recorded. Infection and perfusion still require independent assessment.','abx')
   }else notes.push('Antibiotic held for indication and coverage review.')
  }else if(id==='asa'){
   if(p===46){notes.push('Antiplatelet therapy recorded. Ischemic symptoms persist.');partial=true}
   else notes.push('Aspirin held while indication and bleeding risk are reviewed.')
  }else if(id==='apap'||id==='pred'||id==='dex'){
   if((id==='dex'&&p!==70)||[7,18,35,77,100,102,103,111,115,124,130,172].includes(p)||rr<10||bp<85){
    notes.push('Oral dose held for indication, swallowing or stability review.')
   }else if(id==='apap'){
    notes.push('Analgesia given. No immediate change in pain.')
    later(3,'The patient reports '+(k>0?'less pain':'slight relief')+'. Underlying findings remain.','pain')
   }else{
    notes.push('Steroid given. No immediate rescue effect is expected.')
    if([0,5,70].includes(p))later(5,'Later review in compressed time shows less airway inflammation.','steroid')
   }
  }else if(!match){
   notes.push(route==='Consult'?'Consultant requests more information. The presenting problem persists.':'Procedure deferred after team review. No procedural effect.')
  }else if(route==='Consult'){
   notes.push('Request acknowledged. Transfer of care is pending. Current physiology is unchanged.')
   a.referred=true
  }else{
   const respiratory=[2,4,7,9,18,21,26,74,88,172].includes(p)
   if(respiratory)a.air+=2
   if(p===44)a.volume+=14
   if(p===45)a.pulse+=Math.max(0,64-hr)
   const comfort=[19,20,35,40,56,57,62,90,105,154,164,167,181,182,183,184,186,187,188].includes(p)
   if(comfort)a.relief+=2
   benefit=respiratory||comfort||[44,45,80,81,82,83,84,85,86,146].includes(p)
   a.procedure=true
   const effects={4:'Less breathlessness following drainage',21:'Ventilation assisted. Chest pain persists',26:'Blood drains from the chest. Recheck perfusion',74:'Fewer nasal secretions',85:'Lower altitude reached. Reassess oxygenation',86:'Descent underway. Recheck mental status',172:'Ventilation supported. Endocrine crisis persists',6:'Transfusion stopped. Pulmonary congestion persists',102:'Drug stopped. Airway swelling persists',196:'Transfusion stopped. Hemolysis may continue',50:'Skin borders documented for comparison',51:'Treatment started'}
   notes.push((effects[p]||(benefit?r.response:'Action completed. No immediate reversal of the underlying illness'))+'.')
  }
  if(notes.some(n=>/held|holds |deferred/.test(n))){g.held=true;g.label+=' · held'}
  label=g.label
 }
 for(const g of a.given){
  if(!tick||Math.round(g.due*300)!==clockSeconds(s))continue
  if(g.effect==='sedation'&&records(a,'nal').at(-1)!==g){a.pulse-=10*(g.strength??(g.k===2?1.5:g.k+1));continue}
  if(g.effect==='recur'&&records(a,'gluc').at(-1)!==g)continue
  notes.push(g.msg)
  if(g.effect==='pressure')a.volume+=6
  if(g.effect==='airway')a.air++
  if(g.effect==='glycemia')a.relief+=2
  if(g.effect==='rhythm')a.pulse-=8
  if(g.effect==='pain')a.relief+=1+g.k
  if(g.effect==='diuresis'){a.overload=false;a.air+=1+g.k;a.volume-=3*(1+g.k)}
  if(g.effect==='steroid'){a.air++;if(p===70)a.goal=true}
  if(['recur','sedation'].includes(g.effect)){
   if(g.effect==='sedation'){a.air-=g.totalVent??g.vent??(2+g.k);a.pulse-=10*(g.strength??(g.k===2?1.5:g.k+1))}
   a.goal=false
  }
 }
 if(boundary&&p===15&&s.turn===2&&!a.seizureControlled){a.convulsing=true;notes.push('New event · sustained convulsions recur without recovery of consciousness.')}
 if(boundary&&a.convulsing&&s.turn>2)a.risk++
 if(tick?.support)partial=true
 if(benefit)a.goal=true
 if(a.goal&&(boundary||benefit))a.risk=Math.max(0,a.risk-1)
 else if(boundary&&urgent&&!partial&&!a.referred)a.risk++
 if(a.convulsing&&!notes.length)notes.push('Convulsions continue. Reassess the airway and circulation.')
 if(!notes.length)notes.push(a.goal?'Response persists on reassessment.':a.referred?'Receiving team is preparing for handoff.':'No new response. Reassess the presenting problem.')
 s.stage=Number(a.goal)
 s.delay=a.risk
 if(a.risk>=(state.diff?4:6))s.end='Deterioration · rescue team takes over'
 else if(s.turn>=24)s.end='Time limit · team review'
 s.log.unshift([5*s.turn,label,notes.join(' '),readings(i,s)])
}
function finishVisit(){
 const {sim:s}=state.run
 s.end=s.chart.overload?'Handoff · poor fluid tolerance':s.chart.referred?'Handoff requested':s.chart.risk?'Handoff · unresolved instability':s.chart.goal?'Handoff · response observed':'Handoff · further assessment needed'
 render()
}
