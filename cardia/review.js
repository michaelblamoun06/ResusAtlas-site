/* Review notes stay on the reviewer's device. Export only on an explicit download. */
window.cardReview=function({structureHash,sceneMap,showDialog,esc,links,record,viewState,selected,viewer}){
 const {C,H,L,flags,refs}=CardAnatomy,key='cardia-review-notes-v1';
 let notes=[];
 try{const n=JSON.parse(localStorage.getItem(key));if(Array.isArray(n))notes=n}catch{}
 const el=s=>document.querySelector('#dialog-body '+s);
 const button=(s,id,n)=>'<button class="related" data-open="'+esc(s)+'|'+esc(id)+'">'+esc(n)+icon('chevron')+'</button>';
 const source=(e,sc)=>{
  const g=e.geometry,d=atlasSources[g?.origin];
  const cross=g?.ontology?.replace(/^FMA(\d+)/,'FMA:$1');
  const code=cross?.startsWith('UBERON')?'Uberon is a shared vocabulary for anatomy. This number identifies the concept across datasets.':cross?.startsWith('FMA')?'FMA stands for Foundational Model of Anatomy. This code identifies an anatomical concept.':'';
  return (g?'<section class="data-card"><h4>3D source</h4><p>'+esc(d.title)+' · '+esc(d.version)+'</p><p>'+esc(d.creators.join(', '))+'</p>'+links([{title:'Publisher record',url:d.url},{title:'Publication or DOI',url:d.doi}])+'<details><summary>Source identifiers</summary><p>'+esc(g.nodes.join(', '))+'</p>'+(cross?'<b>'+esc(cross)+'</b><p>'+code+'</p>':'<p>No reliable ontology identifier is displayed for this part.</p>')+'</details></section>':'')+'<h4>Reading & evidence</h4>'+links(record(sc,e).sources||[]);
 };
 const download=()=>{
  const body=['Cardia | Anatomy review notes','Educational atlas · '+new Date().toISOString(),...notes.map((n,i)=>[i+1+'. '+n.name,n.link,n.source,n.view,n.topic+' · '+n.status,n.comment,n.citation,n.date].filter(Boolean).join('\n'))].join('\n\n');
  const u=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=u;a.download='Cardia-anatomy-review.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);
 };
 const jump=(s,id)=>button(s,id,sceneMap[s].byId.get(id).name);
 function open(note=false){
  const state=viewState(),e=selected(),sc=state.scene;
  const current=state.page==='explorer'&&e;
  const form=current?'<details class="note-box" '+(note?'open':'')+'><summary>Review '+esc(e.name)+'</summary><form class="report-form"><label>Review area<select name="topic"><option>Label or laterality</option><option>3D geometry</option><option>Anatomic relationships</option><option>Physiology</option><option>Source or variation</option><option>Usability</option></select></label><label>Assessment<select name="assessment"><option>Needs clarification</option><option>Correction suggested</option><option>No issue found</option></select></label><label>Observation<textarea rows="3" name="comment" placeholder="Describe what you checked. Omit personal and patient information." required></textarea></label><label>Supporting reference (optional)<input name="citation" placeholder="Article title, DOI or URL"></label><button class="solid">Save review note</button></form></details>':'';
  showDialog('Anatomy review','<p>Inspect the source, label and position of each structure. Cardia is an educational adaptation. Independent clinical review is pending. It cannot establish a patient’s anatomy or guide an operation.</p>'+form+
   '<p class="review-state" role="status">Notes stay in this browser. Download a copy to share with the atlas owner.</p>'+
   '<div class="note-actions"><strong>'+notes.length+' local note'+(notes.length===1?'':'s')+'</strong><button class="outline" data-review-export '+(notes.length?'':'disabled')+'>Download notes</button></div>'+
   (notes.length?'<details class="note-log"><summary>View saved observations</summary>'+notes.map((n,i)=>'<article>'+button(n.scene,n.id,n.name)+'<p>'+esc(n.topic)+' · '+esc(n.status)+'</p><p>'+esc(n.comment)+'</p><small>'+esc(n.citation)+'</small><button data-remove-note="'+i+'">Delete note</button></article>').join('')+'</details>':'')+
   '<h3>Four labels to check</h3><p>These source mappings have been withheld. Select a name to examine the model and its references.</p>'+Object.entries(flags).map(([id,flag])=>'<div class="review-flag">'+jump(id.includes('papillary')?H:L,id)+'<p>'+esc(flag)+'</p></div>').join('')+
   '<h3>Review by region</h3>'+jump(H,'vh-interventricular-septum')+jump(H,'vh-mitral-valve')+jump(H,'vh-right-posterior-descending-artery')+jump(C,'vh-pulmonary-artery-r')+jump(C,'vh-pulmonary-vein-l-sup')+jump(L,'vh-left-lingula-superior-bronchopulmonary-segment')+
   '<h3>Model limits</h3><p>Heart and lung surfaces come from the same Human Reference Atlas male framework. The combined view restores their shared coordinates using six common vessels and retains one copy of each. It omits structures that were absent from the organ models, including many small vessels. Fitted coordinates establish alignment only.</p><p>BodyParts3D vascular regions use a different body. Teaching reconstructions, pressure–volume curves and ECG strips are illustrative. Individual anatomy and physiology vary.</p>'+links([refs.atlas,refs.orientation,refs.pulmonary,refs.papillary])+'<button class="outline" data-action="references">All model sources</button>');
  const save=()=>{let ok=true;try{localStorage.setItem(key,JSON.stringify(notes))}catch{ok=false}open();el('.review-state').textContent=ok?'Your notes have been updated on this device. Download a copy to share them.':'Browser storage is unavailable. Download your notes before leaving this page.'};
  el('[data-review-export]').onclick=download;
  document.querySelectorAll('#dialog-body [data-remove-note]').forEach(b=>b.onclick=()=>{if(b.dataset.check){notes.splice(Number(b.dataset.removeNote),1);save()}else{b.dataset.check='true';b.textContent='Confirm deletion'}});
  const f=el('form');
  if(f)f.onsubmit=evt=>{
   evt.preventDefault();const data=new FormData(f),g=e.geometry,d=atlasSources[g?.origin];
   const url=new URL(location.href);url.hash=structureHash(true);
   const view=viewer.getView()+' · yaw '+viewer.yaw.toFixed(1)+'° · pitch '+viewer.pitch.toFixed(1)+'° · '+(viewer.isolated?'isolated':'context')+' · '+state.mode+' · '+Math.round(viewer.spread*100)+'% spread';
   notes.push({scene:sc,id:e.id,name:e.name,view,link:url.href,source:d?[d.title,d.version,g.nodes.join(', '),g.ontology||'No displayed crosswalk',d.url].join(' · '):sceneMap[sc].title,topic:data.get('topic'),status:data.get('assessment'),comment:data.get('comment'),citation:data.get('citation'),date:new Date().toISOString()});save();
  };
 }
 return {open,source};
};
