// Six heads on the west front. Dimensions read at the glazing plane in
// the 50 mm view, checked in VitVit's oblique photograph and against the
// lower-tier pattern in GHMP, p. 9. Units are metres on a reference head
// 1.24 m wide. Positive v runs from the impost to the point of the arch.
import {ShapeUtils,Vector2} from 'three'
import {PI,TAU} from '../../domes/stonework.js'
import {archPoint} from '../../tyn/masonry.js'

function curve(n,at){return Array.from({length:n+1},(_,i)=>at(i/n))}
function sideArch(x,r,h,up=true){
  return curve(20,s=>{
    const [a,v]=archPoint(up?s:1-s,r,h,1.15)
    return [x+a,v]
  })
}
function petals(x,y,r,count,a=0){
  const d=r*(count===4?.442:.481),c=r-d
  return curve(count*12,t=>{
    const s=TAU*t+a,q=TAU*(t-Math.round(t*count)/count)
    const rho=c*Math.cos(q)+Math.sqrt(Math.max(0,d*d-(c*Math.sin(q))**2))
    return [x+rho*Math.cos(s),y+rho*Math.sin(s)]
  }).slice(0,-1)
}
function bez(q){
  return q.flatMap(([u,v,x,y],i)=>{
    const [,,a,b]=q[(i+q.length-1)%q.length]
    return curve(8,t=>[a*(1-t)**2+2*u*t*(1-t)+x*t*t,b*(1-t)**2+2*v*t*(1-t)+y*t*t]).slice(1)
  })
}
function plate(upper){
  // The two lancets are the lower edge of a single stone web. The
  // three cusps and both muchettes reverse between the two storeys.
  const outline=curve(40,s=>archPoint(s,.62,1.239,1.04))
  for(const s of [1,-1])outline.push(...sideArch(s*.31,.29,.388,false))
  const holes=[petals(0,upper?.946:.963,.193,4),petals(0,.46,.159,3,upper?-PI/2:PI/2)]
  const vents=[
    [[-.046,.734],[.046,.734],[0,.674]],
    [[-.066,.229],[.066,.229],[0,.105]],
    [[-.048,1.178],[.048,1.178],[0,1.209]]
  ]
  if(upper){
    // The upper quatrefoil sits in a pointed diamond. Here the two
    // smaller openings are concave triangles with curved lower edges.
    holes.push(bez([[.256,.58,.457,.547],[.43,.722,.314,.855],[.19,.729,.253,.619]]))
    vents.push([[.165,.513],[.213,.588],[.263,.457]])
  }else{
    holes.push(petals(.316,.686,.129,4))
    vents.push([[.256,.514],[.378,.521],[.321,.451]],
      [[.226,.842],[.278,.926],[.338,.868]],
      [[.09,.714],[.135,.754],[.141,.642]])
  }
  holes.push(bez([[.558,.446,.553,.216],[.499,.344,.374,.401],[.449,.472,.508,.548]]))
  if(!upper)holes.push(bez([[.155,.504,.179,.591],[.204,.533,.265,.409],[.204,.394,.189,.381]]))
  holes.push(...vents.splice(3))
  const reflect=q=>q.map(([a,b])=>[-a,b])
  holes.push(...holes.slice(2).map(reflect))
  holes.push(...vents)
  return {outline,holes}
}
const toVec=q=>q.map(([a,b])=>new Vector2(a,b))
function triangulate(upper){
  const {outline,holes}=plate(upper)
  const faces=ShapeUtils.triangulateShape(toVec(outline),holes.map(toVec))
  const pts=[...outline,...holes.flat()]
  const area=q=>Math.abs(ShapeUtils.area(toVec(q)))
  const expected=area(outline)-holes.reduce((s,q)=>s+area(q),0)
  const actual=faces.reduce((t,f)=>t+area(f.map(i=>pts[i])),0)
  if(Math.abs(expected-actual)>1e-6)throw Error('605/13 window web '+[upper,expected,actual])
  return {outline,holes,faces,pts}
}
const heads=[triangulate(false),triangulate(true)]

// Front arris, sloping reveals and the glass on the far side are
// distinct. All the edges of the openings go through the stone plate.
export function webbing(B,y,z,r,h,upper,old,limestone){
  const {outline,holes,faces,pts}=heads[Number(upper)]
  const pos=([u,v],d=.046)=>[d,y+h*v/1.239,z+u*r/.62]
  for(const f of faces)B.surface(f.map(i=>pos(pts[i])),limestone)
  function reveal(q,outer=false){
    const [u,v]=q.reduce(([x,y],[a,b])=>[x+a/q.length,y+b/q.length],[0,0])
    const taper=outer?1:q.length<5?.73:.922
    const p=q.map(([a,b])=>[u+(a-u)*taper,v+(b-v)*taper])
    for(let j=0;j<q.length;j++){
      const k=(j+1)%q.length
      B.surface([pos(q[j]),pos(q[k]),pos(p[k],.073),pos(p[j],.073)],old,null,.97)
      B.surface([pos(p[j],.073),pos(p[k],.073),pos(p[k],.172),pos(p[j],.172)],old,null,.751)
    }
  }
  reveal(outline,true)
  for(const hole of holes)reveal(hole)
  // Projecting roundels in the lower row. In the upper row two
  // narrow cusped triangles flank the pointed outer moulding.
  const rim=(a,b,radius)=>{
    const [x,vy,uz]=pos([a,b])
    B.ring(x+.001,vy,uz,radius,radius,.023,.032,0xc1ab8c,40)
    B.ring(x-.021,vy,uz,radius-.009,radius-.009,.011,.016,limestone,40)
  }
  if(!upper){
    rim(0,.963,.231)
    for(const s of [-1,1])rim(.316*s,.686,.163)
  }else{
    for(const s of [-1,1])for(const m of [-1,1]){
      B.rail(10,t=>pos([s*(.267*t+.012*Math.sin(PI*t)),.946+m*(1-t)*.265],.033),
        .024,limestone,.038,[1,0,0])
    }
  }
  // The radial seams of the four panes run to the inward cusps.
  B.close(()=>{
    for(const P of holes){
      if(P.length<36)continue
      const n=P.length/12
      const c=P.reduce(([x,y],[u,v])=>[x+u/P.length,y+v/P.length],[0,0])
      for(let j=0;j<n;j++)B.beam(pos(c,.187),pos(P[6+j*12],.187),.011,0x58534a,.016,[1,0,0])
      for(let j=0;j<P.length;j+=2)B.beam(pos(P[j],.19),pos(P[(j+2)%P.length],.19),.028,0x635c52,.028,[1,0,0])
    }
  },2)
}
