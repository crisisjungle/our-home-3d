import * as T from 'three'

// One parameter mesh per detail level. Each strip has its own (u,v) and
// part number, so the tips can trail the same stroke as the bell margin.
function anatomy(near) {
  const coords=[], indices=[]
  function strip(part, width, height, phase=0) {
    const start=coords.length/3
    for(let y=0;y<=height;y++) for(let x=0;x<=width;x++) {
      const i=start+y*(width+1)+x
      coords.push(x/width,y/height,part+phase)
      if(x && y) indices.push(i-width-2,i-width-1,i,i-width-2,i,i-1)
    }
  }
  strip(0,near?144:48,near?48:12) // outer bell
  strip(1,near?96:48,near?24:8) // subumbrella
  strip(2,near?64:20,near?24:8) // lobed stomach
  for(let i=0;i<4;i++) strip(3,near?10:4,near?104:30,i/4)
  const threads=near?48:12
  for(let i=0;i<threads;i++) strip(4,1,near?64:20,i/threads)
  strip(5,1,1) // diffuse light in the surrounding water
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setIndex(indices)
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,-3,0),8)
  return geo
}

const vertexShader=`
  uniform float seconds;
  varying vec3 param,eye;
  varying float opacity,hue;
  const float TAU=6.2831853;
  vec2 radial(float a) { return vec2(cos(a),sin(a)); }

  void main() {
    float seed=float(gl_InstanceID)*3.45-.21;
    float size=length(instanceMatrix[0].xyz);
    hue=.5+.5*sin(seed*7.);
    float t=seconds*(1.7-.34*size)+seed;
    // A short contraction followed by a longer recovery.
    float pulse=pow(.5+.5*sin(t),3.);
    float u=position.x,v=position.y,id=floor(position.z);
    float a=TAU*fract(position.z);
    float w=2.*u-1.;
    param=position;
    vec3 p=vec3(0.);
    float width=0.;
    float gain=.43+.57*size;
    if(id<2.) {
      a=TAU*u;
      float phi=v*(1.77+.085*cos(12.*a)*pow(v,6.));
      float r=sin(phi)*(2.07-.33*pulse*v*v);
      r*=1.+.012*sin(12.*a)*v+.022*cos(24.*a)*pow(v,5.);
      p.xz=radial(a)*r;
      p.y=(1.29+.27*pulse)*cos(phi)+.06*sin(t+a*5.)*v;
      if(id>0.) {
        p.xz*=.84+.115*v;
        p.y-=.12+.35*(1.-v);
      }
    } else if(id<3.) {
      a=TAU*u;
      float r=sin(3.14159*v)*(.78+.21*sin(4.*a+.85*v))*(1.-.11*pulse);
      p.xz=radial(a)*r;
      p.y=.27+.43*cos(3.14159*v)+.12*sin(a*4.+.85*v)*r;
    } else if(id<5.) {
      bool arm=id<4.;
      float variety=.5+.5*cos(113.*a+seed);
      float len=arm ? 3.7+1.7*variety : 2.+5.9*variety;
      float d=len*v;
      float wave=t-d*1.78;
      float beat=pow(.5+.5*sin(wave),3.);
      if(arm) {
        float twist=a+1.12*d+.51*sin(wave);
        float fold=sin(14.*d-2.*t+a+2.3*w*w);
        float radius=.36+.23*v+.16*sin(wave+a);
        vec2 r=radial(twist);
        p.xz=r*radius+(.39-.28*v)*w*(.8+.23*fold)*vec2(-r.y,r.x);
        p.xz+=r*.12*fold*w*w;
        p.y=-d+.14*fold*w*w;
      } else {
        // Attach each filament to the moving, scalloped rim.
        float phi=1.77+.085*cos(12.*a);
        float radius=sin(phi)*(2.07-.33*beat)*(1.+.012*sin(12.*a)+.022*cos(24.*a));
        p.xz=radial(a+.12*sin(wave+a)*v)*(radius-.73*v+.22*v*sin(wave*2.+a));
        p.y=(1.29+.27*beat)*cos(phi)+.06*sin(wave+a*5.)-d;
        width=(.008+.012*variety)*(1.-.8*v);
      }
      p.xz+=v*(vec2(1.1,-.3)+.55*radial(wave*.45)+.29*radial(wave+a));
      gain=1.-smoothstep(.7,1.,v);
    }
    vec4 view=modelViewMatrix*instanceMatrix*vec4(p,1.);
    if(id==4.) {
      // Keep fine filaments visible at low resolution, conserving brightness.
      float rw=width*size;
      float px=max(rw,-view.z*.00125);
      vec3 axis=(modelViewMatrix*instanceMatrix)[1].xyz;
      vec2 side=cross(axis,view.xyz).xy;
      view.xy+=w*px*side/max(.001,length(side));
      gain*=rw/px;
    } else if(id==5.) {
      view.xy+=(position.xy-.5)*11.*size;
    }
    eye=view.xyz;
    opacity=gain*(1.-smoothstep(18.,65.,length(eye)))*smoothstep(.1,1.3,-eye.z);
    gl_Position=projectionMatrix*view;
  }
`

const fragmentShader=`
  varying vec3 param,eye;
  varying float opacity,hue;
  float sq(float x) { return x*x; }
  // Periodic ridges with a footprint large enough for distant bells.
  float ridge(float x,float width) {
    float d=abs(fract(x+.5)-.5);
    float span=max(width,fwidth(x)*.65);
    return (1.-smoothstep(0.,span,d))*width/span;
  }
  void main() {
    float u=param.x,v=param.y,id=floor(param.z+.001);
    vec3 ice=mix(vec3(.081,.78,1.),vec3(.28,.32,1.),hue);
    vec3 blush=mix(vec3(1.,.24,.035),vec3(1.,.069,.32),hue);
    vec3 color=ice;
    float light;
    if(id<2.) {
      vec3 normal=normalize(cross(dFdx(eye),dFdy(eye)));
      float rim=pow(1.-abs(dot(normalize(eye),normal)),2.);
      float vein=12.*u+.042*sin(19.*v+sin(12.*u*6.28318));
      float fork=abs(fract(vein+.5)-.5)-.27*smoothstep(.39,.8,v);
      float lines=ridge(fork,.041)+.28*ridge(vein*4.,.051);
      float dots=ridge(vein*3.,.18)*ridge(v*11.+.17*sin(6.28318*vein),.17);
      float edge=exp(-sq((v-.968)*68.));
      float ribs=pow(.5+.5*cos(75.398*u),4.);
      light=.062+.395*rim+.055*ribs+.47*edge+
        smoothstep(.16,.58,v)*(.29*lines+.32*dots);
      if(id>0.) {
        color=mix(blush,ice,.28+.59*v);
        light=.032+.18*rim+.105*ribs+.36*edge;
      }
    } else if(id<3.) {
      color=blush;
      light=.095+.19*ridge(u*16.+v*.52,.22)+.12*ridge(v*6.+sin(25.133*u),.18);
    } else if(id<4.) {
      color=mix(blush,ice,smoothstep(.0,.78,v));
      light=.124+.24*pow(abs(u*2.-1.),4.)+.07*sin(v*105.+u*5.)+.12*ridge(u-.5,.07);
    } else if(id<5.) {
      color=mix(ice,blush,.34+.3*sin(param.z*94.));
      light=.31+.33*ridge(v*9.+param.z*30.,.064);
    } else {
      float r=length(param.xy-.5);
      light=.18*exp(-sq(5.*r))+.11*exp(-sq(11.*r));
    }
    gl_FragColor=vec4(color,light*opacity);
    #include <colorspace_fragment>
  }
`

export function createJellies(scene) {
  const seconds={value:0}
  const material=new T.ShaderMaterial({
    uniforms:{seconds},vertexShader,fragmentShader,
    side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  })
  material.forceSinglePass=true
  const dummy=new T.Object3D()
  function colony(places,near) {
    const mesh=new T.InstancedMesh(anatomy(near),material,places.length)
    mesh.name=near?'浮光 · 大水母':'浮光 · 水母群'
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
    return (time,camera)=>{
      mesh.visible=camera.position.distanceToSquared(center)<96*96
      if(!mesh.visible) return
      places.forEach(([x,y,z,s],i)=>{
        const phase=i*4.51+s*1.5
        const a=time*.18+phase
        dummy.position.set(x+Math.sin(a)*.75,y+1.1*Math.cos(a)+.14*Math.sin(time*1.36+phase),z+.61*Math.sin(a*1.23))
        dummy.rotation.set(.18*Math.sin(a),a*.36,.23*Math.cos(a*1.3)+.22*Math.sin(phase))
        dummy.scale.setScalar(s)
        dummy.updateMatrix()
        mesh.setMatrixAt(i,dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate=true
    }
  }
  const center=new T.Vector3(0,-68,-95)
  const hero=colony([[0,-68,-95,1]],true)
  const rest=colony([
    [-5,-65,-98,.42],[6,-70,-97,.54],[-4,-71,-92,.29],[3,-66,-91,.21],
    [-10,-67,-103,.69],[3.7,-58,-108,.53],[8,-63,-102,.41],[-7,-72,-108,.44],
    [-13,-61,-115,.37],[18,-79,-111,.66],[-4,-57,-118,.45],[15,-55,-120,.73],
    [-8,-78,-113,.47],[9,-69,-119,.36],[-10,-74,-90,.7],[8,-62,-87,.28],
    [-7,-64,-80,.41],[9,-71,-78,.37],[-3,-67,-76,.26],[2,-58,-89,.41]
  ],false)
  return (time,camera)=>{
    seconds.value=time
    hero(time,camera)
    rest(time,camera)
  }
}
