/* Export only lower-bank triangles. Node ENU metres, exact terrain height on
 * its published 0.5 m lattice. Run in the working directory, never the app. */
const fs=require('node:fs'),{resolve}=require('node:path')
const {buildSync}=require('esbuild')
const {outputFiles}=buildSync({stdin:{contents:`
  export {Scene} from 'three'
  export {createGround} from './ground.js'
  export {makeFalls,riverHeight} from './falls.js'
`,resolveDir:resolve(__dirname,'../../../../web/iceland')},platform:'node',format:'cjs',target:'node20',bundle:true,write:false})
const a={exports:{}}
new Function('module','exports','require',outputFiles[0].text)(a,a.exports,require)
const {createGround,makeFalls,Scene,riverHeight}=a.exports
const folder=process.argv[2]||'work/tides34/before'
const extended=process.argv.includes('--shelf')
const left=extended?40:50
fs.mkdirSync(folder,{recursive:true})
const terrain=createGround(),world=new Scene()
const dynamic=makeFalls(world,{},terrain)
const save=(name,data)=>{
  const bytes=Float32Array.from(data)
  fs.writeFileSync(resolve(folder,name+'.bin'),Buffer.from(bytes.buffer))
}
let ground=[]
for(let n=-15;n<=5;n+=.5)for(let e=left;e<=90;e+=.5)
  ground.push(e,n,terrain.elevation(e,n),riverHeight(e,n))
save('ground',ground)
function mesh(obj,file){
  const {attributes:{position:p,weather},index:f}=obj.geometry
  if(!f)return
  let result=[]
  const outside=([e,n,h])=>e<left||e>90||n< -15||n>5||h<1
  const point=i=>[-p.getX(i),p.getZ(i),p.getY(i),weather?.getW(i)||0]
  for(let i=0;i<f.count;i+=3){
    const a=point(f.getX(i)),b=point(f.getX(i+1)),c=point(f.getX(i+2))
    if(outside(a)&&outside(b)&&outside(c))continue
    result.push(...a,...b,...c)
  }
  save(file,result)
  console.log(file,obj.name,result.length/12)
}
const find=str=>world.children.find(o=>o.name.includes(str))
mesh(find('河床'),'rocks')
for(const [key,name] of [['南岸岩檐','rim'],['南岸草甸','grass']]){
  const item=find(key)
  if(item)mesh(item,name)
}
if(extended){
  const hill=find('南岸草丘')
  if(hill)mesh(hill,'hill')
  const bend=find('南岸弯道')
  if(bend)mesh(bend,'shelf')
  const side=find('南岸侧岩')
  if(side)mesh(side,'outer')
}
for(const stage of [0,1,2]){
  dynamic.setStage(stage)
  mesh(find('回流'),'river'+stage)
  mesh(find('两级'),'sheet'+stage)
  if(extended)mesh(find('贴石径流'),'threads'+stage)
}
