// Alegorie Víry. Matěj Baťha's v25 front photograph fixes the people,
// curved brackets, crest, and attributes at 960 × 1440. Horizontal and
// vertical scales come from the niche and cornice on the IPR elevations.
// Side volumes are approximate. No repeated or invented figures.
import {mix} from '../vitus/mesh.js'
import {point as P,uv,shades as S} from './stone.js'

export const U=x=>50.04+(x-480)*.005233
export const Y=y=>29.154-.005952*y
// Inverse rays of the full off-axis camera recorded in faith.json.
// Each loft ring gets a physical depth. Reprojecting its profile onto
// that ring keeps the eyes, fingers, cross and projecting knee aligned
// at pavement height, even though they sit on different planes.
export function faithPoint(x,y,d){
  const dx=-420.26699844+.999719145*x+.004789048*y
  const dy=2616.7975201+.0003331305*x-.982112015*y
  const dz=-2562.53190969+.023696396*x-.188236702*y
  const t=(14.26-d)/(.025257561*dx-dz)
  return P(49.7+dx*t,14.501+dy*t,d)
}
const behind=([x,y,z],h)=>[x,y,z-h]

const folds=[
 // Main robe, stepping left foot, raised right arm and chalice
 [[496,464,483],[511,443,499],[529,435,505],[550,436,507],[572,431,512],
  [579,398,549],[600,386,568],[620,379,585],[636,379,611],[661,381,623],
  [680,386,611],[703,392,610],[746,390,601],[789,380,607],[815,361,607],
  [831,364,567],[875,370,564],[914,373,563],[943,387,562],[976,398,562],
  [1004,383,562],[1020,376,557]],
 [[472,337,349],[481,325,357],[501,326,359],[518,322,356],[539,312,356],
  [556,304,359],[578,307,364],[599,307,358],[618,309,386],[644,318,408],
  [673,313,409],[692,315,413],[728,317,407],[751,329,397],[769,326,399],
  [802,324,392],[825,341,395],[843,368,395]],
 [[752,425,437],[775,405,451],[818,400,460],[884,397,460],[928,393,453],
  [953,384,445],[970,383,430],[982,389,419]],
 // Forearm in front of the shaft and projecting face.
 [[635,597,606],[643,585,616],[655,564,623],[670,542,611],[682,535,586],
  [692,542,578],[713,546,562],[721,549,554]],
 [[512,465,477],[520,450,490],[537,443,497],[552,442,494],[566,451,487],[578,462,477]],
 // Two different putti. The hand and hanging foot break the plinth line.
 [[953,330,349],[967,314,364],[981,305,369],[996,312,364],[1014,319,360],
  [1022,312,365],[1046,265,368],[1057,258,368],[1071,311,369],[1091,319,369],
  [1112,309,379],[1130,271,386],[1150,265,375],[1164,278,350],[1171,295,331]],
 [[1098,344,369],[1108,334,377],[1130,341,367],[1164,338,362],[1183,334,355],[1196,330,357]],
 [[1005,279,289],[1022,264,298],[1048,250,307],[1081,253,304],[1099,271,299],[1110,273,286]],
 [[902,625,638],[910,612,655],[923,604,660],[943,600,652],[953,591,650],
  [967,573,662],[980,564,673],[992,572,685],[1004,583,691],[1017,580,676],
  [1034,580,669],[1058,580,690],[1077,589,678],[1094,587,673],[1124,582,668],
  [1144,583,675],[1156,577,681],[1168,614,684],[1171,656,676]],
 [[1040,619,639],[1052,606,646],[1076,601,630],[1105,586,611],[1118,571,601],[1127,568,596]],
]
const depths=[
 [-.421,.012],[-.439,-.008],[-.152,.148],[-.071,.164],[-.21,.112],
 [-.315,.153],[-.202,.212],[-.184,.129],[-.339,.133],[-.23,.204],
]
function figures(w){
 const {b}=w,p=faithPoint
 for(const [j,rows]of folds.entries()){
   const [d,front]=depths[j]
   const large=j<2,n=large?15:10,last=rows.length-1
   const at=(s,k,sign)=>{
     const [v,a,c]=rows[k],x=mix(a,c,s)
     const r=Math.min((c-a)*.00223,(front-d)*.612)
     const round=Math.sqrt(Math.max(0,1-(2*s-1)**2))
     const ripple=large?.019*Math.sin(x*.139+v*.019)*Math.sin(s*Math.PI):0
     const center=front-r
     return sign>0?p(x,v,center+r*round+ripple):behind(p(x,v,center),r*round)
   }
   for(const sign of [-1,1]){
     b.grid(sign>0?'photo':'stone',n,last,(s,t,i,k)=>at(s,k,sign),
       (s,t,q,i,k)=>uv(mix(rows[k][1],rows[k][2],s),rows[k][0]),
       sign>0?1.137:S.sand)
   }
   for(const k of [0,last]){
     for(let i=1;i<n;i++){
       const q=(l,t)=>at(l/n,k,t)
       b.face('stone',q(i,1),q(i,-1),q(i-1,-1),i>1?q(i-1,1):null,S.sand)
       if(i===n-1)b.face('stone',q(i,1),q(i,-1),q(n,1),null,S.sand)
     }
   }
 }
}

function attributes(w){
 const {b}=w,p=faithPoint
 function gold(corners,depth){
   const ends=corners.map(([x,y])=>p(x,y,depth))
   b.face('photo',...ends,1.194,corners.map(x=>uv(...x)))
   for(const i of corners.keys()){
     const j=(i+1)%4
     b.face('stone',ends[i],ends[j],behind(ends[j],.044),behind(ends[i],.044),S.gold)
   }
 }
 gold([[501,521],[635,446],[635,468],[501,544]],.043)
 gold([[553,423],[576,417],[570,657],[546,670]],.064)
 // The papal cross has three bars. The opposite crozier terminates in
 // an involute, with the lower staff disappearing behind the putto.
 const rod=(a,c,d,r=.012,t=S.gray)=>b.line('stone',p(...a,d),p(...c,d),r,6,t)
 rod([211,737],[332,1134],.076,.018)
 for(const [x,y,r]of [[216,750,19],[222,774,29],[229,795,20]]){
   rod([x-r,y+4],[x+r,y-4],.078,.013)
   for(const s of [-1,1]){
     const m=p(x+s*r,y-s*4,.076)
     b.lathe('stone',...m,[[-.02,.006],[0,.022],[.02,.006]],7,S.gray)
   }
 }
 rod([693,865],[632,1139],.056,.021)
 const spiral=[]
 for(let j=0;j<=38;j++){
   const a=1.9-j*.186,r=31-.665*j
   spiral.push(p(697+r*Math.cos(a),849+.77*r*Math.sin(a),.064))
 }
 b.rail('stone',spiral,.024,8,S.gray)
 for(const [x,y,size]of [[240,821,.038],[244,834,.03],[689,880,.041],[676,940,.038]]){
    b.lathe('stone',...p(x,y,.072),[[-.026,.022],[-.012,size],[.012,size],[.026,.022]],9,S.gray)
 }
}

function niche(w){
 const {b}=w,p=faithPoint
 function field(x,X,y,B,d,g=1.09){
    b.grid('photo',8,4,(s,t)=>p(mix(x,X,s),mix(y,B,t),d),
      (s,t)=>uv(mix(x,X,s),mix(y,B,t)),g)
 }
 function border(a,c,y,h,d,back=-.411,g=.992){
    field(a,c,y,h,d,g)
    const edges=[[a,y],[c,y],[c,h],[a,h]]
    for(let i=0;i<4;i++){
      const m=p(...edges[i],d),n=p(...edges[(i+1)%4],d)
      if(i===2){
        const top=h,below=h+Math.min(38,Math.max(0,d-back)*108)
        b.face('photo',m,n,behind(n,d-back),behind(m,d-back),.893,
           [uv(c,top),uv(a,top),uv(a,below),uv(c,below)])
      }else b.face('stone',m,n,behind(n,d-back),behind(m,d-back),S.plaster)
    }
 }
 // Cut the half-vault into the transept. The wire net in its shadow
 // comes from an unoccluded patch beside the chalice.
 const arc=t=>[mix(221,739,.5-.5*Math.cos(Math.PI*t)),651-193*Math.sin(Math.PI*t)]
 function lid(s,t){
   const [x,y]=arc(s)
   return [x,mix(420,y,t)]
 }
 b.grid('photo',36,10,(s,t)=>p(...lid(s,t),-.39),(s,t)=>uv(...lid(s,t)),.992)
 const hollow=(s,t)=>{
   const [x,y]=arc(s)
   return p(x,mix(y,1241,t),-.396-.526*Math.sin(Math.PI*s)*Math.min(1,t*5.8))
 }
 // Map the distinct stone grain at its original scale. The net's weave
 // must turn with the vault instead of stretching across the figures.
 for(let i=0;i<9;i++)for(let j=0;j<10;j++){
    b.grid('photo',4,2,(s,t)=>hollow((i+s)/9,(j+t)/10),
      (s,t)=>uv(mix(245,304,i%2?s:1-s),mix(648,717,j%2?t:1-t)),
      (s,t)=>1.239-.372*Math.sin((i+s)*Math.PI/9)-.082*Math.exp(-(j+t)*.62))
 }
 field(1,958,18,422,-.398,1.11)
 field(1,223,420,1238,-.391)
 field(737,958,420,1238,-.392)
 field(1,958,1229,1438,-.387)
 for(const [a,c]of [[153,226],[734,805]]){
   border(a,c,643,1199,-.224)
   border(a-12,c+13,557,681,-.143)
   border(a-20,c+21,1191,1236,-.104)
   border(a-44,c+49,437,522,-.038)
 }
 // Lobed tympanum. Follow the visible stone steps, projecting each
 // archivolt and the rocaille cartouche over the hollow.
 function sweep(points,h,d,D,g=1){
   for(let j=1;j<points.length;j++){
      const [a,l]=points[j-1],[c,r]=points[j]
      b.face('photo',p(a,l,D),p(c,r,D),p(c,r+h,D),p(a,l+h,D),g,
        [[a,l],[c,r],[c,r+h],[a,l+h]].map(q=>uv(...q)))
      b.face('stone',behind(p(a,l,D),D-d),p(a,l,D),p(c,r,D),behind(p(c,r,D),D-d),S.trim)
      const z=Math.min(47,(D-d)*125)
      b.face('photo',p(a,l+h,D),p(c,r+h,D),behind(p(c,r+h,D),D-d),behind(p(a,l+h,D),D-d),.872,
        [[a,l+h],[c,r+h],[c,r+h+z],[a,l+h+z]].map(q=>uv(...q)))
   }
 }
 const left=[[84,413],[90,367],[112,336],[144,306],[182,278],[221,256],
   [263,241],[280,240],[286,224],[322,221],[371,210],[415,196],[483,158]]
 const arch=[...left,...left.slice(0,-1).reverse().map(([x,y])=>[966-x,y])]
 let v0=0
 for(const [h,d]of [[18,.012],[29,-.051],[17,-.115],[18,-.162]]){
    sweep(arch.map(([x,y])=>[x,y+v0]),h,-.313,d)
    v0+=h
 }
 const crest=[[231,458,508],[264,412,553],[287,365,598],[313,331,635],
    [349,319,649],[382,316,655],[425,347,619],[458,393,563],[476,418,541],[505,438,520]]
 for(let i=1;i<crest.length;i++){
    const [y,a,c]=crest[i-1],[h,l,r]=crest[i]
    const at=(s,t)=>[mix(mix(a,c,s),mix(l,r,s),t),mix(y,h,t)]
    b.grid('photo',22,3,(s,t)=>p(...at(s,t),-.203+.085*Math.sin(s*Math.PI)),
      (s,t)=>uv(...at(s,t)),1.074)
 }
 for(const [a,c]of [[284,414],[551,681]])field(a,c,344,429,-.255)
 // Visible slivers of the scallop shell behind the attributes. The
 // photograph does not show what lies between them behind the head.
 for(const [d,rows]of [[-.711,[[525,374,405],[533,362,434],[548,364,429],[573,365,413],[588,381,394]]],
    [-.682,[[527,588,614],[532,577,620],[565,574,629],[584,573,651],[602,572,659],[617,574,661],[629,609,649],[641,626,638]]]]){
    b.grid('photo',8,rows.length-1,(s,t,i,k)=>{
      const [y,a,c]=rows[k]
      return p(mix(a,c,s),y,d+.084*Math.sin(s*Math.PI))
    },(s,t,p,i,k)=>uv(mix(rows[k][1],rows[k][2],s),rows[k][0]),1.028)
 }
 // Carved pedestal steps and the curved drip underneath it.
 border(251,709,1161,1236,-.094)
 border(360,594,1147,1222,.086)
 border(388,562,1057,1147,.003)
 border(371,579,1012,1066,.09)
 sweep([[128,1236],[239,1231],[354,1221],[597,1221],[706,1231],[826,1236]],43,-.229,.082)
 sweep([[128,1277],[239,1273],[354,1262],[597,1262],[706,1273],[826,1277]],13,-.203,.047)
 sweep([[358,1271],[372,1281],[397,1284],[562,1284],[588,1281],[599,1271]],35,-.33,-.156)
 border(394,571,1297,1419,-.251)
 border(385,575,1417,1428,-.151)
}
export function devotion(w){
 niche(w)
 figures(w)
 attributes(w)
}
