import {meadowLake} from './hop.js'
import {roadsideWater} from './lagoon-water.js'
import {poolRise} from './pool-stage.js'
import {distantWater} from './headland.js'
import * as T from 'three'
import {shared,surfaceVertex} from './light.js'
import {tidalAxes} from './causeway.js'
import {breakerDistance,breakerMap} from './strand.js'
import {mouthMap,mouthWater} from './foreshore.js'
import {tideChart,washLight} from './bight.js'
import {swellLight,waveMap} from './swell.js'

// Each body of water has its own local datum. A reflection computed
// at sea level would place the cliffs in the middle of each plunge pool.
// Keep the local reflections near their respective shores.
const mirrors=new WeakMap()
export function registerPools(scene,stream){
  const planes=[['upper',10.82,-23,-3.5,23,16],['lower',2.2,-71,13,17,18]]
  const params={},pools=[]
  for(const [name,h,x,z,w,d] of planes){
    const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:true})
    const bounds=new T.Box3(new T.Vector3(x-w,h-1,z-d),new T.Vector3(x+w,h+1,z+d))
    const matrix=new T.Matrix4(),weight={value:0}
    params[name+'View']={value:matrix}
    params[name+'Lake']={value:rt.texture}
    const datum=params[name+'Datum']={value:h}
    params[name+'Amount']=weight
    pools.push({rt,bounds,matrix,weight,h,basin:name,datum})
  }
  mirrors.set(scene,{stream,pools})
  return params
}

// Reflect an actual camera in the water plane. The world and the two windows
// share this projection, including when the house turns or flies sideways.
export function fjord(scene,uniforms,terrain,mountainDetail){
  const reflection=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,
    generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const camera=new T.PerspectiveCamera()
  const reflected=new T.Matrix4(),target=new T.Vector3(),viewport=new T.Vector2()
  const banks=mirrors.get(scene)
  const visible=new T.Frustum(),direct=new T.Matrix4()
  // A stationary window often sees both pools and the bay. Their terrain
  // projections are then identical between frames. Stagger only these
  // background images. Waves, refraction and the rapids still run each frame.
  const lastView=new T.Matrix4(),lastProjection=new T.Matrix4(),lastSize=new T.Vector2()
  const history=new WeakMap(),lastAim=new T.Quaternion()
  let reduced=false
  let lastTime=-Infinity,lastStage,lastSky,steady=false,refreshed=false,walking=false
  function mirror(renderer,eye,out,matrix,scale,h){
    const t=uniforms.seconds?.value
    const previous=history.get(out)
    if(steady&&previous&&previous.reduced===reduced){
      const age=t-previous.time
      // A walker sees the sea and up to two staggered plunge pools.
      // The stored matrix projects *world positions*, so a small turn
      // can reuse the same reflection inside its guard band. Test against
      // the last rendered eye, not the previous frame, to bound drift.
      const travel=h===0?.39:.195
      const close=!walking||(previous.position.distanceToSquared(eye.position)<travel*travel&&
        Math.abs(previous.position.y-eye.position.y)<.071&&
        Math.abs(previous.orientation.dot(eye.quaternion))>1-.00051/Math.max(1,eye.projectionMatrix.elements[5]**2)&&
        previous.projection.equals(eye.projectionMatrix))
      // The scene changes faster during a crossfade than under a steady sky.
      const change=previous.mix.distanceToSquared(uniforms.lightMix.value)+
        (previous.july-uniforms.july.value)**2+(previous.autumn-uniforms.autumn.value)**2+
        (previous.harvest-uniforms.harvest.value)**2+
        (previous.spring-(uniforms.spring?.value??0))**2
      if(close&&age>=0&&age<.16&&change<.013&&(refreshed||age<.096&&change<.0016))return previous.visible
    }
    const result=image(renderer,eye,out,matrix,scale,h)
    if(Number.isFinite(t)){
      const entry=previous||{mix:new T.Vector3(),position:new T.Vector3(),
        orientation:new T.Quaternion(),projection:new T.Matrix4()}
      entry.position.copy(eye.position)
      entry.orientation.copy(eye.quaternion)
      entry.projection.copy(eye.projectionMatrix)
      entry.mix.copy(uniforms.lightMix.value)
      entry.july=uniforms.july.value;entry.autumn=uniforms.autumn.value;entry.harvest=uniforms.harvest.value
      entry.spring=uniforms.spring?.value??0
      entry.time=t;entry.visible=result;entry.reduced=reduced
      if(!previous)history.set(out,entry)
      refreshed=true
    }
    return result
  }
  const plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4()
  const shoreField=breakerMap(terrain),waves=waveMap(),mouthDepth=tideChart(mouthMap(terrain),terrain)
  const mat=new T.ShaderMaterial({
    uniforms:{...uniforms,lake:{value:reflection.texture},reflected:{value:reflected},
      shoreField:{value:shoreField},mouthDepth:{value:mouthDepth},waves:{value:waves}},
    vertexShader:surfaceVertex,
    fragmentShader:shared+distantWater+tidalAxes+breakerDistance+swellLight+mouthWater+washLight+`
    uniform mat4 reflected;
    uniform sampler2D lake;
    uniform sampler2D reliefShade;
    uniform sampler2D bankPhoto;
    // The regional coast raster is much coarser than the channel. Use
    // the bed of the actual road cut, including the wing walls, for
    // shallow colour, refraction, shadow and the moving wash line.
    uniform sampler2D basalt;
    float sounding(vec2 en){
      vec2 uv=tideUV(en);
      vec4 sampleAt=texture2D(tidalDepth,uv);
      return 2.-6.375*mix(sampleAt.r,sampleAt.b,.74);
    }
    vec3 atBridge(vec2 en,vec2 q,vec2 uv,float valid,vec3 ray,vec3 daylight,float dist){
      vec2 a=abs(q);
      float spread=max(0.,a.y-3.54);
      float side=4.+.735*spread-a.x;
      float wall=1.-smoothstep(8.36,10.44,a.y);
      float wake=1.-smoothstep(.04,2.28,abs(side));
      float tide=(1.-smoothstep(2.,5.,abs(q.x)/(.95+.047*spread)))/(1.+.129*spread);
      vec4 edge=texture2D(tidalDepth,tideUV(en));
      float depth=max(.0,sounding(en));
      float shallows=1.-smoothstep(.005,.87,depth);
      float clock=seconds;
      // Tide exits towards the bay. Advect two overlapping packets and
      // change the lateral velocity as they leave the throat.
      float rate=.16+1.23*tide*(1.-wake*wall*.54);
      vec2 velocity=vec2(.13*clamp(q.x,-3.,3.)*tide*clamp(q.y*.43,-1.,1.),rate);
      vec2 st=fract(clock*.37+vec2(.0,.5));
      vec2 u=q-st.x*velocity*2.7027;
      vec2 v=q-st.y*velocity*2.7027;
      float w=abs(2.*st.x-1.);
      float ripple=mix(noise(u*vec2(2.87,5.6)),noise(v*vec2(2.87,5.6)),w);
      vec2 a1=vec2(.71*(u.x-u.y),u.x+u.y);
      vec2 a2=vec2(.71*(v.x-v.y),v.x+v.y);
      float crosswave=mix(noise(a1*vec2(1.31,2.96)),noise(a2*vec2(1.31,2.96)),w);
      float chop=noise(q*vec2(1.5,3.85)-clock*vec2(.62,.95));
      float ridges=noise(q*vec2(.41,1.44)-clock*vec2(.21,.47));
      float agitation=.59+.45*tide+.24*wake*wall+.51*shallows;
      float shortWaves=mix(noise(u*vec2(6.4,12.8)),noise(v*vec2(6.4,12.8)),w);
      float crests=mix(noise(a1*vec2(9.4,3.4)),noise(a2*vec2(9.4,3.4)),w);
      agitation+=.37*edge.a;
      vec2 drift=agitation*vec2(.6*ripple+.81*chop+crosswave-1.2,
                  1.04*crosswave+.82*ridges+.56*ripple-1.21);
      drift+=.31*agitation*vec2(shortWaves-.5,crests-.5);
      drift*=1.-.31*autumn;
      vec3 normal=normalize(vec3(.122*drift.x,1.,.158*drift.y));
      vec3 ref=reflect(ray,normal);
      float fresnel=.044+.672*pow(clamp(1.+dot(ray,normal),0.,1.),4.15);
      vec3 mirrored=textureLod(lake,clamp(uv+vec2(.008,.032)*drift,.003,.997),0.).rgb;
      vec3 sky=mix(daylight,min(vec3(2.3),mirrored),valid*.94);
      vec3 through=refract(ray,normal,.75019);
      vec2 bed=en+vec2(-through.x,through.z)*depth/max(.34,-through.y);
      float z=clamp(depth*.6+sounding(bed)*.4,.014,2.);
      float grain=noise(bed*8.69);
      vec3 pebbles=texture2D(basalt,bed*.57).rgb;
      vec3 floorColor=vec3(.167,.143,.095)*(.2+.73*grain+.84*pebbles.r);
      vec3 body=mix(vec3(.028,.064,.073),vec3(.038,.068,.063),smoothstep(-1.,10.,-q.y));
      body*=.79+.19*ridges+.25*crosswave+.054*crests;
      vec3 color=mix(body,floorColor,exp(-z*vec3(3.56,2.67,2.48)));
      // Directional shadow of the slab and its widening retaining walls,
      // plus a soft ambient term where very little sky reaches the water.
      float projected=seawallShade(q,0.);
      vec2 skyRay=onRoad(vec2(-sunDir.x,sunDir.z))/max(.12,sunDir.y);
      vec2 above=abs(q+skyRay*max(0.,3.1-.485*spread));
      float hit=above.x-4.-.735*max(0.,above.y-3.54);
      float shade=smoothstep(-.29,.54,hit)*(1.-smoothstep(7.93,9.92,above.y))
        *(1.-smoothstep(7.,11.,abs(q.x)))*(1.-smoothstep(11.,15.,abs(q.y)));
      projected=max(projected,shade*(lightMix.x+lightMix.y));
      float inside=(1.-smoothstep(3.34,4.63,a.x))*(1.-smoothstep(3.,5.96,a.y));
      float footing=(1.-smoothstep(.03,1.47,abs(side)))*wall;
      float ao=(1.-.36*inside-.25*footing)*(1.-.48*edge.g);
      projected*=.67+.19*crosswave;
      projected=max(projected,.56*jointShadow(en,0.));
      vec3 lit=surface(color,normal,1.-projected)*ao*(1.-.33*projected);
      float cover=1.-smoothstep(1.7,5.2,a.y);
      float shelter=cover*(1.-smoothstep(2.9,4.6,a.x));
      sky*=1.-.24*inside-.26*shelter;
      lit=mix(lit,sky,fresnel*(1.-.25*shelter));
      lit*=1.-.26*footing-.36*shelter;
      lit+=vec3(.009,.017,.022)*tide*lightMix.x*max(.0,shortWaves+crosswave-1.2);
      float glint=pow(max(0.,dot(ref,sunDir)),425.);
      lit+=glint*(1.-projected)*(lightMix.x*vec3(.61,.53,.43)+lightMix.y*vec3(1.15,.46,.103));
      float wash=1.-smoothstep(.038,.34,z+.151*(ripple-.61));
      float contact=wall*(1.-smoothstep(.05,.43,abs(side)+.19*(ripple-.61)));
      wash=max(wash,.42*edge.a+.45*contact);
      float strand=mix(noise(vec2(u.x*7.6,u.y*1.31)),noise(vec2(v.x*7.6,v.y*1.31)),w);
      float tongues=smoothstep(.42,.77,strand*(ripple+.52*crosswave));
      float swirl=wake*wall*.46*tongues+.096*tide*(crests+.4)*tongues;
      float bubbles=mix(noise(a1*8.1),noise(a2*8.1),w);
      float foam=smoothstep(.56,.89,bubbles*.8+.36*ripple+.23*chop);
      float cluster=mix(noise(u*.96),noise(v*.96),w);
      foam*=.26+.84*smoothstep(.21,.78,cluster+.16*shortWaves);
      lit=mix(lit,surface(vec3(.57,.59,.545),normal,1.-projected)*ao,
        (wash*.43+swirl)*foam*(1.-smoothstep(43.,205.,dist)));
      return lit;
    }
    void main(){
      vec3 ray=p-cameraPosition;
      float dist=length(ray);
      ray/=dist;
      vec4 q=reflected*vec4(p,1.);
      vec2 uv=q.xy*.5/q.w+.5;
      vec2 tc=vec2(.5-p.x*.0001,(p.z+3000.)/9000.);
      // Never smear the last dry texel into the open sea past the local
      // survey boundary. Otherwise a white triangle follows the camera.
      float local=1.-smoothstep(.418,.496,max(abs(tc.x-.5),abs(tc.y-.5)));
      vec2 en=vec2(-p.x,p.z);
      float coast=mix(1.,localCoast(en,texture2D(reliefShade,tc).b),local);
      float lip=lipWeight(en),bed=lipHeight(en);
      coast=mix(coast,max(0.,-.165*bed),lip);
      float cove=bightReach(en),bottom=bightBed(en);
      float surfPixel=fwidth(bottom);
      coast=mix(coast,clamp(-.094*bottom,0.,.21),cove*smoothstep(-2.49,-1.67,bottom));
      float offshore=smoothstep(.0,.68,coast);
      float t=seconds;
      vec2 drift=vec2(t*.65,t*.31);
      float wind=fbm(p.xz*.014+drift*.046);
      float gust=fbm(p.xz*vec2(.0031,.0019)+.014*drift);
      // Keep the calm inlet at the mouth of Kirkjufellsá. North of the
      // headland the long fetch raises short, crossing wind waves.
      float open=max(smoothstep(680.,1910.,en.y),smoothstep(612.,1280.,abs(en.x)))*coastalWind(en);
      // Short wind waves survive in the tidal gut while the long swell
      // dies outside the bar. Keep an open lane for the bridge lighting.
      float inlet=intertidal(en)*(1.-smoothstep(246.,296.,en.x));
      open=max(open,.911*inlet);
      float grazing=1.-smoothstep(.043,.376,-ray.y);
      float farWind=noise(p.xz*vec2(.0051,.0186)+drift*.092)-.5;
      mat2 m=mat2(.913,.408,-.408,.913);
      vec2 curl=vec2(33.*wind+59.*gust,29.*farWind+41.*wind);
      vec4 rollers=train((p.xz+t*vec2(.81,4.59)+curl)/219.);
      vec4 seaChop=train((m*p.xz+t*vec2(-.41,2.71)+2.51*rollers.ba+.21*curl)/81.);
      // Shorter waves ride over the swell. Move their optical position
      // along the view ray without lifting the wake or the bridge water.
      float close=1.-smoothstep(40.,196.,dist);
      vec2 ride=p.xz-close*ray.xz*(.146*rollers.b+.068*seaChop.b)/max(.17,-ray.y);
      vec4 ripples=train((ride*m+t*vec2(.23,1.37)+.47*seaChop.ab+.064*curl)/19.3);
      vec4 fine=train((ride+t*vec2(-.13,.56)+.094*ripples.ba)/3.41);
      // A nearly horizontal ray can cross several crests in one pixel.
      // Filter the crosswind variation by the transverse footprint, then
      // fold that variance into the reflected light of the larger waves.
      float pixel=length(dFdx(ray))*dist;
      vec2 cap=(ride*m+1.36*seaChop.rg+t*vec2(.25,1.55))/vec2(38.,24.);
      vec2 fleck=2.*textureLod(waves,cap,log2(max(1.,pixel*3.87))).ba-1.;
      vec4 small=vec4(0.);
      if(close>.001){
        float lod=log2(max(1.,pixel*91./sqrt(max(.07,-ray.y))));
        small=(textureLod(waves,(m*ride+.037*fine.ba+t*vec2(.07,.242))/.96,lod)*2.-1.)*close;
      }
      vec2 slope=.074*rollers.rg+.095*(seaChop.rg*m)+.117*(m*ripples.rg)+.107*fine.rg+.051*(small.rg*m);
      slope*=(.51+.87*wind+.29*gust)*mix(.71,1.,offshore);
      slope*=.19+.81*lightMix.x;
      vec2 s=p.xz*vec2(.174,.64);
      float ripple=noise(s+vec2(drift.x,drift.y*2.))-.5;
      float chop=noise(vec2(s.x+s.y*.245,s.y-.44*s.x)*3.5-drift)-.5;
      float near=1.-smoothstep(480.,1350.,dist);
      float wave=(ripple+.72*chop)*near;
      float swell=noise(s*.17-drift*.43)-.5;
      float rough=(.43+1.25*wind)*(.9+.24*offshore);
      vec2 duv=rough*vec2(.0033*(wave+swell),(.026+.019*lightMix.z)*(wave+.64*swell+.67*farWind));
      vec3 base=mix(vec3(.027,.139,.142),vec3(.013,.062,.102),offshore);
      base=base*(lightMix.x+vec3(.58,.39,.33)*lightMix.y+vec3(.19,.265,.274)*lightMix.z);
      float fresnel=.073+.58*pow(max(0.,1.+ray.y),3.3);
      fresnel=mix(fresnel,.136+fresnel*.69,lightMix.z);
      float calm=wave*.09+.045*swell+.032*farWind;
      slope=mix(vec2(.5,1.)*calm,slope,open);
      vec3 n=normalize(vec3(slope.x,1.,slope.y));
      vec3 ref=reflect(ray,n);
      // Project the change in direction through the real lens. A long
      // lens near water level resolves facets reflecting sky above the
      // mountain, even when the camera is cropped off its optical axis.
      float low=open*lightMix.x*grazing*(1.-smoothstep(44.,260.,cameraPosition.y));
      vec4 shift=reflected*vec4((ref-ray*vec3(1.,-1.,1.))*dist,0.);
      vec4 rise=reflected[1]*dist;
      float tilt=.035+.096*smoothstep(.0,.039,-ray.y)+.071*(wind-.5)+.034*(gust-.5);
      vec4 bent=q+shift*(.58-.39*low)+rise*(low*tilt);
      vec2 warp=bent.xy*.5/max(.1*q.w,bent.w)+.5;
      duv=mix(duv,warp-uv,open)*(1.-autumn*.674);
      vec2 tap=uv+duv;
      // At a shallow viewing angle, unresolved slopes obscure the facets
      // facing away from us and spread reflected light over a vertical cone.
      vec2 span=(rise.xy-(2.*uv-1.)*rise.w)*.5/q.w;
      float width=length(span*vec2(textureSize(lake,0)));
      // A high grazing footprint loses the short slopes to mip filtering.
      // Integrate the unresolved normal cone in the reflection itself.
      float shoal=autumn*open*smoothstep(94.,769.,dist);
      float bank=shoal*(.64+.54*wind+.27*gust)*(.34+.66*grazing);
      float blur=log2(1.+width*(.063*low+.014*open*lightMix.x+.017*bank));
      tap+=span*bank*(.006+.019*fleck.y+.013*(wind-.5)+.022*farWind);
      vec3 mirror=textureLod(lake,clamp(tap,.001,.999),blur).rgb;
      float valid=smoothstep(.0,.03,min(min(tap.x,1.-tap.x),min(tap.y,1.-tap.y)))*step(0.,q.w);
      float spec=pow(max(0.,dot(ref,sunDir)),550.);
      float reflectance=mix(.68+.16*offshore,.984,low);
      vec3 sky=mix(mist(ref)*(1.-.33*low),min(vec3(2.5),mirror),valid*reflectance*(1.-smoothstep(5800.,12800.,dist)));
      vec3 overcast=mix(vec3(.262,.414,.749),vec3(.847,.837,1.222),offshoreCloud(cameraPosition));
      overcast=mix(overcast,vec3(.548,.611,.618),spring);
      sky*=mix(vec3(1.),overcast,low);
      float faces=clamp(.5+6.*dot(ray.xz,slope),0.,1.);
      fresnel=mix(fresnel,.595+.192*faces,low);
      fresnel=max(.03,fresnel+open*close*(faces-.5)*(.19*lightMix.x+.047));
      wave=mix(wave,.53*rollers.b+.56*seaChop.b+.46*ripples.b,open);
      vec3 col=mix(base*(.92+.38*wave+.55*(wind-.5)+.16*farWind),sky,fresnel);
      // An open, windswept bay. The high oblique view sees through a much
      // bluer water column than the foreground mirror under the causeway.
      float openWater=offshore*smoothstep(390.,1240.,length(p.xz-vec2(-229.,1361.)));
      float aerial=smoothstep(57.,355.,cameraPosition.y);
      float sea=lightMix.x*openWater*(.22+.496*aerial)*(1.-.81*low);
      vec3 blue=mix(vec3(.042,.164,.263),vec3(.101,.343,.528),gust);
      blue*=max(.31,1.118+.59*(wind-.45)+.37*rollers.b+.35*seaChop.b+.33*farWind+.284*fleck.x);
      float peaks=.59*rollers.b+.49*seaChop.b+.41*seaChop.a+.48*fleck.y+.48*(wind-.47);
      float caps=smoothstep(.355,.709,peaks)*(1.-smoothstep(2540.,4250.,dist))*smoothstep(30.,216.,dist);
      blue+=vec3(.43,.491,.53)*caps*open;
      col=mix(col,blue,sea*(1.-.74*spring));
      // At long range the patches of light on the water follow the same
      // cloud cover as the sunbreaks on the mountain. Leave the near
      // specular reflection in control right under the pilot.
      float farSea=low*smoothstep(380.,1580.,dist);
      // A grazing pixel can span a whole penumbra. Fade the unresolved
      // cloud shadow before it collapses to horizontal bands at infinity.
      float cloudDetail=1.-smoothstep(23.,53.,fwidth(dist));
      col*=mix(1.,.18+1.04*sunlight(p),farSea*cloudDetail);
      float rippled=.2*rollers.a+.25*seaChop.b+.28*ripples.b+.31*fine.b+.426*fleck.x+.243*fleck.y;
      float smallWaves=.39*ripples.g+.45*fine.g+.29*small.r+.24*small.a;
      col*=max(.39,1.+(low+.27*farSea)*rippled+close*open*(.087+.83*lightMix.x)*smallWaves);
      col=mix(col,vec3(.115,.141,.213)*(.88+.32*wind),autumn*.57*smoothstep(860.,2200.,dist));
      // The striations point downwind. Combine two patches of different
      // length with travelling crests to break up very distant glints.
      float foot=pixel/max(.019,-ray.y);
      float vis=1.-smoothstep(58.,238.,foot);
      float feather=.76*fleck.x+.36*fleck.y+.19*farWind;
      float ruffle=noise((m*p.xz)*vec2(.024,.051)+.043*curl+.173*drift)-.5;
      float capillary=1.-smoothstep(9.,102.,foot);
      col*=1.+shoal*vis*(.247*feather+.163*ruffle*capillary+.139*seaChop.a);
      // The reflected sky is darker outside the direct solar glitter.
      float clearSea=july*min(1.,open+.74*offshore)*(.55+.45*grazing)*(1.-.54*aerial);
      col*=mix(vec3(1.),vec3(.286,.307,.257),clearSea);
      col*=1.+clearSea*clamp(.68*rippled+.483*smallWaves,-.38,.63);
      col+=spec*(lightMix.x*vec3(.61,.56,.43)+lightMix.y*vec3(1.15,.46,.103));
      // Keep the quiet wash at the inlet and fade to breaking waves northwards.
      vec2 nearBankEdge=min(en-vec2(257.,-96.),vec2(500.,168.)-en);
      float nearBank=smoothstep(.5,18.,min(nearBankEdge.x,nearBankEdge.y))
        *(1.-smoothstep(16.,33.,abs(nearRoute(en).y)));
      float coastEdge=smoothstep(726.,1153.,en.x)*(1.-smoothstep(1337.,1610.,en.x))*(1.-smoothstep(-388.,-183.,en.y));
      float line=(1.-max(lip,.937*coastEdge))*(1.-nearBank)*(1.-smoothstep(.0,.079,coast+.019*wave+.014*sin(t*1.6-coast*128.)));
      line*=(1.-cove)*(1.-smoothstep(1400.,1910.,p.z));
      if(cove>.001&&bottom> -2.)col=mix(col,lipWash(col,en,bottom,n,wave,ripple,rollers.b,dist,surfPixel),cove);
      if(line>0.)col=mix(col,surface(vec3(.66,.74,.75),vec3(0.,1.,0.),1.),
        line*(.24+.34*ripple)*(1.-smoothstep(780.,3600.,dist)));
      col=breakwater(col,en,100.*coast,100.*fwidth(coast),wind,gust,rollers,seaChop,ripples,fine);
      if(lip>.001&&bed> -1.1)col=mix(col,lowWater(col,en,bed,dist,n,wave,ripple),lip);
      float fresh=1.-smoothstep(18.,74.,length(p.xz-vec2(-93.,35.)));
      if(fresh>0.)col=mix(col,estuary(p,ray),fresh);
      if(intertidal(en)>0.)col=inletLight(bankPhoto,en,col,sky,n,fresnel,ripple);
      vec2 tidal=nearRoute(en);
      float influence=nearBank*(1.-smoothstep(340.,930.,dist));
      if(influence>.001)col=mix(col,atBridge(en,tidal,uv,valid,ray,sky,dist),influence);
      vec3 farTint=air(col,ray,dist);
      if(dist>6800.)farTint=mix(farTint,horizonLight(ray),(1.-spring)*smoothstep(6800.,17600.,dist));
      gl_FragColor=vec4(darkSound(farTint,ray,dist,pixel/dist),1.);
      #include <colorspace_fragment>
    }`
  })
  const geo=new T.PlaneGeometry(56000,56000,32,32).rotateX(-Math.PI/2)
  const water=new T.Mesh(geo,mat)
  water.name='Grundarfjörður · 海湾'
  scene.add(water)
  const hop=banks?meadowLake(scene,uniforms,waves):null
  if(hop)banks.pools.push(hop)
  const inlet=banks&&terrain.lagoon?roadsideWater(scene,uniforms,waves,terrain.lagoon):null
  if(inlet)banks.pools.push(inlet)
  function image(renderer,eye,output,matrix,ratio,h){
    if(output.width===1&&!renderer.extensions.has('EXT_color_buffer_float'))output.texture.type=T.UnsignedByteType
    output.setSize(Math.max(1,Math.round(viewport.x*ratio)),Math.max(1,Math.round(viewport.y*ratio)))
    camera.copy(eye,false)
    camera.position.y=2*h-eye.position.y
    eye.getWorldDirection(target)
    target.y*=-1
    camera.up.set(0,1,0).applyQuaternion(eye.quaternion)
    camera.up.y*=-1
    camera.lookAt(target.add(camera.position))
    camera.updateMatrixWorld()
    // Keep a guard band around the visible water. Otherwise the fade at
    // the reflection texture edge is projected onto the sides of the
    // screen as two pale columns during turns and cockpit camera moves.
    // Mirror the off-axis principal point with the camera basis. Both
    // the gaze and the up vector are reflected in y above. Their cross
    // product (right) changes sign, putting the guard band on the other
    // side of the frame for a lens cropped away from its optical centre.
    const projection=camera.projectionMatrix.elements
    const extra=h===0?Math.max(0,.126*projection[5]-.28)*uniforms.lightMix.value.x*
      (1-T.MathUtils.smoothstep(eye.position.y,44,260)):0
    const xScale=h===0?.90:.82,yScale=h===0?.79/(1+.79*extra):.72
    projection[0]*=xScale;projection[8]*=-xScale
    projection[5]*=yScale;projection[9]=(projection[9]-extra)*yScale
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    if(h>0){
      // The bank blocks a mirrored eye placed below the bed. Use the water
      // plane as an oblique near plane, including for custom shader meshes.
      plane.setComponents(0,1,0,-h+.045).applyMatrix4(camera.matrixWorldInverse)
      clip.set(...plane.normal,plane.constant)
      q.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(camera.projectionMatrixInverse)
      if(clip.dot(q)<.001)return false
      clip.multiplyScalar(2/clip.dot(q))
      const m=camera.projectionMatrix.elements
      m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    }
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    uniforms.screenHeight.value=output.height
    renderer.setRenderTarget(output)
    renderer.render(scene,camera)
    return true
  }
  function reflect(renderer,eye,stage,sky,onFoot=false,viewfinder=false){
    const rt=renderer.getRenderTarget()
    renderer.getDrawingBufferSize(viewport)
    const time=uniforms.seconds?.value
    const sameMode=onFoot===walking
    walking=onFoot
    // Looking downstream from the steel deck can show both pools and
    // the bay. During a fast pan keep the textured hill in each mirror,
    // but shade its 239k fine splats only in the full-size direct view.
    // Restrict this to the falls on foot, at an ordinary walking FOV.
    const detail=mountainDetail?.visible
    const {x,z}=eye.position
    reduced=!!detail&&walking&&sameMode&&!viewfinder&&eye.projectionMatrix.elements[5]<1.7&&
      (x+45)**2+(z+10)**2<80**2&&time>=lastTime&&time-lastTime<.25&&
      Math.abs(lastAim.dot(eye.quaternion))<.9998
    const anchored=(onFoot||uniforms.flying?.value===0)&&Number.isFinite(time)
    steady=anchored&&sameMode&&time>=lastTime&&time-lastTime<.1&&stage===lastStage&&sky===lastSky&&
      (walking||lastView.equals(eye.matrixWorldInverse)&&lastProjection.equals(eye.projectionMatrix))&&lastSize.equals(viewport)
    refreshed=false
    lastTime=-Infinity
    water.visible=false
    const showLake=hop?.mesh.visible
    if(hop)hop.mesh.visible=false
    const showInlet=inlet?.mesh.visible
    if(inlet)inlet.mesh.visible=false
    const showStream=banks?.stream.visible,screenHeight=uniforms.screenHeight.value
    if(banks)banks.stream.visible=false
    try{
      if(reduced)mountainDetail.visible=false
      mirror(renderer,eye,reflection,reflected,Math.min(.54,1040/viewport.x),0)
      visible.setFromProjectionMatrix(direct.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
      for(const {rt:out,matrix,bounds,h:base,weight,basin,datum,near=34,far=66} of banks?.pools||[]){
        const h=base+(basin?poolRise(stage,basin==='lower'):0)
        if(basin)datum.value=h
        weight.value=0
        if(eye.position.y<=h+.1||!visible.intersectsBox(bounds))continue
        const fade=1-T.MathUtils.smoothstep(bounds.distanceToPoint(eye.position),near,far)
        if(fade>.018&&mirror(renderer,eye,out,matrix,Math.min(.34,498/viewport.x),h))
          weight.value=fade*T.MathUtils.smoothstep(eye.position.y-h,.1,.85)
      }
      if(anchored){
        lastTime=time;lastSky=sky;lastStage=stage
        lastAim.copy(eye.quaternion)
        lastView.copy(eye.matrixWorldInverse);lastProjection.copy(eye.projectionMatrix);lastSize.copy(viewport)
      }
    }finally{
      if(reduced)mountainDetail.visible=detail
      renderer.setRenderTarget(rt)
      uniforms.screenHeight.value=screenHeight
      if(banks)banks.stream.visible=showStream
      if(hop)hop.mesh.visible=showLake
      if(inlet)inlet.mesh.visible=showInlet
      water.visible=true
    }
  }
  return {reflect,dispose(){
    hop?.bank.dispose()
    reflection.dispose()
    waves.dispose();shoreField.dispose();mouthDepth.dispose()
    uniforms.tidalDepth?.value.dispose()
    banks?.pools.forEach(p=>p.rt.dispose())
    mirrors.delete(scene)
  }}
}
