// Run the actual Three.js channel vertex shader in an offline WebGL2
// transform feedback pass. The inspection data stays outside the game.
// Coordinates in the binary files are east, north, elevation (metres).
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const {resolve}=require('node:path')

function inspection(){
  const gl=document.createElement('canvas').getContext('webgl2',{antialias:false})
  if(!gl)throw Error('WebGL2 not available')
  let pass
  window.prepareChannel=({name,level,box,range,air,clearance})=>{
    const land=home.atlas.outside.landscape
    home.api.studio.draw=()=>{}
    if(pass)pass.close()
    pass=null
    land.falls.setStage(level)
    if(land.falls.stage!==level)throw Error('Invalid discharge')
    const mesh=land.scene.getObjectByName(name)
    const {position:p,flow,uv,inlet}=mesh.geometry.attributes
    const ids=[],used=new Map(),index=[],source=[]
    const [e0,n0,h0,e1,n1,h1]=box
    const active=i=>-p.getX(i)>=e0&&-p.getX(i)<=e1&&p.getY(i)>=h0&&p.getY(i)<=h1&&
      p.getZ(i)>=n0&&p.getZ(i)<=n1&&(!range||uv.getY(i)>=range[0]&&uv.getY(i)<=range[1])
    const triangles=mesh.geometry.index.array
    for(let i=0;i<triangles.length;i+=3){
      const a=triangles[i],b=triangles[i+1],c=triangles[i+2]
      if(!active(a)&&!active(b)&&!active(c))continue
      if(air&&Math.max(flow.getY(a),flow.getY(b),flow.getY(c))<=0)continue
      for(const k of [a,b,c]){
        if(!used.has(k)){
          used.set(k,ids.length)
          ids.push(k)
          source.push(-p.getX(k),p.getZ(k),p.getY(k),uv.getY(k),flow.getX(k),
            flow.getY(k),uv.getX(k),flow.getZ(k),inlet?inlet.getY(k):0)
        }
        index.push(used.get(k))
      }
    }
    if(!ids.length)throw Error('Empty survey window')
    const h=gl.createProgram()
    function attach(type,code){
      const s=gl.createShader(type)
      gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+code)
      gl.compileShader(s)
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(h,s)
      gl.deleteShader(s)
    }
    const header=['#define attribute in','#define varying out','#define texture2D texture',
      'in vec3 position,normal;in vec2 uv;',
      'const mat4 modelViewMatrix=mat4(1.),projectionMatrix=mat4(1.);',''].join('\n')
    attach(gl.VERTEX_SHADER,header+mesh.material.vertexShader)
    attach(gl.FRAGMENT_SHADER,'out vec4 color;void main(){color=vec4(1.);}')
    gl.transformFeedbackVaryings(h,['p'],gl.SEPARATE_ATTRIBS)
    gl.linkProgram(h)
    if(!gl.getProgramParameter(h,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(h))
    gl.useProgram(h)
    const {data,width,height}=mesh.material.uniforms.waves.value.image
    const tex=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,data)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.uniform1i(gl.getUniformLocation(h,'waves'),0)
    gl.uniform1f(gl.getUniformLocation(h,'stage'),level)
    const vao=gl.createVertexArray(),buffers=[]
    gl.bindVertexArray(vao)
    for(const [key,attr] of Object.entries(mesh.geometry.attributes)){
      const loc=gl.getAttribLocation(h,key)
      if(loc<0)continue
      const a=new Float32Array(ids.length*attr.itemSize)
      for(let i=0;i<ids.length;i++)for(let j=0;j<attr.itemSize;j++){
        // getComponent also honours the normalised byte attributes.
        a[i*attr.itemSize+j]=attr.getComponent(ids[i],j)
      }
      const buf=gl.createBuffer()
      buffers.push(buf)
      gl.bindBuffer(gl.ARRAY_BUFFER,buf)
      gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW)
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc,attr.itemSize,gl.FLOAT,false,0,0)
    }
    const clock=gl.getUniformLocation(h,'seconds')
    const out=gl.createBuffer()
    gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,out)
    gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,ids.length*12,gl.DYNAMIC_READ)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,out)
    gl.enable(gl.RASTERIZER_DISCARD)
    pass={
      frame(times){
        const all=new Float32Array(times.length*3*ids.length)
        for(let j=0;j<times.length;j++){
          gl.uniform1f(clock,times[j])
          gl.beginTransformFeedback(gl.POINTS)
          gl.drawArrays(gl.POINTS,0,ids.length)
          gl.endTransformFeedback()
          gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,all,j*3*ids.length,3*ids.length)
          const err=gl.getError()
          if(err)throw Error('Channel readback code '+err)
        }
        for(let i=0;i<all.length;i+=3){
          const y=all[i+1]
          all[i]=-all[i];all[i+1]=all[i+2];all[i+2]=y
        }
        const bytes=new Uint8Array(all.buffer)
        const blocks=[]
        for(let i=0;i<bytes.length;i+=24576)blocks.push(String.fromCharCode(...bytes.subarray(i,i+24576)))
        return btoa(blocks.join(''))
      },
      close(){
        gl.disable(gl.RASTERIZER_DISCARD)
        gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null)
        gl.bindVertexArray(null)
        gl.deleteVertexArray(vao)
        gl.deleteTexture(tex)
        for(const b of [...buffers,out])gl.deleteBuffer(b)
        gl.useProgram(null)
        gl.deleteProgram(h)
      }
    }
    // Only use this with channel grids whose shader moves vertices
    // vertically. Free jets move horizontally and need a moving probe.
    const floor=clearance?ids.map(k=>land.heightAt(18+p.getX(k),44+p.getZ(k))):null
    const ground=clearance?ids.map(k=>land.terrain.elevation(-p.getX(k),p.getZ(k))):null
    return {index,source,vertices:ids.length,floor,ground}
  }
  window.channelBatch=times=>pass.frame(times)
}

async function capture(html,folder,surveys,times){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling','--disable-renderer-backgrounding']})
  try{
    const p=await browser.newPage({viewport:{width:640,height:360}})
    p.setDefaultTimeout(30000)
    await p.context().setOffline(true)
    await p.goto(pathToFileURL(resolve(html)).href+'#qa')
    await p.waitForFunction(()=>document.getElementById('boot').hidden)
    await p.evaluate(()=>home.atlas.visitIceland())
    await p.evaluate(inspection)
    fs.mkdirSync(folder,{recursive:true})
    for(const [key,region] of Object.entries(surveys)){
      const {index,source,vertices,floor,ground}=await p.evaluate(x=>window.prepareChannel(x),region)
      const stem=resolve(folder,key)
      const meta={...region,vertices,triangles:index.length/3,times}
      fs.writeFileSync(stem+'.json',JSON.stringify(meta))
      fs.writeFileSync(stem+'.tri',Buffer.from(new Uint32Array(index).buffer))
      fs.writeFileSync(stem+'.vtx',Buffer.from(new Float32Array(source).buffer))
      if(floor)fs.writeFileSync(stem+'.floor',Buffer.from(new Float32Array(floor).buffer))
      if(ground)fs.writeFileSync(stem+'.ground',Buffer.from(new Float32Array(ground).buffer))
      const fd=fs.openSync(stem+'.pos','w')
      try{
        for(let j=0;j<times.length;j+=12){
          const bytes=await p.evaluate(t=>window.channelBatch(t),times.slice(j,j+12))
          fs.writeFileSync(fd,Buffer.from(bytes,'base64'))
        }
      }finally{fs.closeSync(fd)}
      if(fs.statSync(stem+'.pos').size!==12*vertices*times.length)throw Error('Truncated readback')
      console.log(key,vertices,index.length/3,times.length)
    }
  }finally{await browser.close()}
}
module.exports={capture}

