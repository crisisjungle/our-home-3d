// Outer bay. The engraved scale and a simple plate-to-camera fit are
// documented in scripts/europe/tecla. The grille, dark tabernacle and pair
// of tall tapers follow the later frontal views, not the open engraving.
import survey from './prassede.json' with {type:'json'}
import {both,pi,soft,ivory,shadow,black,station,mix} from './stonework.js'
import {prestinari,tablet,capital,Y} from './prestinari.js'
import {enclosure} from './gates.js'

export const prassedeCentre=-33.6
export const prassedeGate=[2.375,3.7186]
const base=Y(1818)
const center=.8228
const dark=0x46322b,gild=0x987243
function pavement(a){
  const {block,courses,surround,rib,oval}=a
  for(const [lo,top,r,d,col] of [
    [0,.073,2.771,3.951,shadow],[.073,.131,2.755,3.914,soft],
    [.131,.221,1.637,3.115,soft],[.221,.273,1.671,3.144,ivory],
    [.273,.409,1.335,2.545,soft],[.409,.439,1.364,2.605,ivory],
    [.438,.531,1.161,2.199,soft],[.53,.646,1.184,2.257,ivory]
  ])block(-r,r,lo,top,.002,d,col)
  block(-2.36,2.36,.124,Y(2220),.018,.863,soft)
  courses(0,2.393,.025,[
    [Y(2507),Y(2488),.924,shadow],[Y(2488),Y(2471),.957,soft,.026],
    [Y(2471),Y(2450),.981,ivory,.046],[Y(2265),Y(2246),.917,soft],
    [Y(2246),Y(2228),.977,ivory,.049],[Y(2228),Y(2208),.932,soft,.02]
  ])
  for(const sign of both)surround(sign*1.697,Y(2432),.866,.971,.617,.017)
  block(-1.068,1.068,Y(2459),Y(2206),.782,1.873,ivory)
  courses(0,1.081,.861,[
    [Y(2461),Y(2443),1.915,soft],[Y(2443),Y(2430),1.952,ivory,.056],
    [Y(2252),Y(2240),1.921,shadow],[Y(2240),Y(2220),1.945,soft,.025],
    [Y(2220),Y(2204),1.979,ivory,.072]
  ])
  tablet(a,'front',-.912,.912,Y(2435),Y(2258),1.887,1.13)
  surround(0,Y(2437),1.889,1.861,Y(2255)-Y(2437),.022)
  for(const side of both){
    const x=side*.975
    rib([[x,Y(2429),1.923],[x,Y(2254),1.923]],.028,soft)
    oval(side*.988,Y(2413),1.942,.038,.052,.017)
  }
}
function frames(a){
  const {block,courses,surround,ring}=a
  block(-2.357,2.357,Y(2214),Y(2060),.024,.886,soft)
  block(-.975,.964,Y(2214),Y(2060),.826,1.093,ivory)
  surround(0,Y(2191),1.112,1.288,.411,.021)
  tablet(a,'frieze',-.548,.548,Y(2182),Y(2098),1.1,.863)
  courses(0,2.39,.025,[[Y(2070),Y(2059),.971,ivory],
    [Y(2059),Y(2048),.948,soft],[Y(2048),Y(2039),.927,ivory]])
  for(const side of both){
    for(const [i,pos] of [1.137,1.597,2.055].entries()){
      const mid=i===1,x=pos*side,d=mid?.956:1.014
      const r=mid?.209:.235
      block(x-r,x+r,Y(2047),Y(1818),.038,d-.026,ivory)
      const u=x-r*.716,U=x+r*.716
      if(mid){
        tablet(a,'slab',u,U,Y(2016),Y(1878),d-.015,.991)
        tablet(a,'oval',x-.198,x+.198,Y(2192),Y(2084),.914)
        ring(x,Y(2138),.931,.133,.174,.018)
        ring(x,Y(2138),.927,.174,.208,.014,soft)
      }else tablet(a,'slab',x-.158,x+.158,Y(2185),Y(2093),.915,.949)
      surround(x,Y(2187),.922,.372,.401,.012)
      surround(x,Y(2019),d,.37,.601,.015,soft)
      surround(x,Y(2009),d+.006,.302,.517,.012,mid?soft:ivory)
      courses(x,r,.133,[[Y(2051),Y(2037),d+.013,soft,.012],
        [Y(1860),Y(1847),d+.004,soft,.014],[Y(1847),Y(1834),d+.036,ivory,.02],
        [Y(1834),base,d+.061,ivory,.046]])
    }
  }
}
function appointments(a){
  const {block,lathe,ring,oval,rib}=a
  // Both later elevations show the dark oblong between the two taper
  // shafts. The finial of the centre fitting covers the skull on the print.
  const y=Y(2204)
  block(-.578,.578,y,y+.351,1.083,1.624,dark)
  block(-.622,.622,y+.313,y+.393,1.063,1.657,0x584034)
  block(-.63,.63,y+.385,y+.414,1.067,1.666,gild,'gold')
  block(-.633,.633,y+.039,y+.079,1.073,1.654,0x5f4430)
  for(const side of both){
    const x=.458*side
    oval(x,y+.189,1.645,.051,.095,.032,0x5b4530,'gold')
    ring(side*.383,y+.173,1.629,.067,.082,.008,gild,'gold',12,4)
    const u=.798*side,d=1.727
    lathe(u,d,[[y,.073],[y+.053,.075],[y+.066,.053],[y+.161,.041],
      [y+.204,.062],[y+.262,.031],[y+.302,.067],[y+.339,.061]],gild,'gold')
    lathe(u,d,[[y+.32,.019],[y+1.436,.016],[y+1.448,.004]],0xffe4c2,'dusk')
  }
  const d=1.751
  lathe(0,d,[[y,.097],[y+.053,.067],[y+.189,.038],[y+.221,.073],
    [y+.271,.046],[y+.373,.018],[y+.487,.041],[y+.528,.015],[y+1.343,.012]],gild,'gold')
  rib([[-.193,y+1.102,d],[.193,y+1.102,d]],.013,gild,'gold')
  for(const x of [-.19,.19])oval(x,y+1.102,d,.023,.033,.019,gild,'gold')
}
function order(a){
  const {block,k,point,rib,lathe}=a
  for(const sign of both){
    const u=sign*1.595
    block(u-.701,u+.701,base,Y(1077),.002,.197,0xb5a596)
    block(u-.335,u+.335,base,Y(1168),.111,.259,0x89796d)
    k.grid('dusk',16,6,(s,t)=>{
      const angle=s*pi
      return [...point(u-.239*Math.cos(angle),mix(base,4.82,t),.416-.155*Math.sin(angle)),s,t,
        .616+.33*Math.sin(angle)]
    },soft)
    const arc=Array.from({length:19},(_,j)=>[u-.247*Math.cos(pi*j/18),4.821+.226*Math.sin(pi*j/18),.418])
    rib([[u-.247,base,.418],...arc,[u+.247,base,.418]],.018,ivory)
    a.surround(u,5.134,.402,.487,.324,.019,ivory)
    block(u-.281,u+.281,5.079,5.576,.187,.387,0xd2c2ae)
    tablet(a,sign<0?'swagL':'swagR',u-.274,u+.274,Y(1178),Y(1083),.513,.998)
    for(const pos of [1.138,2.041]){
      const x=pos*sign
      block(x-.234,x+.234,base-.005,5.996,.143,.473,0x806754)
      lathe(x,center,[[base,.21],[base+.044,.208],[base+.064,.183],[base+.083,.193],
        [base+.098,.189],[base+.113,.169],[base+.135,.179],[base+.157,.17]],black,'dusk',16)
      // The surviving shaft pattern has no surviving colour on plate XXX.
      // Use the warm dark stone family of the adjacent bay for its grain.
      k.grid('teclaMarble',22,6,(u,v)=>{
        const d=Math.cos(2*pi*u),s=Math.sin(2*pi*u)
        const r=.171-.024*v+.007*Math.sin(pi*v)
        const j=(pos<1.5?1:0)+(sign>0?2:0)
        const [,,,,U,V,W,H]=a.shafts[j]
        return [...point(x+s*r,mix(base+.146,Y(1172),v),center+d*r),U+(.5+.447*s)*W,V+v*H,1.101+.272*d]
      },0xa2b1c5)
      lathe(x,center,[[Y(1192),.149],[Y(1186),.161],[Y(1181),.165],[Y(1174),.154]],0x41312d,'dusk',14)
      capital(a,x,center,sign)
    }
  }
}
function gable(a){
  const {block,rake,k,mat,at,courses}=a
  courses(0,2.354,.024,[
    [Y(1087),Y(1074),1.031,soft],[Y(1074),Y(1058),1.066,ivory,.026],
    [Y(1058),Y(1046),1.052,soft],[Y(1046),Y(1031),1.078,ivory,.04],
    [Y(1031),Y(959),1.035,soft],[Y(959),Y(949),1.057,ivory,.027],
    [Y(949),Y(938),1.088,soft,.06],[Y(938),Y(922),1.119,ivory,.099],
    [Y(922),Y(905),1.137,soft,.128],[Y(905),Y(895),1.169,ivory,.168]
  ])
  tablet(a,'frieze',-1.612,1.614,Y(1025),Y(961),1.044)
  for(const side of both){
    const x=2.047*side
    courses(x,.236,1.001,[[Y(1085),Y(1069),1.119,ivory],
      [Y(1069),Y(1036),1.109,soft],[Y(1036),Y(1024),1.162,ivory,.018],
      [Y(1024),Y(958),1.104,soft],[Y(958),Y(941),1.167,soft,.023],
      [Y(941),Y(913),1.197,ivory,.061],[Y(913),Y(894),1.23,soft,.094]])
    tablet(a,'frieze',x-.198,x+.198,Y(1023),Y(968),1.113,.958)
  }
  // A continuous triangular pediment with three independent raking lips.
  for(const sign of both){
    const start=sign<0?-1.526:0,end=sign<0?0:1.526
    const line=t=>Y(904)+.696*(sign<0?t:1-t)
    const floor=Y(904)
    rake(start,end,()=>floor,line,.033,.866,soft,3)
    for(const [lo,hi,d,col] of [[-.27,-.206,1.096,ivory],[-.207,-.121,1.142,soft],
      [-.123,-.062,1.204,ivory],[-.063,.0,1.237,soft]])
      rake(start,end,t=>Math.max(floor-.016,line(t)+lo),t=>Math.max(floor-.012,line(t)+hi),.811,d,col,18)
    const [l,b,r,t]=a.plates.pediment
    k.grid(mat,4,1,(u,v)=>{
      const x=mix(sign<0?-1.018:0,sign<0?0:1.018,u)
      const h=(1-Math.abs(x)/1.018)*v
      return at('pediment',x,floor+.43*h,.886,mix(l,r,(x+1.018)/2.036),mix(b,t,h),1)
    })
    for(const [x,lo,hi] of [[2.046,895,829],[1.168,895,808]]){
      const p=sign*x
      block(p-.204,p+.204,Y(lo),Y(hi),.476,1.017,ivory)
      block(p-.182,p+.182,Y(hi),Y(hi-7),.541,.999,soft)
    }
  }
  block(-.181,.181,Y(805),Y(694),.386,.822,ivory)
  block(-.204,.204,Y(747),Y(636),.458,1.026,ivory)
  block(-.164,.164,Y(636),Y(625),.54,.992,soft)
}
export function santaPrassede(k,marble){
  const a=station(k,prassedeCentre,'prassedeMarble',survey.plates,1.364)
  a.shafts=Array.from({length:4},(_,j)=>marble.plates['shaft'+j])
  pavement(a)
  frames(a)
  order(a)
  prestinari(a)
  appointments(a)
  gable(a)
  enclosure(a,...prassedeGate,.11,1.637,true)
}
