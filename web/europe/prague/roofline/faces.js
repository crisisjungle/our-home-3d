import {frame} from '../vitus/mesh.js'
import {shade} from './slopes.js'
export {default as detailMap} from './detail.webp'

const zinc=shade(0x7e7d77),white=shade(0xdad5c9),putty=shade(0x9b9a96),lining=shade(0x524a44)
export function patch(B,cell,a,b,c,d,tint=1){
  const x=cell%10*104+4.5,y=Math.floor(cell/10)*104+4.5
  const uv=(u,v)=>[(x+95*u)/1040,(y+95*v)/416]
  B.face('detail',a,b,c,d,tint,[uv(0,0),uv(1,0),uv(1,1),uv(0,1)])
}

// The four daylight strips are orthographic resamples of the 2023 I3S
// mesh. Paired leaves are visible at 273/21 and under the zinc hoods.
// The lower shutters under the transverse roof have bright side jambs
// only. They retain their photographed outline without invented glazing.
export function single(B,i,p,l,r,b,t,d){
  const knot=(x,h,z=0)=>p(x,h,d+z)
  patch(B,i,knot(l,t,.016),knot(r,t,.016),knot(r,b,.016),knot(l,b,.016),1.31)
  for(const x of [l+.086,r-.086]){
    B.line('trim',knot(x,b,.069),knot(x,t,.069),.067,6,white)
  }
  B.line('trim',knot(l,b+.06,.069),knot(r,b+.06,.069),.048,5,zinc)
}
function pair(B,i,f,lo,hi,width,forward,flip=1){
  const c=f.w*.5,w=width/2
  const at=(x,h,z)=>f(x+c,h,flip*z)
  const box=(u,v,a,b,e,d,color)=>B.prism('trim',at,u,v,a,b,e,d,color)
  const span=f.w/2
  const back=.022
  patch(B,i,at(-span,hi,back),at(span,hi,back),at(span,lo,back),at(-span,lo,back),1.08)
  for(const s of [-1,1]){
    const x=s*w
    B.face('trim',at(s*(w+.15),hi,back),at(x,hi,forward),at(x,lo,forward),
      at(s*(w+.15),lo,back),putty)
    box(x-.035,x+.035,lo,hi,forward-.038,forward+.037,white)
  }
  box(-.028,.028,lo,hi,forward-.038,forward+.029,putty)
  box(-w-.093,w+.093,lo-.055,lo+.08,back,forward+.09,zinc)
  box(-w-.076,w+.076,hi-.084,hi,back,forward+.062,lining)
}
export function courtyardFaces(B,id,meshes,owner){
  if(id==='77777'){
    // The old image-to-height fit left four solid projecting boxes where
    // the measured wall has paired windows. Leave the three roof stacks.
    const old=meshes.surveyRelief
    if(old){
      for(let i=0;i<old.owners.length;i++){
        if(old.owners[i]!==owner)continue
        const z=old.position[old.indices[3*i]*3+2]
        if(z< -96.38)continue
        old.superseded??=new Uint8Array(old.owners.length)
        old.retired??=new Uint8Array(old.owners.length)
        old.superseded[i]=old.retired[i]=1
      }
    }
    const rows=[
      [[-485.4,-95.2],[-482.45,-94.75],27.33],
      [[-481.55,-94.7],[-478.6,-94.25],27.33],
      [[-477.6,-94.1],[-474.65,-93.6],27.21],
      [[-473.3,-93.7],[-470.35,-93.25],27.37],
      [[-469.35,-93.1],[-466.4,-92.65],27.29]
    ]
    rows.forEach(([a,b,lo],i)=>pair(B,10+i,frame(a,b),lo+.023,29.682,1.306,.197))
  }
  if(id==='78103'){
    const row=(cell,n,lo,hi,a,b,flip)=>{
      const f=frame(a,b)
      for(let i=0;i<n;i++){
        pair(B,cell+i,f.sub((i+.02)*f.w/n,(i+.98)*f.w/n),lo,hi,1.29,.177,flip)
      }
    }
    row(20,3,21.88,24.054,[-482.85,-70.35],[-474.35,-69.6],-1)
    row(23,1,21.93,24.056,[-493.35,-57.8],[-490.75,-57.4],1)
    row(24,1,21.93,24.056,[-489.35,-57.25],[-486.75,-56.85],1)
    row(25,3,21.78,23.963,[-473.3,-44.65],[-471.95,-54.25],1)
  }
}

// The ridge splits this white gable into two nearly parallel planes and
// one narrow return. Its three faces share the same plaster and daylight
// direction in the tower photograph. Keep the municipal wall below.
export function gable(B){
  const top=[[-394.60,25.43,-102.15],[-394,30.42,-109.90],[-393.95,30.61,-110.15],[-393.6,25.26,-117.7]]
  const p=(i,h)=>[top[i][0]+.033,h??top[i][1],top[i][2]]
  for(let i=0;i<3;i++)patch(B,33,p(i),p(i+1),p(i+1,24.66),p(i,24.66),1.063)
}
export function unifyGable(mesh){
  const {uv,normal}=mesh.geometry.attributes
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),v=uv.getY(i)
    if(v>.75&&u>.30&&u<.4)normal.setXYZ(i,-.9979,0,-.0652)
  }
}
