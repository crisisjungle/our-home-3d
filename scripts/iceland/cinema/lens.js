import * as T from 'three'

const vertexShader=`varying vec2 filmUV;
void main(){filmUV=uv;gl_Position=vec4(position.xy,0.,1.);}`
function pass(renderer,uniforms,fragmentShader){
  const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,2)
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false,blending:T.NoBlending
  }))
  quad.frustumCulled=false
  scene.add(quad)
  return target=>{renderer.setRenderTarget(target);renderer.render(scene,eye)}
}
// 32-bit accumulation in linear light. Each independently timed exposure
// samples actual moving geometry, motion in reflections, sky and particles.
export function lens(renderer,{w,h,video,options}){
  const gl=renderer.getContext(),rt=(options,width=w)=>new T.WebGLRenderTarget(width,h,options)
  if(!renderer.extensions.has('EXT_color_buffer_float'))throw Error('Missing HDR targets')
  // At a 2x gate the linear lookup at each destination pixel centre
  // integrates the four neighbouring physical photosites before exposure.
  const factor=options.gate||1
  const sample=new T.WebGLRenderTarget(w*factor,h*factor,{type:T.HalfFloatType,depthBuffer:true,
    minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  const floats={type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false}
  const sums=[rt(floats),rt(floats)]
  const negative=rt({type:T.HalfFloatType,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,depthBuffer:false})
  const prev={value:null},weight={value:0}
  const sum=pass(renderer,{picture:{value:sample.texture},prev,weight},`
    uniform sampler2D picture,prev;
    uniform float weight;
    varying vec2 filmUV;
    void main(){
      vec3 color=clamp(texture2D(picture,filmUV).rgb,0.,16.);
      if(weight<1.)color=mix(texture2D(prev,filmUV).rgb,color,weight);
      gl_FragColor=vec4(color,1.);
    }`)
  const output=video?rt({type:T.UnsignedByteType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false},w*2):null
  const bytes=video?new Uint8Array(w*h*8):null
  const uni={picture:{value:negative.texture},texel:{value:new T.Vector2(1/w,1/h)},look:{value:new T.Vector4()},
    balance:{value:new T.Vector3()},fade:{value:1},frame:{value:0},ink:{value:null},inkOpacity:{value:0},inkRect:{value:new T.Vector4()},inkLod:{value:1}}
  const print=pass(renderer,uni,`
    uniform sampler2D picture,ink;
    uniform vec2 texel;
    uniform vec4 look;
    uniform vec3 balance;
    uniform float fade,frame,inkOpacity,inkLod;uniform vec4 inkRect;
    varying vec2 filmUV;
    vec3 blur(vec2 uv,float level){
      vec2 o=.62*exp2(level)*texel;
      return .25*(textureLod(picture,uv+o,level).rgb+textureLod(picture,uv-o,level).rgb+
        textureLod(picture,uv+vec2(o.x,-o.y),level).rgb+textureLod(picture,uv+vec2(-o.x,o.y),level).rgb);
    }
    vec3 encode(vec3 v){return mix(12.92*v,1.055*pow(max(v,0.),vec3(.416666667))-.055,step(.0031308,v));}
    vec3 grade(vec2 uv){
      vec3 c=textureLod(picture,uv,0.).rgb;
      float lev=clamp(log2(1./texel.x)-10.,-1.,3.);
      vec3 shortHalo=blur(uv,lev+3.),glow=.57*blur(uv,lev+4.7)+.43*blur(uv,lev+6.3);
      vec2 center=uv-.5;
      c=mix(c,.40*shortHalo+.60*glow,look.w);
      c+=max(glow-.22,.0)*look.w*1.35;
      c*=balance*look.x*(1.04-.34*dot(center,center));
      vec3 y=vec3(.2126,.7152,.0722);
      float lum=dot(c,y);
      c=mix(vec3(lum),c,look.y);
      c=max(vec3(0.),c)*pow(clamp(lum/.237,.008,5.),look.z);
      c=c/(.975+.158*c);
      c=min(c,vec3(.666))+.334*(1.-exp(-max(c-.666,0.)/.334));
      vec3 rgb=encode(c)*fade;
      if(inkOpacity>.0001){
        vec2 glyph=(uv-inkRect.xy)/inkRect.zw;
        if(min(glyph.x,glyph.y)>=0.&&max(glyph.x,glyph.y)<=1.){
          vec4 title=textureLod(ink,glyph,inkLod);
          rgb=mix(rgb,title.rgb,title.a*inkOpacity);
        }
      }
      return clamp(rgb,0.,1.);
    }
    void main(){
      ${video?`
      // RGBA8 transport stores two 16-bit components per texel. This is
      // lossless for all 65536 codes, including extremely dark aurora hues.
      vec2 p=gl_FragCoord.xy;
      vec2 uv=vec2(floor(p.x*.5)+.5,p.y)*texel;
      vec3 rgb=grade(uv);
      vec2 v=mod(p.x,2.)<1.?rgb.rg:vec2(rgb.b,1.);
      vec2 code=floor(v*65535.+.5);
      gl_FragColor=vec4(mod(code.x,256.),floor(code.x/256.),mod(code.y,256.),floor(code.y/256.))/255.;
      `:'gl_FragColor=vec4(grade(filmUV),1.);'}
    }
  `)
  return {
    open(){renderer.setRenderTarget(sample)},
    expose(i,count){
      weight.value=1/(i+1)
      prev.value=sums[1-i%2].texture
      sum(i===count-1?negative:sums[i%2])
    },
    async finish(s,at,opening){
      uni.look.value.set(2**(s.ev??0),s.sat??1.05,s.contrast??.065,s.glow??.039)
      uni.balance.value.fromArray(s.wb||[1.01,1,.995])
      uni.fade.value=s.fade??1;uni.frame.value=at
      uni.ink.value=s.ink||null;uni.inkOpacity.value=s.alpha||0
      if(s.ink){uni.inkRect.value.fromArray(s.rect);uni.inkLod.value=s.lod}
      print(output)
      if(video){
        gl.readPixels(0,0,w*2,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
        if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('GPU frame read failed')
        const gpu=performance.now()
        const res=await fetch('/frame/'+at,{method:'POST',body:bytes})
        if(!res.ok)throw Error('Frame stream failed')
        await res.text()
        return [gpu-opening,performance.now()-gpu]
      }
      return renderer.domElement.toDataURL('image/jpeg',.982).split(',')[1]
    }
  }
}
