(()=>{
 let module,ready,failed=false,waves=false,watch
 window.roomView=()=>{
  watch?.disconnect()
  const station=document.querySelector('.station')
  if(!station){waves=false;ready?.attach(null);return}
  if(failed)return
  const {i,sim}=state.run
  const slot=document.createElement('section')
  slot.className='bay'
  slot.innerHTML=`<div class="viewport"><b class=glance>Under observation</b><button class=examAction hidden></button><span class=changes></span></div>
   <div class=views><button data-view="inside">Inside</button>${['Room','Face','Chest','Wrist'].map(name=>'<button data-view="'+name.toLowerCase()+'">'+name+'</button>').join('')}<button class=wavesMode>Waveforms</button></div>`
  station.prepend(slot)
  const sentinel=document.createElement('div')
  sentinel.className='bayAnchor'
  station.before(sentinel)
  watch=new IntersectionObserver(([entry])=>station.classList.toggle('scrolled',entry.boundingClientRect.top<0))
  watch.observe(sentinel)
  const toggle=slot.querySelector('.wavesMode')
  function apply(){
   station.classList.toggle('immersive',!waves)
   toggle.textContent=waves?'Show room':'Waveforms'
  }
  toggle.onclick=()=>{waves=!waves;apply()}
  const hint=document.createElement('small')
  hint.className='bayHelp'
  hint.textContent='Drag to look around. Select the patient, monitor, cart or pump. The avatar illustrates simulated changes and cannot establish a diagnosis.'
  station.append(hint)
  module??=import('./bay.js')
  function mount(m){
   ready=m
   if(!slot.isConnected)return
   try{apply();m.attach(slot,i,sim)}catch(error){fallback(error)}
  }
  function fallback(error){
   console.warn('3D bay unavailable',error)
   watch?.disconnect();sentinel.remove();failed=true;station.classList.remove('immersive');slot.remove();hint.remove()
  }
  if(ready)mount(ready)
  else module.then(mount).catch(fallback)
 }
})()
