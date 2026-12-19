// Shared offscreen renderer. Only visible instruments need a draw, with no
// independent animation loops competing with the simulator's live waveforms.
(()=>{
const silver=[.61,.68,.76], orange=[1,.24,.028], carbon=[.072,.092,.115], white=[.9,.93,.98]
const tau=2*Math.PI, {sin,cos}=Math
function model(kind){
 const data=[],indices=[]
 function surface(color,sample,steps=36,rows=20){
  const start=data.length/9
  for(let j=0;j<=rows;j++)for(let i=0;i<=steps;i++){
   const [p,n]=sample(i/steps,j/rows)
   data.push(...p,...n,...color)
   const a=start+j*(steps+1)+i,b=a+steps+1
   if(i<steps&&j<rows)indices.push(a,b,a+1,b,b+1,a+1)
  }
 }
 const pow=(x,f)=>Math.sign(x)*Math.pow(Math.abs(x),f)
 // Superellipsoids range from polished spheres to rounded instrument housings.
 function body(c,x,y,z,w,h,d,f=1,angle=0){
  const rotate=(a,b,q)=>[a*cos(angle)-b*sin(angle),b*cos(angle)+a*sin(angle),q]
  surface(c,(u,v)=>{
   const a=tau*u,b=Math.PI*(v-.5)
   const point=(t,r,s,k)=>rotate(pow(cos(a)*cos(b),t)*r,pow(sin(b),t)*s,pow(sin(a)*cos(b),t)*k)
   const [i,j,l]=point(f,w,h,d)
   return [[x+i,y+j,z+l],point(2-f,1/w,1/h,1/d)]
  },48,28)
 }
 function rod(c,a,b,r){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)
  body(c,(a[0]+b[0])/2,(a[1]+b[1])/2,a[2],r,len/2+r*.16,r,.36,-Math.atan2(dx,dy))
 }
 function ring(c,x,y,z,r,t){
  surface(c,(u,v)=>{
   const a=u*tau,b=v*tau,k=r+t*cos(b)
   return [[x+k*cos(a),y+k*sin(a),z+t*sin(b)],[cos(a)*cos(b),sin(a)*cos(b),sin(b)]]
  },64,16)
 }
 function cross(x,y,z,s){
  body(white,x,y,z,s,.32*s,.036,.19)
  body(white,x,y,z+.002,.32*s,s,.036,.19)
 }
 switch(kind){
 case 'lungs':
  for(const side of [-1,1]){
   body(silver,side*.45,-.04,0,.37,.71,.38,.77,side*.18)
   rod(orange,[0,.39,.28],[side*.39,-.06,.38],.075)
   rod(orange,[side*.22,.14,.37],[side*.49,.19,.37],.046)
   rod(orange,[side*.31,.05,.37],[side*.29,-.27,.37],.042)
  }
  rod(orange,[0,.32,.28],[0,.91,.28],.108)
  for(let i=0;i<5;i++)rod(silver,[0,.49+i*.09,.28],[0,.52+i*.09,.28],.118)
  break
 case 'capsules':
  for(const s of [-1,1]){
   const a=s*.32+.12,x=.4*s,y=-s*.14
   for(const h of [-1,1]){
    const cx=x-h*.24*sin(a),cy=y+h*.24*cos(a)
    body(h>0?orange:s>0?silver:white,cx,cy,0,.235,.245,.235,.28,a)
    body(h>0?orange:s>0?silver:white,x-h*.44*sin(a),y+h*.44*cos(a),0,.235,.235,.235)
   }
  }
  break
 case 'monitor':{
  body(silver,0,0,0,.88,.66,.29,.2)
  body(carbon,0,.045,.28,.81,.53,.065,.21)
  const line=[[-.68,0],[-.39,0],[-.26,.13],[-.16,0],[-.06,0],[.05,.42],[.15,-.3],[.26,.03],[.42,.03],[.51,.14],[.65,.04]]
  line.slice(1).forEach(([x,y],i)=>rod(orange,[...line[i],.37],[x,y,.37],.032))
  for(let j=0;j<3;j++)body(j?carbon:orange,.58-j*.15,-.554,.29,.048,.048,.03)
  break
 }
 case 'eye':
  body(white,0,0,0,.76,.76,.76)
  ring(silver,0,0,.623,.407,.056)
  body(orange,0,0,.704,.39,.39,.11)
  body(carbon,0,0,.78,.205,.205,.07)
  body(white,-.095,.106,.85,.054,.054,.024)
  break
 case 'bone':
  rod(silver,[-.5,-.5,0],[.5,.5,0],.165)
  for(const s of [-1,1])for(const k of [-1,1])body(white,s*.49+.14*k,s*.49-.14*k,0,.235,.235,.235)
  body(orange,0,0,0,.197,.115,.197,.32,-.785)
  break
 case 'drip':
  body(silver,0,.04,0,.48,.65,.21,.24)
  ring(silver,0,.745,0,.103,.038)
  body(orange,0,-.145,.13,.453,.39,.127,.22)
  cross(0,-.07,.25,.2)
  for(const x of [-.19,.19])rod(carbon,[x,-.58,0],[x,-.86,0],.078)
  break
 case 'vial':
  rod(silver,[0,-.76,0],[0,.4,0],.43)
  rod(carbon,[0,.32,0],[0,.67,0],.254)
  rod(orange,[0,.57,0],[0,.78,0],.37)
  body(orange,0,-.17,.353,.33,.32,.085,.23)
  cross(0,-.17,.436,.18)
  break
 default:
  body(silver,0,.48,0,.38,.29,.114,.3)
  body(carbon,0,.46,.04,.262,.19,.126,.3)
  body(orange,0,-.09,0,.86,.579,.345,.26)
  body(carbon,0,-.09,0,.88,.59,.046,.21)
  cross(0,-.1,.35,.296)
  for(const x of [-.49,.49])body(silver,x,.436,.16,.095,.09,.168,.23)
 }
 return [new Float32Array(data),new Uint16Array(indices)]
}
function studio(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=360
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true})
 if(!gl)return
 const program=gl.createProgram()
 function add(type,src){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,src);gl.compileShader(shader);gl.attachShader(program,shader)
 }
 add(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec3 tint;
 uniform vec2 view;
 out vec3 N,C,P;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 vec3 turn(vec3 v){v.xz=rot(view.x)*v.xz;v.yz=rot(view.y)*v.yz;v.xy=rot(.10)*v.xy;return v;}
 void main(){P=turn(pos);N=turn(normalize(normal));C=tint;
 gl_Position=vec4(.87*P.xy,-.45*P.z,1.-.18*P.z);}`)
 add(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec3 N,C,P;out vec4 frag;
 void main(){
 vec3 n=normalize(N),r=reflect(normalize(vec3(P.xy*.18,-1.)),n);
 float sky=.21+.68*smoothstep(-.45,.73,r.y);
 float strip=1.-smoothstep(.07,.23,abs(r.y+.47*r.x-.62));
 float edge=pow(1.-abs(n.z),2.);
 float shine=pow(max(0.,dot(r,normalize(vec3(-.7,.55,.48)))),9.);
 vec3 col=C*(sky+.29+.28*n.y)+(.52*strip+.55*shine+.37*edge)*(.35+C*.6);
 col+=vec3(1.,.33,.07)*(.48*smoothstep(.55,.98,r.x)+.19*edge);
 frag=vec4(col,1.);}`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
 const view=gl.getUniformLocation(program,'view'),cache=new Map()
 return (target,x,y)=>{
  const key=target.dataset.instrument
  if(!cache.has(key)){
   const [data,index]=model(key),vao=gl.createVertexArray()
   gl.bindVertexArray(vao)
   for(const [type,buffer] of [[gl.ARRAY_BUFFER,data],[gl.ELEMENT_ARRAY_BUFFER,index]]){
    gl.bindBuffer(type,gl.createBuffer());gl.bufferData(type,buffer,gl.STATIC_DRAW)
   }
   for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12)}
   cache.set(key,[vao,index.length])
  }
  const [vao,count]=cache.get(key)
  gl.bindVertexArray(vao);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform2f(view,-.36+x*.78,.24+y*.5)
  gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
  const ctx=target.getContext('2d')
  ctx.clearRect(0,0,360,360);ctx.drawImage(canvas,0,0)
 }
}
const figures={Respiratory:'lungs',Cardiac:'monitor',Eye:'eye',Orthopedics:'bone',Trauma:'kit',Toxicology:'capsules',Allergy:'vial',Hematology:'drip',Neurology:'monitor',Infection:'vial',Renal:'drip',Endocrine:'vial',Vascular:'monitor',Metabolic:'drip'}
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let render,observer,expanded=false
function instrument(surface,topic){
 if(!render)return
 const icon=document.createElement('canvas')
 icon.width=icon.height=360
 icon.setAttribute('aria-hidden','true')
 icon.dataset.instrument=figures[topic]||'kit'
 surface.prepend(icon)
 observer.observe(icon)
}
function monitor(bed){
 const parent=bed.parentNode,dialog=document.createElement('dialog')
 dialog.className='scope';dialog.setAttribute('aria-label','Expanded patient monitor')
 parent.append(dialog)
 const toggle=document.createElement('button')
 toggle.className='enlarge'
 bed.querySelector('.bedtop').append(toggle)
 function show(){
  expanded=true;toggle.textContent='Restore'
  dialog.append(bed);dialog.showModal()
  toggle.focus({preventScroll:true})
 }
 dialog.onclose=()=>{
  if(!dialog.isConnected)return
  expanded=false;parent.prepend(bed);toggle.textContent='Expand'
  toggle.focus({preventScroll:true})
 }
 toggle.onclick=()=>dialog.open?dialog.close():show()
 toggle.textContent='Expand'
 if(expanded&&state.run?.sim?.end)expanded=false
 if(expanded)show()
 const speed=bed.querySelector('select')
 if(speed){
  const dial=document.createElement('button')
  dial.type='button';dial.className='dial'
  dial.setAttribute('aria-label','Cycle simulation speed')
  dial.title='Cycle simulation speed'
  speed.parentElement.before(dial)
  dial.onclick=()=>{
   speed.selectedIndex=(speed.selectedIndex+1)%speed.length
   speed.dispatchEvent(new Event('change',{bubbles:true}))
  }
  const point=()=>dial.style.setProperty('--turn',(speed.selectedIndex*80-120)+'deg')
  speed.addEventListener('change',point);point()
 }
}
window.equip=()=>{
 observer?.disconnect()
 const bed=document.querySelector('.bed')
 if(bed)monitor(bed)
 else expanded=false
 if(render===undefined){
  try{render=studio()||null}catch{render=null}
 }
 if(!render||!window.IntersectionObserver)return
 observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting&&e.target.isConnected){
   render(e.target,0,0);observer.unobserve(e.target)
  }
 },{rootMargin:'100px'})
 document.querySelectorAll('.grid article').forEach(card=>instrument(card,cases[+card.dataset.case].topic))
 const chart=document.querySelector('.chart,.case:not(.sim)')
 if(chart&&state.run)instrument(chart,cases[state.run.i].topic)
 const surfaces=document.querySelectorAll('.grid article,.chart,.case:not(.sim),.bed,.pump')
 surfaces.forEach(surface=>{
  const icon=surface.querySelector(':scope > canvas[data-instrument]')
  let x=0,y=0,tx=0,ty=0,job,drag,spin=0
  function update(){
   job=null
   if(!surface.isConnected)return
   x+=(tx-x)*.21;y+=(ty-y)*.21
   surface.style.setProperty('--rx',-y*7+'deg')
   surface.style.setProperty('--ry',x*10+'deg')
   surface.style.setProperty('--light',50+x*100+'%')
   if(icon)render(icon,x+spin,y)
   if(Math.abs(x-tx)+Math.abs(y-ty)>.006)job=requestAnimationFrame(update)
  }
  function aim(a,b){tx=a;ty=b;if(!job)job=requestAnimationFrame(update)}
  if(icon){
   icon.onpointerdown=e=>{
    drag=e.clientX
    icon.setPointerCapture(e.pointerId)
   }
   icon.onlostpointercapture=()=>{drag=undefined;aim(0,0)}
   icon.onpointermove=e=>{
    if(drag==null)return
    spin+=(e.clientX-drag)*.035;drag=e.clientX
    render(icon,x+spin,y)
   }
  }
  surface.onpointermove=e=>{
   if(motion.matches||e.pointerType!=='mouse')return
   const r=surface.getBoundingClientRect()
   aim((e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5)
  }
  surface.onpointerleave=()=>{if(x||y||tx||ty)aim(0,0)}
 })
}
})()
