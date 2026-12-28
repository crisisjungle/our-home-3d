// From the external reconstruction directory:
// node "$B/arc-scan.cjs" <built game.html> [number of samples per stage]
const fs=require('node:fs')
const {resolve}=require('node:path')
const {capture}=require('./gpu-channel.cjs')
const {object,falls,ground}=require('./brink-scan.cjs')
const dir=resolve('work/arc28/measurement')
const [html,raw='145']=process.argv.slice(2)
const frames=Number(raw)
if(!html||!Number.isInteger(frames)||frames<1)throw Error('Provide a build and a positive frame count')
fs.mkdirSync(dir,{recursive:true})
function write(file,data){
  fs.writeFileSync(resolve(dir,file+'.bin'),Buffer.from(new Float32Array(data).buffer))
}
write('rocks',require('./outlet-bed.cjs')({object,ground},[.01,-16.7,10.34],[6.81,-6.31,20.3],-6,15,22))
const regions={}
for(const level of [1,2]){
  falls.setStage(level)
  const {flight,seed,position}=object('雾滴').geometry.attributes
  const drops=[],bounces=[]
  for(let i=0;i<flight.count;i++){
    const v=seed.getZ(i)
    if(v>=0&&v<=2)continue
    const out=v<0?drops:bounces
    out.push(-position.getX(i),position.getZ(i),position.getY(i),-flight.getX(i),
      flight.getY(i),flight.getZ(i),v>2?v-2:v)
  }
  write('fall'+level,drops)
  write('rise'+level,bounces)
  regions['wing'+level]={name:'Kirkjufellsfoss · 两级溪瀑',level,
    box:[1,-15,10.36,6.3,-9.07,20.23],range:[-11.1,-9.39],air:true}
}
capture(html,dir,regions,Array.from({length:frames},(_,i)=>12.01+i*.17179))
  .catch(e=>{console.error(e);process.exitCode=1})

