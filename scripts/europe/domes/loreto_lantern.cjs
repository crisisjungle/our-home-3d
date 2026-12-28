const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {buildSync}=require('esbuild'),T=require('three')
const {execFileSync}=require('node:child_process')
const {deflateSync}=require('node:zlib')
const baking=process.argv[2]==='--bake'
const dir=path.resolve(__dirname,'../../../web/europe/domes')
const {outputFiles}=buildSync({stdin:{resolveDir:dir,contents:`
  export {Carving} from './stonework.js'
  export {loretoLantern} from './loreto-cage.js'
  export {fingerprint} from '../milan/fingerprint.js'`},
  platform:'node',target:'es2022',format:'cjs',bundle:true,write:false,external:baking?['three','*.bin']:['three'],
  loader:{'.webp':'empty','.bin':'binary'}})
const m={exports:{}}
Function('module','exports','require',outputFiles[0].text)(m,m.exports,id=>baking&&id.endsWith('.bin')?null:require(id))
const {Carving,loretoLantern,fingerprint}=m.exports

const geometry=({vertices,indices})=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// Local skylight, with the same hemispherical integration used for
// the tribune. Nothing higher than the lantern itself blocks its sky.
function bake(dest,rays){
  const folder=path.resolve(dest)
  if(!folder.startsWith('/tmp/ai-runs/'))throw Error('Specify a dated directory below /tmp/ai-runs')
  if(!Number.isInteger(rays)||rays<8||rays>256)throw Error('Invalid sample count')
  fs.mkdirSync(folder,{recursive:true})
  const temp=fs.mkdtempSync(path.join(folder,'lantern-')),file=k=>path.join(temp,k)
  try{
    const b=new Carving()
    loretoLantern(b,false,false)
    let n=0
    const payload=[],meta={}
    for(const [key,part]of b.batches){
      const g=geometry(part),{position,normal}=g.attributes
      payload.push(new Uint32Array([position.count,g.index.count]),position.array,
        normal.array,new Uint32Array(g.index.array))
      meta[key]=[fingerprint(g),n,position.count]
      n+=position.count
    }
    const header=new Uint32Array([b.batches.size,0,0,n,1])
    fs.writeFileSync(file('mesh'),Buffer.concat([header,...payload].map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))))
    execFileSync('c++',['-O3','-std=c++17','-ffast-math',path.resolve(__dirname,'../prague/mala_light.cpp'),'-o',file('sky')])
    execFileSync(file('sky'),[file('mesh'),file('ao'),String(rays)],{stdio:'inherit'})
    const ao=fs.readFileSync(file('ao'))
    assert.equal(ao.length,n)
    const prefix=Buffer.from(JSON.stringify(meta)),size=Buffer.alloc(4)
    size.writeUInt32LE(prefix.length)
    const data=deflateSync(Buffer.concat([size,prefix,ao]),{level:9})
    fs.writeFileSync(path.join(dir,'loreto-cage-sky.bin'),data)
    console.log(n,'vertices',data.length,'compressed bytes')
  }finally{fs.rmSync(temp,{recursive:true,force:true})}
}

if(baking)bake(process.argv[3],Number(process.argv[4]||192))

// Horizontal lines of sight in an eye's radial frame. Index candidates
// in local Z and Y. Use barycentric coordinates for the actual hit.
function radial(b,i){
  const c=Math.cos(i*Math.PI/4),s=Math.sin(i*Math.PI/4),bins=new Map()
  const cell=(z,y)=>Math.floor(8*z)*512+Math.floor(8*y)
  for(const {vertices:v,indices}of b.batches.values()){
    const point=j=>{
      const x=v[3*j]-10,z=v[3*j+2]
      return [x*s-z*c,v[3*j+1],x*c+z*s]
    }
    for(let j=0;j<indices.length;j+=3){
      const [z,y,r]=point(indices[j]),[u,h,q]=point(indices[j+1]),[w,t,d]=point(indices[j+2])
      if(Math.max(r,q,d)<0)continue
      const l=Math.min(z,u,w),a=Math.max(z,u,w),low=Math.min(y,h,t),high=Math.max(y,h,t)
      if(l>3.32||a< -3.32||low>35.5)continue
      const den=(u-z)*(t-y)-(h-y)*(w-z)
      if(Math.abs(den)<1e-10)continue
      const tri={z,y,r,x1:(t-y)/den,y1:(z-w)/den,x2:(y-h)/den,y2:(u-z)/den,d1:q-r,d2:d-r}
      for(let k=Math.floor(l*8);k<=Math.floor(a*8);k++){
        for(let m=Math.floor(low*8);m<=Math.floor(high*8);m++){
          const id=k*512+m
          if(!bins.has(id))bins.set(id,[])
          bins.get(id).push(tri)
        }
      }
    }
  }
  return (z,y)=>{
    let hit=0
    for(const t of bins.get(cell(z,y))||[]){
      const a=(z-t.z)*t.x1+(y-t.y)*t.y1,b=(z-t.z)*t.x2+(y-t.y)*t.y2
      if(a< -1e-6||b< -1e-6||a+b>1.000001)continue
      hit=Math.max(hit,t.r+a*t.d1+b*t.d2)
    }
    return hit
  }
}

function verify(far){
  const b=new Carving()
  // Pre-populate a shared map to check offsets when joining other parts.
  const sentinel=[[-1,0,0],[-2,0,0],[-1,0,1]]
  b.surface(sentinel,0xffffff)
  const shaded=loretoLantern(b,far)
  assert.deepEqual(b.batches.get('stone0').colors.slice(0,9),Array(9).fill(1))
  let vertices=-3,triangles=-1
  for(const part of b.batches.values()){
    vertices+=part.vertices.length/3
    triangles+=part.indices.length/3
    assert.ok(part.vertices.every(Number.isFinite))
    assert.ok(part.colors.length===part.vertices.length&&part.colors.every(Number.isFinite))
    assert.ok(part.uvs.length*3===part.vertices.length*2&&part.uvs.every(Number.isFinite))
    assert.ok(part.indices.every(j=>Number.isInteger(j)&&j>=0&&3*j<part.vertices.length))
  }
  assert.equal(shaded,far?0:vertices,'Rebuild the skylight field for the updated geometry.')
  const stats={far,triangles,vertices,shaded,roof:0,aperture:0,arches:0,jambs:0,misses:0}
  for(let i=0;i<8;i++){
    const hit=radial(b,i)
    for(let j=0;j<241;j++){
      const y=22.312+.0313*j
      const radius=8.299*Math.sqrt(1-((y-22.296)/8.04)**2)
      for(let k=-76;k<=76;k++){
        const z=k*.00503*radius
        if(hit(z,y)<1.99){
          if(stats.misses<4)console.log('gap',i,z,y,hit(z,y))
          stats.misses++
        }
        stats.roof++
      }
    }
    for(const [h,r,tilt,depth]of [[24.93,8.137,10,.309],[28.146,5.779,32,.173]]){
      const a=tilt*Math.PI/180
      for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
        const z=k*.041,y=j*.026
        const row=h+y*Math.cos(a)-depth*Math.sin(a)
        const expected=r-y*Math.sin(a)-depth*Math.cos(a)
        assert.ok(Math.abs(hit(z,row)-expected)<.00001,'Lead or hood crossing an aperture')
        stats.aperture++
      }
    }
    for(const z of [-.21,-.102,0,.102,.21]){
      for(let j=0;j<=12;j++){
        const y=32.48+j*.197
        assert.equal(hit(z,y),0,'Blocked arcade')
        assert.ok(hit(z<0?-.388:.388,y)>1.4,'Missing jamb')
        stats.arches++;stats.jambs++
      }
    }
  }
  // Grazing the two lower corners of the arched hood is a separate
  // regression: on the coarse mesh a narrow gap once escaped the grid.
  const eye=new T.Vector3(.62,28.76,-.1)
  const material=new T.MeshBasicMaterial({side:T.DoubleSide})
  const meshes=[...b.batches.values()].map(v=>new T.Mesh(geometry(v),material))
  const ray=new T.Raycaster(eye,new T.Vector3(1,0,0),0,7)
  stats.oblique=0
  for(const s of [-1,1])for(let i=0;i<23;i++)for(let j=0;j<25;j++){
    const v=new T.Vector3(4.012,27.705+j*.007,s*(.288+i*.006))
    ray.ray.direction.copy(v.sub(eye).normalize())
    assert.ok(ray.intersectObjects(meshes,false).length,'Open corner below an upper eye')
    stats.oblique++
  }
  console.log(JSON.stringify(stats))
  assert.equal(stats.misses,0,'Gap in the lead or stonework')
}
if(!baking){verify(false);verify(true)}
