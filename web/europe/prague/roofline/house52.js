// The last red pitch in L20 belongs to 52/6, not to no. 50/10.
// The five 2009 triangles are bounded by the original gutters, firewall
// and front edge. 2023 sections place the bend at the raised panel.
// The final crest heights are a compromise with L20. See eaves52.py.
import {frame,lerp,mix} from '../vitus/mesh.js'
import {shade} from './slopes.js'
import {july,mv,local,spine,zinc,tarnish,slate} from './apron.js'
const f=frame([-361.85,-92.40],[-361.25,-108.7])
const ridge=[[0,0,20.09],[1.43,-.115,20.107],[4.46,.173,20.122],
  [7.48,.428,20.127],[8.31,.393,20.054],[10.973,.368,19.963],[13.53,.207,19.954],[f.w,.112,19.942]]
const gable=shade(0x8a4834),ochre=shade(0xb36443),iron=shade(0x38312e)
const brass=shade(0xa89d82),rib=shade(0x60473b),red=shade(0xbf6446)
const west=[[-364.6,17.90,-93.05],[-363.6,17.90,-108.75]]
const east=[[-358.85,17.86,-91.55],[-358.65,17.86,-105.90],[-358.8,17.90,-108.6]]

function along(row,u){
  let j=1
  while(j+1<row.length&&u>row[j][0])j++
  const a=row[j-1],b=row[j]
  return lerp(a,b,(u-a[0])/(b[0]-a[0]))
}
function clear(meshes,owner){
  const m=meshes.roofs
  let n=0
  for(let i=0;i<m.owners.length;i++){
    if(m.owners[i]!==owner)continue
    const high=[0,1,2].map(j=>m.position[m.indices[i*3+j]*3+1])
    if(Math.min(...high)<17.7)continue
    m.superseded??=new Uint8Array(m.owners.length)
    m.retired??=new Uint8Array(m.owners.length)
    m.superseded[i]=1
    m.retired[i]=1
    n++
  }
  if(n!==5)throw Error('Check the gutter line of 52/6: '+n)
  return n
}

function membrane(b,row,dir){
  const edge=row.map(q=>local(f,q))
  const c=edge[0][0],r=edge.at(-1)[0]
  function point(u,s){
    const [,d,h]=along(ridge,u)
    const [x,v,k]=along(edge,mix(c,r,u/f.w))
    return f(mix(u,x,s),mix(h-.035,k,s)-.087*s*(1-s),mix(d,v,s))
  }
  function contact(u,d){
    const pos=along(ridge,u)[1]
    const x=mix(c,r,u/f.w)
    const edgeD=along(edge,x)[1]
    const s=(d-pos)/(edgeD-pos)
    const q=point(u,s)
    const k=local(f,q)[0]-u
    return point(u-k,s)[1]
  }
  const cuts=[...ridge.map(q=>q[0]),...edge.slice(1,-1).map(q=>f.w*(q[0]-c)/(r-c))].sort((x,y)=>x-y)
  for(let j=1;j<cuts.length;j++){
    const a=cuts[j-1],k=cuts[j]
    const l=s=>mix(a,k,dir===1?1-s:s)
    b.grid('fore',Math.ceil((k-a)*1.2),5,(s,t)=>point(l(s),t),(s,t,p)=>{
      const [x,d]=local(f,p)
      const [,v,h]=along(ridge,l(s))
      const slope=(Math.abs(d-v)+h-.035-p[1])*Math.SQRT1_2
      return [-160+(x-13.659)/1.296,(slope-.324)/.69]
    },dir>0?1.217:.693)
  }
  b.rail('trim',row,.046,7,tarnish)
  return contact
}
function rear(b){
  // The black end edging, the face below it and the return visible at
  // the right edge of the broad-angle photograph.
  const cap=f(f.w,19.942,.112)
  const old=f(f.w,19.71,0)
  for(const [sign,a] of [[1,east.at(-1)],[-1,west.at(-1)]]){
    b.face('trim',cap,a,old,null,gable)
    const p=(t,s)=>mv(lerp(cap,a,t),mix(-.07,.141,s))
    b.grid('trim',1,1,p,null,rib)
    const out=p(1,1),inset=mv(cap,.141)
    b.line('trim',inset,out,.024,5,tarnish)
    b.rail('trim',[mv(a,-.08),a,out],.019,5,iron)
    b.face('trim',mv(old,-.06),mv(a,-.04),f(f.w,17.895,.09*sign),null,gable)
  }
}

function canary(b,under){
  const origin=[-362.872,-108.386],angle=.099
  const at=frame(origin,[origin[0]+Math.sin(angle),origin[1]-Math.cos(angle)])
  const corners=[[-.439,-.47],[.439,-.47],[.439,.47],[-.439,.47]]
  function base(a,d){
    const [u,v]=local(f,at(a,0,d))
    return Math.max(17.785,under(u,v)-.11)
  }
  const lift=(s,j,i)=>{
    const a=lerp(corners[i],corners[(i+1)%4],s)
    const d=j<2?1:.616
    return at(a[0]*d,j?[0,22.534,23.034][j]:base(...a),a[1]*d)
  }
  for(let i=0;i<4;i++){
    const x=i===3?1719:1787,w=19
    const ground=(s,t)=>lerp(lift(s,0,i),lift(s,1,i),t)
    b.grid('fore',3,4,ground,(s,t)=>july(x+s*w,2544+188*(1-t)),i===2?1.046:.999)
    b.grid('fore',2,1,(s,t)=>lift(s,1+t,i),
      (s,t)=>july(mix(x+s*w,1742+30*s,t),2491-29*t),1.219)
    b.grid('trim',3,1,(s,t)=>{
      const [a,d]=lerp(corners[i],corners[(i+1)%4],s)
      const z=1+.276*t
      return at(z*a,base(z*a,z*d)+mix(.316,.105,t),z*d)
    },null,tarnish)
  }
  b.prism('trim',at,-.259,.259,23.021,23.061,-.291,.291,iron)
  for(const t of [-.21,.21]){
    b.line('trim',at(-.213,23.048,t),at(-.213,23.283,t),.019,5,tarnish)
    b.line('trim',at(.213,23.048,t),at(.213,23.283,t),.019,5,tarnish)
  }
  for(const s of [-1,1]){
    const apex=d=>at(0,23.479,d)
    b.face('trim',apex(-.365),at(.393*s,23.257,-.365),at(.393*s,23.257,.365),apex(.365),s===1?slate:zinc)
    b.line('trim',at(.393*s,23.257,-.365),at(.393*s,23.257,.365),.017,6,iron)
  }
  const wire=(a,h,d,x,y,t,r=.01,m=brass)=>b.line('trim',at(a,h,d),at(x,y,t),r,5,m)
  wire(-.008,19.59,.494,-.008,21.79,.494,.016,zinc)
  wire(-.463,21.353,.532,.105,21.353,.532,.016,tarnish)
  for(const a of [-.414,-.318,-.194,-.068,.05])wire(a,21.253,.499,a,21.394,.563,.009,zinc)
  for(const y of [20.09,20.687]){
    wire(-.008,y,.433,-.008,y,.598)
    wire(-.008,y,.598,-.182,y,.598)
  }
  // The dish is on the same bracket just to the left of the yellow shaft.
  wire(-.311,19.788,.353,-.796,19.788,.434,.027)
  const dish=(s,t)=>{
    const a=2*Math.PI*s,l=.016+.324*t
    return at(-.824+.129*l*Math.cos(a)-.073*t*t,19.89+l*Math.sin(a),.432+.94*l*Math.cos(a))
  }
  b.grid('trim',18,3,dish,null,shade(0xf3f1dc))
  b.rail('trim',Array.from({length:19},(_,i)=>dish(i/18,1)),.01,4,zinc)
  wire(-.867,19.69,.491,-1.214,19.631,.634,.012)
  wire(-1.214,19.63,.634,-1.168,19.681,.634,.027,slate)
}

function hatch(b,under,u,d,a,c,large=false){
  const at=(s,t,lift=0)=>{
    const x=u+a*(s-.5),v=d+c*(t-.5)
    const h=large?mix(19.146,20.204,t)+.037*s:under(x,v)+.096
    return f(x,h+lift,v)
  }
  const box=[[0,0],[1,0],[1,1],[0,1]]
  box.forEach((p,i)=>{
    const q=box[(i+1)%4]
    const face=(s,t)=>{
      const [l,r]=lerp(p,q,s),A=at(l,r)
      const [x,v]=local(f,A)
      return t?A:f(x,Math.min(A[1]-.029,under(x,v)-.046),v)
    }
    b.grid('trim',5,1,face,null,i===2&&large?gabledRed:iron)
    b.line('trim',at(...p),at(...q),large?.039:.021,5,large?rib:slate)
  })
  b.grid('trim',4,3,(s,t)=>at(s,t),null,large?shade(0x3e4751):shade(0x677486))
  if(large){
    b.line('trim',at(.5,0,.019),at(.5,1,.019),.024,5,tarnish)
    b.line('trim',at(0,1,.041),at(1,1,.041),.046,5,brass)
  }
}
const gabledRed=shade(0x672929)

export function house52(b,meshes,owner){
  const old=clear(meshes,owner)
  const left=membrane(b,west,-1),right=membrane(b,east,1)
  const roll=([x,d,h])=>f(x,h,d)
  spine(b,ridge.slice(0,5).map(roll),.071,.357)
  spine(b,ridge.slice(5).map(roll),.073,.358)
  rear(b)
  canary(b,left)
  hatch(b,left,9.67,-.276,2.598,1.268,true)
  for(const [h,u,d,a,c] of [[left,12.39,-.697,.588,.438],[right,4.393,1.168,.547,.477],[right,2.824,1.126,.467,.381]])
    hatch(b,h,u,d,a,c)
  // L20, two staggered lines of hooks and a row of raised tile ends.
  const toe=(u,s,r)=>f(u,19.966-.009*(u-11.4)-.727*s+r,.329-.047*(u-11.4)+.687*s)
  for(const [u,s] of [[11.982,.805],[13.47,.819],[15.024,.819],[12.788,1.488],[14.268,1.498],[15.756,1.507]]){
    const a=toe(u,s,0),x=local(f,a)
    a[1]=right(...x)+.009
    b.line('trim',a,mv(a,.089),.022,5,iron)
    b.line('trim',mv(a,.089),mv(lerp(a,toe(u,s-.122,.024),.47),.054),.014,4,iron)
  }
  for(const u of [12.534,13.284,14.016,14.796,15.522]){
    const raised=(s,t)=>{
      const p=toe(u+(s-.5)*.172,1.113+.125*(t-.5),0)
      const [x,v]=local(f,p)
      return f(x,right(x,v)+.011+.055*Math.sin(Math.PI*s),v)
    }
    b.grid('trim',6,1,raised,null,red)
    b.grid('trim',6,1,(s,t)=>mv(raised(s,1),-.06*t),null,ochre)
  }
  return {old,windows:4,chimney:1,hooks:6,tiles:5}
}
