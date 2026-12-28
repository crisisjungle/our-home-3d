// The six inlays and the scallop just east of the instrument share one
// sampler. Keep the two larger photographic atlases intact.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright-core')
const {createHash}=require('node:crypto')
const field=require('./scallop.json')
const web=path.resolve(__dirname,'../../../web/europe/inside/meridian')
const out=process.argv[2]?path.resolve(process.argv[2]):web
const read=f=>JSON.parse(fs.readFileSync(path.join(web,f),'utf8'))
const survey=read('measurements.json'),blocks=read('blocks.json')
const photo=path.resolve(web,'../../photographs/milan/dialKamaras.webp')
if(createHash('sha256').update(fs.readFileSync(photo)).digest('hex')!==field.sha256)
  throw Error('Recheck the Kamaras projection against the new source')
const cols=3,rows=2,pad=8,w=208,h=320,W=(w+2*pad)*cols,H=(h+2*pad)*rows+field.rows+2*pad
// Stop at existing cuts of the marble mesh (paving.js). The southern
// limit is the Leo/Gemini join. Leave space for the two photographs to
// meet north of the red scallop without making new cuts in the metal.
const bounds=[survey.edge,blocks.ala[1][1],0,1.44]
// The reserved strip in dialStone spans pixels 1216–1792, rows 2952–3060.
// A second sampler addresses these UVs, leaving all photos byte-identical.
const rect=[1216/2048,12/3072,576/2048,108/3072]
const keys=[...survey.markers.slice(3).flatMap(row=>row.slice(1)),'tavolette','scallop']
for(const [key,[[u,v,du,dv]]] of Object.entries(blocks)){
  if(keys.includes(key))continue
  const [x,y,w,h]=rect
  if(u+du>x&&u<x+w&&v+dv>y&&v<y+h)throw Error('UV overlap with '+key)
}
const image=(f,type)=>'data:image/'+type+';base64,'+fs.readFileSync(f).toString('base64')
async function run(){
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const page=await browser.newPage()
    const data=await page.evaluate(async({cols,rows,pad,w,h,W,H,sheet,atlas,leo,field,bounds,blocks,photo})=>{
      function context(width,height){
        const canvas=document.createElement('canvas')
        canvas.width=width;canvas.height=height
        return canvas.getContext('2d',{willReadFrequently:true})
      }
      async function source(url,width,height){
        const i=new Image();i.src=url;await i.decode()
        const ctx=context(width,height)
        ctx.drawImage(i,0,0,width,height)
        return ctx
      }
      const mask=await source(sheet,h*cols*3,w*rows*3)
      const c=context(h*cols,w*rows)
      c.imageSmoothingQuality='high'
      c.drawImage(mask.canvas,0,0,c.canvas.width,c.canvas.height)
      const ink=c.getImageData(0,0,h*cols,w*rows).data
      const stone=await source(atlas,2048,3072)
      const [sx,sy,sw,sh]=leo.map((v,i)=>v*(i%2?3072:2048))
      const sample=stone.getImageData(Math.round(sx-.5),Math.round(3072-sy-sh-.5),Math.round(sw+1),Math.round(sh+1))
      const value=(x,y)=>4*(sample.width*y+x),rgb=sample.data
      const out=context(W,H),dest=out.createImageData(W,H)
      const fold=(t,s)=>s-Math.abs(t%(2*s)-s)
      // Match the white stone to the neighbouring unlettered strip in
      // the two paired views. Do not bake the source's reflected sky.
      const white=[.97,.895,.85]
      for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
        const n=row*cols+col
        for(let j=-pad;j<h+pad;j++)for(let i=-pad;i<w+pad;i++){
          const x=Math.max(0,Math.min(i,w-1)),y=Math.max(0,Math.min(j,h-1))
          // East is up on the drawing, north up on the packed stone.
          const coverage=1-ink[4*((row*w+w-1-x)*cols*h+col*h+y)]/255
          const X=Math.round((n%2?w-1-x:x)*sw/(w-1)),Y=Math.round((n%3?y:h-1-y)*sh/(h-1))
          // Unlettered, unshaded stone just below the tail, and one dark
          // stretch of the body. Reflect the two small samples at their
          // own margins to avoid straight joins or ghost images of Leo.
          const rim=Math.min(x,w-1-x,y,h-1-y)
          const a=value(11+fold(X+19*n,240),394+fold(Y+9*n,52))
          const b=value(112+fold(X+12*n,24),206+fold(Y+3*n,65))
          const k=4*((row*(h+2*pad)+j+pad)*W+col*(w+2*pad)+i+pad)
          const edge=rim===0?.81:rim===1?.955:1
          for(let channel=0;channel<3;channel++)
            dest.data[k+channel]=edge*((1-coverage)*rgb[a+channel]*white[channel]+coverage*rgb[b+channel])
          dest.data[k+3]=255
        }
      }
      // D=0.70 m is the join between the two photo rectangles, not a
      // stone joint. On the east side Alaexis' camera loses sight of
      // this flower before the rectangular edge. Use the portion actually
      // visible in Kamaras, keeping the sharp Alaexis foreground intact.
      const [pw,ph]=field.size,[x0,x1,d0,d1]=bounds
      const kam=(await source(photo,pw,ph)).getImageData(0,0,pw,ph)
      const rock=stone.getImageData(0,0,2048,3072)
      const project=(matrix,x,d)=>{
        const [u,v,q]=matrix.map(([a,b,c])=>a*x+b*d+c)
        return [u/q,v/q]
      }
      const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t)
      const margin=([u,v])=>Math.min(u,v,pw-1-u,ph-1-v)
      function bilinear({data,width,height},u,v,c){
        u=Math.max(0,Math.min(u,width-1.001))
        v=Math.max(0,Math.min(v,height-1.001))
        const i=Math.floor(u),j=Math.floor(v),r=u-i,s=v-j
        const k=4*(j*width+i)+c,l=k+4*width
        return (1-s)*((1-r)*data[k]+r*data[k+4])+s*((1-r)*data[l]+r*data[l+4])
      }
      // Kamaras' near slab is lit more blue than the rock at the far
      // edge. Match the pale inlays, reverting to the existing blocks.py
      // balance on the north edge. The ironwork and brass remain separate.
      const scale=[.938,.936,.995],near=[.971,.939,.937]
      for(let j=-pad;j<field.rows+pad;j++)for(let i=-pad;i<W-pad;i++){
        const x=x0+(x1-x0)*Math.min(1,Math.max(0,i/(W-2*pad-1)))
        const d=d1-(d1-d0)*Math.min(1,Math.max(0,j/(field.rows-1)))
        const pixel=project(field.kam,x,d),other=project(field.ala,x,d)
        const blend=smooth(margin(pixel)/28)*smooth((ph-1-pixel[1])/42)*
          (1-smooth(margin(other)/42))*smooth((d1-d)/.46)
        const gradient=smooth((d1-d)/.68)
        const [[u,v,du,dv],[l,r,a,b]]=d<blocks.kam[1][2]?blocks.ala:blocks.kam
        const U=2048*(u+du*(x-l)/(r-l))-.5,V=3072*(1-v-dv*(d-a)/(b-a))-.5
        const k=4*((H-pad-field.rows+j)*W+pad+i)
        for(let c=0;c<3;c++){
          const actual=bilinear(kam,pixel[0],pixel[1],c)*(scale[c]+(near[c]-scale[c])*gradient)
          dest.data[k+c]=actual*blend+bilinear(rock,U,V,c)*(1-blend)
        }
        dest.data[k+3]=255
      }
      out.putImageData(dest,0,0)
      return out.canvas.toDataURL('image/webp',.945).split(',')[1]
    },{cols,rows,pad,w,h,W,H,field,bounds,blocks,photo:image(photo,'webp'),
      leo:blocks.leo[0],atlas:image(path.join(web,'dialStone.webp'),'webp'),
      sheet:image(path.join(__dirname,'tavolette.svg'),'svg+xml')})
    const [r,width,length]=survey.tablet
    blocks.tavolette=[rect]
    function address(x,y,width,height){
      const coords=[(x+.5)/W,1-(y+height-.5)/H,(width-1)/W,(height-1)/H]
      return coords.map((x,i)=>Number(((i<2?rect[i]:0)+x*rect[2+i%2]).toFixed(10)))
    }
    for(let col=0;col<cols;col++)for(let row=0;row<rows;row++){
      const [D,east,west]=survey.markers[3+col],delta=D-survey.markers[1][0]
      const u=col*(w+2*pad)+pad,v=row*(h+2*pad)+pad
      const uv=address(u,v,w,h)
      const bounds=row?[-r-width,-r,delta-length,delta]:[r,r+width,delta,delta+length]
      blocks[row?west:east]=[uv,bounds.map(x=>Number(x.toFixed(7)))]
    }
    blocks.scallop=[address(pad,H-pad-field.rows,W-2*pad,field.rows),bounds]
    const raw=Buffer.from(data,'base64')
    fs.mkdirSync(out,{recursive:true})
    fs.writeFileSync(path.join(out,'tavolette.webp'),raw)
    fs.writeFileSync(path.join(out,'blocks.json'),JSON.stringify(blocks)+'\n')
    console.log('tavolette.webp',W,H,raw.length,'bytes')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
