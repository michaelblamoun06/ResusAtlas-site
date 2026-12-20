// Cardia supplies registered HRA geometry. Motion illustrates timing only.
function cardiaCutaway(T,person,chest){
 const root=new T.Group(),heart=new T.Group(),lungs=new T.Group()
 root.position.set(0,.347,.298);root.add(heart,lungs);person.add(root)
 root.visible=false
 const shield=new T.Mesh(new T.SphereGeometry(1,40,20),new T.MeshStandardMaterial({color:0x07212c,roughness:.73}))
 shield.scale.set(.327,.309,.099);shield.position.set(0,0,-.074);root.add(shield)
 const parts=[],materials=new Map()
 let host,bar,selected,loading,dead=false,layer='Both',message='Loading anatomy…'
 function sync(){
  for(const m of parts){
   m.visible=layer==='Both'||m.parent.name===layer
   m.material=materials.get(m===selected?'selected':m.userData.tint)
  }
  if(!bar)return
  bar.querySelector('span').textContent=selected?.name||message
  const link=bar.querySelector('a')
  link.hidden=!selected
  if(selected)link.href='../#explorer/ref-chest/'+encodeURIComponent(selected.userData.id)
  for(const b of bar.querySelectorAll('button'))b.setAttribute('aria-pressed',String(layer===b.textContent))
 }
 async function load(){
  const source=window.parent
  const builder=await source.getReferenceBuilder('ref-chest')
  if(dead)return
  const heartParts=new Set(source.atlasMeshes['ref-heart'].parts.map(p=>p.id))
  const spec=new Map(source.CardAnatomy.parts.map(p=>[p.id,p]))
  heart.name='Heart';lungs.name='Lungs'
  materials.set('selected',new T.MeshStandardMaterial({color:0xffc953,emissive:0x693000,side:T.DoubleSide}))
  builder({pin(){},mesh(id,type,color,points,indices){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.BufferAttribute(new Float32Array(points),3))
   geo.setIndex(new T.BufferAttribute(indices.BYTES_PER_ELEMENT===2?new Uint16Array(indices):new Uint32Array(indices),1))
   geo.computeVertexNormals()
   const cardiac=heartParts.has(id)
   const tint=type==='tissue'&&cardiac?'#be3836':type==='tissue'?'#da9180':color
   if(!materials.has(tint))materials.set(tint,new T.MeshStandardMaterial({color:tint,roughness:.47,side:T.DoubleSide}))
   const mesh=new T.Mesh(geo,materials.get(tint))
   mesh.userData={id,tint};mesh.name=spec.get(id)?.name||id
   parts.push(mesh);(cardiac?heart:lungs).add(mesh)
  }})
  // Use model coordinates before applying the patient's pose.
  function boundsOf(g){
   const box=new T.Box3()
   for(const m of g.children){m.geometry.computeBoundingBox();box.union(m.geometry.boundingBox)}
   return box
  }
  const bounds=boundsOf(lungs).union(boundsOf(heart))
  const mid=bounds.getCenter(new T.Vector3()),scale=.492/bounds.getSize(new T.Vector3()).x
  for(const g of [heart,lungs]){
   const center=boundsOf(g).getCenter(new T.Vector3())
   for(const m of g.children)m.position.copy(center).multiplyScalar(-1)
   g.position.copy(center).sub(mid).multiplyScalar(scale);g.position.z+=.068
   g.userData.scale=scale;g.scale.setScalar(scale)
  }
  message='Select a structure'
  sync()
 }
 return {
  set(on,el){
   host=el
   root.visible=on;chest.visible=true
   host.querySelector('.anatomyBar')?.remove()
   bar=null
   if(!on)return
   bar=document.createElement('div');bar.className='anatomyBar'
   bar.innerHTML='<button>Both</button><button>Heart</button><button>Lungs</button><span aria-live="polite"></span><a target="_top" hidden>Open in atlas</a>'
   host.querySelector('.views').after(bar)
   for(const b of bar.querySelectorAll('button'))b.onclick=()=>{layer=b.textContent;selected=null;sync()}
   sync()
   if(!loading)loading=load().catch(e=>{console.warn(e);message='Models unavailable. Return to Room or try again.';loading=null;sync()})
  },
  center(look){root.getWorldPosition(look)},
  tick(phase,pulse,still){
   if(!parts.length||dead)return
   const squeeze=still?0:Math.pow(Math.max(0,Math.sin(pulse)),2)
   heart.scale.setScalar(heart.userData.scale*(1-.078*squeeze))
   const expand=still?0:(1-Math.cos(phase))*.5
   lungs.scale.set(1+.026*expand,1+.045*expand,1+.048*expand).multiplyScalar(lungs.userData.scale)
  },
  pick(ray){selected=ray.intersectObjects(parts.filter(p=>p.visible),false)[0]?.object;sync()},
  dispose(){dead=true;for(const m of materials.values())m.dispose()}
 }
}
