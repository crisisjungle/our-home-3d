import {axes,ash,lead,timber} from './skin.js'
import {service} from './seats.js'
import {bottom} from './quay.js'

const steel=[.422,.447,.446],edge=[.237,.247,.252]
const rattan=[.029,.024,.022],cream=[.71,.619,.41],linen=[.746,.749,.706]
const china=[.828,.828,.794],metal=[.24,.231,.215]

const stands=rows=>rows.map(([k,u,v])=>{
  const f=axes[k],[x,z]=f.plan(u,v)
  return {f,x,z,u,v,floor:bottom(x,z)}
})
export const trays=stands([['R1',7.2,3.897],['R2',5.474,3.153]])
export const tourTrays=stands([['R2',8.463,4.018],['R2',2.704,3.839],['R1',15.07,2.497]])
export const steelStands=[[8.692,5.302],[7.177,.843],[13.952,.962]].map(([u,d])=>{
  const [x,z]=axes.R2.plan(u,d)
  return {x,z,y:bottom(x,z)}
})
export function trayTop(x,z,r=.01,list=trays){
  if(list===tourTrays){
    for(const p of steelStands){
      if((x-p.x)**2+(z-p.z)**2<(.135+r)**2)return p.y+.836
    }
  }
  for(const t of list){
    const {f}=t,dx=x-t.x,dz=z-t.z
    if(Math.abs(dx*f.dx+dz*f.dz)<.251+r&&Math.abs(dz*f.dx-dx*f.dz)<.219+r)return t.floor+.787
  }
  return -Infinity
}
function table(b,q){
  const {f,u,y,v}=q
  const top=y+.754
  b.prism('steel',f,u-.376,u+.376,top-.043,top,v-.351,v+.351,edge)
  b.prism('steel',f,u-.371,u+.371,top-.013,top+.007,v-.348,v+.348,steel)
  b.prism('mirrorTop',f,u-.349,u+.349,top,top+.012,v-.336,v+.336,[.082,.104,.109])
  for(const x of [u-.355,u+.355])for(const z of [v-.333,v+.333]){
    const floor=bottom(...f.plan(x,z))
    b.prism('steel',f,x-.019,x+.019,floor,top-.033,z-.018,z+.018,metal)
  }
  for(const side of [-1,1]){
    const l=u+side*.181
    b.prism('solid',f,l-.164,l+.164,top+.012,top+.017,v-.249,v+.249,linen)
  }
}
function chair(b,q,{side,u,y}){
  const {v,f}=q
  for(const a of [-1,1])for(const c of [-1,1]){
    const x=u+a*.184,d=v+c*.201
    const floor=bottom(...f.plan(x,d))
    b.line('woven',f(x+.033*a,floor+.021,d+.007*c),f(x,y+.409,d),.024,5,rattan)
    const [px,pz]=f.plan(x+.033*a,d+.007*c)
    b.post('solid',px,pz,.022,bottom(px,pz),floor+.031,5,lead)
  }
  b.prism('solid',f,u-.213,u+.211,y+.379,y+.425,v-.231,v+.231,rattan)
  b.prism('solid',f,u-.209,u+.21,y+.426,y+.465,v-.215,v+.215,cream)
  const back=(t,h)=>f(u+side*(.197+.091*h+.032*Math.sin(t*Math.PI)),y+.406+.465*h,v+(t-.5)*(.472+.031*h))
  b.grid('woven',6,1,back,(t,h)=>[t*.499,h*.47],rattan)
  b.rail('solid',Array.from({length:7},(_,i)=>back(i/6,1)),.013,4,rattan)
  for(const t of [0,1]){
    b.line('solid',back(t,0),back(t,1),.012,5,rattan)
    const k=v+(t-.5)*.463
    b.rail('woven',[back(t,.37),f(u-side*.157,y+.568,k),f(u-side*.202,y+.555,k),f(u-side*.183,y+.414,k)],.018,5,rattan)
  }
}

function setting(b,q,side){
  const {f,u,v,y}=q
  const mid=u+.217*side,level=y+.772
  const [x,z]=f.plan(mid,v)
  b.lathe('solid',x,level,z,[[0,.073],[.006,.089],[.023,.118],[.026,.119],[.011,.08],[.01,0]],16,china)
  for(let j=0;j<3;j++){
    const i=j*.0025
    b.prism('solid',f,mid-.104+i,mid+.097-i,level+.022+i,level+.026+i,v-.044-i,v+.036+i,linen)
  }
  for(const s of [-1,1]){
    const p=v+side*s*.166
    b.prism('steel',f,mid-.098,mid+.114,level+.003,level+.012,p-.006,p+.006,steel)
    const left=mid-side*.091
    if(s===1)b.prism('steel',f,left-.026,left+.026,level+.007,level+.012,p-.011,p+.012,steel)
    else for(let j=0;j<4;j++){
      const z=p-.011+j*.0064
      b.prism('steel',f,left-.03,left+.028,level+.008,level+.012,z,z+.0033,steel)
    }
  }
  const [a,c]=f.plan(u+side*.053,v-side*.241)
  b.lathe('glassware',a,level,c,[[0,0],[0,.031],[.013,.031],[.104,.041],[.106,.038],[.018,.028],[.016,0]],12,[.73,.774,.801])
}
export function dining(b,small,tables=service,stands=trays){
  for(const q of tables){
    table(b,q)
    for(const c of q.chairs){
      chair(b,q,c)
      setting(small,q,c.side)
    }
  }
  // Hinged service trays and two narrow covers by the outer posts.
  for(const {f,u,v,floor}of stands){
    for(const j of [-1,1]){
      const s=v+j*.208
      for(const d of [-1,1]){
        b.line('solid',f(u+.23*j,bottom(...f.plan(u+.23*j,v+d*.21)),v+d*.21),f(u+.23*j,floor+.767,v-d*.21),.026,4,[.362,.142,.037])
      }
      b.line('solid',f(u-.23,floor+.762,s),f(u+.23,floor+.762,s),.015,4,[.562,.031,.017])
      b.line('steel',f(u+.23*j-.032,floor+.383,v),f(u+.23*j+.032,floor+.383,v),.019,6,steel)
    }
    for(const j of [-1,1]){
      b.line('solid',f(u+j*.23,floor+.767,v-.198),f(u+j*.23,floor+.767,v+.198),.018,4,timber)
    }
  }
  if(stands===tourTrays){
    for(const {x,y,z}of steelStands){
      b.lathe('steel',x,y,z,[[0,.119],[.022,.133],[.049,.102],[.073,.026],[.721,.019],
        [.727,.043],[.758,.094],[.831,.113],[.832,.103],[.779,.071],[.765,0]],14,steel)
    }
  }
  for(const [u,v]of [[12.361,5.566],[8.185,5.225]]){
    const f=axes.R1
    const at=(x,z)=>f(x,bottom(...f.plan(x,z))+.009,z)
    for(let i=0;i<5;i++){
      const x=u-.326+.13*i
      b.face('solid',at(x,v-.194),at(x+.119,v-.194),at(x+.119,v+.194),at(x,v+.194),i===2?ash:lead)
      for(let j=0;j<6;j++){
        const p=x+.012+j*.017
        small.line('solid',at(p,v-.181),at(p,v+.181),.0033,4,ash)
      }
    }
  }
}
