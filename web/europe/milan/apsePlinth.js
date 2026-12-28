// V19 / V20 / V21. Positive depth is outwards from the glass. The
// crest of the repeated under-sill arcade is not the window's spring.
// Unwrap the individual glacis stones on the corresponding choir strips.
import {CAND,EAST_STONE,INCLINED_STONE,TAU,marble,trim,lintel,shade} from './stone.js'
import wall from '../inside/ambulatory/opening.json' with {type:'json'}
const Y=wall.sill,Z=wall.z
const mix=(a,b,t)=>a+t*(b-a)
const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))

// The pitch and registration of the lower band differ in the three
// elevations. See ornamentSurvey.py. Only the central field is complete
// in the photographs. The obscured outer intervals are continued.
const frieze=[[.793,-.21828],[.803015,-.013125],[.796901,-.13381]]
function glacis(b,side,width){
  const axial=side===1,mode=axial?EAST_STONE:INCLINED_STONE+side/2
  const sections=[
    // drop, projection from glass, half width, axial and oblique image rows
    [0,-.033,4.817,1908,1998],[0,.288,4.927,1919,2003],
    [.094,.321,5.178,1933,2011],[.226,.405,5.281,1945,2017],
    [.433,.596,5.401,1967,2024],[.652,.812,5.46,1986,2032],
    [.873,1.049,5.532,2003,2038],[1.076,1.361,5.712,2020,2043],
    [1.141,1.362,5.715,2027,2045]
  ]
  function mapping(row,t,alternate){
    let u=mix(-row[2],row[2],t)
    if(axial)return [.875+u/14.24*.25,1-row[3]/2048]
    // The narrow masked tree on the north sill is outside the stone:
    // borrow only its missing strip from the same course to the left.
    if(alternate)u-=.681
    return [.5+u/13.6,1-row[4]/2048]
  }
  const point=(row,t)=>[mix(-row[2],row[2],t),Y-row[0],row[1]-Z]
  const limits=side===2?[0,.651,.746,1]:[0,1]
  for(let i=1;i<sections.length;i++){
    const hi=sections[i-1],lo=sections[i]
    for(let j=1;j<limits.length;j++){
      const l=limits[j-1],r=limits[j]
      const uv=(k,t)=>mapping(k,t,j===2)
      b.face(point(lo,l),point(lo,r),point(hi,r),point(hi,l),0xffffff,mode,
        [uv(lo,l),uv(lo,r),uv(hi,r),uv(hi,l)])
    }
    for(const t of [0,1]){
      const a=point(hi,t),c=point(lo,t)
      b.face(c,[c[0],c[1],-.81],[a[0],a[1],-.81],a,lintel,CAND)
    }
  }
  // Support the sloping shoulder all the way back to the glazing rebate.
  b.box(0,1.775,-.442,width,5.55,.884,marble)
  b.box(0,Y-.616,-.927,width,1.232,.431,lintel)
  for(const s of [-1,1]){
    const shoulder=width*.5-4.79
    b.box(s*(width*.5-shoulder*.5),Y-.07,-.392,shoulder,.14,.815,lintel)
    const w=width*.5-5.327
    b.box(s*(width*.5-w*.5),5.063,-.403,w,1.271,.833,marble)
    b.box(s*5.644,5.079,-.123,.21,1.239,.381,trim)
  }
  // The outward drip has a fine shadow groove along the underside.
  b.box(0,4.535,.306,width,.153,.739,marble)
  b.box(0,4.433,.238,width,.061,.604,shade)
  b.box(0,4.354,.216,width,.114,.785,trim)
  b.box(0,3.989,.117,width,.676,.476,marble)
  b.box(0,3.614,.104,width,.079,.515,lintel)
}

function pendent(b,x,y,r){
  // The drops in the photographs are worn and irregular. Their outer
  // volume is observed, the small undercut leaf lobes are an estimate.
  if(!b.level){
    b.pin(x,y-.124,.456,.202,r*.43,r,lintel,5)
    return
  }
  const n=b.level===2?12:7
  const profile=[[.133,.37],[.071,.51],[.036,.92],[-.032,1.09],[-.1,.727],[-.128,.316],[-.131,.039]]
  const rings=profile.map(([h,w])=>Array.from({length:n},(_,k)=>{
    const a=k*TAU/n,rho=r*w*(1+.146*Math.cos(5*a+h*8.7))
    return [x+rho*Math.cos(a),y+h,.481+rho*Math.sin(a)]
  }))
  b.skin(rings,lintel,CAND)
  if(b.level===2)b.pin(x,y+.07,.472,.039,.063,.061,trim,7)
}

function trefoil(b,x,w){
  const n=[5,9,16][b.level]
  const h=3.925
  const arc=sample(n,t=>[x-w*.5*Math.cos(t*Math.PI),h+.386*Math.sin(t*Math.PI)])
  // Deep lower moulding. The backing is left visible in the spandrels.
  const rings=b.level?[[.011,.366],[.019,.496],[0,.539],[-.029,.526],[-.051,.402]]:
    [[.005,.416],[-.051,.466]]
  b.skin(rings.map(([delta,z])=>arc.map(([u,v])=>
    [x+(u-x)*(1+delta/.396),v+(v-h)*delta/.386,z])),marble,CAND,false)
  if(!b.level)return
  const side=b.level===2?5:3
  const cheek=s=>sample(side,t=>[x+s*(.232+.128*Math.cos(t*Math.PI)),h+.031+.115*Math.sin(t*Math.PI)])
  const crown=sample(2*side,t=>[x-.141*Math.cos((t*1.49-.245)*Math.PI),h+.143+.141*Math.sin((t*1.49-.245)*Math.PI)])
  const inner=cheek(-1).concat(crown.slice(1,-1),cheek(1).reverse())
  const line=sample(n,t=>[x-.376*Math.cos(t*Math.PI),h+.028+.359*Math.sin(t*Math.PI)])
  b.polygon(line.concat(inner.slice().reverse()),.418,.096,lintel,CAND)
  if(b.level===2)b.band(inner,.471,.011,.028,trim,CAND,false)
}

export function apsePlinth(b,side,width){
  glacis(b,side,width)
  const [step,origin]=frieze[side]
  for(let j=-8;j<=8;j++)trefoil(b,origin+step*j,step)
  for(let j=-8;j<8;j++)pendent(b,origin+(j+.5)*step,3.834,.101+.008*Math.cos(j*2.93))
}

