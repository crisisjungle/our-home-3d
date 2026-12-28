// Upper square: three separate rectifications of the registered 2023
// IPR mesh. The rear returns and all hoods use the same world projection.
// Profiles and held-out heights are checked in wing_roofs.py.
import {data,profiles,skylights,boxes} from './wing.json'
import {mix,lerp} from '../vitus/mesh.js'
import {shade} from '../roofline/slopes.js'
const {min,max,sqrt,sin,cos,PI,abs,hypot,ceil}=Math
const cloud=shade(0xe2d9c8),white=shade(0xebe4da),puce=shade(0x412220)
const windowFrame=shade(0xe9ddc5),glass=shade(0x231e20),black=shade(0x1f1a1a)
const chalk=shade(0xd3cdc3),zinc=shade(0x666363),lead=shade(0x4d4650)
const tile=shade(0x984927),oldTile=shade(0x90614a),iron=shade(0x403936)
const dark=shade(0x503227),clay=shade(0xae5934),brick=shade(0x823517)
const line=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const map=(north,u,d)=>north?[(.5+36*(u-9.5))/1584,(626.5+36*(d+14.5))/1200]:
  [(.5+36*(u-3))/1584,(16.5+36*(d+15.5))/1200]
function roof(id,f,K){
  const {B,rod}=K
  const north=id==='74524',low=id==='77194'
  const grid=data[id].map(row=>row.map(pt=>pt.map(x=>x*.001)))
  const nz=grid.length-1,nx=grid[0].length-1
  const uv=(x,d)=>map(north,x,d)
  B.grid('wing',nx,nz,(u,t,i,j)=>f(...grid[j][i]),(u,t,p,i,j)=>{
    const [x,y,z]=grid[j][i]
    return uv(x,z)
  },north?1.079:1.064)
  // Front-to-back upper edge of the adjacent slope. The two outer
  // corners remain fixed, so no movement propagates into the street.
  const top=grid[nz]
  if(!north){
    const foot=low?[[10.464,28.31,-12.051],[14.92,28.31,-11.418]]:
      [[37.291,38.09,-14.729],[37.291,38.09,-14.729]]
    const p=(i,t)=>lerp(top[i],lerp(...foot,i/nx),t)
    const point=(a,t,i)=>f(...p(i,t))
    const texture=(a,t,q,i)=>{const [x,y,z]=p(i,t);return uv(x,z)}
    if(low)B.grid('wing',nx,10,point,texture,1.057)
    else for(let i=1;i<=nx;i++){
      const pts=[top[i-1],top[i],foot[0]]
      B.face('wing',...pts.map(q=>f(...q)),null,1.086,pts.map(([x,y,z])=>uv(x,z)))
    }
  }
  // Continuous closures along the retained back pitch and original
  // eaves. Follow each small change of direction in the surveyed line.
  const crest=top.map(([u,y,d])=>f(u,y+.045,d))
  rod(crest,north?.101:.112,north?oldTile:tile,9)
  const span=top.at(-1)[0]-top[0][0]
  const rings=Math.round(span/.426)
  for(let j=1;j<rings;j++){
    const t=j*nx/rings,i=Math.floor(t)
    rod([lerp(crest[i],crest[i+1],t-i-.022),lerp(crest[i],crest[i+1],t-i+.022)],
      north?.109:.127,north?oldTile:clay,7)
  }
  for(const rise of [-.138,-.028]){
    const [a,b]=[grid[0][0],grid[0][nx]]
    rod([a,b].map(([x,y,d])=>f(x,y+rise,d+.025)),rise<-.07?.104:.068,rise<-.07?lead:zinc,8)
  }
  // Exact triangle height for flashings, hatch rims and tails on the
  // non-planar mesh. Never project them to the surrounding streets.
  function at(x,d){
    for(let j=0;j<nz;j++){
      const row=grid[j],back=grid[j+1]
      if(d>max(row[0][2],row[nx][2])+.097||d<min(back[0][2],back[nx][2])-.097)continue
      for(let i=0;i<nx;i++){
        const a=row[i],b=row[i+1],c=back[i+1],s=back[i]
        if(x<min(a[0],s[0])||x>max(b[0],c[0]))continue
        for(const [p,q] of [[b,c],[c,s]]){
          const U=p[0]-a[0],V=p[2]-a[2],R=q[0]-a[0],S=q[2]-a[2]
          const t=1/(U*S-V*R)
          const m=((x-a[0])*S-(d-a[2])*R)*t,n=((d-a[2])*U-(x-a[0])*V)*t
          if(m>=-1e-6&&n>=-1e-6&&m+n<=1.000001)
            return a[1]+m*(p[1]-a[1])+n*(q[1]-a[1])
        }
      }
    }
    throw Error('Roof footprint '+[id,x,d])
  }
  return {at,uv}
}

// Dark timber uprights and narrow cream sashes seen in the 2010 winter
// view. The second view, V112, shows plaster, deep cheeks and curved
// tiles returning on both sides behind the front of the eaves.
function gable(K,f,{at,uv},[x,d,y,width]){
  const {B,beam,rod}=K,h=width*.5,b=h*.633
  const z=d-.214,t=y-.516
  const base=at(x,z)-.072
  // Exposed cheeks stop where the existing plane of the tiles takes over.
  beam(f,x,b*2,base-.33,t,z-1.992,z-.091,cloud)
  beam(f,x,b*2,base,t,z-.155,z-.117,dark)
  beam(f,x,1.015,base-.03,t-.012,z-.097,z-.07,puce)
  beam(f,x,.747,base,t-.07,z-.066,z-.057,glass)
  for(const s of [-1,1]){
    const side=x+s*(b-.051)
    beam(f,side,.153,base,y-.382,z-.215,z+.028,puce)
    beam(f,side,.081,base+.058,t-.082,z+.008,z+.037,dark)
    beam(f,x+s*.353,.051,base+.031,t-.054,z-.069,z-.001,windowFrame)
    // Wide verge boards with a second moulding below the top surface.
    const lip=(p,r)=>f(x+s*p*h,y-p*.575-.046-r,d+.015)
    B.face('stone',lip(0,0),lip(1,0),lip(1,.132),lip(0,.132),puce)
    rod([lip(0,.018),lip(1,.018)],.037,dark)
    // V112 side view shows an open course under the verge. Small
    // interlocking rolls rise towards the ridge; keep the apron darker.
    const roof=(u,v,dr=0)=>f(x+s*h*u,y-.575*u-.015*v*v+dr,d-2.354*v)
    B.grid('stone',4,6,(u,v)=>roof(u,v,-.032),null,dark)
    B.grid('stone',10,1,(v,r)=>roof(1,v,-r*.106),null,puce)
    for(let j=0;j<11;j++){
      const v0=j*.202/2.354
      for(let i=0;i<3;i++){
        const delta=.684+.087*cos(i*1.544+j*1.143+x)
        const p=(a,b,dr=0)=>{
          const rolled=.026*(1+cos(b*2*PI))
          return roof((i+1.05*a)/3,v0+b*.202/2.354,rolled+.018*a+dr)
        }
        const colour=clay.map(k=>k*delta)
        B.grid('stone',1,6,(a,b)=>p(a,b),null,colour)
        B.grid('stone',6,1,(b,r)=>p(1,b,-r*.042),null,brick)
        if(!j)B.grid('stone',2,1,(a,r)=>p(a,0,-r*.061),null,tile)
      }
    }
  }
  beam(f,x,.069,base,t-.039,z-.074,z+.005,windowFrame)
  for(let j=0;j<=4;j++){
    const a=mix(t-.059,base+.062,j/4)
    beam(f,x,.731,j===0?a-.029:a-.014,a+.022,z-.056,z+.009,windowFrame)
  }
  beam(f,x,width*.792,t-.051,t+.096,z-.102,z+.136,puce)
  beam(f,x,.921,t-.091,t-.016,z-.053,z+.059,dark)
  beam(f,x,width*.661,base-.257,base+.059,z-.134,z+.088,puce)
  beam(f,x,width*.666,base+.037,base+.107,z-.081,z+.135,lead)
  B.face('stone',f(x-.695,t+.02,z),f(x+.695,t+.02,z),f(x,y-.046,z),null,puce)
  B.face('stone',f(x-.417,t+.097,z+.032),f(x+.417,t+.097,z+.032),f(x,y-.139,z+.032),null,cloud)
  rod([f(x,y+.007,d+.053),f(x,y-.031,d-2.366)],.074,clay,8)
  for(let i=0;i<6;i++){
    const v=i*.342
    rod([f(x,y-v*.009,d-v),f(x,y-v*.009,d-v-.053)],.082,tile,8)
  }
}
function northLight(K,f,{at,uv},[x,d,y,width]){
  const {B,beam,rod}=K
  const h=width*.5,z=d-.185,t=at(x,z)-.102
  beam(f,x,width-.318,t,y-.089,z-.155,z-.089,black)
  beam(f,x,width-.51,t+.057,y-.161,z-.109,z-.051,shade(0x282527))
  beam(f,x,.047,t+.037,y-.103,z-.058,z-.029,iron)
  beam(f,x,width-.169,t-.193,t+.087,z-.171,z+.138,lead)
  const cap=(u,v,r=0)=>{
    const px=x+(u*2-1)*(h-.087*v)
    const pd=d-3.053*v
    return [px,y+.362*(d-pd)+.037*(1-abs(2*u-1))+r,pd]
  }
  const front=(u,v,r)=>f(...cap(u,v,r))
  B.grid('wing',6,11,(u,v)=>front(u,v),(u,v)=>{
    const [x,,d]=cap(u,v)
    return uv(x,d-.047)
  },.947)
  for(const a of [0,1]){
    B.grid('stone',9,1,(v,r)=>front(a,v,-1.058*(1-v*.76)*r),null,dark)
    rod([front(a,0,-.84),front(a,0,-.021)],.052,dark)
    rod([front(a,0,-.018),front(a,1,-.029)],.036,lead)
    beam(f,x+(a-.5)*(width-.271),.1,t-.059,y-.048,z-.147,z+.119,dark)
  }
  B.grid('stone',8,1,(u,v)=>front(u,0,-.106*v),null,oldTile)
  rod([front(0,0,-.066),front(1,0,-.066)],.049,dark)
}

function curved(K,f,{at,uv},[x,d,y,width]){
  const {B,rod}=K,h=width*.5
  const hood=(a,b,e=0)=>{
    const t=a*2-1,u=x+t*h*(1-.186*b),z=d-2.32*b
    const crown=cos(t*PI*.5)**1.48
    const value=at(u,z)
    const apex=mix(y+.988*b,value,b**3)
    return [u,max(value+.003,apex)*crown+(1-crown)*(value+.002)+e,z]
  }
  const at3=(a,b,e)=>f(...hood(a,b,e))
  B.grid('wing',20,9,(a,b)=>at3(a,b),(a,b)=>{
    const [x,,z]=hood(a,b)
    return uv(x,z-.066)
  },1.031)
  // Dark arched vent set behind the mouth of the curved roof.
  B.grid('stone',24,1,(a,b)=>{
    const [x,y,z]=hood(a,.049)
    return f(x,mix(y,at(x,z)-.058,b),z)
  },null,black)
  rod(line(22,a=>at3(a,0,-.022)),.044,brick,7)
  for(let j=0;j<10;j++){
    const t=(j+.5)/10
    rod([at3(t,0,.002),at3(t,.245,.005)],.047,j%3===1?clay:tile,6)
    rod(line(9,a=>at3(t,a,.003)),.017,tile,5)
  }
}
function hatch(K,f,{at,uv},[x,d,w,h]){
  const {B,rod}=K
  const pt=(s,t,y=.066)=>{
    const a=x+(s-.5)*w,b=d+(t-.5)*h
    return f(a,at(a,b)+y,b)
  }
  B.grid('wing',3,3,(s,t)=>pt(s,t),(s,t)=>uv(x+w*(s-.5)*.804,d+h*(t-.5)*.74),.732)
  for(const a of [0,1]){
    rod([pt(a,0),pt(a,1)],.047,lead)
    rod([pt(0,a),pt(1,a)],.048,zinc)
  }
}
function stack(K,f,[x,d,top,w,h],height=2.651,cap=false){
  const {beam}=K
  const box=(u,z,W,H,y,Y,c)=>beam(f,u,W,y,Y,z-H*.5,z+H*.5,c)
  box(x,d,w-.1,h-.061,top-height,top-.103,white)
  box(x,d,w,h,top-.162,top-.087,chalk)
  box(x,d,w+.017,h+.018,top-.087,top-.049,cloud)
  if(!cap)return
  // Only the two ridge stacks of the palace show pot openings in
  // the orthophoto. V132 shows a short flue on the eastern one.
  if(x<30){
    const [a,b,c]=f(x,top-.09,d)
    K.B.lathe('stone',a,b,c,[[.003,.102],[.338,.107],[.362,.087],[.364,.008]],8,iron)
  }else{
    for(let i=0;i<3;i++){
      const z=d+(i-1)*.421
      const [a,b,c]=f(x,top-.11,z)
      K.B.lathe('stone',a,b,c,[[.006,.175],[.213,.175],[.216,.121]],8,white)
      box(x,z,.206,.194,top-.084,top+.085,black)
    }
    for(const side of [-1,1]){
      const u=x+.86*side
      K.rod([f(u,top-.796,d-.7),f(u,top-.796,d+.924)],.024,iron)
      for(let j=0;j<3;j++){
        const z=d+.804-j*.717
        K.rod([f(u,top-2.089,z),f(u,top-.796,z)],.026,iron)
      }
    }
  }
}
export function wingRoof(K,f,id){
  const s=roof(id,f,K)
  const add=id==='77194'?gable:id==='77121'?curved:northLight
  for(const p of profiles[id])add(K,f,s,p)
  if(id==='77121'){
    for(const q of skylights)hatch(K,f,s,q)
    stack(K,f,[21.303,-8.031,44.115,.963,1.054],12.831,true)
    stack(K,f,[41.19,-7.42,45.574,1.028,1.713],3.482,true)
  }
  if(id==='77194')stack(K,f,[10.919,-7.979,35.336,1.333,1.028],4.184)
  if(id==='74524')for(const b of boxes)stack(K,f,b,3.251)
  return profiles[id].length
}
