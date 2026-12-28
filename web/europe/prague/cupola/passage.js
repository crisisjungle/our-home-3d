// Q24. Passage below the heraldic relief on the east front.
// Surveyed front, splayed jambs, barrel, separate rear grille.
// The camera determines texture projection only on the corresponding
// cut surfaces. Nothing is rendered at its near plane.
import * as T from 'three'
import {mix,lerp} from '../vitus/mesh.js'
import {shade} from '../roofline/slopes.js'
import views from '../../../../scripts/europe/prague/cupola/professed.json'
import seal from './seal.bin'

const {PI,sqrt,cos,sin,abs,max,min}=Math
const stone=shade(0x8b8181), recess=shade(0x493b34), brass=shade(0xd9a13b)
const iron=shade(0x241e1c),steel=shade(0x252524),dark=shade(0x1c1918)
const chalk=shade(0xd9cbc0),ivy=shade(0x355131)
const rim=1.337,S=15.731,A=.992
const gateRise=1.041,gateY=16.011,gateHalf=1.374
const arch=(t,r=0)=>[-(rim+r)*cos(PI*t),S+(A+r)*sin(PI*t)]
function survey(K,f){
  const q=views.find(x=>x.key==='prof24')
  const c=new T.PerspectiveCamera(q.fov,.75,.15,4930)
  c.position.fromArray(q.eye);c.up.fromArray(q.up);c.lookAt(...q.target)
  c.setViewOffset(960,1280,q.hShift*480,q.shift*640,960,1280)
  c.updateMatrixWorld()
  const M=new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
  const v=new T.Vector3()
  const UV=p=>{
    v.fromArray(p).applyMatrix4(M)
    const x=min(1,max(0,(480*(1+v.x)-68)/856))
    const y=min(1,max(0,(640*(1-v.y)-152)/888))
    return K.uv('q24gate',x,y)
  }
  const grid=(w,h,g,tone=1)=>K.B.grid('photo',w,h,g,(u,v,p)=>UV(p),tone)
  const front=(a,b,lo,hi,d=.24,tone=1)=>grid(4,7,(u,v)=>f(mix(a,b,u),mix(lo,hi,v),d),tone)
  return {UV,grid,front}
}
function achievement(K,P,f){
  const {B}=K
  const data=new DataView(seal.buffer,seal.byteOffset,seal.byteLength)
  const n=data.getUint32(0,true),faces=data.getUint32(4,true),edge=data.getUint32(8,true)
  if(12+6*(n+faces)+4*edge!==seal.length)throw Error('Incomplete Q24 crest')
  const a=[],b=[],tex=[]
  for(let j=0;j<n;j++){
    const p=k=>data.getInt16(12+6*j+2*k,true)/10000
    a.push(f(p(0),18+p(1),p(2)))
    b.push(f(p(0),18+p(1),.222))
    tex.push(P.UV(a[j]))
  }
  let offset=12+6*n
  const take=()=>data.getUint16((offset+=2)-2,true)
  for(let i=0;i<faces;i++){
    const u=take(),v=take(),w=take()
    B.face('photo',a[u],a[v],a[w],null,1.098,[tex[u],tex[v],tex[w]])
    B.face('stone',b[v],b[u],b[w],null,stone)
  }
  for(let i=0;i<edge;i++){
    const u=take(),v=take()
    B.face('stone',a[u],b[u],b[v],a[v],stone)
  }
  return faces
}
function portal(K,P,f,level){
  const {B,patch,block,bevel,line,pipe}=K
  // Thin outer returns to the white stucco and the floor below each base.
  for(const side of [-1,1]){
    const m=(u,y,d=0)=>f(side*u,y,d)
    patch('chalk',m,2.281,3.275,12.233,18.475,0,[1.24,1.182,1.147])
    patch('heel',m,2.294,3.275,12.233,14.387,.011,[.787,.697,.62])
    patch('reveal',m,1.691,2.421,12.31,17.34,.194,.923)
    P.grid(5,8,(u,v)=>m(mix(rim,1.753,u),mix(13.899,S,v),.214),1.015)
    patch('reveal',m,rim,1.753,12.44,13.908,.216,.81)
    P.grid(5,6,(u,v)=>m(mix(rim-.006,2.421,u),mix(S,17.175,v),.209))
    block(m,rim-.016,1.751,15.488,15.774,.166,.263,stone)
    P.grid(3,1,(u,v)=>m(mix(rim-.01,1.75,u),mix(15.491,15.773,v),.265))
    block(m,1.72,1.772,15.748,17.251,.201,.259,stone)
    P.grid(2,3,(u,v)=>m(1.717+u*.056,15.74+1.511*v,.262))
    // Vertical astragals framing the inner reveals.
    for(const [u,r]of [[1.497,.019],[1.716,.023]]){
      line(m(u,12.86,.226),m(u,15.44,.226),r,stone)
    }
    // Paired pilasters return behind the round columns.
    block(m,2.075,2.495,12.476,17.127,-.025,.367,stone)
    patch('bead',m,2.068,2.417,13.526,17.011,.369,1.049)
    const c=2.547
    block(m,2.121,3.017,12.355,13.574,.094,1.193,stone)
    patch('lower',m,2.134,3.008,12.651,13.57,1.196,.766)
    bevel(m,2.143,2.961,[[13.412,1.18],[13.529,1.24,.047],[13.611,1.24,.051],[13.714,1.071]],stone,.249)
    patch('baseCourse',m,2.112,3.02,13.465,13.615,1.242,.894)
    for(const y of [13.047,13.457])line(m(2.127,y,1.197),m(3.01,y,1.197),.0061,shade(0x504942))
    for(const edge of [2.119,3.019]){
      B.grid('photo',2,4,(u,v)=>m(edge,12.664+.853*v,.082+1.11*u),
        (u,v)=>K.uv('lower',u,1-v),.645)
    }
    function mold(profile,text){
      B.grid('photo',28,profile.length-1,(u,v,i,j)=>{
        const [h,r]=profile[j],a=-PI*2*u
        return m(c+r*cos(a),h,.865+r*sin(a))
      },(u,v,p,i,j)=>{
        const a=2*PI*u
        return K.uv(text,.5+.473*cos(a)*side,1-v)
      },(u,v,p,i,j)=>(.662+.213*sin(-2*PI*u))*
        (text==='bead'?1.:j>0&&profile[j][1]<profile[j-1][1]?1.25:.764))
    }
    mold([[13.509,.37],[13.582,.349],[13.664,.328],[13.694,.347],[13.735,.346],[13.77,.287],[13.791,.307],
      [13.84,.267],[13.883,.272],[13.92,.221]],'baseCourse')
    mold([[13.887,.213],[14.085,.209],[14.909,.201],[15.821,.191],[16.903,.174]],'bead')
    mold([[16.89,.176],[16.944,.198],[16.977,.193],[17.,.236],[17.064,.236],
      [17.119,.255],[17.172,.257],[17.254,.315],[17.316,.303],[17.371,.333]],'volute')
    block(m,2.174,2.929,17.341,17.513,.261,1.149,stone)
    P.grid(8,5,(u,v)=>m(2.177+.742*u,17.35+.28*v,1.151),.868)
    for(const s of [-1,1]){
      const at=c+s*.287
      pipe(Array.from({length:29},(_,i)=>{
        const theta=PI*3.68*i/28,r=.123*(1-i/31)
        return m(at+s*cos(theta)*r,17.144+sin(theta)*r,1.182)
      }),.019,stone)
    }
    P.grid(9,6,(u,v)=>m(2.163+u*.783,17.029+.284*v,1.164-.081*Math.pow(2*u-1,2)))
    // The urns on the cranked returns are separate from the coat of arms.
    const urn=[[18.289,.209],[18.331,.25],[18.374,.20],[18.42,.115],
     [18.469,.159],[18.515,.183],[18.534,.153],[18.581,.212],[18.75,.247],
     [18.862,.257],[18.919,.293],[18.94,.26],[19.069,.24],
     [19.158,.2],[19.202,.12],[19.245,.037],[19.307,.064],[19.39,.012]]
    P.grid(24,urn.length-1,(u,v,i,j)=>{
      const [h,r]=urn[j],a=PI*2*u
      return m(c+r*cos(a),h,.915+r*sin(a))
    },(u,v)=>.947+.174*sin(2*PI*u))
    for(const s of [-1,1]){
      pipe([m(c+s*.188,18.985,1.076),m(c+s*.271,18.931,1.095),
        m(c+s*.29,18.821,1.08),m(c+s*.233,18.83,1.07)],.034,steel)
    }
  }
  P.grid(36,5,(u,v)=>{
    const [x,y]=arch(u)
    return f(x,mix(y,17.256,v),.203)
  })
  P.grid(36,1,(u,v)=>{
    const [x,y]=arch(u,.149*v)
    return f(x,y,.248)
  })
  for(const r of [0,.123,.158]){
    pipe(Array.from({length:37},(_,j)=>f(...arch(j/36,r),.256)),r===0?.018:.012,stone)
  }
  // The IHS keystone has a trapezoidal outline and a slight batter.
  P.grid(6,4,(u,v)=>f((u-.5)*(.381+.213*v),16.728+.461*v,.342-.041*v),1.06)
  for(const s of [-1,1])B.face('stone',
    f(s*.19,16.727,.342),f(s*.19,16.727,.203),f(s*.3,17.192,.203),f(s*.3,17.192,.302),stone)
  // Profile runs around two short diagonal returns and a projecting
  // square cornice over each shaft. Keep the normal mitered at changes.
  const plan=[[-3.378,.622],[-2.415,1.298],[-2.088,.925],[-1.887,.844],[-1.774,.549],
    [1.774,.549],[1.887,.844],[2.088,.925],[2.415,1.298],[3.378,.622]]
  const edges=[[17.134,-.316],[17.238,-.288],[17.287,-.219],[17.334,-.241],
    [17.361,-.163],[17.405,-.163],[17.443,-.212],[17.715,-.179],
    [17.807,-.103],[17.858,-.131],[17.977,-.044],[18.051,-.009],[18.112,.012],
    [18.169,.052],[18.202,.081],[18.237,.081],[18.278,-.446]]
  for(let i=1;i<plan.length;i++){
    const a=plan[i-1],b=plan[i]
    P.grid(i===5?8:2,edges.length-1,(u,v,p,j)=>{
      const [raw,d]=lerp(a,b,u),[y,t]=edges[j]
      const amount=max(0,(abs(raw)-2.67)/.708)
      const taper=amount*min(1,max(0,(17.815-y)/.595))
      const x=raw-(raw<0?-1:1)*.509*taper
      return f(x,y+.063*max(0,abs(x)-1.92)+.222*taper,d+t-.035*taper)
    })
  }
  patch('chalk',f,-3.281,3.28,17.204,18.496,.006,[1.24,1.182,1.147])
  return achievement(K,P,f)
}

function grille(K,f,d,level){
  const {B,block,patch,pipe}=K
  const bottom=level(d),half=gateHalf
  const top=u=>gateY+gateRise*sqrt(max(0,1-(u/half)**2))
  // Measured dark centre-lines, Q24 in the 1920-wide original. The
  // intermediate bars only cross alternate pairs of horizontal rails.
  const v=[10,29,50,71,92,113,135,157,180,203,225,248,271,293,316,339,359,382,406,428,452]
  const py=v.map(x=>mix(gateY+gateRise,bottom,(x-v[0])/442))
  const svg=(x,h,y,r=.009)=>{
    if(y-h>.009)block(f,x-r,x+r,h,y,d-.022,d+.009,iron)
  }
  let slats=0
  for(let i=-9;i<=9;i++){
    const u=half*i/9
    svg(u,bottom,top(u),i===0||abs(i)===9?.017:.0097)
    if(i===9)continue
    const x=u+half/18
    for(let j=0;j<py.length-1;j++){
      if(j%4!==2&&j%4!==3)continue
      const edge=min(top(x),py[j])
      svg(x,py[j+1],edge,.0071)
      if(edge>py[j+1])slats++
    }
  }
  for(const y of py.slice(1)){
    const x=y<=gateY?half:half*sqrt(max(0,1-((y-gateY)/gateRise)**2))
    block(f,-x,x,y-.009,y+.01,d-.018,d+.018,iron)
  }
  for(const x of [-.022,.021])block(f,x-.009,x+.009,bottom,top(x),d+.003,d+.032,steel)
  pipe(Array.from({length:39},(_,j)=>{
    const t=PI*j/38
    return f(half*cos(t),gateY+gateRise*sin(t),d+.014)
  }),.029,iron,8)
  block(f,-.331,-.12,bottom+1.086,bottom+1.252,d-.028,d+.039,steel)
  patch('rearSign',f,-.33,-.126,bottom+1.095,bottom+1.247,d+.04,1.128)
  block(f,-.067,.067,bottom+1.17,bottom+1.248,d-.024,d+.078,iron)
  pipe([f(-.034,bottom+1.201,d+.058),f(-.034,bottom+1.201,d+.144),
        f(-.214,bottom+1.204,d+.149)],.018,steel)
  return slats
}
function tunnel(K,f,end,level){
  const {B,patch,block,pipe,line}=K
  const shell=(d,t,rad=0)=>{
    const w=1.378+.173*sin(PI*t)
    const u=mix(gateHalf,w,t)
    const y=mix(gateY,S,t)
    const r=mix(gateRise,A,t)
    return [u+rad,y,r+rad]
  }
  // Interior jambs widen immediately behind the pair of bearing walls.
  const intervals=[
    [0,1.374,gateY,gateRise],[.071,1.41,16.013,1.068],
    [.133,1.512,15.981,1.082],[.812,1.509,15.828,1.115],
    [.852,1.414,15.773,1.012],[.887,1.376,15.736,.991],
    [1,rim,S,A]]
  const sec=intervals.map(([t,w,h,r])=>[mix(end,.216,t),w,h,r])
  function vault(seg,u,dr=0){
    const [d,w,h,r]=seg
    return f(-(w+dr)*cos(PI*u),h+(r+dr)*sin(PI*u),d)
  }
  for(let j=1;j<sec.length;j++){
    const a=sec[j-1],b=sec[j]
    B.grid('photo',28,6,(u,v)=>vault(lerp(a,b,v),u),(u,v)=>K.uv('vault',u,v),
      (u,v)=>.069+.019*sin(PI*u)+.011*cos(mix(a[0],b[0],v)*2.16))
    for(const s of [-1,1]){
      B.grid('photo',3,3,(u,v)=>{
        const [d,w,h]=lerp(a,b,u)
        return f(w*s,mix(level(d)-.101,h,v),d)
      },(u,v)=>K.uv('reveal',u,1.-v),
      (u,v)=>.031+.023*v+.046*sin(u*PI))
      const h=(k,t)=>f(s*(k[1]-.018),k[2]-t,k[0])
      line(h(a,.064),h(b,.064),.0332,recess,6)
    }
  }
  for(const d of [-8.943,-6.416,-3.765]){
    const t=(d-sec[2][0])/(sec[3][0]-sec[2][0])
    const at=lerp(sec[2],sec[3],t)
    const span=Array.from({length:29},(_,j)=>vault(at,j/28,-.029))
    pipe(span,.067,shade(0x241f20),7)
    for(const s of [-1,1]){
      const x=s*at[1]
      block(f,x-.048,x+.048,level(d),at[2],d-.063,d+.069,shade(0x352c28))
    }
  }
  // Return to the surveyed courtyard behind the grille. The rear
  // projection uses the light wall sampled *between* the Q24 bars.
  const back=-17.316,lo=13.571
  patch('court',f,-1.82,1.784,lo,17.947,back,1.056)
  for(const s of [-1,1]){
    B.face('stone',f(s*1.374,lo,end),f(s*1.374,gateY,end),
      f(s*1.798,17.982,back-.029),f(s*1.798,lo,back-.029),stone)
  }
  B.grid('stone',24,1,(u,v)=>lerp(vault(sec[0],u),f(mix(-1.812,1.777,u),17.94,back-.032),v),null,stone)
  B.face('stone',f(-1.384,13.592,end),f(1.384,13.592,end),
    f(1.824,lo,back-.027),f(-1.867,lo,back-.027),stone)
  const n=7
  for(let i=0;i<n;i++){
    B.grid('photo',6,4,(u,v)=>{
      const d=mix(.063,end-.134,(v+i)/n)
      return f(mix(-1.563,1.563,u),level(d),d)
    },(u,v)=>K.uv('q24tile',i%2?1-u:u,i%2?1-v:v),
       (u,v)=>.297+.913*Math.pow(sin(u*PI),1.36)+.219*Math.cos((i+v)*.79))
  }
  // Two opposed wall-mounted directories, one behind each opening.
  for(const s of [-1,1]){
    const go=(a,b,y0,y1,d0,d1,col)=>block(f,min(s*a,s*b),max(s*a,s*b),y0,y1,d0,d1,col)
    for(const d of (s===-1?[-2.83]:[-2.83,-5.754])){
      const y=level(d)+1.868
      go(1.404,1.52,y-.192,y+.192,d-.101,d+.104,steel)
      // The yellow sconce in Q24 has a round amber shade.
      const m=(a,h,r)=>f(s*(1.416+r*cos(a)),y+h,d+r*sin(a))
      const bands=[[-.177,.049],[-.167,.097],[-.152,.099],[.127,.099],[.14,.094],[.149,.077]]
      B.grid('glowing',16,bands.length-1,(u,v,i,j)=>m(PI*u*2,...bands[j]),
        (u,v)=>K.uv('q24lantern',.5+cos(2*PI*u)*.48,.971-.949*v),
        (u,v)=>[1.27,.901,.704].map(w=>w*(.856+.255*sin(v*PI))))
      for(const h of [-.174,.147]){
        B.grid('stone',16,1,(u,v)=>m(PI*u*2,h,v*.101),null,brass)
        pipe(Array.from({length:17},(_,i)=>m(PI*i/8,h,.1)),.006,steel)
      }
    }
    const d=-.511,x=s*1.124
    block(f,x-.078,x+.078,13.318,15.185,d-.026,d+.022,dark)
    patch(s<0?'q24left':'q24right',f,x-.076,x+.076,13.355,15.181,d+.026,1.096)
  }
  patch('tablet',f,1.497,1.727,13.84,14.803,.304,1.123)
}

// Three iron bollards to the left of the paving bands on Q24.
// Position constrained by the observed feet, tops and live grade.
export const bollards=[[-1.386,4.555,.866],[-1.483,6.031,.958],[-1.614,7.721,.993]]
function planters(K,f,at){
  const {B,pipe}=K
  for(const s of [-1,1]){
    const u=1.592*s,d=1.345
    const base=at(u,d)
    const edges=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]]
    for(let i=0;i<4;i++){
      const a=edges[i],b=edges[i+1]
      B.grid('photo',2,2,(t,v)=>{
        const [x,z]=lerp(a,b,t)
        return f(u+x*(.29+.068*v),base+.314*v,d+z*(.309+.027*v))
      },(t,v)=>K.uv('q24pot',t,1-v),1.127)
      pipe([a,b].map(([x,z])=>f(u+x*.359,base+.307,d+z*.342)),.036,steel,6)
    }
    B.prism('stone',f,u-.339,u+.339,base+.264,base+.309,d-.294,d+.303,dark)
    const shrub=s<0?'q24bush':'q24leaf'
    // Street shrubs have volume even when viewed from the passage.
    const outline=(a,v)=>{
      const r=.024+.373*sqrt(min(1.,(1.-v)*1.442))*(.973+.054*sin(13*a+v*12+s)+.047*sin(a*5+v*25))
      return f(u+r*cos(a),base+.312+v*(s<0?1.322:1.238),d+r*sin(a))
    }
    B.grid('photo',24,14,(x,v)=>outline(x*2*PI,v),
      (t,v)=>K.uv(shrub,.5+.492*cos(2*PI*t),1-v),1.25)
    for(let i=0;i<392;i++){
      const p=.07+.884*(i+.5)/392,a=i*2.39996+s
      const [x,y,z]=outline(a,p),r=.013+.028*(.5+.5*sin(i*4.21))
      const v=.054+.037*sin(i*1.467)
      for(const ang of [a,a+1.36]){
        const h=cos(ang)*r,k=sin(ang)*r
        const tip=[x+sin(a)*.039,y+v,z-cos(a)*.059]
        const uv=(t,v)=>K.uv(shrub,.084+t*.741,mix(1.-p,.08,v))
        B.face('photo',[x-h,y-.034,z-k],[x+h,y-.034,z+k],tip,null,
          1.25+.488*sin(i*3.73),[uv(0,0),uv(1,0),uv(.5,1)])
      }
    }
  }
  for(const [u,d,h]of bollards){
    const [x,y,z]=f(u,at(u,d),d)
    const profile=[[-.049,.061],[.024,.073],[.046,.069],
      [.191,.06],[h-.114,.039],[h-.068,.038],[h-.056,.054],[h-.039,.054],
      [h-.021,.041],[h-.004,.031],[h,.007]]
    B.lathe('stone',x,y,z,profile,16,shade(0x172027))
    B.lathe('stone',x,y,z,[[h-.042,.054],[h-.024,.043],[h-.016,.038]],16,shade(0x414957))
  }
}
function forecourt(K,f,level,walk){
  const {B}=K
  function y(u,d){
    const [x,,z]=f(u,0,d)
    if(d<0)return level(d)+.017
    const h=walk(x,z)
    const base=mix(level(0),h,min(1,max(0,(d-.09)/1.88)))
    return base+.021*max(0,1-abs(u)*.094)
  }
  const band=(l,r,begin,end,texture,amount)=>{
    const n=Math.max(2,Math.ceil(6*(r-l)))
    B.grid('photo',n,48,(a,b)=>{
      const u=mix(l,r,a),d=mix(begin,end,b)
      return f(u,y(u,d),d)
    },(u,v)=>K.uv(texture,u,v),(u,v)=>amount*(.81+.16*min(1,6*v)))
  }
  band(-1.149,1.149,.061,8.577,'portalStone',1.028)
  for(const s of [-1,1]){
    const mark=s<0?1.59:1.753
    band(1.149*s,mark*s,.061,8.577,'brick',.826)
    band(mark*s,(mark+.167)*s,.061,8.577,'lite',1.364)
    band((mark+.167)*s,2.56*s,.061,8.577,'brick',.803)
    band(2.56*s,3.285*s,.061,8.577,'brick',.772)
  }
  planters(K,f,y)
}

export function entrance(K,f,end,level,walk){
  const proj=survey(K,f)
  const crest=portal(K,proj,f,level)
  tunnel(K,f,end,level)
  const slats=grille(K,f,end,level)
  forecourt(K,f,level,walk)
  return {crest,slats}
}
