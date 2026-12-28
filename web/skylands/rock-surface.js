import * as T from 'three'
import {random} from '../outside-art.js'

export const seaLevel=-245
const side=1024,half=side/2,step=5
const {floor,min,max,abs}=Math

// Conservative top of the *actual* three-dimensional meshes. Project each
// triangle into 5 m rows and use the highest point of its plane in each
// square. Narrow vertical faces and tree crowns must also stop the gondola.
export function canopyMap(){
  const grid=new Float32Array(side*side).fill(seaLevel)
  const surf=new Uint8Array(side*side)
  function heightAt(x,z){
    const i=floor(x/step+half),j=floor(z/step+half)
    return i<0||j<0||i>=side||j>=side ? seaLevel : grid[j*side+i]
  }
  function crown(x,y,z,r){
    const x0=max(0,floor((x-r)/step+half)),x1=min(side-1,floor((x+r)/step+half))
    const z0=max(0,floor((z-r)/step+half)),z1=min(side-1,floor((z+r)/step+half))
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      if(((i-half+.5)*step-x)**2+((j-half+.5)*step-z)**2>(r+.71*step)**2)continue
      const id=j*side+i
      grid[id]=max(grid[id],y)
    }
  }
  function raster(positions,indices){
    const px=new Float64Array(3),py=new Float64Array(3),pz=new Float64Array(3)
    for(let i=0;i<indices.length;i+=3){
      for(let k=0;k<3;k++){
        const o=indices[i+k]*3
        px[k]=positions[o]/step+half;py[k]=positions[o+1];pz[k]=positions[o+2]/step+half
      }
      const z0=max(0,floor(min(pz[0],pz[1],pz[2]))),z1=min(side-1,floor(max(pz[0],pz[1],pz[2])))
      const hi=max(py[0],py[1],py[2])
      if(z0>z1||hi<seaLevel||max(px[0],px[1],px[2])<0||min(px[0],px[1],px[2])>=side)continue
      // Mark the actual waterline. Overhanging shelves may be tens of
      // metres from the shore and are unsuitable for a foam mask.
      if(min(py[0],py[1],py[2])<seaLevel){
        let u=null,v
        for(let a=0;a<3;a++){
          const b=(a+1)%3
          if((py[a]<seaLevel)===(py[b]<seaLevel))continue
          const m=(seaLevel-py[a])/(py[b]-py[a])
          const x=px[a]+m*(px[b]-px[a]),z=pz[a]+m*(pz[b]-pz[a])
          if(u===null){u=x;v=z;continue}
          const steps=Math.ceil(Math.hypot(x-u,z-v)*2)+1
          for(let k=0;k<=steps;k++){
            const i=floor(u+(x-u)*k/steps),j=floor(v+(z-v)*k/steps)
            if(i>=0&&j>=0&&i<side&&j<side)surf[j*side+i]=255
          }
        }
      }
      const x=px[0],y=py[0],z=pz[0]
      const dx=px[1]-x,ex=px[2]-x,dy=py[1]-y,ey=py[2]-y,dz=pz[1]-z,ez=pz[2]-z
      const det=dx*ez-dz*ex
      const sx=abs(det)<1e-8?0:(dy*ez-dz*ey)/det,sz=abs(det)<1e-8?0:(dx*ey-dy*ex)/det
      const top=abs(det)<1e-8?hi:y+.5*(abs(sx)+abs(sz))
      for(let j=z0;j<=z1;j++){
        let low=Infinity,high=-Infinity
        for(let a=0;a<3;a++){
          const b=(a+1)%3
          if(pz[a]>=j&&pz[a]<=j+1){
            low=min(low,px[a]);high=max(high,px[a])
          }
          if(pz[b]===pz[a])continue
          for(let k=0;k<2;k++){
            const q=(j+k-pz[a])/(pz[b]-pz[a])
            if(q<0||q>1)continue
            const u=px[a]+q*(px[b]-px[a])
            low=min(low,u);high=max(high,u)
          }
        }
        const last=min(side-1,floor(high)),line=top+sz*(j+.5-z)
        for(let u=max(0,floor(low));u<=last;u++){
          const id=j*side+u
          grid[id]=max(grid[id],min(hi,line+sx*(u+.5-x)))
        }
      }
    }
  }
  function relief(){
    const pixels=new Uint8Array(side*side*2)
    for(let i=0;i<grid.length;i++){
      pixels[2*i]=min(255,Math.round((grid[i]-seaLevel)*.25))
      pixels[2*i+1]=surf[i]
    }
    const tex=new T.DataTexture(pixels,side,side,T.RGFormat)
    tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter
    tex.needsUpdate=true
    return tex
  }
  return {heightAt,crown,raster,relief}
}

// A single wrapping table feeds the rock strata, whitewater and moving leaves.
export function grain(){
  const n=256,rng=random(181612)
  const t=new T.DataTexture(Uint8Array.from({length:n*n},()=>rng()*256),n,n,T.RedFormat)
  t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true
  t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true
  return t
}

export const lighting=`
uniform float seconds;
uniform vec3 lightMix,sunDir,craft;
uniform sampler2D relief,grain;
float noise(vec2 p){return texture2D(grain,p/256.).r;}
float cloud(vec2 p){
  mat2 R=mat2(1.87,1.17,-1.17,1.87);
  return .55*noise(p)+.27*noise(R*p)+.13*noise(R*R*p)+.05*noise(R*R*R*p);
}
vec3 skyHue(){
  return mix(vec3(.64,.83,1.04),vec3(1.05,.52,.30),lightMix.y);
}
vec3 veil(vec3 col,vec3 p){
  vec3 delta=p-cameraPosition;
  float d=length(delta);
  vec3 v=delta/max(d,.01);
  float toward=pow(max(.0,dot(v,sunDir)),6.);
  float low=1.-smoothstep(-245.,75.,p.y);
  vec3 haze=mix(vec3(.206,.42,.735),vec3(.655,.29,.30),lightMix.y);
  haze=mix(haze,skyHue(),smoothstep(600.,4400.,d));
  haze+=toward*mix(vec3(.44,.365,.26),vec3(.68,.28,.08),lightMix.y);
  float m=.00029+.00051*low+.00011*lightMix.y;
  float a=1.-exp(-m*max(0.,d-96.));
  return mix(col,haze,max(a,smoothstep(3400.,6200.,d)));
}
vec3 sunColor(){return mix(vec3(1.32,1.18,.86),vec3(1.84,.72,.285),lightMix.y);}
vec3 ambient(){return mix(vec3(.34,.44,.62),vec3(.294,.22,.356),lightMix.y);}
vec2 atlasUV(vec2 q){return .5+q/${(side*step).toFixed(1)};}
uniform mat3 morning,sunset;
uniform sampler2D lightGrid;
float comparison(vec4 packedDepth,bool day,float z){
  float d=dot(day?packedDepth.rg:packedDepth.ba,vec2(256.,1.))*31.875-4096.;
  return smoothstep(-8.,-1.2,z-d);
}
float sampleShadow(vec3 uv,bool day){
  float edge=max(abs(uv.x),abs(uv.y));
  if(edge>.498)return 1.;
  vec2 texel=(uv.xy+.5)*vec2(textureSize(lightGrid,0))-.5;
  ivec2 c=ivec2(floor(texel));
  vec2 w=smoothstep(vec2(.0),vec2(1.),fract(texel));
  float a=comparison(texelFetch(lightGrid,c,0),day,uv.z);
  float b=comparison(texelFetchOffset(lightGrid,c,0,ivec2(1,0)),day,uv.z);
  float d=comparison(texelFetchOffset(lightGrid,c,0,ivec2(0,1)),day,uv.z);
  float e=comparison(texelFetchOffset(lightGrid,c,0,ivec2(1,1)),day,uv.z);
  return max(mix(mix(a,b,w.x),mix(d,e,w.x),w.y),smoothstep(.43,.498,edge));
}
float sunVis(vec3 p){
  if(lightMix.y<.001)return sampleShadow(morning*p,true);
  if(lightMix.y>.999)return sampleShadow(sunset*p,false);
  return mix(sampleShadow(morning*p,true),sampleShadow(sunset*p,false),lightMix.y);
}
float craftShadow(vec3 p){
  float altitude=craft.y-p.y;
  vec2 delta=p.xz-craft.xz+sunDir.xz*altitude/max(.16,sunDir.y);
  float radius=7.+max(altitude,0.)*.017;
  return 1.-.55*smoothstep(0.,5.,altitude)*exp(-dot(delta,delta)/(radius*radius));
}
`

export function strata(uniforms){
  return new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      attribute vec3 paint;
      varying vec3 vPaint,p,n;
      void main(){
        vPaint=paint;p=position;n=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:lighting+`
      varying vec3 vPaint,p,n;
      uniform vec4 mill;
      void main(){
        vec3 N=normalize(n);
        vec3 slope=normalize(cross(dFdx(p),dFdy(p)));
        N=normalize(mix(N,slope,.36));
        float d=length(cameraPosition-p);
        float y=p.y;
        float warp=cloud(p.xz*.011);
        float lift=y+5.*sin(p.x*.015+p.z*.012)+warp*16.;
        vec2 side=vec2(p.x+p.z*.72+(warp-.5)*9.,lift);
        float broad=cloud(side*vec2(.008,.031));
        float fine=noise(side*vec2(.079,.037));
        float steppe=noise(side*vec2(.006,.113));
        float stroke=noise(side*vec2(.19,.5));
        vec2 rock=vec2(p.x-p.z*1.134,lift+4.*fine);
        float texture2=noise(rock*vec2(.33,.14));
        float pocks=noise((rock+side*.22)*vec2(1.3,.67));
        float detail=noise(vec2(rock.x+side.x*.17,y)*vec2(.98,3.1));
        float grainy=cloud(side*vec2(.46,.052));
        float joint=noise(vec2(side.x*.28+steppe*.12,lift*.009));
        float seam=1.-smoothstep(.01,.28,joint+.12*grainy);
        float fissure=smoothstep(.69,.92,noise(side*vec2(.064,.008)+vec2(steppe*.062,0.))+.09*fine);
        float band=smoothstep(.45,.86,steppe+.24*(fine-.5));
        float tint=clamp(.75*broad+.20*steppe+.4*vPaint.r-.09,0.,1.);
        vec3 stone=mix(vec3(.104,.035,.078),vec3(.865,.306,.107),smoothstep(.1,.82,tint));
        stone=mix(stone,vec3(.995,.56,.209),.44*band);
        stone=mix(stone,vec3(.19,.103,.14),.39*smoothstep(.61,.94,noise(side*vec2(.003,.023))));
        stone*=1.-.26*smoothstep(.62,.94,noise(side*vec2(.005,.26))+.14*stroke);
        stone*=.57+.34*grainy+.36*fine+.21*stroke-.35*seam-.37*fissure;
        float ridge=cloud(vec2(side.x*.034,lift*.005));
        stone*=.69+.59*smoothstep(.16,.79,ridge);
        stone+=vec3(.138,.061,.028)*max(0.,ridge-.53);
        float scree=smoothstep(.64,.85,noise(side*vec2(.019,.125))+.126*grainy);
        stone*=1.-.138*scree;
        stone*=.68+.23*texture2+.24*pocks+.17*detail;
        float flake=smoothstep(.73,.96,texture2+.09*(pocks+stroke));
        stone=mix(stone,stone*vec3(.46,.41,.56),.31*flake);
        float grade=smoothstep(-145.,245.,y);
        stone*=vec3(.72,.78,.91)+.31*grade;
        float patchiness=cloud(p.xz*.081)+.14*stroke;
        float grass=smoothstep(.29,.66,.64*N.y+vPaint.g+.56*(patchiness-.56));
        float damp=clamp(.53*grainy+.41*noise(rock*vec2(.29,.052))+.23*warp+.21*N.y,0.,1.);
        grass=max(grass,smoothstep(.73,.93,damp)*.69);
        vec3 turf=mix(vec3(.013,.133,.065),vec3(.239,.553,.064),smoothstep(.24,.88,patchiness*.66+warp*.38+.14*N.y));
        float blade=noise(p.xz*3.24+vec2(.0,.2*p.y));
        float tuft=noise(p.xz*1.38);
        turf*=.51+.42*tuft+.31*blade+.28*detail;
        float petals=smoothstep(.82,.98,blade)*smoothstep(.62,.82,tuft+.21*warp);
        turf+=vec3(.97,.77,.174)*petals;
        vec2 local=p.xz-mill.xy;
        local=mat2(mill.z,mill.w,-mill.w,mill.z)*local;
        float curve=sin((local.y-30.)*.09)*6.;
        float width=abs(local.x-curve+1.4*tuft-.74);
        float path=(1.-smoothstep(1.4,3.76,width))*smoothstep(19.,28.,local.y)*(1.-smoothstep(57.,74.,local.y));
        vec3 sand=vec3(.62,.365,.124)*(.58+.47*blade+.31*tuft);
        turf=mix(turf,sand,path*smoothstep(48.,52.,p.y));
        vec3 base=mix(stone,turf,grass);
        float occlusion=clamp(vPaint.b+.095*(stroke-.5),.32,1.);
        float sun=smoothstep(-.21,.98,dot(sunDir,N));
        float vis=sunVis(p+3.15*slope)*craftShadow(p);
        vec3 fill=ambient()*(.63+.37*N.y)+vec3(.014,.036,.054)*(.75-.68*N.y);
        fill+=vec3(.064,.042,.027)*(.8-.48*N.y);
        occlusion*=.54+.46*smoothstep(15.,25.,length(local));
        vec3 col=base*(fill+sunColor()*vis*sun)*occlusion;
        col*=.86+.27*smoothstep(.32,.61,cloud(p.xz*.0025-vec2(seconds*.002,.0)));
        float edge=pow(max(0.,1.-dot(normalize(cameraPosition-p),N)),3.);
        col+=grass*edge*sunColor()*.08*vis;
        gl_FragColor=vec4(veil(col,p),1.);
        #include <colorspace_fragment>
      }`
  })
}
