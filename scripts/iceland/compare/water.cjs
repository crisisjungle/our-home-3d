/* Three synchronized columns. Never mix recorded light, camera or pixels into
 * the two rendered streams. 108 frames at 30 Hz repeated at successive crops.
 * Run from the reconstruction cache after jets_motion.py with "before" and
 * a new recording, optionally setting CLIPS_ROOT and JETS_DIR. */
const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const ribbon=require('./ribbon.cjs')
const jets=process.env.JETS_DIR||'jets14',clips=process.env.CLIPS_ROOT||'refs/air14/clips'
const sensors={
  Glenn:{file:'Glenn-13295821.mp4',credit:'Glenn Langhorst',w:540,h:960,
    views:[['下瀑全景',0,130,540],['两段落差',78,294,252],['北侧水帘',327,353,207]]},
  Filippo:{file:'Filippo-32153148.mp4',credit:'Filippo V',w:600,h:800,
    views:[['上瀑全景',0,0,600],['侧向落水',0,248,414],['分水岩与水帘',121,380,234],['南侧支流',0,442,210]]}
}
const ff=(...args)=>execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-y',...args],{stdio:'inherit'})
async function compare(name,group,out){
  const src=sensors[name],fps=30
  fs.mkdirSync(out,{recursive:true})
  const tmp=fs.mkdtempSync(path.join(out,'cuts-'))
  const recordings=[process.env.JETS_BASE||'before',group].map(g=>path.join(jets,g,name))
  const paths=[path.join(clips,src.file),...recordings.map(d=>path.join(d,'survey.mp4'))]
  const logs=recordings.map(d=>JSON.parse(fs.readFileSync(path.join(d,'survey.json'),'utf8')))
  const expected=require('./sensors.json')[name][0]
  for(const r of logs){
    const pose=r.info[name]
    if(!pose||pose.count!==108||r.errors.length||r.w!==2*src.w||r.h!==2*src.h||r.fps!==fps||
       [pose.start,pose.end].some(a=>a.length!==expected.length||a.some((x,j)=>Math.abs(x-expected[j])>1e-7)))
      throw Error('Check the '+name+' frame-30 lens and recording parameters')
  }
  const manifest={sources:paths,region:src.views,grid:[src.w,src.h],fps,frames:108}
  const list=[]
  try{
    for(const [k,[subject,x,y,w]]of src.views.entries()){
      const header=path.join(tmp,'title.png')
      await ribbon(header,{width:2160,height:92,titles:['实拍  ·  '+src.credit,'改造前  ·  同机位','重建后  ·  同机位'],
        detail:[subject,'离线旧版','枯水  /  30 帧每秒']})
      const graph=paths.map((_,i)=>'['+i+':v]trim=end_frame=108,setpts=N/(30*TB),scale='+(2*src.w)+':'+(2*src.h)+
        ':flags=lanczos,crop='+[2*w,8*w/3,2*x,2*y].join(':')+',scale=720:960:flags=lanczos,format=yuv420p,setsar=1[s'+i+']')
      graph.push('[s0][s1][s2]hstack=inputs=3:shortest=1[triptych]','[3:v]format=yuv420p,setsar=1[b]',
        '[b][triptych]vstack=inputs=2:shortest=1[out]')
      const file=k+'.mp4'
      ff(...paths.flatMap(p=>['-threads','2','-i',p]),'-loop','1','-framerate','30','-i',header,
        '-filter_complex',graph.join(';'),'-map','[out]','-frames:v','108','-r','30','-an','-c:v','libx264',
        '-threads','5','-preset','fast','-crf','16','-pix_fmt','yuv420p',path.join(tmp,file))
      list.push('file '+file)
    }
    const cut=path.join(tmp,'cuts.txt'),target=path.join(out,name+'.mp4')
    fs.writeFileSync(cut,list.join('\n')+'\n')
    ff('-f','concat','-i',cut,'-c','copy','-movflags','+faststart',target)
    const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-count_frames',
      '-show_entries','stream=width,height,nb_read_frames,r_frame_rate,duration','-of','json',target]))?.streams[0]
    if(probe.width!==2160||probe.height!==1052||probe.r_frame_rate!=='30/1'||Number(probe.nb_read_frames)!==108*src.views.length)
      throw Error(JSON.stringify(probe))
    fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify({...manifest,...probe},null,2)+'\n')
    console.log(name,probe.width,probe.height,probe.nb_read_frames)
  }finally{
    fs.rmSync(tmp,{force:true,recursive:true})
  }
}
async function run(){
  const [group,out,...views]=process.argv.slice(2)
  if(!out)throw Error('Specify a recording group and output directory')
  for(const camera of views.length?views:Object.keys(sensors))await compare(camera,group,out)
}
run().catch(error=>{console.error(error);process.exitCode=1})

