// Read the meshes that actually go to workshop(). Every side of the
// two-register bracket shares an edge with the next. Check the samples
// between the original survey rows too: it is here that the buds protrude.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=path.resolve(__dirname,'../../../web/europe/inside/ambulatory')
const baseline=process.argv[2]
const grids=[],boxes=[],panels=[]
let triangles=0
const k={
  box:(key,x,y,z,w,h,d)=>boxes.push({key,x,y,z,w,h,d}),
  grid:(key,n,m,P)=>grids.push({key,n,m,P}),
  panel:(key,x,y,z,w,h)=>panels.push({key,x,y,z,w,h}),
  rib(key,points,r,color,n=7){triangles+=2*n*(points.length-1)},
  lathe(key,x,z,profile,n=12){triangles+=2*n*(profile.length-1)}
}
const [pontiffs,paintings]=['pontiffs','paintings'].map(file=>{
  const src=fs.readFileSync(path.join(baseline||dir,file+'.js'),'utf8')
  const result=require('esbuild').buildSync({
    stdin:{contents:src,resolveDir:dir},bundle:true,write:false,platform:'node'
  })
  const mod={exports:{}}
  new Function('module',result.outputFiles[0].text)(mod)
  return mod.exports
})
pontiffs.pontiffs(k,1)
paintings.aiuto(k)
paintings.rose(k)
for(const {n,m,P} of grids){
  triangles+=2*n*m
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)
    assert.ok(P(i/n,j/m).every(Number.isFinite))
}
triangles+=12*boxes.length+2*panels.length
console.log('Martin, Aiuto, Rose triangles',triangles)
assert.ok(triangles<53000)
const sides=grids.filter(q=>q.key==='pontiffs'&&[27,49].includes(q.n)&&q.m>50)
assert.deepEqual(sides.map(q=>q.n),[27,27,49,27,27])
const joints=[]
for(let i=1;i<5;i++){
  const a=sides[i-1],b=sides[i],gap=[]
  let uv=0
  assert.equal(a.m,b.m)
  for(let j=0;j<=a.m;j++){
    const left=a.P(1,j/a.m),right=b.P(0,j/a.m)
    const d=left.map((v,k)=>v-right[k])
    gap.push(Math.hypot(...d.slice(0,3)))
    uv=Math.max(uv,Math.hypot(...d.slice(3,5)))
  }
  const max=Math.max(...gap),open=gap.filter(g=>g>1e-5).length
  joints.push({edge:i,sections:gap.length,open,max_mm:+(max*1000).toFixed(3)})
  assert.ok(uv<1e-8)
  if(!baseline)assert.ok(max<1e-8,'Unsealed Martin bracket edge '+i)
}
console.table(joints)
// Ends of the horizontal top moulding, top and bottom of the inscription.
// Coordinates in the source-image guides in papal.py, southM. Use the
// actual display camera, without an extra EXIF lens correction.
const lip=boxes.filter(q=>q.key==='stone'&&q.y>4.55&&q.y<4.68&&q.w>1.76)
  .sort((a,b)=>b.y+b.h-(a.y+a.h))[0]
const board=grids.find(q=>q.key==='wallArt')
const old=panels.find(q=>q.key==='wallArt'&&q.y>3.5)
const ends=[-1,1].map(s=>[lip.x-s*lip.w/2,lip.y+lip.h,lip.z-lip.d/2])
const points=[ends,...[1,0].map(v=>[0,1].map(u=>board?board.P(u,v).slice(0,3)
  :[old.x-(u-.5)*old.w,old.y+v*old.h,old.z]))]
const T=require('three')
const guides={
  wall190:[572,[73,665,495,664],[83,685,489,681],[69,921,514,920]],
  wall191:[584,[57,754,546,757],[68,782,542,779]],
  wall193:[629,[66,202,554,247],[72,227,550,261],[70,521,583,543]]
}
const cameras=require('../pairs.cjs')
const errors=[]
for(const [key,[width,...targets]] of Object.entries(guides)){
  const q=cameras.find(v=>v.key===key&&v.indoor&&v.id==='milan')
  const [w,h]=q.frame,c=new T.PerspectiveCamera(q.fov,w/h,.043,440)
  c.position.fromArray(q.camera.eye)
  c.up.fromArray(q.camera.up)
  c.lookAt(...q.camera.target)
  if(q.bearing)c.rotateZ(q.bearing)
  c.setViewOffset(w,h,w*q.hShift*.5,h*q.shift*.5,w,h)
  c.updateProjectionMatrix();c.updateMatrixWorld()
  const dist=[],vertical=[]
  targets.forEach((row,j)=>points[j].forEach((point,i)=>{
    const Q=new T.Vector3(...point).project(c)
    const dx=(1+Q.x)*w*.5-row[2*i]*w/width
    const dy=(1-Q.y)*h*.5-row[2*i+1]*w/width
    dist.push(Math.hypot(dx,dy));vertical.push(Math.abs(dy))
  }))
  const mean=a=>a.reduce((x,y)=>x+y)/a.length
  errors.push({key,n:dist.length,mean_px:+mean(dist).toFixed(3),vertical_px:+mean(vertical).toFixed(3),
               max_px:+Math.max(...dist).toFixed(3)})
  if(!baseline)assert.ok(mean(dist)<5.2&&Math.max(...dist)<11)
}
console.table(errors)
