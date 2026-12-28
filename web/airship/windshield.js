import * as T from 'three'

// A thin windscreen beyond the woodwork. Drops use glass coordinates so
// they remain on the pane during a head turn. The broad mist dries first.
export function windshield(scene,width,mix){
  const size=Math.max(.58,width*.94)
  const state=new T.Vector4()
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{air:{value:state},tint:{value:mix},span:{value:size}},
    vertexShader:`
      varying vec2 coord;
      varying vec3 ray;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        coord=position.xy;
        ray=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 coord;
      varying vec3 ray;
      uniform vec4 air;
      uniform vec3 tint;
      uniform float span;
      vec3 hash(vec2 p){
        vec3 a=fract(vec3(p.xyx)*vec3(.1027,.1039,.0987));
        a+=dot(a,a.yzx+33.31);
        return fract((a.xxy+a.yzz)*a.zyx);
      }
      // Each bead clings briefly before gravity draws it down the glass.
      // The ledge gets more spray than the clear centre of the pilot's view.
      vec2 beads(vec2 p,float size,float t,float wet){
        p=p*size;
        vec2 cell=floor(p);
        vec3 rnd=hash(cell);
        float age=fract(t*(.43+rnd.y*.52)+rnd.z);
        float birth=smoothstep(.0,.065,age);
        float last=1.-smoothstep(.47,1.,age);
        float run=smoothstep(.19,.95,age)*(.16+.38*rnd.z);
        vec2 d=fract(p)-vec2(.27+.46*rnd.y,.69-.24*rnd.z);
        d.y+=run;
        d.x+=run*(.05+.056*sin(cell.x*38.)+air.w*.16);
        float radius=(.041+.122*rnd.z)*(.67+.33*last);
        vec2 curve=d*vec2(1.,1.-.48*run);
        float dist=length(curve);
        float f=dist/radius;
        float fade=smoothstep(rnd.x,rnd.x+.12,wet)*birth*last;
        float body=(1.-smoothstep(.71,1.05,f))*fade;
        float sparkle=1.-smoothstep(.11,.53,length(curve/radius-vec2(-.29,.37)));
        float rim=smoothstep(.35,1.,f)*smoothstep(-.4,.8,-curve.y/radius);
        float trail=(1.-smoothstep(.011,.028,abs(d.x)))*smoothstep(.0,.16,d.y)*(1.-smoothstep(.0,run+.03,d.y));
        return vec2(body*(.53+.47*rim)+.14*trail*fade,body*(sparkle+.58*rim));
      }
      void main(){
        vec2 p=coord;
        vec2 q=vec2(p.x/span,p.y*1.9);
        float edge=smoothstep(.49,1.03,length(q*vec2(1.,.86)));
        float ledge=1.-smoothstep(-.47,.19,p.y);
        float streak=q.x-.44*q.y-.12*normalize(ray).x;
        float glint=exp(-54.*pow(abs(streak+.77),2.))+.27*exp(-180.*pow(abs(streak+.5),2.));
        float haze=air.z*edge*.15;
        float film=.009+.063*edge+.044*glint+haze+.034*ledge;
        vec3 sky=vec3(.6,.85,.96)*tint.x+vec3(1.,.65,.38)*tint.y+vec3(.23,.49,.65)*tint.z;
        vec3 col=sky;
        float alpha=film;
        if(air.y>.01){
          float wet=air.y*clamp(.26+ledge*.97+edge*.36,.1,1.39);
          vec2 drop=beads(p+vec2(1.3,2.7),13.,air.x,wet*.73);
          drop+=beads(p+.719,28.,air.x*1.17,wet);
          float dark=clamp(drop.x*.58,0.,.83);
          col=mix(col,sky*.055,dark);
          col=mix(col,sky*1.64,clamp(drop.y*1.8,0.,1.));
          alpha+=drop.x*.45+drop.y*.4;
        }
        gl_FragColor=vec4(col,clamp(alpha,0.,.88));
        #include <colorspace_fragment>
      }`
  })
  const surface=new T.Mesh(new T.PlaneGeometry(size*2.16,1.01),material)
  surface.position.set(0,.106,-1.098)
  surface.name='前风挡 · 雾气与水珠'
  scene.add(surface)
  return {update(m){state.set(m.time,m.spray,m.cloud,m.roll*4)}}
}
