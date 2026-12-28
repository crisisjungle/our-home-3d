// Join the native shots without a second ProRes encoding. The viewing copy
// is encoded from the completed master. Keep both outputs picture and sound only.
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {film,frames,fps} from './route.js'

const [shots,track,destination,mode='master']=process.argv.slice(2)
if(!shots||!track||!destination||!['master','proxy','view'].includes(mode))
 throw Error('node scripts/skylands/deliver.mjs SHOTS WAV DEST [master|proxy|view]')
const proxy=mode==='proxy',dir=path.resolve(shots),out=path.resolve(destination)
const title='栖风号·云海群岛与风铃峡谷',seconds=frames/fps
const master=path.join(out,title+'·母版.mov')
const play=path.join(out,title+'.mp4')
const preview=path.join(out,'栖风号·'+seconds+'秒无字预演.mp4')
const aac=['-c:a','aac','-b:a','320k','-ar','48000']
fs.mkdirSync(out,{recursive:true})
function probe(file){
 return JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_chapters','-of','json',file],{encoding:'utf8'}))
}
function verify(file,output){
 const info=probe(file),video=info.streams.find(s=>s.codec_type==='video'),audio=info.streams.find(s=>s.codec_type==='audio')
 const tag=output===master?'ap4x':proxy?'avc1':'hvc1'
 const fmt=output===master?'yuv444p12le':proxy?'yuv420p':'yuv420p10le'
 if(!video||video.codec_tag_string!==tag||video.pix_fmt!==fmt||video.avg_frame_rate!==fps+'/1'||
    +video.nb_frames!==frames||+video.duration!==seconds||+video.start_time!==0||
    (!proxy&&(video.width!==3840||video.height!==2160))||
    [video.color_space,video.color_transfer,video.color_primaries].some(tag=>tag!=='bt709'))
    throw Error('Unexpected picture '+JSON.stringify(video))
 if(!audio||audio.channels!==2||+audio.sample_rate!==48000||+audio.start_time!==0||
   Math.abs(+audio.duration-seconds)>.001||audio.codec_name!==(output===master?'pcm_s24le':'aac'))
    throw Error('Unexpected audio '+JSON.stringify(audio))
 if(info.chapters.length||info.streams.length!==2)throw Error('Unexpected text or extra stream')
 console.log(video.width+'×'+video.height,video.pix_fmt,tag,video.nb_frames,audio.codec_name,audio.duration)
}
function encode(output,params){
 const temp=path.join(out,'.'+path.basename(output,path.extname(output))+'.work'+path.extname(output))
 console.log('Encoding',output)
 execFileSync('ffmpeg',['-nostdin','-y','-hide_banner','-loglevel','warning',...params,
    '-map_metadata','-1','-map_chapters','-1','-video_track_timescale','30000',
    '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+write_colr+faststart',temp],
    {stdio:'inherit'})
 verify(temp,output)
 fs.renameSync(temp,output)
}
if(mode!=='view'){
 const sound=path.resolve(track)
 const a=probe(sound).streams.find(t=>t.codec_type==='audio')
 if(!a||+a.sample_rate!==48000||a.channels!==2||+a.duration_ts!==seconds*48000||a.codec_name!=='pcm_s24le')
   throw Error('Expected a complete 48 kHz 24-bit stereo mix')
 let size
 const names=film.map(t=>{
   const name=t.id+(proxy?'.mp4':'.mov')
   const v=probe(path.join(dir,name)).streams.find(s=>s.codec_type==='video')
   size??=[v.width,v.height]
   if(+v.nb_frames!==t.frames||+v.duration!==t.duration||v.avg_frame_rate!==fps+'/1'||
     (proxy?(v.width!==size[0]||v.height!==size[1]||v.codec_tag_string!=='avc1'):
       (v.width!==3840||v.height!==2160||v.codec_tag_string!=='ap4x'||v.pix_fmt!=='yuv444p12le')))
     throw Error('Check shot '+name)
   return 'file '+name
 })
 const edit=path.join(dir,'edit.ffconcat')
 fs.writeFileSync(edit,['ffconcat version 1.0',...names,''].join('\n'))
 const color=proxy?'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1':
   'prores_metadata=color_primaries=bt709:color_trc=bt709:colorspace=bt709'
 encode(proxy?preview:master,['-f','concat','-safe','1','-i',edit,'-i',sound,
   '-map','0:v:0','-map','1:a:0','-c:v','copy','-bsf:v',color,...(proxy?aac:['-c:a','pcm_s24le'])])
}
if(!proxy){
 if(mode==='view')verify(master,master)
 const params='log-level=error:aq-mode=3:aq-strength=0.92:psy-rd=1.6:psy-rdoq=1.6:deblock=-1,-1:open-gop=0:keyint=90:min-keyint=1:colorprim=bt709:transfer=bt709:colormatrix=bt709:range=limited'
 encode(play,['-i',master,'-map','0:v:0','-map','0:a:0',
  '-vf','scale=in_range=tv:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int:sws_dither=ed:out_chroma_loc=left,format=yuv420p10le',
  '-force_key_frames',film.map(c=>c.first/fps).join(','),'-c:v','libx265','-preset','slow','-crf','11',
  '-profile:v','main10','-x265-params',params,'-tag:v','hvc1',...aac])
}
