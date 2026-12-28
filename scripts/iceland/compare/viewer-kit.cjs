// Local survey rendering and checks shared by the flight and walking albums.
const fs=require('node:fs'), path=require('node:path')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const root=path.resolve(process.env.CAPTURE_ROOT||'/tmp/ai-runs/home/kirk-real')
const workspace=path.resolve(__dirname,'../../..'),out=path.join(root,'watch')
const local=file=>path.resolve(root,file)
const read=file=>JSON.parse(fs.readFileSync(local(file),'utf8'))
const source=require('./sources.json')
const byId=new Map(source.sources.map(a=>[String(a.id),a]))
const views=[],clips=[]
const relativeToPage=file=>path.relative(out,local(file)).split(path.sep).map(encodeURIComponent).join('/')
const preview=(file,w=1800,h=1200,second=0)=>{
  // Scale all images isotropically and crop only the excess at the edges.
  const args=['-nostdin','-loglevel','error',...(second?['-ss',String(second)]:[]),'-i',local(file),
    '-vf',`scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h},setsar=1`,
    '-an','-frames:v','1','-f','image2pipe','-c:v','mjpeg','-pix_fmt','yuvj420p','-q:v','3','pipe:1']
  return 'data:image/jpeg;base64,'+execFileSync('ffmpeg',args,{maxBuffer:8e6}).toString('base64')
}
// Reproject only the pre-walk build. The new image must come from the
// shutter key in the continuous recording. Match the default height and
// the settled standing pose of the offline recording context.
function walkingPhoto(key='walked'){
  const deck=key==='bar32',lower=key!=='walked'&&!deck
  const spring=key==='closeSpring'
  const stage=deck?0:key==='close137'||spring?2:1
  const title=deck?'上瀑石滩 · 枯水':lower?'双瀑近景 · '+(spring?'春雾':stage===2?'丰水':'常水'):'山瀑同框'
  const movie=deck?'钢台前沿与三档水量':lower?'下瀑步道与三档水量':'北岸徒步与回家'
  const {waypoints,stamps,width:w,height:h,errors}=read('delivery/'+movie+'.json')
  const photo='delivery/'+title+'.png',png=fs.readFileSync(local(photo))
  assert(!errors.length&&stamps.some(([t,s])=>s===(lower||deck?title:'按 O 拍摄教会山')))
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  assert.deepEqual([w,h],[png.readUInt32BE(16),png.readUInt32BE(20)])
  const q=waypoints.find(p=>p.name===title)
  const resume=waypoints.find(p=>p.name===(deck?'上瀑恢复视角':lower?'下瀑恢复视角':'恢复步行视角'))
  assert(q.kind===(lower?'grass':'steel')&&q.e===resume.e&&q.n===resume.n&&q.asl===resume.asl)
  const {e,n,angle,pitch,lens}=q,z=q.asl+1.65*.912
  const start=[e,n,z,e+50*Math.sin(angle),n+50*Math.cos(angle),z+50*Math.tan(pitch),lens*(w<h?78:67)]
  const sky=deck?5:spring?6:2
  assert.equal(q.sky,sky)
  return {path:photo,w,h,start,sky,stage}
}
function view(type,group,lens,title,file,id,caption,option={}){
  const {baseline='base',release='release',season,flow,key=lens}=option
  const series=(folder,g=group,k=lens)=>{
    const dir=folder+'/'+g
    const {w,h,info,errors,platform,flow}=read(dir+'/survey.json')
    assert(!errors?.length&&info[k].count===1&&platform!=='absent',dir+' '+k)
    return {w,h,platform,stage:flow,path:dir+'/'+k+'.jpg',...info[k]}
  }
  const old=series(baseline),after=option.shutter?walkingPhoto(lens):series(release)
  if(option.shutter||flow==='丰水'||flow==='枯水')assert.equal(old.stage,after.stage)
  if(flow==='枯水')assert.equal(after.stage,0)
  if(flow==='丰水')assert.equal(after.stage,2)
  assert.deepEqual([old.w,old.h,old.start,old.sky],[after.w,after.h,after.start,after.sky])
  if(option.expected)assert.deepEqual([after.start,after.sky],[option.expected,5])
  if(!option.shutter)assert.equal(old.platform,after.platform)
  assert(!views.some(v=>v.key===key),'Duplicate survey bookmark '+key)
  const images=[file,old.path,after.path],source=byId.get(String(id))
  assert(source,String(id))
  if(season){
    const dusk=series(release,season,lens+'Fall')
    assert.deepEqual([after.w,after.h,after.start,3],[dusk.w,dusk.h,dusk.start,dusk.sky])
    images.push(dusk.path)
  }
  if(option.spring){
    const may=option.shutter?walkingPhoto('closeSpring'):series(release,'Spring',lens)
    assert.deepEqual([after.w,after.h,after.start,6,2],[may.w,may.h,may.start,may.sky,may.stage])
    assert.equal(after.stage,may.stage)
    assert.equal(after.sky,option.shutter?2:4)
    images.push(may.path)
  }
  const {w,h,start:[e,n,z]}=after
  const width=type==='木屋'?1000:w,height=2*Math.round(width*h/w/2)
  const thumb=preview(after.path,228,146)
  const frames=images.map(img=>preview(img,width,height))
  const {author,license,license_url:lic,source:url}=source
  views.push({type,title,key,w,h,caption,flow,id,author,license,lic,url,thumb,frames,
    lights:option.spring?[option.shutter?'白昼':'秋晴','春雾']:undefined,
    location:[e,n,z].map(n=>Math.round(n*10)/10)})
}
function clip(group,title,file,second,caption,sourceId){
  const {streams:[v]}=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries',
    'stream=width,height,duration,nb_frames','-of','json',local(file)]))
  assert(+v.duration>second&&+v.nb_frames>1,file)
  const link=sourceId?byId.get(String(sourceId)):null
  // Keep chapters tied to the actual take. Only pass the time and label
  // to the album, never the full capture log or its local file paths.
  const log=file.replace(/\.mp4$/,'.json')
  let chapters=[]
  if(file.startsWith('delivery/')&&log!==file&&fs.existsSync(local(log))){
    const {stamps,timeline}=read(log)
    chapters=stamps||timeline?.map(q=>[q.at,q.title||(q.quad?'航拍对照':'实拍与游戏')])||[]
    chapters.forEach(([at,label],i)=>assert(at>=0&&at<v.duration&&typeof label==='string'&&
      (!i||at>=chapters[i-1][0]),file+' @ '+at))
  }
  clips.push({type:group,title,key:'film'+clips.length,url:relativeToPage(file),w:v.width,h:v.height,
    seconds:Number(v.duration),chapters,thumb:preview(file,228,146,second),caption,source:link?.source,author:link?.author,id:sourceId})
}
function write(startPage='冰岛·从家出发.html',customize=html=>html){
  const info={views,clips,index:relativeToPage('watch/教会山·素材索引.html'),count:source.stats.sources,
    home:pathToFileURL(path.join(workspace,startPage)).href}
  fs.mkdirSync(out,{recursive:true})
  const template=customize(fs.readFileSync(path.join(__dirname,'viewer.html'),'utf8'))
    .replace('/*__PLAYER__*/',()=>fs.readFileSync(path.join(__dirname,'viewer.js'),'utf8'))
  const report=path.join(out,'教会山·实景对照.html')
  const json=JSON.stringify(info).replace(/</g,'\\u003c')
  fs.writeFileSync(report,template.replace('/*__SURVEY__*/',()=>json))
  console.log(report,views.length,'views',clips.length,'films',fs.statSync(report).size,'bytes')
}
module.exports={view,clip,write,local,walkingPhoto}
