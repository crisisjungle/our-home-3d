// A shelf at the end of the canyon. Its top is level under the four screw
// feet, but erodes into individual ledges at the lip. All vertices are in the
// canyon's coordinate frame, including contact shadows, trees and flowers.
import * as T from 'three'
import {random,tau} from '../../web/outside-art.js'
import {strata,seaLevel,lighting} from '../../web/skylands/rock-surface.js'
import {berth,sill} from './route.js'
import {smooth} from '../iceland/cinema/tracks.js'

const [X,H,Z]=berth
const {sin,cos,min,max,hypot,abs,PI}=Math
const rx=40.7,rz=36,cx=-23,cz=17
const edge=a=>1+.032*sin(a*4+.8)+.036*sin(a*7-.24)+.022*cos(13*a-.63)+.011*sin(19*a)
export function meadow(x,z){
 const a=(x-cx)/rx,b=(z-cz)/rz
 const outer=hypot(a,b)/edge(Math.atan2(b,a))
 const grass=smooth(.97,1.92,max(abs(x)/6,abs(z+1.7)/8.86))
 const y=.48*sin(x*.31+z*.108)+.38*cos(.45*z-x*.17)+.21*cos(x*.61)+.084*sin(.83*z)
 return [outer,H+grass*(y+.014*max(0,z)-.67*smooth(.917,1,outer))]
}

const contact=`
float shelter(vec3 p){
  vec2 q=p.xz-craft.xz;
  float h=max(0.,craft.y-p.y-${sill});
  vec2 dist=abs(q)-vec2(3.97,5.82);
  float cover=length(max(dist,vec2(0.)))+min(0.,max(dist.x,dist.y));
  float penumbra=.38+h*.24;
  float ao=.83*(1.-smoothstep(-1.27,penumbra,cover))*exp(-h*.30);
  float tread=length((q+vec2(1.48,8.19))/vec2(1.12,2.05));
  ao=max(ao,.77*exp(-tread*tread-h*.83));
  // Soft boot prints, a longer cast shadow in the direction opposite the sun.
  vec2 toe=abs(q)-vec2(3.15,5.15);
  ao=max(ao,.94*exp(-dot(toe,toe)*1.74-h*1.5));
  vec2 s=q+sunDir.xz*(h+1.22)/max(.12,sunDir.y);
  s.x+=.19*s.y;
  float under=1.-smoothstep(3.79-penumbra,5.7+penumbra,abs(s.x));
  under*=smoothstep(-40.,-22.,s.y)*(1.-smoothstep(3.,7.6,s.y));
  return (1.-.58*under)*(1.-ao);
}`
function shelf(parent,uniforms){
 const rand=random(711),pos=[],ink=[],index=[],n=117
 let last
 const section=Array.from({length:n},(_,j)=>{
   const a=tau*j/n
   return [cos(a),sin(a),edge(a)+.018*(rand()-.5),a,rand()]
 })
 function ring(y,r,moss,ao,tier,under=0,top=false){
   const from=pos.length/3
   for(const [i,[a,b,f,theta,seed]] of section.entries()){
     const down=max(0,H-y)
     const randR=.083*sin(3*theta+down*.1)+.029*sin(9*theta+down*.043)+.052*(seed-.5)
     const k=r*(f+randR*smooth(0,19,down))+.009*(rand()-.5)*min(1,r*4)
     const x=cx+rx*a*k-.133*down,z=cz+rz*b*k+.04*down
     const basement=meadow(x,z)[1]
     const strata=.36*cos(theta*3+tier)+.48*sin(theta*5+down*.071)+.2*(seed-.5)
     const dy=(1-smooth(0,14,down))*(basement-H)+min(down*.1,2.9)*strata
     pos.push(X+x,top?basement:y+dy,Z+z)
     ink.push(.41+.36*seed+.12*cos(theta*6),moss,ao*(.76+.24*seed)-under)
     if(last!=null){
        const j=(i+1)%n
        index.push(last+i,from+i,from+j,last+i,from+j,last+j)
     }
   }
   last=from
 }
 ring(seaLevel-9,2.72,-.44,.56,0)
 for(const [j,drop] of [274,199,153,127,106,88,65,42,26,14,7.5].entries()){
    const r=1+.0033*drop+.062*sin(j*.54+.3)
    const step=min(2.1,.148*drop)
    ring(H-drop-step*2,r-.046,-.48,.74,j,.116)
    ring(H-drop-step,r+.02,-.39,.93,j)
    ring(H-drop,r+.036,j%3===1?.01:-.17,.98,j)
    ring(H-drop+step*.53,r-.043,-.33,.72,j,.093)
 }
 ring(H-5.8,.992,-.37,.72,3,.107)
 ring(H-4.5,1.017,-.46,.98,3)
 ring(H-3.1,1.019,-.28,.88,4)
 ring(H-2.78,.987,-.52,.66,4)
 ring(H-1.31,1.002,-.42,1,4)
 ring(H-.46,1.001,-.06,.95,4)
 ring(H-.18,.995,.26,1,5)
 for(let i=0;i<48;i++)ring(H,.985*(1-i/48),.46,1,5,0,true)
 const mid=pos.length/3
 pos.push(X+cx,meadow(cx,cz)[1],Z+cz);ink.push(.51,.46,1)
 for(let j=0;j<n;j++)index.push(last+j,mid,last+(j+1)%n)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('paint',new T.Float32BufferAttribute(ink,3))
 g.setIndex(index);g.computeVertexNormals()
 const m=strata(uniforms)
 m.fragmentShader=m.fragmentShader.replace('uniform vec4 mill;',contact+'\nuniform vec4 mill;')
   .replace('gl_FragColor=vec4(veil(col,p)',`
     vec3 bounce=vec3(.21,.147,.093);
     col+=bounce*base*(.67+.33*N.y);
     col=mix(col,col*vec3(.57,.777,1.187),grass);
     col*=shelter(p);
     col*=1.-.628*exp(-length((p.xz-vec2(${X-23}.0,${Z+3}.0))/vec2(6.,8.)));
     vec2 lampOffset=p.xz-vec2(${X}.0,${Z}.0);
     float lamp=exp(-length(lampOffset+vec2(2.62,6.17))*.42);
     col+=vec3(.35,.165,.028)*lamp*exp(-abs(p.y+1.39-craft.y));
     gl_FragColor=vec4(veil(col,p)`)
 const ledge=new T.Mesh(g,m)
 ledge.name='晚风台 · 砂岩与草甸';parent.add(ledge)
}
export function headland(scene){
 const root=new T.Group(),uniforms=scene.getObjectByName('流纹岩台地').material.uniforms
 root.name='晚风台';scene.add(root)
 shelf(root,uniforms);prairie(root,uniforms);hawthorn(root,uniforms)
 return root
}
// Low bent grass, little clumps of fireweed and white daisies. Rooted
// vertices don't slide when disturbed by the air under the descending hull.
function prairie(parent,uniforms){
 const rand=random(816),p=[],colors=[],blade=[],idx=[]
 const vertex=(x,y,z,tint,k,b)=>{
   p.push(X+x,y,Z+z);colors.push(tint.r*k,tint.g*k,tint.b*k);blade.push(b)
   return blade.length-1
 }
 const field=[0x8dbe42,0x5c962d,0xb7cc39,0xb2b22d,0x4b8f37,0xd8c852].map(a=>new T.Color(a))
 const blooms=[0xffae45,0xff6b4f,0xfff4cc,0xffeedd,0xffde36,0xfffafa].map(a=>new T.Color(a))
 const gold=new T.Color(0xff9626)
 const pick=a=>a[Math.floor(rand()*a.length)]
 function tuft(x,z,h,dye,flower){
   const [edge,y]=meadow(x,z)
   if(edge>.974)return
   const path=abs(x+1.48+.05*z+.04*z*z/4)
   if(z< -5.3&&path<1.34+.28*rand())return
   if(abs(x)<4.33&&abs(z)<6.03)return
   const bladeH=h*(.83+.36*rand()),height=flower?bladeH*1.52:bladeH
   const y1=y+height
   const dx=(rand()-.73)*height*.63,dz=(rand()-.5)*height*.59
   const a=tau*rand(),bx=cos(a)*(flower?.009:.027),bz=sin(a)*(flower?.009:.027)
   const j=vertex(x+bx,y-.068,z+bz,dye,.24,0)
   vertex(x-bx,y-.068,z-bz,dye,.25,0)
   vertex(x+dx-bx*.56,y+height*.59,z+dz-bz*.53,dye,.72,height*.29)
   vertex(x+dx+bx*.56,y+height*.59,z+dz+bz*.53,dye,.77,height*.29)
   const tx=x+dx*2.52,tz=z+dz*2.51
   vertex(tx,y1,tz,dye,1.05,height)
   idx.push(j,j+1,j+2,j,j+2,j+3,j+3,j+2,j+4)
   if(!flower)return
   const radius=.056+rand()*.079
   const tilt=.52+rand()*.83
   const petal=(r,t,lift,color,k)=>{
     const b=r*radius,q=b*sin(t)
     return vertex(tx+b*cos(t),y1+q*sin(tilt)+lift*radius,tz+q*cos(tilt),color,k,height)
   }
   const apex=petal(0,0,.08,gold,1.36)
   for(let i=0;i<6;i++){
      const b=a+tau*i/6
      const root=petal(.214,b-.36,.0,gold,.98)
      petal(.214,b+.69,.0,gold,.95)
      const start=petal(.192,b,.0,flower,.89)
      petal(.837,b-.39,.19,flower,1.13)
      petal(1,b-.01,.23,flower,1.26)
      petal(.83,b+.39,.17,flower,1.16)
      idx.push(apex,root,root+1,start,start+1,start+2,start,start+2,start+3)
   }
 }
 for(let i=0;i<17900;i++){
   const x=15-rand()*58,z=rand()*47-21
   const wash=.53+.22*sin(x*1.96+z*.48)+.18*sin(x*.48-z*1.43)
   const h=(.143+rand()*.204)*(.72+.54*wash)
   const base=pick(field),flower=wash>.39&&rand()<.057?pick(blooms):null
   for(let k=0;k<8;k++)tuft(x+.39*(rand()-.5),z+.42*(rand()-.5),h,rand()<.66?base:pick(field),k<3?flower:null)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('tint',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('weight',new T.Float32BufferAttribute(blade,1));g.setIndex(idx)
 const m=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:`
    uniform float seconds;
    uniform vec3 craft;
    attribute vec3 tint;
    attribute float weight;
    varying vec3 dye,point;
    void main(){
      vec3 p=position;
      vec2 radial=p.xz-craft.xz;
      float dist=length(radial);
      float slip=seconds-${83.17}-.084*(dist-4.7);
      float gust=.56*sin(.812*p.x+1.7*seconds+.141*p.z)+.27*cos(.41*p.x-.38*p.z+2.18*seconds);
      float ring=exp(-5.3*slip*slip)*exp(-.068*dist);
      vec2 wind=vec2(.43*gust-.16,.23*sin(p.x*1.368-seconds*1.26+p.z*.9))+.98*radial/(.43+dist)*ring;
      p.xz+=weight*wind;
      p.y-=weight*min(.53,.125*dot(wind,wind));
      dye=tint;point=p;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,fragmentShader:lighting+contact+`
    varying vec3 dye,point;
    void main(){
      float sun=cloud(point.xz*.33+vec2(.29,-.13)*seconds);
      vec3 c=dye*(vec3(.253,.305,.34)+vec3(1.11,.66,.24)*(.31+.83*sun));
      c*=shelter(point);
      gl_FragColor=vec4(veil(c,point),1.);
    }`})
 const stems=new T.Mesh(g,m)
 stems.name='崖边的花草';parent.add(stems)
}

// Wind-shaped hawthorn, with greens lifted by the sunset. The mesh is
// batched locally to preserve parallax between the limbs and the distant mill.
function hawthorn(parent,uniforms){
 const rng=random(379),point=[],normal=[],color=[],weight=[]
 const up=new T.Vector3(0,1,0),ball=new T.IcosahedronGeometry(1,1)
 const origin=new T.Vector3(X-24,meadow(-24,4)[1],Z+4)
 const base=(x,y,z)=>new T.Vector3(x,y,z).add(origin)
 function bake(model,center,rotation,scale,dye,sway=0){
   const {position:p,normal:n}=model.attributes
   const rgb=new T.Color(dye),v=new T.Vector3()
   for(let j=0;j<p.count;j++){
     v.fromBufferAttribute(p,j).multiply(scale).applyQuaternion(rotation).add(center)
     point.push(v.x,v.y,v.z)
     const k=1+.089*sin(.33*v.z+.83*v.x+2*v.y)
     v.fromBufferAttribute(n,j).divide(scale).applyQuaternion(rotation).normalize()
     normal.push(v.x,v.y,v.z)
     color.push(k*rgb.r,k*rgb.g,k*rgb.b);weight.push(sway)
   }
 }
 function limb(a,b,r,w){
   const start=base(...a),end=base(...b),v=end.clone().sub(start)
   const mesh=new T.CylinderGeometry(w,r,v.length()+.08,8).toNonIndexed()
   const q=new T.Quaternion().setFromUnitVectors(up,v.normalize())
   bake(mesh,start.lerp(end,.5),q,new T.Vector3(1,1,1),0x77432a)
   mesh.dispose()
 }
 limb([0,-.51,0],[-.47,3.36,.1],.61,.37)
 limb([-.47,3.26,.1],[-2.35,6.92,.17],.4,.19)
 limb([-2.26,6.71,.17],[-5.75,8.14,.48],.215,.025)
 limb([-.46,2.62,.1],[.64,4.85,-.5],.23,.162)
 limb([.61,4.81,-.5],[3.05,5.95,-1.21],.18,.063)
 limb([-1.67,5.68,.23],[-.19,8.83,1.09],.176,.033)
 limb([-2.02,6.28,.28],[-3.87,8.9,-1.96],.16,.042)
 limb([-1.39,5.02,.1],[-3.61,5.98,.94],.135,.031)
 function cluster(x,y,z,r,i){
   for(let j=0;j<12;j++){
     const a=tau*j/12,s=r*(.34+.43*rng())
     const v=base(x+r*.81*cos(a),y+s*(rng()-.39),z+r*.66*sin(a))
     const q=new T.Quaternion().setFromEuler(new T.Euler(.14*rng(),4.8*rng(),-.19+.38*rng()))
     const d=[0x588e41,0x7ea032,0xb3b833,0x89ad2a,0x608f38][(i+j)%5]
     bake(ball,v,q,new T.Vector3(s*1.54,s,s*1.12),d,1)
   }
 }
 cluster(-4.57,8.98,-.54,2.87,2);cluster(-.45,8.52,.74,2.27,1)
 cluster(2.82,6.32,-.88,1.76,3);cluster(-4.24,6.32,1.22,1.82,4)
 for(let i=0;i<83;i++){
    const x=-38+48*rng(),z=-16+34*rng()
    const [ed,h]=meadow(x,z)
    if(ed>.97||abs(x)<6.37||x>0&&z>-.84)continue
    const r=.22+.69*rng()**3
    const rock=i%3===0
    const paint=rock?0x925d40:i%2?0x719635:0x507b29
    const q=new T.Quaternion().setFromEuler(new T.Euler(rng(),3*rng(),rng()*.1))
    bake(ball,new T.Vector3(X+x,h+.07,Z+z),q,new T.Vector3(r*1.34,r*(rock?.51:.82),r),paint,rock?0:.33)
 }
 ball.dispose()
 const g=new T.BufferGeometry()
 for(const [name,row,size] of [['position',point,3],['normal',normal,3],['dye',color,3],['weight',weight,1]]){
   g.setAttribute(name,new T.Float32BufferAttribute(row,size))
 }
 const m=new T.ShaderMaterial({uniforms,vertexShader:`
    uniform float seconds;
    attribute vec3 dye;
    attribute float weight;
    varying vec3 p,n,base;
    void main(){
     p=position;n=normal;base=dye;
     float a=p.x*.65+p.z*.41;
     p.x+=weight*(.152*sin(a+seconds*1.54)+.076*cos(.65*p.x-2.23*seconds));
     p.y+=weight*.073*cos(a+seconds*1.61);
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,fragmentShader:lighting+`
    varying vec3 p,n,base;
    void main(){
      vec3 N=normalize(n);
      float height=smoothstep(${H}.0,${H+10}.0,p.y);
      float key=.5+.5*dot(sunDir,N);
      float rim=1.-max(0.,dot(N,normalize(cameraPosition-p)));
      float leaf=cloud(4.5*p.xy+2.3*p.z);
      vec3 irradiance=vec3(.387,.348,.41)*(.787+.369*N.y);
      irradiance+=vec3(1.47,.754,.23)*(.124+.98*key*key+pow(rim,2.)*.57);
      vec3 col=base*irradiance*(.64+.43*height)*(.72+.62*leaf);
      gl_FragColor=vec4(veil(col,p),1.);
    }`})
 const tree=new T.Mesh(g,m)
 tree.name='山楂树';parent.add(tree)
}
