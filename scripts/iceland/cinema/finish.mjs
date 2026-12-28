import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {takes,fps,frames,seconds} from './score.js'

const [tab,track,destination,cut='master']=process.argv.slice(2)
if(!tab||!track||!destination||!['master','proxy','view'].includes(cut))throw Error('Use shots-dir mix.wav output-dir [master|proxy|view]')
const out=path.resolve(destination),dir=path.resolve(tab),sound=path.resolve(track)
const label='冰岛·教会山四季'
const mezzanine=path.join(out,label+'·母版.mov')
const play=path.join(out,label+'.mp4')
const preview=path.join(out,label+'·'+seconds+'秒试看.mp4')
fs.mkdirSync(out,{recursive:true})
function streams(file){
 return JSON.parse(execFileSync('ffprobe',['-loglevel','error','-show_streams','-of','json',file],{encoding:'utf8'})).streams
}
const a=streams(sound).find(s=>s.codec_type==='audio')
if(!a||a.sample_rate!=='48000'||Number(a.duration_ts)!==seconds*48000||a.channels!==2)throw Error('Expected a full-length 48kHz stereo WAV')
function encode(args,output){
 const temp=path.join(dir,'encode.work'+path.extname(output))
 console.log('Writing',output)
 execFileSync('ffmpeg',['-nostdin','-hide_banner','-loglevel','warning','-y',...args,
  '-metadata','title='+label,'-metadata','comment=Kirkjufell · Snæfellsnes · Ísland','-metadata:s:a:0','language=und',
  '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+write_colr+faststart',
  '-video_track_timescale','30000',temp],{stdio:'inherit'})
 const [v,b]=streams(temp)
 if(Number(v.nb_frames)!==frames||v.avg_frame_rate!==fps+'/1'||Number(v.duration)!==seconds||Math.abs(Number(b.duration)-seconds)>.025||
      v.color_space!=='bt709'||v.color_primaries!=='bt709'||v.color_transfer!=='bt709'||
      (output!==preview&&(v.width!==3840||v.height!==2160))||v.codec_tag_string!==(output===mezzanine?'ap4x':output===play?'hvc1':'avc1')){
    throw Error('Unexpected stream metadata: '+JSON.stringify([v,b]))
 }
 console.log(v.width+'×'+v.height,v.pix_fmt,v.codec_tag_string,v.nb_frames,b.codec_name,b.duration)
 fs.renameSync(temp,output)
}
const audio=['-c:a','aac','-b:a','320k','-ar','48000']
if(cut!=='view'){
 const proxy=cut==='proxy'
 const names=takes.map(take=>{
   const name=take.id+(proxy?'.mp4':'.mov')
   const [v]=streams(path.join(dir,name))
   if(Number(v.nb_frames)!==take.frames||v.avg_frame_rate!==fps+'/1'||!proxy&&
     (v.width!==3840||v.height!==2160||v.codec_tag_string!=='ap4x'||v.pix_fmt!=='yuv444p12le'))throw Error('Check shot '+name)
   return 'file '+name
 })
 const edit=path.join(dir,'shots.ffconcat')
 fs.writeFileSync(edit,['ffconcat version 1.0',...names,''].join('\n'))
 const master=['-bsf:v','prores_metadata=color_primaries=bt709:color_trc=bt709:colorspace=bt709','-c:a','pcm_s24le']
 encode(['-f','concat','-safe','1','-i',edit,'-i',sound,'-map','0:v:0','-map','1:a:0','-c:v','copy',
     ...(proxy?audio:master)],proxy?preview:mezzanine)
}
if(cut!=='proxy'){
 const params='log-level=error:aq-mode=3:aq-strength=0.92:psy-rd=1.6:psy-rdoq=1.6:deblock=-1,-1:open-gop=0:keyint=90:min-keyint=1:colorprim=bt709:transfer=bt709:colormatrix=bt709:range=limited'
 encode(['-i',mezzanine,'-map','0:v:0','-map','0:a:0',
   '-vf','scale=in_range=tv:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int:sws_dither=ed:out_chroma_loc=left,format=yuv420p10le',
   '-c:v','libx265','-preset','slow','-crf','10','-profile:v','main10','-x265-params',params,'-tag:v','hvc1',...audio],play)
}
