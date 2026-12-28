// East choir and attic of no. 76469. Plate 185 and palace view 16
// registered by choir_fit.py. Positive u is north, d is the relief
// east of the axis of the three figures in the 2023 IPR mesh.
import {seq,lerp,stone,trim,shade,white,deep,tau} from './moulding.js'
import {atticFigures} from './attic-figures.js'
const {sin,cos,PI,max,min,sqrt,abs,ceil}=Math
export const east=(u,y,d=0)=>[-559.205+.011*u+d,y,-162.183-u+.011*d]
const plasterTint=0xf6eedc
const wall=0xe6dccc,sun=0xeee4d4,cove=0x988777,mould=0xc1b29d
const face=(fn,u=0,d=0)=>(x,y,z)=>fn(x+u,y,z+d)
const side=(fn,u,d,sign)=>(x,y,z)=>fn(u+sign*z,y,d-sign*x)
function block(m,f,l,r,b,t,d0,d1,col,name=null){
  const g=m.stone
  if(d0>=d1||l>=r||b>=t)throw Error('Invalid choir extents')
  const at=(x,y,z)=>f(lerp(l,r,x),lerp(b,t,y),lerp(d0,d1,z))
  const n=1+Math.floor((r-l)*2.4),k=1+Math.floor((t-b)*2.488)
  if(name)m.photo.grid(n,k,(u,v)=>at(u,1-v,1),col,name)
  else g.grid(n,k,(u,v)=>at(u,1-v,1),col)
  const edge=name?stone:col
  g.grid(n,k,(u,v)=>at(u,v,0),edge)
  for(const x of [0,1]){
    g.grid(1,k,(u,v)=>at(x,v,u),edge)
    g.grid(n,1,(u,v)=>at(u,x,v),x?edge:cove)
  }
}
// Return the moulded profiles all the way to the wall on each end.
function ledge(m,f,l,r,y,d,steps,col){
  const g=m.stone,N=steps.length-1
  const p=(t,j,depth)=>{
    const [h,x,k=0]=steps[j]
    return f(lerp(l-k,r+k,t),y+h,d+(depth?x:0))
  }
  g.grid(1+Math.floor((r-l)*1.2),N,(u,v,i,j)=>p(u,j,true),col)
  for(const t of [0,1])for(let j=0;j<N;j++){
    const [h,x]=steps[j],[v,z]=steps[j+1]
    if(x&&z&&h!==v)g.quad(p(t,j,false),p(t,j,true),p(t,j+1,true),p(t,j+1,false),col)
    else if(h!==v){
      if(x)g.tri(p(t,j,false),p(t,j,true),p(t,j+1,false),col)
      if(z)g.tri(p(t,j,false),p(t,j+1,true),p(t,j+1,false),col)
    }
  }
}
function squarePier(m,f,u,h,d,w,depth,stations,col){
  const g=m.stone
  // Section levels follow the inside corner, neck, bulb and square cap.
  for(let t=0;t<4;t++){
    const q=(t,k)=>[t===0?k:t===1?1:t===2?-k:-1,t===0?1:t===1?-k:t===2?-1:k]
    g.grid(1,stations.length-1,(x,y,i,j)=>{
      const [v,r]=stations[j],[a,b]=q(t,2*x-1)
      return f(u+w*a*r,h+v,d+depth*b*r)
    },col)
  }
}
const section=[
  [-.484,1.09],[-.425,1.09],[-.404,.885],[-.292,.789],
  [-.225,.648],[-.154,.879],[-.138,1],[-.119,.907],
  [-.087,1.103],[.038,1.102],[.077,1],[.099,.815],[.154,.705],
  [.233,.653],[.263,.773],[.278,1.014],[.299,.895],[.312,1.054],[.419,1.054]
]
function fence(m,f,y,ends,n,d=.115){
  const [l,r]=ends
  const step=(r-l)/(n+1)
  block(m,f,l,r,y-.697,y-.472,d-.231,d+.246,mould)
  block(m,f,l,r,y+.395,y+.674,d-.235,d+.239,0xb9a88e)
  for(const [a,h,w] of [[.395,.423,.258],[.435,.468,.263],[.644,.687,.264]]){
    block(m,f,l,r,y+a,y+h,d-w,d+w,a<.4?cove:0xc3b198)
  }
  for(let j=0;j<=n+1;j++){
    squarePier(m,f,l+step*j,y,d,.101,.097,section,j%2?0xb7a58d:0xc6b397)
  }
}
function parapet(m){
  // The five voids on each side have four complete balusters between
  // two engaged halves. The wider side piers return toward the drum.
  for(const s of [-1,1]){
    const f=(x,y,d)=>east(s*x,y,d)
    fence(m,f,42.643,[.36,2.16],4)
    for(const [a,b,t,key] of [[2.154,2.818,.418,'choirStone'],[2.814,3.459,.312,'choirStone2'],
        [3.452,4.153,.409,'choirStone']]){
      block(m,f,a,b,41.962,43.055,-.301,t,0xefe9e1,key)
      block(m,f,a,b,41.955,42.148,-.303,t+.012,mould)
      ledge(m,f,a,b,43.043,-.299,[[0,0],[0,t+.344],[.035,t+.344],[.053,t+.311],
        [.081,t+.305],[.095,t+.35],[.256,t+.35],[.261,t+.369],[.287,t+.369],[.286,0]],0xc3b298)
    }
    block(m,f,3.233,4.098,43.321,43.475,-.346,.348,mould)
    const r=(x,y,d)=>f(4.017+d,y,-.194-x)
    fence(m,r,42.643,[.07,1.105],2,-.103)
  }
  block(m,east,-.361,.361,41.958,43.071,-.311,.399,white,'choirStone2')
  block(m,east,-.366,.366,41.93,42.101,-.326,.416,mould)
  ledge(m,east,-.369,.369,43.043,-.31,[[0,0],[.002,.747],[.031,.749],
    [.069,.694],[.098,.737],[.26,.736],[.28,.774],[.319,.773],[.321,0]],0xc2b196)
  block(m,east,-.39,.391,43.359,43.493,-.33,.347,stone)
  // The flanking balustrades set back by 1.47 metres. Their end
  // piers are visible against the red roof in G16 and plate 185.
  for(const s of [-1,1]){
    const f=(x,y,d)=>east(s*x,y,d-1.495)
    const end=s>0?9.088:7.683
    const pairs=s>0?[[4.05,4.62],[6.591,7.091],[8.48,end]]:
      [[4.05,4.62],[6.576,7.146],[7.15,end]]
    fence(m,f,42.63,[4.593,6.628],4)
    if(s>0)fence(m,f,42.63,[7.032,8.501],3)
    for(const [a,b]of pairs){
      block(m,f,a,b,41.914,43.166,-.311,.211,0xeae4db,'choirStone')
      block(m,f,a-.02,b+.02,43.07,43.309,-.326,.227,mould)
    }
  }
  atticFigures(m)
}

// The leaded glass is recessed. It has a segmental arch and two
// concave shoulders, not the semicircular head used on the drum.
function lancet(m){
  const w=.968,r=.635,j=.763,sill=35.446
  const g=m.stone,back=-.057,depth=.192
  const head=x=>{
    const a=abs(x)
    if(a<r)return 39.021+.444*sqrt(1-(a/r)**2)
    if(a<j)return 39.021-.057*(a-r)/(j-r)
    return 38.964-.234*sqrt(max(0,1-((w-a)/(w-j))**2))
  }
  const a=[-w,-.913,-.838,-.796,-.774,-j,-.703,-r,-.629,-.612,-.571,-.518,-.462,-.395,-.303,-.197,-.095]
  const xx=[...a,0,...a.slice().reverse().map(x=>-x)]
  m.photo.grid(xx.length-1,10,(u,v,i)=>east(xx[i],lerp(head(xx[i]),41.998,v),depth),plasterTint,'eastern',(u,v)=>[u,1-v])
  g.grid(xx.length-1,1,(u,v,i)=>east(xx[i],head(xx[i]),lerp(back,depth,v)),shade)
  m.photo.grid(7,11,(u,v)=>east(lerp(-w,w,u),lerp(sill,31.047,v),depth),plasterTint,'eastern')
  g.quad(east(-w,sill,back),east(w,sill,back),east(w,sill,depth),east(-w,sill,depth),shade)
  for(const s of [-1,1]){
    const p=(x,y,d)=>east(s*x,y,d)
    m.photo.grid(11,27,(u,v)=>p(lerp(w,4.151,u),lerp(41.998,31.047,v),depth),plasterTint,'eastern')
    g.grid(1,5,(u,v)=>p(w,lerp(sill,head(w),v),lerp(back,depth,u)),shade)
    ledge(m,p,w,1.096,sill,depth-.018,[[0,0],[0,.051],[3.322,.052],[3.418,0]],sun)
    g.quad(p(4.15,31.04,-1.589),p(4.15,31.04,depth),
      p(4.15,42.007,depth),p(4.15,42.007,-1.589),wall)
    // A projecting plaster strip rises below each stone pier.
    block(m,p,2.17,2.842,39.207,42.012,depth-.016,.254,plasterTint,'eastern')
    block(m,p,3.455,4.149,39.223,42.014,depth-.009,.249,plasterTint,'eastern')
  }
  // Glass cells are measured from the same V185 window. Repeat
  // the small clean area between bars rather than bake in the
  // foreground chimney stacks and their reflections.
  const vtex=(u,v)=>[u,v]
  for(let j=0;j<5;j++)for(let i=0;i<7;i++){
    m.photo.grid(j===4?18:4,j===4?2:5,(u,v)=>{
      const x=2*w*((u+i)/7-.5)
      return east(x,j<4?sill+(j+1-v)*.812:lerp(head(x)+.039,sill+j*.812,v),back)
    },0xf6f6fe,'choirGlass',j<4?vtex:(u,v)=>{
      const x=2*w*((u+i)/7-.5)
      return [u,1-(head(x)+.039-sill-j*.812)/.812*(1-v)]
    })
  }
  for(const x of [-.326,.326])g.pinch(east(x,sill,back+.01),east(x,head(x),back+.011),.014,.015,0x272323,5)
  for(const h of [35.977,36.817,37.683,38.512]){
    g.pinch(east(-w,h,back+.014),east(w,h,back+.014),.013,.013,0x383337,5)
  }
  ledge(m,east,-1.107,1.107,sill-.128,.169,[[0,0],[.057,.12],[.135,.16],[.137,0]],trim)
  const arch=seq(32,t=>east(.837*cos(PI*t),39.046+.712*sin(PI*t),.221))
  g.pipe(arch,.039,sun,6)
  g.lathe(east,0,.311,[[39.514,.031],[39.652,.138],[39.707,.114],
    [39.791,.186],[39.916,.267],[39.944,.214]],stone,8)
}
// The brackets on the two rakes and the returns are the same family
// of S-shaped stone scrolls. Height and depth follow the adjacent cornice.
function scroll(m,f,u,y,d,s=1){
  const p=(x,h,z)=>f(x*s+u,y+s*h,d+z*s)
  const steps=[[-.68,.143,.082],[-.631,.166,.116],[-.581,.175,.095],
    [-.542,.126,.102],[-.446,.144,.122],[-.337,.206,.155],[-.256,.289,.143],
    [-.214,.361,.171],[-.141,.394,.163],[-.078,.361,.151],[-.049,.287,.137]]
  m.photo.grid(7,steps.length-1,(v,t,i,j)=>{
    const [h,z,w]=steps[j]
    return p((2*v-1)*w,h,z+.032*sin(PI*v))
  },0xf0e6d2,'choirDentil',(u,v)=>[u,1-v])
  for(const sign of [-1,1]){
    m.stone.grid(2,steps.length-1,(v,t,i,j)=>{
      const [h,z,w]=steps[j]
      return p(w*sign,h,lerp(-.069,z,v))
    },stone)
    m.stone.pipe(seq(14,t=>{
      const a=t*tau*1.214,r=.112*(1-.873*t)
      return p(.171*sign,-.166+r*sin(a),.272+r*cos(a))
    }),.017,trim,5)
  }
  block(m,p,-.192,.192,-.055,.032,-.042,.469,trim)
}
function capital(m,p,x){
  const f=face(p,x,.374),g=m.stone
  block(m,f,-.337,.337,30.987,36.693,-.232,.046,plasterTint,'eastern')
  ledge(m,f,-.355,.355,36.541,-.052,[[0,0],[.002,.177],[.059,.186],
     [.093,.154],[.147,.218],[.197,.197],[.201,0]],stone)
  m.photo.grid(10,8,(u,v)=>f((u-.5)*lerp(1.036,.681,v),
    37.511-.863*v,.2+.088*sin(PI*u)+.093*(1-v)**2),0xe7dac8,'choirCap')
  for(const s of [-1,1]){
    g.quad(f(s*.518,37.511,.293),f(s*.341,36.648,.201),
      f(s*.341,36.648,-.197),f(s*.518,37.511,-.197),stone)
    g.pipe(seq(21,t=>{
      const a=t*tau*1.67,r=.177*(1-.917*t)
      return f(s*(.386-r*cos(a)),37.281+r*sin(a),.329)
    }),.026,stone,5)
    for(let j=0;j<3;j++){
      const a=j*.086
      g.pipe(seq(6,t=>f(s*(.018+a+.033*t*sin(PI*t)),
        36.795+.406*t-.082*j,.254+.062*sin(PI*t))),.019,mould,4)
    }
  }
}
function tympanum(m){
  const g=m.stone
  const rows=[
    [-.721,.196],[-.707,1.068],[-.485,1.069],[-.462,1.124],
    [-.374,1.126],[-.358,1.147],[-.327,1.144],[-.241,1.219],[-.152,1.231],
    [-.063,1.192],[-.041,1.248],[-.018,1.258],[-.01,1.288],[.018,1.289],[.011,.146]
  ]
  for(const s of [-1,1]){
    const p=(x,y,d)=>east(s*x,y,d)
    const slope=x=>41.494-.4025*x
    const axis=[[0,0],[.79,0],[.79,-.131],[1.861,-.131],[1.861,-.192],[4.99,-.192]]
    const q=(i,j)=>{
      const [x,z]=axis[i],[h,d]=rows[j]
      return p(x,slope(x)+h,d+(d>.204?z:0))
    }
    for(let i=0;i<axis.length-1;i++)for(let j=0;j<rows.length-1;j++){
      const a=q(i,j),b=q(i+1,j),c=q(i+1,j+1),d=q(i,j+1)
      const colour=j>10?0x8c9a8e:j===0?0xb5a592:j<4?sun:trim
      if(a[0]===b[0]&&a[2]===b[2])g.tri(a,c,d,colour)
      else if(c[0]===d[0]&&c[2]===d[2])g.tri(a,b,c,colour)
      else g.quad(a,b,c,d,colour)
    }
    for(const x of [0,1.194,2.239,3.198,4.21]){
      if(x||s===1)scroll(m,p,x,slope(x)-.69,.225,x===0?1.32:.972)
    }
    // Lower cornices turn the corner into the side wings.
    for(const x of [2.642,3.821])capital(m,p,x)
    const course=[[0,0],[.007,.22],[.102,.235],[.113,.297],[.163,.29],
      [.22,.412],[.276,.409],[.297,.355],[.337,.374],[.404,.49],
      [.427,.555],[.446,0]]
    ledge(m,p,2.311,4.567,37.475,.183,course,sun)
    block(m,p,2.291,4.593,37.874,38.722,.133,.349,wall)
    for(const x of [2.422,3.064,3.717,4.369])scroll(m,p,x,38.629,.376,.976)
    const top=[[0,0],[.006,1.11],[.227,1.093],[.3,1.197],[.378,1.207],[.408,1.236],
      [.476,1.238],[.504,1.291],[.565,1.296],[.566,0]]
    ledge(m,p,2.17,4.979,38.609,.158,top,sun)
    ledge(m,side(p,3.808,.161,1),-.141,1.842,38.609,0,
      top.map(([y,d])=>[y,Math.min(d,.389)*.67+d*.692]),trim)
    // Continue stone returns over the lower, set-back side windows.
    const w=s>0?9.08:8.03
    block(m,p,4.102,w,38.837,42.013,-2.341,-1.416,wall)
    m.photo.grid(5,4,(u,v)=>p(lerp(4.102,w,u),lerp(41.989,39.122,v),-1.398),plasterTint,'eastern')
    ledge(m,p,4.137,w,38.492,-1.476,top.map(([h,d])=>[1.25*h,d*.887]),trim)
    const shell=[[0,0],[.141,.183],[.29,.19],[.365,.294],[.505,.309],[.586,.23],[.671,0]]
    ledge(m,p,4.135,w,38.993,-1.432,shell,0xcbbba6)
    block(m,p,4.106,5.029,37.423,38.801,-1.428,.242,wall)
    block(m,p,4.137,4.775,29.043,37.421,-1.439,-1.047,plasterTint,'eastern')
  }
}

// The long east return ends at the neighbouring college. Dimensions
// use orthographic cuts of 76469, not a stretched west-wall elevation.
// The 1:30 pixels are documented in choir_stone.py.
const edgeNorth=19.28,edgeTower=-8.863
function wingBay(m,f,w,h0,h1,arch,glazing,depth=.23){
  const g=m.stone
  const radius=w/2,rise=arch?.747:0,spring=h1-rise
  const top=x=>spring+(arch?rise*sqrt(max(0,1-(x/radius)**2)):0)
  const apex=t=>top(radius*(2*t-1))
  const n=arch?18:4
  const glass=glazing==='headWindow'
  m.photo.grid(n,5,(u,v)=>f(radius*(2*u-1),lerp(apex(u),h0,v),-depth),
    glass?0xd6d9dd:0xd4cfc4,glazing)
  for(const s of [-1,1]){
    g.grid(1,4,(x,y)=>f(s*radius,lerp(h0,spring,y),-depth*x),shade)
    g.grid(1,4,(x,y)=>f(s*(radius+x*.057),lerp(h0,spring,y),.022),trim)
  }
  g.grid(n,1,(u,v)=>f((2*u-1)*radius,apex(u),-v*depth),shade)
  g.quad(f(-radius,h0,.003),f(radius,h0,.003),f(radius,h0,-depth),f(-radius,h0,-depth),mould)
  block(m,f,-radius-.05,radius+.05,h0-.056,h0,-.025,.063,mould)
  if(arch){
    g.pipe(seq(23,t=>f((radius+.025)*cos(t*PI),spring+(rise+.027)*sin(t*PI),.013)),.032,trim,5)
    g.pinch(f(0,h0,-depth+.024),f(0,h1,-depth+.015),.026,.026,0x5e564b,6)
    for(let j=1;j<=3;j++){
      const h=lerp(h0,spring,j/3)
      g.pinch(f(-radius,h,-depth+.031),f(radius,h,-depth+.031),.022,.023,0x5d5045,5)
    }
    for(const x of [-radius*.454,radius*.454]){
      g.pinch(f(x,h0,-depth+.011),f(x,top(x),-depth+.011),.012,.012,deep,4)
    }
  }else{
    for(const x of [-radius+.029,0,radius-.029]){
      g.pinch(f(x,h0,-depth+.028),f(x,h1,-depth+.028),.023,.025,0x635046,5)
    }
    const height=lerp(h0,h1,.726)
    g.pinch(f(-radius,height,-depth+.032),f(radius,height,-depth+.03),.023,.023,0x69574c,5)
  }
  return apex
}
// Draw the actual masonry between openings and the arched spandrels.
// Shared sill and springing ordinates prevent light leaking through
// the reveal, which is especially visible below the north return.
function course(m,f,a,b,base,end,windows=[]){
  function plaster(l,r,h,peak,n=ceil(r-l)){
    m.photo.grid(n,ceil(end-base),(u,v)=>f(lerp(l,r,u),lerp(peak,h(u),v),0),plasterTint,
      'aisle',(u,v)=>[.025+.95*u,.012+v*.964])
  }
  let l=a
  for(const [x,w,h,t,arch,name] of windows){
    const c=x-w*.5
    plaster(l,c,()=>base,end)
    plaster(c,c+w,()=>base,h,3)
    const top=wingBay(m,face(f,x),w,h,t,arch,name)
    plaster(c,c+w,top,end,arch?18:4)
    l=c+w
  }
  plaster(l,b,()=>base,end)
}
function eastEnd(m){
  const g=m.stone
  const central=face(east,0,.192)
  const a=-4.15,b=4.15,y=20.495
  const flank=face(east,0,-1.495)
  // A large blind central panel, paired strips and stepped cornice
  // between the old apse and the narrower upper section.
  const base=face(east,0,.303)
  m.photo.grid(12,9,(u,v)=>central(lerp(a,b,u),31.047-2.088*v,0),plasterTint,'eastern')
  m.photo.grid(14,10,(u,v)=>base(lerp(-4.833,4.833,u),29.027-8.567*v,0),plasterTint,'eastern')
  for(const s of [-1,1]){
    const p=(x,h,z)=>east(x*s,h,z)
    for(const [l,r] of [[2.241,3.117],[3.177,4.083]]){
      block(m,p,l,r,20.48,27.789,.281,.476,plasterTint,'eastern')
      block(m,p,l-.056,r+.056,27.366,27.916,.282,.593,sun)
    }
    for(const u of [2.642,3.821])block(m,p,u-.337,u+.337,29.224,30.988,.127,.421,plasterTint,'eastern')
    g.grid(2,7,(u,v)=>p(4.829,lerp(y,28.99,v),lerp(-1.68,.305,u)),wall)
    g.grid(2,3,(u,v)=>p(4.149,lerp(28.949,31.08,v),lerp(-1.684,.192,u)),wall)
    // A narrow ledge across the step in the plan.
    g.quad(p(4.109,29.036,-1.563),p(4.836,29.036,-1.563),
      p(4.836,29.036,.301),p(4.109,29.036,.301),sun)
  }
  ledge(m,east,-4.826,4.826,27.877,.229,[
    [0,0],[.015,.296],[.097,.322],[.143,.261],[.214,.373],[.262,.448],
    [.418,.45],[.512,.348],[.672,.584],[.715,.591],[.877,.699],
    [.92,.761],[.974,.804],[1.165,.804],[1.237,.837],[1.277,.84],[1.286,-.092]],sun)
  block(m,east,-4.871,4.871,20.407,20.546,-1.626,1.573,mould)
  // Each shutter and both stacks of windows are visible in the IPR
  // projection. The lower sills are partly concealed by the annex roof.
  for(const [l,r,left]of [[edgeTower,-4.111,true],[4.111,edgeNorth,false]]){
    const X=left?[[-6.449,1.475]]:[[9.003,1.59],[15.311,1.596]]
    course(m,flank,l,r,y,25.027,X.map(([x,w])=>[x,w,20.972,24.516,true,'headWindow']))
    course(m,flank,l,r,25.026,34.729,X.map(([x,w])=>[x,w,28.915,32.591,true,'headWindow']))
    course(m,flank,l,r,34.724,38.917,left?
      [[-6.451,1.065,35.507,36.901,false,'towerLight']]:
      [[9.859,1.248,36.785,38.71,false,'redShutter'],
       [13.264,1.261,36.786,38.71,false,'shadedShutter'],
       [16.734,1.249,36.792,38.71,false,'redShutter']])
    if(!left)ledge(m,flank,l,r,36.689,-.023,[[0,0],[.024,.041],[.082,.035],[.096,0]],wall)
    ledge(m,flank,l,r,38.804,-.14,[[0,0],[0,.244],[.08,.326],[.115,.311],
       [.21,.438],[.244,.629],[.329,.683],[.414,.72],[.541,.812],[.607,.874],[.663,.992],[.697,0]],sun)
    ledge(m,flank,l,r,39.33,-.332,[[0,0],[.125,.52],[.211,.66],[.443,.756],[.452,0]],wall)
    g.grid(1,4,(u,v)=>flank(lerp(l,r,v),20.51,u*1.162),mould)
  }
  // Close the deep return between the belfry and the apse as well
  // as the north edge, where the adjacent college starts.
  block(m,east,18.962,edgeNorth,20.494,39.758,-3.594,-.731,wall)
  block(m,east,18.053,19.269,39.425,39.83,-3.58,-.864,stone)
  block(m,east,9.191,18.12,39.357,39.677,-3.595,-1.115,wall)
  block(m,east,edgeTower,-7.328,20.522,42.421,-5.733,-1.552,wall)
  block(m,east,-7.986,-7.401,20.522,38.76,-1.617,.041,wall)
  block(m,east,-8.624,-7.821,20.522,29.202,-1.719,.026,wall)
}

function gutter(m){
  const g=m.stone
  // The flat strip under the openwork is visible through the front
  // balusters. Match the last tile course of the hip at X=-562.618.
  block(m,east,-4.161,4.161,40.711,41.938,-.705,.191,wall)
  for(const [l,r,d] of [[-7.825,-4.037,-1.66],[-4.037,4.037,-.294],[4.037,9.471,-1.636]]){
    const run=(u,v)=>{
      const x=lerp(l,r,u),z=lerp(-3.539,d,v)
      return east(x,42.216-.228*v,z)
    }
    m.copper.grid(ceil(r-l),4,run,0x626661)
    g.grid(ceil(r-l),1,(u,v)=>east(lerp(l,r,u),41.9+.091*v,d+.01),shade)
    for(const sign of [0,1]){
      g.grid(2,1,(u,v)=>{
        const a=run(sign,u)
        return [a[0],lerp(39.363,a[1],v),a[2]]
      },shade)
    }
  }
  // The seam behind the north return is oblique in plan. A partial
  // return closes the height change without blocking the openings.
  block(m,east,8.814,9.059,39.351,42.106,-3.559,-1.57,wall)
  block(m,east,-7.931,-7.172,39.341,41.969,-3.52,-1.565,wall)
}
export function choir(m){
  eastEnd(m)
  lancet(m)
  tympanum(m)
  gutter(m)
  parapet(m)
}
