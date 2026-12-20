const app=document.querySelector('main'),levels=['Premedical','EMT / Paramedic','Medical student','Resident','Healthcare professional'],difficulty=['Standard','Challenge'],modes=['Learn','Practice','Test']
const tracks=levels.map(()=>['','','Compare the history with the vital signs and the anatomy of the affected system.'])
const systems=['Cardiac','Respiratory','Vascular']
const state={level:0,topic:0,mode:1,diff:0,scores:[{},{}],run:null}
try{Object.assign(state,JSON.parse(localStorage.cardiaBedside||'{}'))}catch{}
function visibleCases(){return levelLists[state.level].filter(i=>cases[i].topic===systems[state.topic])}
function nextCase(i,done){
 const ids=visibleCases(),at=ids.indexOf(i)
 return ids.slice(at+1).concat(ids.slice(0,at)).find(j=>!done[j])
}
function display(html){
 try{localStorage.cardiaBedside=JSON.stringify(state)}catch{}
 app.innerHTML=html
 window.equip?.()
 window.roomView?.()
 window.scrollTo(0,0)
}
function pauseWard(){
 const s=state.run?.sim
 if(s&&!s.end&&!s.paused)toggleTime()
}
window.addEventListener('pagehide',pauseWard)
function home(){
 state.run=null
 const ids=visibleCases()
 const select=(key,title,list)=>'<label>'+title+'<select data-key="'+key+'">'+list.map((x,k)=>'<option '+(state[key]===k?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'
 display(`<section class=welcome><div><div class=tag>Cardia · 3D emergency room</div><h1>At the bedside<span>.</span></h1>
 <p>Choose a patient. Select <b>Inside</b> to see the heart and lungs move with the monitor, then explore a structure in the atlas.</p></div>
 <button class=primary onclick="manageVisit(${ids[Math.floor(Math.random()*ids.length)]})">Random patient</button></section>
 <div class=settings>${select('topic','System',systems)}${select('level','Learner level',levels)}${select('diff','Difficulty',difficulty)}</div>
 <div class=row><h2>${systems[state.topic]} cases</h2><small>10 patients · ${levels[state.level]}</small></div>
 <div class=grid>${ids.map(i=>{
  const c=cases[i],v=visit(i)
  return `<article data-case="${i}"><div class=tag>${v.route} · ${v.when}</div><h3>${c.title}</h3><small class=patient>${v.name} · ${v.age}</small><p class=history>“${v.voice}”</p><button class=primary onclick="manageVisit(${i})">Manage patient</button><button onclick="start(${i})">Case quiz${state.scores[state.diff][i]?' · '+state.scores[state.diff][i]:''}</button></article>`
 }).join('')}</div>`)
 for(const field of app.querySelectorAll('[data-key]'))field.onchange=()=>{state[field.dataset.key]=field.selectedIndex;home()}
}
if(state.run?.sim&&!state.run.sim.end)state.run.sim.paused=true
render()
