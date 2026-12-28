import lane from './lane.json'
import {gardenUV} from './gardenLane.js'
import {pave} from './pavement.js'
import {frame,mix} from '../vitus/mesh.js'
import {topAt} from '../hill/mask.js'
import {axes,ash,chalk,sill} from './skin.js'

// Survey in metres. The return is lower than the rest of the courtyard.
// Do not carry the coarse 2024 terrain across the two retaining walls.
const {Q1:f,Q2:q,V5,V6,V7}=axes
const split=5.118, end=11.115,low=3.514,high=5.036
const back=19.4,outer=16.482,edge=2.398,corner=10.64
const rim=u=>u<=corner?back:u>=outer?edge:mix(back,edge,(u-corner)/(outer-corner))
const crestAt=u=>mix(7.028,7.26,u/corner)
const toe=u=>8.18-.375*u
const mid=u=>toe(u)+.231
const rear=u=>toe(u)+1.914
const meet=u=>u<split?6.945:low+.052*(8.73-u)/(8.73-split)
const cap=[[2.679,7.817],[4.65,7.991],[split,8.009],[5.604,6.759],[7.5,6.474],[9.707,6.244],[end,6.018]]
const slope=[[0,6.945],[2.679,6.946],[3.224,6.933],[3.749,6.545],[4.356,6.167],[split,6.088],[5.604,6.039],[7.35,5.868],[8.67,5.756],[9.825,5.568],[end,5.322]]
const A=q(0,6.91),B=f(0,6.93),C=f(0,crestAt(0),back)
const D=V5(0,6.9),E=V5(V5.w,6.923),F=V6(V6.w,6.906),G=V7(V7.w,6.912)
const flag=[],stairs=[],skins=[],borders=[]
const direction=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0])
function slab(p,kind='sett'){
  if(direction(...p)>0)p.reverse()
  if(p.length===4)slab([p[0],p[2],p[3]],kind)
  if(Math.abs(direction(...p))>1e-7)flag.push({tri:p.slice(0,3),kind})
}
function skirt(a,b,bottom=.436){
  const drop=([x,y,z])=>[x,y-bottom,z]
  skins.push([a,b,drop(b),drop(a)])
}
function band(a,b,y,h,r){
  const f=frame([a[0],a[2]],[b[0],b[2]])
  borders.push({f,y,h,r})
}
function endWall(a,b){
  band(a,b,a[1],b[1],.193)
}
const street=[A,B,C,D,E]
const under=[A,E,F,G]
const stairFoot=8.73
const stairNose=[233,242,250,258,266,274,281,289,297,305].map((x,i)=>mix(stairFoot,11.025,(x-233)/72))
export const riser=(high-low)/stairNose.length

function upper(){
  // Fit the crown of the yard below the street lamp and the slight
  // crossfall at each of the returns. The two door sills sit just above.
  const lamp=q(9.342,6.934,10.602)
  for(let i=0;i<street.length;i++)slab([street[i],street[(i+1)%street.length],lamp])
  slab([A,E,F]);slab([A,F,G])
  skirt(C,D);skirt(D,E);skirt(E,F);skirt(F,G);skirt(G,A)
  skirt(A,B)
  const crest=[0,2.679,3.224,3.749,4.356,split]
  for(let i=1;i<crest.length;i++){
    const a=crest[i-1],b=crest[i]
    const wall=u=>f(u,u===0?6.93:6.923)
    const edge=u=>f(u,6.945,mid(u))
    slab([wall(a),wall(b),edge(b),edge(a)])
    skirt(wall(a),wall(b))
  }
  endWall(f(split,7.846),f(split,8.009,mid(split)))
  for(let i=1;i<cap.length;i++){
    const [a,lo]=cap[i-1],[c,hi]=cap[i]
    band(f(a,lo,mid(a)),f(c,hi,mid(c)),lo,hi,.229)
  }
  // Sloping entrance from the west. The grade measured on the 2023
  // surface changes sharply before the first bend. The surface there
  // is unresolved so no additional risers are assumed.
  for(let i=1;i<slope.length;i++){
    const [a,y]=slope[i-1],[c,h]=slope[i]
    const line=(x,v,top)=>f(x,v,top?rear(x):mid(x))
    slab([line(a,y),line(a,y,true),line(c,h,true),line(c,h)])
    if(c<=split){
      const at=(u,z)=>f(u,z,rear(u))
      const P=at(a,6.943),R=at(c,6.943),S=f(c,crestAt(c),back),T=f(a,crestAt(a),back)
      slab([P,R,S,T])
      skirt(T,S)
      if(c>=3.224){
        skins.push([P,R,at(c,h-.08),at(a,y-.08)])
        band(P,R,7.157,7.167,.114)
      }
    }else{
      const edge=(u,y,t)=>{
        const x=mix(rear(u),back,t)
        const h=mix(y,crestAt(u),t)
        // Beyond the end of the retaining wall the west and east slabs
        // share one edge, including both intermediate split points.
        if(u===split&&t>=.49)return f(u,mix(6.943,crestAt(u),t),x)
        // The surface comes back up before the two benches. Preserve
        // the fall on the far side of the retaining strip.
        const land=mix(7.023,6.575,Math.min(1,Math.max(0,(u-6.34)/4.631)))
        return f(u,mix(land,h,Math.max(0.,(t-.49)/.51)),x)
      }
      // Preserve a sharper gradient below the tree beside the return.
      const at=(u,v)=>[line(u,v,true),edge(u,v,.49),edge(u,v,.81),f(u,crestAt(u),back)]
      const p=at(a,y),r=at(c,h)
      if(c>corner){
        // Shorten the end of the garden at the neighbouring house.
        r[3]=f(c,7.068,rim(c))
        r[2]=f(c,6.544,13.937)
        r[1]=f(c,6.201,10.94)
        const l=f(corner,crestAt(corner),back)
        slab([p[2],p[3],l]);slab([p[2],l,r[3]]);slab([p[2],r[3],r[2]])
        skirt(p[3],l);skirt(l,r[3])
      }else skirt(p[3],r[3])
      for(let j=0;j<(c>corner?2:3);j++)slab([p[j],p[j+1],r[j+1],r[j]])
    }
  }
  const lip=f(split,7.186,rear(split))
  band(lip,f(split,7.083,12.52),7.18,7.083,.135)
  const bed=t=>f(split,mix(6.943,crestAt(split),t),mix(rear(split),back,t))
  skirt(bed(0),bed(.49),1.023)
}
function lower(){
  const inner=(u,y,v)=>f(u,y,mid(u)*v)
  const bay=(a,c,y,h,k='sett')=>{
    const p=inner(a,y,0),r=inner(c,h,0),s=inner(c,h,1),t=inner(a,y,1)
    slab([p,r,s,t],k)
    skirt(p,r,1.388)
    return [p,r,s,t]
  }
  bay(split,stairFoot,meet(split),low)
  for(const [i,a]of stairNose.entries()){
    const c=stairNose[i+1]??end,y=low+riser*(i+1)
    const [p,r,s,t]=bay(a,c,y,y,'dress')
    stairs.push({p,r,s,t,i})
    skins.push([p,t,inner(a,y-riser-.016,1),inner(a,y-riser-.016,0)])
  }
  // Fan round the open end of the diagonal wall to the upper return.
  const runs=[
    [[end,high,0],[end,high,mid(end)],[end,5.322,rear(end)],[end,6.201,10.94],[end,6.544,13.937],[end,7.068,rim(end)]],
    [[12.913,4.861,0],[12.913,4.97,4.275],[12.913,5.396,6.513],[12.913,6.325,rim(12.913)]],
    [[14.581,4.695,0],[14.581,4.791,3.89],[14.581,5.516,rim(14.581)]],
    [[outer,4.548,0],[outer,4.649,edge]],
    [[f.w,4.377,0],[f.w,4.175,edge]]
  ].map(row=>row.map(p=>f(...p)))
  for(let i=1;i<runs.length;i++){
    const p=runs[i-1],r=runs[i]
    let j=1
    for(;j<r.length;j++)slab([p[j-1],p[j],r[j],r[j-1]])
    for(;j<p.length;j++)slab([p[j-1],p[j],r.at(-1)])
    skirt(p.at(-1),r.at(-1),.882)
    skirt(p[0],r[0],1.323)
  }
  skirt(...runs.at(-1),.907)
}
upper()
lower()
const laneLoops=lane.loops.map(row=>row.map(i=>[lane.bounds[i][0],0,lane.bounds[i][1]]))
const ix=flag.length
for(const [i,j,k]of lane.faces)pave([lane.vertices[i],lane.vertices[j],lane.vertices[k]],slab,skins)
// Continue the visible edge down behind the gate and the shrub bed.
// The two long sides are already backed by the plaster and the forecourt.
for(const [i,j]of [[27,13],[13,14],[14,15],[15,16],[16,17],[17,30],[30,31],[31,29],[29,28],
  [28,32],[32,33],[33,35],[35,36],[36,34],[34,26],[26,21],[21,22],[22,12],[12,2],[6,7],[7,8],[8,9],[9,10]]){
  const f=frame(lane.bounds[i],lane.bounds[j])
  const chain=lane.vertices.filter(([x,,z])=>{
    const a=x-f.a[0],c=z-f.a[1],u=a*f.dx+c*f.dz
    return u>=-.001&&u<=f.w+.001&&Math.abs(c*f.dx-a*f.dz)<.00001
  }).sort((a,b)=>(a[0]-b[0])*f.dx+(a[2]-b[2])*f.dz)
  for(let k=1;k<chain.length;k++)skirt(chain[k-1],chain[k],2.527)
}
// Keep the movement query local even at the bend in the lane.
const bins=new Map()
const tileX=x=>Math.floor((x+126)*.4),tileZ=z=>Math.floor((z+222)*.4)
for(const item of flag){
  const xs=item.tri.map(p=>tileX(p[0])),zs=item.tri.map(p=>tileZ(p[2]))
  for(let i=Math.min(...xs);i<=Math.max(...xs);i++)for(let j=Math.min(...zs);j<=Math.max(...zs);j++){
    const key=i*64+j
    if(!bins.has(key))bins.set(key,[])
    bins.get(key).push(item)
  }
}
// Exact lane lip, including both levels of the two raised pavements.
export function streetLip(){
  const edge=frame(lane.bounds[35],lane.bounds[36])
  return flag.slice(ix).flatMap(({tri})=>{
    const side=tri.filter(([x,,z])=>Math.abs((z-edge.a[1])*edge.dx-(x-edge.a[0])*edge.dz)<.000012)
    return side.length===2?[side.sort((a,b)=>a[0]-b[0])]:[]
  }).sort(([p],[q])=>p[0]-q[0])
}
export const laneFaces=flag.length-ix
export const courtArea=flag.reduce((sum,{tri})=>sum+.5*Math.abs(direction(...tri)),0)
export const insideYard=(x,z)=>x> -130.2&&x< -66.91&&z> -258.03&&z< -150.1
export function courtPoint(x,z){
  if(!insideYard(x,z))return
  const nearby=bins.get(tileX(x)*64+tileZ(z))
  if(!nearby)return
  const y=topAt(nearby,x,z,1e-7)
  if(isFinite(y))return y
}
export function curbTop(x,z,pad=0){
  if(!insideYard(x,z))return -Infinity
  let val=-Infinity
  for(const {f,y,h,r}of borders){
    const a=x-f.a[0],b=z-f.a[1],d=a*f.dx+b*f.dz
    if(d< -pad||d>f.w+pad||Math.abs(b*f.dx-a*f.dz)>r+.015+pad)continue
    val=Math.max(val,mix(y,h,d/f.w))
  }
  return val
}
function xy(p){return [p[0],p[2]]}
const asVec=p=>'vec2('+p.map(v=>v.toFixed(6)).join(',')+')'
export function courtCut(){
  const loop=p=>{
    const test=p.map((a,i)=>{
      const q=frame(xy(a),xy(p[(i+1)%p.length]))
      return 'dot(P-'+asVec(q.a)+','+asVec([-q.dz,q.dx])+')'
    })
    return test.reduce((a,b)=>'min('+a+','+b+')')
  }
  const main=[B,f(outer,0),f(outer,0,edge),f(corner,0,back),C]
  const tail=[f(outer,0),f(f.w,0),f(f.w,0,edge),f(outer,0,edge)]
  const distance=[street,under,main,tail,...laneLoops].map(loop).reduce((a,b)=>'max('+a+','+b+')')
  return 'if(all(lessThan(abs(P-vec2(-90.,-180.)),vec2(40.21,78.08)))&&'+distance+'>-.0001)discard;'
}
const uv=([x,,z])=>[
  (-(x+91.656)*.275637+(z+174.648)*.961262+2.085)/4.02,
  (-(x+91.656)*.961262-(z+174.648)*.275637+.7425)/1.78
]
export function forecourt(b){
  for(const {tri,kind}of flag){
    const path=kind==='pavement'
    b.face(path?'sett':kind,...tri,null,1,tri.map(path?gardenUV:uv))
  }
  for(const [a,c,d,e]of skins)b.face('solid',a,c,d,e,ash)
  for(const {f,y,h,r}of borders){
    const at=(u,v,d)=>f(u,mix(y,h,u/f.w)+v,d)
    for(const d of [-r,r]){
      b.face('render',at(0,-.116,d),at(f.w,-.116,d),f(f.w,3.223,d),f(0,3.223,d),chalk)
    }
    for(const u of [0,f.w])b.face('render',at(u,-.091,-r),at(u,-.091,r),f(u,3.222,r),f(u,3.222,-r),chalk)
    const n=Math.ceil(f.w/.851)
    for(let i=0;i<n;i++){
      const a=f.w*i/n,c=f.w*(i+1)/n-.004,m=r+.026
      b.face('dress',at(a,0,-m),at(a,0,m),at(c,0,m),at(c,0,-m),sill)
      for(const d of [-m,m])b.face('dress',at(a,0,d),at(c,0,d),at(c,-.117,d),at(a,-.117,d),sill)
      for(const u of [a,c])b.face('dress',at(u,0,m),at(u,0,-m),at(u,-.117,-m),at(u,-.117,m),ash)
    }
  }
  for(const {p,t,i}of stairs){
    const nose=frame(xy(p),xy(t))
    b.prism('dress',nose,0,nose.w,-.037+p[1],p[1]+.002,-.01,.027,chalk)
    for(let u=1.03+(i%2)*.415;u<nose.w-.236;u+=1.089){
      b.prism('solid',nose,u-.004,u+.004,p[1]-.024,p[1]+.0022,-.247,.0281,ash)
      b.prism('solid',nose,u-.004,u+.004,p[1]-.15,p[1]-.004,.0,.002,ash)
    }
  }
}
