// Coordinates are read from the IPR orthophoto at a 0.04 m sample pitch,
// 673E, -151S. The southern stair run has narrower treads than the north.
import * as T from 'three'
import {tau,workshop,line} from '../inside/stone.js'
import granite from '../fabric/hus-granite.webp'
import pinks from '../fabric/hus-pinks.webp'
const center=[689.72,-135.11]
const border=[[809,475],[738,561],[663,629],[598,670],[531,699],[461,721],[397,731],[328,731],
  [263,722],[204,709],[151,715],[132,661],[105,586],[77,506],[63,453],[60,391],
  [69,338],[91,278],[121,228],[163,186],[209,150],[263,111],[318,97],[385,73],
  [442,67],[501,71],[571,87],[637,118],[686,157],[726,213],[752,269],[779,341],[801,411]]
const step=[[691,412],[674,435],[635,495],[582,551],[508,593],[443,613],[356,622],[278,612],[234,597],
  [211,586],[185,515],[166,449],[165,386],[187,324],[218,273],[265,225],[328,189],[387,173],
  [450,166],[513,174],[567,196],[612,231],[645,268],[666,312],[681,362]]
const benches=[[537,60],[670,132],[719,176],[749,221],[766,266],[778,313],[728,592],[698,626],
  [661,654],[615,680],[415,755],[363,762],[314,759],[264,754],[56,494],[51,448],[53,400],[93,259],
  [111,217],[192,126],[234,103],[311,84],[386,65]]
const toGrid=([x,z])=>[673+x*.04,-151+z*.04]
function contour(poly){
  const verts=poly.map(toGrid).map(([x,z])=>new T.Vector3(x,0,z))
  const curve=new T.CatmullRomCurve3(verts,true)
  const radius=curve.getSpacedPoints(640).map(v=>{
    const x=v.x-center[0],z=v.z-center[1]
    return [Math.atan2(z,x),Math.hypot(x,z)]
  }).sort((a,b)=>a[0]-b[0])
  const sample=[]
  for(let i=0;i<720;i++){
    const a=tau*i/720-Math.PI
    const n=radius.findIndex(p=>p[0]>a),j=n<0?0:n
    const [l,r]=radius[(j+radius.length-1)%radius.length],[e,w]=radius[j]
    sample.push(r+(w-r)*((a-l+tau)%tau)/((e-l+tau)%tau))
  }
  return a=>{
    const index=(a/tau+1.5)*720,l=Math.floor(index),d=index-l
    return sample[l%720]*(1-d)+sample[(l+1)%720]*d
  }
}
const garden=contour(border),stairs=contour(step)
const point=(a,r,y)=>[center[0]+r*Math.cos(a),y,center[1]+r*Math.sin(a)]
export function enclosure(x,z){
  const dx=x-center[0],dz=z-center[1]
  return Math.hypot(dx,dz)<garden(Math.atan2(dz,dx))+.42
}
export async function steps(prague,parent){
  const loader=new T.TextureLoader()
  const [stone,leaves]=await Promise.all([granite,pinks].map(p=>loader.loadAsync(p)))
  for(const t of [stone,leaves]){
    t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
  }
  const material=map=>new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
  const mats={granite:material(stone),flower:material(leaves),iron:material(null)}
  const m=workshop(mats,'扬·胡斯纪念碑 · 花池与石阶')
  const soil=(a,r)=>{
    const [x,,z]=point(a,r,0)
    return prague.ground(x,z)
  }
  const edges=a=>{
    const r=garden(a)
    return soil(a,r)+.226
  }
  const ground=(a,r)=>Math.max(soil(a,r)+.062,edges(a)+(7.984-edges(a))*Math.min(1,(garden(a)-r)/(garden(a)-stairs(a))))
  for(let i=0;i<144;i++){
    const a=i*tau/144,d=tau/144
    // Five staggered curved nosings. Terminate the middle tread before
    // the two braziers on square eastern and western stone blocks.
    const col=[0xc8c3b9,0xb8b6b0,0xd7d2cb,0xc6c2ba][(i*7)%4]
    const north=Math.sin(a+.343)<0
    const count=north?3:5
    const h=(8.789-7.91)/count
    const p=(k,y,r)=>point(k,stairs(k)-r,y)
    const start=a+.00043,end=a+d-.00043
    for(let j=0;j<count;j++){
      const low=7.91+h*j,high=low+h,r0=j*2.175/count,r1=(j+1)*2.175/count
      m.quad('granite',p(start,low-(j?.04:.72),r0),p(end,low-(j?.04:.72),r0),
        p(end,high,r0),p(start,high,r0),0xaaa6a0,.5,h)
      m.quad('granite',p(start,high,r0-.024),p(end,high,r0-.024),
        p(end,high,r1+.074),p(start,high,r1+.074),col,.49,.5)
      m.quad('granite',p(start,high-.034,r0-.024),p(end,high-.034,r0-.024),
        p(end,high,r0-.024),p(start,high,r0-.024),0xd8d5cc,.5,.04)
    }
    m.quad('granite',p(a,8.789,2.159),p(a+d,8.789,2.159),point(a+d,3.22,8.789),point(a,3.22,8.789),col,.45,3.4)
    const lip=(k,e,r)=>point(k,garden(k)-r,edges(k)+e)
    m.quad('granite',lip(a,-.55,0),lip(a+d,-.55,0),lip(a+d,.01,0),lip(a,.01,0),0xaeb1b0,.74,.47)
    m.quad('granite',lip(start,.012,0),lip(end,.012,0),lip(end,.012,.244),lip(start,.012,.244),0xdbd8d0,.72,.22)
    m.grid('granite',2,7,(u,v)=>{
      const k=a+d*u,r=stairs(k)-.1+(garden(k)-stairs(k)-.117)*v
      return [...point(k,r,ground(k,r)-.044),u*.72,v*4]
    },0x696541)
    // Front and inner bands have different flower colours in photograph
    // Jan_Hus_memorial,_Praha.jpg. Micro placement is an approximation.
    for(let j=0;j<22;j++){
      const m1=Math.sin(i*1259.2+j*92.3),m2=Math.cos(i*877.01+j*83.11)
      const k=a+d*((j*.381966+i*.37)%1)+m1*.0043
      const s=(j+.5+.41*m1)/22,f=s>.782
      const r=stairs(k)+.09+(garden(k)-stairs(k)-.444)*s
      const y=ground(k,r)-.018
      const h=(f?.171:.243)+.067*m2
      const path=(u,v)=>{
        const ang=k+u*.307/r,x=r+.311*v
        return point(ang,x,y+h*(1-.31*(u*u+v*v)))
      }
      const col=f?(m1<.2?0xffe4cd:0xfccdbc):s>.48?0x6eff99:0x689984
      m.grid('flower',2,2,(u,v)=>[...path(u*2-1,v*2-1),m1+u*.38,v*.92+m2,.91+m2*.195],col)
      if(j%3!==0)m.grid('flower',1,1,(u,v)=>[...point(k+.37*(u-.5)/r,r+.11*(u-.5)*m1,y+h*.67+(v-.25)*.16),
        m1+u*.31,v*.593+m2],col)
    }
  }
  const colour=0x747476
  for(const coords of [[193,510],[668,342]]){
    const [x,z]=toGrid(coords),a=-.342
    m.box('granite',x,7.768,z,1.834,1.381,1.881,0xb8b5ae,a)
    m.lathe('iron',x,z,[[9.14,.39],[9.18,.43],[9.33,.25],[9.41,.67],[9.51,.842],[9.54,.883],[9.57,.862],[9.493,.32],[9.469,.002]],32,0x514c42)
  }
  const curve=new T.CatmullRomCurve3(border.map(toGrid).map(([x,z])=>new T.Vector3(x,0,z)),true)
  const posts=curve.getSpacedPoints(48)
  for(let j=1;j<posts.length;j++){
    const {x,z}=posts[j],g=prague.ground(x,z)
    m.lathe('iron',x,z,[[.115,.066],[.232,.093],[.315,.073],[.839,.059],[.881,.075],[.924,.032],[.952,.001]]
      .map(([y,s])=>[y+g,s]),8,colour)
    const before=posts[j-1],gy=prague.ground(before.x,before.z)
    m.rib('iron',line(10,u=>[x+(before.x-x)*u,g+.842+(gy-g)*u-u*(1-u)*1.19,z+(before.z-z)*u]),.012,0x393735,4)
  }
  for(const [n,seat]of benches.entries()){
    const [x,z]=toGrid(seat),y=prague.ground(x,z)
    const a=Math.atan2(z-center[1],x-center[0]),c1=point(a-.025,garden(a-.025),0),c2=point(a+.025,garden(a+.025),0)
    const k=Math.atan2(c2[2]-c1[2],c2[0]-c1[0]),s=Math.sin(k),c=Math.cos(k)
    const at=(u,h,v)=>[x+c*u-s*v,y+h,z+s*u+c*v]
    for(let i=-1;i<=1;i++)m.box('iron',...at(0,.393,i*.145),1.661,.062,.128,0xb0a395,k)
    if(n<10||n>14)m.box('iron',...at(0,.634,.204),1.672,.203,.048,0xaba096,k)
    for(const j of [-.614,.614]){
      m.rib('iron',line(20,t=>at(j,.193+.212*Math.cos(t*tau),.225*Math.sin(t*tau))),.028,0x383d41,6)
      if(n<10||n>14)m.rib('iron',[at(j,.241,.19),at(j,.725,.241)],.021,0x555250,5)
    }
  }
  m.finish(parent)
}
