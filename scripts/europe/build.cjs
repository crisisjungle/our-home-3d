const {build}=require('esbuild')
const {gzipSync}=require('node:zlib')
const fs=require('node:fs'),path=require('node:path')
process.chdir(path.resolve(__dirname,'../..'))
const dir='web/europe/'
const read=file=>fs.readFileSync(file,'utf8')
const target=path.resolve(process.argv[2]||'教堂之城·飞屋旅行.html')
// A single JS literal containing every material can exceed V8's
// string limit before the HTML stream is even opened. Emit only import
// stubs in the JS bundle. Write each file independently in stable order.
const assets=new Map()
const packed={
  name:'offline',
  setup(ctx){
    ctx.onLoad({filter:/\.(?:bin|mp3|gz|webp|jpg)$/},({path:file})=>{
      const name=path.relative(process.cwd(),file)
      const id='pack-'+Buffer.from(name).toString('base64url')
      const mime=({'.jpg':'image/jpeg','.webp':'image/webp'})[path.extname(file)]||''
      assets.set(id,file)
      return {contents:'import {embedded} from "./embedded.js";export default embedded("'+id+'","'+mime+'")',
        loader:'js',resolveDir:path.resolve(dir)}
    })
  }
}
async function main(){
const result=await build({
  entryPoints:[dir+'main.js'],plugins:[packed],format:'iife',target:'es2022',
  minify:true,legalComments:'inline',bundle:true,write:false
})
const code=result.outputFiles[0].text
const model=gzipSync(fs.readFileSync('我们的家.glb'),{level:8}).toString('base64')
const credits=['教堂之城 · 建筑、图像与测绘资料\n\n使用一米为一个场景单位。五座意大利教堂被移入布拉格四处街区。部分雕塑、墙面、灯光及铺地按照片近似，行人为三维角色。']
// Include new chapels and façade studies with their own attributions.
// Stable ordering keeps local single-file builds reproducible.
for(const file of fs.readdirSync(dir,{recursive:true}).filter(q=>path.basename(q)==='CREDITS.txt').sort()){
  credits.push(read(dir+file))
}
for(const book of ['plates','paving','fabric']){
  const data=JSON.parse(read('scripts/europe/'+book+'.json'))
  credits.push((({plates:'米兰大教堂内部',paving:'广场石面与雕像',fabric:'布拉格屋瓦、街面和沿街立面'})[book])+' · 实拍照片衍生纹理\n经裁剪、透视校正、色调与接缝处理。各衍生图像沿用所列原许可。\n\n'+
    Object.entries(data).map(([id,c])=>id+' · '+c.author+' · '+c.license+'\n'+c.page+'\n'+c.terms).join('\n\n'))
}
credits.push(read('THIRD-PARTY.txt'))
// Camera metadata is also used by the separate, higher-resolution guide.
// Keep the images out of the JS parser. The viewer decodes one at a time.
const photos=require('./pairs.cjs')
const catalogue=[],frames=[]
const names=new Set()
for(const {key,id,index,indoor,title,read,frame,author,license,terms,source,fov,stat,camera:q,shift,hShift,bearing,sky,roll:bank,nearClip,reference,returnToView,pragueOnly,visitorTime}of photos){
  if(!/^[a-zA-Z0-9_-]+$/.test(key)||names.has(key))throw Error('Invalid camera id '+key)
  names.add(key)
  const camera=q?{eye:q.eye,target:q.target,up:q.up,cylinder:q.cylinder}:undefined
  const roll=(bearing||0)+(q?.camera?.at(-1)||0)+(bank||0)
  catalogue.push({key,id,index,indoor,title,read,frame,author,license,terms,source,fov,stat,camera,shift,hShift,roll,sky,nearClip,reference,returnToView,pragueOnly,visitorTime})
  frames.push(['frame-'+key,dir+'photographs/'+id+'/'+key+'.webp'])
}
const album='<script id="surveys" type="application/json">'+JSON.stringify(catalogue).replace(/</g,'\\u003c')+'</script>'
credits.push('随页对照实拍 · 保留原作者署名与原许可。缩小并转换为 WebP。\n'+catalogue.map(q=>
  [q.title+' · '+q.author+' · '+q.license,q.source,q.terms===q.source?'':q.terms].join('\n')).join('\n'))
const insert={ASSETS:null,ALBUM:album,
  STYLE:read('web/hud.css')+'\n'+read(dir+'style.css'),MODEL:model,CREDIT:credits.join('\n\n').replace(/<\/script/gi,'<\\/script'),APP:code.replace(/<\/script/gi,'<\\/script')
}
// Treat the page as a stream. Embedded images may push the complete
// document past V8's string ceiling even while each script fits. Only
// replace the existing entry after the final byte has been written.
const template=read(dir+'index.html')
fs.mkdirSync(path.dirname(target),{recursive:true})
const temp=target+'.writing-'+process.pid
const used=new Set()
try{
  const fd=fs.openSync(temp,'wx')
  try{
    let offset=0
    const write=part=>fs.writeFileSync(fd,part,'utf8')
    const embed=([id,file])=>{
      write('<script type="application/octet-stream" id="'+id+'">')
      write(fs.readFileSync(file).toString('base64'))
      write('</script>\n')
    }
    for(const marker of template.matchAll(/__(STYLE|MODEL|CREDIT|APP|ALBUM|ASSETS)__/g)){
      const key=marker[1]
      if(used.has(key))throw Error('Duplicate build insertion '+key)
      used.add(key)
      write(template.slice(offset,marker.index))
      if(key==='ASSETS'){
        for(const id of Array.from(assets.keys()).sort())embed([id,assets.get(id)])
      }else{
        write(insert[key])
        if(key==='ALBUM')frames.forEach(embed)
      }
      offset=marker.index+marker[0].length
    }
    if(used.size!==Object.keys(insert).length)throw Error('Incomplete offline HTML template')
    write(template.slice(offset))
  }finally{fs.closeSync(fd)}
  fs.renameSync(temp,target)
}catch(e){
  if(e.code!=='EEXIST')fs.rmSync(temp,{force:true})
  throw e
}
console.log('已生成',target,(fs.statSync(target).size/1048576).toFixed(1)+' MiB')
  console.log(assets.size+' 项场景资源，'+frames.length+' 张实拍，程序 '+(Buffer.byteLength(code)/1048576).toFixed(1)+' MiB')
}
main().catch(e=>{console.error(e);process.exitCode=1})
