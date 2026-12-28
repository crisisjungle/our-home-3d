// Offline survey of the entrance to the municipal tower, no GPU or fetches.
// Run with node scripts/europe/prague/cupola/threshold.cjs from any cwd.
// The V24 measurements are reprojection residuals of the same photograph
// used in fitting. The IPR road survey records the feet, not the tops.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const T=require('three'),{buildSync}=require('esbuild')
const dir=path.resolve(__dirname,'../../../../web/europe/prague/cupola')
const panel=require(path.join(dir,'panels.json'))
const frame=require('./views.json').find(v=>v.key==='crown24')
const code=buildSync({
  stdin:{resolveDir:dir,contents:"export * from './paving.js'; export {decode,survey} from '../survey.js'"},
  target:'es2022',bundle:true,platform:'node',format:'cjs',external:['three'],write:false,
  loader:{'.bin':'binary','.webp':'empty'}
}).outputFiles[0].text
const api={exports:{}}
Function('module','exports','require',code)(api,api.exports,require)
const {decode,survey,thresholdLevels,paving,pavementHeight,curbLift}=api.exports
const {meshes,header}=decode(fs.readFileSync(path.join(dir,'../data/city.bin')))
const points=meshes.terrain.position,original=points.slice(),changed=new Set()
thresholdLevels(meshes)
const xyz=(p,i)=>p[i]+','+p[i+1]+','+p[i+2]
let copies=0,roadMatches=0
for(let i=0;i<points.length;i+=3)if(original[i+1]!==points[i+1]){
  changed.add(xyz(original,i))
  copies++
}
// A hit would also require rebuilding the road clipping in road.py.
const raw=zlib.inflateSync(fs.readFileSync(path.join(dir,'street.bin')))
for(let offset=0;offset<raw.length;){
  const p=new Float32Array(raw.buffer,raw.byteOffset+offset+4,raw.readUInt32LE(offset)*9)
  for(let i=0;i<p.length;i+=3)if(changed.has(xyz(p,i)))roadMatches++
  offset+=4+p.byteLength
}
const q=survey(meshes,header,[],{pavingMask:false}),g=paving(q.walk)
const walk=(x,z)=>pavementHeight(x,z,q.walk(x,z))
const {position,uv}=g.attributes
const [width,height]=frame.frame
const eye=new T.PerspectiveCamera(frame.fov,width/height,.092,4192)
eye.position.set(...frame.eye)
eye.up.set(...frame.up)
eye.lookAt(...frame.target)
eye.setViewOffset(width,height,frame.hShift*width/2,frame.shift*height/2,width,height)
eye.updateMatrixWorld()
const upper=[],lower=[],front=[],cover=[]
// Read section lines from the actual UV borders of the top and toe, not
// the profile table. Check the four outer corners of the grate separately.
for(let i=0;i<uv.count;i++){
  const p=new T.Vector3().fromBufferAttribute(position,i)
  const v=p.clone().project(eye),pixel=[(1+v.x)*width/2,(1-v.y)*height/2]
  for(const key of ['edge','cover']){
    const [x,y,w,h]=panel.map[key]
    const s=(uv.getX(i)*panel.width-.5-x)/(w-1),t=(uv.getY(i)*panel.height-.5-y)/(h-1)
    if(s<-.0001||s>1.0001||t<-.0001||t>1.0001)continue
    const at=(a,b)=>Math.abs(a-b)<.0001
    if(key==='edge'){
      if(at(t,.60)){upper.push(pixel);front.push([p.x,p.z])}
      if(at(t,.976))lower.push(pixel)
    }else if(at(s,Math.round(s))&&at(t,Math.round(t)))cover[2*Math.round(t)+Math.round(s)]=pixel
  }
}
function trace(line){
  line.sort((a,b)=>a[0]-b[0])
  return x=>{
    const i=line.findIndex(p=>p[0]>=x)
    if(i<=0)throw Error('Profile does not cross '+x)
    const [u,a]=line[i-1],[v,b]=line[i]
    return a+(b-a)*(x-u)/(v-u)
  }
}
const top=trace(upper),toe=trace(lower),edge=trace(front)
const marks=[[0,1183,1201],[49,1185,1202],[165,1191,1207],[275,1197,1211],[346,1198,1216],
  [467,1205,1221],[573,1209,1227],[690,1213,1231],[768,1217,1234],[873,1223,1238],[959,1226,1242]]
const corners=[[473,1103],[551,1103],[485,1118],[567,1118]]
const mm=x=>Math.round(x*1000)/1000
const residuals=a=>({points:a.length,rms:mm(Math.hypot(...a)/Math.sqrt(a.length)),max:mm(Math.max(...a.map(Math.abs)))})
const profile=residuals(marks.flatMap(([x,y,z])=>[top(x)-y,toe(x)-z]))
const grate=residuals(corners.map(([x,y],i)=>Math.hypot(x-cover[i][0],y-cover[i][1])))

// Project every triangle to a 10 mm XZ grid. Use the highest hit to
// account for the metal rim. Record any holes or terrain breaking through.
const w=1255,h=395,x0=-569.82,z0=-143.05,grid=new Float32Array(w*h).fill(-Infinity)
const cell=i=>[(position.getX(i)-x0)*100,(position.getZ(i)-z0)*100,position.getY(i)]
const indices=g.index.array
let degenerate=0
for(let k=0;k<indices.length;k+=3){
  const [x,z,y]=cell(indices[k]),[a,b,c]=cell(indices[k+1]),[d,e,f]=cell(indices[k+2])
  const det=(a-x)*(e-z)-(d-x)*(b-z)
  if(!det){degenerate++;continue}
  const right=Math.min(w-1,Math.max(x,a,d)),end=Math.min(h-1,Math.max(z,b,e))
  for(let i=Math.max(0,Math.ceil(Math.min(x,a,d)));i<=right;i++){
    for(let j=Math.max(0,Math.ceil(Math.min(z,b,e)));j<=end;j++){
      const u=((i-x)*(e-z)-(d-x)*(j-z))/det,v=((a-x)*(j-z)-(i-x)*(b-z))/det
      if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)grid[j*w+i]=Math.max(grid[j*w+i],y+u*(c-y)+v*(f-y))
    }
  }
}
let samples=0,missing=0,buried=0,piercedSill=0,peak=0,centre=0,pavers=0,clearanceError=0
for(let i=0;i<w;i++){
  const x=x0+i/100,inside=x>=-569.778&&x<=-557.358
  const end=inside?edge(x):0
  for(let j=0;j<h;j++){
    const z=z0+j/100,y=walk(x,z),hit=grid[j*w+i]
    const rise=Math.max(Math.abs(y-walk(x+.02,z)),Math.abs(y-walk(x,z+.02)))
    peak=Math.max(peak,rise)
    if(x> -566&&x< -559)centre=Math.max(centre,rise)
    // Skip the 9 cm strip extending beneath the stepped stone plinth.
    if(!inside||z>=end+.021||curbLift(x,z-.09)==null)continue
    samples++
    if(hit===-Infinity){missing++;continue}
    if(hit<q.walk(x,z)+.0006)buried++
    if(x>=-563.61&&x<=-562.46&&z< -142.51&&hit>12.345)piercedSill++
    if(z<end-.05&&x> -569.74&&x< -557.41)pavers=Math.max(pavers,rise)
    clearanceError=Math.max(clearanceError,Math.abs(hit-y-.006))
  }
}
const result={frame:frame.frame,profile,grate,changed:changed.size,copies,roadMatches,
  triangles:indices.length/3,degenerate,samples,missing,buried,piercedSill,
  maxRiseMetresPer2cm:{includingEnds:mm(peak),centre:mm(centre),pavers:mm(pavers)},
  clearanceErrorM:mm(clearanceError),eyeAboveRoadM:mm(eye.position.y-walk(eye.position.x,eye.position.z))}
console.log(JSON.stringify(result,null,2))
if(roadMatches||degenerate||missing||buried||piercedSill||peak>=.20||!samples)process.exitCode=1
