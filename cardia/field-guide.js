(() => {
'use strict';
const {C,H,L,segmentData,cardiac,coronary,lobes}=CardAnatomy;
const valve=id=>/valve|papillary/.test(id);
const lungTissue=id=>/bronchopulmonary-segment|hilum/.test(id);
const segmentColors=['#eb9f8d','#70b4bb','#d4a054','#b49bca','#dab8a0'];
const lobeColors={RUL:'#de9a92',RML:'#dba361',RLL:'#b584a6',LUL:'#d28c8a',LLL:'#957d9c'};
const shortNames={'vh-right-intermediate-bronchus':'Bronchus intermedius','vh-pulmonary-artery-r':'Right pulmonary artery','vh-pulmonary-artery-l':'Left pulmonary artery','vh-papillary-muscle-of-heart-anterior':'Papillary muscle*','vh-left-anterior-descending-artery':'LAD','vh-right-posterior-descending-artery':'Posterior descending artery'};
const labelFor=e=>segmentData.get(e.id)?.short||shortNames[e.id]||e.name;
const group=e=>{
 const id=e.id,seg=segmentData.get(id);
 if(seg)return seg.tissue?'Lung segments':'Segmental bronchi';
 if(id.startsWith('vh-')){
  if(coronary(id))return e.layer==='veins'?'Cardiac veins':'Coronary arteries';
  if(valve(id))return /valve/.test(id)?'Heart valves':'Papillary muscles';
  if(/hilum/.test(id))return 'Lung hila';
  if(e.layer==='tissue')return 'Chambers & septum';
  if(e.layer==='airways')return /cartilage/.test(id)?'Airway cartilage':'Central airways';
  return /pulmonary/.test(id)?'Pulmonary vessels':'Great systemic vessels';
 }
 return {tissue:'Tissue & landmarks',arteries:'Arteries',veins:'Veins',airways:'Airways'}[e.layer]||e.type;
};
const groupOrder=['Chambers & septum','Heart valves','Pulmonary vessels','Central airways','Lung segments','Segmental bronchi','Coronary arteries','Cardiac veins','Great systemic vessels','Papillary muscles','Lung hila','Airway cartilage'];
const options={
 all:['Overview',()=>true,'Anterior'],
 air:['Airways',e=>e.layer==='airways'&&!/cartilage|^vh-bronchus$/.test(e.id),'Anterior','Follow the main bronchi into each lobe. Cartilage and the overlapping airway composite are hidden.'],
 hilum:['Lung roots',e=>(/pulmonary/.test(e.id)&&e.layer!=='tissue')||/main-bronchus|trachea$|carina|lobar-bronchus|intermediate-bronchus|left-cardiac-atrium/.test(e.id)&&!/cartilage/.test(e.id),'Posterior','From behind, compare the main bronchi with the pulmonary arteries and the veins entering the left atrium.'],
 lobes:['Lobes',e=>segmentData.get(e.id)?.tissue,'Anterior','Choose a lobe to compare its segment surfaces. The lingula belongs to the left upper lobe.'],
 valves:['Valves',e=>valve(e.id)||/septum/.test(e.id),'Superior','Look down from the head. Compare the ventricular inlets with the two outflow valves. Chamber walls and vessels are hidden.'],
 coronary:['Coronaries',e=>coronary(e.id)||/ascending-aorta/.test(e.id),'Anterior','These are the available coronary surfaces. Some branches are grouped. Use the teaching heart to see a separately labeled circumflex artery.'],
 flow:['Pulmonary vessels',e=>/pulmonary/.test(e.id)&&e.layer!=='tissue'||/left-cardiac-atrium|heart-right-ventricle/.test(e.id),'Posterior','Trace the pulmonary trunk to the arteries and compare the four veins returning to the left atrium.'],
 chambers:['Chambers',e=>/ventricle$|atrium$|septum/.test(e.id)&&!coronary(e.id)&&!valve(e.id),'Anterior','The right ventricle faces you in anterior view. Rotate to the back to see the left atrium.']
};
const modes={[C]:['all','air','flow','lobes','valves','coronary'],[L]:['all','air','lobes','hilum'],[H]:['all','chambers','valves','coronary','flow']};
const labels={
 [C]:['trachea','right-anterior-bronchopulmonary-segment','aortic-arch','heart-right-ventricle','left-lingula-superior-bronchopulmonary-segment','right-lateral-bronchopulmonary-segment','heart-left-ventricle','left-cardiac-atrium','left-posterior-bronchopulmonary-segment','right-posterior-bronchopulmonary-segment','right-posterior-basal-bronchopulmonary-segment','left-posterior-basal-bronchopulmonary-segment'],
 [H]:['aortic-arch','superior-vena-cava','heart-left-ventricle','heart-right-ventricle','pulmonary-trunk','right-cardiac-atrium','left-cardiac-atrium','coronary-sinus'],
 [L]:['trachea','right-anterior-bronchopulmonary-segment','left-lingula-superior-bronchopulmonary-segment','right-lateral-bronchopulmonary-segment','left-apical-bronchopulmonary-segment','left-posterior-bronchopulmonary-segment','right-posterior-bronchopulmonary-segment','right-posterior-basal-bronchopulmonary-segment','left-posterior-basal-bronchopulmonary-segment'],
 air:['trachea','carina','right-main-bronchus','left-main-bronchus','right-intermediate-bronchus','left-lingular-bronchus'],
 hilum:['pulmonary-artery-r','pulmonary-artery-l','left-main-bronchus','right-main-bronchus','pulmonary-vein-l-inf','pulmonary-vein-r-inf'],
 valves:['mitral-valve','tricuspid-valve','pulmonary-valve','aortic-valve','interventricular-septum'],
 coronary:['left-anterior-descending-artery','right-coronary-artery','great-cardiac-vein','left-coronary-artery','coronary-sinus','middle-cardiac-vein','right-marginal-artery'],
 flow:['pulmonary-artery-l','pulmonary-artery-r','left-cardiac-atrium','pulmonary-vein-l-inf','pulmonary-vein-r-sup','pulmonary-trunk','heart-right-ventricle'],
 chambers:['heart-right-ventricle','heart-left-ventricle','right-cardiac-atrium','left-cardiac-atrium','interventricular-septum']
};
function candidates(scene,mode,sublobe,deep){
 let targets=labels[mode==='all'?scene.root:mode];
 if(!targets&&mode!=='lobes')return scene.labels;
 if(mode==='all'&&deep)targets=scene.root===H?labels.valves:labels.air.concat(labels.flow);
 if(mode==='lobes'||(mode==='all'&&!deep&&scene.root!==H)){
  const lung=[...segmentData.entries()].filter(([,s])=>s.tissue&&(!sublobe||s.lobe===sublobe));
  targets=[...(targets||[]),...lung.map(([id])=>id.slice(3))];
 }
 return [...new Set(targets)].map(s=>scene.byId.get('vh-'+s)).filter(Boolean).map(e=>{
  const seg=segmentData.get(e.id),name=seg?.tissue&&!sublobe?lobes[seg.lobe]:labelFor(e);
  return [e.id,name,0,0];
 });
}
function entries(scene,mode,sublobe){
 return scene.items.slice(1).filter(e=>options[mode][1](e)&&(!sublobe||segmentData.get(e.id)?.lobe===sublobe));
}
function apply(viewer,m,mode,sublobe){
 viewer.reset();
 const set=entries(m,mode,sublobe);
 viewer.partSet=mode==='all'?null:new Set(set.map(e=>e.id));
 if(mode==='lobes')viewer.partColors=new Map(set.map((e,i)=>[e.id,sublobe?segmentColors[i]:lobeColors[segmentData.get(e.id).lobe]]));
 viewer.setView(options[mode][2]);
 if(mode!=='all'){
  const boxes=set.map(e=>viewer.scene.bounds.get(e.id)).filter(Boolean);
  const low=[0,1,2].map(k=>Math.min(...boxes.map(b=>b[k]))),high=[0,1,2].map(k=>Math.max(...boxes.map(b=>b[k+3])));
  if(boxes.length){
   viewer.pivot=low.map((v,k)=>(v+high[k])/2);
   viewer.zoom=2.55/Math.max(...high.map((v,k)=>v-low[k]));
  }
 }
}
function categoryColor(e){
 if(e.layer==='arteries'||e.layer==='veins'){
  const pulmonary=e.geometry?['pulmV','pulmA'].includes(resolveVascularFamily(e.name,e.layer,'',e.geometry.classes||[])):/pulmonary|segmental (artery|vein)|lingular|alveolar-capillaries/.test(e.name.toLowerCase())||/-(v[0-9]|common-basal-vein|upper-.*vein|middle-vein|lower-.*artery|upper-.*artery|middle-.*artery)/.test(e.id);
  if(e.id==='alveolar-capillaries')return '#906481';
  return (e.layer==='arteries')!==pulmonary?'#cf564b':'#4775aa';
 }
 return e.layer==='airways'?'#509b89':'#c08780';
}
const stages=[
 ['superior-vena-cava','The superior vena cava brings oxygen-poor blood from the upper body. Blood from below the diaphragm arrives by the inferior vena cava.'],
 ['right-cardiac-atrium','The right atrium collects venous return. Blood flows toward the right ventricle when atrial pressure is higher.'],
 ['tricuspid-valve','During ventricular filling, blood crosses this open valve. As the ventricle starts contracting, the leaflets meet to limit backflow.'],
 ['heart-right-ventricle','The right ventricle sends blood into a low-pressure circuit. Look for the outflow tract leading toward the pulmonary valve.'],
 ['pulmonary-valve','When right ventricular pressure exceeds pulmonary arterial pressure, this valve opens and ejection begins.'],
 ['pulmonary-trunk','The pulmonary trunk divides into left and right pulmonary arteries. Follow one route into the right upper lobe.'],
 ['pulmonary-artery-r','This branch passes behind the ascending aorta. Smaller pulmonary arteries and arterioles lead toward alveolar capillaries.','Posterior'],
 ['alveolar-capillaries','Now at microscopic scale, oxygen diffuses from alveolar gas into blood. Carbon dioxide diffuses in the other direction.'],
 ['pulmonary-vein-r-sup','Back in the chest, oxygen-rich blood from the right upper lobe usually returns through this vein.','Posterior'],
 ['left-cardiac-atrium','Pulmonary venous blood enters the left atrium behind the other chambers. Rotate the model to see why it is hard to see from the front.','Posterior'],
 ['mitral-valve','During filling the left atrial pressure exceeds ventricular pressure. Blood crosses the open mitral valve.'],
 ['heart-left-ventricle','The muscular left ventricle generates the pressure needed to eject blood into the systemic arteries.'],
 ['aortic-valve','Once ventricular pressure exceeds aortic pressure, the valve opens. At the end of ejection, the cusps close to limit backward flow.'],
 ['ascending-aorta','Blood enters the aorta. The coronary arteries arise at its root. Beyond the ascending aorta, the arch distributes blood toward the head and arms and continues into the descending aorta.']
];
const flowIndex=atlasPaths.push({title:'Heart to lungs and back',theme:'warm',art:'circuit',desc:'Follow blood from the vena cava to the aorta.',steps:stages.map(([k,text,view='Anterior'])=>({scene:k==='alveolar-capillaries'?'alveoli':C,id:k==='alveolar-capillaries'?k:'vh-'+k,text,view}))})-1;
window.FieldGuide={modes,options,group,groupOrder,labelFor,entries,candidates,apply,categoryColor,lobeColors,flowIndex,lungTissue};
})();
