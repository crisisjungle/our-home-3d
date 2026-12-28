const path=require('node:path')
const {buildSync}=require('esbuild')
const assert=require('node:assert/strict')
const T=require('three')
const root=path.resolve(__dirname,'../../../..')
const {outputFiles:[code]}=buildSync({
 stdin:{contents:"export {chapels} from './web/europe/inside/chapels.js'",resolveDir:root},
 bundle:true,platform:'node',format:'cjs',target:'es2022',external:['three'],write:false,
 loader:{'.webp':'empty','.bin':'binary'}
})
const mod={exports:{}}
Function('module','exports','require',code.text)(mod,mod.exports,require)
const group=new T.Group()
const mat=new T.MeshBasicMaterial({side:T.DoubleSide})
mod.exports.chapels(group,new Proxy({},{get:()=>mat}))
const pieces=group.children.filter(x=>x.name.startsWith('南'))
const tri=new T.Triangle(),ray=new T.Raycaster()
const cast=(pt,dir)=>{ray.set(new T.Vector3(...pt),new T.Vector3(...dir).normalize());return ray.intersectObjects(pieces)}

const skins=pieces.map(obj=>({kind:obj.name.split(' / ')[1],g:obj.geometry}))
let vertices=0,triangles=0,probes=0,volumeTriangles=0
for(const {kind,g} of skins){
  const {position:p,uv}=g.attributes
  vertices+=p.count;triangles+=g.index.count/3
  for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite),kind)
  if(!['ashlar','stone','baseCourse','iron','gold','alloy'].includes(kind)){
    assert(uv.array.every(v=>v>=0&&v<=1),kind+' escaped the atlas')
  }
  const edges=new Map(),I=g.index.array
  const volume=kind.includes('雕')
  if(volume)volumeTriangles+=g.index.count/3
  for(let i=0;i<I.length;i+=3){
    const a=I[i],b=I[i+1],c=I[i+2]
    tri.setFromAttributeAndIndices(p,a,b,c)
    assert(tri.getArea()>1e-9,kind+' degenerate face '+i/3)
    if(volume)for(const [x,y] of [[a,b],[b,c],[c,a]]){
      const key=Math.min(x,y)*p.count+Math.max(x,y)
      edges.set(key,(edges.get(key)||0)+(x<y?1:-1))
    }
  }
  for(const sum of edges.values())assert.equal(sum,0,'Open edge in '+kind)
}
assert(triangles<128000)
assert(volumeTriangles>30000)
assert(vertices<82000)
const P=(u,y,d)=>[97.6-u,y,d]
const W=pt=>[97.6-pt.x,pt.y,pt.z]
const from=(a,b)=>cast(P(...a),[-b[0]+a[0],b[1]-a[1],b[2]-a[2]])
const kind=h=>h?.object.name.split(' / ')[1]
function check(a,b,material,d=Infinity){
  const h=from(a,b)[0]
  probes++
  assert(kind(h)===material&&h.distance<d,'Unexpected '+kind(h)+' from '+a+' to '+b)
}
function pane(j,s,h,d){
  if(j===0)return [s,h,44.379]
  const r=Math.hypot(2.624,4.12)
  return [j*(4.632+4.12/r*d+2.624/r*s),h,41.992+2.624/r*d-4.12/r*s]
}
for(const j of [-1,0,1]){
  for(const lane of [-1,0,1]){
    const u=lane*(j?.8957:.80133)
    for(const h of j?[7.28,9.721,11.1,13.24,15.317,17.714,19.45]:[15.79,16.65,18.286,19.48]){
      const a=j?pane(j,u,h,-1.35):[u,h,42.84],b=pane(j,u,h,.383)
      check(a,b,'bonoGlass',1.8)
    }
  }
}
for(let i=0;i<9;i++)for(let j=0;j<7;j++){
  const x=-4.17+i*1.037,y=5.811+j*3.184
  const h=from([0,1.645,23.36],[x,y,41.811])[0]
  assert(h&&h.distance<35,'Unsealed sanctuary '+x+' '+y)
  probes++
}
// Five fields returning behind the east and west jambs.
for(const dir of [-1,1])for(const h of [4.01,7.584,10.836,14.28,17.836]){
  check([dir*3.922,h,40.302],[dir*5.301,h,40.302],'bonoRelief',1.375)
}
for(const dir of [-1,1]){
  check([dir*3.324,1.69,37.01],[dir*3.324,1.69,40.641],'bonoRelief')
  check([dir*1.83,5.327,40.01],[dir*1.83,5.327,42.133],'bono')
}
// The gate must have no solid top rail crossing eye level.
const view=from([0,1.63,30.801],[0,1.63,40.586])[0]
assert(view.distance>9&&view.distance<10.1)
for(let i=0;i<4;i++){
  const q=cast(P(.25,1.1,33.314-(i+.5)*.34),[0,-1,0])[0]
  assert(Math.abs(q.point.y-.631*(1-i/4))<.005)
}
probes+=5

// Locate on actual model surfaces. The camera model and historical
// geometry used as the baseline are described alongside the clicks.
const statues='祭坛群像和拱肩雕刻',group3='主教与两侧群雕'
const controls={
  arch:['wings',0,27.196,37.64],boss:['wings',0,26.936,39.932],
  centralHead:['bonoGlass',0,22.712,44.379],centralFoot:['bonoGlass',1.202,14.153,44.379],
  centralFrame:['bonoGlass',1.202/3,14.153,44.379],centralLane:['bonoGlass',2.404/3,20.786,44.379],
  wallCap:['stone',3.309,20.079,43.834],
  sideInner:['bonoGlass',...pane(1,-1.3435,6.218,.383)],
  sideOuter:['bonoGlass',...pane(1,1.3435,6.218,.383)],
  sidePeak:['bonoGlass',...pane(1,0,22.977,.383)],
  wallCapFront:['stone',4.96,20.352,37.64],
  top:[statues,0,12.633,41.598],pilgrim:[statues,1.846,12.506,41.779],
  outer:[statues,2.683,11.918,42.057],outerFeet:[statues,2.521,10.193,42.057],
  pilgrimFeet:[statues,1.862,10.224,41.779],
  summit:['bonoRelief',0,10.106,41.227],archEnd:['bonoRelief',2.553,9.001,41.298],
  plaque:[statues,0,8.611,41.24],wing:['bonoRelief',3.038,8.495,41.535],
  frame:['stone',0,7.34,41.579],cap:['bono',1.83,7.181,41.434],capBack:['bono',2.501,7.06,41.899],
  base:['bono',1.83,3.505,41.434],baseBack:['bono',2.501,3.505,41.899],
  mitre:[group3,-.165,6.91,41.995],crook:['gold',.568,6.944,41.509],
  pedestal:['stone',0,3.445,41.478],
  angel:[statues,1.166,4.914,41.265],angelFeet:[statues,1.159,3.392,41.265],
  headL:[group3,-3.244,5.083,40.455],headR:[group3,3.378,5.075,40.482],
  socles:['stone',3.324,2.46,39.969],
  ledge:['stone',0,2.128,40.429],apron:['bonoRelief',0,1.932,40.451]
}
const measured={},probe=new T.Vector3()
for(const [key,[label,...coords]]of Object.entries(controls)){
  const target=new T.Vector3(...P(...coords))
  const {g}=skins.find(r=>r.kind===label)
  const I=g.index.array
  let closest=Infinity,q
  for(let i=0;i<I.length;i+=3){
    tri.setFromAttributeAndIndices(g.attributes.position,I[i],I[i+1],I[i+2])
    tri.closestPointToPoint(target,probe)
    const d=probe.distanceTo(target)
    if(d<closest){closest=d;q=W(probe)}
  }
  assert(closest<.247,'Missing control '+key+' '+closest)
  measured[key]=q.map(x=>+x.toFixed(5))
}
const result={triangles,vertices,probes,volumeTriangles}
if(process.argv.includes('--points'))result.measured=measured
console.log(JSON.stringify(result))
