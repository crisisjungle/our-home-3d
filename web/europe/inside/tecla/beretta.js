// The two sources are photographs 3388 and 3389 of the same altar. See
// scripts/europe/tecla/relief.py for landmark triangulation and the constrained
// light-independent contribution. Depth bytes are a measured estimate only.
import record from './survey.json' with {type:'json'}
import depths from './beretta.bin'
import {clamp,mix,ivory,soft,black} from './stonework.js'

const {plates,camera,profiles,fields}=record
export function carvingDepth(name,x,y){
  const [a,b,c,d]=plates[name]
  const [w,h,offset,origin,pitch]=fields[name]
  const ix=clamp((x-a)/(c-a))*(w-1),iy=clamp((d-y)/(d-b))*(h-1)
  const i=Math.min(w-2,Math.floor(ix)),j=Math.min(h-2,Math.floor(iy))
  const n=offset+j*w+i,t=ix-i
  const f=mix(depths[n],depths[n+1],t),g=mix(depths[n+w],depths[n+w+1],t)
  return origin+pitch*mix(f,g,iy-j)
}
// Shift along the sightline of 3389. Without this step, the three raised lions
// and the kneeling saint would not meet their outlines on the carved backdrop.
function transfer(x,y,d,base){
  const [q,h,D]=camera
  const p=(D-d)/(D-base)
  return [q+(x-q)*p,h+(y-h)*p]
}
function section(a,id){
  const {k,mat,at,point}=a
  const [plate,X,Y,plane,scale,rows]=profiles[id],relief=plate==='pit'
  const n=relief?18:rows.length>15?14:10
  const m=rows.length-1
  const inset=relief?.04:.073
  const outline=(u,v,rear=false)=>{
    const t=(1-v)*m,j=Math.min(m-1,Math.floor(t)),f=t-j
    const S=i=>mix(rows[j][i],rows[j+1][i],f)
    const angle=(u-.5)*Math.PI
    const q=Math.max(0,Math.cos(angle))
    const x=X+mix(S(1),S(2),.5+.5*Math.sin(angle))/scale
    const y=Y-S(0)/scale
    const d=S(3)+q*((rear?-inset:S(4)-S(3)+carvingDepth(plate,x,y)))
    const [l,h]=relief?transfer(x,y,d,plane):[x,y]
    return rear?[...point(l,h,d),u,v]:at(plate,l,h,d,x,y,.86+.17*q)
  }
  k.grid(mat,n,m,(u,v)=>outline(u,v))
  // The backs are stone, with no reflected faces or painted folds.
  k.grid('dusk',5,m,(u,v)=>outline(u,v,true),relief?soft:ivory)
  for(const s of [0,1])k.grid('dusk',n,1,(u,v)=>{
    const p=outline(u,s),q=outline(u,s,true)
    return [mix(p[0],q[0],v),mix(p[1],q[1],v),mix(p[2],q[2],v),u,v]
  },soft)
}

export function beretta(a){
  const {k,mat,at,block,rib,oval}=a
  const [left,low,right,high]=plates.bowl
  const [w,h]=fields.bowl
  block(-.917,.917,2.438,6.142,.002,.388,soft)
  k.grid(mat,w-1,h-1,(u,v)=>{
    const x=mix(left,right,u),y=mix(low,high,v)
    const d=carvingDepth('bowl',x,y)
    const [s,t]=transfer(x,y,d,.548)
    return at('bowl',s,t,d,x,y,.925)
  })
  // Base and returning cheeks of the well. The loose stones under the
  // figures terminate on the top arris instead of a shadow gap.
  block(-.863,.863,2.481,2.535,.393,.952,0xcdbba9)
  rib([[-.854,2.563,.868],[-.663,2.542,.922],[-.426,2.539,.931],
    [-.199,2.533,.902],[.102,2.539,.911],[.498,2.548,.913],[.832,2.576,.879]],
    [.051,.041,.029,.042,.037,.041,.049],0xc3b49c)
  for(const side of [-1,1]){
    block(side*.863-.042,side*.863+.042,2.49,6.142,.372,.548,ivory)
    rib([[side*.85,2.509,.547],[side*.85,6.141,.547]],.029,ivory)
  }
  // Three recumbent lions, then the saint in prayer, and the two saints and
  // two half-figure angel supports in their own measured reference planes.
  for(const id of Object.keys(profiles))section(a,id)
  // Continue the bent arms from the photographed front profile into the
  // drapery. Neither hand is repeated on the back of the sculpture.
  oval(-2.463,3.986,.785,.079,.094,.076,0xc9bba9)
  for(const side of [-1,1]){
    oval(side*1.376,5.735,1.212,.084,.076,.074,0xb5a695)
    oval(side*1.262,5.603,1.244,.124,.125,.118,0xb5a695)
  }
  // Paul's blade and guard in the projecting left bay.
  rib([[-1.994,2.689,.893],[-1.991,3.612,.914],[-1.992,3.789,.917]],[.009,.022,.032],soft)
  rib([[-2.094,3.579,.919],[-1.988,3.591,.941],[-1.864,3.58,.925]],.022,soft)
  for(const side of [-1,1]){
    const x=side*2.236
    block(x-.268,x+.268,2.44,2.479,.139,1.089,black)
    block(x-.234,x+.234,2.477,2.655,.392,1.022,ivory)
    block(x-.247,x+.247,2.655,2.711,.37,1.038,ivory)
  }
}
