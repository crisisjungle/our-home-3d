// Tomášská 24/8 and 25/6. One doorway serves both house numbers.
// The front changes its bearing at OPL 1000424566332 / 1000424566337.
// The municipal mesh divides the two roofs ~45 cm south of that bend.
import {frame,mix} from '../../vitus/mesh.js'
import {M,P,uv,rgb,tint,block,recess,patch,band,profile,shell,panel,span,taper,
  shale,stone,lime,iron,white,dark,oak} from './stone.js'
import {lantern} from './street.js'

export const N=frame([-470.251,-295.766],[-470.985,-268.266])
export const xs=[1.383,3.505,5.946,8.529,11.084,13.578,16.367,18.831,21.26,23.743,26.245]
const levels=[[14.21,16.112],[18.144,19.866],[21.763,23.245]]
const plaster=rgb(0xcfc7b6),trim=rgb(0xded4bf),skirt=rgb(0xc5ac88)
const joint=rgb(0x9d8b70)
export function north(u,h,d=0){
  const offset=u<14.875?-.27598*u/14.875:-.27598*(N.w-u)/(N.w-14.875)
  return N(u,h,d+offset)
}
const f=north

// Filled-in party wall rose from the terrain through the new sash strip.
// Both copies of this internal partition are retired. The end gables,
// ridge and pitched roofs on each of the city owners remain independent.
export function maskPair(m,header){
  const owners=['74871','75125'].map(k=>header.features.findIndex(x=>x[0]===k))
  if(owners.includes(-1))throw Error('Missing Tomášská 24/8 or 25/6')
  let count=0
  for(let i=0;i<m.owners.length;i++){
    if(!owners.includes(m.owners[i]))continue
    const ids=[0,1,2].map(j=>3*m.indices[3*i+j])
    if(!ids.some(a=>m.position[a]<-470.2))continue
    if(!ids.every(a=>m.position[a]<-470.2&&m.position[a+2]>-296.32&&m.position[a+2]<-268.0)&&
       !ids.every(a=>m.position[a+2]>-282.1&&m.position[a+2]<-280.3))continue
    m.superseded??=new Uint8Array(m.owners.length)
    m.superseded[i]=1
    count++
  }
  if(count!==10)throw Error('Check party wall adjacency for Tomášská 24 and 25')
  return count
}

function sash(b,x,w,lo,hi,key,grille=false){
  const sill=grille?.08:.16
  recess(b,f,x,w,lo,hi,.031,-.151,tint(skirt,.762))
  patch(b,f,key,x-w,x+w,lo,hi,-.149,1.028,2,2)
  for(const a of [-1,1]){
    const t=x+a*(w+.064)
    block(b,f,t,.134,lo,hi+.103,-.006,.056,trim)
    if(!grille)block(b,f,t-.028*a,.036,lo,hi+.053,.053,.087,lime)
  }
  block(b,f,x,w*2+.266,hi,hi+.099,-.008,.061,trim)
  block(b,f,x,2*w+.36,lo-.077,lo,-.028,sill,trim)
  if(grille){
    // Diagonal uprights in front of the inner frame.
    for(const sign of [-1,1])for(let i=-4;i<=4;i++){
      const a=Math.max(-w,.325*i-(hi-lo)*.209),z=Math.min(w,.325*i+(hi-lo)*.209)
      if(z-a<.052)continue
      const p=u=>f(x+u,(lo+hi)*.5+sign*(u-.325*i)/.418,.049+.012*sign)
      b.line(M,p(a),p(z),.009,4,iron)
    }
    return
  }
  const h=mix(lo,hi,.604)
  block(b,f,x,.051,lo,hi,-.151,-.113,white)
  block(b,f,x,w*2,h-.024,h+.038,-.149,-.106,white)
}
function upper(b,k,i){
  const [lo,hi]=levels[k],x=xs[i]
  const paired=i>=4&&i<=6
  const flat=k===0?[1,10].includes(i):[2,3,7,8].includes(i)
  const key=k===2?'top24':k===1?(flat?'sash25':'sashMiddle'):
    flat?'sashFlat':paired?'sash24':'sashWave'
  sash(b,x,.599,lo,hi,key)
  const apron=k===2?'curve24':k===1?(flat?'bud24':'apronMiddle'):
    flat?'apronFlat':paired?'apron24':'apronWave'
  patch(b,f,apron,x-.765,x+.765,lo-.612,lo-.08,.014,.974,2,1)
  if(k===2){
    taper(b,f,x,[[hi+.111,.106,.093],[hi+.481,.178,.133]],.009,trim)
    return
  }
  if(k===1&&flat)patch(b,f,'budCentre',x-.14,x+.14,lo-.485,lo-.212,.038)
  const y=hi+.222
  const path=flat?[[x-.904,y],[x+.904,y]]:span(8,t=>[x+1.803*(t-.5),y+.214*Math.sin(Math.PI*t)**2])
  profile(b,f,path,[[0,-.007],[.026,.089],[.099,.149],[.129,.261],[.206,.269],[.23,-.007]],trim)
  for(const s of [-1,1]){
    const u=x+.901*s
    b.face(M,f(u,y,0),f(u,y+.129,.26),f(u,y+.206,.269),f(u,y+.23,0),stone)
  }
}

const entry=12.721
function arch(b,x,w,lo,spring,rise,depth,key,stoneGate){
  const h=t=>spring+rise*Math.sqrt(Math.max(0,1-(2*t-1)**2))
  const point=(t,y,d)=>f(x+(2*t-1)*w,y,d)
  b.grid(P,20,5,(u,v)=>point(u,mix(lo,h(u),v),depth),
    (u,v)=>uv(key,u,1-v*(h(u)-lo)/(spring+rise-lo)),stoneGate?.91:.437)
  b.grid(M,20,1,(u,v)=>point(u,h(u),mix(depth,.081,v)),null,shale)
  b.grid(M,20,1,(u,v)=>point(u,mix(h(u),13.364,v),0),null,plaster)
  b.grid(M,20,2,(u,v)=>point(u,mix(h(u),h(u)+.114,v),.061),null,trim)
  for(const s of [-1,1]){
    const side=x+w*s
    b.face(M,f(side,lo,depth),f(side,spring,depth),f(side,spring,.082),f(side,lo,.082),shale)
    if(stoneGate){
      for(let j=0;j<11;j++){
        const y=lo+j*.295
        block(b,f,side+.147*s,.295,y,y+.28,-.013,.132,shale)
      }
    }else{
      block(b,f,side+.189*s,.379,lo,13.33,-.007,.077,trim)
      block(b,f,side+.189*s,.399,spring-.072,spring+.048,0,.112,trim)
      taper(b,f,side+.07*s,[[lo-.085,.263,.278],[lo+.219,.251,.266],[lo+.327,.171,.227]],-.037,shale)
    }
  }
  if(stoneGate){
    block(b,f,x,2*w+.664,12.826,12.976,-.002,.143,shale)
    for(let i=-4;i<=4;i++){
      const a=i*w/4.4
      b.line(M,f(x+a,lo,.021),f(x+a,h(.5+.5*a/w),.021),.018,5,iron)
    }
  }else{
    for(const s of [-1,1])block(b,f,x+s*.62,.047,lo+.021,11.682,depth,depth+.048,oak)
    const cap=[[12.719,.163,.097],[13.319,.245,.173]]
    taper(b,f,x,cap,.021,trim)
    b.grid(P,1,1,(u,v)=>f(x+(2*u-1)*mix(.163,.245,v),mix(12.72,13.318,v),mix(.105,.181,v)),
      (u,v)=>uv('wedge24',u,1-v))
    patch(b,f,'left24',11.126,11.766,12.657,13.202,.091)
    patch(b,f,'right25',13.708,14.378,12.657,13.202,.091)
    patch(b,f,'plate24',10.755,11.155,10.716,11.155,.031)
    block(b,f,x,2*w,lo-.12,lo+.01,depth-.021,.082,shale)
  }
}
function street(b){
  const windows=[2,3,6,7,10].map(i=>[xs[i],.635,10.453,12.223])
  const holes=[[2.374,1.014,9.382,13.364],...windows,[entry,1.135,9.443,13.364]].sort((a,c)=>a[0]-c[0])
  shell(b,f,0,N.w,8.97,13.364,holes,plaster)
  for(const [x,w,lo,hi] of windows)sash(b,x,w,lo,hi,x>25?'grill25':'grill24',true)
  arch(b,entry,1.135,9.443,11.995,.734,-.236,'door24',false)
  arch(b,2.374,1.014,9.382,12.009,.745,-.18,'grill24',true)
  for(let j=0;j<=8;j++){
    const h=9.991+.324*j
    let l=0
    for(const [x,w,lo,hi] of holes)if(h>=lo&&h<=hi){
      panel(b,f,l,x-w,h,h+.018,.007,joint,1,1)
      l=x+w
    }
    panel(b,f,l,N.w,h,h+.018,.007,joint,1,1)
  }
  for(const [l,r] of [[0,1.061],[3.68,11.218],[14.226,N.w]]){
    const n=Math.ceil((r-l)/2.67)
    for(let i=0;i<n;i++)patch(b,f,'low24',mix(l,r,i/n),mix(l,r,(i+1)/n),9.232,10.001,.015,.97,2,1)
  }
  lantern(b,f,6.791,12.251)
  patch(b,f,'plate25',14.295,14.597,11.413,11.597,.035)
  patch(b,f,'bell25',14.246,14.637,10.923,11.204,.036)
  patch(b,f,'vent24',7.156,7.894,9.482,9.951,.027)
  block(b,f,7.003,.176,10.029,10.385,.003,.061,iron)
  block(b,f,10.213,.453,11.706,12.329,0,.093,dark)
  patch(b,f,'head24',9.996,10.432,11.707,12.327,.106)
  // Restaurant sign board and menu are visible from the north in V22.
  block(b,f,24.849,1.07,10.034,11.458,-.013,.058,oak)
  patch(b,f,'menu25',24.328,25.361,10.051,11.446,.076)
}

// The no-entry disk appears in V44 and from the far end in V45.
// Invert the V44 ground contact (398,1200) on the measured pavement.
export const post=north(7.478,0,2.453)
function noEntry(b,terrain){
  const [x,,z]=post,h=terrain(x,z)
  const at=(u,y,d)=>[x+u*.918-d*.397,h+2.399+y,z+u*.397+d*.918]
  const zinc=rgb(0x949791),red=rgb(0xd13537)
  b.line(M,[x,h-.052,z],at(0,.267,0),.029,7,zinc)
  for(let i=0;i<24;i++){
    const spot=(k,r,d)=>at(r*Math.cos(k*Math.PI/12),r*Math.sin(k*Math.PI/12),d)
    b.face(M,at(0,0,.057),spot(i,.326,.057),spot(i+1,.326,.057),null,red)
    b.face(M,spot(i,.326,.057),spot(i,.344,.054),spot(i+1,.344,.054),spot(i+1,.326,.057),white)
    b.face(M,spot(i,.344,.054),spot(i,.344,.033),spot(i+1,.344,.033),spot(i+1,.344,.054),zinc)
    b.face(M,at(0,0,.033),spot(i,.344,.033),spot(i+1,.344,.033),null,zinc)
  }
  panel(b,at,-.254,.254,-.053,.053,.062,white,1,1)
}
export function pair(b,terrain){
  street(b)
  skylights(b)
  noEntry(b,terrain)
  for(let k=0;k<3;k++){
    const [lo,hi]=levels[k]
    shell(b,f,0,N.w,[13.364,17.264,21.041][k],[17.264,21.041,24.498][k],
      xs.map(x=>[x,.599,lo,hi]),plaster)
    xs.forEach((x,i)=>upper(b,k,i))
  }
  for(const [l,r] of [[0,14.875],[14.875,N.w]]){
    band(b,f,l,r,[[13.111,-.01],[13.136,.106],[13.22,.163],[13.257,.224],
      [13.364,.243],[13.382,-.019]],trim)
    band(b,f,l,r,[[17.209,-.009],[17.211,.045],[17.284,.044],[17.286,-.014]],trim)
    band(b,f,l,r,[[23.784,-.009],[23.808,.121],[23.933,.211],[24.014,.341],
      [24.197,.372],[24.259,.504],[24.368,.53],[24.433,.434],[24.601,-.23]],stone)
  }
  // The drain and its angled offset below the eaves are visible in V44.
  b.rail(M,[[9.391,.109],[13.048,.109],[13.409,.322],[13.805,.107],[23.741,.108],
    [24.111,.439],[24.426,.55]].map(([h,d])=>f(14.875,h,d)),.059,7,iron)
  for(const [u,x,z] of [[0,-470.6,-295.75],[N.w,-471.25,-268.1]]){
    b.face(M,f(u,8.97),[x,8.97,z],[x,24.535,z],f(u,24.535),stone)
  }
}


// Seven shallow shed dormers and the rounded ends of their tiles.
// The western slope was represented by two large roof triangles per owner.
// V44 resolves seven crests per cap. IPR 2023 locates the high points and
// all three southern dormers outside that photograph.
const dormers=[2.287,5.636,10.149,13.413,16.919,21.566,24.986]
export function tomasskaDormer(x,z){
  if(x< -470.58||x> -467.15||z< -294.34||z> -269.493)return null
  const u=(x-N.a[0])*N.dx+(z-N.a[1])*N.dz
  const wall=north(u,0)
  const d=(x-wall[0])*N.dz-(z-wall[2])*N.dx
  if(d<.606||d>2.941)return null
  for(const t of dormers)if(Math.abs(t-u)<.697){
    return {y:26.423+(d-.606)*.501,id:t<14?'74871':'75125'}
  }
  return null
}
function skylights(b){
  const roof=rgb(0x873d2d),tile=rgb(0xaf5036),frame=rgb(0x61554d)
  for(const x of dormers){
    const f=(u,y,d)=>north(x+u,y,-d)
    const y=d=>26.364+(d-.606)*.501
    block(b,f,0,1.121,25.383,26.273,.995,1.158,frame)
    panel(b,f,-.458,.458,25.681,26.191,.985,dark,2,1)
    for(const s of [-1,1]){
      const u=s*.559
      b.face(M,f(u,25.444,1.121),f(u,y(1.121)-.082,1.121),f(u,y(2.948)-.082,2.948),f(u,26.721,2.948),frame)
    }
    b.grid('pantiles',4,5,(s,t)=>{
      const d=mix(.615,2.937,t)
      return f((s-.5)*1.343,y(d),d)
    },(s,t)=>[s*1.38,t*1.661],.866)
    b.face(M,f(-.67,y(.62),.62),f(.67,y(.62),.62),f(.67,y(.62)-.093,.62),f(-.67,y(.62)-.093,.62),roof)
    for(const a of [-1,1]){
      const u=a*.67
      b.face(M,f(u,y(.62),.62),f(u,y(2.93),2.93),f(u,y(2.93)-.115,2.93),f(u,y(.62)-.096,.62),roof)
    }
    for(let j=-3;j<=3;j++){
      const u=j*.191
      b.line(M,f(u,y(.611),.611),f(u,y(2.904),2.904),.046,6,j%2?tile:roof)
      b.line(M,f(u,y(.626)-.049,.626),f(u,y(.644)-.035,.644),.054,6,roof)
    }
  }
  // The eave ends project past the drip line by only the radius of a tile.
  for(let j=0;j<142;j++){
    const x=.092+j*.1933
    b.line(M,north(x,24.538,.572),north(x,24.654,.13),.057,5,j%2?tile:roof)
  }
  band(b,north,0,N.w,[[24.369,.448],[24.417,.603],[24.504,.634],[24.544,.577],[24.561,.211]],iron)
}

