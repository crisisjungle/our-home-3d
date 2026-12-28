import * as T from 'three'
import {standalone} from '../code-world/standalone.js'

// Render the same view for live interaction and high-resolution stills.
// Lighting stays linear until after the contact shadows and bright windows.
const screen=`
uniform sampler2D colorTex,zTex;
uniform mat4 inv;
uniform vec2 size,sweep;
uniform float night,bridge;
uniform bool indoor,panorama;
varying vec2 film;
vec3 point(vec2 uv){
  vec4 p=inv*vec4(uv*2.-1.,texture2D(zTex,uv).r*2.-1.,1.);
  return p.xyz/p.w;
}
vec3 sampleColor(vec2 p){return texture2D(colorTex,clamp(p,.0,1.)).rgb;}
vec3 glow(vec2 p){
  vec3 c=sampleColor(p);
  float peak=max(c.r,max(c.b,c.g));
  return c*smoothstep(.42,1.5,peak);
}
float lum(vec3 rgb){return dot(rgb,vec3(.2126,.7152,.0722));}
void main(){
  // The tower plate is cylindrical. Inverse-map each ray onto the
  // rectilinear HDR buffer, including depth-dependent contact shadows.
  // The reference photograph stays in its original image coordinates.
  vec2 v=film;
  if(sweep.x>0.){
    float a=(film.x-.5)/sweep.x;
    float cap=cos(.5/sweep.x);
    v=vec2(.5+tan(a)*sweep.x*cap,sweep.y+(film.y-sweep.y)*cap/cos(a));
  }
  vec2 dx=vec2(1./size.x,0.),dy=vec2(0.,1./size.y);
  vec3 c=sampleColor(v);
  vec3 left=sampleColor(v-dx),right=sampleColor(v+dx);
  vec3 down=sampleColor(v-dy),up=sampleColor(v+dy);
  vec3 avg=(left+right+down+up)*.25;
  float dc=lum(c);
  float diff=max(abs(lum(left)-lum(right)),abs(lum(up)-lum(down)));
  float edge=smoothstep(.093,.39,diff);
  c=mix(max(vec3(0.),c+(c-avg)*.24),.69*c+.31*avg,edge);
  #if QUALITY == 1
    vec3 p=point(v);
    vec3 a=dFdx(p),b=dFdy(p);
    vec3 n=normalize(cross(a,b));
    float dist=-p.z;
    if(dist<395.&&dist>.07){
      float reach=clamp(.156+dist*.031,.16,2.65);
      float px=clamp(size.y*reach/(max(.24,dist)*inv[1][1]*2.),3.,85.);
      float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;
      vec2 arm=vec2(cos(jitter),sin(jitter));
      float oc=0.;
      for(int i=0;i<12;i++){
        float r=1.2+px*(float(i)+.4)/12.;
        vec3 d=point(v+r*arm/size)-p;
        float l=max(.00001,length(d));
        oc+=max(0.,dot(d,n)/l-.085)*(1.-smoothstep(.25*reach,reach*1.66,l));
        arm=mat2(-.73737,.67549,-.67549,-.73737)*arm;
      }
      c*=1.-clamp(oc*(indoor?.095:.073),0.,.52)*(1.-smoothstep(200.,395.,dist));
    }
    if(indoor||night>.08){
      vec3 l=glow(v+dx*2.)+glow(v-dx*2.)+glow(v-dy*2.)+glow(v+dy*2.);
      l+=.64*(glow(v+(dx+dy)*5.)+glow(v+(dx-dy)*5.)+glow(v+(-dx+dy)*5.)+glow(v-(dx+dy)*5.));
      c+=l*(indoor?.018:.029*night);
    }
  #endif
  c=max(vec3(0.),(c-.002)*1.035);
  if(bridge>0.){
    vec3 pos=point(v);
    if(-pos.z<3540.){
      float reach=smoothstep(72.,245.,length(pos));
      float nearBias=smoothstep(31.,72.,length(pos));
      vec3 grade=mix(vec3(.797,.809,.852),vec3(.641,.67,.684),nearBias);
      grade=mix(grade,vec3(.58,.619,.668),reach);
      vec3 diff=pow(max(vec3(.001),c),vec3(1.065))*grade;
      c=mix(c,diff,bridge);
    }
  }
  if(panorama&&!indoor){
    float depth=-point(v).z;
    float shot=1.-smoothstep(.02,.7,night);
    if(depth<4680.){
      float farMix=smoothstep(345.,498.,depth);
      float accent=smoothstep(.026,.159,c.r-c.g);
      vec3 grade=mix(vec3(1.),mix(vec3(.54,.593,.616),vec3(.51,.426,.443),accent),farMix);
      grade*=1.-.19*smoothstep(520.,900.,depth);
      c=mix(c,pow(max(vec3(.001),c),vec3(1.+.101*farMix))*grade,shot);
    }
    c=mix(c,clamp(avg,c*.54,c*1.85+.008),.34);
    c*=1.-.068*dot(v*2.-1.,v*2.-1.)*shot;
  }
  float light=lum(c);
  c=mix(vec3(light),c,indoor?1.035:1.109);
  c=max(c,vec3(0.));
  vec3 bright=max(c-.69,0.);
  c=min(c,vec3(.69))+.31*(1.-exp(-bright/.42));
  vec2 rim=film*2.-1.;
  c*=1.02-.059*dot(rim,rim);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`
export function lens(renderer,low,view){
  const ink=standalone(renderer,view,()=>!!document.querySelector('dialog[open]'))
  const size=new T.Vector2(),inv=new T.Matrix4(),sweep=new T.Vector2()
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  const rt=new T.WebGLRenderTarget(1,1,{stencilBuffer:true,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedInt248Type,undefined,undefined,undefined,undefined,undefined,undefined,T.DepthStencilFormat),type:hdr?T.HalfFloatType:T.UnsignedByteType,
    samples:low?0:Math.min(2,renderer.capabilities.maxSamples)})
  const pane=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,2)
  const night={value:0},bridge={value:0},indoor={value:false},panorama={value:false}
  const shader=new T.ShaderMaterial({
    defines:{QUALITY:low?0:1},
    uniforms:{size:{value:size},sweep:{value:sweep},inv:{value:inv},colorTex:{value:rt.texture},zTex:{value:rt.depthTexture},night,bridge,indoor,panorama},
    vertexShader:'varying vec2 film; void main(){film=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:screen,depthTest:false,depthWrite:false
  })
  pane.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
  function render(scene,camera,n,entered){
    renderer.getDrawingBufferSize(size)
    const c=entered?null:camera.userData.cylinder
    if(c){
      sweep.set(c.focalWidth,c.axisY)
      // Keep the centre resolved despite the additional tangent margins.
      // Cap this allocation for narrow screens and large stills.
      const k=Math.max(1,Math.min(low?1.16:1.32,Math.sqrt(3350000/(size.x*size.y))))
      size.multiplyScalar(k).round()
    }else sweep.set(0,0)
    rt.setSize(size.x,size.y)
    inv.copy(camera.projectionMatrixInverse)
    const light=camera.userData.plateLight
    bridge.value=!entered&&light?.x===8?light.y:0
    night.value=n;indoor.value=entered;panorama.value=camera.position.z>1600
    renderer.setRenderTarget(rt)
    renderer.clear();renderer.render(scene,camera)
    if(ink.code.active){
      if(ink.cabin)ink.code.remember(rt,camera)
      else ink.code.finish(rt,camera)
      return
    }
    renderer.setRenderTarget(null)
    renderer.clear();renderer.render(pane,eye)
  }
  return {render,size,ink,rt}
}
