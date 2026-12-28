/* Four synchronized, uncropped cameras. Run from the external data root.
 * I=/path/to/iceland node .../aerial.cjs base revision output [CDAB]
 * Or set AIR_REF to the folder containing all four Caio-344769XX.mp4.
 * Half-second samples use the *same decoded source frames* as sfm.py.
 * Video time is normalized from 30000/1001 to 30 by changing the time
 * base. No colour matching, reprojection, frame blending or extra crop.
 */
const fs=require('node:fs')
const {execFileSync}=require('node:child_process')
const {join}=require('node:path')
const assert=require('node:assert/strict')
const ribbon=require('./ribbon.cjs')
const [before,after,out,tracks='CDAB']=process.argv.slice(2)
const paths={
  A:['caio',28,26,'南坡回望',join(process.env.I||'../iceland','aerial/Caio-Cezar-34476928.mp4')],
  B:['caio2',25,17,'越过草坡','refs/video/clips/Caio-34476925.mp4'],
  C:['caio20',20,8,'沿公路升高','refs/air14/clips/Caio-34476920.mp4'],
  D:['caio24',24,11,'横越山脚','refs/air14/clips/Caio-34476924.mp4']
}
const views=require('./views.json')
function inspect(file){
  return JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries',
    'stream=width,height,avg_frame_rate,nb_frames','-of','json',file])).streams[0]
}
function certifiedFrame(file,length){
  const log=require('node:child_process').spawnSync('ffmpeg',['-nostdin','-v','info','-xerror','-threads','4','-i',file,
    '-an','-vf','scale=224:126:flags=lanczos,format=gray,showinfo,fps=1,showinfo','-f','null','-'],
  {maxBuffer:4*1024*1024,encoding:'utf8'})
  assert.equal(log.status,0)
  const checks=new Map()
  for(const [,key,n,pts,h] of log.stderr.matchAll(/\[Parsed_showinfo_(\d+) @ .*?\] n:\s*(\d+).*?pts:\s*(\d+).*?checksum:([A-F0-9]+)/g)){
    if(!checks.has(key))checks.set(key,[])
    checks.get(key).push({n:+n,pts:+pts,h})
  }
  const [whole,selected]=checks.values()
  assert.equal(selected.length,length+1)
  const index=new Map(whole.map(row=>[row.h,row]))
  assert.equal(index.size,whole.length)
  return selected.map(({h},i)=>{
    const {n,pts}=index.get(h)
    assert.equal(n,14+30*i);assert.equal(pts,1001*n)
    return n
  })
}
function recording(dir,track,name,key,sky,seconds){
  const folder=join(dir,'fly'+track)
  const body=JSON.parse(fs.readFileSync(join(folder,'survey.json')))
  const row=body.info[name],record=join(folder,'survey.mp4')
  assert.equal(body.errors?.length||0,0)
  assert.equal(body.frame,seconds*30)
  assert.equal(row.count,body.frame)
  assert.equal(row.sky,sky)
  assert.equal(row.poses,seconds+1)
  assert.deepEqual(row.start,key[0]);assert.deepEqual(row.end,key[1])
  // Catmull-Rom evaluation rounds even exact integer keys at i / count.
  if(row.cameraPath)for(let i=0;i<seconds;i++){
    const got=row.cameraPath[30*i],expected=key[3][i]
    assert.equal(got.length,expected.length)
    assert.ok(got.every((x,k)=>Math.abs(x-expected[k])<1e-9))
  }
  const m=inspect(record)
  assert.deepEqual([m.width,m.height,m.avg_frame_rate,+m.nb_frames],[1920,1080,'30/1',body.frame])
  return record
}
async function movie(track){
  const [name,id,len,title,original]=paths[track],view=views[name]
  const raw=process.env.AIR_REF?join(process.env.AIR_REF,'Caio-344769'+id+'.mp4'):original
  const m=inspect(raw)
  assert.deepEqual([m.width,m.height,m.avg_frame_rate],[3840,2160,'30000/1001'])
  const frames=certifiedFrame(raw,len)
  const fall=recording(after,track+'Fall',name+'Fall',view,3,len)
  const old=recording(before,track,name,view,2,len)
  const day=recording(after,track,name,view,2,len)
  const head=join(out,track+'-top.png'),foot=join(out,track+'-bottom.png')
  await ribbon(head,{titles:['航拍实景　'+title,'新版　秋暮'],detail:['Caio Cezar   /   344769'+id,'与实拍同一视角'],height:64})
  await ribbon(foot,{titles:['原版　白昼','新版　白昼'],detail:['改造前','相同的飞行路线'],height:64})
  const output=join(out,track+'.mp4')
  const sources=[raw,fall,old,day,head,foot]
  const lines=[0,1,2,3].map(i=>{
    const clip=i===0?'trim=start_frame='+frames[0]+':end_frame='+frames.at(-1)+',':''
    const range=i===0?'tv':'pc'
    return '['+i+':v]'+clip+'settb=1/30,setpts=N,scale=960:540:flags=lanczos:in_range='+range+
      ':out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setsar=1[p'+i+']'
  })
  for(let k=0;k<2;k++)lines.push('['+(4+k)+':v]scale=1920:64:out_range=tv:out_color_matrix=bt709,format=yuv420p[t'+k+']')
  lines.push('[p0][p1]hstack=inputs=2[top]','[p2][p3]hstack=inputs=2[bot]',
    '[top]pad=1920:604:0:64[t]','[bot]pad=1920:604:0:64[b]',
    '[t][t0]overlay=eof_action=repeat:repeatlast=1[u]','[b][t1]overlay=eof_action=repeat:repeatlast=1[v]',
    '[u][v]vstack=inputs=2[out]')
  execFileSync('ffmpeg',['-nostdin','-y','-v','error',...sources.flatMap(s=>['-threads','3','-i',s]),
    '-filter_complex',lines.join(';'),'-map','[out]','-an','-r','30','-c:v','libx264','-threads','7',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-pix_fmt','yuv420p','-crf','17',
    '-preset','fast','-movflags','+faststart',output],{stdio:'inherit'})
  const v=inspect(output)
  assert.deepEqual([v.width,v.height,v.avg_frame_rate,+v.nb_frames],[1920,1208,'30/1',len*30])
  const log={id:'344769'+id,name,title,keyFrames:frames,length:len,sources:sources.slice(0,4),result:v}
  fs.writeFileSync(join(out,track+'.json'),JSON.stringify(log,null,2)+'\n')
  console.log(track,title,+v.nb_frames)
}
async function run(){
  fs.mkdirSync(out,{recursive:true})
  for(const track of tracks)await movie(track)
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
