// node scripts/europe/finish-film.cjs <study root> [scene HTML]
// Keep the film and the human-readable attribution sheet together.
const {join,resolve}=require('node:path')
const fs=require('node:fs')
const {spawnSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {cuts,duration,segments}=require('./itinerary.cjs')
const root=resolve(process.argv[2]),studio=join(root,'studio'),film=join(studio,'film')
const scene=resolve(process.argv[3]||'教堂之城·飞屋旅行.html')
const {readFileSync:read,writeFileSync:write}=fs
const metadata=join(studio,'chapter.txt')
const output=join(studio,'composed.mp4')
const license='https://creativecommons.org/licenses/by-sa/4.0/'
const lines=[';FFMETADATA1','title=教堂之城 · 从红瓦到花窗','artist=我们的家','genre=建筑漫游',
  'comment=离线三维场景逐帧渲染。城市数据 © IPR Praha。录音 Gampe、Francesco Bini、Elekes Andor。完整署名请见随附的影像来源。',
  'copyright=CC BY-SA 4.0 '+license]
const timeline=[]
for(const [j,[t,name]] of segments.entries()){
  assert(cuts.some(c=>c.start===t))
  lines.push('[CHAPTER]','TIMEBASE=1/1000','START='+Math.round(t*1000),
    'END='+Math.round((segments[j+1]?.[0]??duration)*1000),'title='+name)
  const stamp=Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+(t%1?'.5':'')
  timeline.push(stamp+'  '+name)
}
write(metadata,lines.join('\n')+'\n')
let frames=0
const names=[]
for(const [i,c] of cuts.entries()){
  const n='s'+String(i).padStart(2,'0')
  const info=JSON.parse(read(join(film,n+'.json'),'utf8'))
  for(const key of Object.keys(c))assert.deepEqual(info[key],c[key],n+' '+key)
  assert.equal(info.frames,24*c.seconds,n)
  assert(fs.statSync(join(film,n+'.mp4')).size>1e4)
  names.push("file '"+n+".mp4'")
  frames+=info.frames
}
assert.equal(frames,duration*24)
assert.equal(names.join('\n'),read(join(film,'sequence.txt'),'utf8').trim())
// This reader intentionally avoids constructing one V8 string for the
// entire standalone scene. The attribution block precedes the JS.
function readCredits(){
  const fd=fs.openSync(scene,'r')
  const left=Buffer.from('<script id="attribution" type="text/plain">'),right=Buffer.from('</script>')
  let keep=Buffer.alloc(0),found=false
  try{
    const chunk=Buffer.alloc(1<<20)
    for(;;){
      const n=fs.readSync(fd,chunk,0,chunk.length,null)
      if(!n)throw Error('Missing attribution block')
      keep=Buffer.concat([keep,chunk.subarray(0,n)])
      if(!found){
        const i=keep.indexOf(left)
        if(i<0){keep=keep.subarray(-left.length);continue}
        keep=keep.subarray(i+left.length);found=true
      }
      const j=keep.indexOf(right)
      if(j>=0)return keep.subarray(0,j).toString('utf8')
    }
  }finally{fs.closeSync(fd)}
}
const title='教堂之城 · 从红瓦到花窗'
const header=[title,'',cuts.length+' 个镜头，'+frames+' 帧，1920 × 1080，24 帧每秒。','',
 '本片从本地三维漫游逐帧渲染。采用布拉格的市政测量、照片及地形，把米兰、佛罗伦萨和罗马的地标置入四片街区。不同城市、时期和光照出现在同一条路线上。导览顺序、人物路线和光线经过设计。与实景的差异包括建筑遮挡处、壁画与雕像细部、地面、屋瓦接缝、车辆和当时行人的位置。',
 '','章节','',...timeline,'','声音','',
 '为本片创作的四声部管风琴曲。按管列合成，使用模拟室内反射和混响。',
 'Gampe · Prague st Vitus Easter ringing 2012 · Public domain。取 1.93–18.06、117–134.3、218.73–256.56 秒。',
 'https://commons.wikimedia.org/wiki/File:Prague_st_Vitus_Easter_ringing_2012.ogg',
 'Francesco Bini · Campane della cattedrale di firenze · CC BY-SA 4.0。取 0–20.08 秒。',
 'https://commons.wikimedia.org/wiki/File:Campane_della_cattedrale_di_firenze.ogg',
 'Elekes Andor · Old Town Square (2) · CC BY-SA 4.0。取 24–33.31 秒的广场环境声。',
 'https://commons.wikimedia.org/wiki/File:Old_Town_Square_(2).ogg',
 '录音经裁切、滤波、淡入淡出和混音。上述两段署名相同方式共享录音的改编沿用 CC BY-SA 4.0。',
 '本片合成与配乐按 CC BY-SA 4.0 提供。各来源的原始许可、署名与图像使用说明保留在下方。',license,
 '','完整场景资料','',
 '下列为渲染版本全部资料，含仅用于构件测量、机位校对的参考和未入镜的区域。录像对照链接只用于核查，本片未剪入参考影片的实拍画面。','']
write(join(studio,'credits.txt'),header.join('\n')+'\n'+readCredits()+'\n')
console.log('Rendering',duration,'seconds',frames,'frames')
const cmd=spawnSync('ffmpeg',['-y','-hide_banner','-loglevel','warning','-stats','-stats_period','10',
 '-f','concat','-safe','0','-i',join(film,'sequence.txt'),'-i',join(studio,'score.wav'),'-f','ffmetadata','-i',metadata,
 '-map','0:v','-map','1:a','-map_metadata','2','-map_chapters','2',
 '-c:v','libx264','-preset','slow','-crf','19','-threads','6','-pix_fmt','yuv420p','-g','48',
 '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','224k',
 '-movflags','+faststart',output],{stdio:'inherit'})
assert.equal(cmd.status,0)
const info=JSON.parse(spawnSync('ffprobe',['-v','error','-show_format','-show_streams','-show_chapters','-of','json',output],{encoding:'utf8'}).stdout)
assert.equal(info.chapters.length,segments.length)
const v=info.streams.find(q=>q.codec_type==='video'),a=info.streams.find(q=>q.codec_type==='audio')
assert.equal(+v.nb_frames,frames)
assert.equal(+v.duration,duration)
assert.equal(v.avg_frame_rate,'24/1')
assert.equal(v.width,1920);assert.equal(v.height,1080)
assert(Math.abs(a.duration-duration)<.025&&+a.sample_rate===48000&&a.channels===2)
console.log('Verified',+v.duration,+a.duration,info.chapters.length,Math.round(info.format.size/1048576),'MiB')
