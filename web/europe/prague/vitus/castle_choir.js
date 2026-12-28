// View from Jiřské náměstí, behind the choir. Individual piers are based
// on the 74.13 / 78.40 m sections of the 2023 survey. The photographer's
// centre of projection is independent of the present viewer.
import {MirroredRepeatWrapping,ShapeUtils,Vector2} from 'three'
import {frame,mix} from './mesh.js'
import {eye,matrix} from './castle/east.json'
export function c0Pixel([x,y,z]){
  const row=([a,b,c])=>(x-eye[0])*a+(y-eye[1])*b+(z-eye[2])*c
  const d=row(matrix[2])
  return [row(matrix[0])/d,row(matrix[1])/d]
}

const pier=[
  [-733.081,-484.337],[-732.221,-482.003],[-731.458,-482.329],[-731.249,-482.877],
  [-730.332,-483.727],[-728.964,-484.792],[-728.212,-484.951],[-727.664,-485.636],
  [-728.531,-486.411],[-728.533,-488.998],[-727.574,-489.421],[-726.247,-488.686],
  [-725.044,-488.533],[-724.915,-489.787],[-726.282,-490.836],[-726.601,-492.361],
]
export const choirClip=[p=>p[0]+733.209,p=>-724.631-p[0],p=>p[2]+490.761,p=>-481.989-p[2],p=>85.146-p[1]]
const rim=[[71.591,.127],[72.333,.127],[72.344,.052],[72.793,.052],[72.836,.109],[72.914,.109],
  [72.963,.041],[74.231,.041],[74.277,.103],[74.319,.103],[74.362,.089],[74.439,.089],[74.496,.005],
  [77.92,.005],[78.068,-.062],[85.261,-.062]]
function eastEnd(b) {
  for(let i=1;i<pier.length;i++){
    const f=frame(pier[i-1],pier[i])
    const angle=Math.abs(c0Pixel(f(0,75))[0]-c0Pixel(f(f.w,75))[0])/f.w
    const coast=i===1||i===5||i===10||i===11||i===12||i===15||angle<26
    const point=(u,v,k,j)=>{
      const [h,d]=rim[j]
      return f(mix(-.037,f.w+.037,u),h,d)
    }
    if(i===14){
      b.grid('buttressStone',5,rim.length-1,point,(u,v,p)=>[u*f.w/1.84,(85.261-p[1])/4.433],.772)
    }else if(coast){
      b.grid('buttressStone',3,rim.length-1,point,(u,v,p)=>[u*f.w/2.07,(85.261-p[1])/4.436],
        (u,v,p,k,j)=>p[1]<74.461?.31:j===14?.72:.508)
    }else{
      b.grid('eastChoir',5,rim.length-1,point,(u,v,p)=>{
        const [x,y]=c0Pixel(p)
        return [Math.min(.99,Math.max(.052,(x-1392)/528)),Math.min(.996,Math.max(.008,y/1328))]
      },1.17)
    }
    // Stone top of the basement moulding and low step. Outside corners
    // are solid over the complete height of the plinth.
    for(const [a,c,d]of [[72.163,72.281,.239],[74.375,74.427,.121]]){
      b.prism('base',f,-.041,f.w+.041,a,c,-.212,d,.697)
    }
    const p=pier[i-1],q=pier[i]
    const anchor=[-731.92,85.229,-489.136]
    b.face('base',anchor,[p[0],85.229,p[1]],[q[0],85.229,q[1]],null,.83)
    if([3,6,7,8,13].includes(i)){
      const x=i===13?.107:f.w*.886
      b.line('base',f(x,74.473,.058),f(x,85.217,.058),.041,7,.857)
    }
  }
}
export function choirBarrier(x,z){
  if(x< -733.5||x> -724.54||z< -490.6||z> -481.5)return false
  for(let i=1;i<pier.length;i++){
    const [a,c]=pier[i-1],[e,d]=pier[i]
    const u=Math.max(0,Math.min(1,((x-a)*(e-a)+(z-c)*(d-c))/((a-e)**2+(c-d)**2)))
    if((x-mix(a,e,u))**2+(z-mix(c,d,u))**2<.405**2)return true
  }
  return false
}

const square=[
  [-738.797,-467.796],[-743.28,-478.083],[-742.556,-480.842],[-737.611,-481.683],
  [-731.685,-484.332],[-724.817,-490.402],[-723.69,-500.104],[-712.2,-514.4],
  [-707.98,-519.4],[-700.16,-525.165],[-688.3,-528.664],[-668.2,-535.1],[-663.81,-524.902],
  [-655.633,-502.82],[-659.114,-497.572],[-674.5,-495.052],[-691.722,-495.827],
  [-708.79,-488.829],[-714.79,-486.149],[-712.028,-479.558],[-717.822,-477.783],[-723.741,-475.55],[-729.175,-471.337],[-735.635,-467.98],[-737.162,-467.505],
]
// Clip to existing terrain triangles. Keep the original walk heights and
// steps in 70151 intact, without a plane running through the sloping lane.
function setts(b,terrain){
  const {position:p,indices}=terrain
  const corners=square.map(([x,z])=>new Vector2(x,z))
  const regions=ShapeUtils.triangulateShape(corners,[]).map(t=>{
    const pts=t.map(i=>square[i])
    const bounds=pts.map(([x,z],k)=>{
      const [a,c]=pts[(k+1)%3]
      return [z-c,a-x,x*c-z*a]
    })
    return bounds
  })
  const vertex=i=>[p[i],p[i+1]+.008,p[i+2]]
  const tex=([x,y,z])=>{
    const q=x+706.84,w=z+495.175
    return [(.9265*q-.3762*w)/2.314,(.3762*q+.9265*w)/2.314]
  }
  for(let i=0;i<indices.length;i+=3){
    const ia=3*indices[i],ib=3*indices[i+1],ic=3*indices[i+2]
    if(Math.min(p[ia],p[ib],p[ic])>-655||Math.max(p[ia],p[ib],p[ic])<-744||
       Math.min(p[ia+2],p[ib+2],p[ic+2])>-467||Math.max(p[ia+2],p[ib+2],p[ic+2])<-536)continue
    const tri=[vertex(ia),vertex(ib),vertex(ic)]
    for(const region of regions){
      let poly=tri
      for(const [a,c,d]of region){
        const out=[]
        for(let j=0;j<poly.length;j++){
          const u=poly[j],v=poly[(j+1)%poly.length]
          const l=a*u[0]+c*u[2]+d,r=a*v[0]+c*v[2]+d
          if(l>=0)out.push(u)
          if(l*r<0)out.push(u.map((value,k)=>mix(value,v[k],l/(l-r))))
        }
        poly=out
        if(poly.length<3)break
      }
      for(let j=2;j<poly.length;j++){
        const t=[poly[0],poly[j-1],poly[j]]
        const east=t.reduce((a,v)=>a+v[0],0)/3
        const shade=Math.max(0,Math.min(1,(-697-east)/22))
        b.face('castleSets',...t,null,[1.103+.12*shade,1.084+.262*shade,1.005+.636*shade],t.map(tex))
      }
    }
  }
}
export function easternChoir(b,terrain,maps) {
  maps.castleSets.wrapS=maps.castleSets.wrapT=MirroredRepeatWrapping
  eastEnd(b)
  yard(b)
  setts(b,terrain)
}

// Stone parapet to the lower palace yard. Heights of the coping are read
// independently from the 80 mm overhead grid, not from the coarse terrain.
const parapet=[
  [-737.13,73.064,-467.81],[-733.60,73.107,-469.60],[-729.60,73.026,-471.76],
  [-728.60,73.008,-472.40],[-727.60,72.986,-473.20],[-726.10,72.953,-474.60],
  [-724.60,72.886,-475.76],[-723.60,72.906,-476.20],[-716.20,72.781,-479.17],
  [-714.13,72.777,-480.06],[-716.25,72.793,-484.85],
]
export function parapetBarrier(x,z){
  if(x< -737.7||x> -713.55||z< -485.52||z> -467.32)return false
  for(let i=1;i<parapet.length;i++){
    const [a,,c]=parapet[i-1],[e,,d]=parapet[i]
    const t=Math.max(0,Math.min(1,((x-a)*(e-a)+(z-c)*(d-c))/((a-e)**2+(c-d)**2)))
    if((x-mix(a,e,t))**2+(z-mix(c,d,t))**2<(i===10?.596:.431)**2)return true
  }
  return false
}
function yard(b){
  for(let i=1;i<parapet.length;i++){
    const [a,y,c]=parapet[i-1],[e,h,d]=parapet[i]
    const f=frame([a,c],[e,d])
    const r=i===10?.338:.169
    for(const side of [-1,1]){
      b.grid('buttressStone',2,2,(u,v)=>f(mix(-.042,f.w+.042,u),mix(69.238,mix(y,h,u),v),side*r),
        (u,v)=>[u*f.w/2.05,v*.748],.691)
    }
    b.prism('base',f,-.058,f.w+.058,(y+h)*.5-.096,(y+h)*.5+.016,-r-.033,r+.033,.647)
  }
  // Low ashlar stop and slatted litter bin at C0's left edge.
  const f=frame([-714.698,-485.958],[-716.393,-485.084])
  b.prism('base',f,.017,f.w,71.595,72.896,-.451,.051,.757)
  b.prism('base',f,-.036,f.w+.071,72.883,73.009,-.484,.092,.517)
  const at=f(f.w+.036,71.81,-.552)
  b.lathe('iron',...at,[[0,.135],[.045,.189],[.709,.228],[.731,.235],[.791,.209],[.82,.236],[.855,.242]],16,.542)
  for(let j=0;j<18;j++){
    const x=.231*Math.cos(j*Math.PI/9),z=.231*Math.sin(j*Math.PI/9)
    b.line('iron',[at[0]+x*.873,71.886,at[2]+z*.873],[at[0]+x,72.535,at[2]+z],.026,5,1.43)
  }
}
