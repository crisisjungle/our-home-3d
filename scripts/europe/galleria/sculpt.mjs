// node scripts/europe/galleria/sculpt.mjs
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {bake} from '../milan/occlude.mjs'
import {bronzeFigure,marbleLion} from '../../../web/europe/place/sculpt.js'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const work='/tmp/ai-runs/home/europe/galleria/equestrian/'
const out=fileURLToPath(new URL('../../../web/europe/place/',import.meta.url))
const models={bronze:bronzeFigure,north:m=>marbleLion(-1,m),south:m=>marbleLion(1,m)}
mkdirSync(work,{recursive:true})
if(!process.env.KEEP_CAST){
  for(const [id,create] of Object.entries(models)){
    const raw=create(),vertices=[],faces=[],colors=[]
    for(const [a,b,i,j] of raw.userData.cast){
      const d=vertices.length-a
      for(let k=a;k<b;k++){
        vertices.push(Array.from(raw.attributes.position.array.slice(3*k,3*k+3)))
        colors.push(Array.from(raw.attributes.color.array.slice(3*k,3*k+3)))
      }
      for(let k=i;k<j;k+=3)faces.push(Array.from(raw.index.array.slice(k,k+3),v=>d+v))
    }
    writeFileSync(work+id+'-model.json',JSON.stringify({vertices,faces,colors}))
  }
  execFileSync('blender',['-b','-t','4','--factory-startup','--python-exit-code','1','-P','scripts/europe/galleria/smooth.py','--',work],{stdio:'inherit'})
}
const colours={}
for(const [id,create] of Object.entries(models)){
  const mesh=readFileSync(work+id+'.bin')
  writeFileSync(out+'cast-'+id+'.bin',mesh)
  const g=create(mesh)
  const pos=g.attributes.position.array
  g.computeBoundingBox()
  assert(pos.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite))
  assert.equal(g.index.count%3,0)
  assert(pos.every(x=>Math.abs(x)<7))
  const transfer=new Float32Array(pos.length*2)
  for(let i=0;i<pos.length;i+=3){
    transfer.set(pos.subarray(i,i+3),2*i)
    transfer.set(g.attributes.normal.array.subarray(i,i+3),2*i+3)
  }
  writeFileSync(work+id+'-normals.f32',transfer)
  if(id==='bronze'){
    assert(Math.abs(g.boundingBox.max.y-5.55)<.004)
    assert(Math.abs(g.boundingBox.min.y)<.01)
    assert(g.boundingBox.max.z>2&&g.boundingBox.min.z<-1)
  }
  const q=bake(g,false,15,88)
  const bytes=new Uint8Array(Math.ceil(q.length/2))
  for(let j=0;j<q.length;j++)bytes[j>>1]|=q[j]<<(4*(j%2))
  colours[id]=Buffer.from(bytes).toString('base64')
  console.log(id,pos.length/3,'vertices',g.index.count/3,'triangles',bytes.length,'baked bytes')
}
writeFileSync(new URL('../../../web/europe/place/sculpt-ao.json',import.meta.url),JSON.stringify(colours)+'\n')

execFileSync(process.env.PYTHON||'python3',['-B','scripts/europe/galleria/patina.py',work],{stdio:'inherit'})
writeFileSync(out+'patina.json',readFileSync(work+'patina.json'))
