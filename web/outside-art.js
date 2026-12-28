import * as T from 'three'

// Local metres. pattern.z selects a facade (1–3), water (4), a pitch (5), or the moving
// limbs of a pedestrian (-2, -3). The entire district shares one shader.
export const tau=Math.PI*2
export function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
const colors=new Map()
function linear(c){
  if(!colors.has(c))colors.set(c,new T.Color(c))
  return colors.get(c)
}
export function batch(){
  const positions=[],colors=[],pattern=[],indices=[]
  function vertex(p,tint,light,u=0,v=0,kind=0){
    const {r,g,b}=linear(tint)
    positions.push(...p);colors.push(r*light,g*light,b*light);pattern.push(u,v,kind)
  }
  function quad(a,b,c,d,tint,lit=1,w=0,h=0,kind=0){
    const i=positions.length/3
    vertex(a,tint,lit,0,0,kind);vertex(b,tint,lit,w,0,kind)
    vertex(c,tint,lit,w,h,kind);vertex(d,tint,lit,0,h,kind)
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  function tri(a,b,c,tint,lit=1){
    const i=positions.length/3
    vertex(a,tint,lit);vertex(b,tint,lit);vertex(c,tint,lit)
    indices.push(i,i+1,i+2)
  }
  // Convex face carrying the original pattern coordinates after clipping.
  function facet(points,tint,lit,kind){
    const first=positions.length/3
    for(const [x,y,z,u,v] of points)vertex([x,y,z],tint,lit,u,v,kind)
    for(let i=2;i<points.length;i++)indices.push(first,first+i-1,first+i)
  }
  function flat(x,y,z,w,d,c,layer=0){
    const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2
    quad([l,y,b],[r,y,b],[r,y,f],[l,y,f],c,1,0,0,-layer)
  }
  function slab(x,y,z,w,h,d,c,facade=0){
    const a=x-w*.5,b=x+w*.5,l=z-d*.5,r=z+d*.5,t=y+h
    const nw=[a,t,l],ne=[b,t,l],sw=[a,t,r],se=[b,t,r]
    const n=[a,y,l],e=[b,y,l],s=[a,y,r],f=[b,y,r]
    const rows=Math.max(1,Math.round(h/3.2)),cols=v=>Math.max(1,Math.round(v/2.9))
    quad(n,e,ne,nw,c,.61,cols(w),rows,facade)
    quad(f,s,sw,se,c,.88,cols(w),rows,facade)
    quad(e,f,se,ne,c,.58,cols(d),rows,facade)
    quad(s,n,nw,sw,c,.96,cols(d),rows,facade)
    const cap=Math.min(0,facade)
    quad(nw,ne,se,sw,c,1.09,0,0,cap);quad(n,e,f,s,c,.46,0,0,cap)
  }
  function tube(x,y,z,r,top,h,c,n=8,offset=0){
    for(let i=0;i<n;i++){
      const a=offset+i*tau/n,b=offset+(i+1)*tau/n
      const p=(t,r,y)=>[x+Math.sin(t)*r,y,z+Math.cos(t)*r]
      const A=p(a,r,y),B=p(b,r,y),C=p(b,top,y+h),D=p(a,top,y+h)
      const lit=.75+.26*Math.sin((a+b)/2+2.35)
      if(!top)tri(A,B,C,c,lit)
      else {quad(A,B,C,D,c,lit);tri([x,y+h,z],C,D,c,1.05)}
    }
  }
  // A reusable, faceted ellipsoid.
  function pebble(x,y,z,rx,ry,rz,c){
    const pt=i=>[x+verts[i]*rx,y+verts[i+1]*ry,z+verts[i+2]*rz]
    for(let i=0;i<verts.length;i+=9){
      const l=.79+.32*verts[i+1]-.15*verts[i]+.08*verts[i+2]
      tri(pt(i),pt(i+3),pt(i+6),c,l)
    }
  }
  function patch(pts,y,c,layer=0){
    if(pts.length<3)return
    const p=pts.map(([x,z])=>new T.Vector2(x,z))
    for(const [a,b,d] of T.ShapeUtils.triangulateShape(p,[])){
      const j=positions.length/3
      for(const i of [a,b,d])vertex([p[i].x,y,p[i].y],c,1,0,0,-layer)
      indices.push(j,j+1,j+2)
    }
  }
  function ribbon(x,z,X,Z,y,w,c,shift=0){
    const mag=Math.hypot(X-x,Z-z)
    if(mag<.01)return
    const a=(z-Z)/mag,b=(X-x)/mag
    const p=(x,z,d)=>[x+a*(shift+d),y,z+b*(shift+d)]
    quad(p(x,z,-w/2),p(X,Z,-w/2),p(X,Z,w/2),p(x,z,w/2),c,1,0,0,w<.5?-4:y<.1?-9:-6)
  }
  // Author e.g. a courtyard in local axes, then bake its survey bearing
  // into this batch. No per-building group or separate material needed.
  function frame(origin,cos,sin,build){
    const start=positions.length
    build()
    for(let i=start;i<positions.length;i+=3){
      const x=positions[i],z=positions[i+2]
      positions[i]=origin[0]+x*cos-z*sin
      positions[i+2]=origin[1]+x*sin+z*cos
    }
  }
  function geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('tint',new T.Float32BufferAttribute(colors,3))
    g.setAttribute('pattern',new T.Float32BufferAttribute(pattern,3))
    g.setIndex(indices)
    return g
  }
  return {quad,tri,facet,slab,tube,flat,pebble,patch,ribbon,frame,geometry}
}
const ico=new T.IcosahedronGeometry(1,0),verts=ico.attributes.position.array
ico.dispose()

export function paint(clock,haze){
  return new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{clock,haze,guard:{value:0},shadows:{value:null}},
    vertexShader:`
      attribute vec3 tint,pattern;
      uniform float clock;
      varying vec3 col,pat,vPos;
      varying vec3 eye;
      void main(){
        col=tint; pat=pattern; vPos=position;
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          if(pattern.z<-1.5&&pattern.z> -3.5){
            float phase=clock*6.6+float(gl_InstanceID)*2.77;
            float anchor=pattern.z<-2.5?1.29:.77;
            p.z+=sign(p.x)*sin(phase)*(anchor-p.y)*(pattern.z<-2.5?-.26:.32);
            p.y+=max(0.,cos(phase)*sign(p.x))*(anchor-p.y)*.083;
          }
          p=instanceMatrix*p;
          #ifdef USE_INSTANCING_COLOR
            col*=instanceColor;
          #endif
        #endif
        vec4 mv=modelViewMatrix*p;
        eye=mv.xyz;
        gl_Position=projectionMatrix*mv;
        // An indoor near plane is only centimetres from the eye. Bias distant
        // surface layers apart by a few depth units to keep fine markings stable.
        float layer=pattern.z>4.5?1.:pattern.z>3.5?12.:pattern.z< -3.5?-pattern.z:0.;
        gl_Position.z+=layer*min((gl_Position.w-gl_Position.z)*.03,gl_Position.w*.00000025);
      }`,
    fragmentShader:`
      uniform vec3 haze;
      uniform float clock;
      uniform float guard;
      uniform sampler2D shadows;
      varying vec3 col,pat,vPos;
      varying vec3 eye;
      float hash(vec2 p) {
        vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      void main(){
        float range=length(eye);
        vec3 c=col;
        // When orbiting near facades, dissolve only the foreground between
        // the camera and the flying house. Do not cut away the ground below it.
        if(guard>0. && eye.z>-guard && vPos.y>.17){
          float fade=smoothstep(.5,1.,length(eye.xy)/max(.1,-eye.z)*guard*.075);
          if(fade<.01||fade<hash(gl_FragCoord.xy))discard;
        }
        if(pat.z>4.5){
          // Track markings and football field in pitch coordinates. Filter
          // the lane lines in screen space to avoid distant shimmer.
          vec2 p=abs(pat.xy-vec2(42.,23.));
          float scale=length(fwidth(pat.xy))*.31;
          float track=length(vec2(max(0.,p.x-19.),p.y));
          c*=.89+.16*step(.5,fract(pat.x/12.));
          float stripe=min(max(p.x,p.y-11.5),abs(length(p)-5.));
          float sideline=abs(max(p.x-30.,p.y-11.5));
          stripe=min(stripe,abs(max(24.-p.x,p.y-7.)));
          stripe=min(stripe,abs(max(27.-p.x,p.y-3.5)));
          stripe=min(sideline,max(stripe,p.x-30.));
          if(track>16.){
            c=vec3(.64,.113,.052);
            stripe=abs(fract(track+.5)-.5);
          }
          if(track>22.2){
            c=vec3(.41,.49,.30);
            stripe=4.;
          }
          c=mix(c,vec3(.98,.93,.80),(1.-smoothstep(.04,.14+scale,stripe))/
             (1.+scale*2.7));
        }else if(pat.z>3.5){
          vec2 p=vPos.xz;
          float s=sin(p.x*.75+.28*p.y+clock*1.4+sin(p.y*1.12-clock*.72))
             +sin(.41*p.y+clock*.58)*sin(p.x*.42-clock*.5);
          float swell=sin(.078*p.x+.04*p.y+clock*.2)+cos(.084*p.y+.36*sin(p.x*.1));
          c*=.98+.07*s+.063*swell;
          c+=vec3(.64,.67,.54)*smoothstep(1.77,1.92,s)*(.7+.23*swell)
             *(1.-smoothstep(90.,240.,range));
          c+=vec3(.02,.12,.12)*(1.-smoothstep(6.,85.,length(p)));
        }else if(pat.z>.5){
          vec2 f=fract(pat.xy);
          float h=hash(floor(pat.xy)+floor(col.xy*500.));
          vec2 edge=abs(f-.5);
          float pane=step(edge.x,pat.z<1.5?.324:.428)*step(edge.y,.32);
          vec3 glass=mix(vec3(.055,.117,.169),vec3(.39,.55,.62),h*.6+.28*f.y);
          if(h>.87)glass=vec3(.98,.726,.354);
          if(f.y>.747)glass*=.62;
          if(pat.z>2.5)glass*=.58;
          vec3 face=mix(c*(.8+.23*f.y),glass,pane*step(.023,edge.x));
          if(f.y<.08)face=c*.61;
          if(pat.z>1.5 && f.y<.21)face=c*1.2;
          c=mix(face,c*.81,smoothstep(170.,400.,range));
        }
        if(pat.z< -15.5){
          vec2 p=vPos.xz;
          c*=1.+.052*sin(dot(p,vec2(.14,.11)))+.036*cos(p.x*.06-p.y*.32)
               +.031*hash(floor(p*1.3));
        }
        if(pat.z< -3.5 || pat.z>3.5)
          c*=1.-.33*texture2D(shadows,vPos.xz/640.+.5).a;
        float fog=1.-exp(-pow(max(0.,range-12.)*mix(.00185,.00241,smoothstep(145.,420.,range)),1.62));
        gl_FragColor=vec4(mix(c,haze,fog),1.);
        #include <colorspace_fragment>
      }`
  })
}

export function skyDome(clock,haze,zenith,sun){
  const sky=new T.Mesh(new T.SphereGeometry(1,40,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{clock,haze,zenith,sun},
    vertexShader:`
      varying vec3 d;
      void main(){
        d=position;
        vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader:`
      uniform float clock;
      uniform vec3 haze,zenith,sun;
      varying vec3 d;
      float hash(vec2 a){
        vec3 b=fract(a.xyx*vec3(.1031,.1030,.0973));
        b+=dot(b,b.yzx+33.33);
        return fract((b.x+b.y)*b.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);
      }
      void main(){
        vec3 n=normalize(d);
        float beam=max(dot(n,sun),0.);
        vec3 col=mix(haze,zenith,smoothstep(0.,.76,max(n.y,0.)));
        if(n.y>.015){
          vec2 p=n.xz/(n.y+.06)*2.55+vec2(clock*.021,0.);
          float cloud=noise(p)*.55+noise(p*2.5)*.26+noise(p*5.1)*.13+noise(p*12.)*.06;
          col=mix(col,mix(haze,vec3(1.18,1.11,1.04),smoothstep(.39,.84,cloud)),
                  smoothstep(.48,.649,cloud)*smoothstep(.015,.2,n.y)*.93);
        }
        col+=vec3(1.,.77,.41)*(.46*pow(beam,19.)+.42*pow(beam,200.)+3.*smoothstep(.99920,.99934,beam));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.name='天光与积云';sky.frustumCulled=false;sky.renderOrder=8
  return sky
}
