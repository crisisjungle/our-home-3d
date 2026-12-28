import {MathUtils,Vector2,Vector3} from 'three'

// Colour readings by elevation, looking west from the opposite quay.
// Samples describe the air, not an image behind the castle. The bearing
// and elevation come from the view ray, also for the reflected camera.
export const firstLight=.2002, finalLight=6.6066
const ramp=[
  [firstLight,0x95c3e4,0xaccae2,0xbbccde,0xbfc7d3],
  [.6006,0x8abbdd,0xa0c3dd,0xafc3d7,0xb8bfcd],
  [1.001,0x7db3d9,0x96bcd8,0xa5bdd2,0xaeb8c8],
  [2.002,0x649ec6,0x78a4c4,0x8ba9c1,0x96a5b5],
  [3.169833,0x4e84aa,0x628bab,0x6d889f,0x768796],
  [4.637967,0x396687,0x4a6d88,0x53697d,0x5a6975],
  [5.638967,0x2e506c,0x415d74,0x445967,0x4b5762],
  [6.3063,0x25435d,0x364f65,0x394b5a,0x424e58],
  [finalLight,0x213d55,0x314960,0x344655,0x3d4952]
].map(([t,...colors])=>[t,...colors.map(k=>new Vector3((k>>16)/255,((k>>8)&255)/255,(k&255)/255))])

export function bankSky(){
  const light=new Vector2()
  const tints=Array.from({length:4},()=>new Vector3())
  const uniforms={bankLight:{value:light},bankTints:{value:tints}}
  function update(camera,night){
    const {x,y,z}=camera.position
    const active=camera.userData.calendar===27452
    const w=active?1-MathUtils.smoothstep(Math.hypot(x-168.414,y-7.128,z+100.294),315,580):0
    const t=MathUtils.clamp(camera.userData.riverSecond??.6006,firstLight,finalLight)
    light.set(w*night,(t-firstLight)/(finalLight-firstLight))
    camera.userData.bankLight=light
    if(!light.x)return
    let j=1
    while(j<ramp.length-1&&ramp[j][0]<t)j++
    const a=ramp[j-1],b=ramp[j],f=(t-a[0])/(b[0]-a[0])
    for(let i=0;i<4;i++)tints[i].lerpVectors(a[i+1],b[i+1],f)
  }
  return {light,uniforms,update}
}

export const eveningAir=`
  if(bankLight.x>0.){
    float elevation=v.y;
    float bearing=dot(v.xz,vec2(.4249,-.9052));
    float slope=clamp(bearing*3.75,-1.,1.);
    vec3 tone=mix(bankTints[3],bankTints[2],smoothstep(.085,.106,elevation));
    tone=mix(tone,bankTints[1],smoothstep(.106,.132,elevation));
    tone=mix(tone,bankTints[0],smoothstep(.132,.169,elevation));
    tone*=1.-.79*smoothstep(.17,.83,elevation);
    tone*=.89+.11*smoothstep(-.06,.077,elevation);
    // Wind crosses the high cloud, on the same azimuthal circle as the sky.
    vec3 high=normalize(vec3(v.x,(v.y-.066)*3.41+.029,v.z));
    vec3 cirrus=panorama(air,high,.64+.026*bankLight.y+.000011*clock);
    float drift=clamp(dot(cirrus,vec3(.26,.57,.17))-.84,-.68,.96);
    float streak=sin(212.*v.y+4.*v.z+sin(14.*v.z-2.*bankLight.y)*.91);
    float middle=smoothstep(.069,.143,elevation)*(1.-smoothstep(.143,.2,elevation));
    tone*=.977-.047*slope*slope+.018*slope+(.097*drift+.015*streak)*middle;
    tone=mix(tone,vec3(dot(tone,vec3(.24,.65,.11))),.056);
    vec3 lin=pow((tone+.055)/1.055,vec3(2.4));
    col=mix(col,lin*1.012+.002,bankLight.x);
  }
`
