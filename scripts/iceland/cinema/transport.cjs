// Video transports ~66 MB per UHD frame. Running the page without a live
// inspector avoids a duplicate Base64 payload, and keeps frame order under
// back-pressure. Control messages carry only the engine's four public calls.
const fs=require('node:fs'),path=require('node:path')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {randomUUID}=require('node:crypto')

async function operator(){
 const error=console.error.bind(console)
 let fault=''
 console.error=(...v)=>{fault=v.join(' ').slice(0,2600);error(...v)}
 window.addEventListener('error',event=>{fault=event.message})
 let answer={}
 for(;;){
   const next=await fetch(location.pathname+'/control',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(answer)})
   if(!next.ok||next.status===204)return
   const {name,arg}=await next.json()
   try{
     if(!['ready','probe','begin','frame'].includes(name))throw Error('Invalid command')
     const result=await window[name](arg)
     if(fault)throw Error(fault)
     answer={result}
   }catch(e){answer={error:String(e.stack||e).slice(0,3200)}}
 }
}
function transport(dir){
 const key='/'+randomUUID()
 let child,closed,userData,waiting,pending,poll,failed,closing=false
 function reject(e){
   failed=e
   if(pending)pending.reject(e)
   if(waiting)waiting.reject(e)
 }
 function pump(){
   if(poll&&waiting){
     const {msg}=waiting;pending=waiting;waiting=null
     poll.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
     poll.end(JSON.stringify(msg));poll=null
   }
 }
 return {
   key,script:'('+operator.toString()+')()',
   async receive(req,res){
      if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')){res.writeHead(405);res.end();return}
      const data=[]
      for await(const b of req)data.push(b)
      const {result,error}=JSON.parse(Buffer.concat(data).toString())
      if(closing){res.writeHead(204);res.end();return}
      if(pending){
        if(error)pending.reject(Error(error))
        else pending.resolve(result)
        pending=null
      }
      poll=res;pump()
   },
   async start(url,args){
     const exe=process.env.FILM_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
     if(!fs.existsSync(exe))throw Error('Set FILM_CHROME to the local Chrome executable')
     userData=fs.mkdtempSync(path.join(dir,'.film-profile-'))
     child=spawn(exe,['--headless=new','--no-first-run','--no-default-browser-check','--disable-component-update',
        '--disable-sync','--disable-background-networking','--disable-default-apps','--disable-extensions','--mute-audio',
        '--disable-dev-shm-usage','--window-size=960,540','--user-data-dir='+userData,...args,url+key],{stdio:'ignore'})
     closed=once(child,'close')
     child.once('exit',code=>{if(!closing)reject(Error('Render window closed: '+code))})
     child.once('error',reject)
   },
   async call(name,arg){
     if(failed)throw failed
     if(waiting||pending)throw Error('Only one frame may be in transit')
     let timer
     try{
       return await new Promise((resolve,fail)=>{
         timer=setTimeout(()=>fail(Error('No reply for '+name+' in 300 seconds')),300000)
         waiting={resolve,reject:fail,msg:{name,arg}}
         pump()
       })
     }finally{clearTimeout(timer)}
   },
   async close(){
     closing=true
     if(poll){poll.writeHead(204);poll.end();poll=null}
     if(child&&child.exitCode===null)child.kill('SIGTERM')
     if(closed)await closed
     if(userData)fs.rmSync(userData,{force:true,recursive:true,maxRetries:4,retryDelay:150})
   }
 }
}
module.exports=transport
