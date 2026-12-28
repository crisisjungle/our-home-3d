// The school pictures, S7 and L3 have different awning layouts.
// Use S7's two spans and the clear gap at its third arch. Small objects
// partly hidden in shade are located only to the nearest table bay.
import {TAU,mix} from '../vitus/mesh.js'
import {faces,walls,local} from './frame.js'
import {part,piece,sheet} from './parts.js'

const cloths=[
  [1.641,9.431,3.927,6.48,10.327,11.184],
  [13.477,17.234,4.595,6.558,10.456,11.439]
]
const tables=[[2.3,5.117],[3.782,5.128],[5.184,5.09],[6.845,5.155],[8.246,5.146],
  [14.113,5.59],[16.368,5.67]]
const heaters=[[4.566,4.255],[16.542,4.19]]
const highTable=[15.319,5.073]
const pot=[6.257,.337]

function canopy(b,f,scope,first){
  const [a,c,l,r,y,h]=scope
  const middle=(l+r)*.5
  const sides=[[l,y+.539],[middle,h],[r,y+.533]]
  for(let j=1;j<sides.length;j++){
    const [z,t]=sides[j-1],[z1,t1]=sides[j]
    const n=Math.max(2,Math.round((c-a)/1.901))
    for(let k=0;k<n;k++){
      const x=mix(a,c,k/n),x1=mix(a,c,(k+1)/n)
      const panel=(u,v)=>f(mix(x,x1,u),mix(t,t1,v)-.02*Math.sin(Math.PI*u),mix(z,z1,v))
      piece(b,'canopy',panel,j===1?.862:1.064,6)
      b.line('iron',f(x,t-.012,z),f(x,t1-.012,z1),.019,6,.643)
    }
    b.line('iron',f(c,t-.012,z),f(c,t1-.012,z1),.02,6,.642)
  }
  b.line('iron',f(a,h-.038,middle),f(c,h-.038,middle),.022)
  for(const x of [a,c]){
    b.face('linenTop',f(x,y+.516,l),f(x,h,middle),f(x,y+.516,r),null,.697)
    const d=x===a?-.005:.005
    b.face('linenTop',f(x,y,l),f(x,y,r),f(x,y+.527,r),f(x,y+.527,l),.625)
    // S7 preserves the triangular return and two short inscriptions.
    for(const [name,base,t,w]of [['endName',.387,.608,.458],['endLogo',.112,.241,.349]]){
      piece(b,name,(i,j)=>f(x+d,y+mix(base,t,j),middle+(x===a?-1:1)*mix(w,-w,i)),1.143)
    }
    for(const z of [l+.087,r-.077]){
      b.line('iron',f(x,y+.17,z),f(x,y+.517,z),.038,6,.674)
      b.line('iron',f(x,y+.512,z),f(x,y+.171,middle),.013,5,.614)
    }
  }
  for(const d of [l,r]){
    b.line('iron',f(a,y+.464,d),f(c,y+.464,d),.036,7,.476)
    piece(b,'canopy',(u,v)=>f(mix(a,c,u),mix(y+.301,y+.524,v),d),.934)
    if(first){
      sheet(b,'canopy',f,a,c-3.099,y,y+.304,d,.895)
      sheet(b,'edge',f,c-3.099,c,y,y+.304,d,1.046)
      // Curved edge carrying the small circular emblem.
      piece(b,'reverse',(u,v)=>f(c-.576+.381*u,y-.147*Math.sqrt(Math.max(0,1-(2*u-1)**2))*(1-v),d),.973,12)
    }else{
      b.grid('linen',8,1,(u,v)=>f(mix(a,c,u),mix(y+.304,y,v),d),null,1.037)
    }
  }
}

function dining(b,f,x,v,ground){
  const [u,z]=f.plan(x,v),y=ground(u,z)
  b.post('iron',u,z,.052,y,y+.73,8,.49)
  b.lathe('iron',u,y,z,[[0,.254],[.026,.251],[.038,.167],[.083,.066]],10,.523)
  b.post('wood',u,z,.374,y+.718,y+.763,16,.717)
  b.post('iron',u,z,.384,y+.701,y+.718,16,.587)
  for(const side of [-1,1]){
    const d=v+side*.53
    // Dark woven chairs. The front feet spread under the seat, the
    // rear ones extend up to the slightly bowed edge of the backrest.
    const back=(s,t)=>f(x+mix(-.209,.209,s)*(1+.093*t),y+.431+t*(.391+.032*Math.sin(Math.PI*s)),
      d+side*(.117+.064*t+.109*Math.sin(Math.PI*s)))
    piece(b,'seat',back,2.035,7,3)
    b.rail('iron',Array.from({length:8},(_,i)=>back(i/7,1)),.013,5,.442)
    b.prism('iron',f,x-.196,x+.196,y+.418,y+.464,d-.178,d+.179,.487)
    for(const dir of [-1,1]){
      for(const k of [-1,1]){
        const q=x+dir*.173
        const top=k===side?back(dir>0?1:0,1):f(q,y+.437,d+k*.134)
        b.line('iron',f(q+dir*.031,y,d+k*.222),top,.016,6,.597)
        b.line('brass',f(q+dir*.029,y+.027,d+k*.218),f(q+dir*.029,y+.061,d+k*.211),.019,5,.567)
      }
      b.line('brass',f(x+dir*.193,y+.173,d+side*.184),f(x-dir*.192,y+.392,d+side*.138),.008,5,.473)
    }
  }
}

function heater(b,f,x,d,y){
  const [a,z]=f.plan(x,d)
  b.lathe('iron',a,y,z,[[0,.173],[.061,.184],[.09,.137],[.921,.133],[1.014,.158],[1.05,.137]],8,.471)
  b.post('zinc',a,z,.051,y+1.019,y+2.145,8,.478)
  for(const side of [-1,1])for(const h of [-1,1]){
    b.line('zinc',f(x+side*.109,y+1.044,d+h*.109),f(x+side*.041,y+2.107,d+h*.041),.008,5,.783)
  }
  b.post('zinc',a,z,.174,y+1.01,y+1.049,10,.894)
  b.post('iron',a,z,.204,y+2.089,y+2.137,10,.542)
}

function planter(b,ground){
  // The low, broad pot visible against the shield at Celetná 1.
  const f=walls[2],[x,d]=pot,y=ground(...f.plan(x,d))
  const profile=[[0,.301],[.062,.354],[.244,.392],[.511,.473],[.551,.481],[.563,.417]]
  b.grid('pieces',20,profile.length-1,(u,v,i,j)=>{
    const [h,r]=profile[j]
    return f(x+r*Math.cos(TAU*u),y+h,d+r*.631*Math.sin(TAU*u))
  },(u,v)=>part('vase',u,v),1.683)
  for(const [l,h,r]of [[-.236,.683,.277],[.009,.653,.314],[.242,.625,.226]]){
    const leaf=(u,v)=>{
      const a=TAU*u,c=Math.cos((v-.5)*Math.PI)
      return f(x+l+r*c*Math.cos(a),y+h+.18*Math.sin((v-.5)*Math.PI),d+.244*c*Math.sin(a))
    }
    piece(b,'flowers',leaf,1.663,11,6)
  }
}

function arrows(b,f,ground){
  // The post and six globes are provided by the MHMP light layer.
  // S7 records a second, angled sign behind the upper left arrow.
  const [x,z]=[752.2,-96.07],bottom=ground(x,z)
  const [u,d]=local(f,x,z)
  for(const [angle,height,length,dir]of [[.091,3.609,.536,-1],[-.947,3.102,.514,1]]){
    const point=(s,t,p)=>{
      const q=dir*(.047+s*length),j=Math.cos(angle),k=Math.sin(angle)
      return f(u+q*j-p*k,bottom+height+.219*(t-.5),d+q*k+p*j)
    }
    piece(b,'wc',(s,t)=>point(dir===-1?1-s:s,t,.022),1.138)
    b.face('iron',point(0,0,-.018),point(0,1,-.018),point(1,1,-.018),point(1,0,-.018),.566)
    for(const t of [0,1])b.line('iron',point(0,t,0),point(1,t,0),.017,5,.704)
    for(const s of [0,1])b.line('iron',point(s,0,0),point(s,1,0),.018,5,.709)
  }
}

export function terrace(b,ground){
  const f=faces[0]
  for(const [i,scope]of cloths.entries()){
    const [a,c,l,r,y]=scope
    canopy(b,f,scope,i===0)
    for(const x of [a,c])for(const z of [l+.087,r-.077]){
      const low=ground(...f.plan(x,z))
      b.line('iron',f(x,low,z),f(x,y+.57,z),.033,7)
      b.post('iron',...f.plan(x,z),.099,low,low+.04,9,.491)
    }
  }
  for(const [x,v]of tables)dining(b,f,x,v,ground)
  for(const [x,d]of heaters)heater(b,f,x,d,ground(...f.plan(x,d)))
  const [x,z]=f.plan(...highTable),y=ground(x,z)
  b.post('iron',x,z,.075,y,y+1.015,8,.683)
  b.post('wood',x,z,.414,y+1.015,y+1.066,16,.896)
  b.lathe('linenTop',x,y+1.066,z,[[0,.063],[.145,.091],[.168,.102],[.176,.088],[.156,.074]],10,.829)
  planter(b,ground)
  arrows(b,f,ground)
}

export function terraceObstacle(x,z){
  const [u,d]=local(faces[0],x,z)
  for(const [a,c,l,r]of cloths){
    if((Math.abs(u-a)<.318||Math.abs(u-c)<.318)&&(Math.abs(d-l)<.326||Math.abs(d-r)<.326))return true
  }
  for(const [a,v]of tables)if(Math.abs(u-a)<.672&&Math.abs(d-v)<.974)return true
  for(const [a,v]of heaters)if((u-a)**2+(d-v)**2<.195)return true
  if((u-highTable[0])**2+(d-highTable[1])**2<.484)return true
  const [i,j]=local(walls[2],x,z)
  return ((i-pot[0])/.742)**2+((j-pot[1])/.584)**2<1
}
