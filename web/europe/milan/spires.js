// Map registration: 16 braccia = 9.60 m. Measurements correspond to the
// centre of each pier. The crossing, not the tip of the apse, is the origin
// of the octagonal constructions in the survey.
import {summitTower,isWest,isNave,fieldAxis,fieldHead,portalHead,topFigure} from './ridge-pinnacle.js'
import {eaveHeight} from './nave-frame.js'
import {HALF,TAU,arch,oval,curve,marble,lintel,trim,shade,dark,CAND,GOLD,ROOF,CARVE} from './stone.js'
import {bud,finial,windowBay} from './carving.js'
import {flankFigures} from './flank-figures.js'
import {figure} from './statues.js'
import {atticBase} from './attic-frame.js'
import {wingDrop,wingHead} from './west-wings.js'
import {aisleTower} from './west-aisle-towers.js'
import {firstNeedle,firstTip,firstAxis} from './west-needles.js'
import {terraceNeedle} from './terrace-needles.js'
import {northPinnacle,shaftOffset,shaftZ} from './north-pinnacles.js'
import {outerCrown,aisleCrown} from './aisle-crowns.js'
import {jamb} from './gallery-jamb.js'
import {upperSpire} from './upper-spire.js'

export const crossing=97.6, moduleSize=9.6
const oct=TAU/8

// Public map pin identities from Veneranda Fabbrica's Adopt a Spire
// catalogue. Absent labels are NOT reassigned to invented people.
export function locations(){
  const sites=[]
  function put(id,x,z,base,tip,a,scale=1){
    sites.push({id,x,z,base,tip,a,scale})
  }
  // The corners turn through 90 degrees. The fifth pair is the double
  // pinnacle on each side of the middle portal.
  for(const s of [1,-1]){
    const side=s===1?0:Math.PI
    const west=-HALF
    put(s===1?1:10,-1.87,s*31.46,24.6,42.797,west)
    put(s===1?2:9,1.03,s*31.46,24.6,44.31,side)
    const ids=s===1?[18,17,16,15]:[11,12,13,14]
    put(ids[0],-1.87,s*28.52,24.6,43.027,west)
    put(ids[1],-1.87,s*18.66,32.86-wingDrop,wingHead,west)
    put(ids[2],-1.87,s*9.18,46.34,portalHead,west)
    put(ids[3],-1.87,s*6.13,46.34,portalHead,west)
    for(let j=0;j<8;j++){
      const x=11.2+moduleSize*j
      if(s<0&&j<5)put(58-j,x+outerCrown.x,outerCrown.z,25.33,outerCrown.head,side)
      else if(s<0&&j<7)put(58-j,x+shaftOffset,shaftZ,25.33,42.84,side,.93)
      else if(j!==7)put(19+j,x,s*31.18,25.33,45.1,side,.93)
      // Preserve the nearer San Raffaele survey and the west return.
      // Zairon's views give a second reading for the next three axes.
      const street=j>=4&&j<=6,north=s<0&&j>0&&j<4
      const walkTip=!j?firstTip:north?48.06:s<0&&street?48.89:53.24
      const ridgeTip=j<4?fieldHead:street?(s<0?62.2:62.43):65.22
      put(s===1?59+j:86-j,x,s*(j?19.25:firstAxis),atticBase-.03,walkTip,side,.96)
      put(s===1?87+j:114-j,x,s*(j<4?fieldAxis:9.62),eaveHeight-.03,ridgeTip,side,.93)
    }
    // The south end has carved parapet returns in the four positions
    // absent from the catalogue. Only the north carries the four angels.
    put(s===1?3:8,76.44,s*40.52,32.74,53.3,side)
    put(s===1?4:7,118.82,s*40.52,32.74,53.3,side)
    put(s===1?5:6,137.7,s*30.89,25.21,45.24,side,1.06)
    const arms=[
      [26,51,78.4,38.42,32.4,53.41],[27,49,88,38.42,45.9,65.2],[28,50,88,41.39,45.9,65.2],
      [33,43,107.2,38.42,45.9,65.2],[34,44,107.2,41.39,45.9,65.2],
      [35,42,116.8,38.42,32.4,53.41],[36,41,126.4,31.18,25.33,45.1],
      [67,78,78.4,28.82,32.62,53.37],[68,77,88,28.82,45.95,65.22],
      [69,76,107.2,28.82,45.95,65.22],[70,75,116.8,28.82,32.62,53.37],
      [71,74,116.8,19.25,32.74,53.38],[72,73,126.4,19.25,32.74,53.38],
      [95,106,88,19.25,45.95,65.22],[96,105,107.2,19.25,45.95,65.22],
      [97,104,116.8,9.62,45.95,65.22],[98,103,126.4,9.62,45.95,65.22]
    ]
    for(const [south,north,x,z,y,h] of arms)put(s===1?south:north,x,z*s,y,h,side,.92)
    for(let i=0;i<4;i++){
      const outer=i===0||i===3,x=crossing+(outer?6.973:3.68)*(i<2?-1:1)
      const z=(outer?39.958:45.058)*s
      put(s===1?29+i:48-i,x,z,25.18,s===1?27.845:outer?34.048:35.57,side,.552)
      if(s===1)sites.at(-1).parapet=true
    }
    put(s===1?37:40,139.06,s*20.91,32.4,51.25,side+s*.4)
    put(s===1?38:39,151.94,s*8.61,32.4,51.25,HALF-s*.43)
    put(s===1?99:102,134.64,s*9.6,45.95,64.84,side+s*.4,.91)
    put(s===1?100:101,140.43,s*4.17,45.95,64.84,HALF-s*.43,.91)
    put(s===1?116:115,88,s*9.6,59.77,75.67,west,.92)
    put(s===1?117:118,107.2,s*9.6,59.77,75.67,HALF,.92)
  }
  return sites.sort((a,b)=>a.id-b.id)
}

// See the individual plates in the cathedral's online catalogue. These are
// posture studies only, not photogrammetric copies of the original carvings.
function pose(id){
  if(flankFigures[id])return ['spire',id]
  if(id===52)return ['tunic','borea']
  if(id===53)return ['robe','cyprian']
  if(id===108)return ['tunic','forward']
  if(id===109)return ['robe','dorimedonte']
  if(id===110)return ['robe','waist']
  if(id===1)return ['tunic','draped']
  if(id===87)return ['tunic','blessing']
  if(id===114)return ['tunic','offered']
  if([15,43,61,65,76,97].includes(id))return ['soldier','guard']
  if(id===5||id===6)return ['banner','scepter']
  if(id===115||id===42)return ['angel','teaching']
  if(id>=45&&id<=48)return ['angel',['bouquet','wave','wreath','sprig'][id-45]]
  if([14,26,37,71,103].includes(id))return ['reader','book']
  if([25,90,118].includes(id))return ['warrior',id===118?'scepter':'armed']
  if([11,18,22,60,64,96].includes(id))return ['tunic','signal']
  if([2,24,38,62,75,94].includes(id))return ['tunic','teaching']
  if([7,9,10,16,17,20,23,27,28,33,34,40,49,50,67,68,69,72,78,88,89,100,101,104,116].includes(id))return ['tunic',id%2?'folded':'hand']
  if([1,8,19,21,35,36,41,44,63,70,95,99,105,106,117].includes(id))return ['robe','hand']
  if(id===4)return ['robe','open']
  return ['robe','folded']
}

// Standing figures in the secondary niches of the pinnacles. In the
// west corner the higher ring is particularly visible from the stairs.
// No attribution or name is inferred from the silhouette.
function niche(v,h,z,detail,pose){
  const spring=h+1.508,depth=z+.124
  const line=[[-.263,h],...arch(0,spring,.526,.372,4),[.263,h]]
  v.polygon(line,z,0,0x504740,CARVE)
  v.band(line,z+.032,.043,.114,lintel,CARVE)
  v.shaft(0,h-.06,z+.072,[[0,.237],[.086,.278],[.117,.259]],6,trim,Math.PI/6,CARVE)
  v.shaft(0,h+.052,depth,[[0,.166],[.187,.145],[.636,.134],[.763,.128],[1.032,.166],
    [1.078,.151],[1.131,.058],[1.196,.096],[1.314,.098],[1.374,.057],[1.389,0]],6,marble,0,CARVE)
  const point=(x,y,d)=>[x,h+y,depth+d]
  for(const s of [-1,1]){
    const elbow=point(s*.169,.887,.042)
    const lap=pose===s?point(s*.117,1.113,.164):point(-.086*s,.726,.149)
    v.rod(point(.122*s,1.09,0),elbow,.068,trim,5,.055,CARVE)
    v.rod(elbow,lap,.059,trim,5,.042,CARVE)
    if(detail){
      v.rod(point(s*.069,.114,.147),point(s*.057,.792,.104),.032,trim,4,.017,CARVE)
      v.rod(point(s*.193,.041,.031),point(s*.121,1.046,.027),.048,lintel,4,.038,CARVE)
      v.pin(s*.271,h-.081,z+.069,1.642,.038,.031,trim,4,CARVE)
    }
  }
  if(detail){
    v.rod(point(0,1.24,.079),point(.008,1.212,.127),.031,trim,4,.009,CARVE)
    v.pin(0,h+1.274,depth,.152,.106,.046,lintel,6,CARVE)
    v.band(arch(0,spring,.674,.546,4),z+.016,.04,.134,marble,CARVE)
    bud(v,0,spring+.435,z+.111,.093)
  }
}

// Typical multi-stage shaft. The mouldings are intentionally not one cone:
// openings in the belfry and webs cast a second, smaller silhouette.
function needle(b,corner=false,first=false,terrace=false,raised=false){
  const lod=b.level
  if(!lod){
    b.shaft(0,0,0,[[raised?4.741:0,1.05],[6.8,.856],[8,.778],
      ...(first?[[8.725,.678]]:[[9.04,.593],[11.2,.511],[15.8,.096],[16.1,.258]])],first?8:6,marble,first?Math.PI/8:0)
    return
  }
  b.shaft(0,0,0,[...(raised?[]:[[0,1.113],[.34,1.146],[.484,1.054],[.55,.853],[3.64,.853],[3.764,1.039],
    [4.132,1.031]]),[4.241,.521],[6.809,.515],[7.453,.925],[7.592,.871],[7.78,.842],[8.65,.636],[8.725,.678],
    ...(first?[]:[[8.87,.473],[11.21,.465],[11.71,.61],[11.842,.498],
      [15.637,.132],[15.734,.268],[15.972,.345],[16.019,.341],[16.043,.0]])],8,lintel,Math.PI/8)
  for(let j=0;j<8;j++){
    const a=j*oct,cs=Math.cos(a),sn=Math.sin(a)
    b.pin(cs*.926,raised?6.417:0,sn*.926,raised?1.085:7.502,.172,.14,trim,lod===2?6:4)
    b.pin(cs*.568,7.9,sn*.568,first ? .825 : 3.84,.103,.094,marble,4)
    if(!first&&lod===2)b.rod([cs*.595,11.68,sn*.595],[cs*.112,15.7,sn*.112],.052,trim,4,.03)
    if(j%2===0){
      if(!terrace)finial(b,cs*.825,7.41,sn*.825,2.38,.22)
      if(!first&&lod===2)for(let k=0;k<6;k++){
        const y=12.018+.57*k,r=.581-k*.067
        b.pin(cs*r,y,sn*r,.19,.125-k*.008,.028,trim,4)
      }
    }
    if(corner||lod===2&&j%2===0)b.at(0,0,0,HALF-a-oct*.5,v=>{
      if(corner)v.at(0,9.008,0,0,t=>niche(t,0,.438,lod===2,j%3-1),.823,1.127,1)
      if(lod===2&&!raised)v.at(0,4.163,0,0,t=>niche(t,0,.629,true,(j+1)%3-1),1.051,1.138,1)
    })
    if(lod>1)b.at(0,0,0,HALF-a-oct*.5,v=>{
      v.band(arch(0,6.548,.621,.571,3),.832,.048,.153,trim)
      v.pin(0,7.072,.859,.419,.081,.043,trim,4)
      v.band([[-.349,7.56],[0,8.496],[.349,7.56]],.781,.053,.149,marble)
      if(!corner&&j%2&&!raised)v.shaft(0,4.163,.723,[[0,.127],[.7,.109],[1.27,.17],[1.494,.076],[1.613,.109],[1.754,0]],5,marble)
      if(!raised)bud(v,0,3.781,.992,.112)
      for(const k of [-1,1]){
        const u=k*.213
        if(!raised){
          v.pin(u,3.849,.897,1.039,.053,.046,trim,4)
          v.band([[u,4.593],[0,5.229]],.912,.069,.164,marble)
        }
        v.pin(u,6.469,.849,1.034,.088,.044,trim,4)
        if(!first)v.pin(u*.773,10.961,.509,.957,.073,.029,trim,4)
      }
      if(!raised){
        v.pin(0,5.822,.825,.672,.103,.034,marble,4)
        v.shaft(0,5.795,.819,[[0,.161],[.049,.17],[.207,.159],[.286,.077]],5,trim)
      }
      if(!first)v.band(arch(0,10.689,.411,.546,3),.524,.046,.13,marble)
    })
  }
}
function gugliotto(b){
  b.shaft(0,42.7,0,[[0,2.04],[3.12,2.04],[4.63,1.72],[10,1.7],[11,1.93],[15.38,1.66],
    [16,1.87],[17.166,1.84],[17.2,0]],8,marble,Math.PI/8)
  for(let j=0;j<8;j++)b.at(0,0,0,j*oct,v=>{
    v.pin(.694,46,1.571,13.85,.172,.124,trim,6)
    if(b.level){
      v.pin(0,58.2,1.68,2.85,.249,.051,marble,5)
      v.band(arch(0,55.067,1.1,1.29,5),1.591,.09,.151,trim)
      if(b.level===2)windowBay(v,0,47.3,1.597,1.016,4.331,1)
    }
  })
}
export function spires(b,sites){
  for(const site of sites){
    const {id,x,z,base,tip,a,scale,parapet}=site
    if(parapet)continue
    const raised=id>=82&&id<=86
    if(raised)jamb(b,site)
    if(id===59||id===86){
      firstNeedle(b,site,v=>needle(v,false,true,false,raised))
      continue
    }
    if(id>=115)b.repeat('交叉部角塔',x,0,z,a,gugliotto)
    const outer=id>=54&&id<=58
    const summit=isWest(id)||isNave(id)
    const h=summit?topFigure(id):id>=115?2.53:outer?outerCrown.height:2.22
    const corner=id===1||id===2||id===9||id===10||id===11||id===18
    if(summit)summitTower(b,site,niche)
    else if(outer)aisleCrown(b,site)
    else if(id===61||id===62)terraceNeedle(b,site,v=>needle(v,false,true,true))
    else if(id===52||id===53)northPinnacle(b,site)
    else if(id===12||id===17)aisleTower(b,site)
    else b.repeat(corner?'西端尖塔':raised?'北廊尖塔':'尖塔',x,base,z,a,v=>needle(v,corner,false,false,raised),scale,(tip-base-h)/16,scale)
    figure(b,x,tip-h,z,h,a,...pose(id))
  }
}
function lanternFace(b){
  const span=2*Math.tan(oct/2)*10.46
  for(const j of [-1,0,1]){
    windowBay(b,j*span/3,48.78,10.48,1.619,j?4.2:4.78,2)
    if(b.level)windowBay(b,j*span/3,55.25,10.48,1.364,j?3.6:4.32,2)
    const w=span/3
    b.band([[j*w-w*.5,60.11],[j*w,62.46],[j*w+w*.5,60.11]],10.77,.14,.42,trim)
    b.pin(j*w,61.73,10.77,1.7,.166,.052,trim,5)
    if(b.level===2){
      b.pin((j+.5)*w,47.02,10.47,14.52,.173,.115,lintel)
      b.band(arch(j*w,59.03,w*.86,2.202,4),10.55,.132,.166,trim)
    }
  }
  b.box(0,54.45,10.532,span,.316,.573,shade)
  b.box(0,54.77,10.632,span,.14,.518,marble)
  b.box(0,62.54,10.495,span,.224,.48,trim)
}
function inverseArch(b){
  const curveTop=curve([2.68,73.9],[4.55,69.74],[7.67,67.81],[10.98,67.43],13)
  const soffit=curve([2.82,71.85],[4.77,68.25],[7.67,66.08],[11.035,66.49],13)
  b.polygon([...curveTop,...soffit.slice().reverse()],0,.55,marble)
  b.band(curveTop,0,.181,.783,trim)
  b.band(soffit,0,.13,.73,lintel)
  if(b.level){
    for(let j=1;j<4;j++){
      const [x,y]=soffit[j*3]
      b.pin(x,65-(x-4)*.265,0,y-(65-(x-4)*.265)+.1,.143,.13,marble,5)
      b.pin(x,curveTop[j*3][1]-.077,0,.72,.093,.056,trim,5)
      if(b.level===2)bud(b,x,curveTop[j*3][1]+.59,0,.111)
    }
  }
}
// Figs. 8–10 in Coronelli, Caggioni & Zanella. The central tube is braced
// by eight ribs up to 74.6 m, with paired elements above that platform.
export function mainSpire(b){
  b.at(crossing,0,0,0,v=>{
    const R=10.46/Math.cos(oct*.5)
    v.shaft(0,0,0,[[43,R],[62.7,R],[62.97,R+.16],[63.28,R],[65.62,2.14],[65.63,0]],8,marble,oct*.5)
    for(let j=0;j<8;j++){
      const a=j*oct,angle=a+oct*.5
      v.repeat('八角鼓座',0,0,0,a,lanternFace)
      v.repeat('八道反拱',0,0,0,angle,inverseArch)
      v.at(0,0,0,angle,t=>{
        t.pin(R,46.48,0,16.52,.576,.466,lintel,7)
        t.shaft(R,62.87,0,[[0,.718],[3.57,.588],[4.801,.556],[7.792,.31],[9.61,.153],[10.687,0]],6,trim)
        t.shaft(3.007,65.58,0,[[0,.466],[.43,.508],[.783,.398],[7.81,.348],[8.94,.397],[11.62,.238],[15.09,.082],[15.61,0]],6,trim)
        if(!b.level)return
        for(let i=0;i<4;i++)t.pin(R+Math.cos(i*HALF)*.471,64.986,Math.sin(i*HALF)*.471,3.61,.126,.051,trim,4)
        t.pin(1.66,74.35,0,18.05,.214,.197,trim,6)
        t.pin(1.404,74.5,.315,17.96,.097,.094,lintel,5)
        for(let i=0;i<5;i++){
          const h=74.69+i*3.65
          t.rod([3.012,h,0],[1.207,h+.52,0],.125,marble,5)
          t.band(oval(1.72,h+1.61,.518,.521,11),0,.083,.231,marble)
        }
        if(b.level>1)t.band(arch(0,71.51,2.18,1.67,6),2.534,.147,.53,trim)
      })
    }
    const core=[[0,1.475],[9.04,1.42],[9.13,3.38],[9.513,3.33],[9.812,1.12],
      [26.688,1.001],[27.31,2.19]]
    if(b.level)upperSpire(v)
    else core.push([28.54,2.25],[28.99,2.38],[29.13,1.372],
      [29.8,1.293],[38.843,.477],[39.037,.795],[39.22,.801],[39.22,0])
    v.shaft(0,65.12,0,core,8,lintel,oct*.5)
    v.pin(0,104.18,0,.159,.663,.595,0xdbaf59,8,GOLD)
    figure(v,0,104.34,0,4.16,-HALF,'mary','open')
  })
}
