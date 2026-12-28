// Batch-decode the municipality's CC BY geometry via Three's packaged Draco
// decoder. The rebuild reads framed buffers on stdin. No server is required.
const path = require('node:path')
const fs = require('node:fs')
const lib = path.join(path.dirname(require.resolve('three')), '../examples/jsm/libs/draco')
const file = path.join(lib,'draco_wasm_wrapper.js')
// The distributed UMD decoder cannot be required as a CommonJS module when
// Three is packaged as ESM. Evaluate this installed library in CJS scope.
const moduleFactory = new Function('exports','module','require','__filename','__dirname',
  fs.readFileSync(file,'utf8')+';return DracoDecoderModule')({}, {}, require, file, lib)
moduleFactory({wasmBinary:fs.readFileSync(path.join(lib,'draco_decoder.wasm'))}).then(m=>{
  const stream=fs.readFileSync(0)
  const decoder=new m.Decoder()
  for(let at=0;at<stream.length;) {
    const size=stream.readUInt32LE(at)
    const data=stream.subarray(at+4,at+4+size)
    at+=4+size
    const mesh=new m.Mesh()
    const status=decoder.DecodeArrayToMesh(data,size,mesh)
    if(!status.ok())throw Error(status.error_msg())
    const n=mesh.num_points(), f=mesh.num_faces()
    const result=Buffer.alloc(8+20*n+12*f)
    result.writeUInt32LE(n,0)
    result.writeUInt32LE(f,4)
    const ptr=m._malloc(Math.max(n,f)*12)
    let start=8
    for(const [kind,count] of [[m.POSITION,3],[m.TEX_COORD,2]]) {
      const attr=decoder.GetAttribute(mesh,decoder.GetAttributeId(mesh,kind))
      if(!attr || attr.num_components()!==count)throw Error('Unexpected attribute')
      const bytes=n*count*4
      if(!decoder.GetAttributeDataArrayForAllPoints(mesh,attr,m.DT_FLOAT32,bytes,ptr))throw Error('Invalid vertex data')
      result.set(new Uint8Array(m.HEAPU8.buffer,ptr,bytes),start)
      start+=bytes
    }
    if(!decoder.GetTrianglesUInt32Array(mesh,f*12,ptr))throw Error('Invalid triangles')
    result.set(new Uint8Array(m.HEAPU8.buffer,ptr,f*12),start)
    m._free(ptr)
    m.destroy(mesh)
    process.stdout.write(result)
  }
  m.destroy(decoder)
}).catch(e=>{ console.error(e);process.exitCode=1 })
