// node scripts/europe/domes/fiore_tamburo_check.cjs
// Offline SW drum check. Project the outer top edge of each support, not
// a point on the photograph baked into the wall. The legacy geometry is
// still used on other sides. Recreate it in this same SW frame as a control.
const {buildSync}=require('esbuild')
const path=require('node:path')
const assert=require('node:assert/strict')
const T=require('three')
const dir=path.resolve(__dirname,'../../../web/europe/domes')
const {outputFiles:[compiled]}=buildSync({stdin:{resolveDir:dir,contents:[
  "export {Carving} from './stonework.js'",
  "export {frieze} from './tamburo.js'",
  "export {pilasters,southwest} from './fiore-tamburo.js'",
].join('\n')},bundle:true,platform:'node',format:'cjs',external:['three'],
target:'es2022',loader:{'.webp':'empty','.bin':'binary'},write:false})
const api={exports:{}}
Function('module','exports','require',compiled.text)(api,api.exports,require)
const {Carving,frieze,pilasters,southwest}=api.exports
const width=2*27.66*Math.sin(Math.PI/8),radius=27.66*Math.cos(Math.PI/8)
function points(legacy){
  const b=new Carving()
  if(legacy)frieze(b,3,width)
  else{pilasters(b,width);southwest(b,width)}
  const p=[]
  let triangles=0
  for(const batch of b.batches.values()){
    const {vertices:v,uvs,indices,colors}=batch
    assert(v.every(Number.isFinite)&&uvs.every(Number.isFinite)&&colors.every(Number.isFinite))
    assert(indices.every(i=>i>=0&&i<v.length/3))
    triangles+=indices.length/3
    for(let i=0;i<v.length;i+=3)if(v[i+1]>53.72&&v[i+1]<54.5&&Math.abs(v[i+2])<10)
      p.push(v.slice(i,i+3))
  }
  const x=Math.min(...p.map(a=>a[0]))
  const outer=p.filter(a=>a[0]===x),y=Math.max(...outer.map(a=>a[1]))
  const ends=[...new Set(outer.filter(a=>a[1]===y).map(a=>a[2]))].sort((a,b)=>a-b)
  assert.equal(ends.length,24,'Twelve separate corbel caps')
  const z=Array.from({length:12},(_,j)=>(ends[2*j]+ends[2*j+1])*.5)
  return {x,y,z,triangles}
}
const stations=[require('./fiore_south.json'),require('./views.json').find(p=>p.key==='flankF_110'),
  require('./vele.json').find(p=>p.key==='c3_9')]
// Source crops (X0,Y0,display pixels per raw pixel), then raw-to-camera
// reduction. Jebulon and Rhododendrites informed the placement. Dudva's
// top view also informed the upper finish, not the spacing of the stones.
const readings=[
  [1200,2240,1,4,[[258,257],[340,267],[422,277],[505,289],[584,302],[665,310],
    [742,320],[821,331],[897,341],[974,347],[1035,356],[1118,364]]],
  [1960,3020,.92,5211/590,[[251,296],[322,312],[396,331],[469,352],[535,374],[603,388],
    [668,406],[731,423],[791,441],[851,456],[900,471],[965,487]]],
  [1180,2110,1,1/.3,[[162,376],[213,358],[266,340],[317,324],[366,308],[419,290],
    [460,275],[510,259],[553,246],[598,232],[631,219],[681,204]]],
]
const number=x=>Math.round(x*100)/100
const rms=a=>number(Math.hypot(...a)/Math.sqrt(a.length))
function compare({x,y,z,triangles}){
  const result={triangles,x,y}
  for(const [i,v] of stations.entries()){
    const [w,h]=v.size,q=v.camera
    const cam=new T.PerspectiveCamera(q[6],w/h,.135,4930)
    cam.position.fromArray(q)
    if(q.length>=11)cam.up.fromArray(q,8)
    cam.lookAt(...q.slice(3,6))
    cam.setViewOffset(w,h,(v.hShift||0)*w/2,(v.shift||0)*h/2,w,h)
    cam.updateMatrixWorld()
    const [a,b,scale,ratio,marks]=readings[i]
    const offsets=z.map((u,j)=>{
      const point=new T.Vector3(108+(x-radius+u)*Math.SQRT1_2,y,(radius-x+u)*Math.SQRT1_2).project(cam)
      return [(1+point.x)*w/2-(a+marks[j][0]/scale)/ratio,(1-point.y)*h/2-(b+marks[j][1]/scale)/ratio]
    })
    const errors=offsets.map(([s,t])=>Math.hypot(s,t))
    result[v.key]={rms:rms(errors),max:number(Math.max(...errors)),horizontal:rms(offsets.map(v=>v[0]))}
  }
  // Independent row positions in Zairon, Esterno Cupola 1 (CC BY 4.0).
  // At (2100,1770), 1912 x 1530, scale .488. Only the masonry limits
  // at 140 and 825 locate the row. No lens or vertical calibration here.
  const held=[194,249,305,363,417,471,526,581,633,684,726,788]
  const err=z.map((u,j)=>140+685*(.5+u/18.66)-held[j])
  result.zaironHorizontal={rms:rms(err),max:number(Math.max(...err.map(Math.abs)))}
  return result
}
const before=compare(points(true)),after=compare(points(false))
for(const v of stations)assert(after[v.key].rms<before[v.key].rms)
assert(after.zaironHorizontal.rms<before.zaironHorizontal.rms)
console.log(JSON.stringify({before,after},null,2))
