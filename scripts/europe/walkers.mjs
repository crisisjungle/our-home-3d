// Extract a 32-sample walk from the CC0 skeleton. No Tevy meshes are
// distributed. Run this before visitors.py, with its sibling cache:
// node scripts/europe/walkers.mjs /tmp/ai-runs/home/europe/actors
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import {execFileSync} from 'node:child_process'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import sources from './walkers.json' with {type:'json'}

const work=path.resolve(process.argv[2])
fs.mkdirSync(work,{recursive:true})
const {slug,lod,url,sha256}=sources[0],file=path.join(work,slug+lod+'.glb')
if(!fs.existsSync(file))execFileSync('curl',['--max-time','150','-fsSL','--retry','2',url,'-o',file])
const raw=fs.readFileSync(file)
if(crypto.createHash('sha256').update(raw).digest('hex')!==sha256)throw Error(slug+' digest')
const length=raw.readUInt32LE(12),data=JSON.parse(raw.toString('utf8',20,20+length))
data.materials=[{}]
data.extensionsRequired=data.extensionsRequired.filter(x=>x!=='KHR_texture_basisu')
raw.fill(32,20,20+length)
raw.write(JSON.stringify(data),20,length,'utf8')
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'')
let actor
gltf.scene.traverse(m=>{if(m.isSkinnedMesh)actor=m})
const clips=new T.AnimationMixer(gltf.scene)
const clip=T.AnimationClip.findByName(gltf.animations,'walk')
const action=clips.clipAction(clip)
action.play()
const motion=[]
for(let i=0;i<32;i++){
  action.time=1/30+i*(clip.duration-1/30)/32
  clips.update(0)
  gltf.scene.updateMatrixWorld(true)
  const measures={}
  for(const index of [0,3,5,47,48,49,50,51,52,53,54]){
    const joint=actor.skeleton.bones[index]
    measures[joint.name]=joint.getWorldPosition(new T.Vector3()).toArray()
  }
  motion.push(measures)
}
fs.writeFileSync(path.join(work,'gait.json'),JSON.stringify(motion))
