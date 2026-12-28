import * as T from 'three'
import {shoreArmour} from './causeway.js'
import {rock,surfaceVertex} from './light.js'
import {random} from '../outside-art.js'

// Grundarfjörður, the western breakwater. t runs from the head to the
// town. The 1991 orthophoto fixes the centre and width. ArcticDEM's 2 m
// mosaic gives relative heights above the adjacent water, not a tide gauge.
const E=1556.05,N=-214.6,S=.17,C=Math.sqrt(1-S*S)
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const drift=t=>-2.35*smooth((t-39)/31)
const radius=t=>3.34+.53*smooth((t-7)/32)+.88*smooth((t-48)/16)
const grade=t=>2.46+.12*smooth((t-28)/17)+.94*smooth((t-40)/30)
const east=(t,r)=>E+S*t+C*r
const north=(t,r)=>N-C*t+S*r

export function townBank(parent,lattice){
  const e=1520,n=-180,nx=81,ny=141,h=new Float32Array(nx*ny),rnd=random(19910722)
  for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){
    const x=e+i,z=n-j,y=parent.sample(x,z)
    const t=S*(x-E)-C*(z-N),r=C*(x-E)+S*(z-N)-drift(t)
    const side=Math.max(0,Math.abs(r)-radius(t))
    const d=Math.hypot(side,Math.max(0,-1.07*t))
    const crown=grade(t)-.739*d-.036*Math.abs(r)+(.055+.17*smooth(side))*(rnd()-.5)
    // All four boundaries retain the bay's original heights. The track
    // meets the old road without changing its position or the houses.
    h[k]=y+Math.max(0,crown-y)*(1-smooth((t-67)/16))
  }
  return lattice(e,n,nx,ny,1,h)
}

// The centre track fades into OSM way 203731710. Both sides of the
// further shoreline keep the parent shader, including all four joins.
export function townSurface(mat){
  if(!mat?.isShaderMaterial)return mat
  return new T.ShaderMaterial({uniforms:mat.uniforms,vertexShader:surfaceVertex,fragmentShader:rock+`
  void main(){
    if(cameraPosition.y<0.&&p.y<0.)discard;
    vec3 ray=p-cameraPosition;float dist=length(ray);ray/=dist;
    vec3 normal=normalize(N);
    vec3 c=atmoRock(p,normal,dist);
    vec2 d=vec2(-p.x,p.z)-vec2(${E},${N});
    float t=dot(d,vec2(${S},-${C}));
    float r=dot(d,vec2(${C},${S}))+2.35*smoothstep(39.,70.,t);
    vec2 q=vec2(r,t)+p.y*vec2(.482,-.211);
    float grain=noise(q*14.7),fine=noise(q*39.8),powder=texture2D(grass,q*.67).r;
    float flake=texture2D(basalt,q*.38).r,chip=texture2D(crags,q*.41).g;
    float radius=3.34+.53*smoothstep(7.,39.,t)+.88*smoothstep(48.,64.,t);
    float verge=abs(r)+.39*(grain-.5)+.27*(chip-.33);
    float rubble=smoothstep(radius-1.49,radius+.25,max(verge,2.98-t));
    float end=1.-smoothstep(54.,r>0.?73.:65.,t);
    float top=mix(1.21,radius+4.67,end);
    float mask=(1.-smoothstep(71.,75.,t))*(1.-smoothstep(top-.21,top+1.16,verge));
    float dry=smoothstep(.17,1.28,p.y+.32*grain+.28*flake);
    float wheel=(1.-smoothstep(.12,.5,abs(verge-.84)))*smoothstep(4.,17.,t);
    vec3 road=mix(vec3(.096,.086,.076),vec3(.173,.151,.117),wheel+.33*smoothstep(35.,73.,t));
    vec3 gravel=mix(road,vec3(.036,.033,.032)*(.53+.47*dry),rubble);
    gravel*=.21+.62*flake+.35*powder+.46*grain+.38*fine+.28*chip;
    gravel*=.54+.86*noise(q*3.23)+.29*(fine-.5);
    gravel+=vec3(.091,.084,.078)*smoothstep(1.14,1.43,grain+fine*.56+powder*.34)*(1.-.76*rubble);
    float ao=1.-.49*rubble-.21*(1.-smoothstep(.4,.66,grain+.39*chip+.25*fine));
    vec3 n=brokenNormal(normal,p,.142*flake+.046*grain+.041*chip+.023*fine);
    // The iron cap casts a soft footprint on the gravel below.
    vec3 light=sunDir/max(.22,sunDir.y);
    vec2 uv=vec2(r-3.07,t+.48)+vec2(-dot(light.xz,vec2(${C},-${S})),
           -dot(light.xz,vec2(${S},${C})))*max(.0,3.14-p.y);
    float shade=(1.-smoothstep(.79,1.14,abs(uv.x)))*(1.-smoothstep(2.45,2.86,abs(uv.y)));
    ao*=1.-.25*shade;
    vec3 local=surface(gravel,n,.92-.79*shade)*ao*shipShadow(p,craft,flying);
    c=mix(c,local,mask);
    gl_FragColor=vec4(air(c,ray,dist),1.);
    #include <colorspace_fragment>
  }`})
}

// Position of individual armour stones is inferred. These share the
// measured-slope, buried foot and distance ranges of the Route 54 armour.
export function townSpur(b,ground,obstacle,scene,uniforms){
  const rnd=random(20150628),bank=shoreArmour(uniforms),rows=new Map()
  const level=(t,r)=>ground.elevation(east(t,r),north(t,r))
  function extent(t,r,w,d,top){
    obstacle(east(t,r),north(t,r),w,d,top,C,S)
  }
  const colors=[0x564f46,0x655f56,0x4d4843,0x706358,0x555052,0x4d4848,0x665a52]
  function stone(t,r,scale){
    const y=level(t,r)
    if(y<-.48)return
    const size=scale*(.52+.54*rnd()),height=size*(.27+.345*rnd())
    const base=[],rim=[],head=[],m=5+(rnd()<.47?1:0),a0=rnd()*6.28
    const dx=Math.sin(a0),dz=Math.cos(a0)
    const w=size*(.49+.29*rnd()),d=size*(.35+.24*rnd())
    const dh=(level(t+.27,r)-level(t-.27,r))/.54,dr=(level(t,r+.27)-level(t,r-.27))/.54
    let top=-Infinity
    for(let i=0;i<m;i++){
      const a=(i+(rnd()-.5)*.42)*6.283185/m
      const x=w*Math.sin(a),z=d*Math.cos(a)
      const u=dx*x-dz*z,v=dx*z+dz*x
      function point(scale,k){
        const b=t+u*scale,s=r+v*scale,h=y+.77*scale*(dh*u+dr*v)+k
        top=Math.max(top,h)
        return [-east(b,s),h,north(b,s)]
      }
      base.push(point(.87+.21*rnd(),-height-.29))
      rim.push(point(.87+.25*rnd(),height*(.21+.41*rnd())))
      head.push(point(.29+.39*rnd(),height*(.63+.36*rnd())))
    }
    if(top<-.07)return
    bank.rock(base,rim,head,colors[Math.floor(rnd()*colors.length)],size)
    const i=Math.floor(t/3),j=Math.floor(r/3),id=i*32+j,row=rows.get(id)
    if(!row||top>row.top)rows.set(id,{t:3*i+1.5,r:3*j+1.5,top})
  }
  for(const side of [-1,1]){
    for(let t=-.28;t<74;t+=.58+.25*rnd()){
      for(let d=-.53;d<5.25;d+=.53+.18*rnd()){
        const s=t+(rnd()-.5)*.75,r=drift(s)+side*(radius(s)+d+(rnd()-.5)*.6)
        const end=side>0?72:61
        const clear=smooth((s-end+5)/7)
        if(rnd()>clear&&d<5.25-.16*Math.max(s-54,0))stone(s,r,1.12)
      }
    }
  }
  for(let r=-6.8;r<=6.8;r+=.54+.18*rnd())for(let t=-.49;t>=-4.76;t-=.61+.2*rnd()){
    stone(t+(rnd()-.5)*.58,r+(rnd()-.5)*.52,1.07)
  }
  for(let i=0;i<1060;i++){
    const t=rnd()*66,r=drift(t)+(rnd()>.5?1:-1)*(radius(t)-.92+4.61*rnd())
    stone(t,r,.21+.39*rnd())
  }
  const rocks=bank.mesh()
  rocks.name='格伦达菲厄泽 · 镇西堤石'
  rocks.userData.prepareArrival=true
  scene.add(rocks)
  for(const {t,r,top} of rows.values())extent(t,r,3.34,3.34,top+.04)
  b.frame([-E,N],-C,S,()=>{
    // Small cantilever and marker poles visible in four June 2015 views.
    // Bearings constrain their positions, the section sizes are estimates.
    const iron=0x53342b
    for(const r of [2.37,3.77]){
      b.slab(r,2.86,-.47,.17,.225,5.28,iron)
      b.slab(r,1.15,1.76,.23,1.76,.23,iron)
      b.slab(r,.1,-.81,.21,2.8,.23,0x3c3635)
      const brace=(x,y,t)=>[r+x,y,t]
      b.quad(brace(-.064,1.04,-.89),brace(.064,1.04,-.89),brace(.064,2.88,-2.58),brace(-.064,2.88,-2.58),iron)
      b.quad(brace(-.064,1.28,-.89),brace(.064,1.28,-.89),brace(.064,2.88,-2.77),brace(-.064,2.88,-2.77),iron)
      for(const x of [-.064,.064]){
        b.quad(brace(x,1.04,-.89),brace(x,1.28,-.89),brace(x,2.88,-2.77),brace(x,2.88,-2.58),iron)
      }
    }
    for(let j=0;j<4;j++)b.slab(3.07,1.73,2.91-.29*j,1.9,.81+.18*j,.303,0x554037)
    for(let i=0;i<24;i++)b.slab(3.07,3.074,-3.02+.22*i,1.86,.081,.207,i%4===1?0x604a42:0x624a40)
    extent(-.04,3.09,2.12,6.26,3.17)
    for(const t of [8.1,28.5,48.3,56.4,60.5,65.1,69.9]){
      const r=drift(t)+2.3,y=level(t,r)-.2,tall=t<50,h=tall?5.44:.99,w=tall?.054:.081
      b.tube(r,y,t,w,w*.78,h,tall?0x87817a:0x4d4136,6)
      extent(t,r,.2,.2,y+h+.01)
    }
  })
}
