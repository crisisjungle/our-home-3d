// Bake the empty square, once per parking row, from the released scene.
// Run after building the HTML. Data remain in the same offline asset set.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path')
const tower=process.argv.includes('--tower')
const locations=tower?
 require('../../../../web/europe/prague/cupola/tower_street.json').vehicles.map(([r,x,z])=>[x,z,r]):[
 [-647.05,-215.12,'trinity133'],[-641.92,-171.11,'precinct132'],
 [-646.07,-137.71,'guest134'],[-644.92,-163.91,'trinity149'],
 [-642.173,-139.997,'guest111']
]
async function run(){
 const file=path.resolve(process.argv[2]),out=path.resolve(process.argv[3])
 fs.mkdirSync(out,{recursive:true})
 const browser=await chromium.launch({headless:true,channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:720,height:720},offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(file).href+'?qa&go=nicholas&view=0',{timeout:120000})
  await p.waitForFunction(()=>document.documentElement.dataset.ready==='true',null,{timeout:120000})
  const faces=[[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,1,0],[0,-1,0]]
  for(const [i,[x,z,r]] of locations.entries()){
   const png=await p.evaluate(({x,z,r,faces})=>{
    const w=europe.world,c=w.camera
    w.resize(512,512,1)
    c.position.set(x,w.prague.walk(x,z)+1.43,z)
    c.fov=90;c.aspect=1;c.clearViewOffset()
    c.userData.ridge=r
    c.userData.calendar=r
    w.people.group.visible=false
    // Parked cars should never reflect a second instance of themselves.
    const lot=w.scene.getObjectByName('Praha · parked traffic')
    if(lot)lot.visible=false
    w.scene.traverse(o=>{if(o.name.startsWith('tour ·'))o.visible=false})
    return faces.map(([a,b,d])=>{
      c.up.set(0,1-Math.abs(b),-b)
      c.lookAt(x+a,c.position.y+b,z+d)
      c.updateProjectionMatrix()
      w.reset();w.render(.016,6.73,0,true)
      return w.renderer.domElement.toDataURL('image/png').split(',')[1]
    })
   },{x,z,r,faces})
   for(const [j,data] of png.entries())fs.writeFileSync(path.join(out,i+'-'+j+'.png'),Buffer.from(data,'base64'))
   console.log(i,r)
  }
  if(errors.length)throw Error(errors.join('\n'))
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
