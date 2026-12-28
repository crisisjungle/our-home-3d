// Tr45 in daylight and tr47 with the nave lights off show four broad
// risers, a gate with no rail across its centre, and open stone scrolls.
import {pos,ivory,mix,warm} from './space.js'
const dark=0x29211e,glint=0x65482d,metal='alloy'
const zip=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
export function gates({k,pipe,spool,block},ledge,floor){
  const first=.228
  const at=(t,h,d=0)=>{
    const [x,z]=ledge(t,0)
    return [x,floor+h,z+d]
  }
  const tread=(start,end,h,r,key,c,steps=14)=>pipe(zip(steps,s=>at(mix(start,end,s),h)),r,c,7,key)
  const [edge,,z]=at(first,0)
  for(const a of [-1,1]){
    // Each of the three stone panels contains two inward curls on
    // either side of the central support. The openings have no backing.
    for(const [y,r,c] of [[.033,.055,dark],[.101,.034,glint],[.755,.041,dark],[.822,.045,0x251e1c]])
      tread(a*first,a,y,r,'baseCourse',c,28)
    const nodes=[first,.638,.85,1]
    for(const f of nodes){
      const [x,,d]=at(a*f,0)
      spool(x,d,[[floor+.038,.085],[floor+.101,.096],[floor+.197,.06],[floor+.628,.059],
        [floor+.724,.098],[floor+.792,.076]],dark,9,metal)
    }
    for(let i=1;i<nodes.length;i++){
      const l=nodes[i-1],r=nodes[i]
      const frame=(u,y,h=0)=>at(a*mix(l,r,u),y,h)
      const [x,,d]=frame(.5,.18)
      spool(x,d,[[floor+.07,.116],[floor+.19,.089],[floor+.312,.071],[floor+.579,.058],
        [floor+.641,.095],[floor+.715,.079],[floor+.756,.123]],glint,10,metal)
      spool(x,d-.034,[[floor+.469,.047],[floor+.527,.083],[floor+.614,.091],
        [floor+.672,.049]],0xb58b57,9,metal)
      for(const dir of [-1,1]){
        const chain=(q,h,g=0)=>frame(.5+dir*q,h,g)
        const rail=[[.212,.492],[.248,.527],[.244,.584],[.182,.637],[.127,.598],[.112,.513],
          [.148,.461],[.259,.397],[.312,.311],[.294,.243],[.235,.202],[.14,.188],[.089,.238],
          [.097,.316],[.164,.32]]
        const lower=[[.448,.114],[.416,.216],[.383,.259],[.342,.341],[.359,.494],
          [.418,.568],[.441,.608],[.424,.681],[.363,.708],[.312,.668],[.318,.586]]
        pipe(rail.map(([s,h])=>chain(s,h)),.057,warm,6,'baseCourse')
        pipe(lower.map(([s,h])=>chain(s,h)),.049,0xb29572,6,'baseCourse')
        pipe(rail.map(([s,h])=>chain(s,h,-.047)),.014,ivory,5)
        pipe([chain(.13,.177),chain(.277,.17),chain(.356,.292)],.029,glint,6,metal)
      }
    }
    const g=(u,h,d=0)=>[a*u*edge,floor+h,z+d]
    for(const [y,r] of [[.07,.021],[.121,.014],[.49,.014]])
      pipe([g(0,y),g(1,y)],r,dark,6,metal)
    for(const u of [0,.469,.964])pipe([g(u,.059),g(u,u===0?.763:.667)],u===0?.024:.013,dark,6,metal)
    const top=[[0,.762],[.107,.798],[.189,.823],[.274,.814],[.514,.736],[.723,.687],[.892,.689],[1,.741]]
    pipe(top.map(p=>g(...p)),.021,glint,7,metal)
    for(const row of [0,1]){
      for(const dir of [-1,1]){
        // Opposing S-shaped scrolls leave sightlines through both leaves.
        const start=.484+dir*.202,y=.27+row*.302
        const curl=(s,t)=>g(start+dir*s,y+t)
        pipe(zip(14,t=>{
          const angle=-1.528+t*5.81,r=.211-.128*t
          return curl(r*Math.cos(angle),r*.726*Math.sin(angle))
        }),.018,dark,6,metal)
        pipe([g(.47,y-.096),curl(-.017,-.154),curl(.116,-.128)],.016,glint,6,metal)
      }
    }
  }
  block(0,floor+.063,z,.046,.707,.046,dark,metal)
  for(const y of [.122,.343,.627,.777])
    spool(0,z,[[floor+y-.066,.013],[floor+y,.049],[floor+y+.062,.013]],glint,7,metal)
}
