// Seasonal envelopes, not a count of specimens or a botanical attribution.
// Front row, return and rear rim, in the order of corner.py. The aerial
// and the two Malá Strana tower views constrain the spreads and gaps.
// The stems, pots and individual sprays approximate the interior structure.
import {shade} from './slopes.js'
import {TAU} from '../vitus/mesh.js'

// U and V radii, visible depth, number of sprays per measured envelope.
const mass=[
  [.64,.65,1.85,10],[1.08,.66,1.71,12],[.83,.54,1.39,9],[.74,.61,1.72,9],
  [.67,.63,1.91,12],[.60,1.37,1.49,11],[.87,1.28,1.21,12],[1.86,.423,.94,12],
  [.83,.41,.59,8],[.44,1.41,.79,9]
]

// Relative reflectance of the April samples after removing their shadow.
const exposure=[1,.96,.84,1.25,1.02,1.17,1,.94,1,1.19]

// V5 exposes the low slatted support behind the iron railing. Its
// height and front position come from the two edges in that photograph.
// Extents terminate under the measured rear bed where the ends disappear.
function rear(B,P,floor,[v,y]){
  const a=.86,b=5.36,d=6.79
  function trough(left,right,front,back,bottom,high,face,fill){
    const q=[[left,front],[right,front],[right,back],[left,back]]
    const rim=q.map(p=>P(...p,high))
    B.face('terrace',...rim,fill)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      B.face('terrace',P(...q[i],bottom),P(...q[j],bottom),rim[j],rim[i],face)
    }
  }
  trough(a,b,v,d,floor,y-.006,shade(0x674735),shade(0x3d2d24))
  for(let j=0;j<35;j++){
    const l=a+j*(b-a)/35,r=a+(j+1)*(b-a)/35-.009
    B.face('terrace',P(l,v,y),P(r,v,y),P(r,d,y),P(l,d,y),shade(j%3?0x8a7459:0x7f6a51))
  }
  trough(a+.045,b-.045,v+.085,d-.031,y,y+.32,shade(0x553c2b),shade(0x36241d))
}

export function planting(B,P,floor,plants,ledge){
  rear(B,P,floor,ledge)
  const wood=shade(0x514029),pot=shade(0x503a30),soil=shade(0x281f1b)
  // A local seed keeps crown edges stable across rebuilds.
  let seed=77513
  function random(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
  for(const [i,[u,v,top]] of plants.entries()){
    const [rx,rz,h,count]=mass[i]
    const x=Math.min(6.48,Math.max(.935,u)),z=Math.min(6.42,Math.max(.935,v))
    const back=i===7||i===8
    const foot=back?ledge[1]+.32:floor+.42
    const collar=Math.max(foot+.12,top-h+.13)
    if(!back){
      const [a,,b]=P(x,z,foot)
      B.lathe('terrace',a,foot,b,[[-.42,.225],[-.046,.302],[0,.31]],7,pot)
      for(let n=0;n<7;n++){
        const rim=j=>[a+.31*Math.cos(TAU*j/7),foot,b-.31*Math.sin(TAU*j/7)]
        B.face('terrace',[a,foot,b],rim(n),rim(n+1),null,soil)
      }
    }
    const trunk=P(x,z,collar)
    if(!back)B.line('terrace',P(x,z,foot),trunk,.033,5,wood)
    const hanging=i===4
    if(hanging){
      // Approximate the bundle of bare arcs visible in V20 and V29.
      // Their tallest point supplies this crown's measured top.
      for(const [du,dv,k] of [[-.27,.19,0],[.29,.18,.058],[.07,-.27,.112]]){
        const path=[trunk]
        for(let l=-3;l<=3;l++){
          const theta=l*TAU/12
          path.push(P(u+du*Math.sin(theta),v+dv*Math.sin(theta),
            top-.013-k-(1-Math.cos(theta))*.264))
        }
        path.push(P(u+du,v+dv,top-.66))
        B.rail('terrace',path,.013,4,shade(0x958a72))
      }
    }
    // Fold the sprays around the estimated branch centres. Each has a top rosette
    // and three upright ones with curved rims. No camera-facing geometry.
    for(let j=0;j<count;j++){
      const angle=2.39996*j+i
      const f=Math.sqrt(j/(count-1)),reach=(hanging?.81:i===0?.685:.755)*f
      // Long narrow growth near the inner coping returns is visible
      // on the aerial. Break it into short overlapping sprays, not
      // stretched perpendicular leaves.
      const [tx,tz]=i===7&&j?[1.98+3.43*(j-1)/(count-2),v+.078*Math.sin(angle)]:
        i===9&&j?[u+.071*Math.cos(angle),3.4+2.54*(j-1)/(count-2)]:
        i===5&&j?[u+.079*Math.cos(angle),2.09+2.85*(j-1)/(count-2)]:
        [u+Math.cos(angle)*rx*reach,v+Math.sin(angle)*rz*reach]
      const tip=top-h*(j?(.04+f*(hanging?.14:.34)*random()):0)-(hanging?.098:0)
      const height=Math.min(tip-foot-.052,h*(hanging?.72+.24*random():.57+.3*random()))
      const radius=(hanging?.252:(i===0||i===1||i===3)?.447:.525)*(.92+.32*random())
      const light=(.81+.49*random())*exposure[i]
      const centre=tip-.5*height
      const sideX=Math.min(rx,1.37*rz),sideZ=Math.min(rz,1.37*rx)
      const branch=P(tx,tz,hanging?tip-.091:centre)
      const base=back?P(Math.max(1,Math.min(tx,5.15)),6.49,foot):trunk
      B.line('terrace',base,branch,hanging?.011:.016,3,wood)
      for(let k=0;k<4;k++){
        const theta=angle+k*TAU/6
        const ax=Math.cos(theta),az=Math.sin(theta)
        const broad=k===3,cy=broad?tip-(j?.116:0)*height:centre
        const origin=P(tx,tz,cy)
        const x0=8+101*i+47,y0=218
        const phase=Math.floor(4*random())*TAU/4
        const ring=[],n=j&&k<3?6:8
        for(let l=0;l<n;l++){
          const q=TAU*l/n,c=Math.cos(q),s=Math.sin(q)
          const bend=.42*(.58+random())
          const dx=broad?c:(c*ax+s*s*bend*az)
          const dz=broad?s:(c*az-s*s*bend*ax)
          const y=broad?cy-height*(.09+.16*random()):cy+s*height*.5
          ring.push([P(tx+dx*sideX*radius,tz+dz*sideZ*radius,y),
            [x0+45*Math.cos(q+phase),y0+52*Math.sin(q+phase)]])
        }
        for(let l=0;l<n;l++){
          const [p,m]=ring[l],[q,nxt]=ring[(l+1)%n]
          const gain=light*(broad?1.15:.94+.32*Math.sin(TAU*(l+.5)/n))
          B.face('terrace',origin,p,q,null,gain,[[x0,y0],m,nxt])
        }
      }
    }
  }
}
