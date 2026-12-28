import {ShaderChunk} from 'three'
import atlas from '../aisles/north.json' with {type:'json'}
import blocks from './blocks.json' with {type:'json'}
import {meridian,axis,sunlight} from './profile.js'
import {brassPavement} from './paving.js'
export {meridian} from './profile.js'

const tau=Math.PI*2
const {x:X,z:Z,north:L,rise:H,hole,diameter,brass}=meridian
const mat='naveNorth'
function uv(key,u,v,gain=1){
  const [a,b,w,h]=atlas[key]
  return [a+w*u,b+h*v,gain]
}

// The brass changes plane at D=55.07 m. The black trim continues up
// both sides of the pale Candoglia slab. Photo 6849 already includes
// the mitred surround of the Capricorn panel, but not the long jambs.
function winter(k){
  const [x,y,front]=axis(L)
  const centre=t=>x-.004*Math.min(1,t/meridian.winter)
  const w=.779,height=.854867,h=H-height
  k.box('stone',x-.002,y,front-.05,.542,h+.022,.09,0xb9a78c)
  k.box('stone',centre(H),y+h-.044,front-.051,.877,height+.088,.09,0xbda88c)
  // 6849 has a lighter outer frame on three sides, with short returns
  // under the two lower mitres. Correct these exposed faces only.
  const trim=(left,right,low,top)=>{
    k.grid('stone',1,1,(u,v)=>{
      const q=left+(right-left)*u,t=low+(top-low)*v
      return [centre(H)+q,y+t,front-.002,q/2.7,t/3.2,6.6-4.55*Math.max(0,t-h)/height]
    },0xcbbaa9)
  }
  trim(-.4385,.4385,H,H+.044)
  trim(-.4385,-w/2,h,H)
  trim(w/2,.4385,h,H)
  trim(-.4385,-.225,h-.044,h)
  trim(.225,.4385,h-.044,h)
  for(const side of [-1,1]){
    const a=side<0?-.166:brass/2,b=side<0?-brass/2:.166
    k.grid(mat,1,5,(u,v)=>[centre(v*h)+a+(b-a)*u,y+v*h,front,
      ...uv('meridian',.5+side*.224+(u-.5)*.34,.13+.74*v,1.97)])
    k.grid('stone',1,5,(u,v)=>[centre(v*h)+side*.1955+.059*(u-.5),y+v*h,front,
      u,v*7],0x352d2a)
  }
  k.grid(mat,1,1,(u,v)=>[centre(H)+(u-.5)*w,y+h+height*v,front,
    ...uv('solstice',u,v,4.11)])
  // The actual metal stops against the upper black fillet. The
  // engraved axis continues across it to the top of the plaque.
  const finish=H-.049
  k.grid(mat,2,8,(u,v)=>[centre(finish*v)+(u-.5)*brass,y+finish*v,front+.0012,
    ...uv('meridian',.5,.364+.3*v,1.53)],0x9e8050)
}

// The rim lies under the modelled soffit. For the sun-facing sky use a
// fan with one triangle per sector so that every face has finite area.
function aperture(k){
  const [x,y,z]=hole
  k.grid('alloy',36,1,(u,v)=>{
    const a=tau*u,r=diameter/2+.023*v
    return [x+r*Math.cos(a),y,z+r*Math.sin(a)]
  },0x8c7652)
  for(let i=0;i<36;i++)k.grid(mat,1,1,(u,v)=>{
    const a=tau*(i+v)/36,r=u*diameter/2
    return [x+r*Math.cos(a),y-.001,z+r*Math.sin(a),...uv('meridian',.61,.218,!u&&v?0:1)]
  },0xffffff,true)
}
export function brassLine(k){
  brassPavement(k)
  winter(k)
  aperture(k)
}


// A time series relative to the Alaexis exposure. A common uniform
// crosses the real joint between inlaid marble, brass and surrounding
// floor. No white disc, duplicate reflection or beam is baked into a map.
export function installMeridian(mats){
  if(mats.naveNorth.userData.meridian)return mats.naveNorth.userData.meridian
  const s=sunlight(0)
  const [jointX,,jointZ]=axis(meridian.inlayFields.libra[0]-.193)
  const hard={value:1},centre={value:new Float32Array([s.x,s.z])}
  for(const name of ['naveNorth','runner','floor','dialStone','web']){
    const m=mats[name],existing=m.onBeforeCompile
    const register=name==='naveNorth',band=name==='dialStone'
    m.onBeforeCompile=function(program,...args){
      existing.call(this,program,...args)
      program.uniforms.dialSun=hard
      if(name==='web'){
        program.fragmentShader='uniform float dialSun;\n'+program.fragmentShader.replace('#include <opaque_fragment>',`
          if(church.y>23.3 && church.y<24.2){
            vec2 a=church.xz-vec2(${hole[0]},${hole[2]});
            float r2=dot(a,a);
            outgoingLight+=vec3(.88,.95,1.05)*(3.5*exp(-r2/.0012)+.19*exp(-r2/.045)+.041*exp(-r2/.24))*dialSun;
          }
          #include <opaque_fragment>
        `)
        return
      }
      if(band&&mats.tavolette){
        // Six signs and the adjoining scallop share a second sampler,
        // addressed via the unused lower margin of dialStone. The empty
        // margin gives no relief, so carry this patch's marble grain over
        // to the bump calculation, retaining the signs' existing finish.
        const [[u,v,w,h]]=blocks.tavolette
        const [[,start,,span]]=blocks.scallop
        program.uniforms.dialInlays={value:mats.tavolette.map}
        program.fragmentShader='uniform sampler2D dialInlays;\n'+program.fragmentShader.replace('#include <map_fragment>',`
          vec2 tabUV=(vMapUv-vec2(${u},${v}))/vec2(${w},${h});
          float scallopHeight=0.;
          if(all(lessThan(abs(tabUV-0.5),vec2(0.5)))){
            vec4 inlaidMarble=texture2D(dialInlays,tabUV);
            diffuseColor*=inlaidMarble;
            if(vMapUv.y<=${start+span+.00001})scallopHeight=inlaidMarble.r;
          }else{
            #include <map_fragment>
          }
        `).replace('#include <normal_fragment_maps>',ShaderChunk.normal_fragment_maps.replace(
          'dHdxy_fwd()','(dHdxy_fwd()+bumpScale*vec2(dFdx(scallopHeight),dFdy(scallopHeight)))'))
      }
      program.uniforms.dialCentre=centre
      program.fragmentShader='uniform float dialSun; uniform vec2 dialCentre;\n'+program.fragmentShader.replace('#include <opaque_fragment>',`
        ${register?`
          if(church.y<.006 && abs(church.x-${X})<.41){
            outgoingLight*=vec3(2.47,2.44,2.54);
          }
          if(church.y>23.)outgoingLight=vec3(.022)+vec3(2.25,2.35,2.78)*dialSun;
        `:''}
        ${!register?`
          // Fit a local daylight adaptation to the two photographed
          // areas, with a continuous fall-off on the surrounding floor.
          vec2 bayOffset=abs(church.xz-vec2(7.061216,13.585));
          float exposure=(1.-smoothstep(1.5,3.6,bayOffset.x))*(1.-smoothstep(3.75,6.10,bayOffset.y));
          outgoingLight*=mix(vec3(1.),vec3(1.99,1.644,1.306),exposure);
        `:''}
        ${band?`
          // The joint measured in Due passi 7 is visible only on the
          // east-hand stone. Do not score the Aries tablet or the brass.
          if(church.x>${jointX+brass*.5} && church.x<${jointX+meridian.inner}){
            float seam=1.-smoothstep(0.,.005,abs(church.z-${jointZ}));
            outgoingLight*=1.-.42*seam;
          }
          // The rolled metal has a narrow highlight at both arrises.
          if(vMapUv.x>.975 && vMapUv.y>.376){
            float ab=abs((vMapUv.x-.984375)*132.129);
            float shine=.033+.097*pow(smoothstep(.28,1.,ab),2.);
            outgoingLight+=vec3(.99,.782,.399)*shine;
          }
        `:''}
        if(church.y<.008 && abs(church.z-dialCentre.y)<.48){
          vec2 q=(church.xz-dialCentre)/vec2(${s.radii[0]},${s.radii[1]});
          float rr=length(q);
          float blur=${diameter*.5}/${s.radii[0]};
          float direct=1.-smoothstep(1.-blur,1.+blur,rr);
          float amount=dialSun*(direct+.125*exp(-.76*rr*rr));
          outgoingLight=mix(outgoingLight,outgoingLight*5.7+vec3(.961,.982,1.015),amount);
        }
        #include <opaque_fragment>
      `)
    }
  }
  let epoch=null,inside=false,daylight=1
  const update=(t,night,camera)=>{
    const near=camera?Math.hypot(camera.position.x-X,camera.position.z-Z+11.21)<4.3:true
    if(epoch===null||near&&!inside||epoch>t)epoch=t
    inside=near
    const {x,z}=sunlight(Math.min(960,t-epoch))
    centre.value[0]=x
    centre.value[1]=z
    daylight=Math.max(0,1-night*8.1)
    hard.value=daylight*Math.max(0,Math.min(1,(1.64-x+s.x)*4))
  }
  // The comparison renderer and the live walk have separate clocks.
  // A reset between them must restore the first exposure immediately,
  // including when both cameras are already inside the same four metres.
  update.reset=()=>{
    epoch=null
    inside=false
    centre.value[0]=s.x
    centre.value[1]=s.z
    hard.value=daylight
  }
  mats.naveNorth.userData.meridian=update
  return update
}
