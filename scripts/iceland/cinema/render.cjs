// Local offline cinema driver. The original game and its interactive quality
// limits stay untouched. GL renders every shutter sample, including mirrors.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const {once}=require('node:events'),{spawn}=require('node:child_process'),{gzipSync}=require('node:zlib')
const {build}=require('esbuild'),{chromium}=require('playwright-core')
const root=path.resolve(__dirname,'../../..')
async function bundle(){
 const result=await build({entryPoints:[path.join(__dirname,'engine.js')],bundle:true,target:'es2022',format:'iife',
  minify:false,write:false,loader:{'.webp':'dataurl','.mp3':'dataurl'},plugins:[{
    name:'film-mirrors',setup(env){
      // The game switches atlas channels when the preset changes. A time
      // lapse traverses those boundaries, so blend the projected occlusions
      // after each tap has been compared with its own local depth.
      env.onLoad({filter:/iceland\/saebol-sun\.js$/},({path})=>{
        let src=fs.readFileSync(path,'utf8')
        const fun='float streetSun(vec3 p,vec3 normal){',selector='int k=july>.5?2:lightMix.y>.52?1:0;'
        const last='return 1.-shadow*use*(1.-lightMix.z);'
        for(const part of [fun,selector,last])if(!src.includes(part))throw Error('Street atlas changed')
        src=src.replace(fun,'float streetExposure(vec3 p,vec3 normal,int k){').replace(selector,'')
        src=src.replace(last,last+`
          }
          float streetSun(vec3 p,vec3 normal){
            vec3 w=vec3(max(0.,lightMix.x-july),lightMix.y,july);
            float sum=dot(w,vec3(1.));
            if(sum<.001)return 1.;
            w/=sum;
            float sun=1.;
            if(w.x>.0001)sun-=w.x*(1.-streetExposure(p,normal,0));
            if(w.y>.0001)sun-=w.y*(1.-streetExposure(p,normal,1));
            if(w.z>.0001)sun-=w.z*(1.-streetExposure(p,normal,2));
            return sun;`)
        return {contents:src,loader:'js'}
      })
      env.onLoad({filter:/airship\/bouquet\.js$/},({path})=>{
        const src=fs.readFileSync(path,'utf8')
        const at='vec3 excess=max(c-.75,vec3(0.));'
        if(!src.includes(at))throw Error('Missing balloon film response')
        const glow=`
          // Cool polar light on the latex, amber bounced up by the porch.
          vec3 polar=mix(vec3(.186,.063,.228),vec3(.071,.325,.256),smoothstep(-.32,.91,skyArc));
          float catchLight=exp(-38.*pow(abs(skyArc-.49),2.));
          vec3 edgeLight=polar*(.186*silk+.56*fresnel+.26*catchLight);
          vec3 lantern=vec3(.306,.114,.035)*(1.-skyLight)*(1.-skyLight);
          c+=lightMix.z*(edgeLight+rgb*(.18+lantern))*openSky*(.33+.67*edge)*access;
          `
        return {contents:src.replace(at,glow+at),loader:'js'}
      })
      env.onLoad({filter:/iceland\/fjord\.js$/},({path})=>{
        let contents=fs.readFileSync(path,'utf8')
        const sub=(old,val)=>{
          if(!contents.includes(old))throw Error('Mirror shader changed: '+old)
          contents=contents.replace(old,val)
        }
        sub('steady=anchored','steady=false&&anchored')
        // Paint the moving hull in the shared water target, before the
        // original shader bends the reflection along the wave normals.
        sub('renderer.render(scene,camera)','renderer.render(scene,camera)\n    scene.userData.filmMirror?.(renderer,camera)')
        sub('.54,1040/viewport.x','.91,5120/viewport.x')
        sub('.34,498/viewport.x','.66,3200/viewport.x')
        return {contents,loader:'js'}
      })
    }
  }]})
 return result.outputFiles[0].contents
}
function videoSink(file,w,h,fps,codec){
 const preview=codec==='proxy'
 const encoder=preview?['-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','14']:
    ['-pix_fmt','p416le','-c:v','prores_videotoolbox','-profile:v','5','-realtime','0']
 const temp=file+'.work.'+(preview?'mp4':'mov')
 const p=spawn('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba64le','-video_size',w+'x'+h,
  '-framerate',String(fps),'-i','pipe:0','-an','-vf','vflip,scale=in_range=pc:out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,setsar=1',
  ...encoder,'-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv','-movflags','+write_colr',temp],
  {stdio:['pipe','ignore','inherit']})
 const done=once(p,'close')
 let fault
 p.stdin.on('error',e=>{fault=e})
 return {async put(buf){
    if(fault||p.exitCode!=null)throw fault||Error('Encoder quit')
    await new Promise((ok,bad)=>p.stdin.write(buf,e=>e?bad(e):ok()))
   },async close(save){p.stdin.end();const [n]=await done;if(save){
      if(n||fault)throw fault||Error('Encoder failed '+n)
      fs.renameSync(temp,file)
   }}}
}
async function run(config,compile=bundle){
 const {w=960,h=Math.round(w*9/16),fps=30,spp=1,out,takes,codec='stills',caption=true}=config
 if(!out||!Array.isArray(takes)||!takes.length||![w,h,spp,fps].every(x=>Number.isInteger(x)&&x>0))throw Error('Missing or invalid render settings')
 const js=await compile(), video=codec!=='stills'
 fs.mkdirSync(out,{recursive:true})
 // The home file may be actively edited while a long render is underway.
 // Hold the same revision as the game bundle for the entire shot list.
 const house=takes.some(t=>t.home)?gzipSync(fs.readFileSync(path.join(root,'我们的家.glb')),{level:1}):null
 let sink,at=0,browser
 const direct=video&&process.env.DRIVER!=='playwright'?require('./transport.cjs')(out):null
 const server=http.createServer(async(req,res)=>{
   const send=(mime,b)=>{res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store'});res.end(b)}
   try{
    if(direct&&req.url===direct.key+'/control')return await direct.receive(req,res)
    if(req.url===(direct?.key||'/'))return send('text/html','<!DOCTYPE html><meta charset=utf-8><title>Kirkjufell</title><link rel=icon href="data:,"><script src="/film.js"></script>'+(direct?'<script>'+direct.script+'</script>':''))
    if(req.url==='/film.js')return send('text/javascript',js)
    if(house&&req.url==='/home')return send('application/octet-stream',house)
    if(req.url==='/frame/'+at&&req.method==='POST'&&sink){
      const bytes=w*h*8
      if(Number(req.headers['content-length'])!==bytes)throw Error('Unexpected frame size')
      const raw=Buffer.allocUnsafe(bytes);let n=0
      for await(const chunk of req)n+=chunk.copy(raw,n)
      if(n!==bytes)throw Error('Partial frame')
      const start=Date.now()
      await sink.put(raw);at++
      if(process.env.PROFILE)console.log('encode',Date.now()-start)
      return send('text/plain','ok')
    }
    res.writeHead(404);res.end()
   }catch(e){console.error(e.message);res.writeHead(500);res.end()}
 })
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 try{
  const args=['--disable-background-timer-throttling','--disable-renderer-backgrounding',
   '--disable-backgrounding-occluded-windows','--disable-gpu-watchdog','--enable-unsafe-swiftshader']
  const url='http://127.0.0.1:'+server.address().port
  const errors=[]
  let call
  if(direct){
    browser=direct
    await browser.start(url,args)
    call=direct.call
  }else{
    browser=await chromium.launch({channel:'chrome',args})
    const page=await browser.newPage({viewport:{width:960,height:540}})
    page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
    page.on('console',m=>{const t=m.text()
     if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY|CONTEXT_LOST/.test(t)){
       if(errors.length<3)console.error(t.slice(0,2400))
       errors.push(t.slice(0,200))
     }else if(m.type()==='log')console.log(t.slice(0,500))
    })
    await page.goto(url+'/')
    call=(name,arg)=>page.evaluate(({name,arg})=>window[name](arg),{name,arg})
  }
  const begin=Date.now()
  const info=await call('ready',{w,h,fps,spp,video,caption,options:config.options||{}})
  console.log(info,((Date.now()-begin)/1e3).toFixed(2)+'s')
  if(config.probe)fs.writeFileSync(path.join(out,'probe.json'),JSON.stringify(await call('probe',config.probe)))
  for(const take of takes){
   const {id,frames=Math.round((take.duration??1/fps)*fps),start=0}=take
   if(!/^[a-zA-Z0-9_-]+$/.test(id))throw Error('Invalid name')
   const prefix=path.join(out,id)
   const samples=take.samples||(!video?[.5]:null)||Array.from({length:frames},(_,i)=>(i+start+.5)/(frames+(take.extraFrames||0)))
   if(video)sink=videoSink(prefix+(codec==='proxy'?'.mp4':'.mov'),w,h,fps,codec)
   const t0=Date.now()
   await call('begin',take)
   for(const [i,u] of samples.entries()){
    const result=await call('frame',{u,i,at})
    if(process.env.PROFILE&&video)console.log('gpu, transport',result.map(Math.round))
    if(errors.length)throw Error(errors[0])
    if(!video){
      const name=prefix+(samples.length===1?'':'-'+('00'+i).slice(-3))+'.jpg'
      fs.writeFileSync(name,Buffer.from(result,'base64'))
    }
    if(i===0||(i+1)%10===0||i+1===samples.length){
      const sec=(Date.now()-t0)*.001
      console.log(id,i+1+'/'+samples.length,sec.toFixed(2)+'s',((i+1)/sec).toFixed(3)+' fps')
    }
   }
   if(sink){const current=sink;sink=null;await current.close(true)}
  }
 }finally{
  await browser?.close()
  server.close()
  if(sink)await sink.close(false)
 }
}
if(require.main===module)run(JSON.parse(fs.readFileSync(process.argv[2],'utf8'))).catch(err=>{console.error(err);process.exitCode=1})
module.exports={run}

