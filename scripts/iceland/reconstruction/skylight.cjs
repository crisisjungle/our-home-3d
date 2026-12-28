/* Pack measured HDR radiance for WebGL, using the upper hemisphere
 * and the same log scale as the three earlier lighting environments.
 * The second output is low-resolution cloud optical depth, not colour.
 * Its u/v indices run from the northern seam and the horizon respectively.
 * Kloofendal 48d Partly Cloudy (Pure Sky), Poly Haven, CC0.
 * --marine packs the overcast Mud Road (Pure Sky) radiance instead.
 * This exposure has no visible solar disc or hard shadow directions.
 */
const {HDRLoader}=require('three/addons/loaders/HDRLoader.js')
const {FloatType}=require('three')
const {execFileSync}=require('node:child_process')
const {readFileSync,writeFileSync,unlinkSync,mkdirSync}=require('node:fs')
const {deflateSync}=require('node:zlib')
const {resolve}=require('node:path')
const dst=resolve(__dirname,'../../../web/iceland')
const marine=process.argv.includes('--marine')
const buf=readFileSync(process.argv[2])
const hdr=new HDRLoader().setDataType(FloatType).parse(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length))
const w=hdr.width,h=hdr.height/2
if(w!==4*h||![2048,4096].includes(w))throw Error('Expected 2K or 4K full-sphere radiance')
const size=256
const rgb=Buffer.alloc(w*h*3),opacity=new Float32Array(size*size)
const clamp=x=>Math.min(Math.max(x,0),1)
const weight=size*size/(w*h)
let peak=-1,at=0
for(let i=0;i<w*h;i++){
  const [r,g,b]=[hdr.data[4*i],hdr.data[4*i+1],hdr.data[4*i+2]]
  if(g>peak){peak=g;at=i}
  // White cloud has a weaker blue bias than the clear background. Discard
  // the solar aureole before attenuating downward light on the ground.
  const white=clamp((r/(b+.028)-.438)*2.88)
  const thick=white*clamp((g-.165)*3.94)*(1-clamp((g-1.22)/1.93))
  const x=Math.floor((i%w)*size/w),y=size-1-Math.floor(i/w*size/h)
  opacity[y*size+x]+=weight*thick
  for(let c=0;c<3;c++)rgb[i*3+c]=Math.min(255,Math.round(68*Math.log2(1+(marine?7:1)*hdr.data[i*4+c])))
}
if(!Number.isFinite(peak)||peak<(marine?.6:1100))throw Error('Unusable HDR peak')
const {day}=require(resolve(dst,'sun.json'))
const shift=(at%w+.5)/w-Math.atan2(day[0],day[2])/(2*Math.PI)
const elevation=(1-(Math.floor(at/w)+.5)/h)*90
const output={size,shift:+shift.toFixed(6),elevation:+elevation.toFixed(4),
  depth:deflateSync(Uint8Array.from(opacity,t=>Math.round(127*clamp(t))),{level:9}).toString('base64')}
console.log('HDR sky',w,h,marine?'overcast':[output.shift,output.elevation,'deg, zenith sample',opacity[0].toFixed(4)])
const ppm=Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),rgb])
const cache='/tmp/ai-runs/home/kirk-real/work'
mkdirSync(cache,{recursive:true})
const file=resolve(cache,'sky-'+process.pid+'.ppm')
writeFileSync(file,ppm)
try{
  execFileSync('cwebp',['-quiet','-q','94','-m','5','-o',resolve(dst,marine?'marine.webp':'harvest.webp'),file])
}finally{unlinkSync(file)}
if(!marine)writeFileSync(resolve(dst,'skylight.json'),JSON.stringify(output)+'\n')
