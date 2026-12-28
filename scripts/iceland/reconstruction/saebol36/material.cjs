// Build one linear four-channel material atlas. Store the sources and
// the candidate outside the repository. The game consumes street.webp.
const {resolve,join}=require('node:path')
const {execFileSync:run}=require('node:child_process')
const {createHash}=require('node:crypto')
const fs=require('node:fs')
const atlas=[
  ['asphalt_02','1aa5ce99f58a625c71d48cfc3e68b65ca85ccb00f39e045c0a928608a0ea25ed'],
  ['asphalt_04','837a78bb1e94864c221f847c85480484e953a9ee958772481dd2c501e18def2e'],
  ['painted_plaster_wall','440310f05af089f2c93353167573403cbc3f805948203237b5d26431eeb9e19c'],
  ['aerial_asphalt_01','28bfd71288b364f825e0feb750e487410422d80bf3c31d32da01cae3bf085b58']
]
if(!process.argv[2])throw Error('Supply a working directory outside the checkout')
const work=resolve(process.argv[2],'tex')
fs.mkdirSync(work,{recursive:true})
const input=[]
for(const [key,digest] of atlas){
  const file=join(work,key+'.jpg')
  const url=`https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/${key}/${key}_diff_1k.jpg`
  if(!fs.existsSync(file))run('curl',['-fsSL','--retry','2','--max-time','60',url,'-o',file])
  if(createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==digest)throw Error('Check '+file)
  input.push('-i',file)
}
const tmp=join(work,'channels.png'),output=join(work,'street.webp')
run('ffmpeg',['-nostdin','-v','error','-y',...input,'-filter_complex',
  '[0]format=gray[r];[1]format=gray[g];[2]format=gray[b];[3]format=gray[a];'+
  '[g][b][r][a]mergeplanes=0x00102030:gbrap,format=rgba','-frames:v','1',tmp])
run('cwebp',['-quiet','-q','76','-alpha_q','50','-sharp_yuv','-m','5',tmp,'-o',output])
fs.unlinkSync(tmp)
if(process.argv.includes('--check')){
  const embedded=resolve(__dirname,'../../../../web/iceland/street.webp')
  if(!fs.readFileSync(embedded).equals(fs.readFileSync(output)))throw Error('Check encoder version or the atlas')
}
console.log(output,fs.statSync(output).size)
