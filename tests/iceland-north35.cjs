// North crest regression. Pass the isolated package directory to test
// a proposed row before appending it to web/iceland/detail.json.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto'),{inflateSync}=require('node:zlib')
const candidate=process.argv[2]
const folder=path.resolve(candidate||path.join(__dirname,'../web/iceland'))
const read=file=>JSON.parse(fs.readFileSync(path.join(folder,file),'utf8'))
const layers=candidate?[read('north-tooth.json')]:read('detail.json').filter(t=>t.kind==='north-tooth')
assert.equal(layers.length,1)
const t=layers[0]
assert.deepEqual([t.kind,t.parent,t.e,t.n,t.pitch,t.unit,t.nx,t.ny],['north-tooth',7,235,1856,.5,.05,91,89])
function decode(text,hash){
  const bytes=inflateSync(Buffer.from(text,'base64'))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash)
  return new Int8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength)
}
const heights=decode(t.offsets,'a125784745b5c8cf0ea1e17bad702b5a4bcc80cc05197caee74ecb3728099bfd')
assert.equal(heights.length,t.nx*t.ny)
let touched=0,area=0
for(let i=0;i<heights.length;i++){
  if(!heights[i])continue
  const e=t.e+t.pitch*(i%t.nx),n=t.n-t.pitch*Math.floor(i/t.nx)
  assert.ok(e>=248.5&&e<=278.5&&n>=1815.5&&n<=1849&&heights[i]>=-24&&heights[i]<=123)
  touched++
}
assert.equal(touched,2742)
const c=read('head-grain.json')
assert.deepEqual([c.e,c.n,c.pitch,c.nx,c.ny],[203,1900,1,154,309])
const texture=decode(c.bytes,'607e8ed96a02aca6d4f1f802e04976a8d1e537b948cdc5b046009c5d5e173893')
assert.equal(texture.length,3*c.nx*c.ny)
for(let i=0;i<texture.length;i+=3){
  const e=c.e+i/3%c.nx,n=c.n-Math.floor(i/3/c.nx)
  if(!texture[i]&&!texture[i+1]&&!texture[i+2])continue
  assert.ok(e>208&&e<352&&n>1596&&n<1897)
  assert.ok(texture[i+2]<=0&&texture[i+2]>=-33)
  area++
}
assert.ok(area>20000)
console.log({changedVertices:touched,materialSamples:area})

