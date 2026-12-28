import {frame,mix,TAU} from '../../vitus/mesh.js'
import {turrets} from './profile.js'
import {mint,relief,slot} from './relief.js'

const patina=[.563,.874,.742]
const bright=[.885,1.236,.957]
const azimuth=Math.PI/8+.064

function lantern(b,x,z,r){
  // Actual bell-shaped transition, eight open arches, second cupola and
  // gilded finial. The survey cone ended below the staff on both turrets.
  const at=(h,q)=>[h,q*r]
  b.lathe('oxide',x,0,z,[
    at(34.257,.991),at(34.34,1.063),at(34.449,1.072),at(34.482,1.016),
    at(34.878,.941),at(35.082,.867),at(35.263,.736),at(35.421,.612),
    at(35.514,.508),at(35.679,.451),at(35.763,.453),at(35.82,.474),
    at(35.858,.474),at(35.865,0)
  ],8,bright,azimuth)
  const xy=(i,q)=>[x+q*r*Math.cos(azimuth-i*TAU/8),z+q*r*Math.sin(azimuth-i*TAU/8)]
  for(let i=0;i<8;i++){
    const F=frame(xy(i,.381),xy(i+1,.381))
    b.prism('oxide',F,-.062,.061,35.829,36.728,-.074,.057,patina)
    const h=s=>36.499+.196*Math.sin(Math.PI*s)
    b.grid('oxide',7,1,(s,t)=>F(F.w*(.5-.5*Math.cos(Math.PI*s)),mix(h(s),36.793,t),.051),
      null,bright)
    b.grid('iron',7,1,(s,t)=>F(F.w*(.5-.5*Math.cos(Math.PI*s)),h(s),mix(-.105,.051,t)),null,.392)
    const p=xy(i,1.037),q=xy(i,.464)
    b.rail('oxide',[[p[0],34.421,p[1]],...[.94,.86,.611,.508].map((u,j)=>{
      const [a,c]=xy(i,u)
      return [a,[34.885,35.096,35.44,35.525][j],c]
    }),[q[0],35.71,q[1]]],.019,5,patina)
  }
  b.lathe('oxide',x,0,z,[
    at(36.743,0),at(36.743,.447),at(36.787,.491),at(36.886,.471),
    at(36.903,.412),at(37.153,.402),at(37.39,.36),at(37.573,.269),
    at(37.691,.168),at(37.73,.109),at(37.813,.105),at(37.813,0)
  ],8,[.847,1.488,1.145],azimuth)
  b.post('oxide',x,z,.038,37.761,40.354,7,bright)
  b.lathe('gold',x,0,z,[[38.947,.064],[39.02,.103],[39.085,.119],
    [39.191,.203],[39.286,.245],[39.388,.244],[39.496,.173],[39.57,.093],
    [39.601,.12],[39.692,.067],[39.705,.028]],12,1.23)
  b.lathe('gold',x,0,z,[[40.136,.04],[40.157,.078],[40.208,.083],[40.376,0]],8,1.18)
}

function drum(b,x,z,r){
  const at=i=>[x+r*Math.cos(azimuth-i*TAU/8),z+r*Math.sin(azimuth-i*TAU/8)]
  // A single rectified street-facing facet, with physically modelled
  // reveals in the exposed faces. The inner facets meet the roof.
  const h=q=>17.69+(472.1-q)*(32.714-17.69)/(472.1-145.6)
  for(let i=0;i<8;i++){
    const F=frame(at(i),at(i+1)),w=F.w
    const wall=relief(b,'westParts',F,(u,y)=>slot('turret',u/w,(32.714-y)/15.024))
    if(i===1||i===2||i===3)wall.panel(0,w,17.69,32.714)
    else{
      let last=145.6
      for(const [a,c] of [[166,199],[244,283],[313,357],[397,453]]){
        wall.panel(0,w,h(a),h(last))
        wall.windows(0,w,h(c),h(a),[[w*.124,w*.876,1]],.107)
        last=c
      }
      wall.panel(0,w,17.69,h(last))
    }
    b.panel('plaster',F,0,w,32.71,34.359,0,1.044)
    const H=33.446
    b.grid('iron',14,1,(s,t)=>F(w*.5+.279*t*Math.cos(TAU*s),H+.229*t*Math.sin(TAU*s),.012),null,.263)
    b.rail('stucco',Array.from({length:15},(_,j)=>F(w*.5+.327*Math.cos(TAU*j/14),H+.286*Math.sin(TAU*j/14),.054)),.082,5,mint)
  }
  for(const [y,depth] of [[17.69,.144],[18.543,.065],[21.531,.053],[22.66,.089],
      [24.946,.064],[25.874,.094],[29.274,.114],[29.794,.112],[31.79,.08],[32.718,.141]]){
    b.lathe('stucco',x,y,z,[[0,r-.012],[.012,r+depth],[.091,r+depth],[.124,r-.012]],8,mint,azimuth)
  }
  b.lathe('stucco',x,17.348,z,[[0,0],[0,r*.852],[.19,r*.927],[.311,r],[.353,r]],8,mint,azimuth)
}

export function turretsWest(b){
  const r=turrets[0][2]
  b.lathe('stucco',-563.96,0,-234.52,[[13.69,.813],[14.776,.813],[14.778,.771],
    [16.782,.778],[16.947,.87],[17.192,1.02],[17.423,r*.903]],18,.817)
  for(let i=0;i<7;i++){
    b.lathe('stucco',-563.96,14.922+i*.283,-234.52,[[0,.782],[.022,.786]],18,.52)
  }
  for(const p of turrets){
    drum(b,...p)
    lantern(b,...p)
  }
}
