// Pair both views in ONE media stream. Even while the viewer is seeking,
// the wipe cannot show two different timestamps. Source frames and surveyed
// camera paths are prepared by squareFilm.py. No intermediate frame cache.
const path=require('node:path')
const fs=require('node:fs')
const {once}=require('node:events')
const {spawn}=require('node:child_process')

async function sync(page,{key,frame:[width,height],sky=0,clipStart},cache){
  const base=path.resolve(cache,'reportage',key)
  const out=path.resolve(cache,'comparisons',key+'-split.mp4')
  const poses=JSON.parse(fs.readFileSync(base+'-angles.json'))
  const fps=12,duration=8
  if(poses.length!==duration*fps)throw Error('Missing tracking data '+key)
  const dims=width+':'+height
  const archived=process.env.EUROPE_RETRACK==='1'
  const input=archived?['-i',base+'-study.mp4']:['-ss',String(clipStart),'-t',String(duration),'-i',base+'.ogg']
  const reference=archived?'crop='+dims+':0:0':'fps='+fps+',scale='+dims+':flags=lanczos'
  const proc=spawn('ffmpeg',['-y','-loglevel','error',...input,
    '-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
    '-filter_complex','[0:v]'+reference+',setsar=1,format=yuv420p[ref];'+
      '[1:v]scale='+dims+':in_range=pc:out_range=tv,setsar=1,format=yuv420p[model];[ref][model]vstack=inputs=2:shortest=1[v]',
    '-map','[v]','-an','-c:v','libx264','-crf','18','-g',String(fps),'-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',out],
    {stdio:['pipe','ignore','inherit']})
  let failure
  proc.stdin.on('error',e=>{failure=e})
  const closed=once(proc,'close').catch(e=>{failure=e;return [-1]})
  try{
    for(const [j,pose] of poses.entries()){
      const frame=await page.evaluate(({j,pose,sky,fps})=>{
        const {world:w}=europe,cam=w.camera
        cam.position.fromArray(pose.eye)
        cam.up.fromArray(pose.up)
        cam.lookAt(...pose.target)
        cam.up.set(0,1,0)
        cam.fov=pose.fov
        cam.updateProjectionMatrix()
        if(!j)w.reset()
        europe.t=6.73+(j-24)/fps
        w.render(1/fps,europe.t,sky,true)
        return w.renderer.domElement.toDataURL('image/jpeg',.969).split(',')[1]
      },{j,pose,sky,fps})
      if(failure)throw failure
      if(!proc.stdin.write(Buffer.from(frame,'base64')))await once(proc.stdin,'drain')
    }
    proc.stdin.end()
    const [code]=await closed
    if(failure||code)throw failure||Error('Error encoding '+key+' '+code)
    console.log(key,poses.length+' paired frames')
  }finally{
    if(proc.exitCode===null)proc.kill()
    await closed
  }
}
module.exports=sync
