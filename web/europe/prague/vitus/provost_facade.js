// Third courtyard. All panel and opening coordinates here are hundredths
// of a metre, left to right on the orthorectified views M11 and M0/Q52.
// Openings in the leftmost two axes of M11 were sealed before the photo.
import {mix} from './mesh.js'

const top=84.985, height=y=>top-y*.01
const west={
  texture:'provWest',width:2440,
  main:[[253,1],[566,1],[888],[1202],[1578],[1883],[2182]],
  middle:[393,634],upper:[38,140],small:[836,933],
  low:[[257,1],[885],[1568],[2174]],
  basement:[1563,2137],
  courses:[[144,158,.083],[251,271,.075],[740,765,.044]],
}
const south={
  texture:'provSouth',width:2163,
  main:[[310],[721],[1149],[1499],[1874]],
  middle:[398,637],upper:[50,148],small:[838,975],
  low:[[318],[723],[1158],[1500],[1877]],basement:[],
  courses:[[154,168,.081],[255,272,.073],[738,761,.046]],
}

function wall(b,f,face,door) {
  const {texture:key,width,main,middle:[m0,m1],upper:[u0,u1],small:[s0,s1]}=face
  const at=(x,y,d)=>f(x*f.w/width,height(y),d)
  const uv=(x,y)=>[x/width,y/1224]
  const panel=(x,a,y,c,d,shade=1)=>{
    if(a<=x||c<=y)return
    b.face(key,at(x,y,d),at(a,y,d),at(a,c,d),at(x,c,d),shade,
      [uv(x,y),uv(a,y),uv(a,c),uv(x,c)])
  }
  function reveal(x,a,y,c,lo,hi,shade=.83){
    const section=[[x,y],[a,y],[a,c],[x,c]]
    for(let i=0;i<4;i++){
      const [u,v]=section[i],[p,q]=section[(i+1)%4]
      b.face(key,at(u,v,lo),at(p,q,lo),at(p,q,hi),at(u,v,hi),shade,
        [uv(u,v),uv(p,q),uv(p,q),uv(u,v)])
    }
  }
  function band(x,a,y,c,d,shade=1) {
    panel(x,a,y,c,d,shade)
    reveal(x,a,y,c,-.008,d)
  }
  // Split the actual wall at every window and at the wood doorway. A
  // single box would leave the original panes floating over the reveals.
  const holes=[]
  const opening=(x,w,y,c,depth,blind,kind)=>holes.push({
    x:x-w*.5,a:x+w*.5,y,c,depth:blind?.029:depth,kind:blind?'blind':kind})
  for(const [x,blind]of main) {
    opening(x,134,m0,m1,.203,blind,'main')
    opening(x-1,132,u0,u1,.179,blind,'attic')
  }
  for(const [x,blind]of face.low)opening(x,132,s0,s1,.157,blind,'low')
  for(const x of face.basement)opening(x,78,1027,1081,.128,0,'vent')
  if(door)holes.push({x:1102,a:1274,y:804,c:1100,kind:'door'})
  const lines=[...new Set([0,1224,...holes.flatMap(k=>[k.y,k.c])])].sort((a,d)=>a-d)
  for(let i=1;i<lines.length;i++){
    const y=lines[i-1],c=lines[i]
    const row=holes.filter(k=>k.y<=y&&k.c>=c).sort((a,d)=>a.x-d.x)
    let pos=0
    for(const h of row){
      panel(pos,h.x,y,c,0)
      pos=h.a
    }
    panel(pos,width,y,c,0)
  }
  for(const {x,a,y,c,depth,kind}of holes){
    if(kind==='door')continue
    panel(x,a,y,c,-depth,.96)
    reveal(x,a,y,c,-depth,.023,.78)
    const upper=kind==='attic'
    const mainBay=kind==='main'
    const blind=kind==='blind'
    if(kind!=='vent'){
      const w=mainBay||blind?12:6
      band(x-w,x,y-w,c+4,.042)
      band(a,a+w,y-w,c+4,.042)
      band(x,a,y-w,y,.042)
      band(x-w-3,a+w+3,c,c+5,.076,.98)
    }
    if(blind||kind==='vent')continue
    const cx=(x+a)*.5,lo=-depth,hi=lo+.044
    b.prism('sash',f,cx*.01-.019,cx*.01+.019,height(c),height(y),lo,hi,.91)
    for(const t of mainBay?[.39,.63,.84]:upper?[.53]:[.49]){
      const h=height(mix(y,c,t))
      b.prism('sash',f,x*.01,a*.01,h-.013,h+.013,lo,hi,.92)
    }
  }
  for(const [u]of main){
    // Separate profiles at the window heads, including the two blocked
    // axes on the western wall. Preserve the red painted panels between.
    for(const [a,d,w,h]of [[0,7,99,.21],[7,16,94,.181],[16,29,88,.14],[29,33,86,.078]]){
      const y=door?304:315
      band(u-w,u+w,y+a,y+d,h)
    }
    band(u-86,u+86,m1+5,m1+11,.103,.96)
  }
  for(const [y,c,d]of face.courses)band(0,width,y,c,d)
  // Dressed stone plinth above the sloping granite of the court.
  b.prism('foundation',f,0,f.w,72.025,72.939,-.034,.064,.87)
  b.prism('foundation',f,0,f.w,72.939,72.984,-.034,.094,1.12)
  if(door)portal(b,f)
}

function portal(b,f) {
  // M16 is a separate, higher-resolution view of this doorway. Coordinates
  // are native pixels in the 485 by 629 crop. The inscription, crest and
  // hinged door panels remain on different planes at close range.
  const pos=(x,y,d)=>f(11.864+(x-201)*.00807,74.229+(609-y)*.00794,d)
  const uv=(x,y)=>[x/485,y/629]
  const hi=(x,y)=>[x/400,y/267]
  function plane(x,a,y,c,d,shade=1){
    const upper=c<=267&&a<=400,t=upper?hi:uv
    b.face(upper?'arms':'portal',pos(x,y,d),pos(a,y,d),pos(a,c,d),pos(x,c,d),shade,
      [t(x,y),t(a,y),t(a,c),t(x,c)])
  }
  function relief(x,a,y,c,d,lo=0,shade=1){
    plane(x,a,y,c,d,shade)
    const p=[[x,y],[a,y],[a,c],[x,c]]
    for(let i=0;i<4;i++){
      const [u,v]=p[i],[s,t]=p[(i+1)%4]
      b.face('portal',pos(u,v,d),pos(s,t,d),pos(s,t,lo),pos(u,v,lo),.7,
        [uv(u,v),uv(s,t),uv(s,t),uv(u,v)])
    }
  }
  plane(87,316,253,615,-.122,.91)
  for(const x of [116,222]){
    for(const [a,c]of [[289,326],[353,422],[449,518],[542,587]]){
      relief(x,x+60,a,c,-.104,-.121)
      relief(x+4,x+56,a+5,c-5,-.085,-.104,1.08)
    }
  }
  relief(49,97,213,612,.132,-.124)
  relief(305,354,213,612,.132,-.124)
  relief(55,338,166,260,.122,-.12)
  relief(95,307,165,246,.176,.12)
  relief(93,309,246,262,.205,.12)
  relief(88,97,256,608,.177,.131)
  relief(305,315,256,608,.177,.131)
  for(const [x,a]of [[22,139],[263,378]]){
    relief(x,a,131,145,.304,.115)
    relief(x+7,a-6,145,159,.272,.115)
    relief(x+11,a-12,159,177,.194,.115)
  }
  // The pediment is split either side of the raised shield and mitre.
  for(const s of [-1,1]){
    const coord=(u,v)=>{
      const h=120-63*u-11*Math.sin(u*Math.PI)
      const w=177-118*u
      return [200+s*w,h+v*(131-h)]
    }
    b.grid('arms',15,3,(u,v)=>pos(...coord(u,v),.221+.049*(1-v)),
      (u,v)=>hi(...coord(u,v)))
  }
  b.grid('arms',23,18,(u,v)=>{
    const x=114+172*u,y=47+136*v
    return pos(x,y,.243+.129*Math.sin(Math.PI*u)*Math.sin(Math.PI*v))
  },(u,v)=>hi(114+172*u,47+136*v))
  relief(354,377,394,451,.061)
  relief(382,424,394,420,.04)
  relief(385,419,317,351,.031)
}

export function westAndSouth(b,front,side) {
  wall(b,front,west,true)
  wall(b,side,south,false)
}
