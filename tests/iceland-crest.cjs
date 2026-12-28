// The high trail shares an alpha strip with the shadows of the shelf
// blocks. Check the final texture through its actual GLSL sampler.
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {resolve}=require('node:path')
const {buildSync}=require('esbuild')
const {chromium}=require('playwright-core')
const site=resolve(__dirname,'../web/iceland')
const bundle=buildSync({stdin:{contents:`
  export {createGround} from './ground.js'
  export {fragments} from './talus.js'
  export {facingRock} from './strata.js'
`,resolveDir:site},bundle:true,format:'cjs',platform:'node',target:'node20',write:false})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,fragments,facingRock}=mod.exports
const {blocks}=require('../web/iceland/faces.json').crest
const marks=require('../scripts/iceland/reconstruction/crest-lines.json').blocks
assert.equal(blocks.length,marks.length)
assert(blocks.length>=60)

// East, north, transverse direction of the path in the solved geometry.
// Test both sides of the formerly clipped lower hairpin, a second turn
// higher up, the isolated upper section and two faint lower branches.
const sections=[
  [293.363,1183.016,.405,.914],[282.242,1188.548,.645,.764],
  [272.918,1197.482,.988,.155],[261.436,1207.204,-.225,.974],
  [250.809,1219.177,.815,.58],[247.208,1240.997,1,-.003],
  [260.907,1238.638,-.688,-.726],[274.281,1233.96,.994,.109],
  [265.088,1257.904,.987,.161],[264.984,1269.908,.136,-.991],
  [280.698,1257.945,-.659,-.752],[282.858,1267.433,.803,.596],
  [293.672,1287.446,.935,.353],[289.155,1187.961,-.399,-.917],
  [271.653,1183.196,.531,-.847]
]
async function sample(points){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage()
    await page.context().setOffline(true)
    const src='data:image/webp;base64,'+readFileSync(resolve(site,'faces.webp')).toString('base64')
    return await page.evaluate(async({src,points,code})=>{
      const bitmap=new Image()
      bitmap.src=src
      await bitmap.decode()
      const canvas=document.createElement('canvas')
      canvas.width=points.length
      canvas.height=1
      const gl=canvas.getContext('webgl2',{antialias:false})
      const program=gl.createProgram()
      function shader(type,source){
        const stage=gl.createShader(type)
        gl.shaderSource(stage,'#version 300 es\nprecision highp float;\n'+source)
        gl.compileShader(stage)
        if(!gl.getShaderParameter(stage,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(stage))
        gl.attachShader(program,stage)
      }
      shader(gl.VERTEX_SHADER,`
        layout(location=0) in vec2 point;
        flat out vec2 en;
        void main(){
          gl_Position=vec4((2.*float(gl_VertexID)+1.)/${points.length}.-1.,0.,0.,1.);
          gl_PointSize=1.;
          en=point;
        }`)
      shader(gl.FRAGMENT_SHADER,`
        #define texture2D texture
        uniform vec3 cameraPosition;
        flat in vec2 en;
        out vec4 pixel;
        ${code}
        void main(){pixel=vec4(.5+.5*crestSurvey(en,.08).y,0.,0.,1.);}`)
      gl.linkProgram(program)
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
      gl.useProgram(program)
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points.flat()),gl.STATIC_DRAW)
      gl.enableVertexAttribArray(0)
      gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
      gl.disable(gl.DITHER)
      gl.drawArrays(gl.POINTS,0,points.length)
      const bytes=new Uint8Array(points.length*4)
      gl.readPixels(0,0,points.length,1,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
      if(gl.getError()!==gl.NO_ERROR)throw Error('Crest atlas GPU readback failed')
      return points.map((_,i)=>2*bytes[i*4]/255-1)
    },{src,points,code:facingRock})
  }finally{await browser.close()}
}

async function check(){
  const probes=blocks.map(([e,n])=>[e,n])
  for(const [e,n,x,y] of sections)
    for(let i=-12;i<=12;i++)probes.push([e+x*.04*i,n+y*.04*i])
  const result=await sample(probes)
  for(let i=0;i<blocks.length;i++)assert(result[i]<-.6,'Missing crest shadow '+i)
  const widths=[]
  for(let i=0;i<sections.length;i++){
    const offset=blocks.length+i*25
    const row=result.slice(offset,offset+25)
    const center=row[12]
    assert(center>(i<12?.54:.16),'Missing crest trail '+i)
    assert(Math.max(row[0],row[24])<.09,'Path bleeds into meadow '+i)
    const width=row.filter(y=>y>.5*center).length*.04
    assert(width>=.32&&width<=.48,'Unexpected trail width '+width)
    widths.push(width)
  }

  const ground=createGround(),h=ground.elevation
  const mesh=fragments(ground,{})
  const {position:p,fragment:a,lean:l,deposit:d}=mesh.geometry.attributes
  const seen=new Set()
  let highest=0,total=0
  for(let i=0;i<a.count;i++){
    const e=-a.getX(i),n=a.getZ(i),r=a.getW(i)
    // The measured eastern clasts extend below the original trail
    // window. Include the full slope, down to the low end of its apron.
    const eastern=e>419&&e<680&&n>1042&&n<1328&&a.getY(i)<210
    if(!d.getZ(i)||!eastern&&(n<1154||n>1397))continue
    const id=blocks.findIndex(([x,y])=>Math.hypot(x-e,y-n)<.001)
    if(id>=0){
      assert(Math.abs(blocks[id][2]-r)<1e-5)
      assert(!seen.has(id))
      seen.add(id)
    }
    assert(a.getY(i)<h(e,n))
    total++
    // Apply the sloping footprint and chip from the instancing shader.
    // The downhill corners need contact even before the stone fades.
    for(const fade of [1,.5,.15]){
      let top=-Infinity
      for(let j=0;j<p.count;j++){
        const y=Math.min(p.getY(j),.52-.27*p.getX(j)+.13*p.getZ(j))
        const scale=1.247-.196*y,x=p.getX(j)*scale,z=p.getZ(j)*scale*l.getZ(i)
        const dx=l.getX(i)*x-l.getY(i)*z,dz=l.getY(i)*x+l.getX(i)*z
        const lift=y*l.getW(i)+dx*d.getX(i)+dz*d.getY(i)
        const rise=a.getY(i)+r*fade*lift-.07*r*(1-fade)-h(e-r*fade*dx,n+r*fade*dz)
        if(y<-.37)assert(rise<0,'Detached downhill corner '+i)
        top=Math.max(top,rise)
      }
      if(fade===1)assert(top>.01,'Buried crest stone '+i)
      highest=Math.max(highest,top)
    }
  }
  assert.equal(seen.size,blocks.length)
  assert(total>900&&highest<.7)
  console.log('Summit trail and blocks',{sections:sections.length,width:[Math.min(...widths),Math.max(...widths)],
    blocks:seen.size,fragments:total,maxRise:highest.toFixed(3)})
}
check().catch(error=>{console.error(error);process.exitCode=1})
