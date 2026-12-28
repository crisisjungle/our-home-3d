import * as T from 'three'
import {cottage,stormDoor} from './cottage.js'
import {pennant} from './pennant.js'
import {skyRadiance} from '../iceland/craft-light.js'

// All exterior lighting is independent of the small indoor shadow frustum.
// The depth pass uses one mesh and is reused until the local sun moves.
export function facade(light){
  const geometry=cottage()
  const swing=stormDoor(geometry)
  const depth=new T.WebGLRenderTarget(1024,1024,{depthTexture:new T.DepthTexture(1024,1024)})
  const shadowScene=new T.Scene(),shadowEye=new T.OrthographicCamera(-10,10,10,-10,.2,40)
  const proxy=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false}))
  shadowScene.add(proxy)
  const ref=new T.Vector3(),origin=new T.Vector3(0,3,-.6),sunVP=new T.Matrix4()
  const localSun={value:light.sun.value.clone()},inverse=new T.Quaternion()
  let roof
  const roofVP=new T.Matrix4()
  function project(renderer,target,eye,vp){
    eye.lookAt(origin);eye.updateMatrixWorld()
    vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
    const prev=renderer.getRenderTarget(),dirty=renderer.shadowMap.needsUpdate
    try{
      renderer.shadowMap.needsUpdate=false
      renderer.setRenderTarget(target)
      renderer.render(shadowScene,eye)
    }finally{
      renderer.setRenderTarget(prev)
      renderer.shadowMap.needsUpdate=dirty
    }
  }
  function shadow(renderer){
    if(!renderer)return
    // Sunlight and the depth lookup both live in house coordinates. The
    // rig has already accounted for yaw, but it can still bank and pitch.
    localSun.value.copy(light.sun.value)
    if(hull.parent)localSun.value.applyQuaternion(inverse.copy(hull.parent.quaternion).invert())
    // The sky visibility above each wall, sill and porch is fixed to the
    // house. Capture it once on first exterior use rather than every frame.
    if(!roof){
      roof=new T.WebGLRenderTarget(512,512,{depthTexture:new T.DepthTexture(512,512)})
      const up=new T.OrthographicCamera(-8.5,8.5,8.5,-8.5,1,31)
      up.position.copy(origin);up.position.y+=17;up.up.set(0,0,-1)
      project(renderer,roof,up,roofVP)
      material.uniforms.roofDepth.value=roof.depthTexture
    }
    if(ref.distanceToSquared(localSun.value)<.00018)return
    ref.copy(localSun.value)
    shadowEye.position.copy(origin).addScaledVector(ref,19)
    project(renderer,depth,shadowEye,sunVP)
  }
  const waterGap=light.waterGap??{value:999},waterUp=light.waterUp??{value:new T.Vector3(0,1,0)}
  const wetWood={value:0}
  // Land and the ship use separate depth ranges. Sample the same wave
  // field on a small half-metre grid around the keel to recover occlusion.
  const width=41,half=(width-1)/2,bytes=new Uint8Array(width*width)
  const waterline=new T.DataTexture(bytes,width,width,T.RedFormat)
  waterline.minFilter=waterline.magFilter=T.LinearFilter
  waterline.needsUpdate=true
  const frame=new T.Matrix4(),level=new T.Matrix3(),crest={value:0}
  function hullWater(f,field){
    crest.value=0
    if(!field||!hull.visible||waterGap.value>3.2)return
    const s=Math.sin(f.yaw),c=Math.cos(f.yaw)
    for(let j=0,k=0;j<width;j++)for(let i=0;i<width;i++){
      const x=(i-half)*.5,z=(j-half)*.5
      const wave=field.sample(f.x+c*x+s*z,f.z+c*z-s*x)
      bytes[k++]=Math.round(170*(.016+Math.max(0,wave)))
    }
    waterline.needsUpdate=true
    level.setFromMatrix4(frame.makeRotationFromQuaternion(hull.parent?.quaternion||hull.quaternion))
    crest.value=1.5
  }
  const material=new T.ShaderMaterial({
    uniforms:{...light,sun:localSun,waterGap,waterUp,wetWood,atlas:{value:depth.depthTexture},sunVP:{value:sunVP},
      waterline:{value:waterline},level:{value:level},crest,entry:{value:0},
      roofDepth:{value:null},roofVP:{value:roofVP}},
    vertexColors:true,side:T.DoubleSide,
    vertexShader:`
      attribute float kind;
      varying vec3 vCol,p,view;
      varying float tag;
      void main(){
        tag=kind;vCol=color;p=position;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        view=-(mv.xyz*mat3(modelViewMatrix));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 vCol,p,view;
      varying float tag;
      uniform vec3 sun,lightMix;
      uniform vec2 veil;
      uniform float waterGap,wetWood,entry;
      uniform vec3 waterUp;
      uniform mat3 level;
      uniform sampler2D waterline;
      uniform float crest;
      uniform mat4 sunVP;
      uniform sampler2D atlas;
      uniform mat4 roofVP;
      uniform sampler2D roofDepth;
      ${skyRadiance}
      float hash(vec2 p){
        vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float shade(vec3 n){
        vec3 a=(sunVP*vec4(p+.034*n,1.)).xyz*.5+.5;
        float sum=0.;
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          vec2 uv=a.xy+vec2(float(i),float(j))*(1./1024.);
          sum+=smoothstep(-.00059,.00059,texture2D(atlas,uv).r-a.z+.00062);
        }
        return sum/9.;
      }
      float overhang(vec3 n){
        vec3 q=(roofVP*vec4(p+.048*n,1.)).xyz*.5+.5;
        float exposed=0.;
        // Project a small cone out from the facade to soften deep eaves.
        for(int i=0;i<6;i++){
          float angle=float(i)*2.4,r=.038+.041*float(i);
          vec2 d=vec2(n.x,-n.z)*r+vec2(cos(angle),sin(angle))*r*.69;
          float gap=(q.z-texture2D(roofDepth,q.xy+d/17.).r)*30.;
          exposed+=1.-smoothstep(.035,.12+r,gap);
        }
        return .58+.42*exposed/6.;
      }
      // A room recessed behind the whole window. The mullions occlude
      // one shared interior as the eye crosses them. Each bay turns its
      // own horizon reflection without requiring another render target.
      vec3 glassPane(vec3 n,vec3 v,vec3 pane,float daylight){
        float seed=pane.z,dusk=lightMix.y,night=lightMix.z;
        vec2 uv=pane.xy;
        vec2 parallax=vec2(dot(v,vec3(-n.z,0.,n.x)),v.y)/max(.3,dot(n,v));
        vec2 rear=uv-.27*parallax;
        float light=.063+.68*dusk+.89*night;
        float side=1.-smoothstep(.448,.53,abs(rear.x-.5));
        float shade=.52+.48*side*smoothstep(.02,.38,rear.y);
        float lamps=smoothstep(.166,.28,seed)*(1.-smoothstep(.74,.864,seed));
        vec3 wall=mix(vec3(.014,.051,.075),vec3(1.14,.469,.113),light*(.47+.5*seed));
        vec3 room=wall*shade*(.71+.33*uv.y);
        // Each hanging linen lamp is suspended from the ceiling.
        vec2 q=rear-vec2(.23+.54*seed,.48+.19*seed);
        float lit=exp(-3.51*length(q))*lamps;
        float wire=step(.04,q.y)*(1.-smoothstep(.003,.011,abs(q.x)));
        float lamp=1.-smoothstep(-.01,.014,max(abs(q.x)-.105+.34*q.y,abs(q.y)-.081));
        room*=1.-.56*wire*lamps;
        room+=vec3(1.46,.532,.148)*lit*(light+.042);
        room=mix(room,vec3(2.13,1.12,.443)*light,lamp*lamps);
        // Books on a shelf further from the glass than the sill.
        vec2 book=uv-.138*parallax;
        float row=hash(vec2(floor(book.x*16.),seed));
        float books=step(.058,book.y)*(1.-smoothstep(.104,.123,book.y-row*.094));
        room*=1.-.68*books*(.63+.34*row)*step(.561,seed);
        room*=.56+.44*smoothstep(.053,.074,book.y);
        float cloth=smoothstep(.69,.76,seed)*smoothstep(.239,.382,abs(uv.x-.46)-.153*uv.y);
        room=mix(room,vec3(.58,.202,.062)*(.82+.15*sin(118.*uv.x))*(light+.096),cloth);
        vec3 r=reflect(-v,n);
        float breeze=.053*sin(3.*p.x+2.2*p.z+.53*p.y);
        float sky=smoothstep(-.36,.19,r.y+breeze);
        vec3 horizon=mix(vec3(.057,.124,.203),vec3(.243,.581,.91),sky);
        horizon+=vec3(.374,.339,.277)*exp(-19.*abs(r.y+breeze-.136));
        horizon+=vec3(.168,.218,.251)*smoothstep(.12,.42,uv.y-.84+.116*uv.x+dot(r.xz,vec2(.112,.18)));
        horizon*=mix(vec3(.55,.68,.8),vec3(1.,.467,.243),dusk);
        horizon*=1.-.86*night;
        float fresnel=.49-.19*light+.43*pow(1.-clamp(dot(v,n),0.,1.),3.);
        float frame=smoothstep(.006,.052,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
        return mix(room,horizon*(.58+.42*daylight),fresnel)*(.66+.34*frame);
      }
      void main(){
        vec3 n=normalize(cross(dFdx(p),dFdy(p))),v=normalize(view);
        if(entry>0.&&tag<32.){
          // See the real apartment and its moving walnut door through
          // the frame. The veranda remains visible from the hall.
          if(p.z> -5.64){
            if(entry>1.5)discard;
            // From the steps, the far side of the opaque flight shell
            // sits behind the apartment's real windows. Cut it only
            // along rays that crossed the inside of the open jamb.
            // view is the unnormalised fragment-to-eye vector in hull space.
            if(view.z< -.001){
              float t=(-5.64-p.z)/view.z;
              vec2 aperture=p.xy+t*view.xy;
              if(t<1.&&abs(aperture.x+1.484)<.549&&aperture.y>.018&&aperture.y<2.228)discard;
            }
          }
          if(p.z< -5.62&&p.z> -6.143&&abs(p.x+1.484)<.549&&p.y>.018&&p.y<2.228)discard;
        }
        if(dot(v,n)<0.)n=-n;
        // The landscape and the flying model have separate depth ranges.
        // Reconstruct the waterline in hull space, including bank and heave.
        float height=waterGap+dot(p,waterUp);
        if(crest>0.&&height<1.6){
          vec2 uv=.5+(level*p).xz/${(width*.5).toFixed(1)};
          height-=texture2D(waterline,uv).r*crest;
        }
        if(height<0.)discard;
        float key=max(0.,dot(n,sun)),grazing=1.-clamp(dot(n,v),0.,1.);
        float sky=(1.+n.y)*.5;
        float shadow=key>.01?shade(n):0.;
        float dusk=lightMix.y,night=lightMix.z;
        vec3 c=vCol;
        float kind=mod(floor(tag+.5),32.);
        if(kind==10.){
          vec2 uv=vCol.xy;
          vec2 q=abs((uv-vec2(.395,.5))*vec2(4.03,1.));
          float star=min(.48*q.x+2.3*q.y,.48*q.y+2.3*q.x);
          float piping=min(uv.y,1.-uv.y);
          float ink=max(1.-smoothstep(.144,.184,star),1.-smoothstep(.032,.081,piping));
          c=mix(vec3(.88,.025,.056),vec3(1.,.713,.24),ink);
          if(uv.x<.093)c=vec3(.04,.22,.23);
        }
        if(kind==1.||kind==6.){
          vec2 grainUV=abs(n.y)>.7?p.zx:vec2(p.x+p.z,p.y);
          float knots=sin(grainUV.x*3.4+grainUV.y*7.2);
          float fine=1.-smoothstep(.012,.056,fwidth(grainUV.y));
          float g=sin(grainUV.y*127.+1.31*knots+sin(grainUV.x*5.6+grainUV.y*8.));
          float stain=sin(grainUV.y*36.+knots*.51);
          c*=.964+(.066*g+.035*knots)*fine+.044*stain;
        }
        if(kind==2.){
          float along=abs(n.x)>abs(n.z)?p.z:p.x;
          vec2 cell=vec2(along*3.44,p.y*5.4);
          float aa=clamp(fwidth(cell.x),.008,.29);
          cell.x+=.5*mod(floor(cell.y),2.);
          float feather=abs(fract(cell.x+.5)-.5);
          float seam=1.-smoothstep(.007,.038+aa*.5,feather);
          float tone=hash(floor(cell));
          c*=mix(vec3(.807,.861,.864),vec3(1.187,1.074,1.165),tone);
          c*=.886-(.27-.56*aa)*seam+.155*fract(cell.y);
        }
        if(kind==9.){
          float oxide=sin(14.*p.y+2.1*sin(3.3*p.x+3.9*p.z));
          c*=.95+.067*oxide;
        }
        float rim=pow(grazing,4.);
        if(overIceland){
          float cloud=sunlight(craft+vec3(0.,p.y,0.));
          float openness=.67+.33*max(0.,n.y);
          vec3 ambient=incidentLight(craft,cloud,0.);
          vec3 beam=incidentLight(craft,cloud,key*shadow)-ambient;
          vec3 lit=(ambient*overhang(n)+beam)*openness*(.8+.2*sky);
          c*=lit;
          c+=rim*lit*.024;
        }else{
          vec3 fill=mix(vec3(.54,.33,.34),vec3(.6,.78,1.04),sky);
          fill*=mix(vec3(1.),vec3(.87,.65,.8),dusk);
          fill=mix(fill,vec3(.09,.16,.26)*(sky+.25),night);
          vec3 direct=mix(vec3(1.13,1.01,.82),vec3(1.56,.73,.29),dusk);
          direct=mix(direct,vec3(.14,.28,.46),night);
          float bounce=pow(max(0.,dot(n,normalize(vec3(-.42,.31,.9)))),2.);
          vec3 lit=fill*overhang(n)*(.62+.29*shadow)+direct*key*shadow+vec3(.17,.15,.11)*bounce*(1.-night);
          c*=lit;
          c+=rim*(.024+.09*key)*vec3(1.,.9,.72);
        }
        if(kind==8.)c=glassPane(n,v,vCol,shadow);
        if(kind==10.)c+=vec3(.35,.03,.016)*(.39+.61*abs(dot(n,sun)))*(1.-night);
        if(kind==11.)c=vCol*(1.23+.34*sky+.81*night);
        if(kind==3.)c=mix(vec3(.019,.158,.236)+vec3(.18,.27,.31)*max(0.,reflect(-v,n).y),
                          vec3(1.87,.714,.146),.82*dusk+.96*night)+.172*rim;
        if(kind==4.)c=vec3(4.,1.77,.41);
        if(kind==5.||kind==9.){
          float gleam=pow(max(dot(reflect(-v,n),sun),0.),kind==5.?22.:12.);
          c+=(.032+rim*.11+gleam*shadow)*vec3(1.,.79,.44)*(1.-night*.87);
        }
        float warm=exp(-distance(p,vec3(-2.618,1.54,-6.122))*2.4);
        c+=vec3(1.2,.44,.07)*warm*(.1+.86*dusk+night);
        if(p.z>5.8){
          float edgeLight=exp(-5.1*distance(vec3(abs(p.x),p.yz),vec3(3.315,1.098,6.443)));
          c+=(p.x>0.?vec3(.83,.034,.009):vec3(.034,.58,.39))*edgeLight*(.64*dusk+night);
        }
        if(p.y<.4||height<.4){
          float wake=1.-smoothstep(.01,.25,height);
          float damp=max(wake,wetWood*(1.-smoothstep(-.49,.31,p.y)));
          c*=1.-.28*damp;
          c+=vec3(.16,.32,.42)*damp*(.19+.63*rim)*(1.-.65*night);
          c+=vec3(.56,.71,.78)*(1.-smoothstep(.0,.061,height))*(1.-.76*night);
        }
        // Preserve pale painted highlights in direct sun on both the
        // floating-point home target and the standalone city canvas.
        c=min(c,vec3(.66))+.36*(1.-exp(-max(c-.66,vec3(0.))/.45));
        vec3 fog=mix(vec3(.77,.84,1.),vec3(.91,.53,.45),lightMix.y);
        gl_FragColor=vec4(mix(c,fog,veil.x),1.);
        #include <colorspace_fragment>
      }`
  })
  const hull=new T.Mesh(geometry,material)
  const flag=pennant(material)
  hull.add(flag.mesh)
  hull.name='栖风小屋 · 木构外墙、屋檐与门廊'
  function tick(dt,f,field){
    if(swing(T.MathUtils.smoothstep(f.hike?.leaf||0,.025,.89)))ref.set(0,0,0)
    material.uniforms.entry.value=f.hike?.entry?(f.hike.z> -5.82?2:1):0
    hullWater(f,field)
    if(f.motion?.frozen)return
    flag.tick(dt,f)
    const wet=Math.max(f.motion?.wet||0,f.motion?.splash||0)
    wetWood.value=Math.max(wet,wetWood.value*Math.exp(-dt*.42))
  }
  function reset(){
    if(swing(0))ref.set(0,0,0)
    flag.reset();wetWood.value=0;crest.value=0;material.uniforms.entry.value=0
  }
  function dispose(){
    flag.dispose();waterline.dispose()
    roof?.dispose();depth.dispose();geometry.dispose();material.dispose();proxy.material.dispose()
  }
  return {hull,shadow,dispose,tick,reset}
}
