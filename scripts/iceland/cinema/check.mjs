// Check the shot paths and shutter tables, then, if files are supplied,
// decode every frame. Only the end of the closing fade can hold on black.
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {PerspectiveCamera,Vector3} from 'three'
import {takes,fps,frames as total,seconds} from './score.js'
import {frameAt} from './tracks.js'
import {sequence} from './shutter.js'
assert.equal(total,90*fps)
assert.equal(takes.at(-1).caption.credit,'本视频由6.3Astra制作')
assert.equal(takes[0].id,'00_overture')
assert.equal(takes[1].id,'01_mirror')
assert.equal(takes[1].fadeIn,undefined)
const last=frameAt(takes[0],1),first=frameAt(takes[1],0)
for(const k of ['snow','time','cloudTime','horizon','glow','contrast','sat','ev']){
 assert(Math.abs(first[k]-last[k])<1e-6,k+' discontinuity at sunrise')
}
function axis(s){
 const [e,n,h,te,tn,th]=s.pose
 return new Vector3(te-e,tn-n,th-h).normalize()
}
assert(axis(first).angleTo(axis(last))<.0005)
assert.deepEqual(first.pose.slice(0,3),last.pose.slice(0,3))
let margin=1,exposures=0
assert.equal(takes.reduce((a,t)=>a+t.frames,0),total)
assert.equal(new Set(takes.map(t=>t.id)).size,takes.length)
for(const t of takes){
 assert(t.frames>1&&t.duration===t.frames/fps)
 const q=sequence(t.spp,!!t.radius)
 assert.equal(q.length,t.spp)
 for(let axis=0;axis<3;axis++){
  assert.equal(new Set(q.map(p=>p[axis])).size,q.length)
  assert(Math.abs(q.reduce((n,p)=>n+p[axis],0))<1e-8)
 }
 if(t.radius)for(const a of q)assert(Math.hypot(a[3],a[4])<1)
 exposures+=t.frames*t.spp
 for(let i=0;i<=t.frames;i++){
   const s=frameAt(t,i/t.frames),pose=s.home||s.pose
   assert(pose.every(Number.isFinite)&&pose[6]>0&&pose[6]<90,t.id)
   assert(Object.values(s).filter(x=>typeof x==='number').every(Number.isFinite),t.id)
   if(!s.ship)continue
   const [x,z,y]=s.ship,[e,n,h,te,tn,th,a,w=0]=pose,eye=new PerspectiveCamera(a,16/9,.035,3800)
   eye.position.set(-e,h,n);eye.lookAt(-te,th,tn);eye.rotateZ(w);eye.updateMatrixWorld()
   // In the overture the camera pulls away from the lit windows.
   // The entire canopy rises into frame, then leaves through the right edge.
   if(t.dawn){
     const centre=new Vector3(-x,y+3,z).project(eye)
     if(i<=108)assert(Math.abs(centre.x)<.79&&Math.abs(centre.y)<.33)
     if(i>=133)assert(centre.x>1.18)
     if(i<28||i>108)continue
   }
   // A lower bound on the framing room for the nominal cottage and canopy.
   for(let j=0;j<48;j++)for(const [dy,rad] of [[-1,6],[18,7.4],[21,7],[27,1.3]]){
     const angle=j*Math.PI/24
     const p=new Vector3(-x+rad*Math.sin(angle),y+dy,z+rad*Math.cos(angle)).project(eye)
     margin=Math.min(margin,(1-Math.abs(p.x))*.5,(1-Math.abs(p.y))*.5)
   }
 }
}
assert(margin>.05)
console.log({shots:takes.length-1,segments:takes.length,frames:total,exposures,nominalMargin:margin.toFixed(3)})
function probe(file,...opts){
 return JSON.parse(execFileSync('ffprobe',['-v','error','-of','json',...opts,file],{encoding:'utf8',maxBuffer:8*1024*1024}))
}
async function check(file){
 const {streams}=probe(file,'-show_streams')
 const v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio')
 const preview=v.codec_name==='h264',master=v.codec_name==='prores'
 assert(v&&a&&a.channels===2&&a.sample_rate==='48000'&&Math.abs(Number(a.duration)-seconds)<.025)
 assert.equal(v.avg_frame_rate,fps+'/1')
 assert.equal(Number(v.duration),seconds)
 assert.equal(Number(v.nb_frames),total)
 assert(v.color_space==='bt709'&&v.color_primaries==='bt709'&&v.color_transfer==='bt709')
 if(!preview){
   assert(v.width===3840&&v.height===2160)
   assert.equal(v.pix_fmt,master?'yuv444p12le':'yuv420p10le')
   assert.equal(v.codec_tag_string,master?'ap4x':'hvc1')
   assert.equal(a.codec_name,master?'pcm_s24le':'aac')
 }
 const pts=probe(file,'-show_entries','packet=pts_time','-select_streams','v:0').packets.map(x=>Number(x.pts_time)).sort((a,b)=>a-b)
 assert.equal(pts.length,total)
 for(const [i,t] of pts.entries())assert(Math.abs(t-i/fps)<.00005,'Unexpected video timestamp '+i)
 const source=spawn('ffmpeg',['-v','error','-nostdin','-xerror','-i',file,'-map','0:v:0','-an','-vf','scale=384:216:flags=area,format=gray',
    '-fps_mode','passthrough','-f','rawvideo','pipe:1','-map','0:a:0','-vn','-f','null','-'],{stdio:['ignore','pipe','inherit']})
 const done=once(source,'close')
 const size=384*216
 let frame=Buffer.alloc(size),prev=Buffer.alloc(size),filled=0
 const means=[],moves=[]
 for await(const chunk of source.stdout){
    let off=0
    while(off<chunk.length){
      const len=chunk.copy(frame,filled,off,off+size-filled)
      filled+=len;off+=len
      if(filled<size)continue
      let d=0,y=0
      for(let i=0;i<size;i++){y+=frame[i];d+=Math.abs(frame[i]-prev[i])}
      means.push(y/size);moves.push(d/size)
      const swap=frame;frame=prev;prev=swap;filled=0
    }
 }
 assert.equal((await done)[0],0)
 assert(!filled&&means.length===total)
 const suspect=[]
 const dawn=takes[0].end
 assert(moves[dawn]<4&&Math.abs(means[dawn]-means[dawn-1])<2,'Check handoff to morning')
 for(const take of takes){
   const start=take.end-take.frames+1,stop=take.end
   for(let i=start;i<stop;i++){
     if(i>total-fps*2.02)continue
     assert(means[i]>4&&means[i]<250&&moves[i]>.025,'Unexpected blank or held frame '+i)
     const local=moves.slice(Math.max(start,i-8),Math.min(i+9,stop)).sort((a,b)=>a-b)
     const ratio=moves[i]/local[local.length>>1]
     if(ratio>2.1||ratio<.4)suspect.push([i,Number(ratio.toFixed(3))])
   }
 }
 console.log({file,frames:means.length,width:v.width,height:v.height,format:v.pix_fmt,video:v.codec_tag_string,audio:a.codec_name,review:suspect})
}
for(const file of process.argv.slice(2))await check(file)
