// Local, offline WebGL capture. The movie uses the same public HTML as the
// interactive viewer. No private build, browser chrome or CSS in the film.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const {once}=require('node:events')
const {spawn}=require('node:child_process'),{parseArgs}=require('node:util')
const {buildSync}=require('esbuild')
const transport=require('../iceland/cinema/transport.cjs')
const root=path.resolve(__dirname,'../..')
const {values}=parseArgs({options:{
  out:{type:'string'},width:{type:'string'},fps:{type:'string'},board:{type:'boolean'},frames:{type:'string'}
}})
const board=!!values.board,width=Number(values.width||(board?864:3840)),height=width*9/16,fps=Number(values.fps||30)
const out=path.resolve(values.out||(board?'/tmp/ai-runs/home/code-board':path.join(root,'预览/代码世界/代码世界·从窗边到瀑布·4K.mp4')))
const file=path.join(root,'我们的家.html')
const samples=[0,1.35,2.55,3.6,4.6,5.45,6.45,7.26,8.1,9.25,10.9,12.2,13.4,14.46,
  14.56,15.36,16.5,17.75,19.6,21.89,22,23.47,25.65,26.4,27.93,29,30,31.51,
  32.75,34,35.39,37.4,38,39.82,40.99,41.99,43.28,44.68,46.15,47.9,49.45,52,54,
  54.68,55.82,57.8,60.43,62,64.2,66,68.96]
function encode(){
  const temp=out+'.'+process.pid+'.part.mp4'
  const credits=fs.readFileSync(path.join(root,'THIRD-PARTY.txt'),'utf8')
  // End the warm interior's reference chain after the 1.32 s + 9.2 s reveal.
  // Even neutral RGB may otherwise inherit small chroma residuals from P/B frames.
  const mono=Math.ceil(10.6*fps)
  const child=spawn('ffmpeg',['-nostdin','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba',
    '-video_size',width+'x'+height,'-framerate',String(fps),'-i','pipe:0','-an','-vf',
    `vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,lutyuv=u=128:v=128:enable='gte(n,${mono})'`,
    '-c:v','libx264','-crf','15','-force_key_frames',`expr:eq(n,${mono})`,'-forced-idr','1',
    '-threads','5','-x264-params','rc-lookahead=10:ref=2','-preset','fast','-pix_fmt','yuv420p','-color_primaries','bt709','-colorspace','bt709',
    '-color_trc','bt709','-metadata','comment='+credits,'-movflags','+faststart',temp],{stdio:['pipe','ignore','inherit']})
  const done=once(child,'close')
  let fault
  child.stdin.on('error',e=>{fault=e})
  return {
    async put(buffer){
      if(fault||child.exitCode!==null)throw fault||Error('Encoder stopped')
      await new Promise((ok,no)=>child.stdin.write(buffer,e=>e?no(e):ok()))
    },
    async close(success){
      child.stdin.end()
      const [rc]=await done
      if(rc||fault||!success){
        fs.rmSync(temp,{force:true})
        if(success)throw fault||Error('FFmpeg failed with exit '+rc)
      }else fs.renameSync(temp,out)
    }
  }
}
async function run(){
  if(width%32||width<320||width>7680||!Number.isInteger(width)||![24,25,30,48,60].includes(fps))
    throw Error('Expected a 16:9 width divisible by 32, and a film or video frame rate')
  fs.accessSync(file)
  fs.mkdirSync(board?out:path.dirname(out),{recursive:true})
  const scratch='/tmp/ai-runs/home/code-world'
  fs.mkdirSync(scratch,{recursive:true})
  const browser=transport(scratch),prefix=browser.key,endpoint=prefix+'/frame/'
  const driver=buildSync({entryPoints:[path.join(__dirname,'driver.js')],target:'es2022',bundle:true,
    format:'iife',minify:true,write:false}).outputFiles[0].text+';'+browser.script
  const fd=fs.openSync(file,'r'),head=Buffer.alloc(256)
  fs.readSync(fd,head);fs.closeSync(fd)
  const startAt=head.indexOf('<head>')+6
  if(startAt<6)throw Error('Public HTML has no head')
  const raw=board?null:Buffer.allocUnsafe(width*height*4)
  let encoder,at=0,success=false,writing=false
  const server=http.createServer(async(req,res)=>{
    try{
      if(req.url===prefix+'/control')return await browser.receive(req,res)
      if(req.url===prefix+'/driver.js'){
        res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'})
        return res.end(driver)
      }
      if(req.url===prefix&&req.method==='GET'){
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
        res.write(head.subarray(0,startAt))
        res.write('<script src="'+prefix+'/driver.js"></script>')
        return fs.createReadStream(file,{start:startAt}).pipe(res)
      }
      if(req.url==='/favicon.ico'){res.writeHead(204);return res.end()}
      if(encoder&&req.method==='POST'&&at>0&&req.url===endpoint+(at-1)){
        // The previous response was lost after FFmpeg accepted this frame.
        req.resume();res.writeHead(204);return res.end()
      }
      if(encoder&&req.url===endpoint+at&&req.method==='POST'){
        if(writing){req.resume();res.writeHead(503);return res.end()}
        const n=width*height*4
        if(Number(req.headers['content-length'])!==n)throw Error('Bad frame length')
        writing=true
        try{
          let pos=0
          for await(const chunk of req)pos+=chunk.copy(raw,pos)
          if(pos!==n)throw Error('Incomplete frame')
          await encoder.put(raw);at++
        }finally{writing=false}
        res.writeHead(204);return res.end()
      }
      res.writeHead(404);res.end()
    }catch(e){console.error(e);res.writeHead(500);res.end()}
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  try{
    await browser.start('http://127.0.0.1:'+server.address().port,[
      '--enable-unsafe-swiftshader','--disable-gpu-watchdog','--disable-background-timer-throttling',
      '--disable-renderer-backgrounding','--window-size='+width+','+height])
    const {frames}=await browser.call('begin',{width,height,fps,endpoint,board})
    const indexes=board?(values.frames?values.frames.split(',').map(Number):samples).map(t=>Math.round(t*fps)):
      Array.from({length:frames},(_,i)=>i)
    if(!board)encoder=encode()
    const start=Date.now()
    console.log({width,height,fps,frames: indexes.length})
    for(const index of indexes){
      if(!Number.isInteger(index)||index>=frames||index<0)throw Error('Invalid sample index')
      const {image,...info}=await browser.call('frame',{index,board})
      if(board)fs.writeFileSync(path.join(out,'f'+String(index).padStart(4,'0')+'.jpg'),Buffer.from(image,'base64'))
      if(board||index%fps===0||index===frames-1)console.log(JSON.stringify({...info,elapsed:(Date.now()-start)/1000}))
    }
    success=board||at===frames
    if(!success)throw Error('Frame count mismatch')
  }finally{
    await browser?.close()
    server.close()
    if(encoder)await encoder.close(success)
  }
  console.log(out)
}
run().catch(e=>{console.error(e);process.exitCode=1})
