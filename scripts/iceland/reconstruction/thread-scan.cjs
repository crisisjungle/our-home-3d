// Capture both sides of the narrowing summer jet and the rock, terrain
// and bridge-bank triangles behind it. Run next to the photogrammetry data.
const {mkdirSync,writeFileSync}=require('node:fs')
const {resolve}=require('node:path')
const {object,falls,ground,summerThread}=require('./brink-scan.cjs')
const dir=resolve('work/thread24')
mkdirSync(dir,{recursive:true})
falls.setStage(0)
const shoot=object('两级').geometry
const {uv,position:p,flow:f,inlet}=shoot.attributes
const emitted=new Set(shoot.index.array)
const wet=[]
const stations=new Set()
for(let i=0;i<p.count-1;i++){
  const n=uv.getY(i)
  if(stations.has(n)||n> -9.53||n< -10.7||inlet.getW(i)<0||p.getY(i)<18.7||!emitted.has(i)||
    f.getY(i)!==0||f.getY(i+1)<=0||!emitted.has(i+1))continue
  const profile=[]
  for(let j=i;j<p.count&&uv.getY(j)===n;j++){
    const t=f.getY(j)
    const [east,north]=summerThread(n,t)
    profile.push([-p.getX(j)-east,p.getZ(j)-north,p.getY(j),uv.getX(j),east,north])
    if(t>=1.)break
  }
  if(profile.length!==49)throw Error('Unexpected upper resolution')
  wet.push([n,profile])
  stations.add(n)
}
const triangles=require('./outlet-bed.cjs')({ground,object},[.12,-13.7,10.6],[4.85,-8.7,20.1],-8.5,11,11)
const {jet,launch,position,seed}=object('飞沫').geometry.attributes
const get=(a,i)=>[a.getX(i),a.getY(i),a.getZ(i)]
const beads=[]
for(let i=0;i<jet.count;i++){
  if(launch.getZ(i)<0)beads.push([...get(position,i),...get(jet,i),
    seed.getX(i),seed.getY(i),...get(launch,i)])
}
console.log(wet.length,'lanes,',triangles.length/9,'faces,',beads.length,'droplets')
writeFileSync(resolve(dir,'jets.json'),JSON.stringify({wet,beads}))
writeFileSync(resolve(dir,'rocks.bin'),Buffer.from(new Float32Array(triangles).buffer))

