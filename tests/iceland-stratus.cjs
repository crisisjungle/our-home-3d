// Check the real 3D lookup table. A ray from the optical reference
// station must recover the measured column integral, including at grazing
// angles. Compare the unlit and the premultiplied solar channel separately.
const assert=require('node:assert/strict')
const {inflateSync}=require('node:zlib')
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const mod={exports:{}}
const js=buildSync({stdin:{contents:"export {cloudBank} from './stratus.js'",
  resolveDir:resolve(__dirname,'../web/iceland')},target:'node20',bundle:true,
  platform:'node',write:false,format:'cjs'})
new Function('module','exports','require',js.outputFiles[0].text)(mod,mod.exports,require)
const {nx,ny,el,bounds,optics}=require('../web/iceland/stratus.json')
const field=mod.exports.cloudBank()
assert(field.isData3DTexture)
const {width,height,depth,data}=field.image,step=(bounds[1]-bounds[0])/depth
assert.deepEqual([width,height,depth],[nx,ny,22])
assert.equal(data.length,width*height*depth*2)
const source=inflateSync(Buffer.from(optics,'base64'))
assert.equal(source.length,nx*ny*2)
const errs=[],sun=[]
let top=0
for(let j=0;j<ny;j++){
  const angle=el[0]+(el[1]-el[0])*(j+.5)/ny
  const vertical=Math.max(.009,Math.sin(angle*Math.PI/180))
  for(let i=0;i<nx;i++){
    const id=j*nx+i
    let extinction=0,lit=0
    for(let k=0;k<depth;k++){
      const u=2*(id+k*nx*ny)
      assert(data[u+1]<=data[u])
      const gain=step*9*data[u]/(255*255*vertical)
      extinction+=gain*data[u]
      lit+=gain*data[u+1]
      top=Math.max(top,data[u])
    }
    const wanted=source[id*2]*4.65/255
    errs.push(Math.abs(extinction-wanted))
    sun.push(Math.abs(lit-wanted*source[2*id+1]/255))
  }
}
const audit=a=>{
  a.sort((x,y)=>x-y)
  return [.5,.95,.99,1].map(t=>Number(a[Math.ceil(t*a.length)-1].toFixed(4)))
}
const optical=audit(errs),solar=audit(sun)
console.log('Autumn cloud',nx*ny*depth,'cells, max channel',top,'optical errors',optical,'solar',solar)
assert(top<255&&top>87)
for(const diff of [optical,solar])assert(diff[1]<.03&&diff[3]<.15)
field.dispose()
