(() => {
'use strict';
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rootURL='https://openstax.org/books/anatomy-and-physiology-2e/pages/';
const sceneMap={
 heart:{title:'Human heart',short:'Heart',system:'Cardiovascular',region:'Thorax',root:'heart',build:buildHeart,items:heartStructures,labels:[['superior-vena-cava','Superior vena cava',-1,-.18],['aorta','Aorta',1,-.26],['left-ventricle','Left ventricle',1,.15]]},
 vessels:{title:'Systemic vessels',short:'Blood vessels',system:'Cardiovascular',region:'Whole body',root:'systemic-vessels',build:buildVessels,items:vesselStructures,labels:[['common-carotid-artery','Common carotid',-1,-.12],['renal-artery','Renal artery',1,-.06],['femoral-vein','Femoral vein',1,.15]]},
 lungs:{title:'Lungs & airways',short:'Lungs & airways',system:'Pulmonary',region:'Thorax',root:'lungs',build:buildLungs,items:lungStructures,labels:[['trachea','Trachea',1,-.16],['right-main-bronchus','Right main bronchus',-1,-.04],['diaphragm','Diaphragm',1,.05]]},
 alveoli:{title:'Alveolar cluster',short:'Alveoli',system:'Pulmonary',region:'Lung microanatomy',root:'alveoli',build:buildAlveoli,items:alveoliStructures,labels:[['terminal-bronchiole','Terminal bronchiole',-1,-.08],['alveolar-capillaries','Capillary bed',1,.02],['alveolar-sac','Alveolar sac',-1,.06]]}
};
Object.assign(sceneMap,referenceSceneDefinitions());CardAnatomy.decorate(sceneMap);
for(const s of Object.values(sceneMap))s.byId=new Map(s.items.map(e=>[e.id,e]));
const all=Object.entries(sceneMap).filter(([sc])=>sc!=='ref-chest').flatMap(([scene,s])=>s.items.map(e=>({...e,scene})));
const swatches={tissue:'#cc8b7d',arteries:'#dd6a58',veins:'#6988b5',airways:'#79a29a',bones:'#d8ceb2',skin:'#cfad95'};
const structureColor=e=>FieldGuide.categoryColor(e);
const layerNames={tissue:'Organ tissue',arteries:'Arteries',veins:'Veins',airways:'Airways',bones:'Skeletal landmarks',skin:'Skin outline'};
const qFilters=['All models','Heart','Blood vessels','Lungs & airways','Alveoli'];
const records={heart:cardiacDossiers,vessels:vascularDossiers,lungs:lungDossiers,alveoli:alveoliDossiers};
const record=(sc,e)=>e.record||records[sc]?.[e.id]||{};
let loadTicket=0,pendingScene=null,readingTab='overview';
const preferred={chest:'ref-chest',heart:'ref-heart',vessels:'bp-thorax',lungs:'ref-lungs',alveoli:'alveoli'};
let lastRegion='bp-thorax',collection='All representations',regionFilter='';
const state={mode:'all',lobe:'',page:'explorer',scene:'heart',id:'heart',labels:true,pan:false,filter:'All models',query:'',tour:null,mask:{tissue:true,arteries:true,veins:true,airways:true,bones:false,skin:false},quiz:null,quizFilter:'Mixed systems'};
function cached(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
let saved=cached('cardia-saved-v1',[]);if(!Array.isArray(saved))saved=[];
saved=saved.filter(item=>item&&sceneMap[item.scene]?.byId.has(item.id));
function persistSaves(){try{localStorage.setItem('cardia-saved-v1',JSON.stringify(saved))}catch{}}
const scene=()=>sceneMap[state.scene], selected=()=>scene().byId.get(state.id);
const isSaved=(sc,id)=>saved.some(x=>x.scene===sc&&x.id===id);
function say(t){$('#announce').textContent=t}
const viewer=new AtlasViewer($('#model'),{pins:()=>pinRecords.map(r=>r[0]),onReset:()=>action('reset'),onPick:id=>{if(scene().byId.has(id)){state.tour=null;renderTour();select(id)}},onChange:updatePins});viewer.highlightSelection=true;
function layers(){
 const available=new Set(effectiveEntries().map(x=>x.layer));
 if(state.scene.startsWith('bp-')){available.delete('tissue');for(const k of ['bones','skin'])if([...viewer.scene.layers.values()].includes(k))available.add(k)}
 const labels=state.scene==='alveoli'?{arteries:'Arteriole, capillaries & cells',veins:'Venule',airways:'Air passages',tissue:'Alveolar tissue'}:layerNames;
 $('#layers').innerHTML=['arteries','veins','airways','tissue','bones','skin'].filter(k=>available.has(k)).map(k=>{
  const colors=new Set(effectiveEntries().filter(e=>e.layer===k).map(structureColor));
  const swatch=colors.size>1?'linear-gradient(90deg,#cd5b52 50%,#4979af 50%)':[...colors][0]||swatches[k];
  return '<button class="layer-row" role="switch" aria-checked="'+state.mask[k]+'" data-layer="'+k+'"><span class="color-dot" style="--swatch:'+swatch+'"></span>'+labels[k]+'<span class="switch" aria-hidden="true"></span></button>';
 }).join('');
}
function structureHash(withView=false){
 const {scene:sc,id,mode,lobe}=state;
 const path=['explorer',sc,id];
 if(mode!=='all'||withView)path.push(mode);
 if(lobe||withView)path.push(lobe||'-');
 if(withView)path.push(viewer.yaw.toFixed(1),viewer.pitch.toFixed(1),viewer.isolated?1:0,Math.round(viewer.spread*100));
 return path.join('/');
}
function loadScene(sc,id=sceneMap[sc].root,view,focus=false,route=[]){
 const ticket=++loadTicket, target=sceneMap[sc];pendingScene=null;
 $('#model-status').hidden=true;
 if(target.isRef&&!target.build){
  pendingScene=sc;
  $('#model-status').textContent='Loading reference geometry…';$('#model-status').hidden=false;
  getReferenceBuilder(sc).then(builder=>sc.startsWith('bp-')?getCardiaContextBuilder(sc,builder).catch(()=>builder):builder).then(builder=>{
   target.build=builder;
   if(ticket===loadTicket)loadScene(sc,id,view,focus,route);
  }).catch(()=>{
   if(ticket!==loadTicket)return;
   $('#model-status').innerHTML='Reference model could not load. <button data-retry="'+esc(sc)+'" data-part="'+esc(id)+'">Retry</button> <button data-action="dismiss-status">Dismiss</button>';
  });
  return;
 }
 const changed=sc!==state.scene||!viewer.scene;
 state.scene=sc;state.id=id;state.mode='all';state.lobe='';treeScroll=0;treeGroup='';treeQuery='';
 viewer.partSet=null;viewer.partColors=null;viewer.hiddenParts=null;
 if(!changed){viewer.setLayers(state.mask={tissue:true,arteries:true,veins:true,airways:true,bones:false,skin:false})}
 readingTab='overview';
 if(sc.startsWith('bp-'))lastRegion=sc;
 if(changed){state.mask={tissue:true,arteries:true,veins:true,airways:true,bones:false,skin:false};viewer.setScene(scene().build);viewer.setLayers(state.mask);state.pan=false;viewer.setPanMode(false)}
 const [mode,sub,yaw,pitch,solo,spread]=route;
 if(mode&&mode!=='all'&&guide.modes[sc]?.includes(mode)){
  const lobe=mode==='lobes'&&Object.hasOwn(anatomy.lobes,sub)?sub:'';
  if(id===target.root||guide.entries(target,mode,lobe).some(e=>e.id===id)){
   state.mode=mode;state.lobe=lobe;guide.apply(viewer,target,mode,lobe);
  }
 }
 if(view)viewer.setView(view);
 $('.drag-hint').innerHTML=icon('mouse')+'Drag to '+(state.pan?'pan':'rotate');
 $('#stage-title').textContent=scene().title;$('.model-btn.active')?.classList.remove('active');$('.model-btn[data-scene="'+(scene().base||sc)+'"]').classList.add('active');$$('.model-btn').forEach(el=>el.setAttribute('aria-pressed',el.dataset.scene===(scene().base||sc)));$('.tool[data-action="orbit"]').classList.toggle('active',!state.pan);$('.tool[data-action="pan"]').classList.toggle('active',state.pan);
 sourceBar();renderPresets();layers();select(id);window.refreshCardiaViews?.();
 $('.open-sections span').textContent='View slices';
 if(yaw!==undefined&&Math.abs(Number(yaw))<=360&&Math.abs(Number(pitch))<=89){
  viewer.yaw=Number(yaw);viewer.pitch=Number(pitch);viewer.setSpread(Number(spread)/100);
  if(solo==='1'&&id!==target.root){viewer.isolate(true);details()}
  window.refreshCardiaViews?.();viewer.requestDraw();
  if(state.page==='explorer'&&!state.tour)history.replaceState(null,'','#'+structureHash(true));
 }else if(focus&&target.isRef&&id!==target.root&&sc.startsWith('bp-')){viewer.isolate(true);details()}
 say(scene().title+' model loaded.');
}
function select(id){
 const s=scene().byId.get(id);if(!s)return;
 if(pendingScene&&state.id!==id){++loadTicket;pendingScene=null;$('#model-status').hidden=true}
 if(state.id!==id)readingTab='overview';
 if(viewer.partSet&&id!==scene().root&&!viewer.partSet.has(id)){state.mode='all';state.lobe='';viewer.reset();renderPresets();layers()}
 if(state.id===scene().root&&id!==scene().root){
  treeScroll=$('#detail').scrollTop;treeGroup=$('#tree-results .tree-set[open] summary span')?.textContent||'';
 }
 state.id=id;if(!state.mask[s.layer]){state.mask[s.layer]=true;viewer.setLayers(state.mask);layers()}
 if(s.layer==='tissue'&&viewer.opacity===0)viewer.setTissueOpacity(1);
 viewer.select(id);details();refreshPins();
 if(!state.tour&&state.page==='explorer'&&scene().byId.has(id)){
  const hash='#'+structureHash();
  if(location.hash.startsWith('#explorer')||location.hash.startsWith('#pathway')||!location.hash)history.replaceState(null,'',hash);
 }say(s.name+' selected.');
}
const dButton=(id,extra='')=>{const x=scene().byId.get(id);return x?'<button class="related" data-select="'+esc(id)+'"><span class="color-dot" style="--swatch:'+structureColor(x)+'"></span>'+esc(x.name)+icon('chevron')+extra+'</button>':''};
const paragraphs=value=>(Array.isArray(value)?value:[value]).filter(Boolean).map(v=>'<p class="record-text">'+esc(v)+'</p>').join('');
function links(refs=[]){return refs.filter(x=>x?.title&&/^https?:/.test(x.url)).map(x=>'<a class="source-link" href="'+esc(x.url)+'" target="_blank" rel="noopener">'+esc(x.title)+' '+icon('external')+'</a>').join('')}
function sourceBar(){
 const m=scene(),base=m.base||state.scene,usable=base!=='alveoli'&&base!=='chest';
 const chosen=m.isRef?'reference':'teaching';
 const target=base==='vessels'?lastRegion:'ref-'+base;
 $('#model-sourcebar').innerHTML=base==='chest'?'<span class="micro-caption">'+icon('cube')+'Combined 3D model</span><button class="model-source-link" data-action="source-info">'+icon('info')+'Human Reference Atlas</button>':usable?'<div class="edition-tabs" aria-label="Model representation"><button data-edition="'+target+'" aria-pressed="'+(chosen==='reference')+'">'+icon('cube')+'Reference</button><button data-edition="'+base+'" aria-pressed="'+(chosen==='teaching')+'">'+icon('layers')+'Teaching</button></div>'+(base==='vessels'&&m.isRef?'<label class="region-picker"><span class="sr-only">Vascular region</span><select id="region-picker">'+Object.entries(referenceRegions).filter(([k])=>k.startsWith('bp-')).map(([k,v])=>'<option value="'+k+'" '+(state.scene===k?'selected':'')+'>'+esc(v[2])+'</option>').join('')+'</select></label>':'<button class="model-source-link" data-action="source-info">'+icon('info')+esc(m.sourceGroup||'Model notes')+'</button>'):'<span class="micro-caption">'+icon('layers')+'Enlarged microanatomy</span><button class="model-source-link" data-action="source-info">'+icon('info')+'Model notes</button>';
 $('#reveal').hidden=!isHra();
 $('#reveal').setAttribute('aria-pressed',!!viewer.reveal);
 $('#reveal').title=state.scene==='ref-chest'?'Hide chamber walls and lung segments':state.scene==='ref-heart'?'Remove chamber walls to examine valves and papillary muscles':'Remove lung segments to examine the bronchial tree';
 $('.stage-info .live').innerHTML='<span></span>'+(m.isRef?'REFERENCE GEOMETRY':'TEACHING MODEL');
}
function sourcesFor(m,e){
 const keys=e.geometry?[e.geometry.origin]:m.origins||[];
 return keys.map(k=>{const a=atlasSources[k];return '<div class="dataset-note"><strong>'+esc(a.title)+' · '+esc(a.version)+'</strong>'+paragraphs(a.creators.join(', ')+' · '+a.publisher)+links([{title:'Dataset record',url:a.url},{title:'Publication or DOI',url:a.doi}])+'</div>'}).join('');
}
function sourceInfo(){
 const m=scene(),e=selected();
 const methods=state.scene==='ref-chest'?'The heart, lungs and major vessels share the Visible Human Male frame. Cardia reverses the separate display scales using 9,538 matching vertices across both pulmonary arteries and four pulmonary veins. A uniform scale and translation restore alignment. Each shared vessel appears once. This geometric check cannot validate an anatomical label or predict a person’s branching pattern.':m.isRef?(state.scene.startsWith('bp-')?'BodyParts3D places vessels in a common adult male anatomical framework derived from MRI and anatomical modeling. This view uses the publisher’s reduced-polygon release. Each region contains complete source elements assigned to that region.':'The Human Reference Atlas meshes use the published Visible Human Male coordinate system. Parts retain their relative positions within that common frame. Heart and lung views include the relevant proximal vessels from the registered vasculature dataset.'):'This is an original teaching reconstruction of representative anatomy. Branch geometry and microscopic dimensions are illustrative.';
 showDialog('Geometry & provenance',paragraphs(methods)+(m.isRef?'<h3>Display adaptations</h3>'+paragraphs('Cardia applies a uniform display scale, recenters each regional view, and assigns teaching colors. Vertex coordinates are quantized for transport. Triangle connectivity is retained. Labels follow visible surfaces, and isolated structures keep their original shape.'):'')+
 sourcesFor(m,e)+(e.geometry?'<h3>Source elements</h3>'+paragraphs(e.geometry.nodes.join(', '))+paragraphs(e.geometry.ontology||'No reliable ontology mapping is displayed.'):'')+
 (m.isRef?'<p class="record-text">Geometry is distributed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. '+(state.scene.startsWith('bp-')?'BodyParts3D, © The Database Center for Life Science, licensed under CC Attribution 4.0 International. Cardia simplified and cropped the regional skeletal and skin landmarks.':'Source review and attribution apply to the publisher’s datasets. Cardia’s annotations and displays are separate educational adaptations.')+'</p>':'')+'<button class="outline" data-action="references">'+icon('book')+'Atlas coverage & references</button>');
}
function landmarkCard(r){
 if(!r.landmark)return '';
 return '<section class="landmark-card"><h4>'+esc(r.landmark[0])+'</h4>'+paragraphs(r.landmark[1])+'<small>These landmarks are described for orientation. They have no separate selection in this model.</small></section>';
}
function recordBody(e,sc=state.scene){
 const r=record(sc,e),m=sceneMap[sc];
 const related=(e.related||[]).filter(k=>m.byId.has(k));
 const geometry=e.geometry;
 return '<p class="record-sub">'+esc(e.geometry?e.type+' · '+m.region:e.latin||m.region)+'</p>'+paragraphs(e.warning)+paragraphs(e.summary)+'<h3>Anatomical course</h3>'+paragraphs(r.course||e.location)+'<h3>Physiology</h3>'+paragraphs(r.physiology||e.role)+'<h3>Relationships</h3>'+paragraphs(r.relationship||e.role)+landmarkCard(r)+(r.variation?'<h3>Variation & interpretation</h3>'+paragraphs(r.variation):'')+(geometry?'<h3>Geometry record</h3>'+paragraphs((atlasSources[geometry.origin]?.title||'')+' · '+(atlasSources[geometry.origin]?.version||''))+paragraphs(geometry.nodes.join(', '))+(geometry.ontology?paragraphs('Anatomy identifier · '+geometry.ontology):''):'')+'<h3>Sources</h3>'+links(r.sources)+(geometry?links([{title:'Source geometry and attribution',url:atlasSources[geometry.origin].url}]):'')+(related.length?'<h3>Related structures</h3>'+related.map(id=>entryRow(m.byId.get(id),sc)).join(''):'');
}
const displayName=e=>CardAnatomy.segmentData.get(e.id)?.short||e.name;
const guide=FieldGuide, anatomy=CardAnatomy;
const review=cardReview({structureHash,sceneMap,showDialog,esc,links,record,viewState:()=>state,selected,viewer});
const isHra=()=>!!guide.modes[state.scene];
function effectiveEntries(){return guide.entries(scene(),state.mode,state.lobe)}
let treeQuery='',treeGroup='',treeScroll=0;
function onDetailsFocus(){if(window.innerWidth<=945&&!$('.stage-shell').classList.contains('expanded'))$('.details-panel').scrollIntoView({block:'nearest'})}
function treeResults(){
 const box=$('#tree-results');if(!box)return;
 const m=scene(),items=effectiveEntries(),q=treeQuery.trim();
 const row=e=>'<button class="tree-row" data-select="'+esc(e.id)+'"><span class="color-dot" style="--swatch:'+guide.categoryColor(e)+'"></span><span>'+esc(displayName(e))+(q&&e.record?.landmark?'<small class="result-note">'+esc(e.record.landmark[0])+' · note</small>':'')+(e.warning?' <span class="caution-mark" title="Source label under review">*</span>':'')+'</span>'+icon('chevron')+'</button>';
 if(q){
  const sorted=items.map(e=>({e,n:anatomy.score(e,q)})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
  const missingB2=/^((left|l)\s*b\s*2|b\s*2\s*left)$/i.test(q)&&[anatomy.C,anatomy.L].includes(m.root);
  if(missingB2){
   const s2=m.byId.get('vh-left-posterior-bronchopulmonary-segment');
   box.innerHTML='<p class="tree-hint" role="status">Left B2 has no separate surface in this reference. You can inspect its S2 territory or the upper lobar bronchus.</p>'+row(s2)+row(m.byId.get('vh-left-superior-lobar-bronchus'));return;
  }
  box.innerHTML='<p class="tree-hint" role="status">'+(sorted.length?sorted.length+' matching '+(sorted.length===1?'structure':'structures'):'No match in this view.')+'</p>'+sorted.map(x=>row(x.e)).join('')+'<button data-action="search-all" class="detail-more">'+icon('search')+'Search across all models</button>';return;
 }
 const groups=new Map();
 for(const e of items){const key=state.mode==='lobes'?anatomy.lobes[anatomy.segmentData.get(e.id).lobe]:guide.group(e);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(e)}
 const keys=[...groups.keys()].sort((a,b)=>guide.groupOrder.indexOf(a)-guide.groupOrder.indexOf(b));
 box.innerHTML=keys.map(k=>{
  const members=groups.get(k),open=treeGroup===k||keys.length===1||items.length<12;
  members.sort((a,b)=>{const x=anatomy.segmentData.get(a.id),y=anatomy.segmentData.get(b.id);return x&&y?y.side.localeCompare(x.side)||x.i-y.i:a.name.localeCompare(b.name)});
  return '<details class="tree-set" '+(open?'open':'')+'><summary>'+icon('chevron')+'<span>'+esc(k)+'</span><small>'+members.length+'</small></summary>'+members.map(row).join('')+'</details>';
 }).join('');
}
function browse(){
 const m=scene(),info=state.lobe?'Each color marks a segment of the '+anatomy.lobes[state.lobe].toLowerCase()+'. The model shows outer surfaces only. Select one to explore its airway and blood supply.':guide.options[state.mode][3];
 const n=effectiveEntries().length;
 $('.details-heading').innerHTML=icon('library')+'<h2>Structures</h2><span class="tree-total">'+n+'</span><button class="ghost square" data-action="model-record" title="About this model" aria-label="About this model">'+icon('info')+'</button>';
 $('#detail').innerHTML='<div class="tree-top"><label>'+icon('search')+'<input id="tree-search" type="search" aria-label="Find a structure in this model" placeholder="'+(isHra()?'Find a structure…':'Search this model…')+'" value="'+esc(treeQuery)+'"></label></div>'+(info?'<p class="mode-help">'+esc(info)+'</p>':'')+'<div id="tree-results"></div>';
 treeResults();$('#detail').scrollTop=treeScroll;
}
function showPreset(mode='all',lobe=''){
 if(!guide.options[mode])return;
 state.tour=null;renderTour();state.mode=mode;state.lobe=lobe;
 state.mask={tissue:true,arteries:true,veins:true,airways:true,bones:false,skin:false};
 treeQuery='';treeGroup='';treeScroll=0;readingTab='overview';
 viewer.setLayers(state.mask);guide.apply(viewer,scene(),mode,lobe);action('orbit');
 renderPresets();layers();select(scene().root);window.refreshCardiaViews?.();
}
function renderPresets(){
 const host=$('#quick-views'),actions=guide.modes[state.scene];
 $('#stage-title').textContent=anatomy.lobes[state.lobe]||scene().title;
 $('#reveal').hidden=state.mode!=='all';
 host.hidden=!actions;
 if(!actions){host.replaceChildren();return}
 host.innerHTML='<div class="preset-strip" role="group" aria-label="Anatomical views">'+actions.map(k=>'<button data-preset="'+k+'" aria-pressed="'+(state.mode===k)+'">'+guide.options[k][0]+'</button>').join('')+'</div>'+
 (state.mode==='lobes'?'<div class="lobe-strip" aria-label="Select lobe"><button data-lobe="" aria-pressed="'+(!state.lobe)+'">Both lungs</button>'+Object.entries(anatomy.lobes).map(([k,v])=>'<button data-lobe="'+k+'" title="'+v+'" aria-label="'+v+'" aria-pressed="'+(state.lobe===k)+'"><i class="color-dot" style="--swatch:'+guide.lobeColors[k]+'"></i>'+k+'</button>').join('')+'</div>':'');
 $('#reveal').hidden=state.mode!=='all';
}
function details(){
 const e=selected();if(!e)return;
 const m=scene(),r=record(state.scene,e),root=e.id===m.root,marked=isSaved(state.scene,e.id);
 $('.saved-count').textContent=saved.length;
 $('.jump-record').hidden=root||!!state.tour;
 $('.jump-record span').textContent=root?'':displayName(e);
 $('#expanded-info').hidden=root;$('#expanded-info').textContent=root?'':displayName(e)+' · '+e.summary;
 $('#detail').classList.toggle('browsing',root&&!state.tour);
 if(root&&!state.tour)return browse();
 const sideTab=(id,label)=>'<button data-record-tab="'+id+'" aria-pressed="'+(readingTab===id)+'">'+label+'</button>';
 const other=r.counterpart||e.counterpart;
 const readAll='<button class="detail-more" data-action="read-structure">'+icon('book')+'Full structure record</button>';
 const actions=root?'':'<div class="record-actions"><button class="isolate-btn" data-action="isolate" aria-pressed="'+!!viewer.isolated+'">'+icon('target')+'<span>'+(viewer.isolated?'Show context':'Isolate')+'</span></button>'+(isHra()?'<button class="isolate-btn" data-action="slice-part">'+icon('layers')+'View slice</button>':'')+'</div>';
 let content;
 const caution=e.warning?'<div class="caution"><strong>Source label under review</strong><p>'+esc(e.warning)+'</p></div>':'';
 const relatives=e.related.filter(k=>m.byId.has(k));
 const related=relatives.map(id=>dButton(id)).join('');
 const abbr=anatomy.abbr[other?.id||e.id];
 const referenceLink=!m.isRef?Object.entries(sceneMap).flatMap(([key,s])=>key===anatomy.C?[]:s.items.filter(t=>t.record?.counterpart?.scene===state.scene&&t.record.counterpart.id===state.id).map(t=>[key,t.id]))[0]:null;
 const shunt=other&&sceneMap[other.scene]?.byId.has(other.id)?[other.scene,other.id]:referenceLink;
 const cross=shunt?'<button class="related change-edition" data-open="'+esc(shunt.join('|'))+'">'+icon('layers')+(other?'Open teaching model':'Open reference model')+icon('chevron')+'</button>':'';
 const seg=anatomy.segmentData.get(e.id);
 const supply=seg&&sceneMap.lungs.byId.has(seg.artery)?'<button class="related change-edition" data-open="lungs|'+seg.artery+'">'+icon('layers')+'Arterial supply · '+seg.arterialCode+' (teaching model)'+icon('chevron')+'</button>':'';
 const surfaceNote=seg?.tissue?'<p class="segment-note">This reference shows the outer surface of the segment. Internal boundaries and small vessels are not resolved.</p>':'';
 const lab=/pulmonary-arter|pulmonary-trunk|pulmonary-vein/.test(e.id)?['pvr','Pulmonary resistance']:e.layer==='airways'||anatomy.segmentData.has(e.id)?['vent','Alveolar ventilation']:/atrium|ventricle|valve|aorta|septum/.test(e.id)?['loop','ECG & pressure–volume']:['oxygen','Oxygen delivery'];
 if(readingTab==='physiology')content='<h4>How it works</h4>'+paragraphs(r.physiology||e.role)+'<button class="related" data-lab="'+lab[0]+'">'+icon('flow')+lab[1]+icon('chevron')+'</button>'+readAll;
 else if(readingTab==='anatomy')content='<h4>Course & relationships</h4>'+paragraphs(r.course||e.location)+paragraphs(r.relationship||e.role)+landmarkCard(r)+(r.variation?'<h4>Variation</h4>'+paragraphs(r.variation):'')+readAll;
 else if(readingTab==='evidence')content=review.source(e,state.scene);
 else content=paragraphs(e.summary)+surfaceNote+(r.landmark?'<button class="nearby" data-record-tab="anatomy">'+icon('target')+'<span>'+esc(r.landmark[0])+'<small>Landmark note</small></span>'+icon('chevron')+'</button>':'')+readAll+'<div class="detail-section">'+(related?'<h4>Related anatomy</h4>'+related:'')+supply+cross+'</div>';
 $('.details-heading').innerHTML='<button class="detail-back" data-action="structure-list">'+icon('back')+'Structures</button><button class="back-to-model" data-action="view-model">'+icon('target')+'View 3D</button><button class="save-entity ghost '+(marked?'saved-item':'')+'" data-action="save" aria-pressed="'+marked+'" title="Bookmark structure" aria-label="'+(marked?'Unsave ':'Save ')+esc(e.name)+'">'+icon('bookmark')+'</button>';
 const subtitle=e.code||[e.type,abbr].filter(Boolean).join(' · ');
 $('#detail').innerHTML='<div class="detail-lead"><div class="type-name"><i></i>'+esc(subtitle)+'</div><h3 class="entity-title">'+esc(e.name)+'</h3>'+(!m.isRef&&e.latin?'<p class="latin">'+esc(e.latin)+'</p>':'')+'</div>'+actions+'<div class="record-tabs">'+sideTab('overview','Overview')+sideTab('anatomy','Anatomy')+sideTab('physiology','Physiology')+sideTab('evidence','Sources')+'</div><div class="record-pane">'+caution+content+'<button class="revision-link" data-action="note">'+icon('book')+'Add review note</button></div>';
 $('#detail').scrollTop=0;
}
let pinRecords=[];
function refreshPins(){
 const m=scene(),items=state.id===m.root?guide.candidates(m,state.mode,state.lobe,viewer.reveal):[[state.id,guide.labelFor(selected()),0,0]];
 pinRecords=items.filter(([id])=>state.mask[m.byId.get(id)?.layer]&&state.labels);
 $('.callout-labels').innerHTML=pinRecords.map(([id,name])=>{
  const seg=anatomy.segmentData.get(id),lobe=seg?.tissue&&name===anatomy.lobes[seg.lobe];
  return '<button hidden class="callout" '+(lobe?'data-lobe="'+seg.lobe+'"':'data-select="'+esc(id)+'"')+' title="'+esc(lobe?name:m.byId.get(id).name)+'">'+esc(name)+'</button>';
 }).join('');
 $('.callout-lines').innerHTML=pinRecords.map(()=>'<g style="display:none"><path/><circle r="3.5"/></g>').join('');
 viewer.requestDraw();
}
let lastReveal=false;
function updatePins(){
 if(!viewer||state.page!=='explorer')return;
 if(lastReveal!==viewer.reveal){lastReveal=viewer.reveal;refreshPins()}
 const solo=$('[data-action="isolate"]');if(solo){solo.setAttribute('aria-pressed',!!viewer.isolated);solo.lastChild.textContent=viewer.isolated?'Show context':'Isolate'}
 const view=viewer.getView();$('#orientation').value=view;
 const axes={Anterior:['R','L'],Posterior:['L','R'],'Left lateral':['A','P'],'Right lateral':['P','A']};
 const yaw=(viewer.yaw%360+360)%360;
 const horizontal=([0,90,180,270].find(a=>Math.abs(a-yaw)<12)??(yaw>348?0:-1));
 const markers=$('#side-markers'),pair=axes[({0:'Anterior',90:'Right lateral',180:'Posterior',270:'Left lateral'})[horizontal]];
 const orientationKey=view+horizontal;
 if(markers.dataset.view!==orientationKey){markers.dataset.view=orientationKey;markers.innerHTML=pair?'<span>'+pair[0]+'</span><span>'+pair[1]+'</span>':''}
 const wrap=$('#canvas-wrap'),w=wrap.clientWidth,h=wrap.clientHeight;
 if(!w||!h)return;
 const btns=$$('.callout'),groups=$$('.callout-lines g');
 const occupied=[],names=new Set(),points=viewer.visiblePins||new Map(),max=w<460?3:w<570?4:5;
 const items=pinRecords.map(([id,name,side,delta],i)=>({id,name,side,delta,i,p:points.get(id)}));
 for(const [i,b] of btns.entries()){b.hidden=true;groups[i].style.display='none'}
 if(!state.labels||viewer.interacting)return;
 // Prefer the widest visible part of a lobe over a sliver near a fissure.
 const best=new Map();
 for(const it of items)if(it.p&&it.p.y>=12&&it.p.y<=h-15&&(!best.has(it.name)||it.p.area>best.get(it.name).p.area))best.set(it.name,it);
 const chosen=[...best.values()].filter(item=>{
  if(!item.p||names.has(item.name)||names.size>=max)return false;
  if(item.p.y<12||item.p.y>h-15)return false;
  names.add(item.name);return true;
 });
 for(const t of chosen){
  if(!t.side)t.side=t.p.x<w*.5?-1:1;
 }
 for(const side of [-1,1]){
  const list=chosen.filter(t=>t.side===side).sort((a,b)=>a.p.y-b.p.y);
  for(const [order,{p,i,delta,id}] of list.entries()){
   const btn=btns[i],g=groups[i];btn.hidden=false;
   const margin=w<460?8:Math.max(20,w*.046),bw=btn.offsetWidth,bh=btn.offsetHeight;
   let tx=side<0?margin:w-margin-bw;
   const minY=w<520?47:45,maxY=h-55-bh;
   let ty=Math.max(minY,Math.min(maxY,p.y-bh*.5+(delta||0)*h*.45+(p.y<h*.48?-1:1)*Math.min(42,h*.078)));
   // Keep the endpoint and the label separate even on a narrow display.
   if((side===-1&&p.x<tx+bw+14)||(side===1&&p.x>tx-14))ty=Math.max(minY,Math.min(maxY,p.y+(p.y<h*.55?-1:1)*58-bh*.5));
   ty=Math.max(minY,Math.min(maxY-(list.length-1-order)*(bh+9),ty));
   for(const b of occupied)if(tx<b.x+b.w+10&&tx+bw>b.x-10&&Math.abs(ty-b.y)<b.h+9)ty=b.y+b.h+9;
   if(ty>maxY+1||p.x>=tx-4&&p.x<=tx+bw+4&&p.y>=ty-4&&p.y<=ty+bh+4){btn.hidden=true;continue}
   occupied.push({x:tx,y:ty,w:bw,h:bh});
   btn.style.transform='translate('+Math.round(tx)+'px,'+Math.round(ty)+'px)';
   const end=side<0?tx+bw:tx,ey=ty+bh/2,bend=end-side*Math.min(22,Math.abs(p.x-end)*.25);
   g.style.display='';g.firstElementChild.setAttribute('d','M'+p.x.toFixed(1)+' '+p.y.toFixed(1)+' L'+bend.toFixed(1)+' '+ey.toFixed(1)+' H'+end.toFixed(1));
   g.lastElementChild.setAttribute('cx',p.x);g.lastElementChild.setAttribute('cy',p.y);
  }
 }
}
function circuitArt(kind){
 const frame='<svg viewBox="0 0 80 80" fill="none" aria-hidden="true"><g stroke="currentColor" opacity=".10" stroke-width=".55"><path d="M0 12h80M0 28h80M0 44h80M0 60h80M12 0v80M28 0v80M44 0v80M60 0v80"/></g>';
 if(kind==='tree')return frame+'<g stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M38 7v17c0 8-8 11-12 17l-7 12M43 7v17c0 8 8 11 12 17l7 12" stroke-width="3"/><path d="M38 13h5m-5 5h5m-5 5h5m-13 14-10 3-5 7m12-5 2 11-4 11m-6-12-7 6m15-5 6 5m18-20 10 2 7 7m-12-4-1 11 5 12m5-12 7 6m-16-3-6 5" stroke-width="2"/><path d="m21 40-5-2m9 26-4 5m2-11-5 3m-5-4-3 4m16-7 5 7m20-23 4-4m9 11 5-1m-7 16 5 4m-14-10-5 5m24 0 3 4M39 30l-5 12m9-10 3 12" stroke-width="1.2"/></g></svg>';
 if(kind==='vessel')return frame+'<g stroke-linecap="round"><path d="M21 83c26-21 16-40 34-64L65-1" stroke="currentColor" stroke-width="9"/><path d="M34 81c22-26 11-44 26-61l15-21" stroke="var(--a-2)" stroke-width="5"/><path d="M40 55 28 43 13 40m30 4L26 22m26 5-3-18m-15 57-19-3-8 8m41-23 17-9 8-12m-22 29 17 4 8 10" stroke="currentColor" stroke-width="4"/><path d="m28 43-2-10m-1-9-11-5m38 12 10 2m-15 23 10 8m8-25 8 1M38 53c4-13 4-23 14-34" stroke="var(--a-2)" stroke-width="2"/></g></svg>';
 return frame+'<g stroke-linejoin="round" stroke-linecap="round"><path d="M37 66C24 62 16 51 17 37c1-11 9-16 16-15 2-6 0-12-3-16m7 58c12-4 23-13 25-25 2-9-2-18-9-21" stroke="currentColor" stroke-width="3.3"/><path d="M26 28c5-5 11-3 15 1l8-12 11-6m-18 17c-2-8-1-16 2-23m2 12 7-10M22 39c4-2 10-1 15 2l8-14m-8 14c-7 6-6 15 1 24m-4-19 9 7m0-18 11 4 2 10m-25-9-7 6m16-18-13 1" stroke="var(--a-2)" stroke-width="2.1"/><path d="M19 34c-5 16 8 27 14 30m8-27-5 8m3-3 8 5m-6 7 5 3" stroke="currentColor" stroke-width="1.3"/></g></svg>';
}
function pathCard(p,i){return '<button class="path-card '+p.theme+'" data-tour="'+i+'"><span class="path-art">'+circuitArt(p.art)+'</span><span><h3>'+p.title+'</h3><p>'+p.desc+'</p><span class="path-meta">'+icon('flow')+p.steps.length+' steps</span></span>'+icon('chevron')+'</button>'}
$('#pathway-cards').innerHTML=atlasPaths.slice(0,3).map(pathCard).join('');
const pages=['explorer','bedside','sections','clinical','practical','physiology','study','index'];
let studyMode='learn', clinicalMode='cases';
function renderClinicalHub(mode, route=[]){
 clinicalMode=mode==='perfusion'?'perfusion':'cases';
 const el=$('#clinical-page');
 if(!el.children.length){
  el.innerHTML='<header class="pageintro"><div><h1>Clinical imaging</h1><p>Read cardiopulmonary scans and compare regional myocardial perfusion.</p></div></header><div class="workspace-switch" aria-label="Clinical imaging tool"><button data-clinical-mode="cases">Image cases & localization</button><button data-clinical-mode="perfusion">Myocardial perfusion</button></div><div id="cardia-casework"></div><div id="cardia-perfusion" hidden></div>';
 }
 $$('[data-clinical-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.clinicalMode===clinicalMode));
 const cases=$('#cardia-casework'), perfusion=$('#cardia-perfusion');
 cases.hidden=clinicalMode!=='cases';perfusion.hidden=!cases.hidden;
 if(!cases.hidden&&!cases.children.length)renderCardiaClinical(cases);
 if(!perfusion.hidden&&!perfusion.children.length)renderCardiaPerfusion(perfusion);
}
function navigate(page,update=true,route=[]){
 if(!pages.includes(page))page='explorer';
 state.page=page;
 for(const p of pages)$('#'+p+'-page').hidden=p!==page;
 $$('.workspace-nav [data-page]').forEach(a=>{a.classList.toggle('active',a.dataset.page===page);if(a.dataset.page===page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(update&&location.hash!=='#'+page)history.pushState(null,'','#'+page);
 if(page==='physiology'&&!$('#physiology-page').children.length)renderPhysiologyLab($('#physiology-page'));
 if(page==='practical'&&!$('#practical-page').children.length)renderCardiaPractical($('#practical-page'));
 if(page==='sections'){
  const opt={};if(route[0])opt.organ=route[0];if(route[1])opt.plane=route[1];if(route[3])opt.id=route[3];if(route[2]!==undefined&&route[2]!=='')opt.depth=Number(route[2]);
  if(!$('#sections-page').children.length)renderCardiaSections($('#sections-page'),opt);
  else if(route.length)window.openCardiaSection?.(opt);
 }
 if(page==='clinical')renderClinicalHub(route[0]||clinicalMode,route);
 if(page==='index')renderIndex();
 if(page==='study'){
  if(route[0])studyMode=route[0]==='quiz'?'quiz':'learn';
  renderStudy();
  if(route[0]&&route[0]!=='quiz')window.openCardiaLearningTool?.(route[0]==='lesson'?'lessons':route[0],route[1]);
 }
 if(page==='explorer'){
  viewer.requestDraw();
  if(update&&scene()?.byId.has(state.id))history.replaceState(null,'',state.tour?'#pathway/'+state.tour.i+'/'+state.tour.n:'#explorer/'+state.scene+'/'+state.id);
 }
 window.dispatchEvent(new CustomEvent('cardia:navigate',{detail:{page,route}}));
 window.scrollTo(0,0);
}
function renderIndex(){
 $('#index-page').innerHTML='<header class="pageintro"><div><h1>Structure index</h1><p>Search anatomical names, Latin terms, regions, or functions. Select an entry to find it in 3D.</p></div></header><div class="index-tools"><label class="searchbox">'+icon('search')+'<input type="search" id="structure-search" placeholder="Search structures…" aria-label="Search structures" value="'+esc(state.query)+'"></label><div class="filterbar">'+qFilters.map(f=>'<button data-filter="'+esc(f)+'" class="tag-btn '+(f===state.filter?'active':'')+'" aria-pressed="'+(f===state.filter)+'">'+f+'</button>').join('')+'</div></div><p class="resultcount" id="result-count" aria-live="polite"></p><div class="index-results" id="results"></div>';const toolbar=document.createElement('div');toolbar.className='index-collection';
 toolbar.innerHTML='<label>Representation <select class="select-control" id="collection">'+['All representations','Teaching','Human Reference Atlas','BodyParts3D'].map(k=>'<option '+(k===collection?'selected':'')+'>'+k+'</option>').join('')+'</select></label>'+(regionFilter?'<button class="tag-btn" data-action="clear-region">'+esc(sceneMap[regionFilter].title)+' '+icon('x')+'</button>':'');
 $('.index-tools').after(toolbar);
 indexResults();
}
function entryRow(e,sc){return '<button class="index-row" data-open="'+sc+'|'+esc(e.id)+'"><span class="color-dot" style="--swatch:'+structureColor(e)+'"></span><span><strong>'+esc(e.name)+'</strong><small>'+(sceneMap[sc].sourceGroup||'Teaching')+' · '+esc(sceneMap[sc].region)+' · '+esc(e.type)+'</small></span>'+icon('chevron')+'</button>'}
function indexResults(){
 const n=v=>String(v??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),q=n(state.query.trim());
 const coll=x=>sceneMap[x.scene].sourceGroup||'Teaching';
 const pool=regionFilter==='ref-chest'?sceneMap['ref-chest'].items.map(e=>({...e,scene:'ref-chest'})):all;
 const results=pool.filter(x=>(!regionFilter||x.scene===regionFilter)&&(collection==='All representations'||coll(x)===collection)&&(state.filter==='All models'||sceneMap[x.scene].short===state.filter)&&anatomy.score(x,q,[x.location,x.role,x.summary].join(' '))).sort((a,b)=>anatomy.score(b,q)-anatomy.score(a,q)||a.name.localeCompare(b.name));
 $('#result-count').textContent=results.length+' model '+(results.length===1?'entry':'entries');
 $('#results').innerHTML=results.length?results.map(x=>entryRow(x,x.scene)).join(''):'<p class="empty">No matching structures. Try another name, region, or representation.</p>';
}
function openEntry(sc,id){if(!sceneMap[sc]?.byId.has(id))return;closeDialog();navigate('explorer');history.replaceState(null,'','#explorer/'+sc+'/'+id);state.tour=null;renderTour();viewer.reset();loadScene(sc,id,undefined,true);if(window.innerWidth<671)document.querySelector('.stage-shell').scrollIntoView({block:'start'})}
function showDialog(title,html){$('#dialog').classList.toggle('wide-record',title===selected()?.name);$('#dialog-title').textContent=title;$('#dialog-body').innerHTML=html;if(!$('#dialog').open)$('#dialog').showModal();$('#dialog').scrollTop=0}
function closeDialog(){if($('#dialog').open)$('#dialog').close()}
function startTour(i){
 const p=atlasPaths[i];if(!p)return;closeDialog();navigate('explorer');state.tour={i,n:0};tourStep();
}
function tourStep(){
 const {i,n}=state.tour,st=atlasPaths[i].steps[n];history.replaceState(null,'','#pathway/'+i+'/'+n);viewer.reset();loadScene(st.scene,st.id,st.view);renderTour();
 // Keep both the model and its guided annotation in reach on small screens.
 if(window.innerWidth<=945)document.querySelector('.stage-shell').scrollIntoView({block:'start'});else $('#tour').scrollIntoView({behavior:'instant',block:'nearest'});
}
function renderTour(){
 const el=$('#tour');document.body.classList.toggle('flow-active',!!state.tour);el.hidden=!state.tour;if(!state.tour){el.innerHTML='';return}
 const {i,n}=state.tour,p=atlasPaths[i],st=p.steps[n],e=sceneMap[st.scene].byId.get(st.id);
 el.innerHTML='<div class="tour"><div class="tour-text"><small>'+esc(p.title.toUpperCase())+' · STEP '+(n+1)+' OF '+p.steps.length+'</small><h3>'+esc(e.name)+'</h3><p>'+esc(st.text)+'</p></div><div class="action-row"><button class="outline" data-action="prev-step" '+(n===0?'disabled':'')+'>Back</button><button class="solid" data-action="next-step">'+(n===p.steps.length-1?'Finish pathway':'Next step')+'</button></div><button data-action="end-tour" aria-label="Close pathway" title="Close pathway" class="ghost square">'+icon('x')+'</button></div>';
}
function startQuiz(){
 const pool=atlasQuiz.map((q,i)=>i).filter(i=>state.quizFilter==='Mixed systems'||atlasQuiz[i][0]===state.quizFilter);
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
 state.quiz={items:pool.slice(0,6),n:0,answers:[],done:false};
}
function renderStudy(){
 const host=$('#study-page');
 const header='<header class="pageintro"><div><h1>Study room</h1><p>Study cardiopulmonary anatomy, test your recall, and revisit what you missed.</p></div></header><div class="workspace-switch" aria-label="Study room tools"><button data-study-mode="learn" aria-pressed="'+(studyMode==='learn')+'">Learning library</button><button data-study-mode="quiz" aria-pressed="'+(studyMode==='quiz')+'">Knowledge check</button></div>';
 if(studyMode==='learn'){
  if(!host.querySelector('#cardia-learning')){host.innerHTML=header+'<div id="cardia-learning"></div>';renderCardiaLearning($('#cardia-learning'))}
  return;
 }
 if(!state.quiz)startQuiz();
 const quiz=state.quiz,idx=quiz.items[quiz.n],q=atlasQuiz[idx],answered=quiz.answers.length>quiz.n;
 const score=quiz.answers.filter((ans,i)=>atlasQuiz[quiz.items[i]][3]===ans).length;
 let content;
 if(quiz.done)content='<span class="study-count">KNOWLEDGE CHECK COMPLETE</span><h2>'+score+' of '+quiz.items.length+' correct</h2><p class="entity-text">Revisit the questions below, or start a fresh set.</p>'+quiz.items.map((item,i)=>{const x=atlasQuiz[item],hit=x[3]===quiz.answers[i];return '<div class="detail-section"><h4>'+icon(hit?'check':'x')+esc(x[1])+'</h4><p class="entity-text">'+esc(x[4])+'</p><button class="detail-more" data-open="'+x[5]+'|'+x[6]+'">View structure '+icon('chevron')+'</button></div>'}).join('')+'<div class="action-row"><button class="solid" data-action="new-quiz">New knowledge check</button></div>';
 else content='<div class="progress"><span style="width:'+((quiz.n+(answered?1:0))/quiz.items.length*100)+'%"></span></div><span class="study-count">QUESTION '+(quiz.n+1)+' OF '+quiz.items.length+' · '+esc(q[0].toUpperCase())+'</span><h2>'+esc(q[1])+'</h2>'+q[2].map((a,i)=>'<button class="answer '+(answered?(i===q[3]?'good':i===quiz.answers[quiz.n]?'wrong':''):'')+'" data-answer="'+i+'" '+(answered?'disabled':'')+'><b>'+String.fromCharCode(65+i)+'</b>'+esc(a)+'</button>').join('')+(answered?'<div class="feedback" role="status"><strong>'+(quiz.answers[quiz.n]===q[3]?'Correct.':'Correct answer: '+esc(q[2][q[3]])+'.')+'</strong> '+esc(q[4])+'</div><div class="action-row"><button class="solid" data-action="next-question">'+(quiz.n===quiz.items.length-1?'See results':'Next question')+'</button><button class="outline" data-open="'+q[5]+'|'+q[6]+'">'+icon('cube')+'View structure</button></div>':'');
 host.innerHTML=header+'<div class="study-layout"><div class="study-control"><strong>Knowledge check</strong><select id="quiz-filter" aria-label="Knowledge check topic" class="select-control">'+['Mixed systems','Cardiovascular','Pulmonary'].map(x=>'<option '+(state.quizFilter===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div><div class="quiz-card">'+content+'</div></div>';
}
function modelExpanded(force){
 const shell=$('.stage-shell'),on=force??!shell.classList.contains('expanded');shell.classList.toggle('expanded',on);document.body.classList.toggle('is-expanded',on);const b=$('[data-action="expand"]');b.title=on?'Exit expanded view':'Expand model';b.setAttribute('aria-label',b.title);b.innerHTML=icon(on?'x':'expand');if(on)$('#model').focus({preventScroll:true});viewer.requestDraw();
}
function quickGuide(){
 showDialog('Quick guide','<p>Start with Trace blood flow for a guided tour. To explore on your own, select a model or search Structures by name or abbreviation, such as LAD, S6 or B6.</p><ul class="guide-list"><li><b>Rotate</b><span>Drag with a mouse or one finger, or focus the model and press the arrow keys.</span></li><li><b>Zoom</b><span>Scroll, pinch, or use the magnifying glasses. The <kbd>+</kbd> and <kbd>−</kbd> keys also work.</span></li><li><b>Pan</b><span>Select the hand tool and drag. Use Reset view to return to the starting position.</span></li><li><b>Reveal</b><span>Switch layers off to reveal deeper structures. Your selection turns amber and its surroundings fade. Select Isolate to enlarge one part or View slice to see a cross-section through it.</span></li><li><b>Learn</b><span>Open Sections to cut through a reference model. Clinical imaging has published scans and an interactive perfusion model. Use Practice lab for animated pathway traces and specimen identification, or Study room for lessons, flashcards and quizzes. Bookmarks and learning progress stay in this browser.</span></li><li><b>Review</b><span>Open Sources to inspect a structure’s origin. Add a review note and use Review to download your observations. Notes stay in this browser.</span></li></ul><p>Left and right refer to the person in the model. In the anterior view, their left is on your right.</p><button class="outline" data-action="references">'+icon('book')+'Model notes &amp; references</button>');
}
function references(){
 const refs=[['19-1-heart-anatomy','Heart anatomy'],['19-2-cardiac-muscle-and-electrical-activity','Cardiac muscle and electrical activity'],['20-5-circulatory-pathways','Circulatory pathways'],['22-1-organs-and-structures-of-the-respiratory-system','Respiratory structures'],['22-2-the-lungs','Lung anatomy'],['22-4-gas-exchange','Gas exchange']];
 const native=Object.values(atlasMeshes).reduce((a,s)=>a+s.parts.length,0),teaching=Object.values(records).reduce((a,s)=>a+Object.keys(s).length,0);
 showDialog('Atlas coverage & references','<p>Explore '+teaching+' annotated teaching entries and '+native+' selectable reference entries across the heart, lungs, and five vascular regions. Counts refer to entries in views. Paired structures, variants, and repeated representations are identified separately.</p><h3>Geometry collections</h3>'+Object.values(atlasSources).map(s=>'<div class="dataset-note"><strong>'+esc(s.title)+' · '+s.version+'</strong>'+paragraphs(s.creators.join(', '))+links([{title:'Publisher record and license',url:s.url}])+'</div>').join('')+'<h3>Coverage and review</h3>'+paragraphs('Human Reference Atlas organs share one Visible Human Male frame. BodyParts3D uses a separate adult male anatomical framework. The two collections are displayed separately. The procedural models explain branches, tissue layers, and microscopic relationships at teaching scales. Geometry and text in this edition have not undergone independent clinical review.')+paragraphs('Individual branching, drainage, and segment boundaries vary. Some source entries represent sets of branches. Four HRA crosswalk identifiers were withheld where they conflict with the publisher’s node names. Two abdominal BodyParts3D elements classified as a pulmonary branch were excluded pending resolution.')+'<h3>Teaching colors</h3>'+paragraphs('In the default palette, blue and red on vessels indicate relative oxygenation. Amber marks the current selection. Other palettes group by structure type. They do not indicate vessel wall color. Pulmonary arteries and veins therefore reverse the usual systemic color pattern. Some tissues and airways are given contrasting colors to expose boundaries.')+'<h3>Physiology and anatomy</h3>'+paragraphs('Each structure record links its supporting literature. The physiology lab lists the assumptions for each calculation and diagram.')+refs.map(([u,t])=>links([{title:t,url:rootURL+u}])).join(''));

}
function action(a){
 if(a==='open-sections'||a==='slice-part'){
  const organ=state.scene===anatomy.C?'chest':(scene().base||state.scene)==='lungs'||state.scene==='alveoli'?'lungs':'heart';
  const id=a==='slice-part'?state.id:'';
  navigate('sections',true,[organ,id?'axial':'','',id]);return;
 }
 if(a==='view-model')return $('.stage-shell').scrollIntoView({block:'start'});
 if(a==='view-record')return $('.details-panel').scrollIntoView({block:'start'});
 if(a==='review'||a==='note')return review.open(a==='note');
 if(a==='search-all')return atlasUtilities.search(treeQuery);
 if(a==='start-flow')return startTour(guide.flowIndex);
 if(a==='model-record')return showDialog(scene().title,recordBody(scene().byId.get(scene().root))+'<button class="outline" data-action="source-info">Model sources</button>');
 if(a==='structure-list'){state.tour=null;renderTour();if(viewer.isolated)showPreset(state.mode,state.lobe);history.replaceState(null,'','#explorer');select(scene().root);return}
 if(a==='color-key')return showDialog('Reading the model','<h3>Default vessel colors</h3><p>Red shows relatively oxygen-rich blood. Blue shows relatively oxygen-poor blood. These are teaching colors. Arteries carry blood away from the heart, veins toward it. Pulmonary arteries are blue and pulmonary veins are red.</p><p>Bronchial arteries supply the lung tissue from the systemic circulation. They are distinct from pulmonary arteries.</p><h3>Selection and orientation</h3><p>Amber identifies your selection. Other parts fade so you can see it in place. Choose Isolate to enlarge it or Structures to return to the full list.</p><p>R and L refer to the person in the model. A means anterior and P means posterior. In a front view, the person’s right is on your left.</p><p>Alternative palettes under View controls group vessels by type. The lobe view uses different colors to separate territories.</p>');

 if(a==='global-search')return atlasUtilities.search();
 if(a==='classroom')return atlasUtilities.classroom();
 if(a==='guide')return quickGuide();if(a==='references')return references();if(a==='close')return closeDialog();
 if(a==='saved')return showDialog('Saved structures',saved.length?saved.map(o=>entryRow(sceneMap[o.scene].byId.get(o.id),o.scene)).join(''):'<p>Your saved list is empty. Select the bookmark in Structure details to keep a structure here.</p>');
 if(a==='save'){const old=isSaved(state.scene,state.id);saved=old?saved.filter(x=>x.scene!==state.scene||x.id!==state.id):[...saved,{scene:state.scene,id:state.id}];persistSaves();details();return say(selected().name+(old?' removed from saved structures.':' saved.'))}
 if(a==='read-structure'){const e=selected();return showDialog(e.name,recordBody(e)+'<div class="record-footer"><button class="outline" data-action="permalink">'+icon('bookmark')+'Link to this structure</button></div>')}
 if(a==='permalink'){
  const url=new URL(location.href);url.hash=structureHash(true);
  showDialog('Link to this structure',paragraphs('This link opens '+selected().name+' in its model. Access follows the site’s sharing settings.')+'<input class="permalink" aria-label="Structure link" readonly value="'+esc(url.href)+'">');
  const field=$('.permalink');field.select();return;
 }
 if(a==='source-info')return sourceInfo();
 if(a==='clear-region'){regionFilter='';return renderIndex()}
 if(a==='browse-model'){state.filter=scene().short;collection=scene().sourceGroup||'Teaching';regionFilter=state.scene;state.query='';return navigate('index')}
 if(a==='dismiss-status'){$('#model-status').hidden=true;return}
 if(a==='reveal'){if(viewer.isolated)viewer.isolate(false);if(state.id!==scene().root)action('structure-list');viewer.reveal=!viewer.reveal;$('#reveal').setAttribute('aria-pressed',viewer.reveal);viewer.requestDraw();window.refreshCardiaViews?.();return}
 if(a==='all-paths')return showDialog('Guided pathways',atlasPaths.map(pathCard).join(''));
 if(a==='expand')return modelExpanded();
 if(a==='isolate'){viewer.isolate(!viewer.isolated);return say(viewer.isolated?'Showing only '+selected().name:'Showing the whole model')}
 if(a==='labels'){state.labels=!state.labels;const el=$('[data-action="labels"]');el.classList.toggle('enabled',state.labels);el.setAttribute('aria-pressed',state.labels);return refreshPins()}
 if(a==='pan'||a==='orbit'){state.pan=a==='pan';viewer.setPanMode(state.pan);$('.tool[data-action="pan"]').classList.toggle('active',state.pan);$('.tool[data-action="orbit"]').classList.toggle('active',!state.pan);$('.drag-hint').innerHTML=icon('mouse')+'Drag to '+(state.pan?'pan':'rotate');return}
 if(a==='zoomin'||a==='zoomout')return viewer.zoomBy(a==='zoomin'?1.2:1/1.2);
 if(a==='reset'){if(state.tour){tourStep();return}showPreset();return say('View reset.')}
 if(a==='end-tour'){state.tour=null;renderTour();history.replaceState(null,'','#explorer/'+state.scene+'/'+state.id);details();return}
 if(a==='prev-step'&&state.tour?.n>0){state.tour.n--;return tourStep()}
 if(a==='next-step'&&state.tour){const t=state.tour,p=atlasPaths[t.i];if(t.n<p.steps.length-1){t.n++;return tourStep()}action('end-tour');return showDialog('Pathway complete','<p>You completed <strong>'+esc(p.title)+'</strong>. You can revisit the route or test your understanding in the Study room.</p><div class="action-row"><button class="solid" data-page="study">Open study room</button><button class="outline" data-action="all-paths">More pathways</button></div>')}
 if(a==='new-quiz'){startQuiz();return renderStudy()}
 if(a==='next-question'){const q=state.quiz;if(q.answers.length<=q.n)return;if(q.n<q.items.length-1)q.n++;else q.done=true;renderStudy()}
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
 if(d.page){closeDialog();navigate(d.page)}
 else if(d.preset)showPreset(d.preset);
 else if(d.lobe!==undefined)showPreset('lobes',d.lobe);
 else if(d.lab){navigate('physiology');$('[data-ph-tab="'+d.lab+'"]')?.click()}
 else if(d.clinicalMode){renderClinicalHub(d.clinicalMode);history.pushState(null,'','#clinical/'+d.clinicalMode)}
 else if(d.studyMode){studyMode=d.studyMode;renderStudy();history.pushState(null,'','#study/'+(studyMode==='quiz'?'quiz':'lessons'))}
 else if(d.scene||d.edition||d.retry){state.tour=null;renderTour();const k=d.edition||d.retry||preferred[d.scene];if(d.edition)preferred[sceneMap[k].base||k]=k;viewer.reset();loadScene(k,d.part||sceneMap[k].root,'Anterior')}
 else if(d.recordTab){readingTab=d.recordTab;details()}
 else if(d.select){state.tour=null;renderTour();select(d.select);if(b.closest('.callout-labels'))onDetailsFocus()}
 else if(d.layer){if(viewer.isolated)viewer.isolate(false);if(state.mask[d.layer]&&selected().layer===d.layer&&state.id!==scene().root){state.tour=null;renderTour();select(scene().root)}state.mask[d.layer]=!state.mask[d.layer];viewer.setLayers(state.mask);layers();refreshPins()}
 else if(d.open){const [s,id]=d.open.split('|');openEntry(s,id)}
 else if(d.tour!==undefined)startTour(Number(d.tour));
 else if(d.filter){state.filter=d.filter;regionFilter='';renderIndex()}
 else if(d.answer!==undefined){const q=state.quiz;if(q.answers.length===q.n){q.answers.push(Number(d.answer));renderStudy()}}
 else if(d.action)action(d.action);
});
document.addEventListener('input',e=>{if(e.target.id==='tree-search'){treeQuery=e.target.value;treeResults();$('#detail').scrollTop=0}if(e.target.id==='structure-search'){state.query=e.target.value;indexResults()}});
document.addEventListener('change',e=>{if(e.target.id==='collection'){collection=e.target.value;regionFilter='';renderIndex()}
 if(e.target.id==='region-picker'){const k=e.target.value;preferred.vessels=k;viewer.reset();loadScene(k);state.tour=null;renderTour()}
 if(e.target.id==='orientation')viewer.setView(e.target.value);if(e.target.id==='quiz-filter'){state.quizFilter=e.target.value;startQuiz();renderStudy()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='tree-search'&&treeQuery){e.preventDefault();$('#tree-results button')?.click()}if(e.key==='Escape'&&$('.stage-shell').classList.contains('expanded'))modelExpanded(false)});
$('#dialog').addEventListener('click',e=>{if(e.target===$('#dialog')){const r=$('#dialog').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()}});
function readRoute(){
 if(location.hash==='#main-content')return;
 const [page,...route]=location.hash.slice(1).split('/');const [key,id]=route;
 if(page==='pathway'&&/^\d+$/.test(key)&&atlasPaths[Number(key)]){const i=Number(key),steps=atlasPaths[i].steps,n=/^\d+$/.test(id)?Math.min(Number(id),steps.length-1):0;navigate('explorer',false);state.tour={i,n};tourStep();return}
 navigate(page||'explorer',false,route);
 if(state.page==='explorer'&&sceneMap[key]?.byId?.has(id)){viewer.reset();state.tour=null;renderTour();loadScene(key,id,undefined,true,route.slice(2))}
}
const atlasUtilities=bindAtlasTools({structureHash,all,sceneMap,viewState:()=>state,showDialog,closeDialog,navigate,openEntry,startTour,renderClinicalHub,learn:()=>{studyMode='learn';navigate('study')},quiz:()=>{studyMode='quiz';navigate('study')},esc});
bindCardiaViews(viewer,$('#atlas-view-options'),scene);
window.addEventListener('hashchange',readRoute);
const initial=location.hash;
loadScene('heart');
if(initial)history.replaceState(null,'',initial);
if(!initial)history.replaceState(null,'','#explorer');
readRoute();
if(!initial.startsWith('#pathway/')&&!(initial.startsWith('#explorer/')&&sceneMap[initial.split('/')[1]]?.byId?.has(initial.split('/')[2])))loadScene('ref-chest');
})();
