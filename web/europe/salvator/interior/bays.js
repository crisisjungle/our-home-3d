import {P,A,pi,E,sides,line,clamp,mix,colour as C} from './kit.js'
import {pierHalf} from './plan.js'

// Barrel set in a wall plane. Position and returns share the same
// springing curve. The passage below is empty on both sides.
export function opening(k,f,r,h,rise,top,z0,z1,relief=false,mould=true,edgeShape=null){
  const {pt,wall,curve}=f
  const edge=edgeShape||((u,t=0)=>[-(r+t)*Math.cos(pi*u),h+(rise+t)*Math.sin(pi*u)])
  k.sheet(24,2,(u,v)=>[...pt(...edge(u),mix(z0,z1,v)),u,v,.866],C.ivory)
  for(const d of [z0,z1]){
    k.sheet(24,3,(u,v)=>{
      const [a,b]=edge(u)
      return [...pt(a,mix(b,top,v),d),u,v,.95]
    })
    if(mould){
      for(const [off,w,col]of [[.053,.058,C.ivory],[.136,.031,C.cream]]){
        curve(24,u=>[...edge(u,off),d+(d===z0?-.027:.027)],w,col,5)
      }
      for(const s of sides){
        wall(s*r,h-.079,d,.219,.098,.13,C.cream)
        wall(s*r,h+.021,d,.284,.039,.168,C.ivory)
      }
    }
  }
  if(relief){
    // Acanthus and cherubs on the thin spandrel above the lower nave.
    k.patch('seraph',24,4,(u,v)=>{
      const a=2*u-1
      const b=h+(rise+.156)*Math.sqrt(Math.max(0,1-(a*.94)**2))
      const y=mix(Math.max(b,top-1.882),top-.018,v)
      return [...pt(a*r*.94,y,z1+.025+.034*Math.sin(u*pi*5)**2),u,1-(top-y)/2.361]
    })
  }
}

export function balustrade(k,p,w,count,top=P.rail,bottom=P.gallery){
  const h=top-bottom
  for(let j=0;j<count;j++){
    const [x,_,z]=p((j+.5)/count,bottom)
    k.lathe(x,z,[[.068,.117],[.181,.123],[.218,.084],[.321,.093],[.449,.123],
      [.639,.068],[.747,.062],[.791,.113],[.901,.109]].map(([v,r])=>[bottom+v*h,r*w/(count*.364)]),
      C.ivory,6)
  }
  for(const [t,d,c]of [[.028,.092,C.cream],[.086,.061,C.ivory],[.907,.051,C.shade],[.973,.081,C.lime]]){
    k.rib(line(Math.max(3,count),q=>p(q,bottom+h*t)),d,c,6)
  }
}

export function window(k,f,y,w,h,upper=false){
  const {pt,wall,curve}=f
  const r=w/2,spring=y+h-r
  const shade=upper?'drumGlass':'clear'
  wall(0,y-.146,.09,w+.38,.117,.391,C.ivory)
  k.emitter(f,0,y+h*.51,.236,w*h*.84)
  for(const side of sides){
    wall(side*(r+.049),y,.125,.097,h-r,.186,C.cream)
    wall(side*(r+.119),y,.069,.069,h-r,.13,C.ivory)
  }
  const edge=(u,t)=>[-(r+t)*Math.cos(pi*u),spring+(r+t)*Math.sin(pi*u)]
  for(const t of [.042,.142])curve(24,q=>[...edge(q,t),.167],.042,C.ivory,6)
  k.patch(shade,14,4,(u,v)=>{
    const [a,b]=edge(u,0)
    return [...pt(a,mix(y,b,v),.031),.5+.493*a/r,(b-y)*v/h]
  },0xffffff,true)
  for(let j=-1;j<=1;j++){
    const x=j*w*.241
    wall(x,y,.084,.031,h-r+Math.sqrt(r*r-x*x),.041,0x554d46)
  }
  for(let j=1;j<6;j++){
    const v=h*j/6
    const width=2*Math.sqrt(Math.max(0,r*r-Math.max(0,y+v-spring)**2))
    wall(0,y+v,.08,width,.029,.034,0x645b50)
  }
}

// in33L, the six dark grooves have centres near 5, 31, 55, 79,
// 103, 127 on the 148 px crop. Carry them below the arch impost.
function grooves(k,f){
  const centres=[5,31,55,79,103,127]
  const y0=P.impost-.738,y1=10.853
  k.patch('fluted',48,9,(u,v)=>{
    const x=148*u
    let relief=0
    for(const c of centres){
      const t=(x-c-4)/9
      if(Math.abs(t)<1)relief=Math.max(relief,Math.sqrt(1-t*t))
    }
    const y=y0+(y1-y0)*v
    const taper=Math.min(1,v*18,(1-v)*18)
    return [...f.pt(.824*(u-.5),y,.181-.029*relief*taper),u,v]
  })
}

// Below the gallery, the lining of the nave arcade is coffered. In
// in27L both nearer soffits show two lobed ends facing each other at
// the first division. Coordinates are a fraction of the elliptical arc.
function lining(k,f,r,h,rise,offset){
  const at=(t,z,d)=>f.pt(-(r-d)*Math.cos(pi*t),h+(rise-d)*Math.sin(pi*t),offset*.5+z)
  const span=-offset
  for(const [start,end] of [[.035,.356],[.371,.629],[.644,.965]]){
    const path=dr=>{
      const cap=.051-dr/(pi*r),a=start+.051,c=end-.051
      const out=[]
      for(const sign of [-1,1]){
        const middle=(sign<0?a:c),other=sign<0?c:a
        const q=.423*span-dr,neck=.249*span-dr
        out.push([middle,sign*q])
        for(let j=0;j<=12;j++){
          const angle=j*pi/12
          out.push([middle+sign*cap*Math.sin(angle),sign*neck*Math.cos(angle)])
        }
        out.push([middle,-sign*q])
        for(let i=1;i<=12;i++)out.push([mix(middle,other,i/13),-sign*q])
      }
      out.push(out[0])
      return out
    }
    const profile=[[0,.012],[.018,.047],[.049,.062],[.086,.084],[.118,.052],[.149,.013]]
    const rows=profile.map(([dr])=>path(dr))
    k.sheet(rows[0].length-1,rows.length-1,(u,v)=>{
      const j=Math.round(v*(rows.length-1)),i=Math.round(u*(rows[j].length-1))
      const [t,z]=rows[j][i]
      const depth=profile[j][1]+(j===3&&i%2?.019:0)
      return [...at(t,z,depth),u*4,v,.74+.29*Math.sin(v*pi)]
    },C.ivory)
  }
}

function pier(k,j,s){
  const x=A[j],q=P.pier,w=pierHalf(j)
  const ornate=j>=4
  const inner=ornate?P.cross:P.nave
  const outer=q+(j===4||j===5?1.09:.798)
  const z=s*(inner+outer)/2,d=outer-inner
  k.box(x,0,z,2*w,12.38,d,C.lime)
  // Close the masonry between adjacent gallery arches above each cap.
  k.box(x,12.379,z,2*w,5.705,d,C.ivory)
  for(const [y,h,off,c]of [[0,.169,.171,C.sill],[.17,1.202,.103,C.cream],
    [1.374,.086,.151,C.shade],[1.465,.103,.182,C.ivory],[1.567,.089,.12,C.cream],
    [P.impost-.071,.068,.04,C.shade],[P.impost+.002,.068,.083,C.ivory],
    [P.capital-.196,.153,.113,C.cream],[P.capital-.037,.077,.172,C.ivory],
    [P.capital+.046,.123,.213,C.lime]]){
    k.box(x,y,z,2*(w+off),h,d+off*2,c)
  }
  const f=k.frame(x,s*inner,s<0?0:pi)
  const {wall,rect}=f
  function plinth(face,width,offset){
    // The 2010 west view shows a mottled limewash, a stepped base and
    // a worn lower fillet. Keep those as separate materials and levels.
    face.rect((j+s)%2?'base':'limestone',0,1.659,offset+.007,width-.017,P.impost-1.742)
    face.rect('limestone',0,.183,offset+.107,width+.18,1.169,0xdcd8cb,s>0)
    face.wall(0,.08,offset+.179,width+.342,.087,.05,C.sill)
    face.wall(0,.246,offset+.117,width+.221,.043,.041,C.cream)
    face.wall(0,1.308,offset+.124,width+.241,.071,.061,C.cream)
  }
  const outside=k.frame(x,s*outer,s<0?pi:0)
  plinth(f,2*w,0)
  plinth(outside,2*w,0)
  wall(0,1.534,.068,1.041,9.375,.137,C.ivory)
  rect('capital',0,10.864,.227,1.538,.723)
  wall(0,10.809,.059,1.476,.691,.204,C.cream)
  for(const side of sides)wall(side*.443,1.552,.126,.058,9.263,.091,C.lime)
  if(ornate){
    for(let i=0;i<3;i++)rect('ribbon',0,1.659+i*3.063,.148,.627,3.063)
  }else{
    rect('base',0,1.668,.143,.821,P.impost-1.767)
    grooves(k,f)
    if(j>0&&j<4){
      const tag='stations'+((j+s+3)%4+1)
      const y=2.522
      wall(0,y,.167,.989,.757,.112,C.ebony)
      rect(tag,0,y+.044,.234,.907,.669)
      wall(0,y+.79,.18,.041,.239,.061,C.bronze)
      wall(0,y+.916,.18,.151,.042,.053,C.bronze)
    }
  }
  // Along the aisle it is the two returns of each pier that stand out,
  // particularly the relief on the broad pair beneath the lantern.
  for(const side of sides){
    const face=k.frame(x+side*w,z,-E*side)
    plinth(face,d,0)
    // A fluted panel on the buried return left a short rectangular
    // tab poking through the springing of each soffit.
    if(j>0&&j<4||j===4&&side<0)continue
    const width=d*.537
    const flowers=j===5&&side<0||j===4&&side>0
    const base=flowers?1.626:P.impost+.086
    face.wall(0,base,.039,width,10.895-base,.077,C.ivory)
    for(const sign of sides)face.wall(sign*(width*.5-.018),base,.081,.059,10.914-base,.064,C.lime)
    face.wall(0,10.822,.057,width+.138,.681,.155,C.cream)
    face.rect('capital',0,10.863,.163,width+.134,.633)
    if(flowers){
      for(let m=0;m<3;m++){
        face.rect('ribbon',0,1.646+3.065*m,.093,width*.69,3.065)
      }
    }else{
      face.rect('fluted',0,P.impost+.127,.094,width-.066,4.792)
    }
    if(j===0&&side>0){
      face.wall(0,2.379,.033,1.041,.886,.092,C.ebony)
      face.rect(s===1?'stations5':'stations6',0,2.417,.084,.974,.813)
      face.wall(0,3.288,.079,.035,.228,.046,C.bronze)
      face.wall(0,3.417,.089,.159,.029,.031,C.bronze)
      for(const a of sides){
        face.curve(8,t=>[a*(.246+.044*Math.sin(t*pi*2)),2.396-.166*t,.109],.021,C.bronze,5)
      }
    }
  }
}

function crossVault(k,x0,x1,inner,outer,s,y,rise){
  const p=(u,v)=>{
    const x=mix(x0,x1,u),z=mix(inner,outer,v)*s
    const b=Math.min(Math.abs(2*u-1),Math.abs(2*v-1))
    return [x,y+rise*Math.sqrt(Math.max(0,1-b*b)),z]
  }
  k.patch('crossRibs',20,14,(u,v)=>p(u,v))
  for(const sign of sides){
    k.rib(line(20,t=>p(t,sign<0?1-t:t)),.056,C.ivory,5)
  }
}

function bay(k,s,j,x0,x1){
  const choir=j>4
  const n=choir?P.cross:P.nave,w=P.pier+(choir?1.091:.799)
  const a=x0+(j<0?.01:pierHalf(j)),b=x1-pierHalf(j+1)
  const mid=(a+b)*.5,r=(b-a)*.5
  const f=k.frame(mid,s*n,s<0?0:pi)
  const inset=n-w
  const lower=choir?P.impost+.362:P.impost
  const crown=choir?lower+Math.min(1.887,r*1.27):P.arch
  opening(k,f,r,lower,crown-lower,P.gallery,inset,0,!choir)
  if(!choir&&j>=0)lining(k,f,r,lower,crown-lower,inset)
  f.wall(0,P.gallery-.164,inset*.5,b-a,.184,-inset+.232,C.ivory)
  f.wall(0,P.gallery-.188,.022,b-a+.098,.098,.227,C.cream)
  if(choir){
    f.wall(0,P.gallery,inset*.5,b-a,2.923,-inset,C.lime)
  }else{
    balustrade(k,(t,y)=>f.pt((2*t-1)*r,y,-.017),2*r,Math.max(6,Math.round(2*r/.392)))
  }
  const hi=choir?P.capital:P.capital-.193
  opening(k,f,r,hi,choir?2.216:3.089,P.vault+.114,inset,0,false)
  const side=(w+P.outer)/2
  const outside=k.frame((x0+x1)/2,s*P.outer,s<0?0:pi)
  const span=x1-x0
  outside.wall(0,-.031,-.171,span+.04,18.62,.341,C.lime)
  outside.wall(0,0,.063,span,.422,.14,C.cream)
  window(k,outside,3.928,choir?1.814:2.565,choir?3.191:3.576)
  window(k,outside,10.671,choir?1.921:2.536,4.016,true)
  k.box((x0+x1)/2,P.gallery-.237,s*side,span,.254,P.outer-w+.238,C.shade)
  const z=6.374
  crossVault(k,x0,x1,z,P.outer,s,P.impost-.079,2.39)
  crossVault(k,x0,x1,z,P.outer,s,P.capital,3.185)
  if(j>=0){
    const edge=k.frame(x0,s*(z+P.outer)/2)
    opening(k,edge,(P.outer-z)*.495,P.impost,2.284,P.gallery-.203,-.212,.212)
    opening(k,edge,(P.outer-z)*.495,P.capital,3.135,16.311,-.206,.206)
  }
}

export function aisles(k){
  for(const s of sides){
    for(let i=0;i<A.length;i++)pier(k,i,s)
    for(let j=-1;j<A.length-1;j++){
      if(j===4)continue
      bay(k,s,j,j<0?0:A[j],A[j+1])
    }
    const side=(P.pier+P.outer)/2
    k.box(A[8],0,side*s,.413,18.624,P.outer-P.pier+.058,C.ivory)
  }
}
