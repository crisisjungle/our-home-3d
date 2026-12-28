// Match only the daylight near the four registered views. The two
// directions with reliable camera times assume local summer time (UTC+2).
// The records and sampling locations are listed in europe-milan.md.
import {Color,Vector3,MathUtils} from 'three'

export const terraceSky=`
  if(marbleSky.x>0.){
    // Roof wall in October. In Z44 the sky gets paler near the horizon.
    float h=clamp((v.y-.018)/.384,0.,1.);
    vec3 sky=mix(vec3(.49,.599,.722),vec3(.022,.166,.461),pow(h,.241));
    col=mix(col,sky+.003*blue,marbleSky.x);
  }
  if(marbleSky.y>0.){
    float h=clamp((v.y-.036)/.727,0.,1.);
    vec3 sky=mix(vec3(.204,.356,.568),vec3(.0087,.033,.093),pow(h,.174));
    col=mix(col,sky+.0018*blue,marbleSky.y);
  }
  if(marbleSky.z>0.){
    float h=clamp((v.y-.231)/.43,0.,1.);
    vec3 sky=mix(vec3(.888,.896,.924),vec3(.307,.515,.717),h);
    col=mix(col,sky+.012*blue,marbleSky.z);
  }
  if(marbleSky.w>0.){
    float h=smoothstep(.178,.476,v.y);
    vec3 sky=mix(vec3(.657,.666,.677),vec3(1.,.981,.963),h);
    col=mix(col,sky,marbleSky.w*(.24+.372*h));
  }
`
const date=(x,y,z,index,light,direct,ambient,colour,tint,bounce,span,anchor)=>{
  const dir=light&&new Vector3(...light).normalize()
  return {location:new Vector3(x-64,y-31,z+25),index,dir,direct,ambient,span,anchor,
    tint:new Color(tint),colour:new Color(colour),bounce:new Color(bounce)}
}
const settings={
  // 2018-10-04, 11:08. Solar elevation 33.05°, azimuth 142.27°.
  Z44:date(16,49,0,0,[.51808,.54539,.65890],4.05,1.24,0xffe3c7,0xd5e8ff,0xa68b76,25,[3,49,0]),
  // 2007-09-04, 18:47. Sun just above the roofs, azimuth 268.76°.
  Pe5:date(-49,1.65,9,1,[-.98004,.19670,.02883],4.72,2.53,0xffd9af,0xfff3e2,0xd6b192,61,[2,32,0]),
  // The time recorded with Pa8 implies the Sun is below the horizon.
  // Reproduce the soft light visible in the picture instead.
  Pa8:date(-71,1,-5,2,[-.912,.311,.137],.42,3.266,0xffecda,0xfff0df,0xc9a78b,68,[2,27,0]),
  DC110:date(57,48.6,0,3,[-.215,.909,.358],2.09,1.34,0xfff0dc,0xfffcf8,0xc2ae9f,45,[30,49,0])
}
const local=new Vector3()
const ochre=new Color(0xffe0b9),gold=new Color(0xffe5c8),wall=new Color(0xa9957c)

export function terraceLight(camera,day,north,sunDir,sun,ambient,sky,cove){
  sky.set(0,0,0,0)
  const key=camera.userData.calendar
  if(key==='DC196'){
    // The vertical exposure is appreciably warmer than the landscape
    // exposure. The marble in the two views uses exactly the same map.
    sun.color.lerp(ochre,cove*day)
    ambient.color.lerp(gold,cove*day)
    ambient.groundColor.lerp(wall,cove*day)
    ambient.intensity+=.095*cove*day
  }
  const q=Object.hasOwn(settings,key)&&settings[key]
  if(!q||!day)return
  const d=local.subVectors(camera.position,north).distanceTo(q.location)
  const f=day*(1-MathUtils.smoothstep(d,13,46))
  if(f<=0)return
  sky.setComponent(q.index,f)
  sunDir.lerp(q.dir,f).normalize()
  sun.color.lerp(q.colour,f)
  ambient.color.lerp(q.tint,f)
  ambient.groundColor.lerp(q.bounce,f)
  sun.intensity+=(q.direct-2.73)*f
  ambient.intensity+=(q.ambient-1.68)*f
  if(f>.42)return q
}
