/* Restore the common Visible Human Male reference frame of the packaged HRA organs.
   The original packer normalized each view separately. The transform is computed
   from corresponding coordinates, with the axes and aspect ratio left intact. */
(() => {
'use strict';
const H='ref-heart',L='ref-lungs',C='ref-chest',heart=atlasMeshes[H],lung=atlasMeshes[L];
const refs={
 blood:{title:'NHLBI · How blood flows through the heart',url:'https://www.nhlbi.nih.gov/health/heart/blood-flow'},
 orientation:{title:'Journal of Anatomy · Cardiac anatomy revisited',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC1571338/'},
 pulmonary:{title:'Kandathil & Chamarthy · Pulmonary vascular anatomy and variants',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6039811/'},
 segments:{title:'Thorax · Surgical anatomy of the pulmonary vessels',url:'https://doi.org/10.1136/thx.8.3.189'},
 coronaryVariants:{title:'World Journal of Cardiology · Coronary variants',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6205847/'},
 coronary:{title:'The coronary circulation in healthy and diseased states',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC11096616/'},
 veins:{title:'NCBI Bookshelf · Heart veins',url:'https://www.ncbi.nlm.nih.gov/books/NBK549786/'},
 papillary:{title:'NCBI Bookshelf · Heart papillary muscles',url:'https://www.ncbi.nlm.nih.gov/books/NBK557802/'},
 heart:{title:'NCBI Bookshelf · Heart anatomy',url:'https://www.ncbi.nlm.nih.gov/books/NBK470256/'},
 atlas:{title:'Human Reference Atlas · 3D reference library',url:'https://humanatlas.io/3d-reference-library'}
};
const lungIds=new Set(lung.parts.map(p=>p.id)),common=heart.parts.filter(p=>lungIds.has(p.id)).map(p=>p.id);
const parts=[...lung.parts,...heart.parts.filter(p=>!lungIds.has(p.id))];
const collect=fn=>{const map=new Map();fn({pin(){},mesh(...args){if(map.has(args[0]))throw Error('Unexpected reference chunk');map.set(args[0],args)}});return map};
function register(h,l){
 if(common.length!==6)throw Error('Missing pulmonary landmarks');
 const x=[0,0,0],y=[0,0,0];let count=0;
 const pairs=common.map(k=>[h.get(k)[3],l.get(k)[3]]);
 for(const [a,b] of pairs){
  if(a.length!==b.length||!a.length)throw Error('Inconsistent landmark topology');
  count+=a.length/3;
  for(let i=0;i<a.length;i++){x[i%3]+=a[i];y[i%3]+=b[i]}
 }
 for(let j=0;j<3;j++){x[j]/=count;y[j]/=count}
 let xy=0,xx=0;
 for(const [a,b] of pairs)for(let i=0;i<a.length;i++){
  const u=a[i]-x[i%3];xy+=u*(b[i]-y[i%3]);xx+=u*u;
 }
 const scale=xy/xx,shift=y.map((v,k)=>v-scale*x[k]);
 let residual=0;
 for(const [a,b] of pairs)for(let i=0;i<a.length;i++)residual=Math.max(residual,Math.abs(a[i]*scale+shift[i%3]-b[i]));
 // Quantization step is 1 / 16000 for both meshes.
 if(!(scale>0&&residual<=(1+scale)/32000+1e-7))throw Error('Reference registration failed');
 return {count,scale,shift,residual};
}
let combined;
const getBuilder=window.getReferenceBuilder;
window.getReferenceBuilder=key=>{
 if(key!==C)return getBuilder(key);
 if(!combined)combined=Promise.all([getBuilder(H),getBuilder(L)]).then(([heartBuilder,lungBuilder])=>{
  const h=collect(heartBuilder),l=collect(lungBuilder);
  const fit=register(h,l),{scale,shift}=fit;
  const mapPoint=(v,i)=>v*scale+shift[i%3];
  for(const [id,row] of h){
   if(l.has(id))continue;
   row[3]=row[3].map(mapPoint);l.set(id,row);
  }
  const fn=g=>{
   for(const p of parts){g.mesh(...l.get(p.id));g.pin(p.id,lungIds.has(p.id)?p.pin:p.pin.map(mapPoint))}
   g.pin(C,[0,0,0]);
  };
  fn.registration=fit;return fn;
 }).catch(e=>{combined=null;throw e});
 return combined;
};
const flags={
 'vh-papillary-muscle-of-heart-anterior':'The left-sided source assignment conflicts with the muscle’s position near the right ventricle. Its chamber assignment is withheld.',
 'vh-right-apical-bronchus':'The publisher assigns the same identifier to two different bronchi. This label follows the named mesh and its position in the upper lobe.',
 'vh-right-anterior-basal-bronchus':'The publisher also uses this identifier for a right upper-lobe airway. The name here follows the lower-lobe mesh.',
 'vh-left-posetrior-basal-bronchopulmonary-segment':'The source identifier refers to an airway, while the surface is labeled as parenchyma. The tissue name is retained without that identifier.'
};
const abbr={
 'right-atrium':'RA','left-atrium':'LA','right-ventricle':'RV','left-ventricle':'LV','interventricular-septum':'IVS',
 'tricuspid-valve':'TV','mitral-valve':'MV','aortic-valve':'AV','pulmonary-valve':'PV',
 'pulmonary-trunk':'MPA','right-pulmonary-artery':'RPA','left-pulmonary-artery':'LPA',
 'right-superior-pulmonary-vein':'RSPV','left-superior-pulmonary-vein':'LSPV',
 'right-inferior-pulmonary-vein':'RIPV','left-inferior-pulmonary-vein':'LIPV',
 'left-main-bronchus':'LMB','right-main-bronchus':'RMB','bronchus-intermedius':'BI',
 'superior-vena-cava':'SVC','inferior-vena-cava':'IVC','left-anterior-descending':'LAD',
 'left-coronary-artery':'LCA','right-coronary-artery':'RCA','circumflex-artery':'LCx',
 'posterior-interventricular-artery':'PDA','coronary-sinus':'CS','sinoatrial-node':'SA node','atrioventricular-node':'AV node',
 'right-upper-lobe':'RUL','right-middle-lobe':'RML','right-lower-lobe':'RLL','left-upper-lobe':'LUL','left-lower-lobe':'LLL'
};
const aliases={'left-anterior-descending':'anterior interventricular artery left anterior descending','posterior-interventricular-artery':'posterior descending artery inferior interventricular','pulmonary-valve':'pulmonic valve','mitral-valve':'bicuspid left atrioventricular','tricuspid-valve':'right atrioventricular','pulmonary-trunk':'main pulmonary artery','left-coronary-artery':'left main coronary artery LMCA','pulmonary-veins':'pulmonary venous return','alveoli':'air sacs gas exchange','left-main-bronchus':'left mainstem bronchus','right-main-bronchus':'right mainstem bronchus'};
const details={
 'vh-left-anterior-descending-artery':['The left anterior descending artery (LAD) runs toward the apex between the ventricles. It is also called the anterior interventricular artery.','The great cardiac vein often runs alongside the LAD. Diagonal branches reach the left ventricular free wall, while septal perforators enter the septum. The model does not resolve every branch.'],
 'vh-left-coronary-artery':['The left coronary artery usually arises from the left aortic sinus and divides into the anterior descending and circumflex arteries.','The left main passes between the pulmonary trunk and left atrial appendage. The circumflex follows the left atrioventricular groove. The reference model does not give the circumflex its own selectable surface.','A ramus intermedius may arise between the LAD and circumflex. Occasionally the LAD and circumflex have separate aortic openings.'],
 'vh-right-cardiac-atrium':['Systemic venous return enters through the two venae cavae. Most cardiac venous blood reaches this chamber through the coronary sinus.','The smooth posterior venous component meets the pectinate muscles of the anterior part and appendage at the crista terminalis. The fossa ovalis lies on the septal aspect.'],
 'vh-left-cardiac-atrium':['This posterior chamber receives pulmonary venous blood and delivers it through the mitral valve.','The esophagus lies just behind the left atrium. The pulmonary veins enter the smooth posterior portion. Their number and pattern of entry vary.'],
 'vh-heart-right-ventricle':['The right ventricle forms most of the front surface of the heart. It pushes blood through the pulmonary valve toward the lungs.','The inlet receives blood through the tricuspid valve. A trabeculated apical region leads into the smooth outflow tract, or infundibulum. The septum separates it from the left ventricle.'],
 'vh-heart-left-ventricle':['The thick-walled left ventricle forms the apex and ejects oxygenated blood into the aorta.','The mitral and aortic valves are in fibrous continuity. The outflow tract lies between the interventricular septum and the anterior mitral leaflet.'],
 'vh-interventricular-septum':['The wall between the ventricles helps both chambers generate pressure.','Most of it is muscular. A small membranous part lies near the aortic root and the atrioventricular conduction axis. These regions are grouped in this mesh.'],
 'vh-tricuspid-valve':['The inlet to the right ventricle opens during filling. Leaflet contact limits backward flow during contraction.','The septal leaflet attaches nearer the apex than the corresponding mitral attachment. The usual three-leaflet description simplifies variable leaflet anatomy.'],
 'vh-mitral-valve':['The left atrium empties into the left ventricle through this two-leaflet valve.','Both papillary muscle groups send chordae to both leaflets. Papillary contraction supports coaptation as ventricular pressure rises. Pressure differences drive valve movement.'],
 'vh-pulmonary-valve':['Blood leaves the right ventricle here during systole. The cusps close to limit backward flow during diastole.','This semilunar valve is anterior and usually superior to the aortic valve. Its cusps have no chordae or papillary muscles.'],
 'vh-aortic-valve':['The left ventricle ejects through the aortic valve. The cusps meet as flow reverses at the end of ejection.','The root usually has right coronary, left coronary and noncoronary sinuses. The main coronary arteries normally originate from the right and left coronary sinuses.'],
 'vh-pulmonary-artery-r':['The right pulmonary artery carries oxygen-poor blood from the pulmonary trunk to the right lung.','It passes behind the ascending aorta and superior vena cava and in front of the right main bronchus. The right upper lobar bronchus originates above the artery.'],
 'vh-pulmonary-artery-l':['The left pulmonary artery carries oxygen-poor blood from the pulmonary trunk to the left lung.','It runs beneath the aortic arch and arches over the left main bronchus. Distal arterial branches usually accompany bronchi.'],
 'vh-right-posterior-descending-artery':['The posterior interventricular artery runs on the inferior surface in the interventricular groove. It is also called the posterior descending artery.','Its origin helps define coronary dominance. It usually arises from the right coronary artery but may arise from the circumflex. The middle cardiac vein follows the same groove.'],
 'vh-coronary-sinus':['This large venous channel returns most cardiac venous blood to the right atrium.','It lies in the posterior atrioventricular groove. Anterior cardiac veins can reach the right atrium directly, bypassing the sinus.'],
 'vh-trachea':['The windpipe carries air toward the two main bronchi. Cartilage supports its wall.','The carina marks the internal ridge between the two main bronchial openings. The esophagus is behind the trachea.'],
 'vh-carina':['At this internal ridge, the lower end of the trachea divides into the two main bronchi.','The right main bronchus is generally wider, shorter and more vertical. The left passes under the aortic arch. The height of the bifurcation varies with breathing and posture.']
};
const segmentNames=['','Apical','Posterior','Anterior','Lateral','Medial','Superior','Medial basal','Anterior basal','Lateral basal','Posterior basal'];
const segmentData=new Map(),lobes={RUL:'Right upper lobe',RML:'Right middle lobe',RLL:'Right lower lobe',LUL:'Left upper lobe',LLL:'Left lower lobe'};
for(const side of ['Right','Left'])for(let i=1;i<=10;i++){
 const left=side==='Left',upper=i<4||(left&&i<6),lobe=side[0]+(upper?'UL':i<6?'ML':'LL');
 const token=left&&i===4?'lingula superior':left&&i===5?'lingula inferior':segmentNames[i].toLowerCase();
 const label=token==='lingula superior'?'Superior lingular':token==='lingula inferior'?'Inferior lingular':segmentNames[i];
 const find=n=>lung.parts.find(p=>p.name===side+' '+token+' '+n)?.id;
 const parenchyma=find('bronchopulmonary segment'),bronchus=find('bronchus');
 const lobar=lung.parts.find(p=>p.name===side+' '+(upper?'superior':i<6?'middle':left?'inferior':'lower')+' lobar bronchus').id;
 const joined=left&&[1,2,7,8].includes(i);
 const branch=joined?(i<3?'apicoposterior':'anteromedial-basal'):label.toLowerCase().replaceAll(' ','-');
 const artery=[side.toLowerCase(),upper?'upper':i<6?'middle':'lower',branch,'artery'].join('-');
 const arterialCode='A'+(joined?(i<3?'1+2':'7+8'):i);
 const vein='vh-pulmonary-vein-'+side[0].toLowerCase()+'-'+(i<6?'sup':'inf');
 for(const id of [parenchyma,bronchus].filter(Boolean)){
  const tissue=id===parenchyma,code=(tissue?'S':'B')+i;
  segmentData.set(id,{side,i,label,code,lobe,parenchyma,bronchus,lobar,vein,artery,arterialCode,tissue,short:side+' '+code+' · '+label.toLowerCase()});
 }
}
const coronary=id=>/coronary|cardiac-vein|descending-artery|marginal|oblique-vein|posterior-vein/.test(id);
const cardiac=id=>heart.parts.some(p=>p.id===id)&&!lungIds.has(id);
const linkPairs=[
 ['superior-vena-cava','right-cardiac-atrium','tricuspid-valve','heart-right-ventricle','pulmonary-valve','pulmonary-trunk'],
 ['inferior-vena-cava-a','right-cardiac-atrium'],['right-cardiac-atrium','coronary-sinus'],
 ['heart-right-ventricle','interventricular-septum','heart-left-ventricle'],['left-cardiac-atrium','mitral-valve','heart-left-ventricle','aortic-valve','ascending-aorta','aortic-arch'],
 ['aortic-arch','brachiocephalic-artery-a'],['aortic-arch','left-common-carotid-artery-a'],['aortic-arch','left-subclavian-artery-a'],
 ['ascending-aorta','left-coronary-artery','left-anterior-descending-artery','great-cardiac-vein','coronary-sinus','middle-cardiac-vein','right-posterior-descending-artery'],
 ['ascending-aorta','right-coronary-artery','right-marginal-artery','small-cardiac-vein','coronary-sinus'],
 ['left-marginal-branch','left-coronary-artery'],['oblique-vein-of-left-atrium','coronary-sinus'],['posterior-vein-of-left-ventricle','coronary-sinus'],['anterior-cardiac-vein','right-cardiac-atrium'],
 ['tracheal-cartilage','trachea','carina','right-main-bronchus','right-intermediate-bronchus','right-lower-lobar-bronchus'],
 ['right-main-bronchus','right-superior-lobar-bronchus'],['right-intermediate-bronchus','right-middle-lobar-bronchus'],
 ['carina','left-main-bronchus','left-superior-lobar-bronchus','left-lingular-bronchus'],['left-main-bronchus','left-inferior-lobar-bronchus'],
 ['bronchus','trachea']
];
for(const side of ['right','left']){
 const letter=side[0],art='pulmonary-artery-'+letter;
 linkPairs.push(['pulmonary-trunk',art,side+'-main-bronchus'],['hilum-'+letter,art]);
 for(const level of ['sup','inf'])linkPairs.push(['left-cardiac-atrium','pulmonary-vein-'+letter+'-'+level,art]);
}
for(const dir of ['anterolateral','posteromedial','posterior','medial'])linkPairs.push(['papillary-muscle-of-heart-'+dir,['posterior','medial'].includes(dir)?'tricuspid-valve':'mitral-valve']);
linkPairs.push(['right-main-bronchus','hilum-r','pulmonary-vein-r-sup'],['left-main-bronchus','hilum-l','pulmonary-vein-l-sup'],['left-lingula-superior-bronchus','left-lingular-bronchus','left-lingula-inferior-bronchus'],['right-coronary-artery','right-posterior-descending-artery']);
const links=new Map();
function connect(a,b){if(!a||!b||a===b)return;const prev=links.get(a)||[];if(!prev.includes(b))prev.push(b);links.set(a,prev)}
for(const row of linkPairs)row.slice(1).forEach((v,i)=>{const a='vh-'+row[i],b='vh-'+v;connect(a,b);connect(b,a)});
for(const [id,d] of segmentData){
 connect(id,d.tissue?d.bronchus:d.parenchyma);connect(id,d.lobar);connect(d.lobar,id);connect(id,d.vein);
 connect(id,'vh-pulmonary-artery-'+d.side[0].toLowerCase());
}
for(const p of parts){
 const s=segmentData.get(p.id);
 if(s){
  const variation=s.side==='Left'&&[1,2,7,8].includes(s.i)?'The reference model splits these territories. A common alternative groups '+(s.i<3?'left S1 and S2 as the apicoposterior segment S1+2.':'left S7 and S8 as the anteromedial basal segment S7+8.'):'Bronchial and arterial branching can vary, even between neighboring segments.';
  const perfusion='Pulmonary arterial branches supplying S'+s.i+' are designated A'+s.i+' in this numbering scheme. Several branches can supply one segment. Veins often run between territories. Typical return is via the '+s.side.toLowerCase()+' '+(s.i<6?'superior':'inferior')+' pulmonary vein.'+(s.tissue?' The colored surface shows the outer extent of this territory. Interior borders are absent from the reference mesh.':'');
  details[p.id]=[s.tissue?s.label+' segment of the '+lobes[s.lobe].toLowerCase()+' (S'+s.i+'). '+(s.bronchus?'B'+s.i+' supplies air to this territory.':'This territory often shares a bronchial origin with S1 (B1+2). Left B2 has no separate surface here.'):s.label+' bronchus of the '+lobes[s.lobe].toLowerCase()+' (B'+s.i+'). It delivers air to S'+s.i+'.',perfusion,variation+(s.bronchus?'':' This source has no separate left B2 mesh. The posterior territory remains selectable.')];
 }
 if(p.id.includes('pulmonary-vein-')){
  const right=p.id.includes('-r-'),upper=p.id.endsWith('sup');
  const area=upper?(right?'right upper and middle lobes':'left upper lobe (including the lingula)'):(right?'right':'left')+' lower lobe';
  details[p.id]=['Usually returns oxygen-rich blood from the '+area+' to the left atrium.','At the lung root the superior pulmonary vein is generally the most anterior large structure. The inferior vein is the lowest. Common trunks and additional veins can change the number of atrial openings.'];
 }
}
// Descriptive landmarks have a parent, but no independent pick geometry.
const landmarkNotes={
 'vh-mitral-valve':['Mitral scallops','The posterior leaflet usually has three scallops. P1 lies near the anterolateral commissure, P2 is central and P3 is near the posteromedial commissure. A1, A2 and A3 name the opposing regions of the anterior leaflet.','P1 P2 P3 A1 A2 A3 Carpentier commissures mitral scallops','Mitral leaflet anatomy','7461701'],
 'vh-tricuspid-valve':['Leaflet attachments','In the traditional three-leaflet description, the anterior and posterior leaflets face the free wall. The septal leaflet attaches along the septal side. The coronary sinus opens on the atrial side of the valve.','tricuspid leaflets anterior posterior septal annulus','Tricuspid valve anatomy','5494417'],
 'vh-right-cardiac-atrium':['Triangle of Koch','The septal tricuspid leaflet hinge, the tendon of Todaro and the coronary sinus opening define this region. The compact atrioventricular node lies near its apex.','triangle of koch av node todaro crista terminalis fossa ovalis','Conduction system anatomy','10637837'],
 'vh-left-cardiac-atrium':['Left atrial appendage','An atrial ridge separates the entrance to the muscular left atrial appendage from the left superior pulmonary vein. The appendage contains pectinate muscles and varies in shape.','LAA appendage pectinate coumadin ridge','Left atrial appendage anatomy','4830433'],
 'vh-heart-right-ventricle':['Moderator band','The moderator band spans from the ventricular septum toward the right ventricular free wall near the anterior papillary muscle. It usually carries part of the right bundle branch. The smooth infundibulum leads to the pulmonary valve.','moderator band RVOT infundibulum right bundle branch','Consensus statement · RV landmarks','6595359'],
 'vh-heart-left-ventricle':['Left ventricular outflow tract','The anterior mitral leaflet forms one boundary of the outflow tract. The ventricular septum forms the opposite boundary. Follow this space toward the aortic valve.','LVOT left ventricular outflow tract aortomitral continuity','Cardiac anatomy revisited','1571338'],
 'vh-aortic-arch':['Aortopulmonary window','The ligamentum arteriosum connects the underside of the arch near the isthmus to the proximal left pulmonary artery. The left recurrent laryngeal nerve loops beneath the arch near this ligament.','aortopulmonary window ligamentum arteriosum left recurrent laryngeal nerve','Cadaveric study · Aortic arch relationships','6682338'],
 'vh-right-main-bronchus':['Azygos arch','The azygos vein usually arches over the right main bronchus on its way to the superior vena cava. The right pulmonary artery crosses in front of the bronchus.','azygos arch eparterial bronchus','Systemic venous anatomy and variants','6893009'],
 'vh-left-main-bronchus':['Left lung root','The aortic arch passes above the left main bronchus. The left pulmonary artery also arches over the bronchus at the root. The left upper lobar bronchus gives rise to the lingular division.','left lung root hilum aortic arch','Bronchoscopic anatomy','5696545'],
 'vh-hilum-r':['Right fissures','The horizontal fissure separates upper and middle lobes. The oblique fissure separates the lower lobe from the upper and middle lobes. Fissures can be incomplete.','right oblique horizontal fissure major minor fissures','Bronchoscopic anatomy','5696545'],
 'vh-hilum-l':['Left oblique fissure','The oblique fissure divides upper and lower lobes. The lingula belongs to the upper lobe. It contains the superior and inferior lingular segments, S4 and S5.','left oblique fissure major fissure lingula','Bronchoscopic anatomy','5696545']
};
const individualNotes={
 'vh-right-cardiac-atrium':'The shape of the appendage, prominence of the terminal crest and extent of the valve of the inferior vena cava vary.',
 'vh-heart-right-ventricle':'Trabeculations and the attachments of the moderator band vary. The selected reference surface represents the ventricle as a whole.',
 'vh-heart-left-ventricle':'Wall thickness and cavity size change during the cardiac cycle. This static surface cannot supply end-diastolic or end-systolic measurements.',
 'vh-interventricular-septum':'Septal curvature changes with the pressure difference between the ventricles. The static model shows one configuration.',
 'vh-mitral-valve':'Posterior leaflet indentations differ in number and depth. This model represents the valve as one object and omits individually labeled chordae.',
 'vh-tricuspid-valve':'Extra leaflet divisions can change the apparent leaflet count. This valve has one selectable surface.',
 'vh-pulmonary-valve':'The usual pulmonary valve has three cusps. Here they form one selectable object. The surface represents a static configuration.',
 'vh-aortic-valve':'Three cusps are usual. A bicuspid configuration is a congenital variant. The model groups the valve into a single object.',
 'vh-pulmonary-artery-l':'The number and origin of upper lobe branches vary. A lingular branch may arise proximally from the mediastinal portion of the left pulmonary artery.',
 'vh-pulmonary-artery-r':'An upper-lobe posterior segment can receive branches from an ascending artery, a recurrent branch or both. Small branches are not separately labeled here.',
 'vh-pulmonary-trunk':'The length and diameter of the trunk and the angles of its branches vary. The geometry represents one reference configuration.',
 'vh-superior-vena-cava':'A persistent left superior vena cava can coexist with the right one. The combined view shows a right-sided superior vena cava.',
 'vh-inferior-vena-cava-a':'This surface shows only the part near the heart. The abdominal tributaries are available in the separate vascular atlas.'
};
const oldNote=window.referenceNote;
window.referenceNote=(scene,p)=>{
 const r=oldNote(scene,p);if(!r||!p.id.startsWith('vh-'))return r;
 const d=details[p.id],s=segmentData.get(p.id),lungPart=lungIds.has(p.id);
 const sources=[...(lungPart?[refs.pulmonary,...(s?[refs.segments]:[])]:coronary(p.id)?[refs.coronary,refs.coronaryVariants,refs.veins]:p.id.includes('papillary')?[refs.papillary]:[refs.blood,refs.orientation,refs.heart]),...(r.sources||[])];
 const mark=landmarkNotes[p.id];
 if(mark)sources.unshift({title:mark[3],url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC'+mark[4]+'/'});
 if(p.id==='vh-right-cardiac-atrium')sources.unshift({title:'Anatomy of the atria',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC5705746/'});
 if(p.id==='vh-mitral-valve')sources.unshift({title:'Mitral valve echo landmarks',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC12660428/'});
 if(p.id==='vh-superior-vena-cava')sources.unshift({title:'Systemic venous anatomy and variants',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6893009/'});
 const seen=new Set();
 return {...r,landmark:mark,summary:d?.[0]||r.summary,relationship:d?.[1]||r.relationship,variation:d?.[2]||individualNotes[p.id]||r.variation,
 sources:sources.filter(i=>!seen.has(i.url)&&seen.add(i.url))};
};
function decorate(scenes){
 const h=scenes[H],l=scenes[L];
 const root={id:C,name:'Heart & lungs',type:'Heart and lung reference',layer:'tissue',location:'Thorax',latin:'Human Reference Atlas',summary:'The heart sits between the lungs. Its right half sends blood to the lungs for gas exchange. Its left half pumps oxygenated blood to the body.',role:'Couples ventilation and circulation.',related:['vh-trachea','vh-heart-right-ventricle','vh-pulmonary-trunk'],record:{
 course:'The heart lies in the middle mediastinum, between the two pleural cavities. The right ventricle faces forward. The left atrium forms much of the base, facing posteriorly.',relationship:'The pulmonary trunk divides beneath the aortic arch. The right pulmonary artery runs behind the ascending aorta. The left pulmonary artery arches over the left main bronchus.',physiology:'Blood from the right ventricle reaches capillaries in the alveolar walls. Oxygen moves into blood and carbon dioxide moves into alveolar gas down partial pressure gradients. The pulmonary veins return blood to the left atrium. Effective gas exchange depends on matching ventilation to perfusion.',variation:'Pulmonary veins usually enter the left atrium through four openings. A common left trunk or a separate right middle-lobe vein can change that arrangement.',sources:[refs.blood,refs.pulmonary,refs.orientation,refs.atlas]}};
 const combinedItems=parts.map(p=>{const source=lungIds.has(p.id)?l:h;return {...source.items.find(x=>x.id===p.id)}});
 scenes[C]={title:root.name,short:root.name,base:'chest',region:'Thorax',root:C,sourceGroup:'Human Reference Atlas',isRef:true,system:'Cardiopulmonary',items:[root,...combinedItems],origins:[...new Set(parts.map(p=>p.origin))],labels:[]};
 for(const k of [C,H,L]){
  const m=scenes[k],ids=new Set(m.items.map(e=>e.id));
  for(const e of m.items.slice(1)){
   const side=e.name.startsWith('Left')?'left':'right';
   const rel=links.get(e.id)||(/hilum|cartilage/.test(e.id)?['vh-'+side+'-main-bronchus','vh-pulmonary-artery-'+side[0]]:[]);
   e.related=rel.filter(id=>ids.has(id));
   const d=segmentData.get(e.id);
   if(d)e.code=d.code+' · '+lobes[d.lobe];
   e.warning=flags[e.id]||'';
  }
 }
}
function alias(e){
 const id=e.record?.counterpart?.id||e.id,seg=segmentData.get(e.id);
 const aliasesFor=[abbr[id],aliases[id]];
 if(seg)aliasesFor.push(seg.code,seg.side[0]+seg.code,seg.lobe,lobes[seg.lobe],seg.label,seg.side+' '+seg.code,seg.side==='Left'&&[1,2].includes(seg.i)?'S1+2 apicoposterior':seg.side==='Left'&&[7,8].includes(seg.i)?'S7+8 anteromedial basal':'');
 return aliasesFor.filter(Boolean).join(' ');
}
const norm=t=>String(t??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9+]+/g,' ').trim();
function score(e,q,extra=''){
 const name=norm(e.name),alt=norm(alias(e)),raw=norm(q);if(!raw)return 1;
 const metadata=norm([e.type,e.latin,e.record?.landmark?.[2],e.geometry?.ontology,...(e.geometry?.nodes||[]),extra].join(' '));
 if(name===raw)return 180;if(alt===raw)return 170;
 const words=raw.split(' '),tokens=(name+' '+alt+' '+metadata).split(' ');
 let n=0;
 for(const w of words){
  if(tokens.includes(w))n+=25;
  else if(w.length>2&&tokens.some(t=>t.startsWith(w)))n+=9;
  else if(w.length>3&&tokens.some(t=>t.includes(w)))n+=3;
  else if(w.length>2&&name.includes(w))n+=1;
  else return 0;
 }
 return n+(name.startsWith(raw)?15:0)+(e.geometry?3:0);
}
window.CardAnatomy={H,L,C,refs,flags,parts,coronary,cardiac,segmentData,lobes,decorate,abbr,alias,score};
})();
