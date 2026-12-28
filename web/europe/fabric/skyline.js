// Long-lens approach, 2.88–6.56 s in reference 44880. Correct the rounding
// introduced by photogrammetry on the nearest four roof planes. Points
// measured on the 1024×576 reference are intersected with the IPR planes.
// This produces actual triangles at different depths, never a screen image.
import * as T from 'three'
import registration from '../../../scripts/europe/prague/registered.json'
import {workshop} from '../inside/stone.js'
import data from './planes.json'
import track from './track.json'
const {p,look,up,pos}=registration.ref44880
const vector=a=>new T.Vector3().fromArray(a)
const eye=vector(p),forward=vector(look).sub(eye).normalize(),vertical=vector(up),side=forward.clone().cross(vertical)
function point(u,v,depth){
  return eye.clone().addScaledVector(forward,depth).addScaledVector(side,depth*(u-512)/pos[6])
    .addScaledVector(vertical,depth*(288-v)/pos[6]).toArray()
}
const distance=(name,x,y)=>{
  if(typeof name==='number')return name
  const [a,b,c]=data.planes[name]
  return 1000/(c+(x-512)*a+(y-288)*b)
}
const paper=0xe3dbcc,porcelain=0xfffcf1,rust=0x954133,iron=0x32231d
const add=(a,b,k)=>a.map((n,i)=>n+k*b[i])
const between=(p,q,u)=>p.map((n,i)=>n+u*(q[i]-n))
export function rectifiedRoofs(prague){
  const group=new T.Group()
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,flatShading:true})
  // A very small modulation preserves the stone and painted metal tooth.
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vertexWorld;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvertexWorld=position;')
    s.fragmentShader='varying vec3 vertexWorld;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 q=(vertexWorld.xz+vertexWorld.y*vec2(.37,.77));
      float tooth=fract(sin(dot(floor(q*21.),vec2(12.491,77.132)))*786.142);
      diffuseColor.rgb*=.904+.14*tooth;
    `).replace('#include <opaque_fragment>',`
      // Recover the warm front fill from the overcast reference.
      
      float clay=smoothstep(.15,.26,diffuseColor.r-diffuseColor.g);
      
      float mixIn=step(1600.,cameraPosition.z)*smoothstep(.88,1.5,hemisphereLights[0].skyColor.r);
      vec3 lit=mix(outgoingLight,diffuseColor.rgb*1.15,.84);
      lit=mix(lit,lit*vec3(.915,.90,1.025),clay);
      outgoingLight=mix(outgoingLight,lit,mixIn);
      #include <opaque_fragment>
    `)
  }
  const k=workshop({rock:material},'布拉格南侧 · 实拍校准前景')
  const face=(a,b,c,d,tone)=>k.quad('rock',a,b,c,d,tone)
  const rib=(a,b,r,c)=>k.rib('rock',[a,b],r,c,5)
  function on(id,u,v,lip=0){
    return point(u,v,distance(id,u,v)-lip)
  }
  function plane(id,corners,offset,tone){
    const list=corners.map(([x,y])=>on(id,x,y,offset))
    face(...list,tone)
    return list
  }
  function line(id,x,y,u,v,bias,r,col){
    rib(on(id,x,y,bias),on(id,u,v,bias),r,col)
  }
  function board(id,x,y,X,Y,bias,col){
    const a=[[x,y],[X,y],[X,Y],[x,Y]]
    plane(id,a,bias,col)
  }
  // Measurements are per roof, including the different seam directions.
  // Where the original map has sufficient resolution it remains visible.
  function roof(id,corners,offset,tone,count,transverse,joint){
    let [a,b,c,d]=plane(id,corners,offset,tone)
    if(transverse)[a,b,c,d]=[a,d,c,b]
    for(let i=0;i<count;i++){
      const t=(i+.5)/count
      const start=between(a,b,t),end=between(d,c,t)
      rib(start,end,joint,id==='near'?0x682e25:id==='mid'?0x904534:id==='redTop'?0x802f1d:0x6e3324)
      if(transverse){
        const step=1.24/count
        const P=between(a,b,t+step*.25),Q=between(d,c,t+step*.25)
        rib(P,Q,joint*.58,0x9b5943)
      }
    }
  }
  roof('left',[[206,480],[350,502],[211,602],[24,580]],.24,0x915543,18,true,.046)
  roof('red',[[414,494],[651,519],[615,557],[366,533]],.20,0x944431,7,true,.032)
  roof('mid',[[293,520],[445,548],[377,603],[172,596]],.26,0xb26341,30,false,.008)
  roof('near',[[657,470],[1080,511],[984,625],[530,568]],.23,0x97473b,55,false,.017)
  line('near',657,469,1082,510,.32,.088,0xad492d)
  line('near',657,468,1082,509,.32,.022,0xd18665)
  line('mid',293,520,445,548,.32,.075,0xb15739)
  line('left',206,480,350,502,.4,.082,0x864234)
  // Rooflight curb, glass and metal surrounds. Dimensions follow the
  // four edges on the actual slope and shorten in perspective.
  function skylight(id,x,y,w,h,lane,base=.45){
    const points=[[x,y],[x+w,y+1],[x+w-lane,y+h+1],[x-lane,y+h]]
    const corners=plane(id,points,base,0x577580)
    const lower=points.map(([u,v])=>on(id,u,v,base-.15))
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face(lower[i],lower[j],corners[j],corners[i],0x302622)
      rib(corners[i],corners[j],.038,0x2e251e)
    }
    rib(corners[2],corners[3],.071,0x554a3f)
  }
  skylight('near',602,539,11,19,28)
  skylight('near',644,543,11,21,30)
  skylight('near',711,554,10,20,25)
  skylight('near',799,564,11,24,25)
  skylight('left',102,560,10,19,33)
  skylight('left',136,565,11,21,34)
  skylight('red',430,512,11,12,17)
  skylight('red',463,516,10,13,15)
  // Walkway and ascending iron footholds, visibly raised from the tiled roof.
  function rail(x,y,X,Y,width,height,count){
    const at=(u,z,h)=>add(on('near',x+(X-x)*u,y+(Y-y)*u+z,.43),[0,1,0],h)
    for(const s of [-1,1])rib(at(0,s*width,height),at(1,s*width,height),.031,0x542b20)
    for(let i=0;i<=count;i++){
      const t=i/count
      rib(at(t,-width,height),at(t,width,height),.042,0x643129)
      if(i%2===0)for(const s of [-1,1])rib(at(t,s*width,-.07),at(t,s*width,height),.017,0x45261a)
    }
  }
  rail(675,485,980,517,2,.20,55)
  rail(739,590,848,497,4,.24,21)
  for(const [x,y] of [[797,511],[830,517]]){
    const a=on('near',x,y,.61)
    k.lathe('rock',a[0],a[2],[[a[1]-.15,.213],[a[1]+.12,.16],[a[1]+.19,.087],[a[1]+1.21,.087],[a[1]+1.23,.105],[a[1]+1.24,.02]],9,0x82382a)
  }
  // Small snow stops visible in aligned rows on both low pitches.
  for(const [key,u,v,c,dx,dy] of [['mid',310,534,7,21,3.1],['near',618,552,7,20,2.44]]){
    for(let j=0;j<c;j++){
      const p=on(key,u+dx*j,v+dy*j,.46),b=add(p,[0,1,0],.146)
      rib(p,b,.022,0x56281d)
      rib(b,add(b,side.toArray(),.067),.027,0x653125)
    }
  }
  // The dark roof behind the white chimney pots has raised sheet joints.
  plane('black',[[362,433],[438,430],[476,517],[328,513]],.29,0x263334)
  for(let i=0;i<=9;i++)line('black',362+i*8.4,432-.25*i,328+16*i,513,.37,.033,0x111615)
  line('black',362,432,438,430,.44,.094,0x202220)
  // Use the surveyed depth at each stack for all its faces. Rim profiles,
  // concrete caps and nested flue liners have separate depths.
  function stack(index,x,y,w,h,cheek=5,pots=0,col=paper){
    const d=data.stacks[index][2]-.68
    const R=w*d/pos[6]
    const lo=x+Math.max(0,-cheek),hi=x+w-Math.max(0,cheek)
    const A=point(lo,y,d),B=point(hi,y+.39,d)
    const C=point(hi+cheek,y-1,d+R*.72),D=point(lo+cheek,y-1,d+R*.72)
    const down=[0,-h*d/pos[6],0],tops=[A,B,C,D],low=tops.map(a=>add(a,down,1))
    for(let j=0;j<4;j++){
      const u=(j+1)%4
      face(low[j],low[u],tops[u],tops[j],j===0?col:j===1?0x9a9288:0x8b8476)
    }
    const center=between(A,C,.5),rim=tops.map(q=>between(center,q,1.135))
    const top=rim.map(q=>add(q,[0,1,0],.07))
    for(let j=0;j<4;j++)face(rim[j],rim[(j+1)%4],top[(j+1)%4],top[j],0x63584d)
    face(...top,0x514d47)
    for(let j=0;j<pots;j++){
      const q=between(between(A,B,(j+.5)/pots),between(D,C,(j+.5)/pots),.3)
      const r=Math.min(.108,R/(pots+2)*.41),y=q[1]
      k.lathe('rock',q[0],q[2],[[y,r],[y+.47,r],[y+.485,r*1.16],[y+.51,r*1.16],[y+.51,r*.72]],9,0xa2998f)
    }
  }
  stack(0,95,520,20,28,5,2)
  stack(1,116,504,24,36,-5)
  stack(3,207,471,39,13,6)
  stack(4,294,506,35,24,6,3,0xf7efe7)
  stack(5,316,481,42,51,10,4)
  stack(6,342,512,26,23,-7,0,0xe9e4d2)
  stack(7,395,474,31,34,9,2)
  stack(8,475,489,34,47,9,3,0xfdf7ec)
  stack(9,523,455,23,34,-5,4,0xaaa093)
  stack(10,576,462,21,31,5,4,0xb2aa9a)
  stack(11,572,495,37,24,11,4)
  stack(12,417,529,43,27,13,0,0xfff9e8)
  stack(13,501,522,27,22,6,2)
  stack(15,753,460,44,24,8,0,0xf3f1eb)
  stack(16,916,478,45,20,8)
  stack(17,968,483,44,20,9)
  stack(18,409,344,17,30,3,4)

  // Mansard and window axes follow the corner building, changing
  // direction where the two fitted façade planes intersect.
  roof('farLeft',[[-78,331],[158,328],[165,377],[-78,379]],.45,0x7c3825,9,true,.046)
  roof('farLeftB',[[158,328],[343,325],[389,369],[165,377]],.38,0x944c37,8,true,.043)
  roof('gold',[[419,350],[552,348],[544,402],[373,393]],.52,0x813e2b,11,true,.04)
  roof('redTop',[[553,366],[716,366],[731,406],[545,403]],.55,0xae4428,14,false,.055)
  line('cream',365,405,720,407,1.75,.174,0x95533b)
  line('cream',544,403,722,405,1.81,.156,0x86321b)
  for(const [key,x,X,y,Y] of [['wallLeft',-4,160,378,377],['wallLeftB',159,366,377,371]]){
    plane(key,[[x,y],[X,Y],[X,Y+33],[x,y+33]],1.66,0x7e3f2b)
    plane(key,[[x,y+33],[X,Y+33],[X,Y+94],[x,y+99]],1.34,0xddc9aa)
    for(const [v,r,tone] of [[0,.31,0x42332d],[3,.14,iron],[32,.18,0x392f28],[36,.12,0xfff0cf],[61,.078,0x9e8d78]]){
      line(key,x,y+v,X,Y+v,2.16,r,tone)
    }
  }
  function windows(key,x,y,w,h,d,style=0){
    board(key,x-w*.58,y-1,x+w*.58,y+h+1,d,0xf7e9ce)
    board(key,x-w*.5,y,x+w*.5,y+h,d+.12,0x292828)
    line(key,x-w*.62,y-1,x+w*.62,y-1,d+.16,.13,0xccb794)
    line(key,x-w*.57,y+h,x+w*.57,y+h,d+.16,.115,0xc4ad8d)
    if(style!==1)line(key,x-w*.5,y+h*.29,x+w*.5,y+h*.29,d+.14,.065,paper)
    for(const f of (style===1?[-.34,-.17,0,.17,.34]:style===2?[-.16,.16]:[0])){
      line(key,x+f*w,y,x+f*w,y+h,d+.15,.064,0xf2e6d2)
    }
  }
  for(const x of [7,43,78,119,154,192,216,235,255,276,304,321,340,357]){
    const t=Math.max(0,(x-161)/205),a=x<=161?'wallLeft':'wallLeftB'
    windows(a,x,388-7*t,x<=193?15:9,17-3*t,2.74,x<=193?2:0)
    windows(a,x,423-9*t,x<=193?16:10,15,2.13,x<=193?2:0)
    windows(a,x,454-10*t,x<=193?15:9,15,2.08,x<=193?2:0)
  }
  for(const [key,x,X,y,Y] of [['farLeft',23,103,353,373],['farLeftB',210,281,351,370],['farLeftB',281,354,348,367]]){
    board(key,x,y,X,Y,4.3,0xe6dbc5)
    line(key,x-4,y,X+4,y,4.67,.251,0x65402e)
    for(let j=0;j<2;j++)windows(key,x+(.27+j*.45)*(X-x),y+5,(X-x)*.315,11,4.88,1)
  }
  for(const x of [390,421,454,490,523,565,602,639,679,708]){
    windows('cream',x,421+Math.abs(620-x)*.018,14,19,2.52)
  }
  for(const [a,b,c,d] of [[367,397,400,399],[400,399,429,399],[429,399,448,387],[448,387,469,383],[469,383,489,390],[489,390,506,400],[506,400,544,401]]){
    line('cream',a,b,c,d,3.46,.23,porcelain)
    line('cream',a,b+2.2,c,d+2.2,3.38,.12,rust)
  }
  // Stepped face of the small gable.
  for(const [i,w] of [[0,11],[5,7],[10,5],[15,3.5],[20,2.1]]){
    board('cream',704-w,394-i,704+w,401-i,5.14,porcelain)
  }
  for(const y of [394,389,384])line('cream',701,y,701,y+5,5.27,.158,0x5a3928)
  // Small skylights along the reddish mansard slopes.
  for(const x of [8,119,152,191]){
    const key=x<160?'farLeft':'farLeftB'
    const a=x<160?3:-3.7
    plane(key,[[x,362],[x+6,362],[x+6-a,367],[x-a,367]],.76,0x739097)
  }
  // The neighbouring white façade has a raised cornice and a dark band.
  for(const x of [803,866,923,983])windows('white',x,449,24,25,1.75)
  line('white',891,408,1036,409,1.91,.488,0x4a5051)
  k.finish(group)
  group.name='南侧远眺 · 城堡与屋脊'
  group.visible=false
  prague.group.add(group)
  return camera=>{group.visible=camera.position.z>1600}
}

export const duration=(track.last-track.first)/track.rate
export function tracking(seconds){
  const u=T.MathUtils.clamp(seconds,0,duration)*track.rate/track.step
  const j=Math.min(track.keys.length-2,Math.floor(u))
  const row=between(track.keys[j],track.keys[j+1],u-j)
  return {eye:row.slice(0,3),target:row.slice(3,6),up:row.slice(6,9),fov:row[9]}
}
