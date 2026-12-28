// Bake the reflected Prague shore from our own offline model. No sky
// photographs and no tour images are used as window reflections.
// The central square faces outwards. Its neighbours are tangents.
const path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
// Keep all three banks within a 3200 x 3200 texture.
const size=320
function directions(axes,row){
  const result=[]
  const run=[['R1',9.221],['R2',row[1][0]],['R2',row[2][0]],['Q2',6.591],['Q3',2.427],['V5',6.736],
    ['W1',10.58],['W2',6.57],['W3',6.647],['W5',7.323],['W7',6.409],['W7',22.467],
    ['N1',3.677],['N3',3.946],['N5',2.371],['N7',1.713],
    ['X1',4.194],['X1',16.229],['X2',9.019],['X2',22.561],
    ['A1',14.79],['A1',31.207],['A2',6.066],['A2',17.886],
    ['A3',4.954],['A3',18.514],['A4',8.119],['A4',23.103],['Y2',7.659],['Y3',3.927]]
  for(const [i,[key,u]] of run.entries()){
    const [[x,z],[x1,z1]]=axes[key]
    const l=Math.hypot(x1-x,z1-z),a=(x1-x)/l,b=(z1-z)/l
    const d=i>=20?.418:i>=16?(i<18?.836:.26):i>=12?[.074,.732,-.09,-.244][i-12]:i>=6?.42:i===5?.316:.166
    const y=i>=20?(i>=28?5.51:7.18):i>=16?(i<18?12.784:9.728):i>=12?13.284:i===6||i===9?11.82:i>6?10.04:i>2?8.056:4.956
    const eye=[x+u*a-b*d,y,z+u*b+a*d]
    for(const [j,[dx,dz]] of [[a,b],[-b,a],[-a,-b]].entries()){
      result.push({name:'probe'+i+j,eye,target:[eye[0]+dx,eye[1],eye[2]+dz],reference:i>=20?'brickWorks':i>=6?'brickBare':i>2?'brickWorks':'brickTour',
        up:[0,1,0],sky:0,fov:92,flag:false,w:size,h:size})
    }
  }
  return result
}
async function pack({views,size}){
  const canvas=document.createElement('canvas')
  canvas.width=9*size
  canvas.height=10*size
  if(views.length!==90)throw Error('Cihelná needs 30 three-way probes')
  const target=canvas.getContext('2d')
  const local=window.europe?.world
  if(local){
    local.resize(size,size,1)
    window.europe.flight.view('bridge',0)
  }
  const w=local||window.w
  // Exclude the window itself from this survey of its surroundings.
  const panels=[]
  w.scene.traverse(m=>{
    if(m.isMesh&&['Praha · Cihelná · pane','Praha · Cihelná · courtPane'].includes(m.material?.name)&&m.visible){
      m.visible=false
      panels.push(m)
    }
  })
  for(const [i,v]of views.entries()){
    if(local){
      const cam=w.camera
      cam.clearViewOffset()
      cam.position.fromArray(v.eye)
      cam.up.set(0,1,0)
      cam.lookAt(...v.target)
      cam.fov=v.fov
      cam.userData.calendar=v.reference
      cam.updateProjectionMatrix()
      w.reset()
      w.render(.02,6.73,0,true)
    }else window.shot(v)
    target.drawImage(w.renderer.domElement,(i%3+3*Math.floor(i/30))*size,Math.floor(i/3)%10*size)
  }
  panels.forEach(m=>m.visible=true)
  return canvas.toDataURL('image/webp',.943).split(',')[1]
}
module.exports={pack,directions,size}
async function main(){
  const [release,output]=process.argv.slice(2)
  if(!output||!release)throw Error('Supply game.html and output.webp')
  const dir=path.resolve(__dirname,'../../../../web/europe/prague/cihelna')
  const views=directions({...require(dir+'/atlas.json').axes,...require(dir+'/park.json').axes},require(dir+'/arches.json').row)
  const browser=await require('playwright-core').chromium.launch({headless:true,channel:'chrome'})
  try{
    const p=await browser.newPage({viewport:{width:1152,height:812}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    await p.goto(pathToFileURL(path.resolve(release)).href+'?qa&clean',{timeout:150000})
    await p.waitForFunction(()=>window.europe&&document.documentElement.dataset.ready==='true',null,{timeout:120000})
    const pixels=await p.evaluate(pack,{views,size})
    if(errors.length)throw Error(errors.join('\n'))
    fs.writeFileSync(output,Buffer.from(pixels,'base64'))
  }finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
