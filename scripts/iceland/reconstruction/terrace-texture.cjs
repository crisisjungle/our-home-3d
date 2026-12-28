// Poly Haven Rocky Gravel, Dimitrios Savva & Dario Barresi (CC0).
// No directional shadows are baked into this material. The three parameters
// are sampled together and the displacement gradient drives a local normal.
const {readFileSync,writeFileSync}=require('node:fs')
const {resolve}=require('node:path'),{execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const inputs=[
  ['AO','1a9d3074dbee18b6e24d26ee66e27c49'],
  ['Diffuse','a1d5a23e5df0f2a43ec69d9a1b1c3f92'],
  ['Displacement','c139e789639e1a90329a17d4ee891aee']
]
const size=1024
const pixels=Buffer.alloc(size*size*3)
for(const [i,[type,digest]] of inputs.entries()){
  const file=`refs/rim/rocky_gravel-${type}-1k.jpg`
  if(createHash('md5').update(readFileSync(file)).digest('hex')!==digest)
    throw Error('Wrong texture source '+file)
  const buf=execFileSync('ffmpeg',['-v','error','-i',file,'-pix_fmt','gray','-f','rawvideo','-'],
    {maxBuffer:size*size*2})
  if(buf.length!==size*size)throw Error('Wrong texture size')
  console.log(type,(buf.reduce((a,b)=>a+b,0)/buf.length).toFixed(3))
  for(let j=0;j<buf.length;j++)pixels[3*j+i]=buf[j]
}
const png=execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','1024x1024',
  '-i','-','-frames:v','1','-c:v','png','-f','image2pipe','-'],{input:pixels,maxBuffer:size*size*4})
const out=execFileSync('cwebp',['-quiet','-q','89','-m','6','-o','-','--','-'],
  {input:png,maxBuffer:size*size*2})
writeFileSync(resolve(__dirname,'../../../web/iceland/rim.webp'),out)
console.log(out.length)
