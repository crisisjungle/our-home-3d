// Short return on the chapel, and the buildings visible across the
// elevated court in E18. Source stations are 35 mm IPR plane samples
// in vitus_castle_ipr.py. Keep the four parcel owners separate.
import {Group} from 'three'
import {masonry,frame,mix} from './mesh.js'
const key='apseCourt'
const uv=(x,y)=>[x/1056,y/908]
const chapel=frame([-621.6,-520],[-614.45,-522.75])
const recess=frame(chapel.b,[-614.70,-523.75])
const cut=(f,x,y,d=0)=>f(.035*x,85-.035*y,d)
const stone=(u,v)=>uv(145+57*u,64+152*v)

export function chapelReturn(b){
  const f=chapel
  // A return only a metre wide is seen edge-on from the street. Both
  // parts of the plain render join at the same surveyed corner.
  b.grid(key,1,2,(u,v)=>recess(recess.w*u,mix(68.86,83.42,v)),stone,.902)
  const panel=(l,r,y,t,deep=0,s=.96)=>{
    if(r<=l||t<=y)return
    const width=(r-l)*.035
    b.grid(key,Math.ceil(width/2.54),2,(u,v)=>cut(f,mix(l,r,u),mix(y,t,v),deep),
      (u,v,p,i,j)=>stone(i%2,j%2),s)
  }
  const cap=(85-83.42)/.035,end=f.w/.035
  const arc=u=>115.4-17.56*Math.sqrt(Math.max(0,1-Math.abs(2*u-1)**1.432))
  const edge=u=>mix(49.9,113.6,u)
  panel(0,49.9,cap,246)
  panel(113.6,end,cap,246)
  b.grid(key,18,1,(u,v)=>cut(f,edge(u),mix(cap,arc(u),v)),stone,.965)
  b.grid(key,18,1,(u,v)=>cut(f,edge(u),mix(arc(u),246,v),-.287),
    (u,v)=>uv(61+56*u,6+mix(arc(u)+3.1,237.5,v)),.839)
  b.grid('joints',18,1,(u,v)=>cut(f,edge(u),arc(u),-.29*v),null,.43)
  for(const x of [49.9,113.6])b.face('joints',cut(f,x,115.4),cut(f,x,246),
    cut(f,x,246,-.29),cut(f,x,115.4,-.29),.62)
  b.face('joints',cut(f,49.9,246),cut(f,113.6,246),cut(f,113.6,242,-.29),cut(f,49.9,242,-.29),.83)
  for(const y of [155.,182.,205.])b.line('lead',cut(f,49.9,y,-.24),cut(f,113.6,y,-.24),.032,5)
  const voids=[[46.8,61.9],[148.4,158.1]]
  let u=0
  for(const [a,c]of voids){
    panel(u,a,246,282)
    panel(a,c,246,250)
    panel(a,c,277,282)
    b.panel('shade',f,.035*a,.035*c,85-277*.035,85-250*.035,-.134)
    for(const i of [a,c])b.face('joints',cut(f,i,250),cut(f,i,277),cut(f,i,277,-.137),cut(f,i,250,-.137),.687)
    u=c
  }
  panel(u,end,246,282)
  panel(0,end,282,(85-68.86)/.035,0,.762)
  // The original 70151 survey roof has the full overhang and dark tiles.
  for(const w of [f,recess]){
    b.prism('joints',w,-.028,w.w+.043,83.192,83.293,-.083,.085,.731)
    b.prism('lead',w,-.031,w.w+.053,83.293,83.431,-.082,.096,.682)
  }
  b.line('lead',f(6.612,83.296,.076),f(6.612,69.785,.076),.048,8,.922)
}

const facade=frame([-626.70,-540.45],[-615.60,-544.10])
const hit=6.212
const ridge=85.89
const spring=80.24
function roofApron(b,f,lo,hi,h) {
  // Use the actual illuminated row of red pantiles, as opposed to the
  // broad brown blur in the base mesh. The lower band casts the shadow.
  const n=Math.ceil((hi-lo)/3.662)
  for(let i=0;i<n;i++){
    const x=u=>mix(lo,hi,(i+u)/n)
    b.grid(key,1,1,(u,v)=>f(x(u),h-.358*v,.054+.445*v),
      (u,v)=>uv(266+116*u,179+13*v),.837)
    b.grid(key,1,1,(u,v)=>f(x(u),h-.358-.121*v,.502),
      (u,v)=>uv(266+116*u,188+5*v),.834)
  }
  b.prism('cream',f,lo,hi,h-.571,h-.466,.024,.496,.627)
  b.prism('cream',f,lo,hi,h-.646,h-.548,.024,.402,.747)
  b.prism('cream',f,lo,hi,h-.764,h-.642,.024,.231,.843)
}
export function terraceGable(b){
  const f=facade
  const a=f(0,spring,.054),c=f(f.w,spring,.056),p=f(hit,ridge,.052)
  for(const [side,u,x]of [[a,0,hit],[c,f.w,hit]]){
    b.face(key,side,p,f(x,spring,.052),null,1,[uv(283,134),uv(369,87),uv(376,148)])
    b.line('metal',side,p,.053,6,1.01)
    b.line('cream',f(u,spring-.518,.125),f(x,ridge-.592,.125),.074,6,.817)
    b.line('cream',f(u,spring-.321,.188),f(x,ridge-.401,.188),.119,6,1.108)
  }
  b.prism('cream',f,hit-.623,hit+.553,81.158,82.935,.025,.139,1.052)
  b.prism('metal',f,hit-.503,hit+.433,81.273,82.781,.101,.154,.864)
  for(let i=0;i<14;i++){
    const y=81.278+i*.107
    b.face('cream',f(hit-.5,y,.201),f(hit+.431,y,.201),f(hit+.431,y+.065,.152),f(hit-.50,y+.065,.152),.69)
  }
  b.grid(key,3,1,(u,v)=>f(f.w*u,mix(77.992,spring,v),.05),
    (u,v,p,i)=>uv(266+61*(i%2),241-35*v),1.096)
  roofApron(b,f,-.09,f.w+.12,80.873)

  const lower=frame([-629.35,-535.5],[-614.3,-540.3])
  const turn=frame(lower.b,[-615.6,-544.10])
  for(const [g,x,y,dt]of [[lower,12.486,74.331,1],[turn,3.416,74.548,.912]]){
    const w=g===lower?.558:.417
    const wall=(l,r)=>b.grid(key,Math.ceil((r-l)/2),2,
      (u,v)=>g(mix(l,r,u),mix(68.66,75.87,v),.042),
      (u,v,p,i,j)=>uv(514+23*(i%2),618+89*(j%2)),g===lower?.317:.756)
    wall(0,x-w)
    wall(x+w,g.w)
    const sx=u=>x-w*Math.cos(Math.PI*u)
    const arch=u=>y+w*Math.sin(Math.PI*u)*dt
    b.grid(key,12,1,(u,v)=>g(sx(u),mix(arch(u),75.87,v),.042),
      (u,v)=>uv(513+22*u,616+71*v),.743)
    const foot=g===lower?70.472:72.254
    b.grid(key,12,1,(u,v)=>g(sx(u),mix(arch(u),foot,v),.053),
      (u,v)=>uv(355-13*Math.cos(u*Math.PI),644+76*v),.79)
    if(g===turn)b.grid(key,1,1,(u,v)=>g(mix(x-w,x+w,u),mix(68.66,foot,v),.042),
      (u,v)=>uv(516+21*u,622+86*v),.834)
    b.rail('cream',Array.from({length:13},(_,i)=>g(sx(i/12),arch(i/12),.089)),.054,6,.781)
    for(const p of [x-w,x+w])b.line('cream',g(p,y,.089),g(p,foot,.089),.056,5,.729)
    if(g===lower)b.prism('cream',g,x-w,x+w,72.942,73.125,.063,.111,.577)
    roofApron(b,g,-.12,g.w+.17,76.421)
    if(g===lower){
      const u=10.642
      b.line('metal',g(u,70.59,.139),g(u,75.717,.139),.058,8,.801)
      b.line('metal',g(u,75.717,.139),g(u,76.072,.505),.061,8,.801)
    }
  }
}

function house(b){
  const f=frame([-610.75,-543.15],[-605.70,-530.20])
  b.grid(key,4,3,(u,v)=>f(f.w*u,mix(70.213,80.24,v),.041),
    (u,v)=>uv(614+346*u,332-236*v),.968)
  b.prism('cream',f,-.071,f.w+.08,80.053,80.219,.036,.153,.761)
  b.line('metal',f(.318,80.234,.075),f(.318,70.226,.075),.051,7,.881)
  for(const px of [126.,227.])for(const py of [134.5,264.5]){
    const x=f.w*(px-18)/346,h=70.213+(326-py)*10.027/236
    const half=py>200?.861:.744
    b.prism('cream',f,x-.611,x+.593,h-half-.061,h-half,.035,.151,.814)
    for(const dx of [-.455,.456])b.prism('cream',f,x+dx-.029,x+dx+.032,h-half,h+half,.039,.077,.835)
    b.prism('cream',f,x-.064,x+.01,h-half,h+half,.039,.072,.728)
  }
}
function rear(b){
  const f=frame([-615.60,-544.1],[-605.55,-547.4])
  b.grid(key,3,2,(u,v)=>f(f.w*u,mix(70.265,80.239,v),.062),
    (u,v)=>uv(599+282*u,808-281*v),.972)
  for(const [x,w]of [[2.519,1.132],[7.139,1.103]]){
    const top=76.97
    b.rail('cream',Array.from({length:17},(_,i)=>f(x-w*Math.cos(i*Math.PI/16),top+w*Math.sin(i*Math.PI/16),.134)),.079,6,.91)
  }
  roofApron(b,f,-.119,f.w+.106,80.868)
}
export function easternCourt(parent,maps,make,header,state,query){
  const materials={
    [key]:make('CourtWall',maps.apseCourt,0xffffff,true),
    cream:make('CourtStone',null,0xd4c4ac,true),
    metal:make('CourtMetal',null,0x525454,true),
  }
  const entries=[]
  for(const [id,build]of [['69290',house],['69980',rear]]){
    const owner=header.features.findIndex(f=>f[0]===id)
    if(owner<0)continue
    const group=new Group()
    group.name='Praha · Jiřská · '+id
    const b=masonry(group,materials)
    build(b)
    b.finish()
    for(const mesh of group.children){
      mesh.castShadow=mesh.receiveShadow=true
      mesh.userData.municipalId=id
    }
    entries.push([owner,group])
    parent.add(group)
  }
  return ()=>{
    for(const [owner,g]of entries)g.visible=!query.suppressed?.[owner]||state.original.value
  }
}
