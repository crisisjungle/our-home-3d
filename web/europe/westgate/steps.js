import {level} from './grade.js'

// The atlas is a photograph of a flight. Use one course on each riser
// and the plain granite band above. All offsets are inside the outline.
const base=-3.24
const nosing=[
  [-.159,-.017,-.053,-.017,.164,.356,.656],
  [-.053,-.017,-.043,0,.36,.439,.564],
  [-.043,0,-.009,0,.46,.608,.886],
  [-.009,0,0,-.006,.625,.656,1.083]
]
export function edging(s,k,face){
  for(let i=0;i<s.rows.length;i++){
    const {points,back}=s.rows[i]
    let distance=0
    for(let j=1;j<points.length;j++){
      const [x,d]=points[j-1],[X,D]=points[j]
      const size=Math.hypot(X-x,D-d)
      const dy=level(s,i,x),DY=level(s,i,X)
      // Cut at material folds, otherwise the same UV can occur at
      // both ends of a stone and turn its grain into a single streak.
      const cuts=[0]
      for(let a=1.37-distance%1.37;a<size-.002;a+=1.37)if(a>.002)cuts.push(a)
      cuts.push(size)
      for(let l=1;l<cuts.length;l++){
        const start=cuts[l-1],span=cuts[l]-start
        const at=(u,h=0,off=0)=>{
          const t=(start+u*span)/size
          return [x+t*(X-x),dy+t*(DY-dy)+h,d+t*(D-d)+off]
        }
        const grain=u=>.026+.948*Math.abs(1-((distance+start+span*u)/1.37)%2)
        // Close the full edge, including the wing where the lower
        // treads terminate against the vertical wall under the guard.
        face('base',1,1,(u,v)=>{
          const [x,y,d]=at(u,-.159,-.017)
          return [x,base+(y-base)*v,d,grain(u),v,.624+.104*v]
        })
        for(const [h,a,H,b,v0,v1,gain] of nosing){
          face('tread',1,1,(u,v)=>[...at(u,h+v*(H-h),a+v*(b-a)),grain(u),v0+(v1-v0)*v,gain])
        }
        k.grid('granite',1,1,(u,v)=>{
          const [x,y,d]=at(u,0,-.006),z=d+v*(back-d)
          return [x,y,z,x/1.69+i*.427,z/.204+i*.317,1.11-.244*v]
        })
      }
      distance+=size
    }
    for(const [u,d] of [points[0],points.at(-1)]){
      const y=level(s,i,u)
      face('base',1,1,(a,b)=>[u,base+(y-.159-base)*b,back+a*(d-.017-back),a,b,.703])
      for(const [h,a,H,b,v0,v1,gain] of nosing){
        face('tread',1,1,(t,v)=>[u,y+h+(H-h)*v,back+(d+a+(b-a)*v-back)*t,t,v0+(v1-v0)*v,gain])
      }
    }
  }
  if(s.lip){
    k.box('rock',s.x,-s.lip,s.x?.761:.314,2*s.w+.354,s.lip,s.x?.682:.674,0xa7a299)
  }
}
