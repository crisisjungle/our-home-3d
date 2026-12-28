// Prepare the licensed reference frames once, separately from the WebGL
// render. The app does all interactive rendering live. Only the documentary
// side of each comparison is stored as a photograph.
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright-core')
const plate=require('./plate.cjs')
const shots=require('./pairs.cjs')
const [cache,...keys]=process.argv.slice(2)
if(!cache)throw Error('Supply the external study directory')
const directory=path.join(__dirname,'../../web/europe/photographs')
async function run(){
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const page=await browser.newPage()
    let n=0,total=0
    for(const shot of shots){
      if(keys.length&&!keys.includes(shot.key))continue
      const dir=path.join(directory,shot.id)
      const file=path.resolve(cache,shot.photo)
      const src=fs.readFileSync(file).toString('base64')
      const [w,h]=shot.frame
      const data=await page.evaluate(plate,{w,h,file,src,quality:.884,limit:1400,photoHeight:shot.photoHeight,photoCrop:shot.photoCrop})
      const bytes=Buffer.from(data.split(',')[1],'base64')
      fs.mkdirSync(dir,{recursive:true})
      fs.writeFileSync(path.join(dir,shot.key+'.webp'),bytes)
      total+=bytes.length;n++
    }
    console.log(n,'photos',(total/1048576).toFixed(2),'MiB')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
