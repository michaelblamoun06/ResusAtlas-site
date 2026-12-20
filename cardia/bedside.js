(()=>{
 const page=document.querySelector('#bedside-page')
 let frame
 window.addEventListener('cardia:navigate',({detail:{page:name}})=>{
  if(name==='bedside'){
   if(!frame){
    frame=document.createElement('iframe')
    frame.title='Cardia interactive ER'
    frame.src='bedside/index.html'
    page.append(frame)
   }
  }else frame?.contentWindow?.pauseWard?.()
 })
})()
