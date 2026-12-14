// Lab, imaging or bedside study, care pathway and reassessment.
// ! marks time-critical scenarios. Findings are fictional snapshots.
const paths=`
Blood gas:Low CO₂ with increased breathing effort|Chest X-ray:Hyperinflation without focal opacity|Inhaled bronchodilator and steroids|Expiration becomes easier
!D-dimer:Elevated, nonspecific|CT pulmonary angiogram:Pulmonary artery filling defect|Activate PE team for anticoagulation and reperfusion assessment|Right heart support underway
Blood gas:Mild hypoxemia|Chest X-ray:Pleural line with absent peripheral markings|Pleural team assessment for observation or drainage|Air leak under surveillance
CBC:Neutrophilia|Chest X-ray:Focal lobar opacity with air bronchograms|Start pneumonia antibiotics and supportive care|Breathing effort settles with support
CBC:No marked leukocytosis|Lung ultrasound:Dependent pleural fluid|Assess for ultrasound-guided thoracentesis|Fluid pocket mapped for drainage
Blood gas:CO₂ retention|Chest X-ray:Hyperinflation with flattened diaphragms|Bronchodilators, steroids and controlled oxygen assessment|Less accessory muscle use
!BNP:Above baseline|Chest X-ray:Bilateral edema and vascular congestion|Stop transfusion, support breathing and assess for diuresis|Oxygen requirement starts to ease
!Blood gas:CO₂ rising|Chest X-ray:Asymmetric air trapping|Emergency airway team and foreign body removal|Air entry improves after extraction
CBC:Neutrophilia|Chest CT:Dilated thick-walled bronchi|Airway clearance and culture-guided antibiotic plan|Secretions clearing more easily
!Blood gas:Severe oxygenation deficit|Chest X-ray:Diffuse bilateral airspace disease|Critical care and lung-protective respiratory support|Oxygenation stabilizes on support
Glucose:Within range|Head CT:No acute hemorrhage|Migraine analgesia and antiemetic therapy|Light is easier to tolerate
!Glucose:No hypoglycemia|Head CT:No acute bleed in this simulation|Activate stroke team and assess reperfusion eligibility|Deficits persist during expedited stroke evaluation
!CBC:Platelet count preserved|Head CT:Blood in basal cisterns|Urgent neurovascular care and aneurysm control|Aneurysm treatment arranged
!Glucose:Within range|Brain MRI:Restricted diffusion in cerebellum|Activate stroke team and assess reperfusion eligibility|Posterior circulation monitoring underway
!CBC:Neutrophilic leukocytosis|Head CT:No large mass lesion, infection still possible|Immediate empiric meningitis antibiotics and supportive care|Perfusion steadies with support
Glucose:Within range|Head CT:No acute hemorrhage|Protect airway and treat ongoing prolonged seizure if present|Awareness returns gradually
Glucose:Within range|Brain MRI:No acute infarct seen|Eye protection and early steroid assessment|Cornea protected despite weak eyelid closure
!CSF:High protein with few cells|Spine MRI:No cord compression|Respiratory monitoring and urgent immunotherapy evaluation|Ventilatory support available as weakness persists
!Blood gas:Rising CO₂|Chest X-ray:Low lung volumes|Ventilatory support and urgent plasma exchange or IVIG evaluation|Ventilation improves on support
Glucose:Within range|Positional exam:Brief torsional upbeating nystagmus|Canalith repositioning|Turning provokes less vertigo
CBC:Hemoglobin preserved|Limb X-ray:Distal fibular fracture|Splint, analgesia and neurovascular checks|Pain eases in the splint
!Blood gas:Hypoxemia|Chest X-ray:Adjacent ribs broken in multiple places|Chest trauma analgesia and ventilatory support|Deeper breaths with pain control
!Coagulation panel:INR within range|Head CT:Lens-shaped extra-axial blood|Emergency neurosurgical evaluation and pressure management|Neurosurgery prepares for decompression
!CBC:Hemoglobin trending down|FAST:Free fluid near spleen|Trauma hemorrhage protocol and urgent bleeding control|Perfusion improves during blood replacement
!CK:Marked elevation|Limb X-ray:Soft tissue swelling|IV crystalloid with potassium and renal monitoring|Urine output under close observation
!CBC:Platelets preserved|Head CT:Crescent of extra-axial blood|Emergency neurosurgical evaluation and pressure management|Repeat neurologic checks underway
!CBC:Hemoglobin falling|Lung ultrasound:Complex pleural fluid after trauma|Trauma chest drainage and blood replacement assessment|Chest drainage restores some air entry
Blood gas:Oxygenation impaired|Chest CT:Patchy traumatic airspace opacities|Chest trauma analgesia and ventilatory support|Breathing effort decreases
!CBC:Hemoglobin falling|Pelvic X-ray:Disrupted pelvic ring|Pelvic stabilization and hemorrhage control team|Pelvis stabilized during resuscitation
Troponin:Elevated after impact|ECG:Ventricular ectopy|Telemetry and cardiac trauma evaluation|Ectopy persists under monitoring
CBC:Neutrophilia|Abdominal ultrasound:Enlarged noncompressible appendix|Surgical review, analgesia and antibiotics|Tenderness persists while surgery evaluates
CBC:Leukocytosis|Abdominal ultrasound:Thick gallbladder wall with obstructing stone|Surgical review, analgesia and antibiotics|Pain eases while awaiting source control
!Lactate:Elevated|Abdominal CTA:Mesenteric arterial filling defect|Emergency vascular and surgical reperfusion pathway|Bowel viability assessment underway
!Liver panel:Direct bilirubin and ALP elevated|Abdominal ultrasound:Dilated bile duct|IV antibiotics and urgent biliary decompression|Drainage team mobilized
Lipase:Over three times upper limit|Abdominal ultrasound:No duct dilation|Analgesia and reassessed IV hydration|Vomiting subsides
Electrolytes:Chloride low|Abdominal CT:Dilated small bowel with transition point|Bowel rest, IV fluids and surgical decompression review|Less vomiting after decompression
!Lactate:Elevated|Chest X-ray:Free subdiaphragmatic air|Emergency surgery and broad-spectrum antibiotics|Operating room prepared for source control
CBC:Mild leukocytosis|Abdominal CT:Inflamed diverticula without abscess|Analgesia and risk-based antibiotic assessment|Pain starts to settle
!Lactate:Borderline high|Abdominal CT:Bowel trapped in groin defect|Urgent surgical assessment for trapped bowel|Bowel perfusion review underway
!Electrolytes:Potassium mildly low|Abdominal CT:Twisted sigmoid mesentery|Urgent GI and surgical detorsion assessment|Decompression plan established
Glucose:Within range|ECG:Sinus rhythm without conduction block|Supine observation and hydration assessment|Lightheadedness clears
Electrolytes:Potassium within range|ECG:Regular narrow complexes with flutter waves|Assess stability for cardioversion or rate control|Ventricular rate starts to settle
!Troponin:Elevated|Echo:Flail mitral leaflet and severe regurgitation|Urgent valve surgery and hemodynamic support|Surgical team assumes care
Troponin:No significant rise|ECG:Diffuse ST elevation with PR depression|Risk assessment and anti-inflammatory therapy|Pleuritic pain eases
!Lactate:Elevated|Echo:Pericardial fluid with right-sided chamber collapse|Emergency pericardial drainage team|Filling improves after drainage
!Electrolytes:Potassium within range|ECG:P waves independent of slow ventricular rhythm|Urgent pacing assessment and circulatory support|Perfusing rate improves with capture
!Troponin:Rising|ECG:Anterior ST elevation|Activate coronary reperfusion and assess aspirin eligibility|Cath lab accepts transfer
Electrolytes:Potassium within range|ECG:Irregular rhythm without consistent P waves|Assess stability for cardioversion or rate control|Palpitations ease
BNP:Elevated|Echo:Severely restricted aortic valve opening|Monitored stabilization and valve team assessment|Exertion avoided pending valve care
!Troponin:Mild elevation|ECG:Wide complex tachycardia with AV dissociation|Activate ventricular arrhythmia protocol based on pulse and stability|Perfusing rhythm restored in simulation
CBC:Mild neutrophilia|Soft tissue ultrasound:Edema without fluid collection|Skin infection antibiotics and margin checks|Margins remain stable on recheck
!Lactate:Elevated|Lung ultrasound:No diffuse edema|Immediate antibiotics and perfusion-guided resuscitation|Capillary refill improves
Urinalysis:Pyuria and bacteriuria|Renal ultrasound:No hydronephrosis|Antibiotics for upper urinary infection and hydration assessment|Flank pain easing with supportive care
!CRP:Marked elevation|Spine MRI:Epidural collection compressing thecal sac|Emergency spine team and IV antibiotics|Urgent decompression review underway
!Lactate:Elevated|Soft tissue ultrasound:Fluid tracking along fascia|Immediate surgical debridement pathway and IV antibiotics|Surgical source control underway
CBC:Anemia with leukocytosis|Echo:Mobile valve vegetation|Blood cultures and prompt IV antibiotic therapy|Valve complications under surveillance
!Joint fluid:Purulent with high neutrophils|Joint ultrasound:Effusion|Urgent joint drainage and antibiotics|Pressure eases after drainage
CBC:Neutrophilia|Neck ultrasound:Peritonsillar collection|Airway assessment, ENT drainage and antibiotics|Swallowing improves after drainage
!CRP:Elevated|Orbit CT:Postseptal inflammatory changes|Urgent eye and ENT review with IV antibiotics|Vision checks continue
Stool toxin:C. difficile toxin detected|Abdominal CT:Diffuse colonic inflammation|Contact precautions and targeted oral antibiotic pathway|Stool losses being replaced
Urinalysis:Microscopic blood without pyuria|Renal ultrasound:Mild unilateral hydronephrosis|Renal colic analgesia and obstruction review|Restlessness eases
!Urinalysis:Pyuria and bacteriuria|Renal ultrasound:Hydronephrosis with debris|Immediate antibiotics and urgent urinary drainage|Infected system decompression arranged
Creatinine:Above baseline|Bladder scan:Large retained volume|Assess for catheter drainage and monitor output|Suprapubic pressure eases after drainage
Creatinine:Elevated with disproportionate urea rise|Renal ultrasound:No obstruction|Restore circulating volume and reassess renal function|Peripheral perfusion improves
Urinalysis:Muddy brown granular casts|Renal ultrasound:No obstruction|Avoid nephrotoxins and monitor volume and electrolytes|Renal support plan in place
Urinalysis:Sterile pyuria|Renal ultrasound:No obstruction|Withdraw suspected offending medication and consult renal team|Renal function monitored after withdrawal
Urinalysis:Red cell casts|Renal ultrasound:No obstruction|Urgent renal evaluation and blood pressure management|Pressure and urine output monitored
Urinalysis:Heavy proteinuria|Renal ultrasound:No obstruction|Renal review for edema and thrombosis risk|Fluid balance under review
!LDH:Marked elevation|Abdominal CTA:Wedge-shaped renal perfusion defect|Urgent vascular review for renal reperfusion|Renal salvage assessment underway
Urinalysis:Nitrites and pyuria|Bladder scan:Minimal residual|Lower urinary infection antibiotic pathway|Urinary symptoms remain under observation
`.trim().split('\n')
paths.push(...`
Blood gas:No CO₂ retention|Airway exam:Barking cough with inspiratory noise|Keep calm, steroid and assess need for nebulized epinephrine|Stridor eases with treatment
!CBC:Mild leukocytosis|Abdominal ultrasound:Target sign|Pediatric surgical team and enema reduction assessment|Pain settles after successful reduction
!Troponin:Elevated|Echo:Reduced ventricular function|Pediatric cardiac intensive care and perfusion support|Perfusion stabilizes under close monitoring
!CBC:Anemia and low platelets|Renal ultrasound:No obstruction|Urgent pediatric renal support and fluid assessment|Renal complications monitored
Viral panel:RSV detected|Chest X-ray:Peribronchial thickening|Nasal suction, hydration and oxygen assessment|Feeding effort improves
Electrolytes:Hypochloremic alkalosis|Abdominal ultrasound:Thickened elongated pylorus|Correct fluid and electrolyte deficits before surgical repair|Hydration improves before surgery
CRP:Marked elevation|Echo:Coronary prominence|Pediatric IVIG and aspirin protocol|Cardiac follow-up arranged
!CBC:Neutrophilia|Airway exam:Distress at rest, avoid provocative exam|Keep calm and activate expert airway and antibiotic teams|Airway secured under controlled conditions
Glucose:Within range|Neurologic exam:Returns to baseline|Observe recovery and evaluate fever source|Child interacts with caregiver
!Lactate:Elevated|Abdominal ultrasound:Whirlpool of mesenteric vessels|Emergency pediatric surgery and resuscitation|Operative detorsion underway
Electrolytes:Mild volume depletion pattern|ECG:Sinus tachycardia|Rest, cooling and hydration|Dizziness fades
!CK:Rising|ECG:Sinus tachycardia|Rapid active cooling and organ support|Core temperature starts falling
!Blood gas:Acidemia|ECG:Slow rhythm with J waves|Gentle handling and monitored rewarming|Temperature rises gradually
Glucose:Within range|Vascular Doppler:Reduced digital flow|Controlled rewarming when refreezing is preventable|Color begins to return
Electrolytes:No critical abnormality|Lung ultrasound:No diffuse edema|Stop ascent and arrange descent if symptoms persist|Headache eases with descent
!Blood gas:Hypoxemia|Chest X-ray:Patchy bilateral edema|Immediate oxygen and assisted descent|Breathlessness improves
!Glucose:Within range|Neurologic exam:Marked ataxia|Emergency descent, oxygen and dexamethasone|Alertness begins to improve
!CBC:Hemoglobin preserved|Neurologic exam:Patchy sensory loss|High concentration oxygen and hyperbaric referral|Recompression transfer arranged
!Blood gas:Hypoxemia|Chest X-ray:Bilateral patchy opacities|Oxygenation and ventilatory support|Work of breathing eases
!CK:Elevated|ECG:Transient ectopy|Trauma assessment and cardiac monitoring|Rhythm stabilizes under observation
Glucose:Within range|Slit lamp:Linear fluorescein uptake|Corneal protection and topical antibiotic assessment|Discomfort eases
!Creatinine:Within range|Tonometry:Markedly elevated eye pressure|Urgent pressure reduction and ophthalmology|Eye pressure starts falling
Glucose:Within range|Ocular ultrasound:Tethered mobile retinal membrane|Emergency retina repair referral|Retina team accepts handoff
!Glucose:Within range|Fundoscopy:Pale retina with cherry-red macula|Activate emergency retinal stroke pathway|Time of onset confirmed for stroke team
Glucose:Above range|Fundoscopy:Diffuse hemorrhages with tortuous veins|Urgent retinal and vascular risk evaluation|Macular assessment arranged
CBC:No leukocytosis|Slit lamp:Anterior chamber cells and flare|Urgent ophthalmology for cycloplegia and inflammation control|Photophobia eases
!Corneal smear:Organisms visible|Slit lamp:Corneal infiltrate with epithelial defect|Emergency eye consultation and topical antimicrobials|Corneal infection under close review
CRP:Within range|Orbit MRI:Optic nerve enhancement|Neuro-ophthalmology and steroid eligibility assessment|Visual function monitored
Glucose:Elevated|Ocular ultrasound:Mobile vitreous echoes|Urgent retinal tear evaluation|Retinal assessment underway
CRP:Elevated|Slit lamp:Deep nonblanching inflammation|Urgent eye review for systemic anti-inflammatory care|Pain starts easing
!Blood gas:Acidemia|Airway exam:Progressive upper airway swelling|Immediate IM epinephrine, airway and circulation support|Voice strengthens and perfusion improves
CBC:No major abnormality|Airway exam:No mucosal swelling|Antihistamine and observe for systemic symptoms|Itching decreases
!Electrolytes:Potassium within range|Airway exam:Progressive tongue edema|Emergency airway assessment and stop ACE inhibitor|Airway protected while swelling persists
!Complement C4:Low|Airway exam:Mucosal swelling|Airway protection and targeted C1 inhibitor pathway|Swelling begins to recede
CBC:No leukocytosis|Skin exam:Vesicles in contact distribution|Remove exposure and topical anti-inflammatory care|Itching lessens
CBC:No leukocytosis|Soft tissue ultrasound:Edema without collection|Cold compress and symptomatic sting care|Local pain decreases
Complement C4:Reduced|Skin exam:Diffuse urticarial eruption|Withdraw trigger and treat joint and skin symptoms|Joint discomfort eases
!CBC:Eosinophilia|Skin exam:Facial edema and extensive eruption|Stop culprit drug and assess organ injury urgently|Liver and renal monitoring underway
!Electrolytes:Early volume depletion|Skin exam:Mucosal erosions and epidermal loss|Stop culprit drug and urgent specialist supportive care|Skin and mucosal protection underway
!Blood gas:Metabolic acidosis|Abdominal ultrasound:No target sign|Pediatric fluid resuscitation and antiemetic assessment|Perfusion improves
!Co-oximetry:Carboxyhemoglobin elevated|ECG:Sinus tachycardia|High concentration oxygen and hyperbaric assessment|Headache and confusion ease
!Blood gas:Respiratory acidosis|Capnography:Slow ventilations with rising CO₂|Support ventilation and give naloxone|Spontaneous breathing improves, recurrence possible
!Salicylate level:Toxic range|ECG:Sinus tachycardia|Toxicology, alkalinization and dialysis assessment|Serial levels and pH monitored
!Blood gas:High gap acidosis|Eye exam:Reduced visual acuity|Fomepizole and urgent dialysis assessment|Further toxic metabolite formation limited
!Urinalysis:Calcium oxalate crystals|ECG:Prolonged QT|Fomepizole and urgent dialysis assessment|Renal and metabolic support underway
Acetaminophen level:Above treatment threshold for timed ingestion|Abdominal ultrasound:No obstruction|Start N-acetylcysteine and monitor hepatic function|Antidote infusion underway
Electrolytes:No major disturbance|Bladder scan:Retention|Toxicology support, sedation and cooling as needed|Agitation subsides
!CK:Elevated|Neurologic exam:Inducible clonus|Stop serotonergic agents, sedation and cooling|Clonus and temperature decrease
!Cholinesterase:Depressed activity|Airway exam:Copious secretions|Protect staff, support airway and start atropine and oxime therapy|Bronchial secretions diminish
!Lithium level:Elevated|Neurologic exam:Coarse tremor and ataxia|Hold lithium, IV hydration and dialysis assessment|Renal clearance monitored
!CBC:Hemoglobin falling|Perfusion exam:Cool extremities with delayed refill|Blood resuscitation and urgent source control|Peripheral perfusion improves
!CBC:Anemia and thrombocytopenia|Endoscopy:Bleeding esophageal varices|Resuscitation, vasoactive therapy, antibiotics and urgent endoscopy|Endoscopic control underway
CBC:Mild anemia|Endoscopy:Linear mucosal tear|Support circulation and assess endoscopic hemostasis|Retching stops
!Lactate:Elevated|Chest CT:Mediastinal air near esophagus|Nothing by mouth, IV antibiotics and emergency surgery|Leak control plan underway
Electrolytes:Within range|Endoscopy:Impacted food bolus|Protect airway and arrange urgent endoscopic removal|Swallowing improves after removal
!CBC:Falling hemoglobin|Abdominal CTA:Contrast leak beside diverticulum|Resuscitate and involve GI and interventional radiology|Bleeding control arranged
Lactate:Mild elevation|Abdominal CT:Segmental watershed colitis|Bowel rest, restore perfusion and assess surgical risk|Cramping eases
CRP:Elevated|Abdominal CT:Continuous inflammation extending from rectum|GI review and exclude infection before flare therapy|Hydration improves
CRP:Elevated|Abdominal CT:Skip areas of ileal inflammation|GI review and evaluate abscess or obstruction|Pain controlled during evaluation
Electrolytes:Mild bicarbonate loss|Abdominal ultrasound:No focal inflammatory changes|Oral or IV rehydration and nausea relief|Tolerating sips
!Glucose:Markedly low|Neurologic exam:Impaired attention|Correct glucose by safe route and recheck|Alertness improves
!Blood gas:Metabolic acidosis with ketonemia|ECG:Sinus tachycardia|DKA fluids and potassium-guided insulin protocol|Perfusion improves before acidosis resolves
!Osmolality:Markedly elevated|Neurologic exam:Diffuse slowing|Controlled fluid and electrolyte replacement with HHS protocol|Perfusion improves gradually
!Electrolytes:High potassium|ECG:Peaked T waves|Emergency cardiac stabilization and potassium lowering|ECG changes begin resolving
Electrolytes:Low potassium|ECG:Prominent U waves|Monitored potassium replacement and magnesium check|Ectopy decreases
!Electrolytes:Markedly low sodium|Neurologic exam:Confusion|Symptom-guided sodium correction with close monitoring|Neurologic status stabilizes
Electrolytes:High sodium|Perfusion exam:Dry mucosa|Restore perfusion then controlled free water replacement|Thirst eases gradually
!Electrolytes:Low ionized calcium|ECG:Long QT|Monitored calcium replacement|Spasms subside
Electrolytes:Low magnesium|ECG:QT prolongation|Monitored magnesium replacement|Rhythm steadies
!Electrolytes:Marked phosphate depletion|ECG:Ventricular ectopy|Adjust nutrition, give thiamine and replace electrolytes|Electrolyte replacement underway
`.trim().split('\n'))
paths.push(...`
!β-hCG:Positive|Pelvic ultrasound:Adnexal gestation outside uterus|Urgent OB evaluation for operative or medical management|Hemorrhage precautions in place
!Urine protein:Elevated|Neurologic exam:Hyperreflexia|Airway support, magnesium and emergency OB hypertension pathway|Convulsions controlled
!Fibrinogen:Falling|Obstetric ultrasound:Retroplacental collection|Obstetric hemorrhage response and urgent delivery assessment|Blood and delivery teams ready
CBC:Anemia|Obstetric ultrasound:Placenta covering cervical opening|Avoid digital exam and activate OB bleeding pathway|Placental bleeding monitored
!CBC:Maternal hemoglobin preserved|Fetal monitor:Profound fetal bradycardia|Emergency operative delivery and neonatal resuscitation team|Neonatal team ready for blood replacement
!CBC:Hemoglobin falling|Fetal monitor:Prolonged fetal deceleration|Immediate obstetric surgery and hemorrhage response|Operative control underway
!CBC:Hemoglobin falling|Uterine exam:Boggy enlarged uterus|Postpartum hemorrhage protocol with uterine massage and uterotonics|Uterine tone improves
Electrolytes:Low potassium|Obstetric ultrasound:Intrauterine pregnancy|Rehydrate, assess thiamine needs and control vomiting|Tolerating fluids
Fluid testing:Ferning present|Obstetric ultrasound:Low fluid volume|OB review for infection and gestation-specific management|Fetal monitoring established
!CBC:Neutrophilia|Fetal monitor:Fetal tachycardia|Prompt IV antibiotics and OB delivery planning|Maternal perfusion supported
!Lactate:Elevated|Aortic CTA:Ascending aortic flap|Emergency cardiac surgery and perfusion-guided impulse control|Surgical transfer underway
!CBC:Anemia|Aortic ultrasound:Large abdominal aneurysm|Emergency vascular repair and blood support|Hemorrhage team takes over
!Lactate:Elevated|Vascular Doppler:Absent distal arterial signal|Emergency vascular reperfusion and anticoagulation assessment|Limb salvage team mobilized
D-dimer:Elevated|Venous ultrasound:Noncompressible deep vein|Assess bleeding risk and initiate indicated anticoagulation|Clot extension prevention underway
CBC:No marked leukocytosis|Venous ultrasound:Superficial thrombus without deep extension|Symptom relief and extension risk assessment|Local pain eases
!Glucose:Within range|Neck CTA:Carotid mural hematoma|Urgent stroke and vascular team evaluation|Neurologic checks continue
!ESR:Markedly elevated|Temporal artery ultrasound:Halo sign|Immediate glucocorticoid pathway and urgent eye assessment|Vision protection treatment started
CBC:Hemoglobin preserved|Vascular Doppler:To-and-fro flow at aneurysm neck|Urgent vascular repair assessment|Expansion monitored
LDH:Elevated|Chest CT:Compressed superior vena cava|Elevate head and urgently assess airway and venous decompression|Breathing easier upright
!Lactate:Marked elevation|Aortic CTA:Distal aortic cutoff|Emergency vascular reperfusion and anticoagulation assessment|Bilateral limb salvage underway
!β-hCG:Negative|Pelvic ultrasound:Enlarged ovary with twisted pedicle|Urgent operative detorsion evaluation|Gynecologic surgery mobilized
CBC:Mild anemia|Pelvic ultrasound:Collapsed complex cyst and free fluid|Analgesia and serial bleeding assessment|Pain easing under observation
STI testing:Positive gonococcal test|Pelvic ultrasound:Thickened fluid-filled tubes|Empiric pelvic infection antibiotics and follow-up|Symptoms monitored after first therapy
!CBC:Leukocytosis|Pelvic ultrasound:Complex tubo-ovarian collection|IV pelvic infection antibiotics and drainage evaluation|Source control review underway
CBC:Mild neutrophilia|Soft tissue ultrasound:Localized vulvar collection|Gynecologic drainage and catheter assessment|Pressure improves after drainage
β-hCG:Negative|Pelvic ultrasound:Ovarian cyst with ground glass echoes|Analgesia and gynecologic follow-up after emergency exclusion|Cramping eases
CBC:Microcytic anemia|Pelvic ultrasound:Multiple uterine masses|Stabilize bleeding and assess medical hemostasis|Bleeding slows
CBC:No marked leukocytosis|Pelvic exam:Retained material seen|Remove foreign body and evaluate infection|Local pressure resolves
!CBC:Hemoconcentration|Pelvic ultrasound:Enlarged ovaries with ascites|Specialist fluid management and thrombosis assessment|Urine output monitored
CBC:Mild leukocytosis|Pelvic ultrasound:Heterogeneous uterine mass with central degeneration|Obstetric or gynecology review and supportive analgesia|Focal pain eases
!Electrolytes:Low sodium|Perfusion exam:Delayed refill|Immediate stress steroids and fluid resuscitation|Pressure begins recovering
!Thyroid panel:High free T4 with suppressed TSH|ECG:Rapid atrial rhythm|Thyroid storm protocol and intensive support|Temperature and rate decline
!Thyroid panel:Very low free T4|ECG:Slow low-voltage rhythm|Critical care, stress steroids and thyroid replacement|Ventilation stabilizes
!Cortisol:Low|Brain MRI:Hemorrhagic sellar mass|Emergency steroid coverage and neurosurgical assessment|Perfusion improves while vision monitored
Osmolality:High serum with dilute urine|Perfusion exam:Dry mucosa|Controlled water replacement and desmopressin assessment|Urine losses decrease
Osmolality:Low serum with concentrated urine|Volume exam:No edema or depletion|Severity-guided sodium management and review fluid intake|Sodium trajectory monitored
!Glucose:Elevated|ECG:Sinus tachycardia|Expert adrenergic crisis management with alpha blockade assessment|Pressure surges diminish
Electrolytes:High calcium|ECG:Short QT|Assess hypercalcemia severity and restore volume|Nausea improves
Cortisol:Low with low ACTH|Volume exam:Reduced perfusion|Immediate stress steroids and fluid resuscitation|Pressure improves
!Glucose:Low with inappropriate endogenous insulin|Pancreatic imaging:Small enhancing pancreatic lesion|Correct glucose and monitor for recurrence|Attention improves with glucose
!CK:Rising|Compartment pressure:Critically reduced perfusion gradient|Emergency surgical decompression pathway|Pressure falls after release
CBC:Hemoglobin preserved|Limb X-ray:Anterior humeral head displacement|Supervised reduction and neurovascular reassessment|Joint alignment restored
CBC:Hemoglobin preserved|Limb X-ray:Posterior displacement on axillary view|Supervised reduction and neurovascular reassessment|Joint alignment restored
CBC:No marked abnormality|Wrist MRI:Scaphoid fracture line|Wrist immobilization and fracture review|Pain improves with immobilization
CBC:Hemoglobin preserved|Limb X-ray:Distal radial cortical break|Splint and assess alignment for reduction|Wrist pain eases
CBC:Mild anemia|Hip X-ray:Femoral neck fracture|Analgesia and urgent orthopedic admission|Comfort improves at rest
CBC:No marked abnormality|Tendon ultrasound:Achilles discontinuity|Protect in plantar flexion and orthopedic review|Tendon protected from stretch
CBC:No marked abnormality|Limb X-ray:High-riding patella|Immobilize knee in extension and urgent orthopedic review|Knee stabilized
CBC:No marked abnormality|Foot CT:Tarsometatarsal widening|Non-weight-bearing immobilization and urgent orthopedic review|Midfoot protected
!Urinalysis:No pyuria|Spine MRI:Severe compression of lumbar nerve roots|Emergency spine decompression assessment|Surgical review underway
!CBC:Anemia with reticulocytosis|Chest X-ray:New segmental infiltrate|Oxygen assessment, antibiotics, analgesia and urgent transfusion review|Breathing becomes less labored
CBC:Isolated thrombocytopenia|Blood smear:Large platelets without fragmentation|Bleeding-guided hematology review for steroids or IVIG|Bleeding precautions established
!CBC:Anemia and severe thrombocytopenia|Blood smear:Schistocytes|Emergency plasma exchange and hematology protocol|Exchange team mobilized
!Coagulation panel:Prolonged clotting times with low fibrinogen|Blood smear:Red cell fragments|Treat underlying trigger and support active bleeding|Hemostatic support underway
!Coagulation panel:Isolated prolonged aPTT|Joint ultrasound:Complex joint effusion|Prompt deficient factor replacement pathway|Joint bleeding slows
Factor studies:Low von Willebrand activity|Bleeding exam:Mucosal oozing|Local hemostasis and hematology-directed factor therapy|Oozing decreases
!Direct antiglobulin test:Positive after transfusion|Urine exam:Dark urine with heme|Stop transfusion immediately and activate blood bank reaction protocol|Circulatory and renal support underway
CBC:Anemia with reticulocytosis|Blood smear:Bite cells|Remove oxidant trigger and support hemolysis|Hemoglobin trend monitored
Direct antiglobulin test:IgG positive|Blood smear:Spherocytes|Hematology-directed steroids and transfusion assessment|Anemia support underway
CBC:Cytopenias with circulating blasts|Blood smear:Numerous immature cells|Urgent hematology admission and tumor lysis assessment|Metabolic surveillance established
`.trim().split('\n'))
const plans=paths.map(row=>{
 const [lab,study,care,response]=row.replace(/^!/,'').split('|')
 return {urgent:row.startsWith('!'),lab:lab.split(':'),study:study.split(':'),care,response}
})
function manageVisit(i){
 state.run={i,sim:{turn:0,delay:0,orders:[],actions:[],log:[],stage:0,tab:0}}
 render()
}
function menu(i){
 const p=cases[i].pattern,plan=plans[p],base=p-p%10
 const pool=plans.slice(base,base+10)
 const unique=a=>[...new Set(a)].sort()
 const labs=unique(['CBC','Glucose','Electrolytes',...pool.map(r=>r.lab[0])])
 const studies=unique(['Chest X-ray','ECG',...pool.map(r=>r.study[0])])
 return [labs,studies]
}
function report(i,name){
 const p=cases[i].pattern,r=plans[p]
 for(const pair of [r.lab,r.study])if(pair[0]===name)return pair[1]
 if(name==='CBC'&&[193,199].includes(p))return 'Low platelet count'
 if(name==='CBC'&&p===73)return 'Anemia and thrombocytopenia'
 if(name==='CBC'&&[0,2,10,16,19,20,40,60,90,100,111].includes(p))return 'Hemoglobin and platelet count within reference ranges'
 if(name==='Glucose'&&[131,132].includes(p))return 'Markedly elevated'
 if(name==='Glucose'&&[170,173,178].includes(p))return 'Below reference range'
 if(name==='ECG'){
 const hr=cases[i].vitals.split(' ')[0]
 return 'Arrival rate '+hr+'/min. Rhythm interpretation unavailable in this scenario.'
 }
 if(name==='Chest X-ray'&&[4,9,21,26,27,85,88,123,158].includes(p))return 'Abnormal chest film. Further characterization needed.'
 if(name==='CBC'&&[3,8,14,31,33,51,52,53,54,56,58,61,77,123,149,162,163].includes(p))return 'Elevated white cell count'
 if(name==='CBC'&&[23,26,28,121,125,140,142,145,146,161,166,190,192,193,196,197,198].includes(p))return 'Anemia on repeat sampling'
 if(name==='Electrolytes'&&p===131)return 'Low bicarbonate with elevated anion gap'
 if(name==='Chest X-ray'&&[0,5,7,74].includes(p))return 'Hyperinflated lungs'
 if(name==='Glucose'&&![73,75,80,81,82,89,110,112,116,117,129,139,147,171,172,179].includes(p))return 'No critical glucose alert'
 if(name==='Electrolytes'&&[0,1,2,3,4,10,11,16,19,20,40,60,90,100].includes(p))return 'Sodium and potassium within reference ranges'
 if(name==='Chest X-ray'&&[1,10,16,19,20,40,60,90,100,110].includes(p))return 'No focal opacity or pneumothorax'
 return 'No additional diagnostic finding modeled. This does not exclude disease.'
}
function simDo(type,k){
 const {i,sim:s}=state.run
 if(type==='tab')s.tab=k
 if(type==='order'){
  const name=menu(i)[s.tab][k]
  if(!s.orders.some(o=>o.name===name))s.orders.push({name,at:s.turn,due:s.turn+(/CT|MRI|Endoscopy|imaging/i.test(name)&&!/^ECG/.test(name)&&!/^Electrolytes/.test(name)?2:1)})
 }

 drawSim(i,s,true)
 if(type==='tab'&&k===4)document.querySelector('.pumps').scrollIntoView?.({block:'start'})

 if(type==='tab'&&k===2)document.querySelector('.sim .tabs').scrollIntoView?.({block:'start'})
}
function drawSim(i,s,keep=false){
 initChart(s)
 const c=cases[i],p=c.pattern,r=plans[p],v=visit(i),m=readings(i,s),initial=readings(i,{})
 const tabs=['Labs','Imaging & exams','Treatment','Timeline','IV drips']
 const status=s.end||(s.chart.convulsing?'Active seizure':s.chart.overload?'Poor fluid tolerance':s.stage?'Responding':s.delay&&r.urgent?'Deteriorating':s.delay?'Unresolved':'Under observation')
 const btn=(label,type,k=0,style='',disabled=false)=>'<button class="'+style+'" '+(disabled?'disabled':'')+' onclick="simDo(\''+type+'\','+k+')">'+label+'</button>'
 const results=s.orders.map(o=>'<div class="lab"><b>'+o.name+'</b> · +'+elapsedLabel(o.at*5)+'<br>'+(Math.round(o.due*300)>clockSeconds(s)?(s.end?'Pending at handoff':'Pending · '+'<span data-until="'+(o.due*5)+'">'+elapsedLabel(5*(o.due-s.turn))+'</span> remaining'):'<strong>+'+elapsedLabel(o.due*5)+'</strong> · '+report(i,o.name))+'</div>').join('')
 const timeline=s.log.map(([t,a,n,obs])=>'<div class=lab><b>+'+elapsedLabel(t)+' · '+a+'</b><p>'+n+'</p><small>HR / RR / SpO₂ / BP · '+obs.join(' · ')+'</small></div>').join('')||'<p>No time has elapsed.</p>'
 const oldY=window.scrollY||0
 const controls=s.end?'<h3>'+c.dx+'</h3><p>'+c.update+'</p><b>Teaching points · compare with your timeline</b><p>'+r.care+'</p><div class=row><button class=primary onclick="manageVisit('+i+')">Replay patient</button><button onclick="start('+i+')">Try original quiz</button></div><h3>Clinical timeline</h3>'+timeline:
 '<div class="row tabs">'+tabs.map((t,j)=>btn(t,'tab',j,j===s.tab?'primary':'',false)).join('')+'</div>'+
 (s.tab===4?'':s.tab===3?timeline:s.tab===2?orderPanel(i,s):
 '<p>Results appear automatically as the clock runs.</p><div class="orders">'+menu(i)[s.tab].map((a,k)=>{const sent=s.orders.some(o=>o.name===a);return btn((sent?'✓ ':'+ ')+a,'order',k,'',sent)}).join('')+'</div>')
 const update=s.log.length?'<p class=finding role=status>'+s.log[0][2]+'</p>':''
 display('<nav><button onclick="home()">Case library</button><small>Manage patient · '+levels[c.level]+' · '+difficulty[state.diff]+'</small></nav><article class="case sim"><div class=station>'+bedMonitor(i,s)+
 (!s.end?'<div class=row>'+btn('Individual orders','tab',2)+btn('Manage IV drips','tab',4)+'<button onclick="finishVisit()">Hand off</button></div>':'')+update+'</div>'+
 '<div class=chart><div class=tag>'+c.topic+' · '+status+'</div>'+intake(i)+update+
 (s.tab===4?pumpPanel(i,s):'')+ledger(s)+(results?'<h3>Orders & results</h3><div aria-live=polite>'+results+'</div>':'')+controls+
 (s.tab===4?'':pumpPanel(i,s))+infusionTrend(i,s)+
 '<p><small>Unscored simulation · Compressed time and scripted responses. Only selected results are modeled. Effects and time intervals are illustrative. Dose options are simulation inputs only and do not establish appropriate prescribing. Challenge allows less time before handoff. Waveforms are illustrative.</small></p></div></article>')
 if(keep){
  window.scrollTo(0,oldY)
  if(typeof document.getElementById==='function'){
   const panel=document.querySelector('.sim .tabs')
   if(panel && (s.end||s.tab===3))panel.scrollIntoView({block:'start'})
  }
 }
}
