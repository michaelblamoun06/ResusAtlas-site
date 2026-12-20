// The simulation clock advances in seconds. Older charts store five-minute units.
function elapsedLabel(minutes){
 const sec=Math.round(minutes*60)
 return Math.floor(sec/60).toString().padStart(2,'0')+':'+String(sec%60).padStart(2,'0')
}
function clockSeconds(s){return Math.round(s.turn*300)}
function monitorValues(i,s){
 const [hr,rr,o,b]=readings(i,s)
 return [hr,parseInt(o),rr,...b.split('/').map(Number)]
}
function displayVitals(i,s){
 const [h,o,r,x,y]=(s.screen||monitorValues(i,s)).map(Math.round)
 return [h,r,o+'%',x+'/'+y]
}
function bedMonitor(i,s){
 const [h,o,r,x,y]=(s.screen??=monitorValues(i,s)).map(Math.round)
 const label=s.end?'Final':s.paused?'Paused':'Live'
 const lines=[['II','HR','bpm',h],['PLETH','SpO₂','%',o],['RESP','RR','/min',r]]
 return `<div class="bed" aria-label="Simulated bedside monitor">
 <div class="bedtop"><span>ED · BED ${String(i%24+1).padStart(2,'0')}</span><strong id="signal">${label}</strong><time id="elapsed">${elapsedLabel(s.turn*5)}</time></div>
 <div class="traces"><canvas id="waves" aria-hidden="true"></canvas>${lines.map(([lead,name,unit,n],j)=>`<div class="channel c${j}"><span>${lead}</span><div><small>${name} · ${unit}</small><b id="value${j}">${n}</b></div></div>`).join('')}</div>
 <div class="pressure"><div><small>BP · mmHg</small><b id="bp">${x}/${y}</b></div><div><small>MAP</small><b id="map">${Math.round((x+2*y)/3)}</b></div><div class="trend"><small>BP trend</small><canvas id="spark" aria-hidden="true"></canvas></div></div>
 ${!s.end?`<div class="transport"><button id="freeze" onclick="toggleTime()">${s.paused?'Resume clock':'Pause clock'}</button><label>Speed <select aria-label="Simulation speed" onchange="state.run.sim.speed=Number(this.value);saveBed()">${[1,5,15,60].map(n=>'<option value="'+n+'" '+((s.speed||1)===n?'selected':'')+'>'+n+'×</option>').join('')}</select></label></div>`:''}</div>`
}
function saveBed(){try{localStorage.cardiaBedside=JSON.stringify(state)}catch{}}
function toggleTime(){
 const s=state.run.sim
 s.paused=!s.paused
 document.getElementById('freeze').textContent=s.paused?'Resume clock':'Pause clock'
 document.getElementById('signal').textContent=s.paused?'Paused':'Live'
 saveBed()
}
function runSeconds(i,s,dt){
 if(s.paused||s.end||dt<=0)return false
 const start=clockSeconds(s)
 let dirty=false
 initChart(s)
 s.screen??=monitorValues(i,s)
 for(let t=1;t<=dt&&!s.end;t++){
  const sec=start+t
  s.turn=sec/300
  const support=s.chart.pumps&&tickPumps(i,s,[],1)
  const due=s.chart.given.some(g=>Math.round(g.due*300)===sec)
  const boundary=sec%300===0
  if(boundary||due){advance(s,i,null,{boundary,support});dirty=true}
  const target=monitorValues(i,s)
  s.screen=s.screen.map((v,k)=>v+(target[k]-v)*(1-Math.exp(-1/(k===1?5:3))))
  if(sec%10===0){
   const arr=s.history??=[]
   arr.push([sec/60,displayVitals(i,s)])
   if(arr.length>90)arr.shift()
  }
  if(s.orders?.some(o=>Math.round(o.due*300)===sec))dirty=true
  if(s.chart.given.some(g=>repeats[g.id]&&Math.round((g.time+repeats[g.id][0])*60)===sec))dirty=true
 }
 return dirty
}
function paintNumbers(i,s){
 const [h,o,r,x,y]=s.screen.map(Math.round)
 const write=(id,value)=>{const n=document.getElementById(id);if(n&&n.textContent!==String(value))n.textContent=value}
 ;[h,o,r].forEach((v,j)=>write('value'+j,v))
 write('bp',x+'/'+y);write('map',Math.round((x+2*y)/3))
 write('elapsed',elapsedLabel(5*s.turn))
 for(const [id,pump] of Object.entries(s.chart.pumps||{}))write('total-'+id,fmtDose(pump.total))
 document.querySelectorAll('[data-until]').forEach(el=>el.textContent=elapsedLabel(Math.max(0,Number(el.dataset.until)-s.turn*5)))
 const spark=document.getElementById('spark')
 if(!spark)return
 const ctx=spark.getContext('2d'),pts=[readings(i,{}),...(s.history||[]).slice(-20).map(x=>x[1]),displayVitals(i,s)]
 ctx.clearRect(0,0,300,150)
 ctx.strokeStyle='#ff9197';ctx.lineWidth=5;ctx.beginPath()
 pts.forEach((pt,j)=>ctx.lineTo(j*300/(pts.length-1),Math.min(142,Math.max(8,200-parseInt(pt[3])))))
 ctx.stroke()
}
function refreshBed(i,s){
 const focus=document.activeElement,inputs=[...document.querySelectorAll('.sim input')]
 const values=inputs.map(x=>x.value),idx=inputs.indexOf(focus),pos=idx>=0?focus.selectionStart:null
 const y=scrollY
 drawSim(i,s,true)
 if(s.end)return
 const list=[...document.querySelectorAll('.sim input')]
 list.forEach((x,j)=>{if(values[j]!=null)x.value=values[j];if(x.type==='search')filterOrders(x)})
 if(list[idx]){list[idx].focus({preventScroll:true});if(pos!=null)list[idx].setSelectionRange(pos,pos)}
 scrollTo(0,y)
}
// Sweep history uses the actual displayed rates, independent of the teaching clock multiplier.
function newSweep(){
 let beat=0,breath=0,cursor=0,trail=[],prev=0,canvas
 const bump=(x,m,w)=>Math.exp(-(((x-m)/w)**2))
 return function(s,now,delta){
  const c=document.getElementById('waves')
  if(!c||now-prev<30&&canvas===c)return
  const w=Math.round(c.clientWidth),h=Math.round(c.clientHeight)
  if(w<2||h<2)return
  const ratio=Math.min(devicePixelRatio||1,2)
  const [hr,,rr]=s.screen
  function sample(dt){
   beat=(beat+dt*hr/60)%1
   breath=(breath+dt*rr/60)%1
   const z=(beat+.79)%1
   const ecg=.11*bump(beat,.14,.038)-.16*bump(beat,.27,.016)+.96*bump(beat,.302,.016)-.29*bump(beat,.337,.023)+.24*bump(beat,.57,.084)
   const pleth=z<.18?Math.pow(Math.sin(z/.18*Math.PI/2),2):Math.exp(-3.9*(z-.18))+.105*bump(z,.48,.052)
   return [ecg+.023*Math.sin(breath*6.28),pleth*(.96+.04*Math.cos(breath*6.28)),.50-.40*Math.cos(breath*6.28)]
  }
  const step=1/90,size=Math.max(270,Math.round(w/85*90))
  if(trail.length!==size){trail=Array.from({length:size},()=>sample(step));cursor=0}
  if(canvas===c&&s.paused&&c.width===Math.round(w*ratio))return
  const count=!s.paused&&!s.end?Math.min(12,Math.round((now-prev)/1000/step)):0
  for(let n=0;n<count;n++){trail[cursor]=sample(step);cursor=(cursor+1)%size}
  prev=now;canvas=c
  if(c.width!==Math.round(w*ratio)||c.height!==Math.round(h*ratio)){c.width=Math.round(w*ratio);c.height=Math.round(h*ratio)}
  const ctx=c.getContext('2d')
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h)
  const band=h/3
  ;['#63f896','#50dafa','#ffd469'].forEach((color,j)=>{
   ctx.lineWidth=1.65;ctx.lineJoin='round';ctx.strokeStyle=color;ctx.beginPath()
   for(let n=0;n<size;n++){
    const ix=(cursor+n)%size,px=ix*w/size,py=band*(j+(j===0?.68:.86)-trail[ix][j]*(j===0?.53:.65))
    if(n<13||ix===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)
   }
   ctx.stroke()
  })
 }
}
if(typeof requestAnimationFrame==='function'){
 let last=0,carry=0,session,draw
 document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden&&state.run?.sim)saveBed()})
 function frame(now){
  requestAnimationFrame(frame)
  const run=state.run,s=run?.sim
  if(!s||document.hidden){last=0;return}
  if(session!==s){session=s;carry=0;last=0;draw=newSweep();paintNumbers(run.i,s)}
  const dt=last?(now-last)/1000:0
  last=now
  if(!s.paused&&!s.end){
   carry+=dt*(s.speed||1)
   if(carry>=1){
    const whole=Math.floor(carry);carry-=whole
    const dirty=runSeconds(run.i,s,whole)
    if(dirty)refreshBed(run.i,s)
    paintNumbers(run.i,s)
    if(clockSeconds(s)%5===0||s.end)saveBed()
   }
  }
  draw(s,now,dt)
 }
 requestAnimationFrame(frame)
}
