import * as T from 'three'
import {random} from '../outside-art.js'
import {shared} from './light.js'
import {headwaterLight} from './headwaters.js'
import reach from './river.json'
import {spillOffset} from './spillway.js'
import {crownWater,southRoll} from './water-crest.js'
import {bridgeLight} from './bridge-water.js'
import {southSkin} from './south-plume.js'
import {washStoneWave} from './foreground.js'
import {inletGrit} from './pool-stage.js'

// The north arm of the lower fall runs onto an east-projecting shelf.
// The nose at N9.5 overhangs by 94 cm at Z7. Lead the first streams
// forward so they clear the convex face before dropping vertically.
const limits=[7.62,8.92,14.54,15.74]
export function ledgeOffset(n){
  const [a,b,c,d]=limits,smooth=T.MathUtils.smoothstep
  const nose=.52*(1-smooth(n,9.68,10.62))
  return spillOffset(n)+(6.13+.31*(n-11.62)+nose)*smooth(n,a,b)*(1-smooth(n,c,d))
}
const ledge=`
// #137, the submerged shelf that splits the lower pool. Carry the
// same short packets through the mesh and its breaking crests. The
// wavelength decreases in the last two metres of shallow water.
vec3 shelfSurge(vec2 q,float t){
  vec2 u=q-vec2(77.5,9.);
  float reach=smoothstep(-3.65,-1.,u.x)*(1.-smoothstep(1.,3.36,u.x))*
    smoothstep(-4.24,-2.17,u.y)*(1.-smoothstep(3.1,5.02,u.y));
  float run=u.x+.047*u.y*u.y+.17*sin(1.96*u.y+.63*u.x)-.046*sin(5.61*u.y);
  float phase=3.7*run+1.24*max(run+1.,.0)-5.38*t;
  float crossed=cos(5.72*u.x-1.76*u.y-6.32*t+.66*sin(3.31*u.y));
  float front=.75*cos(phase)+.29*crossed+.096*sin(phase*2.-.71);
  return vec3(reach,front,crossed);
}
// The smaller feeder passes between the two flat caps before joining
// the cross-current. Keep both sides of the inlet on the same clock.
float capShoulder(vec2 en){
  float middle=en.y+.71*en.x+7.84+.13*sin(4.73*en.x);
  return smoothstep(-5.28,-4.22,en.x)*(1.-smoothstep(-2.86,-2.14,en.x))
    *(1.-smoothstep(.24,1.46,abs(middle)));
}
float lowerOffset(float n){
  const vec4 r=vec4(${limits.join(',')});
  float head=-1.49*(1.-smoothstep(-3.87,-.14,n));
  float nose=.52*(1.-smoothstep(9.68,10.62,n));
  return head-2.39*smoothstep(1.3,4.5,-n)
    -3.54*smoothstep(-4.12,-1.24,n)*(1.-smoothstep(-.91,.58,n))
    +(6.13+.31*(n-11.62)+nose)*smoothstep(r.x,r.y,n)*(1.-smoothstep(r.z,r.w,n));
}
// Consecutive releases visit different parts of the repeating wave tile.
// Keep the offset constant throughout a parcel's life. Its displacement
// then depends only on local current, including the return side of an eddy.
float advect(vec2 q,vec2 velocity,float clock,out vec2 a,out vec2 b){
  vec2 cycles=vec2(clock,clock+.5);
  vec2 id=2.*floor(cycles)-vec2(0.,1.);
  vec2 age=fract(cycles)-.5;
  const vec2 stepUV=vec2(.75487767,.56984029);
  a=q-velocity*age.x+fract(id.x*stepUV)/.182;
  b=q-velocity*age.y+fract(id.y*stepUV)/.182;
  // At either reset both the value and slope of that weight vanish.
  return smoothstep(0.,1.,2.*abs(age.x));
}
`

// Derivatives and two independent turbulent fields in one tile. Mipmaps
// integrate fine bubbles and capillaries instead of aliasing on camera moves.
export function waveField(){
  const n=256,rng=random(88271),data=new Uint8Array(n*n*4)
  function plane(){
    const field=new Float32Array(n*n)
    for(let m=4,a=.61;m<=n;m*=2,a*=.66){
      const v=Float32Array.from({length:m*m},()=>rng()-.5)
      for(let j=0,k=0;j<n;j++){
        const y=j*m/n,row=Math.floor(y),y0=row*m,y1=(row+1)%m*m
        const fy=y-row,dy=fy*fy*(3-2*fy)
        for(let i=0;i<n;i++,k++){
          const x=i*m/n,x0=Math.floor(x),x1=(x0+1)%m,fx=x-x0,dx=fx*fx*(3-2*fx)
          const c=v[y0+x0]*(1-dx)+v[y0+x1]*dx
          const d=v[y1+x0]*(1-dx)+v[y1+x1]*dx
          field[k]+=a*(c+(d-c)*dy)
        }
      }
    }
    return field
  }
  const height=plane(),froth=plane()
  const byte=x=>Math.max(0,Math.min(255,128+x*255))
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    const dx=height[j*n+(i+1)%n]-height[j*n+(i+n-1)%n]
    const dz=height[(j+1)%n*n+i]-height[(j+n-1)%n*n+i]
    data[4*k]=byte(dx*3.75)
    data[4*k+1]=byte(dz*3.75)
    data[4*k+2]=byte(height[k]*1.13)
    data[4*k+3]=byte(froth[k]*1.31)
  }
  const tex=new T.DataTexture(data,n,n,T.RGBAFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}

// Rounded, partially buried clasts at a smaller scale than the measured
// bed grid. Rasterize heights once. The wrapped derivatives give each
// submerged stone a normal, an occluded rim and a mineral tint. This
// keeps the beds in world space with no static image of breaking water.
export function cobbleField(){
  const n=512,rng=random(79379)
  const relief=new Float32Array(n*n),texels=new Uint8Array(n*n*4)
  const at=(x,z)=>(x&(n-1))+(z&(n-1))*n
  for(let k=0;k<relief.length;k++){
    texels[4*k+2]=55+rng()*56
    texels[4*k+3]=rng()*255
  }
  // One tile spans 7.2 m, with silica grains, cobbles and slab fragments.
  for(const [count,size] of [[10480,4.6],[1540,10.1],[153,18.7]]){
    for(let i=0;i<count;i++){
      const x=n*rng(),z=n*rng(),r=size*(.36+.73*rng())
      const ratio=1+.86*rng(),angle=6.283*rng()
      const c=Math.cos(angle),s=Math.sin(angle)
      const hue=rng(),albedo=69+85*rng(),rise=(.28+.53*rng())*r
      for(let j=Math.ceil(z-r);j<=z+r;j++)for(let l=Math.ceil(x-r);l<=x+r;l++){
        const u=c*(l-x)+s*(j-z),v=(c*(j-z)-s*(l-x))*ratio
        const crown=1-(u*u+v*v)/(r*r)
        if(crown<=0)continue
        const k=at(l,j),h=rise*(Math.sqrt(crown)+.13*(rng()-.5))
        if(h<=relief[k])continue
        relief[k]=h
        texels[4*k+2]=albedo*(.32+.69*Math.sqrt(crown)+.16*(rng()-.5))
        texels[4*k+3]=255*hue
      }
    }
  }
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    const a=relief[at(i+1,j)]-relief[at(i-1,j)]
    const b=relief[at(i,j-1)]-relief[at(i,j+1)]
    const d=126/Math.sqrt(a*a+b*b+4)
    texels[4*k]=128+d*a
    texels[4*k+1]=128+d*b
  }
  const tex=new T.DataTexture(texels,n,n,T.RGBAFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.needsUpdate=true
  return tex
}


// Elevations from the very same triangle surface as the collision sampler.
// Include emerging rocks in the mask so ripples, shadows and the tongues of
// whitewater separate around individual stones, even at low viewing angles.
export function riverbed(ground){
  const stride=6,w=128*stride,h=96*stride,data=new Uint8Array(w*h*4)
  const byte=v=>Math.max(0,Math.min(255,Math.round((v+1)*9)))
  const e=.5/stride-24,n=.5/stride-46
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
    data[4*k]=byte(ground.elevation(e+i/stride,n+j/stride))
  }
  // Two water levels overlap in plan beneath the upper rim. A single
  // top-down depth map would refract the crest, 8 m above the pool, as
  // gravel on its floor. Keep a second slice only in the overhang.
  const west=22*stride,south=29*stride,cols=10*stride,rows=32*stride
  const foot=new Uint8Array(4*rows*cols)
  for(let j=0;j<rows;j++){
    const k=4*((j+south)*w+west)
    foot.set(data.subarray(k,k+4*cols),4*j*cols)
  }
  function target(normals,weather){
    const normal=normals.array,hues=weather.array
    function write(k,y,a,b,c,u,v){
      const id=4*k,top=byte(y)
      let below=-1
      if(y<12.06){
        const x=k%w-west,z=Math.floor(k/w)-south
        if(x>=0&&x<cols&&z>=0&&z<rows)below=4*(x+cols*z)
      }
      if(data[id]>top&&(below<0||foot[below]>top))return
      const sum=j=>normal[a+j]*u+normal[b+j]*v+normal[c+j]*(1-u-v)
      const sun=255*T.MathUtils.clamp(.29+.52*sum(1)+.26*sum(0)+.17*sum(2),.0,1)
      if(below>=0&&foot[below]<=top){
        foot[below]=top
        foot[below+1]=sun
        foot[below+2]=255
      }
      if(data[id]>top)return
      data[id]=top
      data[id+1]=sun
      data[id+2]=255
      data[id+3]=255*T.MathUtils.clamp(hues[4*(a/3)+1],.0,1)
    }
    return {w,h,stride,e,n,write}
  }
  const tex=new T.DataTexture(data,w,h,T.RGBAFormat)
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
  const toe=new T.DataTexture(foot,cols,rows,T.RGBAFormat)
  toe.magFilter=toe.minFilter=T.LinearFilter;toe.needsUpdate=true
  // Diffuse sky visibility varies gradually under an overhang. Integrate
  // the upper rock silhouette over a two-metre neighbourhood of the bed.
  function shadeFoot(){
    const half=stride,scale=(half+1)**4
    // Sample the height of the skyline seen from the water. For a
    // horizontal receiver the missing diffuse flux is sin²(elevation)
    // in each radial sector. Reuse the alpha channel of the lower slice.
    const rays=[]
    for(let i=0;i<24;i++){
      const a=(i+.5)*Math.PI/12,ray=[]
      for(let m=1;m<67;m+=1+Math.floor(m/7)){
        const x=Math.round(m*Math.cos(a)),z=Math.round(m*Math.sin(a))
        ray.push([4*(x+w*z),(x*x+z*z)/(stride*stride)])
      }
      rays.push(ray)
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const k=(j+south)*w+west+i
      let cover=0
      for(let y=-half;y<=half;y++)for(let x=-half;x<=half;x++){
        if(data[4*(k+x+y*w)]>byte(13.2))cover+=(half+1-Math.abs(x))*(half+1-Math.abs(y))
      }
      let obstruction=cover/scale
      if(j<9*stride){
        let missing=0
        for(const ray of rays){
          let horizon=0
          for(const [offset,r2] of ray){
            const h=data[4*k+offset]/9-11.86
            if(h>0)horizon=Math.max(horizon,h*h/(h*h+r2))
          }
          missing+=horizon
        }
        const blend=1-T.MathUtils.smoothstep(j/stride,5.77,8.96)
        obstruction=Math.max(obstruction,blend*missing/rays.length)
      }
      foot[4*(j*cols+i)+3]=Math.round(255*obstruction)
    }
  }
  function elevation(e,n){
    const x=T.MathUtils.clamp((e+24)*stride-.5,0,w-1)
    const y=T.MathUtils.clamp((n+46)*stride-.5,0,h-1)
    const i=Math.min(w-2,Math.floor(x)),j=Math.min(h-2,Math.floor(y)),k=j*w+i
    const a=T.MathUtils.lerp(data[4*k],data[4*k+4],x-i)
    const b=T.MathUtils.lerp(data[4*(k+w)],data[4*(k+w+1)],x-i)
    return T.MathUtils.lerp(a,b,y-j)/9-1
  }
  return {tex,toe,target,elevation,shadeFoot}
}

// Use the same grades as profile() through the bend. Approach each
// change in the flight floor from below, including the lower brink.
const bend=reach.filter(([e])=>e>=17&&e<=47)
const gradients=bend.slice(1).map(([e,,,h],i)=>{
  const [start,,,level]=bend[i]
  return `limit-=${(level-h).toFixed(4)}*clamp((q.x-${start.toFixed(3)})/${(e-start).toFixed(3)},0.,1.);`
}).join('\n    ')
const channelVertex=ledge+`
attribute vec3 flow;
varying vec2 U;
varying vec3 p,N;
uniform float seconds;
uniform sampler2D waves;
// Lower the mean just enough to leave room for the small waves, then
// compress higher crests with a continuous slope instead of clipping.
float limitCrest(float y,float room,float reserve,float knee){
  float deficit=max(.0,reserve-room);
  y-=deficit*deficit/(.044+deficit);
  float excess=max(.0,y-room+knee);
  return y-excess*excess/(knee+excess);
}
float channelWaves(vec3 current,float level){
  vec2 q=vec2(-position.x,position.z);
  float rise=max(.0,current.z);
  float t=seconds;
  float w=texture2D(waves,(q-vec2(t*.8,.35*t))*.136).a;
  float s=sin(q.x*4.76-6.78*t+w*5.7)+.46*sin(q.y*.62+q.x*3.1-4.7*t);
  float y=.014*s+.043*(w-.5)+rise*(.094+.111*s+.21*(w-.45));
  if(rise>.024){
    // Track a packet at the local velocity through a turn. Alternate
    // samples have zero weight at reset, even in reverse currents.
    vec2 a,b;
    float weight=advect(q,current.xy/.7,.7*t+.13*w,a,b);
    float wavesA=mix(texture2D(waves,a*vec2(.38,.18)+.07*w).a,
      texture2D(waves,b*vec2(.38,.18)+.07*w).a,weight);
    float wavesB=texture2D(waves,vec2(q.x*.33-t*.17,q.y*.27)).b;
    float toe=abs(q.x-3.3-.42*q.y);
    float ledge=abs(q.x-57.+.43*(q.y-6.)-lowerOffset(q.y));
    float impact=smoothstep(.09,.46,rise);
    float tilt=1.-smoothstep(.6,6.3,min(toe,ledge));
    y+=impact*(.019+.239*(wavesA-.54)+.22*(wavesB-.43)+.024*s);
    y+=impact*tilt*(.217*(w-.51)+.148*(wavesA-.41));
    // Standing waves flatten in the lee of the half-submerged spur. Keep
    // short ripples on the sheltered side of the same stones.
    vec2 lee=(q-vec2(14.43,6.49))/vec2(1.11,1.46);
    y=mix(.036*(wavesB-.5)+.008*s,y,smoothstep(.57,1.65,dot(lee,lee)));
  }
  // Here the fast current spreads across a deep, wide basin.
  // Most of its energy becomes foam and short capillary waves.
  if(p.y<3.3&&q.x<74.)y*=.61+.39*smoothstep(64.,74.,q.x);
  if(position.y>9.4&&position.y<12.){
    // Ripples on the inside of the bend are much smaller than the
    // incoming breakers. At the shallow bar the bed dissipates them.
    float bar=smoothstep(7.4,10.83,q.x)*(1.-smoothstep(18.7,27.1,q.x));
    float trough=1.-smoothstep(-8.19,-2.71,q.y);
    y*=1.-bar*(.41+.43*trough);
  }
  if(position.y>8.6&&position.y<12.){
    // The flight floor follows the grade with 32 cm of headroom.
    // Ease the two steps to 11.28 m and 9.52 m before crossing them.
    float limit=11.28-.11*smoothstep(13.,17.,q.x);
    ${gradients}
    limit-=.30*smoothstep(44.,46.82,q.x);
    y=limitCrest(y,limit-position.y,.135+.285*rise,.095);
  }else if(position.y>18.8&&q.x> -20.&&q.x<0.){
    // The flight floor dips in the short reach just below the bridge.
    // Ease crests through it without introducing a step in the bed.
    float bridge=smoothstep(-7.8,-6.2,q.x)*(1.-smoothstep(-5.1,-3.5,q.x));
    float limit=20.07+.27*(1.-smoothstep(-20.,-9.,q.x))-.21*bridge;
    y=limitCrest(y,limit-position.y,.06+.145*rise,.075);
    // The submerged rock under this standing wave breaks long troughs.
    // Keep a thin moving film on its shoulders as the crest passes.
    vec2 stone=(q-vec2(-5.53,-4.13))/vec2(.55,.74);
    float trough=max(.0,19.78-position.y-y);
    y+=(1.-smoothstep(.17,1.26,dot(stone,stone)))*trough*trough/(.071+trough);
    if(level>1.&&q.x> -5.29&&q.x< -2.13&&q.y< -2.47&&q.y> -7.96){
      float push=capShoulder(q);
      vec4 wave=texture2D(waves,(q-vec2(1.21,-1.89)*seconds)*vec2(.296,.316));
      float curl=.202+.312*wave.b+.144*wave.a;
      float target=19.838+curl;
      y+=push*max(.0,target-position.y-y);
    }
  }
  return y;
}`
export const poolVertex=channelVertex+`
varying vec3 drift;
uniform float stage;
void main(){
  p=position;N=normal;
  U=uv;drift=flow;
  // Broad surges remain at the impact. Dampen the steeper, short
  // ripples where the plunging jet meets the submerged ledges.
  vec2 q=vec2(-p.x,p.z);
  float quiet=smoothstep(7.38,9.66,q.x)*(1.-smoothstep(14.22,16.61,q.x))
    *smoothstep(2.37,4.54,q.y)*(1.-smoothstep(8.11,10.63,q.y));
  float wash=smoothstep(3.45,5.98,q.x)*(1.-smoothstep(9.05,10.6,q.x))
    *smoothstep(2.01,3.71,q.y)*(1.-smoothstep(7.92,10.19,q.y));
  float lift=channelWaves(flow,stage);
  if(wash>.001&&p.y>9.4&&p.y<12.){
    vec2 a,b;
    float blend=advect(q,flow.xy/.79,.79*seconds+.21*dot(q,vec2(.31,.19)),a,b);
    float surge=mix(texture2D(waves,.26*a).a,texture2D(waves,.26*b).a,blend);
    lift=mix(lift,.081+.113*(surge-.49)+.23*lift,wash);
  }
  if(p.y>9.&&p.y<12.&&q.y< -4.){
    // The ledge screens the reach behind the impact from long waves.
    float calm=smoothstep(4.,7.23,-q.y)*(1.-smoothstep(5.,9.58,q.x));
    lift*=1.-.71*calm;
  }
  if(p.y>9.&&p.y<12.&&q.x<8.&&q.x>1.5&&q.y< -6.36&&N.y<.0){
    vec2 a,b;
    float edge=length(N.xz*vec2(1.,1.14));
    float blend=advect(q,flow.xy/.53,.53*seconds+.11*edge,a,b);
    vec3 train=mix(texture2D(waves,.78*a),texture2D(waves,.78*b),blend).rgb;
    float front=edge+.41*(train.r-.5);
    float rim=1.-smoothstep(.079,.612,abs(front-.59));
    float roll=sin(8.2*edge-8.61*seconds+4.12*train.g);
    float rise=-.031+.131*rim+.047*roll+.137*(train.b-.5);
    lift=mix(lift, .226*lift+rise,smoothstep(.0,.61,-N.y));
  }
  if(p.y<3.3&&q.x<69.&&N.y>.0){
    // A depression directly under each jet, a raised rim and short
    // waves running outward. The rolling edge follows the wet lanes.
    vec2 origin=N.xz*vec2(1.,1.53);
    float radius=length(origin);
    vec2 offset=q-vec2(64.87,5.59);
    vec2 drift=flow.xy+.43*vec2(offset.y,-offset.x)*exp(-.037*dot(offset,offset));
    vec2 a,b;
    float blend=advect(q,drift/.74,.74*seconds+.17*radius,a,b);
    vec4 train=mix(texture2D(waves,.38*a),texture2D(waves,.38*b),blend);
    float edge=radius+.41*(train.z-.5);
    float rim=1.-smoothstep(.09,.61,abs(edge-.64));
    float roll=sin(8.2*edge-9.63*seconds+3.14*train.a);
    float liftJet=.028+.147*rim+.061*roll+.213*(train.b-.5)+.22*(train.a-.5);
    lift=mix(lift,.37*lift+liftJet,smoothstep(.0,.76,N.y));
    // The rising rim is downstream of the landing. Water below the
    // short free jet is driven under, leaving the last part of its
    // descent visible against the dark wall.
    float shelf=smoothstep(1.51,3.16,q.y)*(1.-smoothstep(6.46,7.51,q.y));
    float bowl=shelf*(1.-smoothstep(.0,.94,stage))*smoothstep(.047,.41,N.y);
    float hole=bowl*(1.-smoothstep(.37,1.64,N.x));
    lift=mix(lift,.24*lift-.086+.077*(train.a-.48),hole);
    // The high-water surface already includes the backwater and its
    // cross-slope. A fixed ordinary-flow limit forced the entire boil
    // down, leaving a step where the return current ends. Keep crests
    // relative to the new surface inside the 18 cm flight allowance.
    lift=limitCrest(lift,stage>1.5?.146:2.591-p.y,.14,.067);
  }
  // The 67 m boulder projects above the flow in #23 and #106.
  // A thin wash partly hides the same crown in #68 and #84.
  if(p.y<3.3&&q.x>64.56&&q.x<70.06&&q.y>.13&&q.y<4.){
    ${washStoneWave}
    float wave=limitCrest(head+.69*lift,stage>1.5?.1:2.56-p.y,.089,.046);
    lift=mix(lift,wave,settle);
  }
  if(stage>1.5&&q.x>73.8&&q.x<80.9&&p.y<3.){
    vec3 surge=shelfSurge(q,seconds);
    float shoal=.031*surge.y+.011*(surge.y*surge.y-.31);
    lift=mix(lift,.55*lift+shoal,surge.x);
  }
  p.y+=lift*(1.-quiet*(.72-.264*stage));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`

const channelColor=ledge+bridgeLight+`
varying vec2 U;
uniform sampler2D waves,bedMap,basalt,cobbles,bankPhoto;
uniform vec3 craft;
uniform float flying;
// A train of broad surges arrives at the stones before the downstream
// pool. Carry that delay through both the shallow film and open water.
float basinAir(vec2 q,float parcel){
  float path=length(vec2(q.x-7.48,.93*(q.y-6.42)));
  float release=seconds-.61*path;
  float train=.44+.30*sin(.457*release+.23*sin(.17*release))
    +.35*(noise(vec2(.193*release,41.9))-.5)+.101*sin(.61*release+.53*(parcel-.5));
  return train;
}
#ifndef OUTLET
uniform float stage;
uniform sampler2D upperLake,lowerLake,upperFoot;
uniform mat4 upperView,lowerView;
uniform float upperAmount,lowerAmount,upperDatum,lowerDatum;

// Parallax is taken from the reflected view. Broaden the specular lobe in
// steep ripples and suppress texture clamping when a reflection leaves frame.
vec3 mirror(vec3 c,sampler2D tex,mat4 view,float weight,vec2 slope,float datum){
  vec4 q=view*vec4(p.x,datum,p.z,1.);
  vec2 uv=q.xy*.5/max(.02,q.w)+.5;
  vec2 jitter=slope*vec2(.112,.247);
  uv+=jitter;
  float border=smoothstep(.0,.07,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
  vec3 reflected=texture2D(tex,clamp(uv,.001,.999)).rgb;
  return mix(c,min(vec3(1.68),reflected),weight*border*step(.0,q.w));
}
#endif

vec4 riverFloor(vec2 q,out float shelter){
  shelter=.0;
  vec4 top=texture2D(bedMap,(q+vec2(24.,46.))/vec2(128.,96.));
  #ifndef OUTLET
  if(p.y>9.4&&p.y<12.&&q.x<8.&&q.x> -2.&&q.y> -17.&&q.y<15.){
    vec4 low=texture2D(upperFoot,(q+vec2(2.,17.))/vec2(10.,32.));
    float fade=smoothstep(-17.,-15.33,q.y)*(1.-smoothstep(13.5,15.,q.y))*
        (1.-smoothstep(6.4,8.,q.x));
    shelter=low.a*fade;
    top=mix(top,vec4(low.rgb,.51),fade);
  }
  #endif
  return top;
}
float depthAt(vec2 q){
  float mask;
  return p.y+1.-riverFloor(q,mask).r*(255./9.);
}
// Air enters at the channels between the uppermost blocks of the
// lower sill. Follow the same crests across the two surface meshes.
float runFoam(vec2 at){
  vec2 top=at-vec2(53.84,10.22);
  vec2 gap=at-vec2(56.46,7.31);
  vec2 toe=at-vec2(58.9,5.18);
  float rush=exp(-sq(top.x/2.47)-sq((top.y-.11*top.x)/.81));
  rush+=exp(-sq(gap.x/1.39)-sq((gap.y-.47*gap.x)/.71));
  rush+=exp(-sq(toe.x/1.93)-sq((toe.y+.21*toe.x)/1.14));
  rush+=.89*exp(-sq((at.x-52.94)/1.76)-sq((at.y+3.51)/.76));
  rush+=.76*exp(-sq((at.x-54.12)/.44)-sq((at.y-5.64)/.34));
  rush+=.77*exp(-sq((at.x-58.11)/1.86)-sq((at.y-9.99-.17*(at.x-58.11))/.45));
  rush+=1.04*exp(-sq((at.x-57.62)/1.21)-sq((at.y+2.39-.49*(at.x-57.62))/.49));
  return rush;
}
vec3 upstream(vec3 drift,vec3 ray,float level){
  float t=seconds;
  vec2 q=vec2(-p.x,p.z);
  float local=smoothstep(-23.8,-20.,q.x)*(1.-smoothstep(95.,103.,q.x));
  vec2 delta=drift.xy;
  float u=q.x-3.3-.42*q.y;
  float v=q.x-57.+.43*(q.y-6.)-lowerOffset(q.y);
  float open=min(abs(u),abs(v));
  float rapid=drift.z;
  vec2 offset=(q.x<40.?q-vec2(12.68,1.32):q-vec2(64.87,5.59));
  float swirl=exp(-.037*dot(offset,offset));
  delta+=vec2(offset.y,-offset.x)*swirl*(q.x<40.?.18:.43);
  float shelter;
  vec4 topBed=riverFloor(q,shelter);
  float depth=mix(.25+1.44*(1.-abs(U.y)),p.y+1.-topBed.r*(255./9.),local);
  float bank=(1.-smoothstep(-.52,.77,depth))*local;
  #ifndef OUTLET
  // The low northern chute throws a fan downstream and south over the
  // partly submerged stones. Turn the current before deriving the wake.
  float fan=.0;
  if(stage<.5&&p.y>9.4&&p.y<12.&&q.x>6.8&&q.x<14.8&&q.y>.24&&q.y<8.38){
    float nose=smoothstep(6.8,8.91,q.x)*(1.-smoothstep(10.14,14.8,q.x));
    float tail=smoothstep(.24,1.82,q.y)*(1.-smoothstep(4.84,8.38,q.y));
    fan=nose*tail*smoothstep(.04,.43,depth);
    float head=smoothstep(4.23,5.63,q.y);
    float flank=smoothstep(10.28,12.51,q.x);
    delta+=fan*vec2(.09+.36*head+.39*flank,-1.26-.45*head+.42*flank);
  }
  #endif
  vec2 d=normalize(delta+vec2(.0001));
  vec2 right=vec2(-d.y,d.x);
  float shallow=1.-smoothstep(.06,1.24,depth);
  float ledge=1.-smoothstep(.04,.86,depthAt(q-d*.55));
  float wake=clamp(ledge*local*(1.-bank)+.30*swirl,0.,1.);
  float flicker=noise(q*.68+t*.076);
  vec2 driftVel=(1.-.57*bank)*delta+right*.21*(flicker-.5);
  // Two advected samples, offset by half a period. Their weights hit zero at
  // their own reset, so an eddy can keep turning without shearing forever.
  vec2 a,b;
  float weight=advect(q,driftVel/.64,.64*t+.62*noise(q*.17),a,b);
  mat2 R=mat2(.757,.653,-.653,.757);
  vec4 core=mix(texture2D(waves,a*.182),texture2D(waves,b*.182),weight);
  vec4 small=mix(texture2D(waves,R*a*.614),texture2D(waves,R*b*.614),weight);
  vec2 tailUV=R*driftVel*.18;
  vec4 filament=mix(texture2D(waves,R*a*.614-tailUV),texture2D(waves,R*b*.614-tailUV),weight);
  vec4 r=texture2D(waves,vec2(.181*q.x-.029*t,.305*q.y+.19*t)+.03*core.ba);
  vec4 ripple=texture2D(waves,R*q*vec2(.511,.875)+t*vec2(.27,.55));
  float gust=fbm(q*.39+t*.061);
  vec2 slope=(.78+1.61*gust+1.28*rapid+.41*wake)*
    (.18*(r.xy-.5)+.142*(core.xy-.5)+.113*(small.xy-.5)+.13*(ripple.xy-.5));
  slope+=vec2(.041,.071)*(r.zw-.5)+vec2(.037,-.039)*(small.wz-.5);
  vec3 face=normalize(cross(dFdx(p),dFdy(p)));
  if(face.y<0.)face=-face;
  vec3 n=normalize(vec3(slope.x,1.,-slope.y)+face*min(.63,rapid*.87));
  vec3 ref=reflect(ray,n);
  float grazing=1.-abs(dot(ray,n));
  float sun=pow(max(0.,dot(sunDir,ref)),475.);
  float summer=lightMix.x+.55*lightMix.y;
  vec3 sky=mist(ref)*(.49+.32*r.z);
  #ifndef OUTLET
  // Rays that clear the bridge can still reflect a bank or the distant
  // valley. Let the moving slopes reveal narrow slivers of sky above it.
  if(p.y>18.&&q.x<0.){
    vec2 view=normalize(ref.xz+vec2(.0001));
    float high=mix(N.y*max(.0,view.x),view.y>.0?N.x:N.z,view.y*view.y);
    // At the far end of this reach the same three attributes follow
    // the valley bend. Join its reflected skyline before the crossfade.
    float side=dot(vec2(-view.x,view.y),right);
    float up=dot(vec2(view.x,-view.y),d);
    float around=abs(side)*(side>.0?N.x:N.z)+max(.0,up)*N.y;
    high=mix(around,high,smoothstep(-21.,-16.,q.x));
    float along=1.-smoothstep(-6.,-.8,q.x);
    float hill=1.-smoothstep(-.17,.21,ref.y-length(ref.xz)*high+.07*(core.b-.5));
    vec3 bankLight=sky*vec3(.19,.194,.132)*(.51+.62*r.z+.34*core.z);
    sky=mix(sky,bankLight,along*hill);
    sun*=1.-along*hill;
  }
  if(upperAmount>0.&&p.y>8.7&&p.y<12.)
    sky=mirror(sky,upperLake,upperView,upperAmount*(1.-smoothstep(.19,1.62,abs(p.y-upperDatum))),slope,upperDatum);
  if(lowerAmount>0.&&p.y<3.7)
    sky=mirror(sky,lowerLake,lowerView,lowerAmount*(1.-smoothstep(.21,1.25,abs(p.y-lowerDatum))),slope,lowerDatum);
  #endif
  vec3 bridge=bridgeShade(q,p.y,ref);
  vec3 underside=vec3(.029,.027,.023)*dot(lightMix,vec3(1.,.43,.11));
  sky=mix(sky,underside+sky*.135,bridge.y);
  float shadow=1.-.94*bridge.x;
  shadow*=1.-.29*(1.-smoothstep(0.,3.6,open));
  shadow*=1.-.78*shelter;
  // Estimate path length to the sloping bed, then refine it once at
  // the bent ray. Nearby rocks therefore move below the ripple as the
  // viewer moves. Use the same crown elevation for foam and refraction.
  vec3 transmitted=refract(ray,n,.75019);
  vec2 path=vec2(-transmitted.x,transmitted.z)/max(.53,-transmitted.y);
  float pathLength=max(.0,depth);
  vec2 hit=q+path*min(1.85,pathLength);
  float next=depthAt(hit);
  pathLength=mix(pathLength,clamp(next,.02,max(.04,pathLength*1.4)),.69*local);
  hit=q+path*min(2.1,pathLength);
  float shadeBed;
  vec4 bed=riverFloor(hit,shadeBed);
  vec2 vein=texture2D(waves,hit*.116).ab;
  #ifndef OUTLET
  if(q.x>14.7&&q.x<38.2&&q.y< -8.7)vein=mix(vein,shoalVein(hit),beachWidth(q));
  #endif
  vec4 grit=texture2D(cobbles,hit/7.2+.047*vein);
  vec2 tangent=grit.rg*2.-1.;
  vec3 bedN=vec3(tangent.x,sqrt(max(.02,1.-dot(tangent,tangent))),tangent.y);
  float pebbles=(.66+.74*max(.0,dot(bedN,sunDir)))*grit.b*grit.b;
  vec3 mineral=mix(vec3(.81,.86,.89),vec3(1.14,.91,.69),grit.w);
  vec3 gravel=texture2D(basalt,hit*.261+.019*vein).rgb;
  float stone=.025+.16*bed.g*bed.g+.055*bed.a;
  vec3 bottom=mix(pebbles*mineral,vec3(.89,.92,.94)*stone,bed.b*local);
  bottom*=(.47+1.39*gravel+.26*vein.x)*(1.-.67*shadeBed);
  // The aerial survey gives only a broad mineral hue. White rapids,
  // reflections and shadows must never be painted onto the river.
  vec3 tint=texture2D(bankPhoto,bankUV(hit),1.44).rgb;
  vec3 hue=clamp(tint/max(.17,dot(tint,vec3(.34,.46,.2))),vec3(.71),vec3(1.23));
  bottom*=mix(vec3(1.),hue,.66*local);
  float lengthInWater=pathLength/max(.56,-transmitted.y);
  vec3 visibility=exp(-vec3(1.22,.82,.62)*lengthInWater);
  visibility*=1.-.79*smoothstep(.12,.8,rapid);
  vec3 sediment=mix(vec3(.053,.079,.068),vec3(.021,.061,.068),1.-shallow);
  float cove=smoothstep(.31,3.17,q.x)*(1.-smoothstep(26.,42.,q.x))
     *smoothstep(8.,9.63,p.y)*(1.-smoothstep(11.8,14.2,p.y));
  // The deep pool looks through suspended basalt fines into a very
  // dark, neutral bed. The shallows keep the colour of their gravel.
  sediment=mix(sediment,mix(vec3(.043,.048,.044),vec3(.027,.038,.041),1.-shallow),.91*cove);
  sediment=mix(sediment,bottom,visibility*(.91*local));
  sediment*=.85+.24*r.w+.21*(gust-.4)+.13*(small.z-.44);
  vec3 base=surface(sediment,n,shadow*.81)*(.76+.24*shadow)*(1.-bridge.z);
  float fresnel=(.026+.81*pow(max(.0,grazing),4.5))*(1.-.56*rapid);
  vec3 col=mix(base,sky,fresnel)+sun*vec3(.77,.73,.64)*summer*shadow;
  col*=1.-.19*bank;


  // Each footprint is elongated laterally behind a jet. Surrounding rings
  // break up into small streaks that travel with the river and its backflows.
  float upper=exp(-sq((q.y+4.3)/4.01))+exp(-sq((q.y-6.27)/2.45));
  float lower=exp(-sq((q.y-3.77)/3.56))+exp(-sq((q.y-12.59)/3.02));
  float crest=upper*exp(-sq((u+1.31)/2.72))+lower*exp(-sq((v+1.44)/2.88));
  float plume=upper*exp(-sq((u-4.1)/4.65))+lower*exp(-sq((v-4.97)/4.11));
  // The lower plunge pool lies beneath the shelf. Rock shadows deepen
  // the water at its outer edge where few bubbles remain.
  float pool=smoothstep(53.,59.,q.x)*(1.-smoothstep(73.,84.,q.x))*(1.-smoothstep(3.,5.,p.y));
  col*=1.-pool*(.23+.19*(1.-min(1.,rapid)))*(1.-.71*shallow);
  float clean=smoothstep(15.,27.,q.x)*(1.-smoothstep(49.,61.,q.x))*
    (1.-smoothstep(.14,.72,rapid))*(1.-.59*bank);
  col*=1.-.16*clean;
  vec3 churn=mix(vec3(.027,.102,.111),vec3(.031,.047,.041),cove);
  col+=surface(churn,vec3(.0,1.,.0),.68)*plume*(.39+.31*gust)*(1.-.49*pool);
  float patches=.72*core.a+.42*small.z+.26*ripple.a+.20*small.a;
  float gap=smoothstep(.35,.74,core.b+.22*small.b+.12*gust-.12);
  float lace=smoothstep(.54,.79,.71*small.a+.29*filament.a+.14*small.z+.26*ripple.b-.19);
  float ridge=1.-smoothstep(.023,.113+fwidth(core.b)*.24,abs(core.b-.51+.25*(small.b-.5)));
  float froth=.34*rapid+.19*plume+.18*crest+.17*wake;
  float cloud=smoothstep(1.22,1.63,patches+froth+.43*rapid);
  float foam=cloud+.39*rapid+.22*wake*lace+.51*(plume+wake)*ridge*(.10+.90*gap);
  // Thin ropes of entrained air linger beyond each breaker. Their axes
  // turn with the current, especially in the return flow behind the islets.
  float race=smoothstep(.13,.60,rapid)*(1.-smoothstep(.55,.96,rapid));
  float curl=1.-smoothstep(.065,.27+fwidth(core.a)*.33,abs(core.a-.45+.21*(small.b-.45)));
  float strand=1.-smoothstep(.012,.12,abs(r.z-.4+.5*(core.a-.5)));
  foam+=race*(.18*lace+.24*strand+.46*curl*gap+.09);
  foam+=smoothstep(.38,.91,crest)*(.07+.29*gap)+.32*plume*lace;
  foam+=.21*bank*(.3+.7*ridge)*smoothstep(.74,1.23,patches);
  foam+=(1.-face.y)*1.21*rapid+clamp(rapid*.81,0.,.47)*lace;
  foam+=.49*length(delta)*ridge*lace*smoothstep(.62,.86,gap);
  // The broken jet lands on a boulder in the pool. Narrow plumes of
  // entrained air leave both sides and lengthen downstream of the rock.
  vec2 skid=q-vec2(8.44,3.73);
  float stem=exp(-sq(skid.x/1.87)-sq(skid.y/1.38));
  float tail=exp(-sq((skid.x-1.87)/2.76)-sq((skid.y+.21*skid.x)/1.27));
  foam+=stem*(.31+.46*gap+.32*lace)+tail*ridge*(.11+.48*gap);
  vec2 anvil=q-vec2(14.39,6.34);
  float swell=1.-smoothstep(1.41,5.41,dot(anvil,anvil));
  float bow=1.-smoothstep(.025,.41,abs(depth+.071*(small.r-.5)));
  float wash=smoothstep(-.61,.39,dot(d,anvil));
  foam=mix(foam,foam*(.81-.49*wash)+bow*(.76+.31*lace)+.13*ridge,swell);
  col*=1.-.21*swell*bank;
  float feed=max(step(17.,p.y)*smoothstep(-7.,-.95,u),step(8.,p.y)*smoothstep(-7.,-.95,v));
  float streams=smoothstep(.33,.81,.46*core.a+.49*small.a+.23*ripple.z-.33*(1.-face.y));
  foam=clamp(foam,0.,1.)*(.43+.51*small.b+.18*ripple.b);
  // Slow water carries isolated fine bubbles. Dense rafts persist only
  // where broken drops entrain air or a shallow rib breaks the current.
  float energy=rapid+.31*plume+.091*wake+.08*stem;
  foam*=.069+.931*smoothstep(.025,.41,energy);
  foam*=1.-.43*clean;
  foam*=.59+.41*smoothstep(.18,.72,foam);
  foam*=1.-.43*pool*(1.-smoothstep(.06,.68,rapid));
  foam*=mix(1.,.14+.83*streams,feed);
  #ifndef OUTLET
  // UV.x measures the air still entrained downstream of each impact.
  // Sheared threads and holes advect with the same current as the ripples.
  float bubbles=U.x;
  float northern=pool*smoothstep(7.8,10.,q.y);
  col*=1.-.18*northern*(1.-smoothstep(.71,2.47,v))*(1.-bubbles);
  if(bubbles>.005){
    float ribbon=smoothstep(.41,.79,.48*core.b+.29*filament.b+.39*small.a);
    float skin=.21*lace+.29*ridge+.07*ribbon+.39*curl*gap;
    float ropes=smoothstep(.23,.82,skin+.24*(small.g-.48)+.13*bubbles);
    float air=bubbles*(.017+.10*skin+.46*ropes+.37*ridge*lace);
    air+=pool*bubbles*(.19+.29*lace+.16*gap)*smoothstep(.35,.91,bubbles);
    // White water accumulates where the deep jet strikes and around
    // the faster part of its wake. The lee of the spur stays in shade.
    float boil=northern*smoothstep(.29,.82,rapid)*smoothstep(.63,.94,bubbles);
    air+=boil*(.21+.33*skin+.19*gap);
    foam+=max(.0,1.-foam)*min(1.,air)*(1.-.51*bank);
  }
  vec2 footprint=fwidth(q);
  vec4 flecks=vec4(.5);
  if(pool>.001){
    // The overhang shades a ribbon of deep, dark blue-green water.
    // When the western rim runs dry, clear the residual turbulence
    // from the broad channel model as well as the individual landings.
    float dry=pool*(1.-smoothstep(.0,.93,stage));
    float lee=1.-smoothstep(2.16,3.73,q.y);
    float surf=smoothstep(.41,.93,bubbles)*smoothstep(.25,.67,rapid);
    float clear=1.-surf;
    foam*=1.-dry*min(.97,.669*clear+.32*lee);
    col*=mix(vec3(1.),vec3(.19,.55,.66),dry*clear);
    col*=1.-.52*dry*lee;
    col*=1.-.19*pool*clear;
    if(N.y>.003||bubbles>.22){
      vec2 scale=vec2(1.67,1.28);
      vec2 bend=.28*core.ba+.079*small.rg+.079*filament.ba;
      flecks=mix(texture2D(waves,R*a*scale+bend,-.63),
                 texture2D(waves,R*b*scale+bend,-.63),weight);
    }
    if(N.y>.003){
      // The ridge travels away from the landing. The patch breaks
      // up in the return current and exposes dark slices of water.
      vec2 r=N.xz*vec2(1.,1.53);
      float radius=length(r);
      float fork=1.-smoothstep(6.5,8.51,q.y);
      float lather=.52*flecks.a+.39*small.a+.13*core.a;
      float jitter=.43*(core.a-.51)+.21*(small.b-.5)+.17*(flecks.a-.5);
      float front=radius+jitter;
      float roll=sin(8.2*front-9.63*seconds+3.14*core.a);
      float line=1.-smoothstep(.025,.143,abs(lather-.49+.091*roll+.069*(flecks.z-.49)));
      float cells=smoothstep(.31,.68,lather+.21*(flecks.b-.47));
      float web=smoothstep(.32,.77,.41*line+.27*cells+.23*lace+.17*ridge+.23*small.b);
      float raft=.067+.13*gap+.39*line+.32*web+.28*cells;
      float jet=(1.-smoothstep(.66,2.01+.56*fork,front))*smoothstep(.047,.41,N.y);
      float plunging=smoothstep(.31,.78,N.y)*(1.-smoothstep(.14,1.59,front));
      float tail=smoothstep(.043,.52,N.y)*mix(.57,1.,fork);
      float foamRim=.46+.21*line+.27*cells+.41*web+.24*(flecks.z-.47);
      float white=mix(.34*foam+.69*raft,foamRim,jet);
      white*=1.+.43*(flecks.a-.49)+.26*(flecks.b-.51);
      white=mix(white,1.,.37*plunging);
      foam=mix(foam,clamp(white,.0,1.),smoothstep(.023,.29,N.y));
      float jetRim=smoothstep(.18,.84,N.y)*fork*smoothstep(.51,1.94,radius);
      foam=mix(foam,1.,jetRim*(.26+.39*cells));
      // The slow return rolls the underside of the foam sheet up into
      // view. Keep the point of impact opaque. Tear narrow, advected
      // windows along the outer front before it joins the dark pool.
      float frontEdge=smoothstep(.21,1.37,radius)*smoothstep(.019,.33,N.y);
      float drain=smoothstep(.021,.263,.57-lather+.23*(.48-small.b)-.17*line);
      foam*=1.-.61*frontEdge*drain*(1.-.79*plunging);
      float bright=max(jet,tail);
      col*=1.-.28*bright*(1.-plunging);
    }
  }
  if(cove>.01){
    // Strands of foam are stretched by the current in the eddy,
    // especially below the shoulder of the basalt bar. Sample the
    // material twice in the same two resetting flow coordinates.
    vec2 scale=vec2(.37,1.56);
    vec4 fleck=mix(texture2D(waves,a*scale+.081*small.zw),
                   texture2D(waves,b*scale+.081*small.zw),weight);
    float trough=smoothstep(.17,.78,.51*fleck.a+.37*core.a+.14*small.z);
    float seam=smoothstep(.58,.91,.65*small.b+.46*fleck.a+.27*core.z-.061);
    float breaker=.017+.82*ridge*ridge+.18*lace;
    float foamWater=smoothstep(.14,.79,foam);
    float run=smoothstep(10.,20.,q.x)*(1.-smoothstep(31.,43.,q.x));
    float washed=foam*mix(.31+.57*trough,.92+.15*trough,foamWater);
    washed+=seam*(.14+.52*run)*breaker*(1.-.42*bank);
    float lee=exp(-sq((q.x-10.32)/4.76)-sq((q.y+2.7)/5.11));
    col*=mix(vec3(1.),vec3(.97,.91,.884)*(.91+.86*(fleck.z-.5)+.54*(small.a-.52)),cove);
    col*=1.-.31*lee;
    washed*=1.-.31*lee*(1.-smoothstep(.27,.79,washed));
    // The upstream boil is nearly continuous in the fast layer directly
    // above the entrained air. The quiet water behind the rock stays dark.
    float jet=smoothstep(2.99,4.92,q.y)*smoothstep(.31,.94,bubbles);
    float impact=smoothstep(.29,.94,rapid);
    float knots=.28*ridge+.39*trough+.43*lace+.14*small.a;
    float beads=smoothstep(.28,.91,knots+.16*impact+.14*seam);
    float white=jet*(.32+.47*beads+.69*impact+.23*seam);
    float air=jet*smoothstep(.17,.76,bubbles+.22*seam+.13*(trough-.52));
    white+=air*(.17+.34*beads+.11*seam);
    washed+=max(0.,1.-washed)*min(1.,white);
    col*=1.-.25*(1.-jet)*smoothstep(2.,7.,q.x)*(1.-smoothstep(12.,21.,q.x));
    // The air entrained below the northern jet rolls under the returning
    // water before the gravel bar. At higher flows the boil grows and
    // weak strands trail behind the near shoulder of the bend.
    float bend=smoothstep(.27,4.21,q.y)*(1.-smoothstep(8.26,12.19,q.y))
      *smoothstep(6.29,8.01,q.x)*(1.-smoothstep(14.89,20.26,q.x));
    if(bend>.002){
      float spread=smoothstep(5.36,8.01,q.y);
      float reach=8.47+2.41*spread+stage*(1.14+.53*stage);
      float wobble=.81*(small.a-.5)+1.22*(fleck.a-.5)+1.19*(core.b-.5);
      float boil=q.x-reach+wobble;
      float bankWave=smoothstep(.05,.29,depth)*(1.-smoothstep(.37,.81,depth));
      float dissipate=smoothstep(-.83,.76,boil);
      float clear=bend*dissipate;
      vec2 stretch=vec2(.81,3.64);
      vec4 floss=mix(texture2D(waves,a*stretch+.082*small.zw),
        texture2D(waves,b*stretch+.082*small.zw),weight);
      float shreds=smoothstep(.63,.84,.41*lace+.35*trough+.36*seam+.29*ridge);
      float hair=1.-smoothstep(.011,.082,abs(floss.b+.29*fleck.b-.621));
      float edge=exp(-1.55*abs(boil-.27))+.78*bankWave;
      float strands=(.021+.13*stage)*shreds+(.04+.127*stage+.87*edge)*hair*shreds;
      float collar=bow*(.18+.82*ridge)*(.31+.69*lace);
      float seamWater=1.-smoothstep(.043,.36,abs(depth-.076+.17*(floss.a-.5)));
      float flecks=smoothstep(.29,.83,.74*floss.a+.27*small.b+.36*filament.g-.19);
      float surfaceFoam=.011*washed+strands+.37*collar+.38*seamWater*flecks+.35*bankWave*hair*shreds;
      float boilCap=smoothstep(.32,.81,shreds+.51*hair+.24*fleck.a);
      // Narrow bright cells roll out of the boil. Clear seams open
      // between them over the two shoulders before they submerge.
      float roll=.46*floss.a+.27*fleck.b+.44*small.g+.23*filament.b;
      float cells=smoothstep(.36,.72,roll+.14*hair+.11*curl);
      float shoulder=bend*(1.-smoothstep(8.51,10.61,q.x))*smoothstep(2.71,4.41,q.y);
      washed*=1.-.34*shoulder*(1.-cells);
      float agitation=exp(-.69*abs(boil+.38));
      washed=mix(washed*(1.-.47*bend*agitation*(1.-boilCap)),surfaceFoam,clear);
      float rim=shoulder*exp(-1.24*abs(depth-.067))*(.54+.46*agitation);
      washed+=(1.-washed)*rim*(.31+.46*flecks+.36*boilCap+.26*hair);
      washed*=1.-.089*shoulder*(1.-boilCap);
      // The low northern jet carries air across the receiving pool.
      // Roll narrow streaks into the returning current before the bend.
      if(stage<.5){
        float along=smoothstep(7.4,11.1,q.x);
        float train=basinAir(q,core.a);
        float impulse=smoothstep(.29,.89,.43*fan+.54*train+.15*beads+.06*impact);
        float lifetime=smoothstep(.31,.74,train+.093*impact+.16*(core.a-.5));
        float spill=.39*wobble+.34*(shreds-.5)+.18*(floss.a-.5);
        float bottom=smoothstep(3.24,4.59,q.y+spill+.13*along+.22*lifetime);
        float top=1.-smoothstep(5.99,7.45,q.y+spill-.33*impact);
        float stream=smoothstep(.21,.84,.42*beads+.52*trough+.26*lace+.16*shreds);
        float pull=.62*(stream-.5)+.37*(ridge-.5)+.52*(core.b-.5);
        float contour=q.x+1.78*spill+.35*along*(5.49-q.y)-.73*pull;
        float head=1.-smoothstep(7.67,10.13,contour-2.88*lifetime-.45*impulse);
        float rollOut=top*bottom*head*smoothstep(.025,.44,depth);
        float skin=.37*hair+.31*boilCap+.31*seam+.19*lace+.56*(roll-.59);
        float reach=smoothstep(4.09,5.91,q.y+.48*spill);
        float film=mix(.31+1.05*skin,.89+.21*skin+.31*(roll-.57),reach*mix(.89,.52,along));
        film+=.29*impulse*lifetime*(1.-.67*along);
        film*=1.-.94*along*(1.-lifetime);
        washed+=(1.-washed)*bend*rollOut*clamp(film,.0,1.);
      }
      float flint=smoothstep(.65,.93,.53*small.g+.48*fleck.b+.19*floss.a);
      vec3 green=col*vec3(.45,.69,.855)+.36*base*vec3(.62,1.33,1.56);
      green*=1.+.39*smoothstep(9.98,11.78,q.x)*(1.-swell);
      green+=sky*(.013+.11*flint+.027*hair+.19*fresnel);
      // Narrow capillaries glint only on their sky-facing flanks.
      // Sample opposite sides of a ripple in advected coordinates.
      vec2 along=vec2(.71,1.16);
      vec2 wind=normalize(.83*d+.35*vec2(.24,-.97)+.21*(core.rg-.5));
      vec2 across=vec2(-wind.y,wind.x);
      vec2 probe=.048*across;
      vec2 shear=.078*(floss.rg-.5)+.091*(core.ba-.5);
      vec2 uvA=a*along+shear,uvB=b*along+shear;
      vec2 grainA=texture2D(waves,uvA-probe).ba-texture2D(waves,uvA+probe).ba;
      vec2 grainB=texture2D(waves,uvB-probe).ba-texture2D(waves,uvB+probe).ba;
      vec2 slopes=mix(grainA,grainB,weight);
      float lip=dot(slopes,vec2(.82,.46))+.25*(filament.g-.5);
      float ridgeLight=smoothstep(-.168,.25,lip)*smoothstep(.09,.66,small.b+.32*fleck.a);
      float crestlet=mix(noise(R*mix(a,q,.66)*vec2(16.,26.)+1.74*floss.ba),
                         noise(R*mix(b,q,.66)*vec2(16.,26.)+1.74*floss.ba),weight);
      float slopeLight=ref.y+.63*lip+.39*(crestlet-.5)+.14*(ripple.g-.5);
      float glitter=smoothstep(.28,.64,slopeLight)*(.36+.64*ridgeLight);
      float clearSky=smoothstep(.08,.35,ref.y)*(1.-smoothstep(.51,.91,ref.y))
        *smoothstep(.21,.47,-ray.y);
      float sheen=smoothstep(.19,.87,.56*core.b+.37*fleck.a+.21*gust);
      green+=mist(ref)*vec3(.87,.89,1.32)*clearSky*(.029+.39*glitter+.82*ridgeLight)*(.42+.54*sheen);
      col=mix(col,green,clear);
    }
    if(q.y< -6.36&&q.x<8.&&q.x>1.5&&N.y<.0){
      float lightRain=1.-smoothstep(9.29,10.58,-q.y);
      float energy=-N.y*(1.+.58*lightRain+.16*(1.-lightRain));
      float radius=length(N.xz*vec2(.913,1.096));
      float front=radius+.51*(core.a-.5)+.37*(small.b-.5);
      float outer=smoothstep(.4,.84,.71*trough+.33*seam+.24*ridge);
      float mass=smoothstep(.082,.623,energy)*(1.-smoothstep(.52,1.47,front));
      float rings=smoothstep(.0,.46,energy)*smoothstep(.19,.97,front);
      float pack=.35*small.b+.44*fleck.a+.36*ridge+.22*lace;
      float mixIn=smoothstep(.31,.741,pack);
      float edgework=.46*fleck.b+.29*small.a+.21*small.z-.46;
      float brew=mass*(.41+.33*mixIn+.17*beads+.21*seam+.69*edgework);
      float wisp=1.-smoothstep(.026,.117,abs(core.g+.41*fleck.b+.18*small.a-.784));
      float curl=smoothstep(.57,.84,.61*fleck.a+.49*small.b+.14*core.a+.13*ridge);
      float veil=rings*(.051+.17*beads+.29*ridge+.31*lace+.41*outer+.43*wisp+.42*curl);
      float stipple=smoothstep(.37,.72,.37*fleck.a+.43*small.z+.15*ridge+.33*seam);
      float ripple=smoothstep(.33,.74,.45*small.b+.43*fleck.b+.36*lace);
      float drizzle=lightRain*smoothstep(.0,.34,energy);
      float surface=smoothstep(.037,.48,energy)*(1.-lightRain);
      washed*=1.-surface*(.67-.55*stipple-.16*lace);
      washed*=1.-drizzle*(.79-.52*stipple);
      float wetSurface=max(.0,1.-washed);
      float fissure=.12+.87*smoothstep(.12,.63,.42*ridge+.51*fleck.z+.33*small.g+.16*lace);
      washed+=wetSurface*min(1.,mix((brew+.97*veil)*fissure,
        (.27*stipple+.29*ripple+.17*beads+.13*seam)*drizzle,lightRain));
    }
    foam=mix(foam,clamp(washed,0.,1.),cove);
  }
  // Two low blocks split the returning boil at the foot of the
  // runnels. Their upstream rims carry foam, with small rafts shed
  // past the two shoulders. Use the current's parcels, not a decal.
  if(level>.5&&q.x>4.8&&q.x<10.3&&abs(q.y+.32)<2.35&&p.y<12.){
    vec2 offset=q-vec2(6.96,-.36)+.37*(core.rg-.5)+.21*(small.ba-.5);
    float lee=smoothstep(-.34,1.98,offset.x);
    float side=offset.y+.14*offset.x;
    float rim=length(vec2(.82*offset.x,1.55*side));
    float wrap=1.-smoothstep(.71,1.62,rim+.34*(filament.g-.5));
    float tail=(1.-smoothstep(.19,.81,abs(abs(side)-.54)))*lee*(1.-smoothstep(1.14,2.69,offset.x));
    float loops=smoothstep(.26,.77,.33*core.a+.28*filament.b+.27*small.a+.29*lace+.19*ridge);
    float white=clamp(wrap*(.93-.49*lee)+.64*tail,0.,1.);
    foam+=white*(.18+.79*loops)*(1.-foam);
  }
  #endif
  // The surveyed run divides around a south bar. Air enters at the
  // short steps between rocks. The long pool upstream carries very little.
  float reach=smoothstep(26.8,33.3,q.x)*(1.-smoothstep(54.,58.1,q.x))
      *smoothstep(6.85,8.63,p.y);
  if(reach>.0){
    float flood=level*.5;
    float speed=clamp(length(delta)*.56,0.,1.);
    vec2 wave=q+(.23+.16*flood)*(small.ba-.5)+.22*(core.zw-.5);
    float swell=.81+.38*flood;
    vec2 channel=wave-vec2(43.94,1.06);
    float run=dot(channel,vec2(.708,.706));
    float crossway=dot(channel,vec2(-.706,.708));
    float rush=exp(-sq(run/1.62)-sq((crossway+.13*sin(run*3.))/swell/.65));
    rush+=.82*exp(-sq((channel.x-.39)/.49)-sq((channel.y-.87)/1.29));
    rush+=.71*exp(-sq((channel.x+.37)/.33)-sq((channel.y+1.06)/1.25));
    rush+=exp(-sq((run+2.4)/1.41)-sq((crossway-.375)/.36/swell));
    rush+=.91*exp(-sq((wave.x-41.22)/.51)-sq((wave.y+2.79+.71*(wave.x-41.22))/.31/swell));
    rush+=.76*exp(-sq((wave.x-40.69)/.22)-sq((wave.y+3.61-.72*(wave.x-40.69))/.79/swell));
    rush+=.81*exp(-sq((wave.x-37.32)/.34)-sq((wave.y+4.87+.81*(wave.x-37.32))/.82));
    rush+=runFoam(wave);
    rush+=.86*exp(-sq((wave.x-39.27)/.48)-sq((wave.y+6.59-.86*(wave.x-39.27))/.23));
    rush+=.71*exp(-sq((wave.x-40.92)/.56)-sq((wave.y+7.42-1.27*(wave.x-40.92))/.19));
    float web=.51*ridge+.21*strand+.68*lace+.43*gap+.57*small.a;
    float press=smoothstep(.091,.741,rush*(.64+.51*flood)+.13*(small.b-.5));
    float hole=smoothstep(.57,.99,web+.26*press+.48*(small.b-.48));
    float fizz=.26*lace+.29*gap+.31*small.a+.18*ridge+.23*core.a;
    float curlFoam=.026+.021*flood+(.11+.19*flood)*(wake+bank)*speed;
    float lift=press*(.23+.31*web+.39*hole);
    lift*=.55+.64*smoothstep(.22,.62,fizz+.23*(r.z-.49));
    float leave=(.19+.39*gap)*ridge*sqrt(rush)*(.29+.74*speed);
    leave+=.19*bank*wake*(.16+flood)*smoothstep(.24,.62,fizz);
    float white=clamp(foam*curlFoam+lift+leave,0.,1.);
    foam=mix(foam,white,reach);
    // Dark bed shows through the unbroken surface, particularly from
    // above. Retain the sky on the slopes that face a low camera.
    float reveal=smoothstep(.07,.89,-ray.y);
    vec3 colour=mix(vec3(.93,.83,.76),vec3(1.36,1.04,.83),reveal);
    col*=mix(vec3(1.),colour,reach*(1.-.21*press));
  }
  vec3 airWater=surface(vec3(.746,.803,.82),vec3(0.,1.,0.),shadow*.81);
  airWater+=vec3(.019,.038,.047)*lightMix.z;
  float cloudLight=.65+.23*small.z+.22*ripple.a+.26*core.b;
  #ifndef OUTLET
  // The bright face of a dense boil moves with the fast bubbles, not
  // with the slow capillary highlights in untouched water.
  float whiteRoll=fan*smoothstep(.46,.95,foam);
  cloudLight+=whiteRoll*(.057+.42*(small.a-.5)+.31*(filament.a-.5)-.22*(ripple.a-.5));
  #endif
  cloudLight+=.19*smoothstep(.59,.88,foam)*smoothstep(.51,.93,rapid);
  #ifndef OUTLET
  if(pool>.01){
    // When the plume thins, moving facets reveal the dark water below.
    // Only the slopes facing a low camera carry the bright reflections.
    float north=smoothstep(7.27,9.18,q.y);
    float curtain=smoothstep(.017,.29,N.y);
    float streak=smoothstep(.41,.78,.59*small.a+.33*ripple.z+.12*core.a);
    float tail=smoothstep(62.26,65.8,q.x)*(1.-smoothstep(68.,73.,q.x));
    float hollow=smoothstep(64.07,66.96,q.x)*(1.-smoothstep(70.,76.,q.x));
    float flooded=smoothstep(1.,2.,stage);
    float wakeAir=flooded*smoothstep(.016,.36,bubbles);
    foam*=1.-(.63+.19*north)*hollow*(1.-.88*wakeAir);
    col*=1.-.46*north*tail*(1.-.74*wakeAir);
    float regular=.49*(core.a-.51)+.93*(small.b-.53)+.41*(ripple.a-.49);
    col*=1.+tail*(regular+.59*(small.a-.49));
    // The incoming wakes spread across the pool. Advect short ripples
    // separately to avoid repeating the same bright streak in each row.
    col*=1.-.23*hollow*(1.-.8*wakeAir);
    if(hollow>.001){
      vec2 shear=1.36*(core.ba-.5)+.73*(small.ba-.5);
      vec2 band=vec2(9.43,3.41);
      vec2 fineBand=vec2(18.9,9.61);
      // Broad wakes travel more slowly than the streaks of bubbles.
      vec2 uvA=mix(q,a,.57),uvB=mix(q,b,.57);
      float cap=mix(noise(uvA*band+shear),noise(uvB*band+shear),weight);
      vec2 tipA=R*mix(q,a,.83)*fineBand,tipB=R*mix(q,b,.83)*fineBand;
      float shortWave=mix(noise(tipA+1.61*shear),noise(tipB+1.61*shear),weight);
      vec2 tilts=vec2(cap-.5,shortWave-.5)*inversesqrt(.5+2.*sq(weight-.5));
      // Project the two slopes onto the viewing direction. Unresolved
      // facets scatter towards the mean rather than sparkling at range.
      vec2 look=vec2(-ray.x,ray.z);
      float broad=1.-smoothstep(.77,3.94,dot(footprint,band));
      float fine=1.-smoothstep(.71,3.31,dot(footprint,fineBand));
      float facing=dot(look,vec2(.58,.32));
      float crest=(.78-.18*facing)*tilts.x*broad+(.53+.12*facing)*tilts.y*fine;
      float light=crest+.34*(ref.y+.87*ray.y)+.176*(small.r-.5);
      float lobe=smoothstep(.013,.491,light);
      float wet=smoothstep(.0,1.19,stage);
      float sheen=1.-smoothstep(.27,.8,abs(ray.y));
      float gloss=.42+.71*smoothstep(.24,.89,.61*core.b+.67*small.b);
      vec3 skylight=mix(airWater,sky,.41)*mix(vec3(.56,.94,1.41),vec3(.84,1.,1.17),wet);
      float window=smoothstep(.13,.69,dot(sky,vec3(.29,.49,.22)));
      float shine=(.126*lobe+.278*sq(lobe))*gloss*(.87+.38*window)+.038*(1.-broad);
      vec3 lightPool=sheen*skylight*(.004+.062*wet+shine);
      // The measured jet sparkle stays attached to entrained foam.
      float wetFilm=.61*flecks.b+.36*flecks.g+.35*small.b+.21*filament.a;
      float glistening=smoothstep(.73,1.01,wetFilm)*(1.-smoothstep(.34,.87,abs(ray.y)));
      float shade=smoothstep(6.41,8.34,q.y)*(1.-smoothstep(9.84,11.48,q.y));
      vec3 foamLight=airWater*(.221-.17*shade)*glistening;
      col+=hollow*mix(lightPool,foamLight,smoothstep(.22,.57,bubbles));
    }
    if(q.x>65.8&&q.x<68.94&&q.y>.74&&q.y<3.39){
      vec2 rock=(q-vec2(67.31,2.068))*vec2(1.,1.23);
      // Air skims the north shoulder then slips down the lee face.
      // Keep it off the coarse 1/6 metre elevation grid, whose square
      // cells would otherwise leave a white outline round the rock.
      float flood=smoothstep(.23,1.94,stage);
      vec2 skew=vec2(1.93,1.39);
      vec2 cut=.062*core.ab+.094*small.rg;
      vec4 spit=mix(texture2D(waves,a*skew+cut),texture2D(waves,b*skew+cut),weight);
      float rim=1.-smoothstep(.61,1.28,length(rock)+.39*flood+.23*(small.b-.5));
      float nose=smoothstep(-.19,.49,rock.y-.18*rock.x);
      float aeration=.32+.46*nose+.18*flood;
      float tuft=smoothstep(.67,.97,.61*spit.b+.37*spit.a+.22*core.b+.11*small.r);
      float fleck=smoothstep(.57,.81,.66*spit.a+.42*filament.a+.28*small.b-.18);
      float froth=aeration*(.54*sq(tuft)+.74*sq(fleck)+.19*lace);
      foam+=rim*(1.-foam)*min(.91,froth+.097*flood);
      col*=1.-.14*rim;
    }
    cloudLight+=curtain*(.008+.27*streak+.61*(small.b-.51));
    // Bubbles remain suspended below the surface past the white cap.
    // Light reaches them through the gaps between facets. On the way
    // out, the long path through water attenuates red first.
    float plumeAir=pool*smoothstep(.036,.72,bubbles)*(1.-.73*bank);
    float veil=.56*filament.b+.29*core.a+.17*small.b;
    float green=smoothstep(.19,.72,veil)*(.62+.38*streak);
    vec3 scatter=mix(vec3(.024,.132,.15),vec3(.117,.193,.151),flooded);
    col+=plumeAir*green*airWater*scatter;
    // In flood the hydraulic jump reaches beyond the deep eddy.
    // Small isolated caps shear off and follow the surface return.
    float breaker=.49*small.b+.39*core.a+.23*filament.a+.11*small.r;
    float crestlets=smoothstep(.779,.961,breaker)*smoothstep(.078,.41,bubbles);
    float jump=pool*smoothstep(61.,65.,q.x)*(1.-smoothstep(68.,77.,q.x));
    foam=mix(foam,1.,crestlets*jump*(.47+.25*flooded));
    col+=jump*green*airWater*flooded*vec3(.067,.105,.069);
    // Rafts surface over the moving bubble plume. The two scales
    // travel at the local velocity, with the fine filaments opening
    // holes between adjacent caps as the concentration falls.
    if(flooded>.5&&jump>.001&&bubbles>.002){
      vec2 tear=.33*(core.ab-.5)+.18*(ripple.ba-.5);
      vec2 scale=vec2(.76,1.06);
      vec4 raft=mix(texture2D(waves,a*scale+tear),texture2D(waves,b*scale+tear),weight);
      float roll=.63*(raft.a-.5)+.44*(core.a-.5)+.42*(small.b-.5)+.41*(filament.a-.5);
      float veins=.34*ridge+.26*curl+.44*lace;
      float holes=.28*roll+.19*(veins-.5);
      float head=smoothstep(.045,.44,bubbles+holes);
      float surfaceAir=(.69+.31*head)*smoothstep(.002,.073,bubbles);
      float driftBand=smoothstep(61.,65.,q.x)*(1.-smoothstep(72.2,77.,q.x));
      float cover=pool*driftBand*surfaceAir*(1.-.71*bank);
      float froth=clamp(.609+.66*roll+.46*(veins-.5),.13,.96);
      foam=mix(foam,max(foam,froth),cover);
      cloudLight+=cover*(.21*roll-.083);
      // Fine suspended air outlasts the last bright surface streaks.
      float suspend=jump*smoothstep(.002,.027,bubbles);
      col+=suspend*vec3(.061,.119,.087);
    }
  }
  #endif
  if(cove>.1&&q.y< -9.4&&q.x<9.&&N.y<-.002){
    float edge=smoothstep(.03,.57,-N.y)*smoothstep(9.41,11.36,-q.y);
    float rise=.092+.44*(small.b-.51)+.31*(ripple.z-.55)+.21*(ripple.a-.52);
    cloudLight+=edge*rise;
  }
  if(level>1.&&p.y>18.8&&q.x> -5.29&&q.x< -2.13&&q.y< -2.47&&q.y> -7.96){
    float push=capShoulder(q);
    vec2 uv=q-vec2(1.21,-1.89)*seconds;
    vec4 roll=texture2D(waves,uv*vec2(.296,.316));
    vec4 fine=texture2D(waves,uv*.96+.044*roll.ba);
    float churn=.62*roll.b+.44*fine.b+.38*fine.a+.27*roll.g-.342;
    float knot=smoothstep(.32,.61,churn);
    foam=mix(foam,.238+.762*knot,push);
    cloudLight=mix(cloudLight,.592+.64*(churn-.35)+.57*(fine.g-.55),push);
  }
  col=mix(col,airWater*cloudLight*(1.-bridge.z),foam);
  col*=1.-.38*shelter;
  if(p.y>9.4&&p.y<12.&&q.y< -8.){
    float dark=smoothstep(8.,11.6,-q.y)*smoothstep(.08,.661,shelter);
    col*=1.-dark*(.87-.82*foam);
  }
  vec2 sunShift=p.xz-craft.xz+sunDir.xz*(craft.y-p.y)/max(.18,sunDir.y);
  col*=1.-.38*flying*summer*exp(-dot(sunShift,sunShift)/sq(6.+.043*max(.0,craft.y-p.y)));
  if(q.x>71.){
    // Both water surfaces sample identical silt across the tidal flats.
    float taper=smoothstep(72.5,94.2,q.x+2.4*(core.a-.5));
    float rip=noise(p.xz*vec2(.174,.64)+vec2(t*.65,t*.62))-.5;
    float f=.073+.58*pow(max(0.,1.+ray.y),3.3);
    f=mix(f,.136+.69*f,lightMix.z);
    vec3 inlet=inletLight(bankPhoto,q,estuary(p,ray),sky,n,f,rip);
    col=mix(col,inlet,taper);
  }
  #ifndef OUTLET
  if(q.x>14.7&&q.x<38.2&&q.y< -8.7){
    // Red in the cached depth map resolves 1/9 m. Match the shoreline
    // exactly inside that uncertainty, then ease in refraction and foam.
    float cover=smoothstep(.061,.237,depth+.028*(small.a-.48));
    // A shallow sample can also be the submerged flank of a boulder.
    // Keep its material under the surface, including on refracted rays.
    float rock=smoothstep(.08,.82,max(topBed.b,bed.b));
    float edge=beachWidth(q)*(1.-cover)*(1.-rock);
    vec3 wet=gravelLight(cobbles,basalt,mix(q,hit,cover),ray,1.);
    col=mix(col,wet,edge*(1.-.63*foam*cover));
  }
  if(stage>1.5&&q.x>77.88&&q.x<80.91&&q.y>8.48&&q.y<11.83){
    float cover=smoothstep(.061,.241,depth+.046*(small.a-.5));
    float strip=washFootprint(q)*(1.-cover);
    vec3 silt=washSoil(mix(q,hit,cover),ray);
    float glint=smoothstep(.004,.112,depth+.034*(core.a-.52))*(.031+.228*grazing*grazing);
    col=mix(col,silt+sky*glint,strip*(1.-.73*foam*cover));
  }
  if(stage>1.5&&q.x>73.8&&q.x<80.9&&q.y>4.7&&q.y<14.1&&p.y<3.){
    vec3 surge=shelfSurge(q,t);
    float shelf=surge.x*(1.-smoothstep(.53,.96,depth));
    // A shallow crest breaks in packets, not a continuous white band.
    // Travel with the crest at ~1.1 m/s. Advection in the stream field
    // alone is too slow over the silt. Filter out the small bubbles first.
    vec2 wakeUV=q-vec2(1.077*t,.09*sin(1.8*t+.36*q.y));
    float chop=noise(wakeUV*vec2(3.21,5.47)+.85*core.ab)-.5;
    float curls=noise(wakeUV*vec2(8.1,12.4)+.78*chop+.93*small.ba)-.5;
    float foamGrain=noise(wakeUV*26.+1.17*filament.ba+.65*curls)-.5;
    float pixel=max(footprint.x,footprint.y);
    float grainFade=1.-smoothstep(.019,.058,pixel);
    float curlFade=1.-smoothstep(.048,.129,pixel);
    float rough=.24*(core.b-.5)+.37*(small.a-.5)+.26*(filament.a-.5);
    float bits=.83*chop+.68*curls*curlFade+.58*foamGrain*grainFade;
    float sheet=smoothstep(.008,.123,depth+.036*(rough+bits));
    float tumble=smoothstep(.29,.86,surge.y+.55*rough+.64*bits);
    float head=smoothstep(.54,.97,surge.y+rough+.53*bits+.12*(lace-.5));
    float runup=shelf*sheet*(1.-smoothstep(1.1,2.2,footprint.x*4.));
    float holes=smoothstep(-.19,.23,bits+.25*rough);
    float bubblesAtEdge=runup*(.08+.86*tumble)*head*(.13+.87*holes);
    // A broken short crest, silvery on the shoreward face and dull
    // in the lee of each stone. Leave the silt visible in the troughs.
    col+=runup*(sky*(.031+.079*tumble)*(.59+.32*surge.z+.33*rough+.23*bits)+airWater*vec3(.014,.03,.023));
    col=mix(col,airWater*clamp(.54+.39*rough+.61*bits,.23,.95),bubblesAtEdge);
  }
  #endif
  return col;
}`
export const poolFragment=shared+inletGrit+channelColor+headwaterLight+`
varying vec3 drift;
void main(){
  vec3 ray=p-cameraPosition;
  float dist=length(ray);ray/=dist;
  vec3 col;
  if(p.x>=25.)col=valleyWater(drift,ray);
  else{
    col=upstream(drift,ray,stage);
    if(p.x>17.)col=mix(col,valleyWater(drift,ray),smoothstep(17.,25.,p.x));
  }
  gl_FragColor=vec4(air(col,ray,dist),1.);
  #include <colorspace_fragment>
}`


// U.x is the elapsed time since leaving the lip. Advecting with this
// coordinate makes a fluid feature accelerate with g as it approaches the pool.
export const jetVertex=channelVertex+`
uniform float stage;
${southRoll}
attribute vec4 inlet;
attribute vec2 breaker;
varying vec2 crest;
varying vec4 feed;
varying vec3 volume;
void main(){
  U=uv;volume=flow;p=position;N=normal;feed=inlet;crest=breaker;
  float s=clamp(flow.y,0.,1.);
  // The north sheet first slides across the crest. Use the measured
  // slower travel of surface structures here. Free drops still follow
  // their own ballistic flight time. Extend the lag continuously onto
  // the final upstream reach so there is no jump at the brink.
  if(position.x< -47.&&uv.y>8.76){
    float t=max(U.x,0.);
    float slack=.015*t+.207*(1.-exp(-t/.37));
    if(stage<1.)slack-=.0425*t*(1.-.673*t);
    slack+=.101*(exp(min(.0,U.x)/.18)-1.);
    U.x+=mix(1.,.27,smoothstep(.0,1.81,stage))*slack;
  }else if(position.x< -47.&&uv.y>4.9&&uv.y<6.57&&inlet.w>=0.){
    float t=max(U.x,0.);
    float slack=.089*t+.167*(1.-exp(-t/.38))+.079*(exp(min(.0,U.x)/.18)-1.);
    // Separate the two launches by original head, even where both
    // streams cross the same station on the intermediate shelf.
    float head=p.y+4.905*t*t;
    U.x+=mix(1.,.35,smoothstep(.0,1.45,stage))*smoothstep(6.37,7.75,head)*slack;
  }else if(position.x> -16.&&inlet.w>=0.&&stage<1.){
    // Streaks in the two exposed curtains move more slowly than the
    // ballistic spray. Preserve continuity of the clock over the crest.
    float t=max(U.x,0.);
    float arc=uv.y>4.68?.231:.34;
    float slack=.083*t+arc*(1.-exp(-t/.48));
    slack+=.18*(.083+arc/.48)*(exp(min(.0,U.x)/.18)-1.);
    U.x+=(1.-stage)*slack;
  }
  vec2 q=vec2(U.x-seconds,U.y);
  vec4 ripple=texture2D(waves,q*vec2(.86,.241));
  vec4 lobe=texture2D(waves,q*vec2(.42,.49)+.034*ripple.zw);
  // q follows a parcel through the turbulent channel, over the brink, and
  // down the face. Its lateral launch velocity varies with the same surge.
  float wing=flow.x*smoothstep(.25,.99,abs(flow.x));
  vec4 pulse=texture2D(waves,q*vec2(.51,.18)+.063*lobe.ba);
  float surge=(pulse.a-.5)*1.47+(ripple.a-.5)*.72;
  float age=clamp(U.x,0.,1.41);
  float loose=min(1.,age*1.39);
  p.x+=inlet.x*((.061+.31*s)*(lobe.a-.5)+(.061+.19*s)*(ripple.z-.5)-age*.29*surge);
  p.z+=inlet.x*((.066+.21*s)*(ripple.w-.5)+.082*s*(lobe.x-.5)+
      wing*((.061+.258*age)*surge+.19*loose*(lobe.b-.5))+.21*age*(pulse.b-.5));
  if(position.y>10.2&&position.x> -15.&&inlet.w>=0.){
    // The edge moves with each release. Surface tension resists
    // lateral stretch near the lip, then gravity and gusts open it.
    float outside=smoothstep(.42,.94,abs(wing));
    float peel=outside*age*(.19*surge+.14*(lobe.b-.5));
    p.z+=wing*peel;
    p.x-=.51*peel;
    // Give detached water a little launch velocity normal to the sheet.
    // This outer strip dissolves in material coordinates below.
    float looseEdge=smoothstep(.27,1.,abs(wing))*smoothstep(.65,.86,flow.z)*smoothstep(.035,.39,s);
    float fan=looseEdge*(.12+.11*age)*smoothstep(-9.,-8.3,U.y);
    p.xz=mix(p.xz,position.xz,.78*smoothstep(.0,.61,looseEdge));
    p.x-=fan;
    p.z+=wing*.54*fan;
  }
  float roller=.253*(ripple.a-.5)+.197*(lobe.z-.5)+.126*(pulse.a-.5);
  float whitecap=smoothstep(.39,.82,.52*ripple.a+.48*lobe.b);
  roller*=1.-.27*(1.-smoothstep(-.08,.26,U.x))-.31*breaker.x;
  roller+=breaker.y*(.081*whitecap+.065*(pulse.b-.49));
  p.y+=mix(channelWaves(inlet.yzw,stage),roller*(1.-s),inlet.x);
  if(position.x> -15.&&position.y>10.2&&U.y< -2.7&&inlet.w>=0.){
    // The shallow stream through the south slots is clear on its
    // upstream side. Its streaks first separate below the rock.
    float quiet=smoothstep(2.7,3.99,-U.y)*smoothstep(.0,.51,inlet.x);
    float fall=smoothstep(.08,.63,s);
    p=mix(p,position,quiet*(.87-.39*fall)*(1.-.33*stage));
    if(U.y< -9.42&&s>0.&&stage<.5){
      // Thin braids peel off the sill progressively. Keep their roots
      // attached, then let the discharge ripple down the margins.
      float lift=smoothstep(.024,.38,s);
      float wake=.13*(pulse.a-.5)+.15*(lobe.g-.49)+.24*(ripple.b-.5);
      float jet=1.-smoothstep(-10.3,-10.09,U.y);
      float rim=jet*(1.-smoothstep(-.95,-.27,flow.x))*smoothstep(.196,.32,s)*(1.-smoothstep(.382,.46,s));
      lift*=1.-.91*rim;
      p.z+=lift*(wake*(.27+.48*jet)+wing*(.011+.031*jet));
      p.x+=lift*(.064*(lobe.b-.5)+.05*(ripple.a-.5));
    }
    if(U.y> -5.71&&U.y< -4.57&&s>0.&&stage<.5){
      float delay=U.x-seconds;
      vec4 plume=texture2D(waves,vec2(2.3*U.y,.56*delay)+.043*pulse.xy);
      float billow=.39*(plume.b-.46)+.51*(ripple.a-.49)+.59*(pulse.g-.42);
      float column=smoothstep(.08,.46,s);
      float tear=column*(.11+.45*smoothstep(-.54,.97,flow.x));
      p.z+=tear*(.53*billow+.34*(pulse.a-.5)+.26*(plume.r-.5));
      p.x+=tear*(.21*(plume.a-.51)+.23*(ripple.b-.5))-.079*column*billow;
      p.y+=.17*tear*(lobe.a-.39);
    }
  }
  if(position.x< -47.&&U.y>3.81&&U.y<4.98&&position.y>5.05){
    // Small waves on the crown stay close to the rock. Release the
    // full spray only after the narrow jet clears the projecting tip.
    float bank=smoothstep(3.81,4.08,U.y)*(1.-smoothstep(4.68,4.98,U.y));
    float support=smoothstep(5.05,5.39,position.y)*bank;
    p=mix(p,position,support*(.929-.37*smoothstep(.13,.76,s)));
  }
  if(position.x< -47.&&U.y>5.02&&U.y<6.56&&position.y>4.61){
    // The outer lanes of the fork meet a narrow, supported shelf.
    // Damp lateral flutter as they enter the roller at its edge.
    float touch=smoothstep(.48,.92,abs(flow.x))*smoothstep(.23,.84,s);
    p.xz=mix(p.xz,position.xz,.885*touch*smoothstep(4.61,4.87,position.y));
  }
  if(stage>1.&&position.y>18.64&&U.x<0.&&position.z< -3.16&&position.z> -10.95&&position.x<3.33&&position.x> -1.73){
    vec2 en=vec2(-position.x,position.z);
    float band=southPush(en)*smoothstep(.0,.129,inlet.x);
    if(band>.0){
      vec2 drift=southDrift(en);
      vec2 a,b;
      float w=advect(en,drift*.74,seconds/.74,a,b);
      vec4 boil=mix(texture2D(waves,a*vec2(.258,.371)),texture2D(waves,b*vec2(.258,.371)),w);
      float rim=southBreaker(en+.41*(boil.ba-.49));
      float foam=clamp(.68*boil.a+.73*boil.b-.22,.09,.92);
      float stepBack=1.-smoothstep(-1.81,-.88,en.x);
      float roll=.031+.114*foam+.164*rim+.151*stepBack+.072*foam*foam;
      float lift=max(.0,roll-.74*(p.y-position.y));
      p.y+=lift*band*smoothstep(.045,.53,-U.x);
    }
  }
  if(position.x> -15.&&uv.y< -9.43&&stage>.5){
    // The shallow return has a sheltered lip and a small overhang.
    // Keep crest noise out of both rock and the hanging turf.
    float turn=smoothstep(9.53,10.73,-uv.y)*(1.-smoothstep(.644,.81,s));
    p=mix(p,position,0.902*turn*smoothstep(-.244,.0,U.x));
  }
  if(position.x< -56.&&inlet.w>=0.&&uv.y<6.56&&stage<1.&&s>0.){
    float bench=1.-smoothstep(6.88,7.64,position.y+4.21*s*s);
    float flare=bench*smoothstep(.09,.48,s)*smoothstep(2.04,3.92,uv.y);
    vec2 flex=vec2(.19*(pulse.b-.49)+.31*surge,.16*(lobe.b-.49)+.36*(ripple.b-.51));
    float rear=1.-step(-.5,inlet.y);
    p.xz+=flare*(flex+rear*vec2(.23*(lobe.a-.53),.28*(ripple.a-.51)));
  }
  if(position.x< -55.&&inlet.w>=0.&&U.y>8.81&&s>0.){
    // The lee face rides the same release pulse as the surface. The
    // wing curls outwards only once the jet has cleared the sill.
    float peel=smoothstep(.15,.52,s);
    float rear=1.-step(-.5,inlet.y);
    vec2 fold=vec2(.33*(lobe.b-.5)+.23*(ripple.a-.47)-age*.23*surge,
                   .19*(ripple.b-.45)+.22*age*(pulse.b-.49));
    p.xz+=peel*rear*fold;
    vec4 curl=texture2D(waves,vec2(1.13*U.y,(U.x-seconds)*.74)+.043*ripple.xy);
    float roll=.48*(curl.b-.45)+.37*(curl.r-.45)+.21*(pulse.b-.52);
    p.x+=peel*(.21+.24*stage)*roll;
    float outer=smoothstep(.21,.52,abs(U.y-12.33));
    p.z+=peel*wing*((.119+.109*stage)*roll+(.054+.074*s)*outer+.29*s*s*(1.-outer));
  }
  if(position.x< -47.&&U.y>9.2&&U.y<9.45){
    // The first wet lane skims a tooth. Leave its lee side freely
    // exposed once the stream has dropped below the protrusion.
    float hold=(1.-smoothstep(9.28,9.45,U.y))*(1.-smoothstep(.4,.55,s));
    p.xz=mix(p.xz,position.xz,.65*hold);
  }
  if(position.x< -59.&&inlet.w>=0.&&inlet.w<1.5&&position.y<6.79&&uv.y<1.48&&stage<1.){
    float damp=(1.-smoothstep(-.43,1.48,U.y))*(1.-smoothstep(-.26,.018,U.x));
    p=mix(p,position,.82*damp);
  }
  if(inlet.w>1.5){
    // The first rapid stays on basalt. Each short landing makes a
    // standing roller, while the thinner water follows the wet ribs.
    float hold=.43+.31*breaker.x+.16*abs(flow.x);
    p=mix(p,position,hold);
    p.y+=breaker.y*(.038+.194*(pulse.a-.42)+.14*(ripple.b-.46));
    // The outer stream enters the receiving surface obliquely.
    // Keep the crest displacement below the available overlap.
    float settle=smoothstep(.795,.947,s)*smoothstep(2.41,3.59,-U.y);
    p=mix(p,position,.54*settle);
    // The two intermediate shelves break the low tongue into fingers.
    // Use station time for turbulence arriving at each step. The wave
    // stays put, the parcels do not. Leave the submerged overlap alone.
    if(stage>.5){
      float lane=smoothstep(-3.23,-2.26,U.y);
      float sweep=smoothstep(.021,.15,s)*(1.-smoothstep(.729,.883,s));
      float high=smoothstep(1.,1.87,stage);
      vec4 ride=texture2D(waves,vec2((U.x-seconds)*1.42,U.y*.736)+.063*lobe.rg);
      float surge=clamp(.51+.88*(ride.g-.43)+.52*(ride.b-.47)+.57*(pulse.b-.5),.08,.95);
      float force=breaker.y*(.77+.23*ride.a)*(1.-.53*breaker.x);
      float grip=1.-.81*lane*(1.-high);
      p.y+=sweep*grip*((.16+.081*high)*force+.069*high)*surge;
    }
    // The stone on the inside of the second turn runs nearly parallel
    // to the film. A pulse moving it sideways can hit the rock even
    // when both release and touchdown are clear. Keep this part close
    // to its streamlines at all three discharges.
    float narrow=smoothstep(-2.53,-1.94,U.y)*(1.-smoothstep(-1.58,-1.29,U.y));
    float elbow=narrow*smoothstep(.328,.435,s)*(1.-smoothstep(.528,.686,s));
    p.xz=mix(p.xz,position.xz,.91*elbow);
    p.y=mix(p.y,position.y,.78*elbow);
  }
  // Thin films stay close to the solid surface behind them.
  p=mix(p,position,clamp(-inlet.w,0.,1.));
  if(inlet.w<-.11&&inlet.w>-.18){
    float peel=smoothstep(.15,.83,s);
    p=mix(position,p,.052+.59*peel);
  }
  if(inlet.w<-.2&&inlet.w>-.4){
    float shake=.058+.127*smoothstep(.17,.74,flow.y);
    p=mix(position,p,shake);
    // A tall joint borders the thin northern groove. Restrict the
    // cross-stream flutter before the film reaches that steep face.
    p.z=mix(position.z,p.z,.41-.25*smoothstep(.72,.96,abs(flow.x)));
  }
  if(inlet.w<-.4&&inlet.w>-.9){
    // Velocity fluctuations are correlated across the whole notch. Let
    // them narrow and bend the jet between the fixed rim and rock contact.
    float free=smoothstep(.03,.29,s)*(1.-smoothstep(.74,1.,s));
    float jet=texture2D(waves,vec2((U.x-seconds)*.49,.34)).a;
    float fan=.18*(jet-.56)+.13*(pulse.a-.47)+.084*(lobe.b-.5);
    p.z+=free*(flow.x*fan+.16*(pulse.b-.5));
    p.x+=free*(.31*fan+.11*(jet-.48));
    float spread=smoothstep(.942,1.,s);
    p.x-=spread*(.071*flow.x+.154*(ripple.a-.4));
    p.z+=spread*(.137*flow.x+.087*(pulse.b-.5));
  }
  if(inlet.w< -1.3){
    // Cap the crests to keep the skin on the basalt shoulder. The
    // largest surveyed separation before ripple displacement is 41.73 mm.
    float skim=.021*(ripple.a-.38)+.009*(pulse.b-.5);
    p.y+=skim/(1.+255.*max(.0,skim));
  }else if(inlet.w< -1.26){
    p.y+=.043*(ripple.a-.51)+.026*(lobe.b-.49)+.041*inlet.y*(pulse.b-.43);
    float slide=smoothstep(53.55,54.04,-p.x)*(1.-smoothstep(56.42,57.53,-p.x));
    p.xz+=.048*(pulse.ba-.5)+slide*.069*(lobe.ba-.48)*flow.x;
  }else if(inlet.w< -1.){
    p.y+=.112*(ripple.a-.34)*(1.-s)+.059*(lobe.b-.5)*(1.-.81*s);
    p.xz+=.092*(pulse.ba-.5)*sin(3.14159*s);
  }else if(inlet.w<-.9){
    float discharge=texture2D(waves,vec2((U.x-seconds)*.49,inlet.y*.34)).a;
    float split=(.61*discharge+.55*ripple.a-.58);
    float side=inlet.z*(split*flow.x+1.39*(lobe.b-.5))*smoothstep(.02,.33,s);
    p.z+=side;
    p.x+=side*(.61-.29*inlet.y)+.57*inlet.z*(pulse.b-.5);
    p.y+=.039*(ripple.a-.49);
    // The south film skims a second ridge before clearing the face.
    // Let its parcels flutter only after they pass the overhang.
    if(stage==1.&&inlet.y>2.5)p=mix(position,p,.037+.74*smoothstep(.49,.71,s));
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`

// Shared by the falling fringe and the smaller clumps peeling from it.
// The release time stays fixed along a parcel, phase runs lip to pool.
export const tongueClock=`
vec2 tongueUV(vec2 release,float phase){
  return release*vec2(39.1,4.1)+vec2(.0,11.4*phase);
}
`
export const jetFragment=shared+'\n#define OUTLET\n'+channelColor+tongueClock+`
varying vec2 crest;
varying vec4 feed;
varying vec3 volume;
uniform bool fringePass;
uniform float stage;
${southRoll}
${crownWater}
void main(){
  vec3 ray=p-cameraPosition;
  float dist=length(ray);ray/=dist;
  float time=seconds,age=clamp(volume.y,0.,1.);
  float edge=pow(abs(volume.x),3.6);
  float core=volume.z;
  float close=1.-smoothstep(47.,137.,dist);
  float neck=smoothstep(.1,.75,age);
  float across=U.y;
  // Foam drifts across the outer arm while the measured faces and
  // touchdown remain fixed. Attenuate only in the two thin edges.
  float coreLane=smoothstep(-5.64,-5.34,U.y)*(1.-smoothstep(-4.94,-4.62,U.y));
  float veilArm=coreLane*(1.-smoothstep(.0,.5,stage))*smoothstep(-9.,-4.,p.x);
  float travel=age-.48;
  float slip=.036*(smoothstep(.37,.677,age)-.5)-.018*smoothstep(.669,1.03,age);
  time-=veilArm*smoothstep(.06,.33,age)*slip;
  float drift=(0.81*travel*(1.-1.4*travel)+.029*smoothstep(.537,.612,age))*smoothstep(.02,.32,age)*veilArm;
  across-=drift;
  // Surface motion on the pair of low clasts follows the same fan.
  if(feed.w< -1.3&&stage<.5){
    across-=1.06*(U.x-.88);
    time+=.34*(U.x-.88);
  }
  if(p.x< -55.&&U.y>8.76&&stage<1.){
    // Fine foam drifts laterally on the exposed face after release.
    // The mapped edge and the surveyed foot stay in the same place.
    across-=1.54*age*(1.-.45*age)+.103*(1.-exp(-age/.15));
  }
  vec2 q=vec2(U.x-time,across);
  // Successive scales are resolved in material coordinates. Features
  // stretch vertically as water accelerates. The stems are tied to the lip.
  vec4 root=texture2D(waves,vec2(across*.39,U.x*.26-time*.072));
  vec4 billow=texture2D(waves,q*vec2(1.274,.316)+.032*root.ba);
  across+=.073*(root.z-.5)+(.08+.27*age)*(billow.b-.5);
  float stem=noise(vec2(across*4.19+.42*root.a,U.x*.74-time*.41));
  float canal=noise(vec2(across*1.77,U.x*1.93-time*.62));
  q.y=across+.136*age*(stem-.5);
  vec4 strand=texture2D(waves,q*vec2(1.74,1.03)+.09*billow.ba);
  vec4 droplets=texture2D(waves,q*vec2(4.3,2.69)+.024*strand.ba);
  vec4 beads=texture2D(waves,q*vec2(11.15,5.17)+.085*strand.xy);
  float spray=(strand.a-.5)*.86+(droplets.z-.5)*.81+(beads.y-.5)*.56;
  float stream=.64*(canal-.5)+.59*(stem-.5)+.51*(root.a-.5);
  float airiness=(.69+.56*neck)*spray+.72*(billow.a-.5);
  // The contiguous, heavy upper sheet first develops clear streaks.
  // Holes open later as the falling surface stretches and aerates.
  float stretch=smoothstep(.42,.91,age);
  float thickness=.89*core+.33*stream+(.21+.22*stretch)*airiness-(.15+.19*stretch)*edge;
  float holes=.163+.169*stretch+.57*edge-.17*stream+.116*(root.b-.49);
  float coverage=smoothstep(-.092,.137,thickness-holes*(.42+.58*close));
  float back=1.-step(-.5,feed.y);
  float primary=(1.-smoothstep(12.,19.,-p.x))*step(-.4,feed.w);
  coverage=mix(coverage,1.,primary*(1.-smoothstep(.37,.78,edge))*.47);
  // The last filaments aerate and shed at different distances.
  // Erode the folded outer rim before it becomes a solid scallop.
  float rim=abs(volume.x)+.064*(strand.b-.5)+.119*(billow.a-.5);
  float wear=smoothstep(.12,.77,age)*primary;
  coverage*=1.-wear*smoothstep(.81,1.01,rim)*(.77-.19*spray);
  coverage*=1.-back*smoothstep(.18,.74,edge+.12*spray);
  coverage=mix(1.,coverage,smoothstep(-.12,.17,U.x));
  // Veins of clear water, darker channels near the crest, aeration below.
  float shade=.17*(billow.z-.5)+.16*(root.z-.5)+.11*(stem-.5);
  float cloud=smoothstep(.08,.815,core*.39+stream*.77+shade-.075+age*.31+.56*airiness);
  float split=1.-smoothstep(.0,.25,abs((root.a-.45)*.72+stem-.45));
  float fibre=1.-smoothstep(.018,.171,abs(strand.b-.45+.19*(droplets.r-.5)));
  float veil=smoothstep(.45,.95,.33*fibre+droplets.a*.56+.54*beads.b+.21*beads.r);
  vec2 sprayUV=q*vec2(155.,32.4)+.37*strand.xy;
  float detail=1.-smoothstep(1.16,3.47,max(fwidth(sprayUV.x),fwidth(sprayUV.y)));
  float grains=.59*noise(sprayUV)+.41*noise(sprayUV+vec2(.86,0.));
  float tendril=noise(vec2(across*9.86+.72*strand.a,U.x*1.87-time*.75));
  float density=clamp(.67*cloud+.14*split+.203*veil+.146*fibre+.036*root.a+.05*age
      +.37*(tendril-.5)+.49*detail*(grains-.5),0.,1.);
  float rumple=.717+.27*spray+.186*billow.a+.124*strand.a+.23*shade+.25*detail*(grains-.47);
  // Stretch parcels into vertical cords as gravity accelerates
  // the sheet. The fine striations and coarser clear seams use
  // one material clock from the brink to the landing.
  if(primary>.001){
    vec2 track=vec2(across*1.57+.048*strand.a+.041*root.b,(U.x-time)*.28);
    vec4 cords=texture2D(waves,track);
    float stripe=cords.b-.47+.36*(cords.a-.56);
    float fall=smoothstep(.07,.44,age);
    float wetStreak=smoothstep(.39,.81,root.b*.33+cords.a*.43+billow.a*.42);
    float clear=(1.-smoothstep(.4,1.,age))*(.41+.59*wetStreak);
    // An intermittent veil crosses the exposed central rock. Broad
    // sheets have much more air in their core. In both cases foam
    // stretches as the parcels gather speed and the sheet gets thinner.
    float narrow=1.-smoothstep(.6,.79,core);
    float veilFlow=smoothstep(.051,.36,age);
    float drop=U.x-time;
    float strandX=U.y+.065*(cords.b-.5)+(.023+.078*age)*(strand.r-.5);
    float fingers=noise(vec2(24.46*strandX+.38*billow.g,1.93*drop));
    float filaments=noise(vec2(49.6*strandX,8.75*drop+.46*root.b));
    float ribbons=(.61*cords.b+.52*cords.a+.36*fingers+.21*filaments)-.85;
    float bubbles=.67*strand.a+.61*droplets.a+.51*filaments+.26*beads.g;
    float wisps=smoothstep(.68,1.39,bubbles+.41*ribbons-.26*edge);
    float gaps=smoothstep(.19,.56,core+.24*ribbons-.12*stretch-.096*neck);
    float clarity=clamp(.34*clear-.34*ribbons+.29*narrow,0.,1.);
    float filmy=(.62+.38*gaps)*(.77+.24*wisps+.34*ribbons);
    float rimFade=1.-smoothstep(.53,.99,rim+.083*(fingers-.54)+.17*(strand.a-.46));
    float wet=clamp(.56*filmy+.29*wisps+.28*rimFade-.25*clarity,0.,1.);
    float cover=mix(1.,wet,.16+.59*narrow+.14*stretch);
    coverage*=mix(1.,cover*mix(.63+.36*wisps,1.,rimFade),veilFlow);
    coverage*=1.-narrow*veilFlow*(1.-gaps)*.74;
    density=clamp(density+fall*(.21*stripe+.31*ribbons+.14*wisps+.041-.41*clarity),.0,1.);
    rumple+=fall*(.21*stripe+.12*(cords.g-.51)+.24*ribbons+.087*wisps-.067*narrow);
    // The southern shoulder and the outermost fingers break up early.
    // Their fastest droplets leave gaps through which the wall is visible.
    float smallArm=1.-smoothstep(-8.9,-8.32,U.y);
    float mantle=clamp(.24+.36*smallArm+.51*narrow+.37*edge,0.,1.);
    float threadID=U.y*11.8+.66*root.b+(.51+1.46*age)*(strand.b-.5);
    float channel=noise(vec2(threadID,drop*2.37));
    float entrained=noise(vec2(5.7*threadID+.49*beads.a,drop*27.91));
    float parcel=.41*channel+.19*filaments+.41*entrained+.17*spray;
    float release=smoothstep(.21,.51,parcel+.12*(root.b-.49)-.11*edge);
    float thin=clamp(mantle+.61*rim-.31+stretch*.16,.0,1.);
    coverage*=mix(1.,release,thin*smoothstep(.023,.44,age)*.88);
    // Narrow packets share a launch time. During their fall each
    // stretches for about a sixth of a second and sheds smaller drops.
    float tongue=smoothstep(.39,.76,abs(volume.x))*fall*(1.-narrow)*(1.-.74*smallArm);
    vec2 cluster=tongueUV(vec2(drop,U.y),age);
    float burst=noise(cluster+.52*(strand.ba-.5)+.57*(droplets.br-.5));
    float pinch=.34*spray+.26*(entrained-.5)+.23*(filaments-.5);
    float scatter=.66*burst+.09*channel+.18*strand.b+.07*billow.a+.13*fingers+pinch;
    float fringe=smoothstep(.415,.7,scatter+.94*(.71-rim));
    float sprayEdge=abs(volume.x)+.094*(entrained-.5);
    coverage=mix(coverage,fringe*(1.-smoothstep(.81,1.,sprayEdge)),tongue);
    density=clamp(density+fall*(.21*(channel-.53)+.46*(parcel-.49)-.097*smallArm),0.,1.);
    rumple+=fall*(.15*(channel-.51)+.38*(entrained-.47)+.36*(parcel-.46)-.078*thin);
  }
  // On the lower bench the shallow western curtain carries less
  // entrained air. Cords of clearer water separate the falling tongues.
  if(p.x< -47.){
    float fall=smoothstep(.01,.22,age);
    float thin=1.-step(-.2,feed.w);
    float western=smoothstep(59.1,61.5,-p.x)*(1.-smoothstep(.3,1.87,U.y));
    float mainJet=smoothstep(8.81,9.34,across);
    float bench=(1.-smoothstep(5.93,7.22,p.y))*(1.-smoothstep(5.62,6.47,U.y));
    float small=1.-smoothstep(.43,.84,core);
    vec2 track=vec2(across*2.43+.081*strand.a+.07*root.b,(U.x-time)*.27);
    vec4 strands=texture2D(waves,track);
    float light=.84*(strands.a-.49)+.54*(strands.b-.5);
    float open=smoothstep(.1,.63,.27+light+.47*(root.z-.43)+.22*spray);
    float skirt=.27*smoothstep(.16,.61,rim)+.15*mainJet;
    float channel=smoothstep(.27,.61,.56*small+.27*(strand.a-.4))*mainJet*(1.-stretch);
    float seams=.54*small+.27*western+.36*thin;
    float dark=smoothstep(.27,.76,.37*billow.a+.28*strand.a+.49*root.b);
    float ribbon=(.33*western+.24*mainJet+.19*bench)*(.91-dark);
    float white=.37*smoothstep(.6,.91,.62*spray+.38*fibre)*detail;
    density=clamp(density+fall*(white-ribbon),0.,1.);
    rumple+=fall*(white-.39*ribbon+.38*skirt*(grains-.46));
    float intact=1.-smoothstep(.58+.13*mainJet,.98+.042*mainJet,rim);
    coverage=mix(coverage,1.,fall*(1.-thin)*(.36+.29*western+.21*mainJet)*intact);
    coverage*=1.-fall*clamp(seams,0.,1.)*(1.-open);
    density=clamp(density+fall*(.32*light+.027-.11*western-.28*thin-.33*channel),0.,1.);
    rumple+=fall*(.25*light+.39*detail*(grains-.46)-.11*thin-.23*channel);
    // The long north drop traps air much earlier than the two shorter
    // falls. Keep the slot behind the tooth and erode the edges into
    // packets of mist instead of a continuous bright outline.
    float froth=fall*mainJet*smoothstep(.37,.82,core+.41*stretch);
    density=mix(density,.86+.15*light,.28*froth);
    rumple+=froth*(.058+.13*spray);
    // The individual strands open out as they fall. Advect the fine
    // breakup with the accelerating parcels, never with screen position.
    vec2 grainUV=vec2(q.y*23.6,(U.x-time)*88.4)+1.37*strand.ab+.92*billow.zw;
    float plume=.67*(noise(grainUV)-.5)+.33*(noise(grainUV*1.94+.66*beads.ba)-.5);
    float flake=.31*(strand.b-.47)+.31*(droplets.b-.48)+.27*(beads.b-.51)+.82*plume;
    float low=1.-smoothstep(.0,.86,stage);
    // The sheltered western rim has much less air. Between its narrow
    // threads the rock is visible through nearly still water. The thin
    // curtain changes continuously as it collects the middle branch.
    float sparse=low*bench*(1.-smoothstep(1.68,3.68,U.y));
    float thread=.21*strand.r+.32*noise(vec2(10.87*across,1.09*q.x)+.42*root.xy)+.21*beads.a+.26*stem;
    float mesh=smoothstep(.4,.71,thread+.44*flake+.12*spray-.096*age);
    coverage*=1.-sparse*fall*(.93-.84*mesh);
    density=clamp(density-.21*sparse*fall,0.,1.);
    float wear=smoothstep(.66,1.09,rim+.37*flake);
    coverage*=1.-fall*wear*(.29+.46*mainJet-.42*spray);
    float seam=fall*mainJet*stretch*(1.-smoothstep(.42,.77,rim));
    coverage=mix(coverage,1.,.58*seam);
    float sideStream=(1.-smoothstep(.43,.61,core))*(1.-smoothstep(.34,.48,abs(U.y-.72)));
    coverage*=1.-fall*sideStream*(.41+.23*edge-.31*flake);
    // The exposed sill disintegrates into short, irregular rivulets
    // instead of leaving a straight white shelf above the second fall.
    float roll=(1.-smoothstep(5.71,6.43,p.y))*(1.-smoothstep(.02,.33,age));
    coverage*=1.-roll*smoothstep(.69,.98,volume.x+.15*flake)*(.74-.28*spray);
    density=clamp(density+.23*seam*small+fall*(.41*flake-.061*western*bench-.22*sideStream),.0,1.);
    rumple+=fall*(.49*plume+.166*flake);
    if(mainJet>.5){
      // Bursts of aerated water are bound to their time of release,
      // while neighbouring folds stay partly transparent. The two
      // scales diverge towards the foot as the stream stretches.
      float release=U.x-time;
      float u=U.y+.061*(billow.a-.51)+(.034+.19*age)*(strand.b-.53);
      float fold=noise(vec2(5.73*u+.32*root.b,1.51*release+.24*billow.r));
      float line=noise(vec2(19.48*u+.42*fold,4.75*release+.28*strand.a));
      float mist=noise(vec2(47.7*u+.87*strand.g,28.6*release+.74*beads.a));
      float packet=.43*fold+.32*line+.25*mist+.24*spray+.58*flake+.19*light;
      float sprayFront=smoothstep(.08,.54,age);
      float fracture=smoothstep(.26,.79,packet);
      float dark=1.-smoothstep(.04,.39,packet);
      float edgeWear=smoothstep(.66,1.06,rim+.32*(line-.45)+.31*flake);
      float fringe=.48+.52*(1.-smoothstep(.08,.72,stage));
      float sparse=smoothstep(.06,.52,age)*fringe;
      float life=smoothstep(.19,.74,age);
      float skin=clamp(.49*dark+.26*(1.-fracture)+.64*edgeWear+.079*back,.0,.97);
      coverage*=1.-sparse*skin*(1.-.46*life*fracture);
      density=mix(density,.39+.61*fracture+.13*life,.69*sprayFront);
      rumple+=sprayFront*(.56*plume+.33*(mist-.46)+.31*(fracture-.46));
      // The notch in the north lip (N 11.83) separates two channels.
      // Their inner faces trap less air. Close the gap gradually as
      // they fan out, and flood it at the high stage. Use the same
      // release clock as the ballistic spray on either side.
      float regular=smoothstep(.12,.91,stage)*(1.-smoothstep(1.,2.,stage));
      float cleft=u-11.83+.057*(line-.5)+.15*age*(fold-.51);
      float cut=exp(-sq(cleft/(.134+.121*age)));
      float clear=regular*cut*(1.-smoothstep(.43,.86,age))*smoothstep(.0,.086,age);
      float burst=smoothstep(.24,.73,packet+.19*(mist-.45));
      density*=1.-clear*(.98-.45*burst);
      coverage*=1.-clear*(.99-.54*burst);
      rumple*=1.-clear*(.84-.38*burst);
      float groove=exp(-sq((u-10.88+.14*(root.b-.5))/(.19+.109*age)));
      float wash=regular*sprayFront*(1.-smoothstep(.73,.99,age));
      density*=1.-.71*wash*groove*(1.-burst);
      rumple*=1.+wash*(.079+.079*burst-.32*groove*(1.-burst));
      // Spray opens laterally near the foot. Thin spots on the
      // wear side reveal the rock between short packets of water.
      float fringeWear=smoothstep(.46,.95,rim+.41*flake+.15*(fold-.5));
      float wear=regular*sprayFront*fringeWear*(1.-.93*burst);
      coverage*=1.-.72*wear;
      density*=1.-.37*wear;
      // The deeper sheet has a translucent, green core. A splash tears
      // the margins and ventilates the folds before the denser centre.
      float spate=smoothstep(1.,2.,stage)*smoothstep(-.12,.19,age);
      float fresh=spate*(1.-.49*life)*(.89-.53*burst+.24*fold);
      density*=1.-.46*fresh-.17*spate*life;
      rumple*=1.-spate*(.104+.208*life);
      coverage*=1.-spate*(.2+.39*fringeWear)*(1.-.82*burst);
    }
    if(U.y<6.56){
      // Patches of air stretch into streaks. Gaps open between them as
      // they accelerate away from the ledge. Keep material coordinates
      // throughout the fall, including the clear water on the far side.
      float release=U.x-time;
      float u=U.y+.061*(root.b-.5)+(.046+.13*age)*(strand.b-.5);
      float slips=noise(vec2(12.31*u+billow.r*.63,1.47*release));
      float hairs=noise(vec2(38.85*u+slips*.51,5.63*release+.41*billow.a));
      float drops=noise(vec2(67.21*u+.69*strand.g,31.9*release+.49*beads.a));
      float rope=.38*slips+.34*hairs+.28*drops+.31*flake;
      float thinArm=1.-smoothstep(.41,.76,core);
      float cleft=(1.-smoothstep(.3,.47,abs(U.y-.72)))*(1.-smoothstep(.25,.42,core));
      float aerated=smoothstep(.13,.68,rope+.16*spray-.14*edge);
      float fray=clamp(.17+.42*thinArm+.48*edge+.23*western+.22*stretch,.0,1.);
      float islet=smoothstep(.38,.74,rope+.25*spray+.21*(strand.r-.51));
      coverage*=mix(1.,aerated,fall*fray);
      coverage*=mix(1.,islet*.46,cleft*smoothstep(-.21,.19,U.x));
      // The broad fork breaks over the northern end of the sill. Its
      // white lip opens into a fan, thinning into drops at the rim.
      float wash=bench*smoothstep(.83,2.91,U.y)*(1.-smoothstep(.49,1.02,age))*(1.-sparse);
      float fan=wash*smoothstep(1.62,3.16,U.y)*(1.-smoothstep(.84,1.12,rim+.24*flake));
      coverage=mix(coverage,1.,.69*fan);
      density=clamp(density+fall*(.69*(rope-.45)+.45*(drops-.46)-.11*western)+.13*wash+.12*fan,0.,1.);
      rumple+=fall*(.57*(rope-.51)+.54*(drops-.47)+.23*(hairs-.51))+.09*wash;
      float lower=low*bench*smoothstep(2.64,3.54,U.y);
      coverage=mix(coverage,1.,.42*lower*smoothstep(.19,.62,rope));
      density=mix(density,.84+.36*flake,.33*lower);
      // Narrow, persistent grooves in the west rim wet the same
      // strips of rock on every pulse. The threads thin and tear as
      // they accelerate. Keep the gaps dark all the way to the pool.
      float veil=low*bench*(1.-smoothstep(1.44,2.85,U.y))*smoothstep(-.21,.049,U.x);
      float line=u+.037*(root.a-.47)+.069*(slips-.5);
      float cord=.61*noise(vec2(9.43*line,.42*release))+.39*noise(vec2(17.91*line,.81*release));
      // A few deep grooves in the sill feed persistent runnels.
      // Thin spray between them separates into grains before impact.
      float cuts=exp(-sq((line-.147)/.083))+.69*exp(-sq((line-1.19)/.062));
      float water=.43*rope+.27*cord+.21*hairs+.09*stem;
      float packet=smoothstep(.35,.78,water+.219*cuts-.071*age);
      float filaments=packet*(.14+.81*smoothstep(.39,.74,cord)+.43*cuts);
      float peak=.61+.39*smoothstep(-.19,.58,U.y)*(1.-smoothstep(1.47,2.13,U.y));
      float whorl=1.-smoothstep(.29,.85,age);
      coverage=max(coverage,veil*filaments*peak*(.67+.33*whorl));
      density=mix(density,.35+.43*cord+.22*flake,veil*smoothstep(.067,.59,filaments));
      float cleave=lower*smoothstep(.09,.51,age)*(1.-smoothstep(.82,1.,age));
      float windows=1.-smoothstep(.21,.53,.52*slips+.34*rope+.14*hairs+.11*flake);
      coverage*=1.-.73*cleave*windows;
      density*=1.-.48*cleave*windows;
    }
  }
  float wet=.61+.14*(1.-age)+.19*root.a;
  vec3 foam=surface(vec3(.751,.786,.81),vec3(0.,1.,0.),wet);
  vec3 tint=mix(vec3(.032,.068,.061),vec3(.145,.177,.192),age);
  vec3 clearWater=surface(tint,vec3(0.,1.,0.),.52);
  foam+=lightMix.z*vec3(.018,.03,.044);
  vec3 col=mix(clearWater,foam,density)*max(.24,rumple);
  if(stage>1.5&&p.x< -47.&&U.y>8.85){
    float path=smoothstep(8.85,9.77,U.y)*smoothstep(-.05,.36,age);
    col*=mix(vec3(1.),vec3(.944,1.,.856),path);
  }
  col+=foam*(.047*neck+.24*max(.0,beads.b-.72)+.29*detail*max(.0,grains-.78));
  col*=1.-.23*back;
  if(U.x<.52){
    // Before the fall, the upstream face of a standing wave reflects
    // the sky. Broken caps form on its shallow shoulders and in its wake.
    vec3 slope=normalize(N);
    if(slope.y<.0)slope=-slope;
    vec2 ripples=(U-vec2(time,0.))*vec2(19.3,5.63);
    vec4 froth=texture2D(waves,ripples+.048*strand.ba);
    vec2 capillary=.69*(strand.rg-.5)+.38*(droplets.rg-.5)+.32*(froth.rg-.5);
    vec3 waterN=normalize(vec3(capillary.x,.42,capillary.y)+.85*slope);
    float glint=pow(max(.0,1.-abs(dot(ray,waterN))),3.5);
    vec3 sky=mist(reflect(ray,waterN));
    vec3 glass=mix(.73*clearWater,sky,.018+.37*glint)*(.84+.24*root.a+.23*(strand.b-.5));
    float pressure=crest.x,boil=crest.y;
    float energy=.37*billow.a+.26*strand.a+.21*root.b+.12*canal+.087*spray;
    energy+=.183*boil-.24*pressure+.12*edge+.17*(froth.b-.51);
    energy+=primary*(.25*boil-.178-.08*edge);
    float lift=smoothstep(.47,.76,energy);
    float curl=1.-smoothstep(.013,.063+.37*fwidth(energy),abs(energy-.62+.113*(strand.b-.5)));
    float flecks=smoothstep(.51,.86,.56*froth.a+.29*beads.a+.36*droplets.g+.22*(grains-.61));
    float broken=.28*curl*veil+.11*fibre*veil+.76*lift+.13*lift*spray;
    float cap=clamp(.016+.8*broken+.43*boil*flecks+.14*flecks,.0,1.);
    // Over the broad lower sill air is entrained in a few fast seams
    // behind the basalt teeth, leaving clear water between them.
    float sill=smoothstep(43.,55.,-p.x)*(1.-smoothstep(-.38,.18,U.x));
    cap*=1.-sill*(.42-.22*boil-.17*flecks);
    float ridge=smoothstep(.31,.83,boil)*smoothstep(.37,.66,energy+.13*froth.a);
    float basin=smoothstep(55.,59.,-p.x)*(1.-smoothstep(6.43,8.17,p.y));
    float meeting=basin*smoothstep(1.39,3.21,U.y)*smoothstep(.43,.96,boil+.41*(strand.b-.5));
    cap=mix(cap,1.,min(1.,basin*ridge*(.38+.27*flecks)+.72*meeting));
    float lip=smoothstep(54.,57.,-p.x)*smoothstep(8.87,9.45,U.y)*smoothstep(-.13,.22,U.x);
    cap=mix(cap,1.,lip*(.19+.33*froth.a)*smoothstep(.33,.84,core));
    cap*=1.-primary*(.19-.23*boil+.11*pressure);
    cap=mix(cap,1.,primary*ridge*(.32+.27*flecks));
    float ribbon=primary*smoothstep(2.87,4.26,-U.y)*smoothstep(.0,.46,feed.x);
    float depth=smoothstep(.51,.89,.63*boil+.21*strand.r+.54*froth.r);
    cap*=1.-ribbon*(1.-.71*depth-.34*stage)*.86;
    float tongue=smoothstep(-6.4,-4.62,U.y)*(1.-smoothstep(-3.79,-3.28,U.y));
    float comb=smoothstep(.54,.89,.49*flecks+.48*strand.b+.38*strand.r+.37*depth);
    float roll=1.-smoothstep(.069,.244,abs(U.x+.024+.083*(billow.a-.42)));
    glass=mix(glass,glass*vec3(.64,.79,.86)+sky*(.015+.13*comb),ribbon);
    cap=mix(cap,min(1.,cap+(.073+.31*tongue)*comb+roll*(.12+.33*tongue)),ribbon);
    // Broken rows of blocks across the lower approach redirect the
    // strongest plumes away from the centre of each stream.
    float run=smoothstep(48.,53.,-p.x)*smoothstep(7.64,8.79,p.y)
      *(1.-smoothstep(-.18,.16,U.x));
    if(run>.0){
      vec2 q=vec2(-p.x,p.z);
      vec2 front=q+vec2(-2.46*time,-.33*time)+.17*strand.ba;
      vec4 chipped=texture2D(waves,front*vec2(.89,1.23));
      vec2 offset=.41*(chipped.ba-.5)+.21*(billow.ba-.5);
      float rush=runFoam(q+offset);
      float pool=smoothstep(.06,.81,rush*(.69+.31*stage));
      float foamLine=smoothstep(.38,.79,.69*chipped.b+.34*billow.b+.31*flecks+.17*curl);
      float aerate=pool*(.31+.41*foamLine+.36*cap+.31*boil);
      cap=mix(cap,min(1.,cap*(.079+.13*boil+.11*flecks)+aerate),run);
      glass=mix(glass,glass*vec3(.83,.76,.66)+.013*sky*foamLine,run);
    }
    float light=rumple*(.94+.24*(froth.b-.5)+.33*(froth.a-.46));
    light*=1.+.11*primary*ridge+.17*meeting;
    vec3 incoming=mix(glass,foam*max(.37,light),cap);
    if(primary>.5&&feed.w>=.0&&p.y>17.6&&U.x<.268){
      vec3 current=crownWater(ray,foam,crest,U.x,core);
      incoming=mix(incoming,current,1.-smoothstep(-.083,.261,U.x));
    }
    col=mix(incoming,col,smoothstep(-.04,.52,U.x));
  }
  if(p.x< -56.&&feed.w>=0.){
    float low=1.-smoothstep(.0,.97,stage);
    float shelf=(1.-smoothstep(1.58,3.37,U.y))*(1.-smoothstep(5.82,6.35,p.y));
    float north=smoothstep(9.1,10.47,U.y);
    float lip=smoothstep(-.47,-.171,U.x)*(1.-smoothstep(.029,.23,U.x));
    col*=1.-low*lip*(.87*shelf+.84*north);
    if(north>.0&&U.x<.26){
      // Strands turn onto the ledge at a shallow angle. Their glassy
      // stretches catch alternating bands of dark wall and bright sky.
      vec2 ripple=vec2(-p.x-2.66*time,p.z-.23*time);
      vec4 fold=texture2D(waves,ripple*vec2(.34,.94)+.27*root.ba);
      vec4 stria=texture2D(waves,ripple*vec2(.57,2.23)+.21*fold.ba);
      float wave=smoothstep(.41,.82,.71*fold.a+.39*stria.b+.41*spray);
      float head=smoothstep(56.47,57.73,-p.x)*(1.-smoothstep(-.13,.18,U.x))*north;
      vec3 dusk=clearWater*(.76+.67*fold.b+.79*stria.a);
      vec3 white=foam*(.43+.82*stria.b+.37*wave);
      float rim=1.-smoothstep(.12,.72,abs(normalize(N).y));
      float edge=wave*(.21+.52*stria.a)+.14*spray;
      vec3 roll=mix(dusk,white,.041+.36*wave);
      roll=mix(roll,mix(dusk*.71,white,smoothstep(.26,.73,edge)),rim);
      col=mix(col,roll,head*(.67+.26*rim));
    }
    if(U.y<6.56&&feed.w<1.5){
      // Both releases occupy the same lanes. Add the fall back onto
      // the current height to separate the two arms from the low shelf.
      bool onShelf=p.y+4.21*age*age<7.26;
      if(onShelf&&age==0.&&U.y< -1.21){
        float edge=smoothstep(2.362,2.586,-p.z+.075*(strand.a-.49));
        col*=1.-.77*edge;
        coverage*=1.-edge;
      }
      float release=U.x-time;
      float lane=U.y+.086*(billow.b-.49)+(.043+.094*age)*(strand.g-.5);
      float stem=noise(vec2(lane*6.5,1.71*release));
      float slip=noise(vec2(19.4*lane+.53*stem,5.2*release));
      float tear=noise(vec2(41.1*lane+.91*slip,20.7*release+.77*strand.r));
      float body=.46*stem+.33*slip+.21*tear+.22*(grains-.49)+.24*spray;
      float fall=smoothstep(-.127,.34,U.x);
      float wetRim=1.-smoothstep(.35,.68,age);
      float line=smoothstep(.41,.77,body+.14*(slip-.47)+.057*wetRim);
      float folds=smoothstep(.36,.8,body+.41*(slip-.49));
      if(onShelf&&stage<1.){
        // A thin shower skims the stone and breaks into separate cords.
        float veil=(1.-smoothstep(.843,1.58,lane))*fall;
        float edge=smoothstep(-.27,-.03,U.y);
        coverage=mix(coverage,(.034+.91*line)*(.46+.57*wetRim)*edge,veil);
        col=mix(col,foam*(.23+.86*line+.42*(tear-.5)),veil*(.5+.36*wetRim));
        coverage*=1.-.94*smoothstep(-.29,-.089,U.x)*(1.-smoothstep(-.36,.036,U.y));
        float head=(1.-smoothstep(2.13,3.67,U.y))*(1.-smoothstep(-.03,.18,U.x));
        col=mix(col,mix(clearWater*.68,foam,.014+.24*line),head*(.72-.21*line));
        // The dark crease between the two impacts closes with depth.
        float bowl=smoothstep(1.55,2.36,U.y)*(1.-smoothstep(3.52,4.16,U.y))*(1.-smoothstep(.11,.63,age));
        col=mix(col,mix(clearWater*.68,foam,.033+.31*line),.91*bowl);
        float bend=3.71-1.97*age;
        float trench=smoothstep(.92,1.49,lane)*(1.-smoothstep(bend,bend+.61,lane))*smoothstep(-.31,.139,U.x);
        coverage*=1.-trench*(.79-.31*folds);
        float braid=smoothstep(.13,.4,age)*(1.-smoothstep(.44,.82,age));
        float arc=trench*braid*smoothstep(1.51,2.33,U.y);
        coverage=mix(coverage,.31+.55*folds,.65*arc);
        col=mix(col,clearWater*1.19+foam*(.023+.28*folds),trench*(.67-.19*folds));
        // A tongue of fast water enters the pool beside the wider fan.
        float ridge=exp(-sq((lane-3.38-.11*age)/.33));
        float run=fall*ridge*smoothstep(.22,.62,age)*smoothstep(.36,.68,body+.21);
        coverage=mix(coverage,1.,run*.83);
        col=mix(col,foam*(.79+.68*tear),run);
        float jet=fall*smoothstep(3.21,3.72,U.y);
        float lobe=jet*smoothstep(.39,.81,age);
        float bubble=smoothstep(.33,.79,body+.34*(tear-.47));
        coverage*=1.-(.06*jet+.29*lobe)*(1.-bubble);
        coverage=mix(coverage,1.,.49*jet*bubble);
        col=mix(col,foam*(.76+.47*tear),.41*jet*bubble);
        col*=1.+(.21*jet+.81*lobe)*(bubble-.42);
        float twist=fall*smoothstep(2.53,3.18,U.y)*(1.-smoothstep(3.19,3.89,U.y))*smoothstep(.29,.65,age);
        col+=twist*foam*(.08+.24*line);
        float toe=lobe*(1.-lobe*smoothstep(.36,.79,body+.26*(slip-.49)));
        col*=1.-toe*.117;
        coverage*=1.-.32*toe*smoothstep(.29,.68,1.-slip);
      }else if(onShelf){
        // The outer rim and groove submerge as the discharge rises.
        float dry=(1.-smoothstep(-1.39,.27,U.y))*smoothstep(-.07,.38,U.x);
        float ledge=fall*exp(-sq((lane-2.26)/1.45));
        if(stage<2.){
          coverage*=1.-dry*(1.-.19*line);
          col*=1.-.71*dry;
          coverage*=1.-ledge*(.67-.49*folds);
          col=mix(col,clearWater*.67+foam*line,.85*ledge);
        }
        col*=1.+fall*.57*(body-.51);
        coverage*=1.-fall*.34*(1.-folds);
        // On the lower west edge the first wet notch carries an
        // attached film, followed by a broad, aerated tongue. The
        // two dark grooves between falls fill in when the sill floods.
        if(U.y<4.&&U.x>-.21){
          float flood=smoothstep(1.,2.,stage);
          float detach=smoothstep(.046,.73,age);
          float fx=U.y+(.041+.147*detach)*(billow.r-.49)+.043*(strand.a-.48);
          float roll=noise(vec2(6.73*fx,3.13*release+.23*root.r));
          float s=fx+(.043+.067*detach)*(roll-.5)+.012*(beads.a-.49);
          vec2 bubbleUV=vec2(36.69*s+.72*strand.g,117.7*release+.64*strand.a);
          float spark=mix(.5,noise(bubbleUV),detail);
          float pore=noise(vec2(14.3*s+.21*strand.b,46.9*release+.88*roll));
          float pocket=.6*pore+.4*noise(vec2(26.1*s+1.29*pore,88.7*release+.84*beads.g));
          float ripple=noise(vec2(23.7*s+.43*strand.r,9.81*release+.51*slip));
          float bubble=noise(vec2(53.8*s+.32*beads.a,31.7*release+.79*strand.g));
          float fizz=.24*roll+.18*ripple+.16*bubble+.42*pocket+.281*spray+.186*(grains-.49)+.145*(spark-.51);
          float white=smoothstep(.394,.807,fizz+.16*(strand.r-.5));
          float cap=smoothstep(-.21,.039,U.x)*(1.-smoothstep(2.43,4.,U.y));
          float lip=U.y+.087*(roll-.5)+(.052+.077*age)*(ripple-.49);
          float hair=.98*exp(-sq((lip+1.62)/.042))+.79*exp(-sq((lip+1.47)/.032));
          float trunk=exp(-sq((s+1.036)/(.317+.131*detach)));
          float notch=.53*exp(-sq((s-.41)/.31))+.54*exp(-sq((s-1.39)/.21));
          float tracks=clamp(trunk+notch+.51*hair,0.,1.);
          float film=smoothstep(-1.46,-1.22,U.y+.14*(ripple-.51));
          float deep=smoothstep(.68,2.25,s);
          float load=max(tracks,max(.157*film,deep));
          float coat=mix(.19+.48*film+.61*tracks+.51*deep,1.,flood);
          float breakUp=.196*detach*(1.-load)+.067*(1.-wetRim);
          float shell=clamp(coat+.49*(white-.51)-breakUp,.0,1.);
          float veil=(.51+.44*white)*(.26+.64*hair+.08*line)*(.88+.12*roll);
          float cover=mix(veil,shell,max(film,flood));
          cover*=smoothstep(-2.08,-1.53,s+.171*(white-.46)+.011*flood);
          float bubbles=mix(.144+.557*load+.43*white+.301*(pocket-.46)+.219*(spark-.5),
                        .561+.39*white+.223*(pocket-.51),flood);
          float glow=mix(.926+.244*white+.348*(fizz-.53)+.287*(pocket-.51),.767+.21*white+.123*(fizz-.53)+.14*(bubble-.51),flood);
          vec3 t=mix(clearWater*.73,foam,clamp(bubbles,.05,1.))*glow;
          float froth=smoothstep(1.13,2.34,s);
          float wisp=smoothstep(.31,.62,.67*roll+.33*ripple);
          t+=foam*(.016+.154*wisp)*trunk*(1.-flood);
          t=mix(t,foam*(.89+.41*(bubble-.46)+.24*spray+.49*(pocket-.47)),.63*froth*(1.-flood));
          // Dark fissures open intermittently between the wet cords.
          // Allow the rock below the shallower leads to show through.
          float window=(1.-smoothstep(.16,.55,fizz))*(1.-flood)*detach;
          t*=1.-window*(.71-.47*deep);
          cover*=1.-window*(.89-.63*deep);
          coverage=mix(coverage,max(cover,.931*froth),cap);
          col=mix(col,t,cap);
        }
      }else if(stage<1.){
        // The arm above the shelf opens after clearing the tooth.
        float shoulder=smoothstep(4.12,4.41,U.y)*(1.-smoothstep(4.49,4.98,U.y))*fall;
        coverage*=1.-.47*shoulder*(1.-folds);
        col=mix(col,foam*(.57+.53*line),.41*shoulder*folds);
        float fan=smoothstep(4.9,5.09,U.y)*smoothstep(.48,.79,age);
        float plume=fan*smoothstep(.21,.73,body+.19*spray+.06);
        coverage=mix(coverage,1.,.87*plume);
        col=mix(col,foam*(.87+.53*tear),.67*plume);
        float crown=smoothstep(4.96,5.36,U.y)*(1.-smoothstep(.09,.36,age));
        col*=1.-.36*crown*(.27+.89*(1.-folds));
        coverage*=1.-.17*crown*fall;
        float sprayEdge=fan*(1.-smoothstep(.87,.98,age))*smoothstep(.49,.86,abs(volume.x));
        col*=1.+sprayEdge*(.23+.39*folds);
        coverage*=1.-.31*sprayEdge*(1.-line);
      }
    }
    float lipShade=1.-smoothstep(.21,.45,abs(U.y-12.33+.053*(strand.b-.53)));
    float wetted=north*low*lipShade*smoothstep(-.36,-.108,U.x)*(1.-smoothstep(.14,.54,age));
    col*=1.-wetted*.48;
    if(wetted>.001){
      float slope=1.-smoothstep(.21,.74,abs(normalize(N).y));
      float seam=smoothstep(.24,.69,.41*strand.a+.26*root.b+.29*spray+.19*billow.b);
      col=mix(col,mix(clearWater,foam,.086+.74*seam),wetted*slope*(.39+.49*seam));
    }
    if(U.y>3.81&&U.y<4.98&&p.y>5.41&&-p.x<60.53){
      // The dark veil belongs to the descending thread. The receiving
      // shelf crosses the same lanes but does not share its shadow.
      float slot=smoothstep(3.81,4.18,U.y)*(1.-smoothstep(4.56,4.98,U.y));
      slot*=smoothstep(5.41,6.34,p.y)*(1.-smoothstep(59.82,60.53,-p.x));
      float curtain=smoothstep(.023,.35,age);
      float window=.61+.37*strand.a+.23*(beads.b-.49);
      col*=1.-low*slot*(.53-.21*curtain);
      coverage*=mix(1.,window*(1.-.69*smoothstep(.38,.87,abs(volume.x))),low*slot*curtain);
    }
    if(age>.0&&feed.w<1.5){
      // The two faces form a single porous volume. Looking through
      // a gap on one side must also expose the far bank on the other.
      float opposed=mix(1.-back,back,smoothstep(-.3,.31,ray.x));
      coverage*=1.-opposed*smoothstep(.16,.64,age)*(.61+.14*low);
    }
    float rear=back*smoothstep(.21,.49,age)*(1.-smoothstep(.24,1.,stage));
    col*=mix(vec3(1.),vec3(.51,.62,.66),rear);
  }
  bool skinPass=p.x< -47.&&feed.w<0.&&feed.w>-.1;
  if(skinPass){
    // Small strands skim the sloping side. The moving skin reveals the
    // underlying stone. Air enters the vein close to the change of slope.
    float skin=1.-smoothstep(-.31,.16,U.x);
    float tendril=noise(vec2(across*19.14+strand.a*1.61,(U.x-time)*4.6));
    float pulse=.39*strand.b+.35*billow.a+.176*tendril+.31*spray;
    float glint=smoothstep(.41,.81,pulse);
    float wet=clamp(.065+.18*glint+.27*pulse,.02,.66);
    wet*=mix(.23,1.,smoothstep(56.46,57.87,-p.x));
    coverage*=mix(1.,wet*(1.-smoothstep(.39,.92,abs(volume.x))),skin);
    col=mix(col,mix(clearWater,foam,.07+.51*glint)*(.67+.57*tendril),skin);
  }
  if(feed.x<.999){
    float join=feed.x;
    if(stage>1.&&p.y>18.55&&U.x<0.){
      float band=southPush(vec2(-p.x,p.z));
      join=mix(join,1.,band*smoothstep(.0,.177,feed.x));
    }
    col=mix(upstream(feed.yzw,ray,stage),col,join);
  }
  if(age<.127&&feed.w>=.0&&p.x< -44.&&U.y>7.81){
    // The two dry shoulders of the lower approach carry a thin wet
    // film. As it tips towards the stone, the horizontal refraction
    // estimate stretches the bed into vertical stripes. Sample the
    // same basalt along the face, through a moving layer of water.
    float bank=1.-smoothstep(.424,.73,core);
    vec3 face=normalize(N);
    float side=1.-smoothstep(.49,.94,abs(face.y));
    float border=smoothstep(7.81,8.76,U.y)*(1.-smoothstep(10.67,11.42,U.y))
                +smoothstep(13.11,13.65,U.y);
    float film=border*smoothstep(44.,48.,-p.x)*smoothstep(.0,.073,feed.x);
    float lip=smoothstep(-2.37,-1.12,U.x);
    float wet=film*max(side*(.71+.29*bank),lip*bank)*(1.-smoothstep(.0,.127,age));
    if(wet>.001){
      vec4 relief=texture2D(waves,.46*p.xy+.173*p.z);
      // UV stations pinch together on the steep sides. Let gravity
      // carry the tiny ripples down there in physical metres.
      vec2 wall=vec2(.71*p.x+.65*p.z,p.y);
      vec4 seep=texture2D(waves,wall*vec2(1.61,.78)+vec2(.0,.89*time)+.07*relief.ba);
      vec2 bend=.021*(seep.rg-.5)+.053*relief.ba;
      vec3 weight=face*face;
      vec3 rock=weight.x*texture2D(basalt,.69*p.zy+bend,-.41).rgb
               +weight.y*texture2D(basalt,.79*p.xz+bend,-.41).rgb
               +weight.z*texture2D(basalt,.61*p.xy+bend,-.41).rgb;
      vec3 bed=rock*vec3(.24,.263,.153)*(.32+1.07*relief.b);
      float flash=smoothstep(.54,.83,.44*seep.a+.37*seep.b+.31*seep.r);
      vec3 shade=surface(bed,normalize(mix(face,vec3(0.,1.,0.),.32)),.66)+foam*(.006+.21*flash*flash);
      col=mix(col,shade,wet);
    }
  }
  if(primary>.001){
    // The current folds around a lip and aerates on the short lower
    // step before reaching the long fall. Break the highlight into
    // groups of fine bubbles tied to the water's release time.
    float north=smoothstep(4.96,5.34,U.y);
    float impact=north*smoothstep(-.56,-.12,U.x);
    float rim=abs(volume.x)+.109*(billow.a-.47)+.074*(strand.a-.48);
    float white=impact*(1.-smoothstep(.47,1.1,rim));
    float edge=1.-smoothstep(-9.48,-8.91,U.y);
    float south=(1.-smoothstep(-5.62,-4.57,U.y))*smoothstep(.02,.24,age);
    float spatter=noise(vec2(U.y*44.+strand.b*1.84,85.9*(U.x-time)+droplets.b));
    float bubbles=.36*spatter+.32*strand.b+.24*droplets.a+.15*billow.a;
    float boil=smoothstep(.39,.71,bubbles+.26*spray);
    vec3 froth=foam*(.76+.49*bubbles+.28*detail*(grains-.5));
    float column=smoothstep(.16,.62,age);
    float bright=smoothstep(-.09,.66,volume.x+.24*(billow.b-.51));
    float film=white*(.47+.29*boil)*(1.-.73*column*(1.-bright))+south*(.17-.14*edge+.36*boil);
    col=mix(col,froth,min(.91,film));
    coverage=mix(coverage,1.,min(.84,.31*white*(1.-column)+south*(.04+.34*boil)*(1.-.87*edge)));
    if(U.y< -3.17&&age>.0&&feed.w>=.0){
      // Slots grow into a hollow core of white water. Finer filaments
      // entrain air between the streams and let the dark wall show.
      float life=smoothstep(.014,.23,age)*smoothstep(3.17,4.02,-U.y);
      float main=smoothstep(-5.8,-5.49,U.y)*(1.-smoothstep(-4.,-3.46,U.y));
      float whorl=U.y+(.051+.089*age)*(strand.g-.5)+.047*(billow.b-.51);
      float rib=noise(vec2(43.4*whorl,8.36*(U.x-time)));
      float grit=noise(vec2(145.*whorl+1.31*beads.a,76.9*(U.x-time)+1.73*droplets.g));
      float wave=.38*strand.b+.51*grit+.24*spatter+.25*spray+.17*(rib-.5);
      float clear=smoothstep(.29,.77,wave);
      float run=smoothstep(.44,.81,.59*rib+.29*beads.a+.33*spatter+.29*spray);
      float narrow=smoothstep(.13,.64,core+.17*clear);
      float porous=clamp(.24+.56*clear+.32*run-.16*rim,.15,1.);
      float open=(.61+.33*narrow-.56*main-.41*stage);
      coverage*=mix(1.,porous,life*clamp(open,.0,1.));
      vec3 mist=mix(clearWater,foam,.21+.46*clear+.25*run+.19*narrow);
      vec3 white=foam*(.79+.62*(grit-.47)+.41*(wave-.48));
      vec3 burst=mix(mist*(.78+.36*clear),white,main);
      col=mix(col,burst,life*(.89-.31*stage));
      col+=life*(.21*run+.084*main)*foam*(.42+clear);
    }
    if(U.y> -5.71&&U.y< -4.57&&age>.0&&stage<.5){
      // The outer veil separates into individual packets. The two
      // faces sample the same launch time and share the larger gaps.
      float strandX=U.y-drift+.132*(billow.g-.48)+.047*(strand.b-.49);
      float start=U.x-time;
      float core=1.-smoothstep(-.61,.87,volume.x+.19*(billow.a-.53));
      float body=smoothstep(.027,.34,age);
      float lift=smoothstep(.082,.53,age);
      float edge=volume.x+.31*(strand.b-.47)+.23*(root.g-.47);
      float lace=noise(vec2(10.8*strandX,8.4*start));
      float tear=noise(vec2(23.1*strandX,21.9*start+.39*strand.a));
      float beads=noise(vec2(93.*strandX,72.7*start+.94*droplets.g));
      float ridges=.51*lace+.33*tear+.39*beads+.29*spray-.087;
      float gap=smoothstep(.22,.69,ridges-.13*edge);
      float disperse=smoothstep(-.47,.97,edge+.19*rim);
      float holes=clamp(disperse*(.52+.82*lift)+.17*rim,0.,1.);
      float skin=clamp(.013+.71*gap+.43*ridges-.28*disperse+.13*core,0.,1.);
      float puff=1.-smoothstep(.49,1.06,edge-.37*(ridges-.47));
      float shreds=mix(coverage,max(.1*gap,skin*puff),holes);
      coverage=mix(coverage,shreds,body);
      col*=1.+body*((.38+.69*disperse)*(ridges-.53)+.12*core);
      float seam=smoothstep(-.69,.94,edge+.36*(strand.a-.48));
      float sheet=clamp(1.32+1.89*(ridges-.51)+.53*(lace-.48)-.93*seam,.0,1.);
      coverage*=mix(1.,sheet*(1.-.32*seam),body);
      col*=1.-.067*body+.19*(beads-.5);
      // Keep a connected layer in the core. Breaks open gradually
      // onto the thin flanks, sharing time and transverse motion.
      float strands=abs(volume.x)+.26*(lace-.5)+.23*(tear-.5)+.14*(beads-.5);
      float plume=veilArm*smoothstep(.16,.42,age)*(1.-smoothstep(.22,.74,strands));
      float flank=smoothstep(-5.26,-4.94,U.y+.038*(lace-.5));
      float grain=.38*(lace-.5)+.27*(tear-.5)+.21*(beads-.5);
      coverage=mix(coverage,clamp(.97-.67*flank+.51*grain,.04,1.),plume*0.656);
      col=mix(col,foam*(0.996-.65*flank+grain),(.89-.41*flank)*plume);
      float fringe=smoothstep(.52,.97,strands+.28*(strand.a-.5));
      coverage*=1.-body*fringe*(1.-.74*flank)*(.72-.16*spray);
    }
    // Air clears through the heel of the arc. Keep the light front
    // irregular at both edges, even seen head-on from across the pool.
    float shear=volume.x+.17*(billow.a-.49)+.27*(strand.b-.5)+.14*(spatter-.5);
    float thin=1.-smoothstep(-.84,.27,shear);
    float window=thin*(.14+.87*column);
    float wet=smoothstep(.19,.72,bubbles+.24*(root.b-.5)+.26*spray);
    float tear=impact*(.51+.49*column)*smoothstep(.39,.93,abs(shear));
    coverage*=max(.0,1.-impact*window*(.58+.81*(1.-wet)));
    coverage*=1.-tear*(.91-.52*wet);
    col*=1.+.13*impact*bright-.49*impact*column*thin;
  }
  if(feed.w<-.184&&feed.w>-.199){
    float clock=U.x-time;
    float x=U.y+(.041+.151*age)*(billow.a-.51)+.059*(strand.b-.48);
    float pulse=.51*noise(vec2(11.*x,2.71*clock))+.49*noise(vec2(21.*x,9.*clock));
    float sprayLine=noise(vec2(68.4*x+.51*strand.b,53.1*clock));
    float bead=.39*pulse+.33*sprayLine+.24*droplets.b+.21*spray;
    float thread=smoothstep(.21,.65,bead);
    float torn=smoothstep(.35,.71,.27*root.b+.39*strand.b+.52*sprayLine+.24*spray);
    float fade=smoothstep(.011,.22,age)*(1.-smoothstep(.52,1.,abs(volume.x)+.18*(root.a-.5)));
    coverage=fade*(.014+.14*thread+.068*torn)*min(1.12,core*1.24);
    col=mix(clearWater,foam,.24+.46*bead+.22*thread)*(.81+.47*(sprayLine-.34));
  }
  if(feed.w>1.5){
    // The impact zones are attached to the bed. Foam breaking off them
    // travels through all three steps on the same clock as the water.
    vec4 boil=texture2D(waves,vec2(3.43*(U.x-time),1.02*across)+.11*strand.ba);
    float flake=.54*boil.b+.27*droplets.a+.19*billow.b;
    float surge=crest.y*(.48+.64*flake)+.25*spray;
    // White foam lingers in the eddy after each short fall. The
    // underlying water and spray keep their own release clocks.
    float eddy=smoothstep(.28,.491,age)*(1.-smoothstep(.91,1.,age));
    vec4 churn=texture2D(waves,vec2(7.14*U.x-2.04*time,1.73*across)+.043*strand.ba);
    float hold=clamp(.68+.24*crest.y+.38*crest.x-.087*surge,.0,.96)*eddy;
    flake=mix(flake,.61*churn.b+.36*churn.r+.08*fibre,hold);
    float bubble=smoothstep(.21,.81,flake+.38*surge+.14*fibre);
    float turn=smoothstep(.022,.244,age);
    float airWater=.363+.38*turn+.19*bubble+.12*surge;
    float turbulence=.71+.42*flake+.27*(beads.b-.48)+.22*(grains-.48)+.15*surge;
    vec3 froth=mix(clearWater,foam,clamp(airWater,.0,1.))*turbulence;
    col=mix(col,froth,turn*(.42+.24*crest.y+.16*bubble));
    // On shallow steps the darker film splits into ribbons, each
    // following the moving parcels over a stationary stone surface.
    float finger=noise(vec2(across*12.5+.27*strand.r,1.2*(U.x-time)));
    float lane=noise(vec2(across*8.73+.27*billow.r,U.x*.95-time*.17));
    float split=.37*finger+.19*strand.b+.16*billow.a+.28*lane;
    float thin=smoothstep(.24,.74,crest.x+.39*(.49-flake)-.06*surge);
    float cord=smoothstep(.442,.643,split+.06*(.49-crest.x)+.1*surge);
    coverage=mix(coverage,1.,.5*turn*bubble);
    // The bank-side channel forks over a wet rib. A little water
    // remains in the outer groove even at the lowest discharge.
    float speed=smoothstep(-3.67,-2.44,U.y);
    float channel=volume.x+.048*(lane-.5)+.092*(strand.g-.47);
    float ledge=smoothstep(.52,.67,channel)*(1.-smoothstep(.3,.44,age));
    float white=(.359+.26*bubble+.184*surge)*turn*speed*(1.-.69*ledge);
    thin*=1.-white*(.74+.10*stage);
    coverage=mix(coverage,1.,white);
    coverage*=1.-thin*(.967-.82*cord);
    col=mix(col,foam*(1.+.172*surge+.72*(flake-.5)+.46*(grains-.5)),white*.94);
    float whitening=clamp(.45+.802*churn.g+.62*(churn.b-.45)+.52*(grains-.49),.17,1.68);
    col=mix(col,foam*whitening,hold*(1.-.36*thin));
    float around=smoothstep(.13,.38,age)*(1.-smoothstep(.49,.69,age));
    float notch=smoothstep(.47,.81,volume.x)*around*(1.-.281*stage);
    float rimFade=smoothstep(.77+.11*speed-.092*notch,1.,abs(volume.x)+.14*(.51-billow.a));
    float inner=smoothstep(.592,.884,channel)*smoothstep(.37,.48,age)*(1.-smoothstep(.525,.714,age));
    float lid=smoothstep(.54,.89,channel)*smoothstep(.661,.82,age);
    float sparse=1.-.39*stage;
    coverage*=1.-sparse*(inner*.55+lid*.57);
    col*=1.-sparse*(inner*.23+lid*.18);
    col*=1.-.041*sparse*speed;
    float rill=smoothstep(.575,.69,channel)*(1.-smoothstep(.833,.91,channel));
    float splitBank=smoothstep(.012,.087,age)*(1.-smoothstep(.27,.39,age))*mix(rill,ledge,.42*stage);
    float braid=smoothstep(.48,.67,.49*lane+.37*finger+.29*strand.r+.14*(flake-.47));
    float film=smoothstep(.36,.89,.23*cord+.43*braid+.63*flake);
    coverage*=1.-ledge*(.992-.33*stage-.081*film);
    coverage=mix(coverage,.24+film*.82+stage*.143,splitBank*.92);
    col=mix(col,foam*(.58+.49*braid+.46*(grains-.5)+stage*.062),splitBank*.91);
    col*=1.-.25*notch;
    // Follow the time to impact. A fixed height used to put a hard
    // blue stripe across every lane passing through that elevation.
    float wet=smoothstep(.796,.936,age)*(1.-.45*stage);
    float tail=smoothstep(.87,.947,age+.046*(finger-.43));
    float ground=smoothstep(.969,1.,age);
    coverage*=1.-ground;
    col*=1.-wet*(.159+.62*tail);
    coverage*=1.-rimFade*smoothstep(.0,.14,age);
    col=mix(col,clearWater*(.65+.34*flake),thin*(.52-.51*cord));
    if(stage>.5){
      // Foamy lips alternate with dark wet faces. Lanes stay with the
      // same station as they cross both steps and turn towards the pool.
      float high=smoothstep(1.,1.87,stage);
      float edge=smoothstep(.012,.081,age)*(1.-smoothstep(.838,.962,age));
      float course=(U.y+4.67)/3.51;
      vec4 wave=texture2D(waves,vec2(across*.89,(U.x-time)*1.22)+.082*boil.rg);
      float grain=.65*(wave.g-.51)+.43*(churn.b-.46)+.34*(grains-.45);
      float branch=course+.07*(strand.a-.46)+.064*(billow.b-.49)+.044*(boil.b-.42);
      float lower=smoothstep(.44,.76,age);
      float rise=smoothstep(.08,.304,age);
      float aperture=.34+.214*rise-.079*lower+.024*sin(18.1*age)+.052*grain;
      float inside=smoothstep(aperture-.051,aperture+.073,branch);
      // The upper runnels are fed by the channels in the rim. The
      // second step diverts them rightwards past a low basalt block.
      float gate=smoothstep(.11,.224,age)*(1.-smoothstep(.39,.596,age));
      float lip=smoothstep(.31,.416,age)*(1.-smoothstep(.49,.638,age));
      float channel=branch+.031*gate+.023*(lane-.47)+.044*lower;
      channel+=.023*sin(16.*course-8.3*age+.891*wave.a)+.053*lower;
      float tongues=1.-smoothstep(.009,.049,abs(channel-.783));
      float trim=1.-smoothstep(.012,.037,abs(channel-.667));
      float fringe=1.-smoothstep(.003,.023,abs(channel-.879));
      float curl=1.-smoothstep(.0,.038,abs(channel-.938+.02*lower));
      float stream=clamp(tongues+.81*trim+.91*fringe+.61*curl,.0,1.);
      float drain=smoothstep(.37,.81,.45*braid+.34*film+.36*flake);
      float lace=.11+.53*drain+.28*cord;
      float parts=stream*(1.-lower)*(.51+.66*lace);
      float streak=smoothstep(.4,.74,.36*finger+.32*strand.r+.39*wave.a);
      float hit=clamp(.41*gate+.63*lip,.0,1.);
      float runlet=clamp(.021+parts+.49*streak*hit+.268*gate*crest.y,.0,.96);
      float fan=inside*edge*(1.-high);
      float filmLight=clamp(.49+.29*streak+.21*lace+grain,.25,1.29);
      vec3 run=mix(clearWater*(.37+.25*streak),foam*filmLight,
        clamp(.087+parts+.24*streak*hit,.04,1.));
      col=mix(col,run,fan);
      coverage=mix(coverage,runlet,fan);
      // Deep green water rolls over the edge of the standing wave
      // before it folds in on itself and entrains fresh air.
      float beat=clamp(.55*crest.y+.48*bubble+.41*(flake-.51),.0,1.);
      float body=(1.-inside)*(1.-.913*smoothstep(.13,.268,course)*(1.-rise));
      float mass=edge*mix(body,1.,high);
      float bulge=.22*(wave.a-.54)+.29*(wave.b-.5)+.26*(churn.g-.46);
      float shine=clamp(.688+.55*beat+.69*grain+.71*bulge,.29,1.42);
      float ridge=smoothstep(.36,.89,crest.y+.54*bulge);
      float shade=clamp(.84+.36*ridge-.39*(1.-ridge)*(1.-rise)+.39*bulge,.37,1.);
      float ledgeShade=1.-smoothstep(.11,.37,abs(.39-age));
      float light=max(.34,shade-.112*ledgeShade*(1.-ridge));
      col=mix(col,foam*shine*light,mass*(.61+.29*beat));
      // Between the steps the fast water is smooth in the troughs.
      // Advect bubbles on the crests with the falling water, exposing
      // a darker rolling face before the downstream roller whitens it.
      float fold=.33*wave.a+.27*boil.b+.21*churn.b+.19*beads.b+.32*bulge;
      float opening=1.-smoothstep(.11,.48,fold+.11*ridge);
      float wash=smoothstep(.21,.59,fold+.49*(beads.a-.52));
      col*=1.-mass*(.43*opening+.31*(1.-wash))*(1.-.33*ridge);
      coverage=mix(coverage,.968,mass);
      // Tear the thin outer edge into short tongues running past the
      // bank. Leave the liquid core and the approach mesh continuous.
      float shore=smoothstep(.081,.184,age)*(1.-smoothstep(.682,.952,age));
      float pinch=.013+.019*(1.-high)+.042*(1.-rise);
      float rim=smoothstep(.0,pinch+.036,min(branch,1.-branch)+.033*streak-.028);
      coverage*=1.-shore*(1.-rim)*(.754+.21*lace-.24*high);
      float rag=.34*max(.0,1.-11.3*min(course,1.-course));
      col*=1.-shore*rag*(1.-streak);
      // Undercut faces become visible after each impact. Let a
      // narrow dark lip survive even under higher flow.
      float breakUp=.35*grain+.43*bulge+.17*(cord-.48);
      float tongue=smoothstep(.12,.36,course)*(1.-rise);
      col*=1.-edge*(1.-high)*tongue*clamp(.47-.67*breakUp,.0,.76);
    }
  }
  if(feed.w<-.11&&feed.w>-.18){
    float along=U.x-time;
    float bend=U.y+.032*(root.b-.48)+(.036+.18*age)*(billow.a-.52)+.038*age*(strand.a-.5);
    float run=noise(vec2(22.7*bend,along*2.33));
    float glint=noise(vec2(59.2*bend+run,along*27.9+.84*beads.a));
    float shed=noise(vec2(106.*bend+.61*beads.g,along*95.1+.43*strand.b));
    float ribbon=smoothstep(.39,.7,.6*run+.35*glint+.19*stem);
    float growth=smoothstep(.05,.47,age);
    float drops=smoothstep(.365,.77,.36*glint+.63*shed+.53*spray);
    float wisp=mix(.107+.63*ribbon,.028+.82*drops,growth);
    float activeFlow=smoothstep(.33,.86,.61*core+.41*root.b+.37*run-.31*edge);
    float broken=clamp(.47+.68*glint+.41*spray-.19*growth,.14,1.);
    coverage=wisp*broken*activeFlow*(.93-.52*edge);
    // Disintegrate the low-energy strands into spray over the last
    // metre. Keep individual outlets and isolated gleams in the gaps.
    float salt=smoothstep(.48,.79,shed*.43+glint*.26+.31*run+.33*spray);
    float toe=smoothstep(.516,.941,age);
    coverage*=1.-toe*(.947-.883*salt);
    coverage*=1.-smoothstep(.919,.998,age)*(.82-.51*salt);
    coverage*=smoothstep(-1.72,-.25,U.x);
    // As the level drops, the moss at the front dries first. One
    // trickle stays attached to the southern side of the projecting rib.
    float finger=1.-smoothstep(-9.49,-9.28,U.y+.034*(root.b-.4));
    float stream=1.-smoothstep(.043,.101,abs(U.y+9.376+.031*(root.b-.45)));
    coverage*=mix(.011+.61*finger+.72*stream,.87+.11*stage,smoothstep(.0,.92,stage));
    col=mix(foam,clearWater,.13+.21*(1.-glint))*(.74+.45*shed+.54*spray);
  }
  if(feed.w<-.2&&feed.w>-.4){
    // A thin runnel follows the basalt between the two main falls.
    // It divides over the high shoulder, then crosses a second ledge.
    float parcel=U.x-time;
    float low=1.-smoothstep(.0,.87,stage),high=smoothstep(1.,2.,stage);
    float bend=U.y+.041*(root.b-.52)+(.063+.077*age)*(billow.a-.47);
    float wake=bend+.037*(strand.a-.51);
    float thread=noise(vec2(13.4*wake+.36*root.b,2.19*parcel+.39*strand.b));
    float fibre=noise(vec2(43.1*wake+.54*thread,8.31*parcel+.49*strand.a));
    float spatter=noise(vec2(81.4*wake+1.62*beads.r,43.63*parcel+.57*droplets.b));
    float white=.29*thread+.26*fibre+.34*spatter+.27*spray+.11*strand.a;
    float ledge=exp(-sq((p.y-7.13+.17*(thread-.5))/.407));
    float sill=exp(-sq((p.y-4.75+.22*(fibre-.52)+.16*(U.y-7.93))/.217));
    float bottom=1.-smoothstep(4.42,5.19,p.y);
    float spread=(1.-.181*low+.83*high)*(.746+.617*thread);
    float pinch=smoothstep(7.19,8.12,p.y);
    float lane=wake+(.124+.061*age)*(fibre-.52)+(.106+.078*age)*(spatter-.51);
    float spool=smoothstep(.303,.536,age);
    float tongue=7.031+.183*ledge-.103*bottom;
    float spine=exp(-sq((lane-tongue)/((.063+.096*spool+.153*ledge)*spread)));
    float side=exp(-sq((lane-7.378-.565*spool)/((.066+.091*ledge+.026*sill)*spread)));
    float foot=exp(-sq((lane-8.032-.161*bottom)/((.052+.029*bottom)*spread)));
    float fork=exp(-sq((lane-7.639-.579*pinch)/((.081+.082*ledge)*spread)));
    float splash=exp(-sq((lane-7.403)/.36))*ledge+.39*sill*exp(-sq((lane-7.952)/.536));
    float branch=spine*(.42+.36*spool+.33*ledge)+side*(.219+.43*spool)+foot*(.032+.55*bottom+.32*sill);
    branch+=fork*(.42-.37*low+.373*high)*smoothstep(6.61,7.37,p.y);
    float beads2=noise(vec2(76.1*wake-.88*spatter,67.31*parcel+.73*strand.a));
    float burst=smoothstep(.344,.688,.428*beads2+.38*spatter+.13*white+.072*fibre+.071*spray);
    float scatter=smoothstep(.291,.792,white+.07*ledge);
    float crest=(.051+.711*splash+.083*high)*(.15+.31*scatter+.67*burst);
    float streak=branch*(.095+.678*burst+.171*scatter+.252*spray+.159*thread);
    float wrap=smoothstep(.061,.245,age+.047*(fibre-.52));
    float slot=smoothstep(8.04,8.11,U.y)*(1.-smoothstep(.31,.54,age))*smoothstep(-.224,.238,U.x);
    float cap=.29+.173*scatter+.113*burst;
    coverage=mix(cap,streak+crest,wrap);
    coverage+=slot*(1.-.96*low)*(.137+.236*burst);
    coverage*=1.-smoothstep(.86,1.037,abs(volume.x)+.1*(fibre-.41));
    float soften=1.-smoothstep(2.75,5.49,p.y);
    coverage*=mix(.677+.126*high-.069*low,.172+.297*burst+.172*high-.174*low,soften);
    coverage+=.14*high*(.26+.74*burst)*min(1.,branch+splash);
    float shining=.28+.81*burst+.11*thread+.131*splash+.18*scatter+.084*high;
    vec3 skin=clearWater*(.55+.56*scatter)+foam*(.032+.261*scatter+.21*slot);
    col=mix(skin,foam*shining,wrap);
    // Across the rib, a thin film separates into much shorter beads
    // than the north curtain. Break the threads at a shared release
    // time, keeping the two splashes attached to their rock steps.
    float drops=noise(vec2(52.8*wake+1.3*strand.g,187.3*parcel+1.41*beads.b));
    float knot=smoothstep(.29,.72,.58*drops+.24*spatter+.18*white);
    float thin=wrap*(1.-.43*high)*(.97-.41*max(ledge,sill));
    coverage*=1.-thin*(.91-.97*knot);
    col*=1.+thin*(.81*(drops-.47)+.29*(fibre-.5));
  }
  if(feed.w<-.4&&feed.w>-.9){
    float jet=texture2D(waves,vec2((U.x-time)*.49,.34)).a;
    float loose=smoothstep(.04,.47,age)*(1.-smoothstep(.88,1.,age));
    float splash=smoothstep(.67,.96,age);
    float fringe=abs(volume.x)+.24*(strand.b-.5)+.29*(billow.a-.5)+.43*(beads.a-.46)*splash;
    float hairs=noise(vec2(across*47.+.41*strand.a,(U.x-time)*6.));
    float charge=jet*.53+strand.b*.21+billow.a*.27+.28*(hairs-.43);
    float split=smoothstep(.14,.54,charge-.33*fringe+.21*(.57-age));
    float narrow=1.-smoothstep(.52,.98,fringe+.28*(.52-jet));
    float wet=split*(.32+.65*narrow)+.21*narrow;
    coverage*=mix(1.,min(1.,wet),loose+.39*splash);
    col=mix(col,foam*(.59+.42*charge+.38*spray),loose*.46+.64*splash);
  }
  // Foam is drawn into the openings of the central island before it
  // leaves the stone. Keep darker hollows between the braided threads.
  if(p.x> -7.3&&p.x<2.4&&p.y>16.8&&U.y>-.3&&U.y<4.52&&feed.w>-.89){
    float turn=feed.w<-.4?1.:smoothstep(.26,.58,U.y)*(1.-smoothstep(2.37,2.88,U.y));
    float lip=turn*smoothstep(-2.22,-1.52,U.x)*(1.-smoothstep(.22,.71,U.x));
    float crest=1.-smoothstep(.13,.41,abs(U.x+.079));
    float r=U.y+.081*(billow.a-.43)+.016*strand.b;
    float pulse=noise(vec2(3.43*r,3.8*(U.x-time)));
    float forks=noise(vec2(28.1*r+1.77*pulse,8.35*(U.x-time)));
    float fizz=.38*forks+.25*droplets.b+.23*beads.b+.17*strand.r+.12*spray;
    float scum=smoothstep(.43,.72,fizz+.095*edge+.088*crest+.17*(pulse-.5));
    float vein=smoothstep(.57,.91,.39*strand.b+.39*fizz+.44*beads.a);
    vec3 face=foam*(.71+.33*fizz+.24*detail*(grains-.45));
    vec3 lobe=mix(clearWater*.86,face,.076+.72*scum+.11*vein);
    col=mix(col,lobe,lip*(.66+.21*crest));
    col+=.067*lip*vein*mist(-ray);
    coverage*=1.-.49*lip*edge*(1.-scum);
  }
  // Where a sheet rebounds, interleaved transparent filaments expose the
  // dark rock. Irregular slots in the film advect at the same parcel speed.
  if(feed.w< -1.3){
    // The small ledges catch individual beads even when their front
    // faces are bare. Keep a thin interrupted wet band at the base.
    float fizz=.52*strand.a+.29*beads.z+.18*billow.b+.21*spray;
    float depth=.206+.012*stage+.21*(root.b-.5)+.09*(billow.b-.5)-(p.y-10.86);
    float surge=.0;
    if(stage<.5){
      surge=smoothstep(.36,.79,basinAir(vec2(-p.x,p.z),strand.a));
      depth+=.234*surge*smoothstep(4.03,5.01,p.z);
    }
    float threads=smoothstep(.28,.78,.61*strand.b+.43*droplets.b+.11*grains);
    float film=smoothstep(-.15,.084,depth+.31*(fizz-.49));
    float edge=smoothstep(.0,.09,age)*(1.-smoothstep(.83,1.,age));
    coverage=edge*film*(1.-smoothstep(.67,1.,abs(volume.x)))*(.63+.46*threads);
    col=mix(clearWater,foam,.48+.41*fizz+.15*threads)*(.61+.69*fizz+.28*(grains-.49));
    if(stage<.5){
      float head=.51+.47*surge+.13*(fizz-.5);
      coverage*=1.-smoothstep(head-.16,head+.06,age);
      col=mix(col,foam*(.71+.36*fizz+.28*threads+.19*spray),.87*surge);
    }
  }else if(feed.w< -1.26){
    // The slot and its impact fan share the same parcel time U.x.
    float thread=noise(vec2(12.1*U.y+.38*strand.b,3.11*(U.x-time)));
    float bubble=.32*thread+.38*strand.r+.32*billow.g+.19*spray;
    float tip=smoothstep(.0,.062,age)*(1.-smoothstep(.99,1.,age));
    float fall=smoothstep(-.17,.018,U.x)*(1.-smoothstep(.63,.91,U.x));
    float veil=1.-smoothstep(.41,.99,abs(volume.x)+.46*(.5-thread)+.16*(.5-billow.b));
    float torn=smoothstep(.26,.71,bubble+.19*feed.y+.068*stage);
    float lanes=noise(vec2(17.43*U.y+.27*root.b,2.91*(U.x-time)+.16*strand.b));
    float stripe=smoothstep(.34,.83,.49*lanes+.33*strand.a+.42*bubble+.18*thread-.114);
    float broken=.014+.826*torn*stripe;
    float full=stage*.331*smoothstep(-.291,-.031,U.x)*(1.-smoothstep(.83,1.12,U.x));
    float paths=smoothstep(.27,.78,.53*lanes+.42*strand.b+.22*billow.g);
    float draw=.276+.266*stripe+.24*noise(vec2(23.31*U.y,.58*U.x));
    float tear=smoothstep(.14,.71,draw+stripe*.34-.24*fall);
    coverage=tip*veil*mix(.12+.39*broken,broken+.27*feed.y,.35*fall+.65*stripe)*tear;
    coverage=mix(coverage,tip*(.035+.49*paths+.23*feed.y),full*veil*tear);
    coverage+=tip*veil*(.11+.57*paths)*smoothstep(.21,.64,U.x)*(.14+stage*.31);
    col=mix(clearWater*.62,foam,.12+.51*torn+.25*fall+.31*feed.y)
      *(.146+.657*bubble+.61*(grains-.5)+full*(.095+.25*paths));
  }else if(feed.w< -1.){
    // Turbulence rolls out from the impact rather than sliding along
    // the old sheet direction. The rim breaks into short radial seams.
    vec2 stone=vec2(-p.x,p.z);
    vec4 ripple=texture2D(waves,stone*1.31+vec2(U.x-time,.41*(U.x-time))+.059*strand.ba);
    float churn=.56*ripple.a+.38*strand.b+.21*droplets.a+.19*spray;
    float foamLine=1.-smoothstep(.08,.69,age+.41*(.5-churn));
    float expansion=smoothstep(.41,.88,churn+.13*(root.a-.5));
    coverage=foamLine*.49+(.51+.41*expansion)*(1.-smoothstep(.29,.94,age+.63*(.47-churn)));
    col=mix(clearWater,foam,.69+.26*expansion+.09*foamLine)*(.71+.41*churn+.24*(grains-.5));
  }else if(feed.w<-.58){
    float film=smoothstep(.85,.94,-feed.w);
    float impact=smoothstep(.58,.83,-feed.w);
    float rivulet=noise(vec2(32.3*across,1.91*U.x-.49*time)+billow.ba*.7);
    float slots=.37+.53*edge+.21*(rivulet-.52);
    float threads=smoothstep(slots-.073,slots+.23,.65*strand.b+.37*billow.a+.85*(rivulet-.48));
    float outline=1.-smoothstep(.52,1.,abs(volume.x)+.31*(billow.z-.5));
    // Propagate a change in discharge with the same travel time as a
    // visible parcel. The outer threads detach while the main one flows.
    float channel=texture2D(waves,vec2((U.x-time)*.49,feed.y*.34)).a;
    float discharge=smoothstep(.64,.93,.72*core+.58*channel+.18*billow.a+.27*(strand.b-.5));
    vec2 local=vec2((U.x-time)*3.16,volume.x*(.31+.62*age));
    vec4 churn=texture2D(waves,local+.12*billow.ba);
    float broken=.36*strand.a+.34*billow.b+.31*churn.a+.17*spray;
    float fingers=smoothstep(.15,.53,broken+.24*core-.24*edge-.18*age);
    float residual=smoothstep(.35,.71,channel+.19*churn.a-.19*age);
    float pulse=mix(1.,(.26+.74*discharge)*(.44+.56*fingers),smoothstep(.025,.41,age));
    float detach=smoothstep(.31,.62,texture2D(waves,vec2((U.x-time)*.32,feed.y*.31)).a+.11*churn.b-.17*age);
    pulse*=mix((.03+.76*residual)*detach,1.,smoothstep(.54,.83,core));
    float filmAlpha=outline*(.37+.64*threads+.27*spray+.31*(churn.a-.4))*pulse;
    float fringe=outline*(.23+.89*grains+.32*churn.b);
    coverage=mix(coverage,max(coverage*(1.-.37*edge),fringe),impact);
    coverage=mix(coverage,filmAlpha,film);
    float meet=1.-smoothstep(.958,1.012,age+.032*(abs(volume.x)-.47)+.041*(churn.a-.43)+.026*spray);
    coverage*=mix(meet,1.,film);
    float flecks=noise(local*vec2(56.,27.)+.73*churn.ba);
    float foamFraction=.44+.29*threads+.25*churn.a+.18*flecks+.19*(billow.b-.5);
    float fine=.74+.31*spray+.29*(flecks-.5)+.21*(churn.b-.5);
    if(stage==1.&&feed.y>2.5&&film>.5){
      // #76, #99 and #100 show the south face draining between
      // exposed ribs. Follow the parcels across the three wet flutes;
      // keep the discharge low, but don't switch off the whole fan.
      float lane=volume.x+.17*(churn.a-.5)+.14*(billow.b-.5)+.077*(strand.b-.5);
      float gap=min(abs(lane+.54),min(.88*abs(lane+.093),.69*abs(lane-.54)));
      float flute=1.-smoothstep(.03,.209,gap+.084*(.5-threads));
      float froth=.38*threads+.31*churn.b+.31*strand.a+.17*spray;
      float streak=smoothstep(.29,.81,froth+.48*(flute-.32)-.099*age);
      float edgeFade=1.-smoothstep(.72,1.,abs(volume.x)+.16*(churn.r-.5)-.077*volume.x);
      float thin=mix(.83,.066+.77*streak+.19*(flecks-.5),smoothstep(.04,.32,age));
      float fade=1.-.39*smoothstep(.49,.77,age);
      coverage=max(coverage,edgeFade*thin*fade);
      foamFraction=mix(foamFraction,.79+.21*streak,.61);
      fine+=.093*streak;
    }
    col=mix(col,mix(clearWater,foam,foamFraction)*fine,film);
  }
  // The rear face starts inside the rock. Reveal its underside only
  // after separating from the lip to prevent a second white horizon.
  if(back>.5)coverage*=smoothstep(.009,.143,U.x);
  if(p.x< -57.&&p.y<5.99&&U.y<2.24&&feed.w<1.5){
    float shade=(1.-smoothstep(1.39,2.24,U.y))*smoothstep(.17,.69,age)*(1.-smoothstep(.0,.94,stage));
    col*=mix(vec3(1.),vec3(.087,.184,.267),shade);
    coverage*=1.-.18*shade;
  }
  // The shelf in the lee of the south wall stays dark under the
  // aerated head. Vary the return streaks with the arriving foam.
  if(p.x< -55.&&feed.w>=0.&&U.y<1.29&&stage<1.){
    float slip=smoothstep(.21,.81,.43*strand.b+.37*billow.r+.21*spray+.16*(grains-.5));
    if(p.y<6.23&&feed.w<1.5&&age==0.){
      float rock=(1.-smoothstep(.44,1.29,U.y))*smoothstep(-.72,-.45,U.x)*(1.-smoothstep(-.27,.09,U.x));
      float retreat=1.-smoothstep(-.61,-.18,U.y+.18*(slip-.44));
      col=mix(col,clearWater*(.072+.092*slip)+foam*(.007+.078*slip*slip),rock*.96);
      col*=1.-retreat*.71;
      float trough=1.-smoothstep(.063,.261,abs(U.x+.426+.103*(strand.a-.46)));
      float pull=smoothstep(-1.94,-1.19,U.y)*(1.-smoothstep(-.06,.78,U.y));
      float wind=smoothstep(.435,.708,.46*billow.a+.33*strand.r+.36*root.b+.19*(grains-.48));
      col=mix(col,foam*(.38+.56*slip),trough*pull*wind*.8);
    }else if(U.y< -1.1){
      float shoulder=smoothstep(-2.41,-1.52,U.y)*(1.-smoothstep(.032,.132,age));
      float turn=(1.-smoothstep(-.071,.099,U.x))*smoothstep(-.51,-.32,U.x);
      float wet=feed.x*smoothstep(55.,55.94,-p.x)*(1.-smoothstep(-1.34,-1.09,U.y));
      col*=1.-wet*max(shoulder,turn*.69)*(.78-.26*slip);
    }
  }
  bool spillSkin=p.x> -7.8&&U.y< -9.43&&U.x>-.429&&feed.w>=0.&&stage<.5;
  if(spillSkin){
    // Fine slots on the south shoulder. At release the water is mostly
    // glass. Draw attached threads, then open pockets between them as
    // the fall accelerates. Use the same phase for both faces.
    float life=smoothstep(-.418,-.18,U.x);
    float branch=1.-smoothstep(-10.3,-10.11,U.y);
    float leave=smoothstep(-.068,.134,U.x);
    float caught=smoothstep(.097,.39,age);
    float entry=U.x-time;
    float thread=U.y+(.027+.079*age)*(strand.b-.5)+.018*(root.g-.5);
    float finger=noise(vec2(63.8*thread,2.7*entry+.47*root.a));
    float bit=noise(vec2(218.*thread+1.63*beads.b,48.2*entry+1.07*beads.r));
    float pulse=.39*finger+.21*bit+.27*beads.b+.23*strand.a+.16*spray;
    float limit=abs(volume.x+.59*(pulse-.51)+.38*(strand.b-.5));
    float centre=1.-smoothstep(.29,.963,limit);
    float faceY=abs(normalize(cross(dFdx(p),dFdy(p))).y);
    float cliff=(1.-smoothstep(.19,.64,faceY))*(1.-smoothstep(.0,.047,age));
    float aerate=smoothstep(.34,.819,pulse+.13*centre+.07*branch);
    float jet=clamp(.108+.17*branch+(.31+.43*branch)*caught+.67*aerate-.31*limit,.04,1.);
    float streak=smoothstep(.32,.662,pulse+.086*(finger-.42)+.08*branch);
    float shade=mix(.102,.94,streak);
    vec3 film=mix(clearWater*.52,foam,shade*.57+.23*bit);
    vec3 bright=mix(clearWater*.72,foam,jet)*(.76+.73*(bit-.42)+.62*(pulse-.54));
    vec3 water=mix(film,bright,leave);
    float bead=clamp(.27+.39*streak+.29*centre+.23*branch-.13*limit,.067,1.);
    float veil=mix(.46+.31*streak,bead,leave);
    float air=1.-smoothstep(.7,.98,age);
    coverage*=mix(1.,veil*(1.-.964*cliff),life*air);
    col=mix(col,water,life*air*(.37+.63*leave));
    if(age>.0){
      // The arc stretches the outside of the original stream by several
      // times its width. Resolve the cellular film there in metres,
      // keeping the launch clock common to the front and back faces.
      float peel=smoothstep(.097,.247,age);
      float rise=smoothstep(.15,.265,age)*(1.-smoothstep(.348,.458,age));
      float fall=smoothstep(.36,.553,age);
      float s=volume.x;
      float side=dot(vec2(-p.x,p.z),vec2(.585,.811));
      float x=mix(1.43*U.y+7.18,side,.69*peel*branch);
      vec2 sheet=vec2(24.34*x,14.71*entry);
      vec2 wave=texture2D(waves,sheet*.024).rg-.48;
      vec2 cell=sheet+.83*wave+.44*(droplets.ba-.45);
      float airCell=noise(cell);
      float pore=noise(cell*2.07+.83*wave);
      float tear=noise(cell*5.31+1.07*vec2(airCell,pore));
      float cord=noise(cell*vec2(3.7,.41)+.47*vec2(strand.b,beads.r));
      float pad=.39*airCell+.28*pore+.21*tear+.12*cord;
      float line=1.-smoothstep(.021,.119,abs(pad-.493+.13*(tear-.41)));
      float bubble=smoothstep(.404,.661,pad+.082*line+.11*(cord-.5));
      float coarse=smoothstep(.31,.697,pulse-.13+.19*airCell);
      float margin=s+.36*(airCell-.5)+.34*(coarse-.47)+.25*(cord-.5);
      float wear=smoothstep(.52+.14*rise,1.00,abs(margin));
      // A transparent core opens when the spray spreads at the bend.
      float hole=1.-smoothstep(.081,.514,abs(margin-.262+.29*(pore-.44)));
      float edge=1.-smoothstep(.57,.93,abs(s));
      float film=clamp(.079+.59*bubble+.45*line+.18*coarse,.0,1.);
      float beam=.059+.63*coarse+.21*cord+.17*bubble;
      float broken=film*(.69+.688*rise-.13*fall);
      float large=mix(beam,broken,peel);
      large*=1.-(.63*rise+.43*fall)*hole;
      large*=(1.-wear*.72)*(.34+.66*edge);
      float reach=smoothstep(.328,.457,age)*(1.-smoothstep(.456,.595,age));
      float fine=clamp(.041+.36*bubble+.26*coarse-.21*(1.-cord)+reach*(.34*bubble+.41*line),.025,.907);
      fine*=(.45+.65*edge)*(1.-.67*wear);
      float jitter=texture2D(grain,(vec2(66.71*side,73.09*entry)+vec2(1.51*tear,1.92*pore))/256.,-.79).r;
      float rim=smoothstep(-.13,.75,-s)*branch;
      float sprayEdge=smoothstep(.387,.746,.57*jitter+.29*cord+.41*tear-.063);
      large*=1.-peel*rim*(.73-.76*sprayEdge);
      float tail=smoothstep(.23,.352,age)*(1.-smoothstep(.43,.684,age));
      float toe=smoothstep(-.6,-.19,s+.32*(airCell-.47));
      large*=1.-.47*tail*toe;
      float loose=mix(fine,large,branch)*(1.-back*(.81-.21*edge));
      float zone=smoothstep(.009,.069,age);
      coverage=mix(coverage,loose,zone);
      float glow=clamp(.139+.28*pore+.27*line+.28*tear+.49*bubble,.13,1.09);
      float bright=mix(.5,1.,bubble)*(.62+.42*cord+.18*line);
      float flare=1.+branch*peel*(.18*rise+.21*line+.31*sprayEdge);
      col=mix(col,mix(clearWater*.31,foam*glow,bright)*flare,zone);
    }
  }
${southSkin}
  if(stage>.5&&p.x> -9.&&p.y>10.5&&feed.w>-.89&&age>.0){
    // Across the upper ledge the columns empty at different rates.
    // Small packets peel off the shallow channels much earlier. Keep
    // the dense core of the main arc intact as its edges break away.
    float spread=smoothstep(.051,.33,age);
    float thin=smoothstep(-3.6,-1.17,U.y)*(1.-smoothstep(2.48,5.2,U.y));
    float flood=smoothstep(1.,2.,stage);
    float across=U.y+.084*(strand.b-.5)+.19*age*(billow.g-.5);
    float knot=noise(vec2(38.1*across+.73*beads.r,114.6*q.x+strand.a));
    float fizz=.37*knot+.31*strand.a+.32*droplets.b+.23*spray;
    float clear=1.-smoothstep(.18,.68,fizz+.13*(grains-.5));
    float margin=smoothstep(.36,.97,abs(volume.x)+.26*(root.a-.5));
    float edge=clamp(.13+.56*thin+.51*margin,.0,1.);
    float near=1.-smoothstep(64.,109.,dist);
    float air=near*spread*(.73+.27*flood);
    float open=air*clear*edge;
    coverage*=1.-open*(.74+.19*clear);
    col*=1.+air*(.36*(fizz-.49)+.17*(knot-.5)-clear*(.33*thin+.28*flood));
    if(stage==2.&&feed.w>=0.){
      // Spring overflow in views 135 / 137. Fast flutes keep a white
      // core. Across the plates a thinner stream breaks into clear ribs
      // and short aerated packets, stretched by their own flight clock.
      float t=U.x-time;
      float lane=across+(.081+.19*age)*(droplets.b-.5)+.053*(root.a-.5);
      float rib=noise(vec2(5.1*lane,2.54*t+.37*billow.a));
      float speck=noise(vec2(12.7*lane+.56*strand.b,41.1*t+.58*beads.a));
      // Sample torn edges in physical metres as the narrow launch
      // sections open out. The vertical clock still follows gravity.
      float width=.69*p.z-.73*p.x;
      float sprayGrain=texture2D(grain,(vec2(35.6*width,137.4*t)+2.43*strand.ab+.82*beads.ba)/256.,-.43).r;
      float tuft=noise(vec2(14.6*width+.39*billow.b,36.2*t+.46*strand.a));
      float cells=.26*speck+.21*sprayGrain+.19*tuft+.17*droplets.a+.17*strand.b+.21*spray;
      float bubbles=smoothstep(.33,.66,cells+.29*(rib-.49));
      float load=smoothstep(.43,.91,core+.19*(rib-.51));
      float plates=smoothstep(-4.08,-2.38,U.y)*(1.-smoothstep(4.12,5.01,U.y));
      float flutes=smoothstep(.51,.76,core+.05*(rib-.47));
      float rim=1.-smoothstep(.063,.46,age);
      float farSpray=1.-near;
      float wash=smoothstep(.37,.99,age);
      float froth=clamp(.023+.25*bubbles+.22*flutes+.67*rim+.081*wash+.31*(speck-.5),.0,.97);
      float veil=.54+.28*load+.24*bubbles+.16*rim;
      float decay=clamp(.32+1.08*(cells-.49)+.31*(rib-.47)+.72*rim+.34*(sprayGrain-.49),.052,1.26);
      vec3 wet=mix(clearWater*.38,foam,froth)*decay;
      // The narrow southern groove carries a brighter tongue between
      // the paired dark folds. Tie its gaps to the same release time.
      float flute=1.-smoothstep(.052,.241,abs(lane-.66+.086*(tuft-.51)));
      float pulse=smoothstep(.15,.61,.67*cells+.41*speck+.31*(rib-.51));
      wet=mix(wet,foam*(.57+.31*tuft+.22*(sprayGrain-.5)),flute*pulse*(1.-.54*wash));
      float roll=smoothstep(.005,.105,age);
      float south=1.-smoothstep(-2.46,-.72,U.y);
      vec3 cloud=foam*(.47+.21*bubbles+.23*(speck-.51)+.21*(rib-.48));
      col=mix(col,cloud,.52*roll);
      col*=1.-roll*mix(.049+.131*(1.-bubbles),.43+.17*(1.-bubbles),south);
      col=mix(col,wet,plates*roll);
      col=mix(col,foam*(.81+.51*(speck-.5)),.45*farSpray*roll);
      float shoulder=smoothstep(-10.52,-9.15,U.y)*(1.-smoothstep(-7.29,-5.93,U.y));
      float rough=clamp(.067+.21*bubbles+.59*rim+.35*(rib-.47)+.39*(tuft-.52)
        +.31*(sprayGrain-.53)-.088*wash,.0,.88);
      col=mix(col,mix(clearWater*.34,foam,rough)*.78,roll*shoulder*.79);
      coverage=max(coverage,roll*shoulder*(.47+.45*tuft+.28*(sprayGrain-.5)));
      coverage=mix(coverage,clamp(veil,.07,1.)*(1.-.64*back),plates*roll);
    }
    if(stage==1.&&feed.w>=0.&&U.y>.31&&U.y<2.49){
      // Short bursts slip through the slot. Both faces must thin at
      // the same release time or the far face fills every gap again.
      float release=U.x-time;
      float pulse=noise(vec2(5.81*release,34.28+.81*U.y));
      float braid=noise(vec2(25.7*across+strand.a,9.2*release));
      float slip=.63*pulse+.31*braid+.19*fizz+.24*spray;
      float channel=step(1.48,U.y);
      float fray=abs(volume.x+.19*(pulse-.5)+.27*(billow.b-.51))+.29*(braid-.5);
      float heart=1.-smoothstep(.12,.92,fray);
      float thread=smoothstep(.37,.76,slip+.12*heart-.16*fray);
      float splash=smoothstep(.43,.78,fizz+.28*(knot-.5));
      float detach=smoothstep(.095,.51,age);
      float lace=clamp(.055+.84*thread+.32*splash+.21*heart,.0,1.);
      float mossSide=smoothstep(.24,.84,fray+.24*(.5-splash));
      float flake=smoothstep(.34,.71,.48*braid+.39*fizz+.26*(knot-.47)+.26*thread);
      lace*=1.-mossSide*(.57+.25*channel)*(1.-.79*flake);
      coverage=mix(coverage,max(coverage,.32*heart+.34*thread)*lace*(1.-.39*back),detach);
      col=mix(col,foam*(.63+.27*braid+.17*(knot-.5)),detach*(.46*heart+.24*thread));
      col*=1.+detach*(.21*thread+.19*splash+.42*(braid-.51)-.14-.11*channel);
    }
    if(stage==1.&&feed.w>=0.&&U.y>5.3){
      // The outside of the fan varies over several launch packets.
      // Individual droplets peel off the changing rim first.
      float release=U.x-time;
      float lump=noise(vec2(8.65*release+.32*strand.a,5.86*U.y));
      float rib=noise(vec2(23.4*release+.64*beads.b,15.7*across));
      float bubble=.41*lump+.28*rib+.31*fizz+.27*spray;
      float edge=smoothstep(.145,.46,volume.x+.25*(.52-lump));
      float worn=smoothstep(.051,.34,age)*edge;
      float cut=smoothstep(.34,.71,bubble-.15*volume.x);
      float wisps=smoothstep(.32,.76,.61*fizz+.32*knot+.19*spray);
      coverage*=1.-worn*(1.-cut*(.47+.49*wisps));
      col*=1.+worn*(.56*(bubble-.55)+.37*(knot-.48));
    }
  }
  if(stage==1.&&p.x> -9.&&feed.w>=0.&&U.y> -8.1&&U.y< -3.37&&U.x<.02){
    // The current turns down a steep sliver of the southern brink
    // before release. Sample that face in metres to avoid stretching
    // one streak from the horizontal water across the whole turn.
    float slope=abs(normalize(cross(dFdx(p),dFdy(p))).y);
    float fold=(1.-smoothstep(.075,.43,slope))*smoothstep(-.37,-.18,U.x);
    vec2 wall=vec2(-p.x+.45*p.z+.56*p.y,p.y+2.3*time);
    vec4 curl=texture2D(waves,wall*vec2(1.78,1.21)+.047*strand.ba);
    float ripple=noise(wall*vec2(58.2,39.5)+.73*curl.ba);
    float froth=.43*ripple+.34*curl.a+.23*curl.b+.19*spray;
    col=mix(col,foam*(.46+.86*froth),fold);
  }
  if(fringePass&&age==0.&&p.y>=6.8&&feed.w>=0.&&!spillSkin&&!sideSkin)discard;
  if((feed.w>=0.&&(age>0.||p.y<6.8))||skinPass||spillSkin||sideSkin){
    // Exactly one pass draws each fragment of the two free jets.
    // Sparse water transmits the rock and the falling strands behind it.
    if(fringePass){
      if(coverage>=.89||coverage<.035)discard;
      coverage=smoothstep(.035,.89,coverage);
    }else{
      if(coverage<.89)discard;
      coverage=1.;
    }
  }
  if(coverage<(fringePass&&primary>.5?.01:.095))discard;
  float peak=max(.001,max(max(col.r,col.g),col.b));
  float excess=max(0.,peak-.74);
  col*=1.-excess*excess/(peak*(.28+excess));
  gl_FragColor=vec4(air(col,ray,dist),coverage);
  #include <colorspace_fragment>
}`

