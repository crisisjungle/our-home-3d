import {line,crown} from '../../../stone.js'
import opening from '../../opening.json'

// Local measurements in the V21 plane, looking from the ambulatory.
// Eight individual measurements from 39/40 and 64. Upper stops on
// either side retain the ledges and the canopy, without extrapolating
// further bodies into the poorly resolved parts of the arch.
const left=[6.9147,10.4557,14.0237,17.5897,20.9897]
const right=[6.9747,10.4137,13.9687,17.4967,21.03]
const depthL=[.788,1.15,1.13,1.17,1.18]
const depthR=[.673,1.12,1.09,1.13,1.166]
const r=opening.width*.5,root=opening.sill+16.58,R=(r*r+7.12*7.12)/(2*r)
const axis=5.082,rad=R+axis-r,alpha=Math.acos((R-r)/rad),end=root+alpha*rad
const c=Math.cos(26*Math.PI/180),d=Math.sin(26*Math.PI/180)
const lerp=(x,y,t)=>x+(y-x)*t
const front=0xb9ac98,side=0x948577,shade=0x6c6154,cut=0x463c33

function support(k,at,level,drop,slot,s){
  // An octagonal shelf with a shallow fillet. The upper part carries
  // the feet. The longer pendants shelter the statue in the bay below.
  const turn=(u,y,R)=>{
    const i=Math.floor(8*u),v=8*u-i,t=(i-.5)*Math.PI/4,T=t+Math.PI/4
    return at(R*lerp(Math.sin(t),Math.sin(T),v),level+y*drop,
      R*lerp(Math.cos(t),Math.cos(T),v)-.007)
  }
  const strip=(a,col)=>{
    for(let i=1;i<a.length;i++){
      const [h,R,z]=a[i-1],[H,S,Z]=a[i]
      k.grid('stone',8,1,(u,v)=>[...turn(u,lerp(h,H,v),lerp(R,S,v)),u*.72,
        (.14*v+i)*.064,lerp(z,Z,v)],col)
    }
  }
  const rib=(points,w,tint=front,n=6)=>k.rib('stone',points.map(([a,h,R])=>turn(a,h,R)),w,tint,n)
  strip([[.003,.003,.82],[.003,.281,.99],[-.026,.313,.94],[-.063,.317,.85],
    [-.082,.276,.71],[-.105,.266,.69],[-.121,.291,.93],[-.146,.257,.74]],front)
  if(slot===0){
    strip([[-.146,.257,.76],[-.253,.224,.77],[-.373,.206,.69],[-.41,.27,.81],[-.447,.235,.68],
      [-.657,.184,.67],[-.791,.138,.58],[-.861,.147,.75],[-1,.004,.47]],side)
    // Lobes of the short leaf corbel, above the slope at the sill.
    for(let i=-2;i<=2;i++){
      const u=i/8,t=(i%2?.012:-.018)*s
      rib([[u,-.16,.235],[u+t,-.339,.262],[u,-.423,.27],[u-t,-.57,.188],
        [u,-.714,.177],[u,-.847,.132]],.044)
      for(const sign of [-1,1])rib([[u,-.377,.229],[u+sign*.038,-.244,.225],
        [u+sign*.047,-.213,.254],[u+sign*.044,-.291,.289]],.024,side)
      if(Math.abs(i)<2)rib([[u,-.77,.145],[u+.037,-.654,.217],[u+.038,-.557,.216],
        [u+.027,-.512,.244]],.039,front)
    }
    return
  }
  strip([[-.146,.257,.74],[-.225,.202,.52],[-.348,.171,.71],
    [-.698,.163,.59],[-.872,.146,.61],[-.898,.175,.76],[-.917,.004,.48]],shade)
  strip([[-.275,.197,.66],[-.298,.232,.93],[-.327,.196,.72]],front)
  strip([[-.805,.165,.66],[-.848,.18,.88],[-.862,.16,.56]],side)
  const a0=(s<0?-.5:.5)*.125
  for(let i=-2;i<=2;i++){
    const u=a0+i*.125
    rib([[u,-.194,.234],[u,-.337,.224],[u,-.748,.215],[u,-.893,.207]],.024,front)
    rib([[u,-.688,.213],[u,-.743,.244],[u,-.779,.228],[u,-.854,.229]],.029,side)
    rib([[u,-.854,.229],[u,-.934,.215],[u,-.995,.21]],.017,front)
    const m=u+s*.0625
    for(const sign of [-1,1]){
      const edge=line(7,t=>[m+sign*t/16,-.362-.32*crown(t,1,1.55)/1.55,.229+.012*t])
      rib(edge,.019)
      rib([[m+sign*.059,-.231,.229],[m+sign*.029,-.197,.263],
        [m,-.221,.276],[m,-.264,.265]],.023,side)
    }
    rib([[m,-.604,.227],[m,-.699,.233],[m,-.782,.21],[m,-.903,.192]],.016)
  }
}

export function testamentJambs(k,point){
  for(const s of [-1,1]){
    const surface=(p,Y,z)=>{
      const q=R+p
      const t=Math.min(1,Math.max(0,(Y-root)/(end-root)))
      const a=alpha*t+Math.max(0,(t-.75)*4)*(Math.acos((R-r)/q)-alpha)
      return point(s*(q*Math.cos(a)+r-R),Math.min(Y,root)+q*Math.sin(a),z)
    }
    const niche=(a,y,z)=>surface(axis-r+s*a*c-z*d,y,opening.z+.44+s*d*a+c*z)
    // Recess behind the statues. The outer ring is sewn to the existing
    // pointed arch and both straight returns finish inside its plinth.
    const profile=[[0,opening.z],[.054,.823],[.115,.849],[.221,.846],
      [.392,.889],[.577,.968],[.672,1.069],[.729,1.24],[.623,1.28]]
    const base=z=>lerp(opening.sill,4.668,Math.min(1,Math.max(0,(z-opening.z)/.647)))
    for(let i=1;i<profile.length;i++){
      const [p,z]=profile[i-1],[q,D]=profile[i]
      const tint=i<=2?shade:i<=5?cut:i<=7?shade:side
      for(const curved of [false,true]){
        k.grid('stone',1,curved?46:6,(u,v)=>{
          const offset=lerp(p,q,u),dep=lerp(z,D,u)
          const h=curved?lerp(root,end,v):lerp(base(dep)-.033,root,v)
          return [...surface(offset,h,dep),u*.094,h*.327,.82]
        },tint)
      }
    }
    for(const [p,z,w,col] of [[.003,.799,.05,shade],[.042,.894,.034,front],
      [.068,.924,.027,side],[.643,1.101,.064,side],[.701,1.201,.058,front],
      [.74,1.283,.069,side],[.817,1.31,.049,front],[.915,1.294,.079,shade],
      [.983,1.302,.047,side]]){
      const pts=[surface(p,base(z)-.031,z),...line(43,t=>surface(p,lerp(root,end,t),z))]
      k.rib('stone',pts,w,col,8)
    }
    const levels=s<0?left:right,depths=s<0?depthL:depthR
    levels.forEach((level,j)=>support(k,niche,level,depths[j],j,s))
  }
}
