// Municipal belfry, 556/29. V24 (Baťha, 2008), IPR 2023 layer 16,
// OPL 1000423769731 and KR 100021799405 / 9404 / 9397. Z increases
// towards the road. This short course ends at the existing street.bin cut.
import {BufferAttribute,Color} from 'three'
import {brush,lerp,profile} from './moulding.js'
const {min,max,ceil,floor}=Math
const clip=u=>min(1,max(0,u))
// End under the stepped plinth in door.js (blocks, axis at 1.858°),
// including the recess on the west side. Leave the sill above the cubes.
const north=[[-569.779,-143.037,12.641],[-564.686,-142.872,12.352],
  [-564.035,-142.850,12.336],[-563.68,-142.865,12.336],
  [-562.652,-142.822,12.336],[-557.357,-142.629,12.140]]

// X, front of stone, top, toe. KR surveyed the road, not the tops of
// these stones. Its short return at -564.30 is retained under the paving.
// V24 shows an unbroken edge. The 2023 mesh also resolves that edge east
// of -564.5. The obscured western transition is interpolated to the old
// slab at -568.7. The road vertices and both shared ends stay untouched.
const south=[
  [-569.779,-141.321,12.679,12.487],[-568.7,-141.100,12.620,12.430],
  [-567.34,-140.893,12.516,12.353],[-565.18,-140.322,12.304,12.237],
  [-564.50,-140.216,12.287,12.224],[-564.25,-140.168,12.282,12.219],
  [-563.214,-140.101,12.243,12.181],[-562.35,-140.043,12.211,12.145],
  [-562.15,-140.026,12.202,12.138],[-561.19,-139.971,12.161,12.101],
  [-560,-139.903,12.114,12.055],[-559,-139.846,12.090,11.993],
  [-558.2,-139.799,12.086,11.950],[-557.85,-139.8,12.09,11.930],
  [-557.357,-139.764,12.071,11.912]
]
const A=north[0][0],B=north.at(-1)[0]
const gutter=.466
const face=x=>.023+.027*clip(1-Math.abs(x+568.7)/1.36)
const joint=x=>profile(south,x)
const near=x=>profile(north,x)
const kerb=x=>joint(x)-.226

// The source terrain extruded 19 cm vertically from each road node.
// Drop only the three high-side points under the measured new surface.
// Every copy of a point must change before survey() builds its index.
const subgrade=[[-564.30,-140.50,12.37,12.231,2],
  [-564.25,-140.20,12.37,12.269,3],[-562.35,-140.05,12.29,12.197,2]]
export function thresholdLevels(meshes){
  const p=meshes.terrain.position,n=subgrade.map(()=>0)
  for(let i=0;i<p.length;i+=3){
    if(p[i]<-564.31||p[i]>-562.34||p[i+2]<-140.51||p[i+2]>-140.04)continue
    for(let j=0;j<subgrade.length;j++){
      const [x,z,y,h]=subgrade[j]
      if(p[i]===Math.fround(x)&&p[i+2]===Math.fround(z)&&p[i+1]===Math.fround(y)){
        p[i+1]=h
        n[j]++
      }
    }
  }
  if(n.some((v,i)=>v!==subgrade[i][4]))throw Error('Recheck the bell tower threshold '+n)
  meshes.terrain.geometry.attributes.position.needsUpdate=true
}

export function curbLift(x,z){
  if(x<A||x>B||z< -143.05||z> -139.26)return null
  const hi=joint(x),lo=near(x),width=face(x)
  if(z<lo||z>hi+width+gutter)return null
  const top=profile(south,x,2),toe=profile(south,x,3)
  if(z<=hi)return lerp(profile(north,x,2),top,clip((z-lo)/(hi-lo)))
  if(z<hi+width)return lerp(top,toe,(z-hi)/width)
  // The first courses of carriageway setts sit above the coarse terrain
  // in V24. Taper into the original mesh before the first painted band.
  const t=clip((z-hi-width)/gutter)
  return toe-t*.064
}
export function pavementHeight(x,z,base){
  return max(base,curbLift(x,z)??-Infinity)
}

// In the common atlas these small samples were largely desaturated.
// Account for their relative exposure and the pink band separately.
const slate=new Color().setRGB(1.37,1.56,1.82)
const pink=new Color().setRGB(1.50,1.43,1.48)
const light=new Color().setRGB(1.31,1.46,1.69)
const granite=new Color().setRGB(1.48,1.73,2.01)
const dark=new Color().setRGB(.37,.39,.41)
const apron=new Color().setRGB(1.02,1.04,1.07)
const left=-563.726,right=-563.425,pitch=2.348
const joints=[A,-568.7,-566.96,-564.969,-563.214,-561.976,-560.14,-558.2,B]
const slates=[A,-568.054,-566.671,-565.176,left]
export function paving(walk,detail=true){
  const kit=brush(),shoulders=[]
  const top=(x,z)=>pavementHeight(x,z,walk(x,z))+.006
  // The stones run at a slight angle to the portal. Continue a common
  // texture phase through every grade break, even 5 cm facets. The grid
  // of the transverse white border runs ACROSS the narrow ribbon.
  const skew=x=>.099*clip((x-A)/1.8)*clip((B-x)/1.8)
  function course(a,b,n,k,from,to,map,colour,uv){
    kit.grid(n,k,(u,v)=>{
      const s=lerp(a,b,u),t=lerp(from(s),to(s),v)
      const x=s+(1-t)*skew(s),z=lerp(near(s),kerb(s),t)
      return [x,top(x,z),z]
    },colour,map,(u,v)=>uv(lerp(a,b,u),v))
  }
  // Cube joints in the photographed apron. There are five small stones
  // to a checker and eight checkers across. Keep the seams continuous
  // through the many 2 cm terrain edits at the edge of the curb.
  const bounds=[-566.671,right+pitch*2]
  const mortar=new Map()
  function stretch(a,b,L,R,count){
    const step=(R-L)/count
    const v=[a]
    for(let j=0;j<=count;j++){
      for(const shift of [-.061,0,.061]){
        const x=L+(j+shift)*step
        if(x>a+.00051&&x<b-.00051)v.push(x)
      }
    }
    v.push(b)
    return v
  }
  const gap=u=>clip(1.-Math.abs(u-Math.round(u))/.061)
  function stones(a,b,source,nx,ny,from,to,map,colour,uv){
    const [L,R]=source
    if(!detail||b<=bounds[0]||a>=bounds[1]){
      course(a,b,max(1,ceil((b-a)/.098)),ny,from,to,map,colour,uv)
      return
    }
    const xs=stretch(a,b,L,R,nx),vs=stretch(0,1,0,1,ny)
    if(!mortar.has(colour))mortar.set(colour,colour.clone().multiplyScalar(.442))
    const dark=mortar.get(colour),shade=(i,j)=>max(gap((xs[i]-L)*nx/(R-L)),gap(vs[j]*ny))
    kit.grid(xs.length-1,vs.length-1,(_,__,i,j)=>{
      const s=xs[i],t=lerp(from(s),to(s),vs[j])
      const x=s+(1-t)*skew(s),z=lerp(near(s),kerb(s),t)
      const taper=clip((s-bounds[0])/.19)*clip((bounds[1]-s)/.19)
      return [x,top(x,z)-.00263*taper*shade(i,j),z]
    },(_,__,i,j)=>shade(i,j)>.64?dark:colour,map,(_,__,i,j)=>uv(xs[i],vs[j]))
  }
  const zero=()=>0,one=()=>1
  const back=d=>x=>1-d/(kerb(x)-near(x))
  function ribbon(){
    // Five narrow courses across the pale divider. Use the two actual
    // rows of small white cubes in "border", at their own scale.
    const widths=[0,.038,.96,1]
    const seam=new Color().setRGB(.61,.672,.773)
    for(let j=0;j<5;j++){
      const x=u=>left+(right-left)*(j+u)/5
      const sample=i=>x(widths[i])
      kit.grid(3,25,(u,v,i)=>{
        const a=sample(i),X=a+(1-v)*skew(a),z=lerp(near(a),kerb(a),v)
        return [X,top(X,z),z]
      },(_,v,i)=>i===0||i===3?seam:light,'border',(_,v,i)=>{
        const t=j%2?1-widths[i]:widths[i]
        return [.051+.881*(j%2?v:1-v),lerp(.147,.477,t)]
      })
    }
  }
  // A joint is a real narrow strip between two blocks. The top, bevel,
  // front and toe share the same section, including at the ends.
  function block(a,b,n,lo,hi,gap){
    const tint=gap?dark:granite
    const graniteUV=(v0,v1)=>(u,v)=>[.014+.972*(lerp(a,b,u)-lo)/(hi-lo),lerp(v0,v1,v)]
    const strip=(d,e,v0,v1,k=1)=>{
      kit.grid(n,k,(u,v)=>{
        const x=lerp(a,b,u),z=joint(x)+lerp(d,typeof e==='function'?e(x):e,v)
        return [x,top(x,z),z]
      },tint,'edge',graniteUV(v0,v1))
    }
    strip(-.226,0,.12,.60,3)
    strip(0,.003,.60,.72)
    strip(.003,face,.72,.976)
    // Only this narrow shoulder is raised. Its outside edge is buried
    // under the existing road skin so two coplanar maps never compete.
    if(b> -567.34&&a< -558.2){
      const start=right+floor((a-right+1.e-7)/1.825)*1.825
      const first=kit.grid(n,7,(u,v)=>{
        const x=lerp(a,b,u),z=joint(x)+face(x)+v*gutter
        const fade=clip((x+565.45)/.27)*clip((-558.66-x)/.31)
        const h=top(x,z)-.013*clip((v-.7)/.3)-.013*(1-fade)*clip(v*5)
        return [x,h,z]
      },apron,'pavers',(u,v)=>[(lerp(a,b,u)-start)/1.825,.04+.82*v])
      shoulders.push([first,(n+1)*8])
    }else{
      // Continue below the road at each end where the 6 mm clearance
      // for the paving would otherwise leave a slit in a low view.
      kit.grid(n,1,(u,v)=>{
        const x=lerp(a,b,u),z=joint(x)+face(x)+.003*v
        return [x,top(x,z)-.012*v,z]
      },tint,'edge',graniteUV(.976,.994))
    }
  }
  const ends=[A,B,left,right,...slates,...north.map(r=>r[0]),...south.map(r=>r[0])]
  for(let i=1;i<joints.length-1;i++)ends.push(joints[i]-.006,joints[i]+.006)
  for(let i=1;i<=2;i++)ends.push(right+pitch*i)
  for(let i=-2;i<=2;i++)ends.push(right+i*1.825)
  const points=Array.from(new Set(ends)).sort((a,b)=>a-b)
  for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j],mid=(a+b)/2,n=max(1,ceil((b-a)/.098))
    if(b<=left){
      const i=slates.findIndex(x=>x>mid)
      const uv=(l,r)=>(x,v)=>[(x-slates[i-1])/(slates[i]-slates[i-1]),lerp(l,r,v)]
      const stripe=back(.473),last=back(.166)
      const half=x=>stripe(x)/2
      const cubes=(count,...args)=>stones(a,b,[slates[i-1],slates[i]],29,count,...args)
      cubes(16,zero,half,'slate',slate,uv(.569,.012))
      cubes(16,half,stripe,'slate',slate,uv(.012,.593))
      cubes(5,stripe,last,'slate',pink,uv(.603,.856))
      cubes(3,last,one,'slate',slate,uv(.868,.99))
    }else if(a<right){
      if(a===left)ribbon()
    }else{
      const start=right+floor((mid-right)/pitch)*pitch
      const main=back(1.56),edge=x=>min(main(x),.191/(kerb(x)-near(x)))
      const uv=(x,v)=>[(x-start)/pitch,v]
      const cubes=(count,...args)=>stones(a,b,[start,start+pitch],40,count,...args)
      cubes(3,zero,edge,'checks',light,(x,v)=>uv(x,.885+.109*v))
      cubes(12,edge,main,'checks',light,(x,v)=>uv(x,.445-.443*v))
      // The foreshortened source resolves checker transitions at rows
      // 45, 105, 163, 218 and 273, then a pale three-row border.
      const along=[[0,0],[4,45],[9,105],[14,163],[19,218],[24,273],[27,318]]
      cubes(27,main,one,'checks',light,(x,v)=>uv(x,profile(along,v*27)/318))
    }
    const i=joints.findIndex(x=>x>mid)
    block(a,b,n,joints[i-1],joints[i],joints.slice(1,-1).some(x=>Math.abs(x-mid)<.006))
  }
  // The metal grate lies just outside the opening and follows the same
  // local crossfall. The frame is part of V24, not a separate black box.
  const inset=[0,.015,.035,.2,.4,.6,.8,.965,.985,1]
  const margin=(i,j)=>min(i,j,9-i,9-j)
  kit.grid(9,9,(_,__,i,j)=>{
    const u=inset[i],v=inset[j]
    const x=-563.115+.424*u+.050*v,z=-142.252+.390*v-.005*u*v
    return [x,top(x,z)+(margin(i,j)===0?.0005:.005),z]
  },(_,__,i,j)=>margin(i,j)<2?dark:light,'cover',
  (_,__,i,j)=>[inset[i],inset[j]])
  const g=kit.finish()
  // The narrow gutter receives the same light as the adjoining road,
  // not the facade wash. Use road.js's falloff on these vertices only.
  const p=g.attributes.position,laneGlow=new Uint8Array(p.count)
  for(const [first,count] of shoulders)for(let i=first;i<first+count;i++){
    const d=p.getZ(i)+143-.029*(p.getX(i)+590)
    laneGlow[i]=Math.round(255*Math.exp(-.038*d*d))
  }
  g.setAttribute('laneGlow',new BufferAttribute(laneGlow,1,true))
  g.userData.terrain=true
  return g
}
