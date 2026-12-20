import * as T from './three.module.min.js'
import {RoundedBoxGeometry} from './rounded.js'

const PI=Math.PI, clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const v=(...a)=>new T.Vector3(...a)
const white=0xe5eef1,steel=0x7792a0,black=0x132433,blue=0x267587,amber=0xff8239
function build(i,s){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false})
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','Interactive simulated emergency department bed')
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.04,24)
 scene.background=new T.Color(0x284457)
 const mats=new Map(),geo=new Map(),hits=[]
 function add(parent,o,x,y,z){
  parent.add(o);o.position.set(x,y,z);return o
 }
 function group(parent,x=0,y=0,z=0){return add(parent,new T.Group(),x,y,z)}
 function part(parent,g,c,x,y,z){
  if(typeof c==='number'){
   if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.66,metalness:c===steel?.48:.03}))
   c=mats.get(c)
  }
  return add(parent,new T.Mesh(g,c),x,y,z)
 }
 function shape(key,make){if(!geo.has(key))geo.set(key,make());return geo.get(key)}
 function box(p,c,x,y,z,w,h,d,r=0){
  const g=shape([w,h,d,r].join(','),()=>r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d))
  return part(p,g,c,x,y,z)
 }
 function ball(p,c,x,y,z,a,b=a,d=a){
  const o=part(p,shape('ball',()=>new T.SphereGeometry(1,24,18)),c,x,y,z)
  o.scale.set(a,b,d);return o
 }
 function rod(p,c,a,b,r,r2=r){
  const A=v(...a),B=v(...b),center=A.clone().lerp(B,.5)
  const o=part(p,shape('rod'+r+','+r2,()=>new T.CylinderGeometry(r2,r,1,18)),c,...center.toArray())
  o.scale.y=A.distanceTo(B);o.quaternion.setFromUnitVectors(v(0,1,0),B.sub(A).normalize());return o
 }
 function curve(p,c,pts,r){
  return part(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>v(...q))),24,r,7),c,0,0,0)
 }
 function glow(color){return new T.MeshBasicMaterial({color})}
 function panel(p,x,y,z,w,h,width=512,height=256){
  const el=document.createElement('canvas');el.width=width;el.height=height
  const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace
  const o=part(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z)
  return {ctx:el.getContext('2d'),map,o}
 }
 function label(p,text,x,y,z,w,h,bg,ink){
  const {ctx}=panel(p,x,y,z,w,h,512,128)
  ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.fillStyle=ink
  ctx.textAlign='center';ctx.font='bold 85px Arial';ctx.fillText(text,256,95,476)
 }
 function target(obj,id){obj.userData.action=id;hits.push(obj)}
 const light=add(scene,new T.DirectionalLight(0xffeee0,2.25),2,5,3)
 scene.add(new T.HemisphereLight(0xe2f6ff,0xa1a6be,1.6))
 add(scene,new T.DirectionalLight(0x9be6ff,1.55),-4,3,-3)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 light.castShadow=true;light.shadow.mapSize.set(1024,1024)
 Object.assign(light.shadow.camera,{left:-2,right:2,top:2,bottom:-2,near:.4,far:12})
 light.shadow.normalBias=.007;light.shadow.bias=-.0004
 // Wall panels, medical gas rail, outlets, curtains and instrument trolley.
 box(scene,0x354c5b,0,-.06,0,10,.12,10).receiveShadow=true
 for(let k=-4;k<=4;k++){
  box(scene,0x2c4352,k,0,0,.007,.002,9);box(scene,0x2c4352,0,0,k,9,.002,.007)
  box(scene,0x496778,k,1.9,-2, .992,3.8,.1).receiveShadow=true
 }
 for(const side of [-1,1]){
  box(scene,0x2a4859,side*2.8,1.8,0,.1,4,8)
  for(let j=0;j<22;j++){
   const z=-1.95+j*.115
   rod(scene,j%2?0x36646e:0x396974,[side*(2.38+.03*(j%2)),.12,z],[side*(2.38+.03*(j%2)),3.1,z],.087)
  }
 }
 box(scene,0x203846,0,.53,-1.91,5.5,1.06,.09)
 box(scene,steel,0,1.38,-1.84,4.6,.32,.14,.035)
 box(scene,black,0,1.39,-1.76,4.55,.09,.02)
 box(scene,glow(0xbcf5ff),0,1.205,-1.79,4.51,.025,.095)
 box(scene,0x213c4c,0,2.42,-1.84,4.7,.24,.16,.03)
 box(scene,glow(0xf1ffff),0,2.4,-1.75,4.52,.099,.04)
 for(const x of [-1.45,-.63,.37,1.22]){
  box(scene,white,x,1.4,-1.72,.45,.215,.08,.025)
  for(const j of [-1,0,1]){
   const X=x+.13*j
   rod(scene,[blue,amber,steel][j+1],[X,1.4,-1.69],[X,1.4,-1.63],.046)
   ball(scene,black,X,1.4,-1.624,.023,.023,.01)
  }
 }
 label(scene,'ED   /   '+String(i%24+1).padStart(2,'0'),-.25,2,-1.93,.8,.205,'#153746','#eafaff')
 const cart=group(scene,-1.28,0,-.09)
 for(const x of [-.32,.32])for(const z of [-.18,.18])ball(cart,black,x,.075,z,.064,.075,.04)
 box(cart,0x9e4432,0,.5,0,.78,.83,.46,.045)
 for(let k=0;k<5;k++){
  box(cart,0xba5134,0,.22+k*.15,.235,.73,.138,.03,.012)
  box(cart,steel,0,.245+k*.15,.264,.34,.028,.045,.01)
 }
 box(cart,white,0,.95,0,.84,.065,.51,.022)
 for(let k=0;k<3;k++){
  const x=-.22+.11*k
  rod(cart,white,[x,.98,0],[x,1.14,0],.046)
  rod(cart,k?blue:amber,[x,1.14,0],[x,1.19,0],.034)
 }
 target(cart,'treatment')
 const ecg=group(scene,-.92,1.67,-.75);ecg.rotation.y=.72
 rod(scene,steel,[-.94,.16,-.82],[-.94,1.6,-.82],.045)
 box(ecg,0x8399a4,0,0,0,.82,.57,.18,.054)
 box(ecg,black,0,0,.09,.79,.54,.055,.03)
 const screen=panel(ecg,-.025,.01,.12,.685,.45,480,312)
 for(let j=0;j<5;j++)ball(ecg,j===4?glow(0x5fffb0):steel,.353,.15-j*.076,.126,.018)
 target(ecg,'monitor')
 const iv=group(scene,.83,0,-.78)
 rod(iv,steel,[0,.08,0],[0,2.07,0],.017)
 rod(iv,steel,[-.175,2.07,0],[.175,2.07,0],.015)
 for(const side of [-1,1])rod(iv,steel,[-.21,.08,side*.19],[.21,.08,-side*.19],.025)
 const bag=group(iv,-.145,1.83,0)
 rod(iv,steel,[-.145,2.07,0],[-.145,1.99,0],.009)
 box(bag,0xd0e6e9,0,0,0,.215,.335,.086,.038)
 box(bag,0x6ac6dd,0,-.052,.026,.19,.19,.053,.024)
 label(bag,'IV',0,.065,.046,.13,.064,'#ffffff','#1e5172')
 const pump=group(iv,.036,1.33,.04);pump.rotation.y=.25
 box(pump,white,0,0,0,.286,.309,.18,.028)
 box(pump,black,0,.049,.094,.236,.143,.015,.008)
 const lcd=panel(pump,0,.05,.104,.223,.118,240,120)
 for(let k=0;k<4;k++)box(pump,k===3?amber:steel,-.087+.058*k,-.079,.095,.044,.04,.02,.007)
 target(iv,'drips')
 const hanger=curve(scene,0x83e9ff,[[.685,1.67,-.78],[.68,1.45,-.74],[.81,1.39,-.68]],.008)
 // Adjustable stretcher, mattress, side rails and bedding.
 const bed=group(scene)
 for(const x of [-.44,.44])for(const z of [-.9,.92]){
  rod(bed,black,[x-.045,.107,z],[x+.045,.107,z],.105)
  rod(bed,steel,[x-.051,.107,z],[x+.051,.107,z],.064)
  box(bed,white,x,.21,z,.09,.17,.09)
 }
 box(bed,0x638299,0,.305,0,1,.13,2.1,.05)
 box(bed,white,0,.49,0,.58,.32,1.25,.09)
 box(bed,steel,0,.63,0,1.23,.15,2.51,.06)
 box(bed,0xa6c3cf,0,.758,0,1.175,.164,2.44,.075).receiveShadow=true
 const back=group(bed,0,.82,-.09);back.rotation.x=-.91
 box(back,0xb4d3dd,0,.57,-.095,1.13,1.2,.162,.07).receiveShadow=true
 box(back,white,0,.887,.043,.91,.51,.192,.092).receiveShadow=true
 for(const side of [-1,1]){
  const x=side*.606
  for(const z of [-.49,.39])rod(bed,steel,[x,.64,z],[x,1,z],.024)
  box(bed,white,x,.976,-.05,.073,.136,1.09,.036)
  box(bed,blue,x,.977,-.05,.08,.08,.41,.024)
 }
 box(bed,white,0,.78,1.263,1.23,.36,.087,.04)
 box(bed,blue,0,.831,1.307,.66,.088,.024,.012)
 // Body coordinates follow the inclined backrest. The blanket stays anchored.
 const info=visit(i),age=parseInt(info.age),small=/month|week|day/.test(info.age)?.54:age<6?.69:age<13?.84:1
 const person=group(back,0,(1-small)*.67,.115)
 person.scale.setScalar(small)
 const tone=[0xbc7755,0xe6ae8b,0x8f523d,0xd99871,0x724638][i%5]
 const skin=new T.MeshStandardMaterial({color:tone,roughness:.82})
 const hair=age>=60?0x726860:[0x30221e,0x482a1c,0x1f1e22][i%3]
 const gown=0x3796a7
 const chest=group(person,0,.345,.105)
 ball(chest,gown,0,0,0,.316,.414,.175)
 ball(chest,gown,0,-.199,0,.293,.237,.182)
 rod(person,skin,[0,.565,.081],[0,.801,.097],.112,.087)
 ball(chest,skin,0,.297,.069,.119,.09,.077)
 curve(chest,0x216578,[[-.153,.32,.094],[0,.188,.159],[.153,.32,.094]],.014)
 for(let j=0;j<3;j++)ball(chest,0xe4f2ef,.01,.131-j*.08,.175,.011)
 target(chest,'chest')
 const head=group(person,0,.828,.12)
 ball(head,skin,0,.009,0,.178,.224,.19)
 ball(head,skin,0,-.065,.039,.153,.153,.155)
 const cap=ball(head,hair,0,.093,-.034,.19,.161,.197)
 cap.rotation.x=-.23
 for(let k=0;k<7;k++){
  const x=(k-3)*.046
  ball(head,hair,x,.163-.038*Math.abs(k-3)/3,.098-x*x*2,.061,.053+(k%2)*.008,.06).rotation.z=.33
 }
 const eyes=[],brows=[],hands=[],arms=[]
 for(const d of [-1,1]){
  ball(head,skin,d*.171,-.018,-.004,.035,.061,.027)
  ball(head,hair,d*.164,.066,-.011,.026,.089,.098)
  const eye=group(head,d*.067,.008,.18);eye.rotation.y=d*.36
  ball(eye,0xfff4de,0,0,0,.034,.014,.008)
  ball(eye,0x2c2121,0,0,.005,.013,.014,.007)
  ball(eye,white,-.004,.005,.013,.003)
  curve(eye,hair,[[-.033,0,.003],[0,.014,.008],[.033,0,.003]],.0035)
  eyes.push(eye)
  const brow=ball(head,hair,d*.066,.048,.173,.044,.007,.008);brow.rotation.y=d*.38;brows.push(brow)
  const arm=group(person,d*.304,.534,.115)
  rod(arm,gown,[0,.053,0],[d*.056,-.168,.014],.116,.092)
  ball(arm,gown,0,.027,0,.107)
  rod(arm,skin,[d*.056,-.139,.014],[d*.082,-.358,.071],.079,.068)
  ball(arm,skin,d*.082,-.358,.071,.068)
  const hand=group(arm,d*.082,-.358,.071)
  rod(hand,skin,[0,0,0],[-d*.058,-.205,.227],.068,.047)
  rod(hand,d===1?white:blue,[-d*.048,-.17,.19],[-d*.055,-.204,.222],.055)
  ball(hand,skin,-d*.078,-.235,.27,.065,.046,.083).rotation.x=.56
  for(let k=0;k<4;k++){
   const x=-d*.082+(k-1.5)*.026
   rod(hand,skin,[x,-.252,.301],[x-d*.009,-.29,.364-.01*Math.abs(k-1.3)],.015,.011)
  }
  ball(hand,skin,-d*.136,-.216,.284,.026,.024,.054).rotation.y=-d*.53
  arms.push(arm);hands.push(hand);target(arm,'wrist')
 }
 ball(head,skin,0,-.027,.19,.026,.044,.025)
 ball(head,skin,0,-.045,.205,.025,.017,.02)
 const lips=ball(head,0x733c36,0,-.096,.19,.044,.009,.009)
 const mask=group(head,0,-.09,.211)
 ball(mask,new T.MeshStandardMaterial({color:0x87dfed,transparent:true,opacity:.78}),0,0,0,.084,.071,.058)
 rod(mask,blue,[0,-.022,.036],[0,-.073,.096],.021)
 curve(mask,0x92dae7,[[0,-.069,.094],[.14,-.26,.17],[.39,-.21,.03],[.47,-.03,-.43]],.007)
 for(const d of [-1,1])rod(mask,blue,[d*.068,0,0],[d*.18,.042,-.207],.008)
 target(head,'face')
 const sensor=group(hands[1],-.075,-.26,.324)
 sensor.rotation.x=.49
 box(sensor,black,0,0,0,.044,.046,.078,.012)
 const lamp=ball(sensor,glow(0xff4d32),0,.024,.006,.009)
 const cannula=group(hands[1],-.038,-.108,.166)
 box(cannula,white,0,.005,0,.093,.072,.018,.008).rotation.x=.55
 box(cannula,blue,0,.022,.017,.021,.046,.026,.005)
 const entry=cannula.getWorldPosition(v())
 const tube=curve(scene,0x83e9ff,[[.81,1.22,-.68],[.685,1.04,-.45],[.569,1.15,-.015],entry.toArray()],.007)
 const blanket=group(bed,0,.844,0)
 const fabric=0x416a84
 box(blanket,fabric,0,.067,.552,1.058,.189,1.26,.084)
 for(const side of [-1,1]){
  ball(blanket,fabric,side*.181,.125,.466,.236,.149,.62)
  ball(blanket,fabric,side*.174,.146,.971,.147,.147,.178)
 }
 box(blanket,0x6996a7,0,.194,-.025,1.035,.165,.192,.078).rotation.x=.17
 for(let j=0;j<4;j++){
  const z=.17+j*.22
  curve(blanket,0x50778f,[[-.47,.164,z],[-.2,.233,z+.026],[0,.209,z],[.22,.242,z-.037],[.47,.164,z]],.006)
 }
 target(blanket,'chest')
 for(const root of [person,blanket,iv,ecg,cart])root.traverse(o=>{if(o.isMesh&&!o.material.transparent&&!o.material.map)o.castShadow=true})
 // Allow a small margin around thin equipment on touch screens.
 for(const [node,w,h] of [[pump,.41,.42],[ecg,.85,.6]]){
  const pad=box(node,new T.MeshBasicMaterial({visible:false}),0,0,0,w,h,.21)
  pad.castShadow=false
 }
 const anatomy=cardiaCutaway(T,person,chest,small)
 const ray=new T.Raycaster(),focus=v(0,1.16,-.22)
 let az=.60,pitch=.34,distance=3.04,look=focus.clone(),drag,mode='room',host,frame,prev=0,clock=0,phase=0,pulsePhase=0,stamp='',seen=true,effort=.1
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function hit(e){
  const b=canvas.getBoundingClientRect()
  ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera)
  if(mode==='inside'){
   if(e.type==='pointerup')anatomy.pick(ray)
   return 'inside'
  }
  let o=ray.intersectObjects(hits,true)[0]?.object
  while(o&&!o.userData.action)o=o.parent
  return o?.userData.action
 }
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,az,pitch];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(!drag){canvas.style.cursor=hit(e)?'pointer':'grab';return}
  az=clamp(drag[2]-(e.clientX-drag[0])*.007,-1.16,1.16)
  pitch=clamp(drag[3]+(e.clientY-drag[1])*.005,-.09,1.15)
 }
 canvas.onlostpointercapture=()=>drag=null
 canvas.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6)select(hit(e)||'room')
  drag=null
 }
 function select(id){
  if(id==='monitor'){host.closest('.station').querySelector('.enlarge')?.click();return}
  if(id==='drips'||id==='treatment'){
   if(!s.end)simDo('tab',id==='drips'?4:2)
   else select('room')
   return
  }
  if(mode==='inside'&&id==='inside')return
  anatomy.set(id==='inside',host)
  mode=id
  const action=host.querySelector('.examAction')
  action.hidden=id==='room'||!!s.end
  action.textContent=({face:'Airway support',chest:'Treatment',wrist:'IV fluids'})[id]||''
  action.onclick=()=>{
   if(s.end)return
   s.chart.group=({face:2,chest:0,wrist:1})[id];s.chart.selected=null
   simDo('tab',2)
  }
  if(id==='inside'){
   action.hidden=true
   anatomy.center(look)
   az=.04;pitch=.89;distance=1.28*small;stamp=''
   host.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===mode)))
   return
  }
  const node={face:head,chest,wrist:hands[1]}[mode]
  if(node){
   node.getWorldPosition(look)
   if(mode==='wrist')look.add(v(-.09,-.055,.24))
   az=mode==='wrist'?.88:.14;pitch=mode==='wrist'?.85:.68
   distance=(mode==='face'?.95:mode==='chest'?1.54:.98)*small
  }else{look.copy(focus);az=.60;pitch=.34;distance=3.04}
  host.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===mode)))
  stamp=''
 }
 function displays(vals,active){
  const [h,o,r,b,d]=vals.map(Math.round)
  const {ctx:c,map}=screen
  c.fillStyle='#051118';c.fillRect(0,0,480,312)
  for(const [j,value] of [h,o,r].entries()){
   const col=['#66ffa6','#6ae9ff','#ffda6a'][j],y=44+75*j
   c.strokeStyle=c.fillStyle=col;c.lineWidth=4;c.beginPath()
   for(let x=0;x<325;x++){
    const a=x/100+(j===2?phase:pulsePhase)/(PI*2),u=a%1
    const z=j===0?Math.exp(-((u-.4)**2)*900)-.3*Math.exp(-((u-.47)**2)*400)+.28*Math.exp(-((u-.69)**2)*120):j===1?Math.sin(u*PI)**4:Math.sin(a*PI*2)*.5
    c.lineTo(x,y+12-36*z)
   }
   c.stroke();c.font='bold 60px Arial';c.fillText(value,350,y+17)
  }
  c.fillStyle='#ff9993';c.font='bold 57px Arial';c.fillText(b+'/'+d,20,290)
  c.fillStyle='#e1eff3';c.font='bold 28px Arial';c.fillText(s.end?'FINAL':s.paused?'PAUSED':'LIVE',327,285)
  map.needsUpdate=true
  const l=lcd.ctx;l.fillStyle='#081f29';l.fillRect(0,0,240,120)
  l.fillStyle=active?'#69ffb2':'#a8d0de';l.font='bold 43px Arial';l.fillText(active?'RUN  '+active:'IV',16,77);lcd.map.needsUpdate=true
 }
 const neutral=new T.Color(tone),pale=neutral.clone().lerp(new T.Color(0xa4a0a1),.42)
 const initial=monitorValues(i,{})
 const glance=()=>host.querySelector('.glance')
 function animate(now){
  frame=requestAnimationFrame(animate)
  if(!host.isConnected||!seen||document.hidden||document.querySelector('.scope[open]')){prev=0;return}
  if(prev&&now-prev<32)return
  const dt=prev?Math.min(.08,(now-prev)/1000):.04
  prev=now
  const w=host.clientWidth,h=host.querySelector('.viewport').clientHeight
  if(!w||!h){prev=0;return}
  if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio())){
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  const a=s.chart,values=s.screen||monitorValues(i,s),[hr,o,rr,bp]=values
  const active=Object.values(a.pumps||{}).filter(p=>p.status==='Running').length
  const strain=clamp(.22+Math.max(0,rr-initial[2])*.05+Math.max(0,initial[3]-bp)*.008+Math.max(0,initial[1]-o)*.042+(a.risk||0)*.15+Number(!!a.overload)*.22+(rr>23?.18:0)+(o<93?.14:0)-Math.max(0,o-initial[1])*.036-Math.min(.2,(a.relief||0)*.06)-(s.stage?.34:0)-Math.max(0,initial[2]-rr)*.045)
  effort+=(strain-effort)*(1-Math.exp(-dt*3))
  if(!s.paused&&!s.end){clock+=dt;pulsePhase=(pulsePhase+dt*hr*PI/30)%(PI*2);phase=(phase+dt*rr*PI/30)%(PI*2)}
  const breath=(1-Math.cos(phase))*.5
  const lift=(reduced.matches?.15:breath)*(.012+.042*effort)
  chest.position.z=.105+lift;chest.scale.z=1+lift*1.9;chest.position.y=.345+lift*.35
  const shake=a.convulsing&&!reduced.matches?Math.sin(clock*32)*.045:0
  head.rotation.z=-.04-effort*.15+shake
  head.rotation.x=.19+effort*.17+lift
  head.position.z=.135+effort*.035
  head.rotation.y=-.09+effort*.36
  chest.rotation.x=.08*effort
  for(const arm of arms)arm.position.y=.534+lift*.66
  lamp.material.color.setRGB(1,.07,.02)
  lamp.scale.setScalar(.009+(!reduced.matches?.006*Math.max(0,Math.cos(pulsePhase))**8:0))
  skin.color.copy(neutral).lerp(pale,effort)
  const blink=!reduced.matches&&clock%4.3>4.12
  for(let k=0;k<2;k++){
   eyes[k].scale.y=blink?.05:1-effort*.69
   brows[k].rotation.z=(k?1:-1)*(.05+effort*.38)
   hands[k].rotation.x=shake*2+effort*.14
  }
  lips.scale.y=.005+effort*.026+lift*.14
  mask.visible=a.given.some(g=>g.id==='oxygen'||(g.id==='bag'&&a.air>0))
  sensor.visible=mode==='wrist'||a.given.some(g=>g.id==='tele')
  tube.visible=!!active||a.given.some(g=>['lr','saline'].includes(g.id))
  cannula.visible=tube.visible||a.given.some(g=>g.id==='line')
  hanger.visible=bag.visible=tube.visible
  const key=[...values.map(Math.round),s.stage,a.risk,a.overload,a.convulsing,s.paused,s.end,active,mode,a.given.length,Math.floor(clock*8)].join()
  if(key!==stamp){
   stamp=key;displays(values,active)
   const [pulse,sat,rate,sys,dia]=values.map(Math.round)
   const note={inside:hr.toFixed(0)+' bpm · '+rate+' breaths/min',face:'SpO₂ '+sat+'% · '+(mask.visible?'Mask in place':'No mask'),chest:rate+' breaths/min · '+(rate===initial[2]?'At arrival rate':Math.abs(rate-initial[2])+(rate>initial[2]?' above':' below')+' arrival rate'),wrist:'Pulse '+pulse+' bpm · BP '+sys+'/'+dia,room:a.convulsing?'Active seizure':a.overload?'Poor fluid tolerance':s.stage?'Responding':a.risk?(plans[cases[i].pattern].urgent?'Deteriorating':'Unresolved'):rate!==initial[2]||sat!==initial[1]||sys!==initial[3]?'Reassessing':'Under observation'}
   const text=s.end||note[mode]
   const delta=(n,m)=>n===m?'':(n>m?'+':'')+(n-m)
   const changes=[['HR',pulse,initial[0]],['SpO₂',sat,initial[1]],['RR',rate,initial[2]],['SBP',sys,initial[3]]].filter(([,n,m])=>n!==m).map(([k,n,m])=>k+' '+delta(n,m)).join('  ·  ')
   const trend=host.querySelector('.changes')
   const summary=changes?'Since arrival   '+changes:''
   if(trend.textContent!==summary)trend.textContent=summary
   if(glance().textContent!==text)glance().textContent=text
  }
  const dist=distance*(mode==='room'?Math.max(1,1.48/camera.aspect):Math.max(1,.88/camera.aspect))
  const dest=v(Math.sin(az)*Math.cos(pitch),Math.sin(pitch),Math.cos(az)*Math.cos(pitch)).multiplyScalar(dist).add(look)
  const speed=reduced.matches||!camera.position.lengthSq()?1:1-Math.exp(-dt*10)
  camera.position.lerp(dest,speed);focusPoint.lerp(look,speed);camera.lookAt(focusPoint)
  if(mode==='inside')anatomy.tick(phase,pulsePhase,reduced.matches)
  renderer.render(scene,camera)
 }
 const focusPoint=focus.clone()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
 const observer=new IntersectionObserver(entries=>{seen=entries[0].isIntersecting})
 return {s,mount(el){
  host=el;observer.disconnect();observer.observe(host)
  host.querySelector('.viewport').prepend(canvas)
  host.querySelectorAll('[data-view]').forEach(b=>{
   b.onclick=()=>select(b.dataset.view);b.setAttribute('aria-pressed',String(mode===b.dataset.view))
  })
  if(mode==='inside')anatomy.set(true,host)
  if(mode!=='room'){
   const saved=[az,pitch];select(mode);[az,pitch]=saved
  }
  stamp='';seen=true;prev=0
  if(!frame)animate(performance.now())
 },dispose(){
  observer.disconnect();cancelAnimationFrame(frame)
  anatomy.dispose()
  scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()})
  light.shadow.dispose();renderer.dispose();renderer.forceContextLoss()
 }}
}
let current
export function attach(el,i,s){
 if(current?.s!==s){current?.dispose();current=null}
 if(!el)return
 current??=build(i,s)
 current.mount(el)
}
