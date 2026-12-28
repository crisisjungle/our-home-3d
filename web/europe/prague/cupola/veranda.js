// 260/11, summer terrace. The paired lines of furniture and folded
// canopy are visible in the 2023 municipal overhead survey. The raised
// timber fence, corner braces and *open* valance are from V112.
import * as T from 'three'
import {masonry,mix} from '../vitus/mesh.js'
import seating from '../../tyn/cafe.json'
const {sin,cos,PI,abs,max}=Math
const a=.0524,c=cos(a),s=sin(a),x0=-643.52,z0=-136.131
const deckY=16.905,span=5.777,w=2.471
import {summer} from './calendar.js'
export {summer} from './calendar.js'
export const terraceLocal=(x,z)=>[c*(x-x0)+s*(z-z0),c*(z-z0)-s*(x-x0)]
const P=(u,y,v=0)=>[x0+c*u-s*v,y,z0+s*u+c*v]
export function terraceTop(x,z,ref,margin=0){
  if(x< -650.09||x> -637.047||z< -139.383||z> -132.97||!summer(ref))return -Infinity
  const [u,v]=terraceLocal(x,z)
  if(abs(u)>span+.159+margin||abs(v)>w+.09+margin)return -Infinity
  return 20.22-.31*abs(v)
}
// First row of six round tables follows the visible disks. Positions
// on the shaded half use the chair rings. Occupation is staged, using
// licensed sitting figures and seat offsets from the Týn School.
const stations=[-4.41,-2.687,-1.028,.604,2.336,4.155]
const diners={1:[41,11],3:[75,0],6:[21,51],9:[31,61],11:[85,15]}
const tables=[-1,1].flatMap((j,k)=>stations.map((u,i)=>[u+.055*k,j*(1.326+.017*sin(i)),diners[6*k+i]]))
const chairs=[]
for(const [u,v,pair]of tables){
  for(const side of [-1,1]){
    if(pair){
      const id=pair[side<0?0:1]
      chairs.push([u,v+side*seating.offsets[id],side,id])
    }else{
      for(const j of [-1,1])chairs.push([u+j*.349,v+side*.512,side])
    }
  }
}
export function terracePatrons(){
  return chairs.filter(row=>row.length===4).map(([u,v,k,id])=>{
    const [x,y,z]=P(u,deckY,v)
    return {x,y,z,yaw:-a+(k>0?PI:0),kind:1000+id,square:null,room:null,stopped:true,
      scale:1,summerSeat:true,offset:1.777*u+2.413*v,seated:true}
  })
}
function colour(hex,value=1){
  return new T.Color(hex).multiplyScalar(value).toArray()
}
const wood=colour(0x8f5434),stain=colour(0x714027),trim=colour(0xab7250),dark=colour(0x4d3528)
const iron=colour(0x373839),cream=colour(0xe5d8bd),linen=colour(0xd0a25e)
const stone=colour(0x938c76),sand=colour(0xe4c282)
const M='timber'
const steps=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
function frame(b){
  const end=span+.01
  for(let i=0;i<31;i++){
    const v=mix(-w,w,i/31)
    const rgb=colour(i%3?0x79503a:0x64402d,.728+.1*sin(i*4))
    b.prism(M,P,-end,end,deckY-.056,deckY,v,v+w*2/31-.004,rgb)
  }
  b.prism(M,P,-end,end,15.948,deckY-.045,-w,w,dark)
  function fence(f,l,r,n){
    for(let i=0;i<8;i++){
      const y=deckY-.124*(i+1)
      b.prism(M,f,l,r,y,y+.118,-.032,.054,[stain,wood,stain,stain][i%4])
    }
    for(let i=0;i<=n;i++){
      const x=mix(l,r,i/n)
      b.prism(M,f,x-.036,x+.036,deckY-.028,17.766,-.041,.04,wood)
      if(i&&i%4===0)b.prism(M,f,x-.021,x+.021,deckY+.047,18.434,-.079,-.021,stain)
    }
    for(const y of [deckY+.045,17.737])b.prism(M,f,l-.072,r+.072,y-.031,y+.042,-.072,.074,stain)
    // The amber backing is translucent in the May plate.
    b.grid('screen',1,1,(u,v)=>f(mix(l,r,u),mix(deckY+.08,17.702,v),-.004),null,colour(0x988367))
  }
  for(const k of [-1,1]){
    fence((u,y,d)=>P((span+d)*k,y,u),-w,w,18)
    for(const d of [-1,1])b.line(M,P(span*k,18.613),P(span*k,deckY+.015,d*.973),.034,5,wood)
  }
  fence((u,y,d)=>P(u,y,-w-d),-span,span,40)
  const back=(u,y,d)=>P(u,y,w+d)
  fence(back,-span,-2.319,12)
  fence(back,-1.224,span,25)
  for(let j=0;j<2;j++)b.prism(M,P,-2.318,-1.223,16.243,deckY-.151*(1+j),w+j*.224,w+(j+1)*.224,wood)
}
function roof(b){
  const Y=d=>20.089-.338*abs(d)
  for(const x of [-span,0,span]){
    b.prism(M,P,x-.045,x+.045,deckY,20.157,-.049,.049,wood)
    for(const k of [-1,1])b.line(M,P(x,19.056,0),P(x,Y(k*1.167)-.082,k*1.167),.037,5,stain)
  }
  for(const k of [-1,1]){
    const point=(u,v,h=0)=>{
      const d=(.119+2.319*v)*k
      return P((u-.5)*span*2,Y(d)+h-.047*sin(v*PI)-.014*sin(u*PI*6)**2,d)
    }
    for(let i=0;i<6;i++){
      b.grid('cloth',6,7,(u,v)=>point((i+u)/6,v),null,i%2?linen:sand)
      b.rail(M,steps(7,v=>point(i/6,v,-.013)),.017,4,stone)
    }
    b.rail(M,steps(7,v=>point(1,v,-.013)),.017,4,stone)
    b.line(M,point(0,1),point(1,1),.037,6,metallic)
    b.grid('cloth',85,1,(u,v)=>point(u,1,-.024-v*(.119+.031*sin(u*PI*24))),null,linen)
    b.line(M,point(0,0),point(1,0),.041,5,metallic)
  }
  const q=(u,y,d)=>P((2*u-1)*(span+.131),y,d)
  b.grid(M,1,2,(u,v)=>q(u,20.183+.07*sin(v*PI),.533*(v-.5)),null,colour(0xbdbbbb))
  b.prism(M,P,-span-.065,span+.065,19.971,20.181,-.108,.108,stain)
}
const metallic=colour(0x635849)
function furnishing(b){
  for(const [i,[u,v]]of tables.entries()){
    const [x,y,z]=P(u,deckY,v)
    b.lathe(M,x,y,z,[[.001,.171],[.025,.16],[.078,.055],[.62,.045],[.694,.199]],10,iron)
    b.lathe(M,x,y,z,[[.688,.003],[.688,.396],[.743,.402],[.749,.002]],18,colour(i%3?0x995634:0x9c603e))
    b.lathe(M,x,y,z,[[.749,.036],[.883,.041],[.89,.019]],6,cream)
  }
  for(const [u,v,side]of chairs){
    const Q=(i,y,d)=>P(u+i,deckY+y,v+d*side)
    b.prism(M,Q,-.206,.206,.429,.466,-.199,.193,colour(0xc9b390,.74))
    for(const j of [-1,1]){
      b.line(M,Q(j*.19,.0,.21),Q(j*.166,.466,.15),.017,4,dark)
      b.line(M,Q(j*.19,.0,-.202),Q(j*.166,.46,-.176),.017,4,dark)
      b.line(M,Q(j*.171,.467,.156),Q(j*.197,.818,.211),.018,5,cream)
    }
    const bar=(a,h)=>Q(.21*cos(PI*a),h+.081*sin(PI*a),.205+.053*sin(PI*a))
    b.grid(M,6,1,(a,v)=>bar(a,.593+.205*v),null,colour(0xccb797,.797))
    b.rail(M,steps(8,t=>bar(t,.804)),.019,4,cream)
  }
  // Green strip along the outer rail in the orthophoto.
  for(let i=0;i<9;i++){
    const x=(i-4)*1.165
    b.prism(M,P,x-.531,x+.531,17.574,17.723,-w-.097,-w+.086,stain)
    for(let j=0;j<7;j++){
      const a=x-.45+.15*j,z=-w+.066*sin(2.564*j+i)
      const [l,y,v]=P(a,17.727,z)
      const h=.139+.082*cos(2.73*j-i)
      b.lathe(M,l,y,v,[[-.037,.038],[.023,.138],[h,.034]],5,
        colour([0x45572e,0x687348,0x677741,0x33412b][(i+j)%4]))
    }
  }
}
export function veranda(){
  const group=new T.Group()
  const mat=(props={})=>new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,
    roughness:.847,metalness:.011,...props})
  const timber=mat(),screen=mat({transparent:true,depthWrite:false,opacity:.665})
  const cloth=mat({roughness:.983})
  const b=masonry(group,{timber,screen,cloth})
  frame(b)
  roof(b)
  furnishing(b)
  b.finish()
  group.name='Malostranské náměstí · letní zahrádka'
  group.userData.terrace={deckY,tables:tables.length,chairs:chairs.length,guests:terracePatrons().length}
  for(const mesh of group.children){
    mesh.name=mesh.name.replace('Vitus','Malostranské náměstí')
    mesh.castShadow=mesh.receiveShadow=mesh.material!==screen
    if(mesh.material===timber){
      timber.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 deckPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\ndeckPosition=position;')
        shader.fragmentShader='varying vec3 deckPosition;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 p=deckPosition-vec3(-643.52,16.905,-136.131);
          float inside=1.-smoothstep(4.63,5.95,abs(p.x));
          float depth=1.-smoothstep(1.32,2.466,abs(p.z));
          float wood=sin(148.*p.y+1.131*p.z+sin(4.83*p.x))*.034;
          outgoingLight*=.894-.479*inside*depth*(1.-smoothstep(1.71,3.14,p.y))+wood;
          #include <opaque_fragment>`)
      }
    }
  }
  function update(camera){group.visible=summer(camera?.userData?.ridge)}
  return {group,update}
}
