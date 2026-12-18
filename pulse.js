// Cardia uses signed 16-bit coordinates in one shared anatomical space.
(() => {
let mesh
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
 uniform float angle;
 out vec3 N,P;
 void main(){
 float c=cos(angle),s=sin(angle);
 mat3 R=mat3(c,0,-s,0,1,0,s,0,c);
 N=R*normalize(n);P=R*p;
 gl_Position=vec4(P.xy*.87,-P.z*.55,1.);
 }`)
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec3 N,P;
 out vec4 color;
 void main(){
 vec3 n=normalize(N);if(n.z<0.)n=-n;
 float edge=pow(1.-n.z,2.);
 float key=max(0.,dot(n,normalize(vec3(-.7,.85,.3))));
 float gloss=pow(max(0.,dot(n,normalize(vec3(-.45,.55,.82)))),16.);
 vec3 tint=mix(vec3(.48,.21,1.),vec3(.09,.86,1.),smoothstep(-.6,.7,P.x+.35*P.y));
 vec3 rgb=vec3(.055,.034,.24)+tint*(.25+.75*key+.42*max(0.,n.x)+edge)+gloss*.57+edge*.26;
 color=vec4(rgb,1.);
 }`)
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link')
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
 for(const [i,arr] of [pos,norm,index].entries()){
  const type=i===2?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER
  gl.bindBuffer(type,gl.createBuffer());gl.bufferData(type,arr,gl.STATIC_DRAW)
  if(i<2){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0)}
 }
 const angle=gl.getUniformLocation(program,'angle')
 canvas.width=canvas.height=840
 gl.viewport(0,0,840,840)
 let last=-100,visible=true,turn=0,drag
 function draw(t=0){
  if(dead||!visible)return
  if(!motion.matches)frame=requestAnimationFrame(draw)
  if(t&&t-last<40)return
  last=t;gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform1f(angle,turn+.15+(motion.matches?0:.36*Math.sin(t*.00055)))
  gl.drawElements(gl.TRIANGLES,index.length,gl.UNSIGNED_INT,0)
  canvas.classList.add('ready')
 }
 function refresh(){cancelAnimationFrame(frame);draw()}
 canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)}
 canvas.onlostpointercapture=()=>drag=undefined
 canvas.onpointermove=e=>{if(drag!=null){turn+=(e.clientX-drag)*.012;drag=e.clientX;refresh()}}
 motion.onchange=refresh
 observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()})
 observer.observe(canvas);draw()
 }catch{mesh=null}
}
})()
