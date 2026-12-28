import {frame,mix,lerp} from '../vitus/mesh.js'
import {axes,panel,glass,lead,iron,pipe} from './skin.js'
import survey from './north.json'
import {glazing} from './eastWalls.js'

// Cihelná, opposite the gate. Two storeys can be read above the garden
// wall. The lower part is obscured. Keep the measured plaster there.
const {N1,N3,N5,N7}=axes
const points=survey[77227].point
const paint=[.67,.523,.302],stucco=[.772,.658,.486]
const reveals=[.463,.328,.204],dark=[.057,.041,.033],red=[.352,.122,.046]
const wood=[.802,.736,.642],stone=[.521,.398,.278]
const eaves=[
  ['N1',.361,7.038,-.358,17.04,[[2.796,.924],[6.476,.894]]],
  ['N3',.128,7.377,.412,17.181,[[2.902,1.526],[4.967,.807],[6.309,.782]]],
  ['N5',.241,4.866,-.423,17.09,[[.938,.874],[2.742,.86]]],
  ['N7',.019,N7.w-.226,-.524,16.958,[[.56,.836]]]
]
function box(b,f,x,y,d,r,n,angle){
  b.prism('render',f,x-r,x+r,y,y+.133,d,d+.194,red)
  b.prism('solid',f,x-r-.019,x+r+.018,y+.119,y+.155,d-.003,d+.222,stone)
  for(let i=0;i<n;i++){
    const u=x+r*(2*(i+.4)/n-1)
    const a=angle+i*2.39996
    const tip=f(u,y+.24+.071*Math.cos(a),d+.163)
    b.line('solid',f(u,y+.15,d+.119),tip,.007,4,[.041,.096,.016])
    for(let j=0;j<4;j++){
      const t=a+j*1.571,w=u+.069*Math.sin(t)
      const v=d+.163+.082*Math.cos(t)
      b.face('solid',tip,f(w-.037,y+.226,v),f(w,y+.189,v+.018),f(w+.044,y+.214,v),[.077,.182,.021])
    }
    if((i+Math.floor(angle*5))%4===0)b.line('solid',tip,f(u,y+.292,d+.174),.034,5,[.672,.046,.034])
  }
}
function opening(b,k,u,w,y,h,d,arch,upper,j){
  const f=axes[k],left=u-w/2,right=u+w/2
  const open=arch&&upper,back=d-(open?.816:.163)
  const w0=open?.099:.043
  const archAt=x=>h-(arch?.128*((x-u)/(w*.5))**2:0)
  const top=(i,v,z)=>f(i,archAt(i)+v,z)
  for(const x of [left,right]){
    b.face('render',f(x,y,d),top(x,0,d),top(x,0,back),f(x,y,back),reveals)
  }
  b.prism('render',f,left-.059,right+.059,y-.096,y-.016,d-.084,d+.099,paint)
  b.prism('solid',f,left-.067,right+.066,y-.025,y+.017,back,d+.142,stone)
  if(!arch){
    b.face('render',top(left,0,d),top(right,0,d),top(right,0,back),top(left,0,back),reveals)
    const light=k==='N3'&&upper&&j===1?1:0
    glazing(b,k,{a:left,c:right,y,h,cut:0,u,kind:'light',lit:light},back)
    if(light){
      // Pink blind, distinguishable from the open window to its right.
      b.prism('cloth',f,left+.055,right-.052,y+.118,h-.048,back+.0135,back+.016,[.469,.242,.249])
    }
    return
  }
  const panes=18
  for(let i=0;i<panes;i++){
    const a=mix(left,right,i/panes),c=mix(left,right,(i+1)/panes)
    const rim=(a,n,v)=>f(a,archAt(a)+n,v)
    b.face('render',rim(a,0,d),rim(c,0,d),rim(c,0,back),rim(a,0,back),reveals)
    b.face('render',rim(a,0,d),rim(c,0,d),f(c,h+.014,d),f(a,h+.014,d),stucco)
    b.face('solid',rim(a,-.042,back+.012),rim(c,-.042,back+.012),
      rim(c,0,back+.012),rim(a,0,back+.012),wood)
    b.face(open?'solid':'courtPane',f(a,y,back),f(c,y,back),rim(c,0,back),rim(a,0,back),open?dark:glass)
  }
  if(!open){
    for(let i=1;i<4;i++){
      const x=left+i*w/4
      b.prism('joinery',f,x-.024,x+.024,y,archAt(x),back+.016,back+.061,wood)
    }
    for(let j=1;j<4;j++){
      const v=mix(y,h-.037,j/4)
      b.prism('joinery',f,left,right,v-.022,v+.022,back+.016,back+.056,wood)
    }
  }
  b.prism('joinery',f,u-w0*.5,u+w0*.5,y,h,d-.149,d-.072,wood)
  if(open)box(b,f,u+.163,y+.019,d-.173,.598,21,3.37)
}
function plane(b,[k,a,c,d,z,holes]){
  const f=axes[k]
  const y0=6.74,top=z+.012
  let start=y0
  for(const upper of [false,true]){
    const y=upper?15.182:12.038
    const h=upper?16.469:13.266
    panel(b,k,a,c,start,y,d)
    let u0=a
    for(const [j,[u,w]]of holes.entries()){
      const arch=k==='N3'&&j===0
      const head=arch?h+.098:h
      const l=u-w*.5,r=u+w*.5
      panel(b,k,u0,l,y,h+.166,d)
      panel(b,k,l,r,head+(arch?.014:0),h+.166,d)
      opening(b,k,u,w,y,head,d,arch,upper,j)
      u0=r
    }
    panel(b,k,u0,c,y,h+.166,d)
    start=h+.166
  }
  panel(b,k,a,c,start,top,d)
  for(const [y,t,h,e,col] of [[-.106,.128,.083,.024,paint],[.021,.119,.156,.082,stone],[.125,.047,.238,.117,paint]]){
    b.prism('render',f,a-e,c+e,z+y,z+y+t,d-.017,d+h,col)
  }
}
function returnWall(b,l,r,j){
  const [k,,x,d,h]=l,[q,y,,z,t]=r
  const f=frame(axes[k].plan(x,d),axes[q].plan(y,z))
  const present=j===0
  const slots=present?[9.484,12.492,15.643]:[]
  let start=6.74
  const center=f.w*.513,w=Math.min(.47,f.w*.42)
  for(const v of slots){
    const a=center-w/2,c=a+w
    b.panel('render',f,0,f.w,start,v-.182,0,paint)
    b.panel('render',f,0,a,v-.182,v+.196,0,paint)
    b.panel('render',f,c,f.w,v-.182,v+.196,0,paint)
    b.prism('solid',f,a,c,v-.182,v+.196,-.123,-.08,dark)
    b.prism('solid',f,a-.018,c+.018,v-.201,v-.171,-.128,.067,stone)
    start=v+.196
  }
  b.face('render',f(0,start),f(f.w,start),f(f.w,t+.032),f(0,h+.032),paint)
}
function loft(b){
  const f=N3
  b.prism('render',f,-.068,7.594,17.133,17.606,-.756,.611,paint)
  b.prism('render',f,-.14,7.68,17.337,17.574,.593,.704,reveals)
  b.prism('render',f,-.177,7.733,17.562,17.657,-.971,.829,stucco)
  b.prism('solid',f,-.239,7.772,17.649,17.709,-.919,.893,iron)
  for(let i=0;i<=39;i++){
    const x=.136+i*.182
    const w=i%5===0?.016:.011
    b.prism('solid',f,x-w,x+w,17.695,18.702,.582,.615,iron)
  }
  for(const h of [17.791,18.687])b.prism('solid',f,.105,7.296,h,h+.028,.57,.619,iron)
  for(let i=0;i<8;i++)box(b,f,.614+i*.852,18.545,.584,.39,12,i*1.08)
  // Roof lies behind the top rail. Do not fill the terrace with a
  // printed elevation stretching all the way up to the ridge.
  const [a,c,d,e]=[points[2],points[3],points[40],points[15]]
  const down=p=>[p[0],17.583,p[2]]
  for(const [p,q]of [[a,c],[c,d],[e,a]]){
    b.face('render',p,q,down(q),down(p),paint)
    b.line('solid',p,q,.062,7,iron)
  }
  for(let i=0;i<11;i++){
    const p=lerp(a,c,(i+.3)/11)
    b.prism('joinery',f,i*.696,i*.696+.076,p[1]-.168,p[1]-.011,-.083,.195,reveals)
  }
}
function cover(b,k,d,tri,corners){
  const f=axes[k]
  const [l,r]=corners
  const [p,q]=tri
  const [a,c]=[f(l[0],l[1],d),f(r[0],r[1],d)]
  b.face('render',a,c,q,p,paint)
  b.line('solid',p,q,.056,7,lead)
}
export function gardenFront(b){
  for(const [j,row] of eaves.entries()){
    plane(b,row)
    if(j<3)returnWall(b,row,eaves[j+1],j)
  }
  loft(b)
  const p=points
  const joint=n=>axes[eaves[n][0]](eaves[n][2],eaves[n][4],eaves[n][3])
  const begin=n=>axes[eaves[n][0]](eaves[n][1],eaves[n][4],eaves[n][3])
  for(const [j,a,c]of [[0,43,42],[2,16,14],[3,13,12]]){
    const [k,l,r,d,h]=eaves[j]
    cover(b,k,d,[p[a],p[c]],[[l,h],[r,h]])
  }
  b.face('render',p[14],p[13],begin(3),joint(2),paint)
  for(const [a,c]of [[p[43],begin(0)],[p[12],joint(3)]]){
    b.face('render',a,c,[c[0],6.74,c[2]],[a[0],6.74,a[2]],paint)
  }
  b.face('render',joint(0),begin(1),p[41],p[42],paint)
  b.face('render',joint(1),begin(2),p[16],null,paint)
  pipe(b,N1,1.204,17.352,7.118,-.22,.037)
}
