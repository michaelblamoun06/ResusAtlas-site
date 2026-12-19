// Cardia uses signed 16-bit coordinates in one shared anatomical space.
(() => {
let mesh,paused=false
async function prepare(){
 const model=window.atlasMeshes['ref-heart']
 let data=await (await fetch('cardia/'+model.file)).arrayBuffer()
 if(new Uint8Array(data)[0]===31)
  data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const points=[],faces=[],min=[2,2,2],max=[-2,-2,-2]
 for(const [,offset,count,start,length,bytes] of model.chunks){
  const base=points.length/3
  for(const n of new Int16Array(data,offset,count*3)){
   const k=points.length%3,v=n/16000
   min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v);points.push(v)
  }
  for(const i of new (bytes===2?Uint16Array:Uint32Array)(data,start,length))faces.push(i+base)
 }
 const normal=new Float32Array(points.length)
 for(let i=0;i<faces.length;i+=3){
  const a=3*faces[i],b=3*faces[i+1],c=3*faces[i+2]
  for(let k=0;k<3;k++){
   const j=(k+1)%3,h=(k+2)%3
   const n=(points[b+j]-points[a+j])*(points[c+h]-points[a+h])-(points[c+j]-points[a+j])*(points[b+h]-points[a+h])
   normal[a+k]+=n;normal[b+k]+=n;normal[c+k]+=n
  }
 }
 const size=Math.max(...max.map((v,i)=>v-min[i]))
 return [new Float32Array(points.map((v,i)=>(2*v-min[i%3]-max[i%3])/size)),normal,new Uint32Array(faces)]
}
window.showHeart=async()=>{
 const canvas=document.getElementById('heart')
 if(!canvas)return
 let frame,observer,gl,dead=false
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 window.stopHeart=()=>{dead=true;cancelAnimationFrame(frame);observer?.disconnect();motion.onchange=null;gl?.getExtension("WEBGL_lose_context")?.loseContext();window.stopHeart=null}
 try{
 const [pos,norm,index]=await (mesh??=prepare())
 if(dead)return
 gl=canvas.getContext('webgl2',{antialias:true})
 if(!gl)return
 const program=gl.createProgram()
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s)
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec3 p;
 layout(location=1) in vec3 n;
 uniform vec4 pose;
 uniform int band;
 out vec3 N,P;
 out float arc;
 mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
 arc=0.;
 if(band==0){
  P=p; N=normalize(n);
  P.xz=spin(-pose.x)*P.xz;N.xz=spin(-pose.x)*N.xz;
  P.xy=spin(.18)*P.xy;N.xy=spin(.18)*N.xy;
 }else{
  // Generate three coaxial tubes from a triangulated parametric grid.
  int v=gl_VertexID/6,k=gl_VertexID%6;
  float u=float(v/16+int(k==1||k==2||k==4))*6.2831853/256.;
  float w=float(v%16+int(k==2||k>=4))*6.2831853/16.;
  arc=u;
  vec3 radial=vec3(cos(u),0.,sin(u));
  N=radial*cos(w)+vec3(0.,sin(w),0.);
  P=radial*(1.07+.055*float(band))+N*(band==2?.026:.006);
  P.y+=.078*float(band-2);
  mat2 tilt=spin(.31+.11*sin(pose.z));
  P.yz=tilt*P.yz;N.yz=tilt*N.yz;
  mat2 roll=spin(.47+.10*cos(pose.z)+pose.w*.3);
  P.xy=roll*P.xy;N.xy=roll*N.xy;
 }
 P.yz=spin(pose.y)*P.yz;N.yz=spin(pose.y)*N.yz;
 P.y+=.028*sin(2.*pose.z);
 gl_Position=vec4(P.xy*.743,-P.z*.4,1.-P.z*.14);
 }`)
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 precision highp int;
 in vec3 N,P;
 in float arc;
 uniform int band;
 uniform vec4 pose;
 out vec4 color;
 void main(){
 vec3 n=normalize(N);if(n.z<0.)n=-n;
 vec3 r=reflect(normalize(vec3(P.xy*.14,-1.)),n);
 float edge=pow(1.-n.z,2.3);
 float sky=smoothstep(-.5,.95,r.y);
 float softbox=smoothstep(.63,.91,dot(r,normalize(vec3(-.8,.7,.55))));
 float strip=1.-smoothstep(.03,.16,abs(r.y-.34*r.x-.45));
 float hot=smoothstep(.32,.98,r.x-.34*r.y);
 vec3 fire=vec3(1.,.29,.047);
 vec3 rgb=vec3(.045,.055,.07)+vec3(.55,.62,.7)*(sky*.7+softbox+.63*strip)+edge*.52;
 rgb+=fire*(hot*1.35+.38*smoothstep(.2,.88,-n.y));
 rgb*=clamp(.84+P.z*.35,.42,1.1);
 if(band>0){
  float phase=arc-1.5*pose.z;
  if(band==2)rgb=fire*(.74+.54*abs(n.y))+.48*strip;
  if(band==3&&fract(arc*18.33465)<.28)rgb=fire;
  rgb+=vec3(1.,.8,.52)*pow(max(0.,cos(phase)),90.);
 }
 color=vec4(rgb,1.);
 }`)
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link')
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
 for(const [i,arr] of [pos,norm,index].entries()){
  const type=i===2?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER
  gl.bindBuffer(type,gl.createBuffer());gl.bufferData(type,arr,gl.STATIC_DRAW)
  if(i<2){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0)}
 }
 const pose=gl.getUniformLocation(program,'pose'),band=gl.getUniformLocation(program,'band')
 const res=canvas.width=canvas.height=Math.min(1320,Math.max(680,canvas.clientWidth*2))
 gl.viewport(0,0,res,res)
 let last=-100,visible=true,turn=0,drag,x=0,y=0,tx=0,ty=0
 const hero=canvas.closest('.hero')
 let time=0,scroll=0,previous=performance.now()
 hero.onpointermove=e=>{
  if(e.pointerType!=='mouse')return
  const rect=hero.getBoundingClientRect()
  tx=(e.clientX-rect.left)/rect.width-.5;ty=(e.clientY-rect.top)/rect.height-.5
 }
 hero.onpointerleave=()=>{tx=ty=0}
 function draw(t=performance.now()){
  if(dead||!visible)return
  const still=motion.matches||paused
  if(!still)frame=requestAnimationFrame(draw)
  if(!still&&t-last<24)return
  last=t;gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  if(!still){
   x+=(tx-x)*.09;y+=(ty-y)*.09
   time+=Math.min(80,t-previous)*.00055
   scroll=Math.min(1,window.scrollY/hero.offsetHeight)
  }
  previous=t
  const fixed=motion.matches||time===0
  gl.uniform4f(pose,turn+.18+(fixed?0:x*.8+.46*Math.sin(time)+scroll*1.85-1.1*Math.exp(-time*6)),fixed?0:y*.34-scroll*.24,fixed?0:time,fixed?0:scroll)
  gl.uniform1i(band,0)
  gl.drawElements(gl.TRIANGLES,index.length,gl.UNSIGNED_INT,0)
  for(let i=1;i<=3;i++){
   gl.uniform1i(band,i)
   gl.drawArrays(gl.TRIANGLES,0,256*16*6)
  }
  canvas.classList.add('ready')
 }
 function refresh(){cancelAnimationFrame(frame);last=-100;draw()}
 canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)}
 canvas.onlostpointercapture=()=>drag=undefined
 canvas.onpointermove=e=>{if(drag!=null){turn+=(e.clientX-drag)*.012;drag=e.clientX;refresh()}}
 const toggle=hero.querySelector('.motion')
 toggle.hidden=motion.matches
 toggle.textContent=paused?'Play motion':'Pause motion'
 toggle.onclick=()=>{
  paused=!paused
  previous=performance.now()
  toggle.textContent=paused?'Play motion':'Pause motion'
  refresh()
 }
 motion.onchange=()=>{toggle.hidden=motion.matches;refresh()}
 observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()})
 observer.observe(canvas);draw()
 }catch{mesh=null}
}
})()
