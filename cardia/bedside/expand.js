// Each index identifies one clinical pattern. The five columns hold separate presenting histories.
// Existing hand-written cases retain their original numeric IDs and scoring keys.
const originalPatterns=[
 0,10,20,30,40,50,60,70,80,90,
 1,100,110,120,51,111,21,130,81,11,
 41,31,12,140,131,22,71,52,2,91,
 150,23,13,160,170,32,72,61,112,180,
 42,141,190,113,53,24,73,33,171,6
]
const groups=clinicalPatterns.trim().split('@').slice(1).map(block=>{
 const [topic,...lines]=block.trim().split('\n')
 return lines.map(line=>{
 const [dx,mechanism,sign,result,...histories]=line.split('|').map(s=>s.trim())
 return {dx,mechanism,sign,result,histories,topic}
 })
})
const patterns=groups.flat()
patterns.forEach((row,p)=>row.bedside=bedside[p])
const subjectList=groups.map(rows=>rows[0].topic).sort()
const legacyTopics=Array.from({length:5},(_,l)=>[...new Set(cases.filter(c=>c.level===l).map(c=>c.topic))].sort())
const caseByPattern=Array.from({length:5},()=>[])
originalPatterns.forEach((p,i)=>{
 const c=cases[i]
 if(c.topic!==patterns[p].topic)throw Error('Original case mismatch '+i)
 caseByPattern[c.level][p]=i
 c.pattern=p
})
// Fictional observations, in pulse, respiratory rate, saturation and blood pressure order.
const profiles={
 calm:'82 16 99 124/76',pain:'103 20 98 142/84',sick:'111 23 96 108/66',
 lung:'114 28 90 116/72',shock:'126 28 94 84/54',high:'95 19 97 176/102',
 child:'128 29 97 98/60',infant:'154 42 96 84/50',pedsLung:'156 46 90 88/54'
}
const measures={}
for(const [key,indices] of Object.entries({
 pain:[2,12,20,22,25,30,31,32,34,35,37,38,39,43,56,57,58,60,62,68,90,91,95,96,99,124,126,137,140,150,152,155,157,160,161,164,165,169,180,181,182,183,184,185,186,187,188,189],
 sick:[1,3,8,14,15,17,24,29,50,52,53,54,55,59,63,64,65,80,87,89,102,103,106,107,108,110,113,114,116,119,120,121,122,123,125,127,128,129,130,132,135,136,139,142,143,144,147,149,162,163,166,168,173,174,177,178,192,196,197,198,199],
 lung:[0,4,5,6,7,9,18,21,27,42,85,88,158,190],
 shock:[23,26,28,33,36,44,51,61,100,145,146,151,170,193],
 high:[11,13,66,93,141,176],
 child:[70,73,76,77,78,109],infant:[71,75,79],pedsLung:[72,74]
}))for(const i of indices)measures[i]=profiles[key]
Object.assign(measures,{1:'118 28 91 108/68',2:'110 26 93 122/76',40:'68 16 99 112/68',41:'150 20 97 112/68',45:'34 22 96 88/54',47:'133 21 97 122/78',49:'172 26 94 92/58',81:'142 34 96 96/60',82:'42 10 93 92/58',84:'96 22 91 126/76',85:'120 34 76 128/72',86:'110 28 82 134/80',110:'108 22 99 124/74',111:'54 6 86 96/62',112:'118 36 99 116/74',116:'122 24 98 148/82',117:'136 28 96 166/94',118:'54 26 89 98/62',131:'122 32 98 104/62',133:'48 19 97 100/66',141:'110 24 95 184/112',171:'158 30 94 152/62',172:'44 9 90 88/56',176:'127 23 97 214/118'})
function observations(p,l){
 const v=(measures[p]||profiles.calm).split(' ')
 const variation=(p*7+l*3)%9-4
 if(p!==41)v[0]=String(+v[0]+variation)
 if(p===111&&l===4)v[2]='97'
 if(p===2&&l===4)v[2]='89'
 if(p===150&&l===2)v[3]='162/66'
 v[3]=v[3].split('/').map(n=>+n+variation).join('/')
 return v.join(' ')
}
function patient(p,l){
 const step=(p*13+l*7)
 const months={70:18,71:8,74:4,75:1,78:19,79:1,109:7}
 if(months[p])return (p===75||p===79?(p===75?4:1)+l+' weeks':months[p]+l+' months')
 let [min,span]=[21,52]
 if(p>=140&&p<150||p>=160&&p<170)[min,span]=[21,20]
 if([156,48,93,151,185,39,94].includes(p))[min,span]=[60,27]
 if([72,73,76,77].includes(p))[min,span]=[3,4]
 if(p===103||p===194)[min,span]=[12,20]
 return (min+step%span)+' years'
}
function presentation(row,p,l){
 const age='Age '+patient(p,l)+' · '
 const details=[
 row.sign+'. '+row.bedside,
 row.bedside,
 row.sign+'. '+row.bedside,
 row.bedside+'. '+row.sign,
 row.sign+'. '+row.bedside
 ]
 return age+details[l]+'.'
}
for(let l=0;l<5;l++)for(let p=0;p<patterns.length;p++){
 if(caseByPattern[l][p]!==undefined)continue
 const row=patterns[p]
 const i=cases.length
 caseByPattern[l][p]=i
 const old=originalPatterns.indexOf(p)
 if(old>=0&&p!==6)reading[i]=reading[old]
 cases.push({level:l,pattern:p,generated:true,topic:row.topic,title:row.histories[l],
 story:presentation(row,p,l),update:(l===1?row.sign+'. ':'')+row.result+'.',dx:row.dx,vitals:observations(p,l)})
}
// Interleave topics on the all-topics view. Filtering keeps IDs and scores stable.
const levelLists=caseByPattern.map((ids,l)=>{
 const order=[]
 for(let round=0;round<10;round++)for(let j=0;j<groups.length;j++){
 const topic=(j+round*3+l*7)%groups.length
 order.push(ids[topic*10+((round*3+topic*7+l)%10)])
 }
 return order
})
const rivals=[
 '572 263 147 845 623 078 943 052 350 634',
 '231 320 410 912 205 142 137 816 715 301',
 '384 672 507 826 809 217 713 612 364 716',
 '781 473 695 147 163 982 241 036 592 528',
 '581 794 846 620 268 081 234 195 420 175',
 '468 259 319 251 061 132 045 815 705 215',
 '812 025 301 426 356 426 758 634 016 120',
 '746 953 470 612 027 914 387 046 460 156',
 '140 086 309 205 650 468 451 869 579 728',
 '651 569 843 428 382 691 059 315 243 561',
 '123 054 301 209 517 140 781 681 746 036',
 '134 840 730 427 319 340 781 628 716 472',
 '125 025 013 420 321 601 578 869 769 678',
 '512 290 160 485 837 601 523 849 479 148',
 '572 209 345 425 325 246 523 018 943 827',
 '152 092 935 429 372 602 508 421 365 201',
 '183 059 347 201 723 169 951 246 013 651',
 '832 629 083 024 579 427 179 459 035 705',
 '849 273 173 481 381 048 781 681 304 051',
 '631 259 316 261 513 413 783 861 761 128'
]
