/* Consistent titles for frame-matched comparison reels.
 * No screenshots, rendering corrections or replacements in the graphic.
 * The two underlying streams are independent, unretouched captures.
 */
const {chromium}=require('playwright-core')
const fs=require('node:fs')
async function ribbon(path,{titles,detail,width=1920,height=78}){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const tab=await browser.newPage({viewport:{width,height}})
    await tab.context().setOffline(true)
    const png=await tab.evaluate(async({titles,detail,width,height})=>{
      const canvas=document.createElement('canvas')
      canvas.width=width;canvas.height=height
      const c=canvas.getContext('2d'), col=width/titles.length
      c.fillStyle='#121c20';c.fillRect(0,0,width,height)
      c.textBaseline='middle'
      for(const [k,name] of titles.entries()){
        const accent=k===titles.length-1?'#9fe8d7':'#e4d7be'
        const x=k*col+28,y=height*.5
        if(k){c.fillStyle='#334044';c.fillRect(k*col,y-16,1,32)}
        c.fillStyle=accent
        c.beginPath();c.arc(x+3,y,4.5,0,2*Math.PI);c.fill()
        c.font='600 26px "PingFang SC", sans-serif'
        c.fillStyle='#faf8f1';c.fillText(name,x+24,y+1)
        const text=detail[k]||''
        c.font='500 20px "PingFang SC", sans-serif'
        c.fillStyle='#b5c4c6'
        c.fillText(text,(k+1)*col-30-c.measureText(text).width,y+1)
      }
      return canvas.toDataURL().split(',')[1]
    },{titles,detail,width,height})
    fs.writeFileSync(path,Buffer.from(png,'base64'))
  }finally{await browser.close()}
}
if(require.main===module)ribbon(process.argv[2],JSON.parse(process.argv[3])).catch(e=>{console.error(e);process.exitCode=1})
module.exports=ribbon
