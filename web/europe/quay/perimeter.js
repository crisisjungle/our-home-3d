import * as T from 'three'
import {workshop} from '../inside/stone.js'
import {faces} from './form.js'
import {courtEdge,courtLevel} from './museum.js'
import {promenade} from './garden.js'

// Perspective runs in ks105L, ks98L and the foreground of ks45L.
// Both sides of the cast heads and the small pierced diamonds are open.
export function perimeter(group,mats,prague){
  const rail=workshop(mats,'Křižovníci · oplocení')
  const fence=workshop(mats,'Křižovníci · mříž')
  const steel=0x37363a,lead=0x48464b,accent=0x50494a
  const post=[[0,.055],[.132,.053],[.141,.067],[.16,.062],[.181,.042],[1.12,.042],[1.131,.052],
    [1.191,.053],[1.215,.065],[1.235,.044],[1.278,.044],[1.321,.003]]
  const lance=[[.019,.011],[.113,.011],[.127,.015],[.141,.009],[.255,.011],
    [.267,.019],[.277,.011],[.885,.011],[.903,.02],[.925,.011],
    [1.094,.011],[1.139,.015],[1.183,.007],[1.244,.001]]
  const put=[]
  const dx=.146
  const line=(p,r=.009,c=lead)=>fence.rib('iron',p.map(([a,h])=>[a,h,0]),r,c,4)
  fence.lathe('iron',0,0,lance,6,steel)
  for(let s of [-1,1]){
    line([[0,1.185],[.036*s,1.204],[.04*s,1.194],[.017*s,1.16],[.006*s,1.154]],.009,accent)
    line([[s*dx*.5,1.116],[s*.013,1.026],[s*dx*.5,.936]],.012)
    line([[s*dx*.5,.942],[s*.032,.962],[s*.014,.951],[0,.925]],.008)
    for(const dir of [-1,1]){
      const e=.181
      line([[s*dx*.5,e+.066*dir],[s*.032,e+.059*dir],[s*.013,e+.028*dir],[s*.005,e],[0,e+.011*dir]])
      line([[s*.041,e+dir*.009],[s*dx*.5,e+.051*dir]],.009,accent)
    }
  }
  const lerp=(a,b,t)=>a.map((q,i)=>q+(b[i]-q)*t)
  function run(path,count,scale=1){
    for(let i=0;i<=count;i++){
      const a=path(i/count)
      rail.lathe('iron',a[0],a[2],post.map(([y,r])=>[y*scale+a[1],r]),8,steel,Math.PI/8,true)
      if(i===count)continue
      const b=path((i+1)/count)
      const length=Math.hypot(b[0]-a[0],b[2]-a[2])
      const bars=Math.max(1,Math.round(length/dx))
      const yaw=Math.atan2(a[2]-b[2],b[0]-a[0])
      for(let j=0;j<bars;j++){
        const m=new T.Matrix4().makeRotationY(yaw)
        m.scale(new T.Vector3(length/bars/dx,scale,1)).setPosition(...lerp(a,b,(j+.5)/bars))
        put.push(m)
      }
      for(const h of [.05,.266,.917,1.133]){
        const lift=p=>[p[0],p[1]+h*scale,p[2]]
        rail.rib('iron',[lift(a),lift(b)],h<.26?.018:.015,lead,5)
      }
    }
  }
  const {at}=faces[2]
  run(s=>{
    const u=-.16+23.918*s
    return at(u,courtLevel(u)+.034,courtEdge(u))
  },12,1.105)
  run(t=>at(24.238,8.736,.145+3.991*t),2,1.217)
  run(t=>at(27.502,7.774,2.433+2.055*t),1)
  run(t=>at(24.52-.71*t,8.713,4.387),1,.937)
  run(t=>promenade(-8.87,-6.748+t*15.844,8.796),8)
  const first=group.children.length
  rail.finish(group)
  fence.finish(group,put)
  const near=group.children.slice(first)
  for(const m of near)m.castShadow=false
  return camera=>{
    const d=Math.hypot(camera.position.x-168,camera.position.z-19)
    for(const m of near)m.visible=d<146
  }
}
