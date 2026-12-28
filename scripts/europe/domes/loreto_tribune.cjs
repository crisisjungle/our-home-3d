// Offline geometry checks and optional skylight rebuild for the
// Loreto drum only. The browser and the baker import the same generator.
const fs=require('node:fs'),path=require('node:path'),T=require('three')
const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const {execFileSync}=require('node:child_process')
const {deflateSync}=require('node:zlib')
const dir=path.resolve(__dirname,'../../../web/europe/domes')
const {outputFiles}=buildSync({stdin:{resolveDir:dir,contents:`
  export {Carving} from './stonework.js'
  export {loretoOctagon,loretoFront} from './loreto-front.js'
  export {loretoLantern} from './loreto-cage.js'
  export {loretoBell} from './loreto-bell.js'
  export {fingerprint} from '../milan/fingerprint.js'`},
  platform:'node',target:'es2022',format:'cjs',bundle:true,write:false,external:['three'],
  loader:{'.webp':'empty','.bin':'binary'}})
const m={exports:{}}
Function('module','exports','require',outputFiles[0].text)(m,m.exports,require)
const {Carving,loretoOctagon,loretoLantern,loretoBell,fingerprint}=m.exports
const b=new Carving()
const geometry=batch=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(batch.vertices,3))
  g.setIndex(batch.indices)
  g.computeVertexNormals()
  return g
}
const local=new Map()
loretoOctagon(b,(builder,first)=>{
  for(const [key,part]of builder.batches){
    const start=first.get(key)||0
    const points=new Float32Array(part.vertices.slice(start*3))
    if(points.length)local.set(key,{start,n:points.length/3,hash:fingerprint({attributes:{position:{array:points}}})})
  }
})
const expected=[...local.values()].reduce((s,q)=>s+q.n,0)
function bake(dest,rays){
  const folder=path.resolve(dest)
  if(!folder.startsWith('/tmp/ai-runs/'))throw Error('Provide a dated study directory in /tmp/ai-runs')
  if(!Number.isInteger(rays)||rays<8||rays>256)throw Error('Invalid sample count')
  fs.mkdirSync(folder,{recursive:true})
  const temp=fs.mkdtempSync(path.join(folder,'loreto-')),file=k=>path.join(temp,k)
  try{
    loretoLantern(b)
    loretoBell(b)
    const payload=[],out={},fields=[]
    let n=0
    for(const [key,part]of b.batches){
      const g=geometry(part),a=g.attributes
      const {position,normal}=a
      payload.push(new Uint32Array([position.count,g.index.count]),position.array,
        normal.array,new Uint32Array(g.index.array))
      const cut=local.get(key)
      if(cut)out[key]={first:n+cut.start,n:cut.n,hash:cut.hash}
      n+=position.count
    }
    const make=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
    const header=new Uint32Array([b.batches.size,0,0,n,1])
    fs.writeFileSync(file('mesh'),Buffer.concat([header,...payload].map(make)))
    execFileSync('c++',['-O3','-std=c++17','-ffast-math',path.resolve(__dirname,'../prague/mala_light.cpp'),'-o',file('sky')])
    execFileSync(file('sky'),[file('mesh'),file('ao'),String(rays)],{stdio:'inherit'})
    const ao=fs.readFileSync(file('ao')),meta={}
    assert.equal(ao.length,n)
    let offset=0
    for(const [key,cut] of Object.entries(out)){
      const part=ao.subarray(cut.first,cut.first+cut.n)
      fields.push(part)
      meta[key]=[cut.hash,offset,cut.n]
      offset+=cut.n
      const sorted=[...part].sort((a,b)=>a-b)
      console.log(key,cut.n,[.1,.25,.5,.75,.9].map(f=>sorted[Math.floor(f*sorted.length)]))
    }
    assert.equal(offset,expected)
    const prefix=Buffer.from(JSON.stringify(meta))
    const size=Buffer.alloc(4)
    size.writeUInt32LE(prefix.length)
    const data=deflateSync(Buffer.concat([size,prefix,...fields]),{level:9})
    console.log('Loreto',expected,'vertices',data.length,'compressed bytes')
    fs.writeFileSync(path.join(dir,'loreto-sky.bin'),data)
  }finally{fs.rmSync(temp,{recursive:true,force:true})}
}
// Transform a short horizontal ray into the local coordinate system of
// each face. The spatial bins only reduce work. Intersections use the
// triangle itself and the frontmost hit across all material batches.
function rays(i){
  const bins=new Map(),cos=Math.cos(i*Math.PI/4),sin=Math.sin(i*Math.PI/4)
  const index=(z,y)=>256*Math.floor(z*5)+Math.floor(y*5)
  for(const [key,{vertices:v,indices:idx}] of b.batches){
    const point=k=>{
      const j=3*k,x=v[j]-10,z=v[j+2]
      return [x*sin-z*cos,v[j+1],8.566-x*cos-z*sin]
    }
    for(let k=0;k<idx.length;k+=3){
      const [z,y,d]=point(idx[k]),[u,t,a]=point(idx[k+1]),[w,h,c]=point(idx[k+2])
      if(Math.min(d,a,c)>.81||Math.max(d,a,c)<-2.4)continue
      const l=Math.min(z,u,w),r=Math.max(z,u,w),bot=Math.min(y,t,h),top=Math.max(y,t,h)
      if(l>3.55||r< -3.55||top<11||bot>18)continue
      const s=(u-z)*(h-y)-(w-z)*(t-y)
      if(Math.abs(s)<1e-10)continue
      const tri={z,y,d,bz:(h-y)/s,by:(z-w)/s,cz:(y-t)/s,cy:(u-z)/s,da:a-d,dc:c-d}
      for(let x=Math.floor(l*5);x<=Math.floor(r*5);x++){
        for(let j=Math.floor(bot*5);j<=Math.floor(top*5);j++){
          const id=256*x+j
          if(!bins.has(id))bins.set(id,[])
          bins.get(id).push(tri)
        }
      }
    }
  }
  return (z,y)=>{
    let nearest=Infinity
    for(const t of bins.get(index(z,y))||[]){
      const u=(z-t.z)*t.bz+(y-t.y)*t.by
      const w=(z-t.z)*t.cz+(y-t.y)*t.cy
      if(u< -1e-7||w< -1e-7||u+w>1+1e-7)continue
      const d=t.d+u*t.da+w*t.dc
      if(d>=-2.4&&d<=.81)nearest=Math.min(d,nearest)
    }
    return nearest
  }
}
function verify(){
  const live=new Carving()
  m.exports.loretoFront(live)
  loretoBell(live)
  assert.equal(loretoOctagon(live),expected,'Stale sky field. Rebuild it for the new positions.')
  for(const part of live.batches.values()){
    assert.ok(part.vertices.every(Number.isFinite))
    assert.ok(part.colors.length===part.vertices.length&&part.colors.every(Number.isFinite))
    assert.ok(part.uvs.length*3===part.vertices.length*2&&part.uvs.every(Number.isFinite))
    assert.ok(part.indices.every(j=>Number.isInteger(j)&&j>=0&&3*j<part.vertices.length))
  }
  const stats={skyVertices:expected,rays:0,panes:0,mullions:0,balusters:0,conchSamples:0}
  let worst=0
  for(let i=0;i<8;i++){
    const hit=rays(i)
    const check=(z,y,depth,tol=.0001)=>{
      const v=hit(z,y)
      assert.ok(Math.abs(v-depth)<tol,`Bay ${i}, z=${z}, y=${y} returned ${v}, expected ${depth}`)
      return Math.abs(v-depth)
    }
    // Stay inside each face. The lantern above and roof below have
    // intentionally open passages and are outside this coverage test.
    for(let j=-44;j<=44;j++)for(let k=0;k<88;k++){
      const z=j*.079,y=11.104+k*.078
      assert.ok(Number.isFinite(hit(z,y)),`Open face ${i} at z=${z}, y=${y}`)
      stats.rays++
    }
    if(i%2){
      for(const t of [-2.21,-.45,0,.2,.4,.65,.8]){
        for(let j=-5;j<=5;j++){
          const z=.096*j,r=(z/.667)**2+Math.max(t,0)**2
          if(r>.762)continue
          const y=16.297+(t<0?t:t*.70)
          worst=Math.max(worst,check(z,y,.535*Math.sqrt(1-r)-.021,.013))
          stats.conchSamples++
        }
      }
      if(i===3||i===5)check(0,12.14,i===3?.411:.117)
    }else{
      const main=i===4,lo=main?13.699:13.84,hi=main?16.219:16.292
      const n=main?5:4,dy=(hi-lo)/n,dx=(main?2.119:2.126)/4
      for(let j=0;j<n;j++){
        // The balustrade conceals the bottom of the first pane.
        const y=main&&!j?14.085:lo+dy*(j+.5)
        for(let k=0;k<4;k++){
          check((k-1.5)*dx,y,.102)
          stats.panes++
          if(k){
            check((k-2)*dx,y,.0055)
            stats.mullions++
          }
          if(j)check((k-1.5)*dx,lo+dy*j,-.0175)
        }
      }
      if(main){
        for(const s of [-1,1]){
          for(const z of [.336,.611,.881]){
            assert.ok(hit(z*s,13.232)<-.79)
            stats.balusters++
          }
          for(const z of [.472,.746])check(z*s,13.232,-.358)
          assert.ok(hit(.68*s,17.637)<-.48&&hit(.68*s,16.865)<-.36)
          assert.ok(hit(.68*s,17.218)>-.11)
          check(s*1.606,14.045,-.027)
        }
      }else{
        check(0,17.149,-.108)
        if(i===6)for(const s of [-1,1])check(s*1.855,14.064,-.027)
      }
    }
  }
  console.log({...stats,maxConchMeshErrorMm:+(1000*worst).toFixed(3)})
}
if(process.argv[2]==='--bake')bake(process.argv[3],Number(process.argv[4]||192))
else verify()
