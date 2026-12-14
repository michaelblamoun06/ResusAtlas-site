// Educational model only. Bounds define the supported input domain, not clinical limits.
function readQuantity(value,max){
 const raw=String(value).trim()
 if(!/^(?:\d+|\d*\.\d{1,3})$/.test(raw))return null
 const n=Number(raw)
 return n>0&&n<=max?n:null
}
function doseSpec(item){
 const values=item.doses.map(d=>parseFloat(d.replaceAll(',',''))).sort((a,b)=>a-b)
 return {unit:item.doses[0].split(' ')[1],low:values[0],high:values.at(-1)}
}
function manualOrder(item,value){
 const {unit,low,high}=doseSpec(item),n=readQuantity(value,high)
 if(n===null)return null
 const span=high-low
 const k=n<low?n/low-1:span?(n-low)/span*(item.id==='morph'||item.id==='nitro'?2:1):n/low-1
 return {...item,k,entered:n+' '+unit,strength:k+1,small:!isBolus(item.id)&&n<low*.5}
}
function doseForm(item,group,last){
 const {unit,low,high}=doseSpec(item)
 const what=group?'Volume':'Dose'
 return '<form class=rxform onsubmit="submitAmount(event)"><label>'+what+' ('+unit+')<input name=amount type=text inputmode=decimal autocomplete=off required placeholder="Enter '+what.toLowerCase()+'"></label><button class=primary>Give '+(group?'fluid':'medication')+'</button><button type=button onclick="orderPick('+group+')">Cancel</button><small>Simulation input '+(group?'up to ':fmtDose(low/2)+' to ')+high+' '+unit+'. Up to three decimal places. This limit is not a dosing recommendation.</small><p role=alert></p></form>'
}
function submitAmount(e){
 e.preventDefault()
 const form=e.currentTarget,{i,sim:s}=state.run,a=s.chart
 const item=orderList(i,a.group).find(x=>x.id===a.selected)
 if(!item||s.end)return
 const x=manualOrder(item,form.elements.amount.value)
 if(!x||restriction(s,item)){
  form.querySelector('[role=alert]').textContent=restriction(s,item)||'Enter a positive number within the simulation range. Use a decimal point and no units.'
  return
 }
 a.selected=null
 advance(s,i,x)
 drawSim(i,s,true)

}
function pumpLibrary(i){
 const age=visit(i).age,child=!age.includes('year')||parseInt(age)<18
 // Name, rate unit, simulator ceiling, pressure and pulse response coefficients at full scale.
 return child?{
  norepi:['Norepinephrine','mcg/kg/min',0.5,30,-4],
  adrenaline:['Epinephrine','mcg/kg/min',0.5,26,24]
 }:{
  norepi:['Norepinephrine','mcg/min',30,40,-5],
  adrenaline:['Epinephrine','mcg/min',10,34,25],
  dob:['Dobutamine','mcg/kg/min',10,10,18],
  nic:['Nicardipine','mg/h',15,-38,10],
  ntg:['Nitroglycerin','mcg/min',100,-32,9],
  esm:['Esmolol','mcg/kg/min',200,-18,-46]
 }
}
function pumpCommand(i,s,id,op,value){
 const lib=pumpLibrary(i),spec=lib[id]
 if(s.end||!spec)return false
 const pumps=s.chart.pumps??={},prev=pumps[id],status=prev?.status||'Stopped'
 const ops={Stopped:['Start'],Running:['Titrate','Pause','Stop'],Paused:['Resume','Stop']}
 if(!ops[status].includes(op))return false
 const rate=op==='Start'||op==='Titrate'?readQuantity(value,spec[2]):prev.rate
 if(!rate||op==='Titrate'&&prev.rate===rate)return false
 const next=op==='Pause'?'Paused':op==='Stop'?'Stopped':'Running'
 pumps[id]={rate,status:next,total:prev?.total||0,effect:prev?.effect||0}
 const change=op==='Titrate'?prev.rate+' → '+rate:rate
 s.log.unshift([s.turn*5,op+' · '+spec[0]+' IV · '+change+' '+spec[1],next+'. Delivery follows the simulation clock.',readings(i,s)])
 return true
}
function tickPumps(i,s,notes,seconds){
 const a=s.chart,lib=pumpLibrary(i),p=cases[i].pattern
 let pressure=0,pulse=0,running=false
 for(const [id,pump] of Object.entries(a.pumps||{})){
  const [name,unit,limit,bp,hr]=lib[id]
  const on=pump.status==='Running',rate=on?pump.rate:0
  const delivered=rate*seconds/(unit.endsWith('/h')?3600:60)
  pump.total+=delivered
  pump.effect+=(1-Math.exp(-seconds/12))*(rate/limit-pump.effect)
  if(pump.effect<.00001)pump.effect=0
  const sensitivity=([23,26,28,120,121,125,146].includes(p)&&bp>0) ? 0.45 : 1
  pressure+=bp*pump.effect*sensitivity
  pulse+=hr*pump.effect
  if(on){
   running=true
   notes.push(name+' · '+fmtDose(delivered)+' '+unit.replace(/\/(min|h)$/,'')+' delivered this interval.')
  }
 }
 a.pumpPressure=pressure
 a.pumpPulse=pulse
 if(!running&&Math.abs(pressure)<1&&Math.abs(pulse)<1)return false
 const [h,,,b]=readings(i,s),sys=parseInt(b)
 if(sys<80||sys>180||h<45||h>150)notes.push('Markedly abnormal vital signs. Reassess the patient and active pumps.')
 return running&&((pressure>3&&sys>=85&&sys<160)||(pressure< -3&&sys>=95&&sys<180&&parseInt(cases[i].vitals.split(' ')[3])>150)||(pulse< -8&&h>60&&sys>=95&&[41,47].includes(p)))
}
function adjustPump(e,id,op){
 e.preventDefault()
 const form=e.currentTarget,{i,sim:s}=state.run
 if(!pumpCommand(i,s,id,op,form.elements.rate?.value)){
  form.querySelector('[role=alert]').textContent='Enter a different positive rate within the displayed range, with up to three decimal places.'
  return
 }
 drawSim(i,s,true)

}
function pumpPanel(i,s){
 const a=s.chart,lib=pumpLibrary(i),pumps=a.pumps||{}
 const row=(id)=>{
  const [name,unit,max]=lib[id],pump=pumps[id],status=pump?.status||'Stopped',active=status==='Running'
  const btn=op=>'<button type=button onclick="adjustPumpFromButton(event,\''+id+'\',\''+op+'\')">'+op+'</button>'
  return '<section class="note pump"><div class=row><b>'+name+' · IV</b><strong>'+status+(active?' · '+pump.rate+' '+unit:'')+'</strong></div>'+
   (pump?'<small><span id="total-'+id+'">'+fmtDose(pump.total)+'</span> '+unit.replace(/\/(min|h)$/,'')+' delivered'+(status==='Paused'?' · Paused at '+pump.rate+' '+unit:'')+'</small>':'')+
   (s.end?'':'<form class=rxform onsubmit="adjustPump(event,\''+id+'\',\''+(active?'Titrate':'Start')+'\')">'+
   (status==='Paused'?btn('Resume'):'<label>'+name+' rate ('+unit+')<input autocomplete=off required name=rate inputmode=decimal placeholder="Enter rate" value="'+(active?pump.rate:'')+'"></label><button class=primary>'+(active?'Titrate':'Start')+'</button>')+
   (active?btn('Pause'):'')+(status!=='Stopped'?btn('Stop'):'')+
   '<small>Simulation limit '+max+' '+unit+'</small><p role=alert></p></form>')+'</section>'
 }
 const current=Object.keys(pumps)
 const choosing=s.tab===4&&!s.end
 if(!current.length&&!choosing)return ''
 return '<div class=pumps><h3>IV drips</h3><small>Running pumps deliver continuously while the clock runs. Effects fade after stopping. Rates are simulation inputs only.</small>'+
 current.map(row).join('')+(choosing?Object.keys(lib).filter(id=>!pumps[id]).map(row).join(''):'')+'</div>'
}
function adjustPumpFromButton(e,id,op){
 const {i,sim:s}=state.run
 if(pumpCommand(i,s,id,op)){
  drawSim(i,s,true)

 }
}

function infusionTrend(i,s){
 if(!Object.keys(s.chart.pumps||{}).length)return ''
 const samples=new Map([[0,readings(i,{})],...(s.history||[])])
 for(const [time,,,obs] of [...s.log].reverse())samples.set(time,obs)
 return '<div class="note pumpTrend"><small>Recent observations · min:sec</small><table><thead><tr><th>Time</th><th>Pulse</th><th>BP</th><th>MAP</th></tr></thead><tbody>'+[...samples].sort((a,b)=>a[0]-b[0]).slice(-4).map(([t,obs])=>{
  const [sys,dia]=obs[3].split('/').map(Number)
  return '<tr><td>+'+elapsedLabel(t)+'</td><td>'+obs[0]+'</td><td>'+obs[3]+'</td><td>'+Math.round((sys+2*dia)/3)+'</td></tr>'
 }).join('')+'</tbody></table></div>'
}
