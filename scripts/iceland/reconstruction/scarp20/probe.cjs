const fs=require('node:fs'),path=require('node:path')
const base=process.env.SCARP_ROOT||path.resolve(__dirname,'../../../..')
const out=process.argv[2]
fs.mkdirSync(out,{recursive:true})
const entries=`
  export {createGround} from './ground.js'
  export {makeFalls,riverHeight} from './falls.js'
  export {peatBank} from './peat.js'
  export {batch} from '../outside-art.js'
  export {roads} from './settlement.js'
  export {Scene} from 'three'`
const {buildSync}=require('module').createRequire(base+'/bundle.cjs')('esbuild')
const bundle=buildSync({stdin:{contents:entries,resolveDir:base+'/web/iceland'},format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {makeFalls,riverHeight,peatBank,createGround,Scene,batch,roads}=mod.exports
const ground=createGround()
const dump=(name,ar)=>fs.writeFileSync(path.join(out,name),Buffer.from(ar.buffer,ar.byteOffset,ar.byteLength))
const scene=new Scene()
const h=[]
for(let n=100;n>= -20;n-=.5)for(let e= -6;e<=97;e+=.5) h.push(ground.elevation(e,n))
dump("surface.bin",Float32Array.from(h))
const flow=makeFalls(scene,{},ground);flow.setStage(0)
peatBank(scene,{},ground)
const route=batch();roads(route,ground,{drive(){}});scene.children.push({name:'road',geometry:route.geometry()})
const mapping=[['road','D'],['河床','R'],['两级','J'],['回流','W'],['北潭 · 蚀','E'],['北潭 · 玄','K'],['步道岩台','C'],['坡脚崩积','F'],['坡根与褐草','A']]
for(const [tag,key]of mapping){
 const mesh=scene.children.find(o=>o.name.includes(tag))
 if(!mesh)throw Error('Missing bank geometry '+tag)
 const g=mesh.geometry,P=g.attributes.position,I=g.index
 const tri=[]
 for(let i=0;i<(I?I.count:P.count);i+=3){
   const a=I?I.getX(i):i,e=-P.getX(a),n=P.getZ(a),z=P.getY(a)
   if(e<3||e>36||n< -8||n>29||z<6||z>27)continue
   for(let j=0;j<3;j++){
    const k=I?I.getX(i+j):i+j
    tri.push(-P.getX(k),P.getZ(k),P.getY(k))
   }
 }
 dump(key+".bin",Float32Array.from(tri))
 if('CFA'.includes(key)){
   let count=0,minimum=1e6
   for(let j=0;j<tri.length;j+=9){
     for(const [r,s,t] of [[1,0,0],[0,1,0],[0,0,1],[1/3,1/3,1/3],[.5,.5,0],[0,.5,.5],[.5,0,.5]]){
       const x=tri[j]*r+tri[j+3]*s+tri[j+6]*t
       const z=tri[j+1]*r+tri[j+4]*s+tri[j+7]*t
       const y=tri[j+2]*r+tri[j+5]*s+tri[j+8]*t
       const margin=riverHeight(x,z)-y
       if(!Number.isFinite(margin)||margin<=0)throw Error('Missing dry-bank clearance at '+[x,z,y])
       minimum=Math.min(minimum,margin)
       count++
     }
   }
   console.log(tag,tri.length/9,count,minimum)
 }
 if(key==='A'){
   dump('roots.bin',P.array)
 }

}
for(const stage of [1,2]){
 flow.setStage(stage)
 for(const [tag,key]of [['回流','W'],['两级','J']]){
   const m=scene.children.find(o=>o.name.includes(tag)),P=m.geometry.attributes.position,I=m.geometry.index
   const tri=[]
   for(let i=0;i<(I?I.count:P.count);i+=3){
     const a=I?I.getX(i):i,e=-P.getX(a),n=P.getZ(a)
     if(e<3||e>36||n< -8||n>29)continue
     for(let j=0;j<3;j++){
       const k=I?I.getX(i+j):i+j
       tri.push(-P.getX(k),P.getZ(k),P.getY(k))
     }
   }
   dump(key+stage+'.bin',Float32Array.from(tri))
 }
}
