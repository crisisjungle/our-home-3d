import * as T from 'three'
import {batch,random,tau} from '../outside-art.js'
import {lighting} from './rock-surface.js'
import {nursery} from './rock-view.js'

const {cos,sin}=Math
const station=[-330,418]

function shape(kind,coarse){
  const pts=[],normal=[],idx=[]
  const plant=kind==='fan'
  // The bottom of a bush sits just below its shelf. Tree roots start below
  // the canopy sample because the rim itself is rough and slightly sloped.
  function ring(n,j,r,y,dx,dz,trunk=false){
    const first=pts.length/3
    for(let i=0;i<n;i++){
      const a=tau*i/n+.33*j
      const noise=1+.086*sin(i*2.45+1.16*j)
      const x=cos(a),z=sin(a)
      pts.push(dx+r*noise*x,y+r*.104*sin(a*3.+j),dz+r*z)
      normal.push(x,trunk?-3:j===0?-.61:j===1?.07:j===2?.83:3,z)
      if(j>0){
        const k=first+i,l=first+(i+1)%n
        idx.push(k-n,k,l,k-n,l,l-n)
      }
    }
    if(j===0)for(let i=1;i<n-1;i++)idx.push(first,first+i,first+i+1)
    if(j===3)for(let i=1;i<n-1;i++)idx.push(first,first+i+1,first+i)
  }
  if(plant){
    ring(coarse?3:5,0,.067,-.17,0,0,true)
    ring(coarse?3:5,1,.043,.66,.053,.04,true)
  }
  const h=plant?.43:0,k=plant?.55:1,n=coarse?4:plant?7:5
  ring(n,0,.23,h-.11*k,.02,.043)
  ring(n,1,plant?.50:.64,h+(coarse?.49:.33)*k,.044,.015)
  if(!coarse)ring(n,2,plant?.364:.47,h+.78*k,.09,.012)
  ring(n,3,coarse?.20:.095,h+1.03*k,.082,.059)
  if(plant&&!coarse){
    ring(4,0,.074,.28,-.24,0)
    ring(4,1,.221,.445,-.274,.04)
    ring(4,2,.175,.58,-.25,-.01)
    ring(4,3,.02,.67,-.255,0)
    ring(4,0,.041,.45,.21,.19)
    ring(4,1,.202,.63,.27,.21)
    ring(4,2,.15,.805,.262,.22)
    ring(4,3,.054,.86,.246,.24)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geo.setIndex(idx)
  return geo
}

function foliageMaterial(uniforms){
  return new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      uniform float seconds;
      varying vec3 vColor,p,N;
      varying float leaf;
      void main(){
        vec4 origin=instanceMatrix[3];
        vec3 q=position;
        float detail=sin(origin.x+origin.z+5.*position.z+24.*position.y);
        q.xz*=1.+.14*detail;
        q.y+=.066*detail;
        q.x+=.027*max(0.,q.y)*sin(1.7*seconds+origin.z*.33+position.y*2.);
        p=(instanceMatrix*vec4(q,1.)).xyz;
        leaf=step(-2.,normal.y);
        N=normalize(mat3(instanceMatrix)*vec3(normal.x,max(-1.,normal.y),normal.z));
        vColor=mix(vec3(.11,.051,.024),instanceColor*(.62+.44*position.y+.12*detail),leaf);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:lighting+`
      varying vec3 vColor,p,N;
      varying float leaf;
      void main(){
        vec3 normal=normalize(N);
        float speck=noise((p.xy+vec2(p.z*1.31,p.z*.55))*.97);
        float clumps=cloud(p.xz*.31+vec2(.3,-.3)*p.y);
        float rough=cloud(p.xy*1.6+vec2(.54,-.61)*p.z);
        float light=smoothstep(-.42,1.,dot(normal,sunDir)+.18*(speck-.5));
        vec3 color=vColor*(.40+.37*speck+.44*clumps+.43*rough);
        color*=ambient()*(.61+.32*normal.y)+sunColor()*light*sunVis(p+normal*2.4)*craftShadow(p);
        color+=vec3(.067,.092,.014)*leaf*light*light;
        color+=vec3(.124,.145,.028)*leaf*smoothstep(.71,.92,clumps+.17*speck)*light;
        gl_FragColor=vec4(veil(color,p),1.);
        #include <colorspace_fragment>
      }`
  })
}

export function plantCanyon(group,uniforms,trees,map){
  const rng=random(9388),fan=[],bush=[],leaves=[]
  const palette=[0x337749,0x287764,0x4e9136,0x83b33d,0x488c44,0x8fba4c,0x247057,0x2e8055,0xc9bd39]
  for(const [x,y,z,r,cap] of trees){
    if(Math.hypot(x-station[0],z-station[1])<35)continue
    if(cap&&map.heightAt(x,z)>y+r*.8)continue
    const tree=cap&&r>7&&rng()>.26
    const h=r*(tree?1.31:cap?.78:.9)
    const width=h*(tree?.79:cap?1.1:1.44)*(.63+.63*rng())
    const tint=cap&&rng()<.072?(rng()>.48?0xe36548:0xf2ab27):palette[Math.floor(rng()*palette.length)]
    const a=[x,y-.56,z,width,h,tint,rng()*tau]
    ;(tree?fan:bush).push(a)
    map.crown(x,y+1.13*h,z,.97*width)
    const radius=.84*width
    leaves.push([x,y+(tree?.74:.57)*h,z,radius*.67])
  }
  const mat=foliageMaterial(uniforms)
  const shrubs=nursery(group,bush,mat,'雾岸灌丛',coarse=>shape('bush',coarse))
  const crowns=nursery(group,fan,mat,'扇冠树',coarse=>shape('fan',coarse))
  return {leaves,show(visible,eye){shrubs(visible,eye);crowns(visible,eye)}}
}

// The western ledge is a wind-powered bell station. Its sail and the
// little bronze bells below turn in opposite directions.
export function windStation(group,uniforms,map){
  const [x,z]=station,y=map.heightAt(x,z)+.75
  const base=new T.Group()
  base.position.set(x,y,z);base.rotation.y=2.49;base.name='风铃站';group.add(base)
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms,
    vertexShader:`attribute vec3 tint;
      varying vec3 color,p;
      void main(){
        color=tint;p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:lighting+`varying vec3 color,p;
      void main(){
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        float l=smoothstep(-.18,.98,dot(n,sunDir));
        float glow=step(.43,color.r)*step(color.b,.086)*step(.2,color.g);
        float tooth=noise((p.xy+vec2(.8,1.1)*p.z)*2.);
        vec3 lit=color*(ambient()*(.69+.31*n.y)+sunColor()*(.09+l*.84));
        lit*=.92+.14*tooth;
        lit+=color*glow*(.28+.79*lightMix.y);
        lit*=craftShadow(p);
        gl_FragColor=vec4(veil(lit,p),1.);
        #include <colorspace_fragment>
      }`
  })
  const b=batch(),sail=batch(),chimes=batch()
  const wood=0x754027,brass=0xe49523,white=0xffefbf,ink=0x28465b,peach=0xd63922,fern=0x2b8c86
  const {tube,slab,quad,tri}=b
  for(let j=0;j<5;j++)tube(0,-17.52+j*3.61,0,20.-.76*j,19.-.76*j,3.68,j===4?wood:0x84533b,16)
  for(let j=0;j<14;j++){
    const d=17.31+j*.86,h=1.65-.68*j
    slab(0,h-1.14,d,5.2,1.14,1.2,wood)
    slab(0,h-.13,d,5.5,.21,1.23,white)
    for(const s of [-1,1])slab(s*2.75,h,d,.26,1.29,.3,wood)
  }
  tube(0,.35,0,17.5,17.5,1.,ink,16)
  tube(0,1.35,0,17,17,.68,white,16)
  tube(0,2,0,13.,7.8,40.3,white,16)
  for(let j=0;j<4;j++){
    const r=12.7-1.22*j
    tube(0,5+j*9.6,0,r+.5,r+.31,1.06,j===1?peach:ink,16)
    for(let i=0;i<10;i++){
      const a=tau*i/10
      const pt=(u,h,d)=>[sin(a+u)*(r+d),h+6+j*9.6,cos(a+u)*(r+d)]
      quad(pt(-.105,.0,.015),pt(.105,0,.015),pt(.105,5,-.5),pt(-.105,5,-.5),ink)
      quad(pt(-.072,.43,.07),pt(.072,.43,.07),pt(.072,4.7,-.448),pt(-.072,4.7,-.448),brass)
    }
  }
  slab(0,1.42,12.91,5.5,6.75,.56,wood)
  slab(0,1.58,13.19,4.6,6.21,.23,fern)
  for(let j=0;j<6;j++)slab(-1.9+j*.76,2.,13.33,.091,5.68,.12,ink)
  for(const s of [-1,1]){
    tube(2.62*s,1.58,15.75,.21,.18,5.46,wood,7)
    slab(1.34*s,7.2,14.4,2.72,.46,3.9,s<0?peach:fern)
    b.pebble(.42*s,3.91,13.54,.21,.21,.19,brass)
  }
  tube(0,27,0,11.8,11.8,1.7,fern,16)
  for(let i=0;i<20;i++){
    const a=tau*i/20,c=cos(a),s=sin(a)
    tube(11.*s,28.68,11.*c,.17,.17,2.2,ink,6)
    const point=(k,h)=>[11*sin(a+k),h,11*cos(a+k)]
    quad(point(0,30.68),point(.315,30.68),point(.315,31.02),point(0,31.02),white)
    if(i!==0)tube(16*s,1.67,16*c,.29,.24,2.13,wood,7)
    if(i>0&&i<19){
      const rail=k=>[16*sin(a+k),3.7,16*cos(a+k)]
      const A=rail(0),B=rail(tau/20)
      quad(A,B,[B[0],3.45,B[2]],[A[0],3.45,A[2]],peach)
    }
  }
  tube(0,41,0,9.7,9.7,1.45,ink,20)
  tube(0,42,0,10.3,4.24,6.75,peach,20)
  tube(0,48.7,0,4.24,.56,8,peach,20)
  tube(0,48.35,0,4.92,4.71,.54,brass,20)
  tube(0,56.72,0,.72,.25,5.6,brass,9)
  b.pebble(0,58.5,0,1.65,1.65,1.65,brass)
  tri([0,61.9,0],[10.,60.6,0],[0,59.4,0],peach)
  slab(0,36,11,3.4,3.2,10.9,wood)
  // The lower terrace has two strings of signal flags. Tie the ends
  // into the outer posts; leave the approach to the stairs clear.
  for(const sign of [-1,1]){
    const point=t=>[sign*(8.+t*23.),6.45-4.6*sin(t*Math.PI)-2*t,14.+9*t]
    const [u,h,v]=point(1),[a,k,c]=point(0)
    tube(u,-22,v,.26,.16,22+h,wood,8);tube(a,1.,c,.18,.11,k-1.,wood,7)
    for(let j=0;j<14;j++){
      const A=point(j/14),B=point((j+1)/14),C=point((j+.5)/14)
      quad(A,B,[B[0],B[1]-.11,B[2]],[A[0],A[1]-.11,A[2]],wood)
      C[1]-=2.4;C[2]-=.63
      tri(A,B,C,[fern,peach,brass,white][j%4])
    }
  }
  for(let i=0;i<5;i++){
    const a=tau*i/5
    const p=(r,d,z=.0)=>[sin(a)*r+cos(a)*d,cos(a)*r-sin(a)*d,z]
    const cross=(r,R,w,W,h,c)=>sail.quad(p(r,w,h),p(R,W,h),p(R,W+.42,h+.16),p(r,w+.42,h+.16),c)
    cross(0,28,0,0,.0,wood)
    for(let j=0;j<6;j++){
      const a=7+j*3.32,b=a+3.32
      sail.quad(p(a,0),p(b,0),p(b,4.4,.88),p(a,4.4,.88),j===4||j===5?peach:white)
      sail.quad(p(a,-.42),p(a,4.55,1.),p(a+.31,4.55,1.),p(a+.31,-.42),brass)
    }
    cross(7,27,4.4,4.4,.86,wood)
    const x=13.44*sin(a),z=13.44*cos(a)
    const anchor=(u,r,h)=>[sin(a+u)*r,h,cos(a+u)*r]
    chimes.quad(anchor(-.025,11.,.7),anchor(-.025,13.61,.7),anchor(.025,13.61,.7),anchor(.025,11.,.7),wood)
    chimes.quad(anchor(0.,11.,.7),anchor(0.,13.61,.7),anchor(0.,13.61,.42),anchor(0.,11.,.42),wood)
    chimes.tube(x,-1.5,z,.09,.09,2.1,brass,5)
    chimes.tube(x,-2.62,z,.92,.40,1.18,brass,8)
    chimes.tube(x,-2.78,z,1.,1.,.24,brass,8)
    chimes.pebble(x,-2.91,z,.38,.38,.38,ink)
  }
  sail.pebble(0,0,.36,3.22,3.22,1.7,ink)
  sail.pebble(0,0,1.16,2.47,2.47,1.77,brass)
  sail.pebble(0,0,2.64,.82,.82,.82,peach)
  const fixed=new T.Mesh(b.geometry(),mat),rotor=new T.Mesh(sail.geometry(),mat),bells=new T.Mesh(chimes.geometry(),mat)
  rotor.position.set(0,37.6,16.);bells.position.y=27.3
  base.add(fixed,rotor,bells)
  map.crown(x,y+62.5,z,17.6)
  map.crown(x,y+4.,z,21.)
  for(let j=0;j<=10;j++){
    for(const s of [-1,1]){
      const p=base.localToWorld(new T.Vector3(s*(8.+j*2.3),7,14.+.9*j))
      map.crown(p.x,p.y,p.z,2.6)
    }
    const q=base.localToWorld(new T.Vector3(0,4,18.+j*1.14))
    map.crown(q.x,q.y,q.z,3.8)
  }
  // Reserve the full swept disk, irrespective of the angle at spawn.
  for(let j=-28;j<=28;j+=2){
    const q=base.localToWorld(new T.Vector3(j,37.6+Math.sqrt(29**2-j**2),16.))
    map.crown(q.x,q.y+1.,q.z,4.)
  }
  uniforms.mill={value:new T.Vector4(x,z,cos(base.rotation.y),sin(base.rotation.y))}
  fixed.updateWorldMatrix(true,false)
  const shade=fixed.geometry.clone().applyMatrix4(fixed.matrixWorld)
  return {shade,tick(t){rotor.rotation.z=.216*t+.41;bells.rotation.y=-.153*t}}
}
