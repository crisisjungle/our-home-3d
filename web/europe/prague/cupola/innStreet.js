// U Mecenáše and the adjoining climber. Local u increases uphill and
// d points into the street. Depth measured from the swept wall of 261/10.
import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {frame,masonry,mix} from '../vitus/mesh.js'
import {rgb,tint,block,trimTips} from '../karmelitska/stone.js'
import houses from '../karmelitska/arcades.json'
import vineFile from './vine.bin'
import plan from './shop.json'
import shopMap from './shop.webp'
import vineMap from './vine.webp'
const {start,end}=houses.at(-1),line=frame(start,end)
const {cos,sin,PI,min,max,abs,hypot}=Math
const F=(u,y,d=0)=>line(u,y,d-.10060532-.04351051*u)
import {wetMay as may} from './calendar.js'
const tau=2*PI
function climber(tex,night){
 const bytes=unzlibSync(vineFile)
 const [n,len]=new Uint32Array(bytes.buffer,bytes.byteOffset,2)
 const a=new Uint16Array(bytes.buffer,bytes.byteOffset+8,8*n)
 const s=new Int16Array(a.buffer,a.byteOffset,a.length)
 const pos=new Float32Array(3*n),uv=new Float32Array(4*n),edge=new Float32Array(n)
 for(let j=0;j<n;j++){
  pos[3*j]=s[8*j]/4096-627
  pos[3*j+1]=s[8*j+1]/4096+17
  pos[3*j+2]=s[8*j+2]/4096-135
  for(let k=0;k<4;k++)uv[4*j+k]=a[8*j+3+k]/65534
  edge[j]=(a[8*j+7]-32767)/32767
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(pos,3))
 geo.setAttribute('vineUV',new T.BufferAttribute(uv,4))
 geo.setAttribute('trim',new T.BufferAttribute(edge,1))
 geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,a.byteOffset+a.byteLength,len),1))
 geo.computeVertexNormals()
 // Two local projections on a continuous, closed surface. Derive
 // view weights per vertex. Favour the side in view for occluded tips.
 const mat=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{herb:{value:tex},night},toneMapped:false,
   vertexShader:`
    attribute vec4 vineUV;
    attribute float trim;
    varying vec4 vStrip;
    varying float vMix;
    varying float vLight;
    void main(){
      vec2 at=normalize(cameraPosition.xz-position.xz);
      float spin=smoothstep(-.175,.08,at.x);
      vMix=clamp(spin+trim,0.,1.);
      vStrip=vineUV;
      vLight=.88+.17*dot(normal,normalize(vec3(-.21,.89,-.28)));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    uniform sampler2D herb;
    uniform float night;
    varying vec4 vStrip;
    varying float vMix;
    varying float vLight;
    void main(){
      vec3 colour=mix(texture2D(herb,vStrip.xy).rgb,texture2D(herb,vStrip.zw).rgb,vMix);
      gl_FragColor=vec4(colour*mix(vec3(vLight),vec3(.189,.161,.172),night),1.);
      #include <colorspace_fragment>
    }`
 })
 const mesh=new T.Mesh(geo,mat)
 mesh.name='262/9 · loubinec'
 mesh.castShadow=true
 return mesh
}

const {points,board,zones}=plan
const M='plaster',decor='shop',flame='wick'
const forged=rgb(0x211e21),band=rgb(0x403e3c),cup=rgb(0x784d39)
const ochre=rgb(0x8a5a38),wood=rgb(0x67422a),white=rgb(0xc9c6b3)
const chalk=rgb(0x9a8f84),brass=rgb(0xa27b4f)
const bark=rgb(0x36342a),fir=rgb(0x25342b)
const lit=rgb(0xffc588)
const A=(n,fn)=>Array.from({length:n},(_,j)=>fn(j))
const grade=(walk,u,d)=>{
 const [x,,z]=F(u,0,d)
 return walk(x,z)
}
function patch(key,u,v){
 const [x,y,w,h]=zones[key]
 return [(x+.5+u*(w-1))/768,(y+.5+v*(h-1))/1024]
}
function picture(b,key,f,c,w,lo,hi,d,shade=1){
 b.grid(decor,1,1,(u,v)=>f(c+w*(u-.5),mix(lo,hi,v),d),(u,v)=>patch(key,u,1-v),shade)
}
function rod(b,u,h,d,r,H,colour,sides=6){
 const [x,,z]=F(u,0,d)
 b.post(M,x,z,r,h,H,sides,colour)
}
function fruit(b,key,at,r,height,c,n=7){
 const [x,y,z]=at
 b.lathe(key,x,y,z,[[-height,.004],[-height*.617,r*.8],[.16*height,r],
     [.736*height,.718*r],[height,.003]],n,c)
}
function glaze(b){
 // Last two street-facing windows of the neighbouring house. Recessed
 // glass and slim glazing bars, following their real opening and arch.
 const h=houses.at(-2),ax=frame(h.start,h.end)
 const f=(u,y,d=0)=>ax(u,y,d+h.d)
 const [lo,hi,a,centres]=h.rows[0]
 for(const [j,x]of centres.slice(-2).entries()){
   picture(b,j?'sixth':'fifth',f,x,2*a-.002,lo+.002,hi-.002,-.094,.87)
   block(b,f,x,.045,lo+.003,hi,-.089,-.054,white)
   for(const sign of [-1,1])block(b,f,x+sign*(a-.017),.031,lo,hi,-.095,-.057,chalk)
   for(const h of [lo+.458,lo+.885,lo+1.374]){
     block(b,f,x,a*2,h-.009,h+.008,-.093,-.058,white)
   }
   block(b,f,x,a*2,lo+1.334,lo+1.393,-.089,-.042,white)
 }
}
const wallDepth=u=>mix(points[0][2],points[2][2],(u-points[0][0])/(points[2][0]-points[0][0]))
const lightY=u=>mix(points[0][1],points[2][1],(u-points[0][0])/(points[2][0]-points[0][0]))
const seats=[[2.377,-.617],[3.305,-.582],[4.806,-.713],[5.927,-.682]]
const boards=[[2.109,3.721,-.221,.416],[4.483,5.217,-.313,.377],[5.818,6.497,-.295,.411]]
function lanterns(b,walk){
 for(const [u,y,d]of points.slice(0,3)){
  const [x,,z]=F(u,0,d)
  rod(b,u,grade(walk,u,d)-.035,d,.024,y-.086,forged)
  const turn=PI/4
  b.lathe(M,x,y,z,[[-.084,.021],[-.067,.059],[-.046,.053]],4,forged,turn)
  b.lathe(flame,x,y,z,[[-.046,.05],[.031,.092]],4,lit,turn)
  b.lathe(M,x,y,z,[[.027,.096],[.037,.123],[.053,.124],[.091,.044],[.104,.012]],4,forged,turn)
  for(const a of [-1,1])for(const s of [-1,1])
   b.line(M,[x+a*.038,y-.046,z+s*.038],[x+a*.067,y+.032,z+s*.067],.007,4,band)
 }
 // Bamboo screening behind the wrought-iron edge. Leave no gap in
 // the measured street edge. The covered pedestrian lane is behind it.
 const edge=(u,y,t=0)=>F(u,lightY(u)+y,wallDepth(u)+t)
 for(let i=0;i<6;i++){
  const l=points[0][0]+1.058405*i,r=l+1.058405,x=.5*(l+r)
  // Do not extend beyond the two conifers.
  block(b,edge,x,1.0584,-1.493,-.222,-.082,-.026,tint(cup,.468))
  for(let j=0;j<4;j++)for(const side of [-.019,-.084]){
   picture(b,'mat',edge,l+.1323+.2646*j,.265,-1.47,-.248,side,side<-.07?.683:.97)
  }
  block(b,edge,l,.037,-1.472,-.211,-.11,-.064,forged)
  block(b,edge,x,1.076,-1.402,-1.353,-.11,-.019,band)
  b.line(M,edge(l,-1.336,-.106),edge(r,-.265,-.106),.014,5,band)
  block(b,edge,x,1.076,-.263,-.225,-.077,.037,forged)
  block(b,edge,l,.033,-1.465,-.212,-.057,.041,forged)
  for(let j=0;j<22;j++)b.line(M,edge(l+.0481*j,-1.391,-.009),edge(l+.0481*j,-.266,-.009),.0045,4,tint(wood,.674))
  b.rail(M,A(13,j=>edge(mix(l,r,j/12),-.434-.114*sin(PI*j/12),.044)),.008,4,forged)
  for(const s of [-1,1])fruit(b,M,edge(l+.034*s,-.646,.045),.011,.012,brass,5)
 }
 // The narrower faces behind the flowers in V111 resolve into four
 // slatted chair backs at two adjacent tables and the right-hand bay.
 // The chair seats and turned feet are occluded below the rail.
 for(const [u,d]of seats){
  const floor=grade(walk,u,d)
  for(const s of [-1,1]){
    const x=u+s*.161
    b.line(M,F(x,floor-.048,d+.377),F(x,floor+.421,d+.319),.018,6,band)
    b.line(M,F(x,floor-.048,d-.027),F(x,floor+.926,d-.041),.018,6,band)
    block(b,F,x,.038,floor+.332,floor+.371,d-.015,d+.321,forged)
  }
  for(let j=0;j<5;j++)block(b,F,u,.395,floor+.417,floor+.452,d+j*.077,d+j*.077+.069,wood)
  for(let j=0;j<4;j++){
    const h=floor+.568+j*.091
    block(b,F,u,.372,h,h+.069,d-.035,d,tint(ochre,.88+j*.081))
    picture(b,'slat',F,u,.371,h,h+.069,d+.001,.98)
    picture(b,'slat',F,u,.371,h,h+.069,d-.036,.83)
  }
 }
 for(const [l,r,back,face]of boards){
  const u=(l+r)*.5,d=(back+face)*.5,h=grade(walk,u,d)+.741
  block(b,F,u,r-l,h-.072,h,back,face,wood)
  for(let i=0;i<5;i++){
    const t=(face-back)/5
    block(b,F,u,r-l,h,h+.024,back+i*t,back+i*t+t-.005,tint(ochre,.914+.056*i))
    b.grid(decor,1,1,(x,z)=>F(mix(l,r,x),h+.0251,back+i*t+(t-.005)*z),
      (x,z)=>patch('table',x,z),.876+.043*i)
  }
  for(const a of [l+.081,r-.081])for(const z of [back+.062,face-.062]){
    rod(b,a,grade(walk,a,z)-.025,z,.023,h,band,7)
    b.line(M,F(a,h-.217,z),F(u,h-.029,d),.017,5,forged)
  }
 }
}

// The pair gives the two tips. Their hidden pot rims, branch directions
// and leaves are modelled, not individual observations.
function greenery(b,walk){
 let n=7303
 const rn=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
 for(const [u,y,d]of points.slice(3,5)){
  const [x,,z]=F(u,y,d),h=walk(x,z)
  b.lathe(M,x,h,z,[[-.036,.103],[.061,.154],[.334,.215],[.361,.233],[.397,.23],[.413,.172],[.397,.003]],12,cup)
  rod(b,u,h+.277,d,.036,y-.116,bark)
  const at=(theta,h,r)=>[x+r*cos(theta),h,z+r*sin(theta)]
  const radius=t=>.047+.207*(1-t)**.847
  b.grid(decor,13,9,(s,t)=>{
     const a=tau*(s+.046*t)
     return at(a,mix(h+.383,y-.029,t),radius(t)*.718*(.838+.148*cos(7*a+t*4)))
   },(s,t)=>patch('pine',s,1-t),.837)
  const leaf=(p,t,l,w,up,c)=>{
   const sides=[-1,1].map(q=>at(t+q*w,p[1]+l*.28,p[0]))
   const tip=at(t,p[1]+up,p[0]+l)
   b.face(M,at(t,p[1],p[0]-.01),sides[0],tip,sides[1],c)
  }
  for(let i=0;i<720;i++){
   const t=rn(),a=i*2.399+t*.93
   const top=mix(h+.391,y-.12,t),r=radius(t)*(.44+.41*rn())
   const length=.032+.019*rn()
   const tone=tint(fir,.516+rn()*1.167+t*.2)
   leaf([r,top],a,length,.117+.132*rn(),length*(1.+1.33*t),tone)
   if(i%3===0)leaf([r+.013,top+.013],a+.224,length*.646,.124,length*1.58,tint(tone,1.61))
  }
 }
 const ruby=rgb(0xca1b29),pink=rgb(0xe09bd7),cream=rgb(0xf0ebe4)
 const green=rgb(0x536337)
 // Oblique and frontal photos show five baskets on the railing.
 const baskets=[[1.682,[pink,cream,cream]],[2.85,[ruby,pink,pink]],
  [3.852,[ruby,ruby,cream,cream]],[4.974,[ruby,ruby,pink]],[5.994,[cream,cream,ruby,ruby]]]
 for(const [u,colours]of baskets){
   const d=wallDepth(u),h=lightY(u)
   block(b,F,u,.454,h-.416,h-.239,d+.017,d+.159,forged)
   block(b,F,u,.491,h-.276,h-.235,d+.009,d+.187,band)
   for(const s of [-1,1])block(b,F,u+s*.179,.026,h-.429,h-.198,d-.034,d+.169,band)
   for(let j=0;j<42;j++){
     const a=j*2.411,t=(rn()-.5)*.469,y=h-.221+rn()*.083
     const x=u+t,z=d+.103+sin(a)*.079
     const end=F(x+.101*cos(a),y+(rn()-.64)*.15,z+.086*sin(a))
     b.face(M,F(x,y,z),F(x+.044*cos(a)-.035*sin(a),y+.025,z+.05*sin(a)+.033*cos(a)),end,
       F(x+.047*cos(a)+.038*sin(a),y+.013,z+.04*sin(a)-.038*cos(a)),tint(green,.63+rn()*.72))
   }
   for(const [i,col]of colours.entries()){
    const l=(i/(colours.length-1)-.5)
    const v=u+l*.516,x=d+.104+rn()*.06,k=h-.134+.123*rn()
    b.rail(M,[F(u+l*.177,h-.226,d+.138),F(v-.043,k-.056,x),F(v,k,x)],.006,4,green)
    for(let j=0;j<9;j++){
      const a=tau*j/9,stem=F(v+.039*cos(a),k+.026*sin(a),x+.019*cos(a*.761))
      fruit(b,M,stem,.021,.017,tint(col,.74+.617*rn()),5)
    }
    fruit(b,M,F(v,k,x+.021),.031,.021,tint(col,.77),5)
   }
 }
}

// 262/9, last vaulted opening. S117 from the front, V111 from
// the west, V112 from the east. The light strip triangulates to a
// recessed glass door (d about -3.7). S9 also shows the fanlight.
const house9=houses.at(-2),axis9=frame(house9.start,house9.end)
const N=(u,y,d=0)=>axis9(u,y,d+house9.d)
function door9(b){
 const dark=rgb(0x201c18),gold=rgb(0x7f693a),glass=rgb(0x121517)
 const rim=rgb(0x4c4031),walnut=rgb(0x45332a),bronze=rgb(0x70533c)
 const x=12.838,d=-3.825
 block(b,N,12.099,3.229,14.909,17.475,-3.91,-3.872,rgb(0x6b5f4a))
 block(b,N,x,2.265,14.939,17.034,-3.887,d,dark)
 const radius=1.132,hi=17.001
 const ring=(t,k=0)=>[x-(radius+k)*cos(PI*t),hi+(.678+k)*sin(PI*t)]
 b.grid(M,21,1,(t,v)=>{
  const [u,y]=ring(t)
  return N(u,mix(hi-.011,y,v),d)
 },null,glass)
 for(const [thick,a,e,shade]of [[0,.013,.029,rim],[.046,.032,.056,bronze],[.093,.023,.037,rim]]){
  b.grid(M,20,1,(t,v)=>N(...ring(t,thick+.055*v),d+e),null,shade)
  b.grid(M,20,1,(t,v)=>N(...ring(t,thick+.055),d+mix(-.065,e,v)),null,tint(shade,.693))
  for(const s of [-1,1])block(b,N,x+(radius+thick+.027)*s,.057,14.93,hi+.008,d-.061,d+e,shade)
 }
 const upright=(u,w,lo=15.015,h=17.064)=>block(b,N,u,w,lo,h,d+.009,d+.081,bronze)
 for(const t of [-.641,-.536,.504,.625])upright(x+t,.048,15.016,17.607)
 for(const h of [15.209,16.923,17.074,17.407]){
   const w=h>17.3?1.241:h>17.03?2.12:2.287
   block(b,N,x,w,h-.029,h+.029,d+.011,d+.077,walnut)
 }
 // Glass, illuminated lower transom and actual door sign. Only
 // undisturbed parts of the S117 panels are carried below the sill.
 picture(b,'oak9',N,x,1.029,15.053,16.919,d+.015,2.86)
 picture(b,'pane9',N,x+.852,.506,15.266,16.927,d+.016,1.595)
 picture(b,'arch9',N,x-.876,.484,15.265,16.92,d+.016,1.636)
 picture(b,'name9',N,x,1.064,17.101,17.375,d+.078,1.915)
 block(b,N,x-.506,.021,15.789,16.268,d+.067,d+.124,gold)
 b.grid(flame,1,1,(u,v)=>N(12.314+.037*u,15.983+.893*v,-3.715),null,tint(lit,1.223))
 for(const h of [16.303,16.628])block(b,N,12.331,.052,h-.007,h+.009,-3.721,-3.698,bronze)
 for(const u of [12.751,13.034,13.777]){
  fruit(b,flame,N(u,16.855,d+.095),.023,.023,tint(lit,.682))
 }
 // Cabinet under the window. No part of a patron in the crops.
 block(b,N,13.685,.563,15.12,16.741,-3.794,-3.412,walnut)
 picture(b,'case9',N,13.685,.514,16.196,16.713,-3.402,2.1)
 for(const h of [15.283,15.976,16.155,16.713])block(b,N,13.685,.571,h,h+.039,-3.48,-3.371,bronze)
 for(const u of [13.426,13.937])block(b,N,u,.039,15.249,16.733,-3.435,-3.377,bronze)
}
function cafeLight(b){
 const x=12.735,d=-.488,y=17.329
 const [a,,z]=N(x,y,d)
 b.line(M,N(x,18.137,d),N(x,y-.005,d),.011,6,band)
 b.lathe(M,a,y,z,[[-.195,.001],[-.131,.044],[-.099,.037],[-.041,.091],[.034,.044],[.193,.022],[.268,.041],
  [.328,.014]],10,band)
 for(let j=0;j<8;j++){
   const angle=(j+.234)*tau/8
   const p=(r,h)=>N(x+r*cos(angle),y+h,d+r*sin(angle))
   b.rail(M,[p(.023,-.031),p(.183,-.043),p(.274,-.126),p(.35,-.086),p(.346,-.017)],.011,5,forged)
   b.line(M,p(.346,-.031),p(.346,.084),.019,7,brass)
   fruit(b,flame,p(.346,.098),.013,.016,tint(lit,.425))
   b.line(M,p(.029,.234),p(.258,-.113),.005,4,band)
 }
}

function cafeBoards(b,walk){
 const timber=rgb(0x3b3028)
 for(const [index,[u,h,d,w,height]]of menu9.entries()){
   const top=h+height
   const l=u-w/2,r=u+w/2
   block(b,N,u,w,h,top,d-.063,d,forged)
   for(const x of [l+.016,r-.016]){
    block(b,N,x,.031,h-.021,top+.021,d-.031,d+.038,timber)
   }
   for(const y of [h,top])block(b,N,u,w+.041,y-.009,y+.021,d-.074,d+.031,wood)
   picture(b,index?'paper9':'menu9',N,u,w-.054,h+.017,top-.018,d+.006,index?1.18:1.73)
   if(!index){
    b.grid(flame,1,1,(s,v)=>N(u+(s-.5)*.296,top-.074+v*.013,d+.013),null,tint(lit,.173))
    block(b,N,u,.367,top-.071,top-.045,d+.009,d+.052,band)
   }else{
    // Pair of foreshortened lower pages.
    for(const side of [-1,1]){
     b.grid(decor,1,1,(s,t)=>N(u+(s-.5)*.242+.128*side,h-.256*t,d+.004+.122*t),
       (s,t)=>patch('paper',s,t),.589)
    }
   }
   for(const side of [-1,1]){
    const a=u+side*(w*.317)
    const [x,,z]=N(a,0,d)
    const y=walk(x,z)
    b.line(M,N(a,y-.018,d),N(a,top-.041,d-.079),.016,6,band)
    b.line(M,N(a,y+.021,d-.144),N(a,y+.021,d+.125),.019,5,forged)
   }
 }
}
const menu9=[[13.636,16.16,-1.746,.504,.479],[14.957,16.531,-1.986,.516,.534]]
function garden9(x,z,pad){
 const u=(x-house9.start[0])*axis9.dx+(z-house9.start[1])*axis9.dz
 const d=(z-house9.start[1])*axis9.dx-(x-house9.start[0])*axis9.dz-house9.d
 for(const [a,y,v,w,height]of menu9){
   if(abs(u-a)<=w*.5+.026+pad&&abs(d-v)<=.168+pad)return y+height+.031
 }
 return -Infinity
}

// Four silhouettes at the second table (S117 at 10:35). Two of these
// are also visible from the west. Bearings under the shade are estimates.
const guests9=[
 [-2.867,-.088,-.128,41,0x26416a],[-1.964,-.061,.132,75,0x182235],
 [-2.926,-1.263,3.269,85,0x989993],[-2.116,-1.264,3.04,15,0x30282a]
]
function tea9(walk){
 return guests9.map(([u,d,g,i,coat])=>{
   const [x,,z]=F(u,0,d)
   const yaw=g+Math.atan2(line.dz,-line.dx)
   const y=walk(x+.366*sin(yaw),z+.366*cos(yaw))
   return {x,y,z,yaw,scale:1,kind:1000+i,streetCafe:true,seated:true,coat,stopped:true,
     shade:.282,trousers:.394,offset:1.842*u+2.354*d,square:null,room:null}
 })
}
function geranium(b,walk){
 const u=-1.575,d=.76
 const y=grade(walk,u,d)
 for(let i=0;i<5;i++){
   block(b,F,u,.623,y+i*.078-.025,y+i*.078+.05,d-.194,d+.194,tint(wood,.81+.044*i))
 }
 for(const s of [-1,1]){
   block(b,F,u+.289*s,.052,y-.044,y+.386,d-.212,d+.212,band)
 }
 const leaf=rgb(0x4a6937)
 for(let i=0;i<11;i++){
   const a=2.4*i
   const U=u+.236*sin(a),v=d+.167*cos(a),h=y+.841+.189*sin(7*a)
   b.line(M,F(u+.097*sin(a),y+.317,d),F(U,h,v),.009,4,fir)
   for(let j=1;j<6;j++){
     const Y=mix(y+.352,h,j/6),p=a+j*1.553
     const l=.118+.044*sin(i*1.41+j),x=mix(u,U,j/6),z=mix(d,v,j/6)
     b.grid(M,3,2,(t,r)=>{
       const e=(r-.5)*.138*sin(PI*(.06+.88*t))
       return F(x+l*cos(p)*t-e*sin(p),Y+.046*sin(t*PI)-.047*t*t,z+l*sin(p)*t+e*cos(p))
     },null,tint(leaf,.582+.31*cos(p)))
   }
   if(i%3===1)fruit(b,M,F(U,h,v),.047,.052,rgb(i===1?0xd8d4bd:0x863533))
 }
}

// S117 also resolves the backs at the occupied table.
function roundTable(b,walk,x,d){
 const y=grade(walk,x,d)
 const [u,,v]=F(x,0,d)
 b.lathe(M,u,y,v,[[-.067,.014],[.029,.21],[.047,.21],[.128,.063],[.614,.051],
    [.699,.151],[.722,.385],[.754,.385],[.764,.004]],16,wood)
 const cloth=rgb(0x74232b)
 b.grid(M,24,1,(t,h)=>{
   const a=tau*t,r=.382+.077*h+.024*sin(8*a)
   return [u+r*cos(a),y+.737-h*(.263+.136*sin(4*a)),v+r*sin(a)]
 },null,(t,h)=>tint(cloth,.61+.233*sin(tau*t*8)+.188*h))
}
function furniture(b,walk){
 roundTable(b,walk,-.866,-.517)
 for(const u of [-2.872,-2.062])roundTable(b,walk,u,-.674)
 geranium(b,walk)
 for(const [X,D,alpha,id]of [[-.548,-.094,.304],[-1.213,-.088,-.184],[-.878,-1.016,3.01],...guests9]){
  const [a,,z]=F(X,0,D),g=alpha+Math.atan2(line.dz,-line.dx)
  const base=id?walk(a+.366*sin(g),z+.366*cos(g)):walk(a,z)
  const seat=(w,h,f)=>[a-w*cos(g)-f*sin(g),base+h,z+w*sin(g)-f*cos(g)]
  const at=(t,r=1)=>seat(.167*sin(t)*r,.683+.197*cos(t)*r,.268+.011*cos(t))
  for(const i of [-1,1])for(const j of [-1,1]){
    const foot=seat(i*.201,0,j*.174)
    foot[1]=walk(foot[0],foot[2])-.033
    b.line(M,foot,seat(i*.124,.427,j*.126),.018,7,brass)
    b.line(M,seat(i*.149,.302,j*.152),seat(i*.155,.282,-j*.147),.013,5,wood)
  }
  b.lathe(M,a,base,z,[[.403,.015],[.421,.195],[.451,.21],[.468,.198],[.472,.007]],12,wood)
  b.rail(M,A(25,j=>at(j*tau/24)),.026,7,brass)
  b.rail(M,A(25,j=>at(j*tau/24,.882)),.016,6,wood)
  for(const i of [-1,1])b.line(M,seat(i*.116,.439,.209),seat(i*.165,.678,.268),.016,6,brass)
  b.grid(decor,16,1,(t,r)=>at(t*tau,.023+r*.831),
    (t,r)=>patch('wicker',.5+.479*r*sin(t*tau),.5-.48*r*cos(t*tau)),.714)
 }
}

function returnWall(b,walk){
 // Rear of the arcade. These dimensions are in the plan frame of the
 // building. Do not apply the front buttress setback here.
 const h=walk(...line.plan(6.96,-2.425))
 const stone=rgb(0x514336),shadow=rgb(0x261e18)
 const x=6.975,r=.623,li=17.33
 const front=(x,y,d=0)=>line(x,y,-4.318+d)
 block(b,front,7.242,2.346,h-.391,18.847,-.038,.012,stone)
 const arc=(s,t=0)=>[x-(r+t)*cos(s*PI),li+(r+t)*sin(s*PI)]
 // The arched shop door and the long courses in its two jambs.
 block(b,front,x,1.274,h-.211,li,.005,.051,shadow)
 b.grid(M,21,1,(s,v)=>{
    const [u,y]=arc(s)
    return front(u,mix(li-.008,y,v),.052)
 },null,shadow)
 for(let j=0;j<10;j++)block(b,front,x-r+.063+j*.124,.12,h-.158,li-.04,.051,.056,
     tint(wood,.48+.037*(j%3)))
 block(b,front,x,.062,h-.094,li,.056,.089,tint(ochre,.413))
 for(const sign of [-1,1]){
   const count=7
   for(let j=0;j<count;j++){
    const low=mix(h-.187,li,j/count),top=mix(h-.187,li,(j+1)/count)
    block(b,front,x+sign*.744,.241,low+.005,top-.005,.019,.124,
      tint(stone,.736+.208*(j%4)))
   }
   block(b,front,x+sign*.744,.379,li-.065,li+.067,.008,.158,tint(chalk,.485))
 }
 for(let j=0;j<11;j++){
    const p=(s,t,d)=>front(...arc((.02+j+.958*s)/11,.243*t),d)
    b.grid(M,4,1,(s,t)=>p(s,t,.126),null,tint(stone,.86+.17*(j%3)))
    for(const t of [0,1])b.grid(M,4,1,(s,v)=>p(s,t,.016+.11*v),null,shadow)
 }
 for(let j=0;j<6;j++)b.line(M,front(x,li,.094),front(...arc((j+.5)/6),.094),.014,5,wood)
 block(b,front,x,1.233,li-.056,li+.011,.036,.132,wood)
 const edge=8.17
 block(b,front,edge,.571,h-.149,18.735,.027,.05,tint(white,.768))
 for(const [key,top,w,t]of [['plat',18.083,.36,.241],['blue',17.804,.258,.151]]){
    block(b,front,edge,w+.029,top-t-.014,top+.014,.051,.078,forged)
    picture(b,key,front,edge,w,top-t,top,.081,1.141)
 }
 block(b,front,edge+.028,.073,17.121,17.217,.055,.123,forged)
 // Menu and slate. Extracted crops contain no customer imagery.
 for(const [key,u,w,lo,hi]of [['bill',5.692,.616,17.045,18.243],['chalk',4.811,.803,17.017,17.371]]){
   block(b,front,u,w+.055,lo-.032,hi+.032,.046,.224,shadow)
   picture(b,key,front,u,w,lo,hi,.228,1.76)
 }
 const bar=4.017
 block(b,front,bar,2.778,h-.32,16.871,.097,.708,tint(wood,.553))
 block(b,front,bar,2.891,16.806,16.945,.076,.759,tint(ochre,.692))
 for(let j=0;j<3;j++){
  const u=bar+.894*(j-1)
  picture(b,'oak',front,u,.855,16.499,16.804,.715,1.26)
  picture(b,'grille',front,u,.836,h+.061,16.477,.715,1.)
  block(b,front,u-.431,.064,h-.041,16.815,.641,.747,wood)
 }
 // A menu stand is separate from the pedestrian aisle.
 b.line(M,front(5.989,h-.032,.691),front(5.989,16.859,.691),.024,6,band)
 picture(b,'paper',front,5.989,.298,16.676,16.867,.742)
}
function chandeliers(b){
 const [l,r]=points.slice(5)
 const c=l.map((u,i)=>(u+r[i])*.5)
 const [u,y,d]=c
 const [X,,Z]=F(...c)
 b.lathe(M,X,y,Z,[[.006,.023],[.088,.042],[.153,.023],[.179,.103],[.217,.061],[.429,.013]],8,band)
 for(const [x,h,v]of [l,r,[u,y+.064,d-.297],[u,y+.074,d+.291]]){
   b.rail(M,[F(u,y+.115,d),F(mix(u,x,.6),y-.029,mix(d,v,.6)),F(x,h-.056,v),F(x,h-.012,v)],.012,5,forged)
   fruit(b,flame,F(x,h,v),.018,.043,rgb(0xffe3b5))
 }
 for(const [x,h,v]of [[2.861,17.283,-.291],[5.77,17.352,-.918]]){
  const [X,,Z]=F(x,h,v)
  rod(b,x,h+.121,v,.008,18.839,forged)
  b.lathe(M,X,h,Z,[[.003,.006],[.009,.302],[.037,.284],[.147,.066],[.201,.051]],12,forged)
  b.lathe(flame,X,h,Z,[[-.031,.019],[0,.047]],8,tint(lit,.436))
 }
 // Drop cord visible against the right-hand masonry in both views.
 b.rail(M,[[7.638,16.689,.59],[7.218,16.857,.226],[7.101,17.051,.111],
   [6.849,17.057,.091],[6.679,17.481,-.398],[6.118,17.382,-.662],
   [5.77,17.498,-.918]].map(v=>F(...v)),.007,5,band)
}

// P1-0133. Pole position and plate tilt come from V111, constrained by
// the blob in the 2023 surface. Only the front and the rolled rim show.
const [bx,bz,by,theta,bw,bh,ch,ph,leanX,leanZ]=board
function atPost(u,v,d=0){
 return [bx+u*sin(theta)-d*cos(theta)+v*leanX,by-v,bz+u*cos(theta)+d*sin(theta)+v*leanZ]
}
function meter(b,walk){
 const y=walk(bx,bz)
 b.line(M,atPost(0,.122,-.077),atPost(0,by-y+.105,-.077),.045,10,chalk)
 const silver=rgb(0xa5a5a3),roll=rgb(0x747477)
 for(const [key,base,h,r]of [['meter',0,bh,.028],['hours',bh+.009,ch,.027],['zone',bh+ch+.021,ph,.023]]){
  const xs=A(4,i=>r*sin(i*PI/6))
  const path=[...xs,r+(bw*.5-r),...xs.slice().reverse().map(x=>bw-x)]
  const at=(x,f,d=0)=>{
   const d0=max(0,r-min(x,bw-x))
   const cut=r-Math.sqrt(max(0,r*r-d0*d0))
   return [x-bw*.5,mix(cut,h-cut,f)+base,d]
  }
  const edge=x=>min(1,max(0,x))
  for(const [z,m]of [[0,1],[-.043,.5]]){
    b.grid(z===0?decor:M,path.length-1,1,(u,v,i)=>atPost(...at(path[i],v,z)),(u,v,p,i)=>{
      const [x,y]=at(path[i],v,z)
      return patch(key,edge(.5+x/bw),edge((y-base)/h))
    },z===0?m:silver)
  }
  const corners=[...path.map(t=>at(t,0)),...path.slice().reverse().map(t=>at(t,1))]
  const rim=A(corners.length+1,i=>corners[i%corners.length])
  b.grid(M,corners.length,1,(u,v,i)=>atPost(rim[i][0],rim[i][1],-.043*v),null,roll)
  b.rail(M,rim.map(([u,v])=>atPost(u,v,-.003)),.0053,5,silver)
  const a=base+h*.5
  b.line(M,atPost(-.154,a,-.059),atPost(.154,a,-.059),.014,5,roll)
 }
}

export function pedestrians(walk){
 // HSRD-100 stand-ins for the visible head groups. Head projections use
 // the appropriate exposure, never both minutes together. Feet, bearing
 // and attire below the fence are estimates.
 const stops=[]
 for(const [streetPlate,people]of [
   ['guest111',[[31,4.166,-2.162,148,.994,0x777876],[11,6.049,-1.903,-14,1.01,0x303333],
      [61,6.832,-1.923,32,.986,0x2f3034]]],
   ['guest112',[[95,5.209,-.589,-81,.979,0x383332],[30,5.519,.098,54,.955,0x171615]]]
 ]){
   for(const [kind,u,d,theta,scale,coat]of people){
    const [x,,z]=F(u,0,d)
    stops.push({x,z,kind,scale,coat,streetPlate,yaw:theta*PI/180,square:null,id:null,
        room:null,offset:1.603*u,stopped:true,shade:streetPlate==='guest111'?.39:.325,trousers:kind===31||kind===30?.068:1})
   }
 }
 return stops.concat(tea9(walk))
}

// Apply meter, screen, planter and furniture clearance only to the
// paired 2019 views. Keep other dates clear for the arcade crossing.
export function gardenTop(x,z,key,pad=0){
 if(!may(key)||x< -633||x> -620.18||z< -146.61||z> -131.32)return -Infinity
 if(z> -134.23&&x> -625.32){
   const top=garden9(x,z,pad)
   if(top>0)return top
 }
 if(abs(x-bx)<.222+pad&&abs(z-bz)<.246+pad)return by+.012
 const u=(x-start[0])*line.dx+(z-start[1])*line.dz
 const d=(z-start[1])*line.dx-(x-start[0])*line.dz+.10060532+.04351051*u
 // World coordinates rounded to float32 in the mesh can differ by up to 31 µm.
 pad+=.00006
 const test=(a,b,l,r)=>u>=a-pad&&u<=b+pad&&d>=l-pad&&d<=r+pad
 if(test(-3.36,-1.555,-1.624,.281))return 16.687
 if(test(-1.931,-1.213,.525,1.01))return 16.289
 if(test(-1.553,-.243,-1.362,.269))return 16.159
 // Survey at each seat back and table centre plus its built height.
 let top=-Infinity
 for(const [i,[U,D]]of seats.entries())if(test(U-.215,U+.215,D-.078,D+.404))top=max(top,[16.297,16.368,16.465,16.532][i])
 for(const [i,[l,r,back,face]]of boards.entries())if(test(l,r,back,face))top=max(top,[16.144,16.266,16.344][i])
 if(top>0)return top
 if(test(-.286,.379,.183,.758))return 17.052
 if(test(7.049,7.72,.041,.762))return 17.145
 if(test(.67,7.987,.597,wallDepth(u)+.299)){
   if(u<1.331)return points[3][1]+.091
   if(u>7.341)return points[4][1]+.091
   return lightY(u)+.112
 }
 return -Infinity
}

export function detailMeshes(walk,sheet,night){
 const mat=map=>{
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map})
  m.customProgramCacheKey=()=>map?'Mecenas detail':'Mecenas wood'
  m.onBeforeCompile=q=>{
   q.uniforms.late=night
   q.vertexShader='varying vec3 shopPos;\n'+q.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nshopPos=position;')
   q.fragmentShader='varying vec3 shopPos;uniform float late;\n'+q.fragmentShader.replace('#include <opaque_fragment>',`
     float arc=shopPos.z+.04545*(shopPos.x+623.65)*-1.+134.15;
     float eave=1.-.63*smoothstep(-.16,2.78,arc)*(1.-smoothstep(18.44,19.19,shopPos.y));
     float foot=smoothstep(15.126,15.868,shopPos.y);
     outgoingLight=(.674*outgoingLight+.382*diffuseColor.rgb)*mix(.54,1.,foot)*eave*
         mix(vec3(1.),vec3(.572,.445,.316),late);
     #include <opaque_fragment>`)
  }
  return m
 }
 const materials={plaster:mat(null),shop:mat(sheet),wick:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})}
 const fixed=new T.Group(),season=new T.Group()
 fixed.name='Mecenáš · podloubí'
 season.name='Mecenáš · 20. 5. 2019'
 const build=(g,place)=>{
   const b=masonry(g,materials)
   place(b);b.finish()
   for(const o of g.children){
    trimTips(o.geometry)
    o.name=o.name.replace('Vitus','Mecenáš')
    if(o.material!==materials.wick)o.receiveShadow=o.castShadow=true
   }
 }
 build(fixed,b=>{glaze(b);returnWall(b,walk);door9(b);cafeLight(b)})
 const populate=()=>{
   if(!season.children.length)build(season,b=>{
     meter(b,walk);chandeliers(b);lanterns(b,walk);greenery(b,walk);furniture(b,walk);cafeBoards(b,walk)
   })
 }
 return {fixed,season,populate}
}
export async function shopGarden(parent,q,state){
 const loader=new T.TextureLoader()
 const [tex,sheet]=await Promise.all([vineMap,shopMap].map(url=>loader.loadAsync(url)))
 for(const m of [tex,sheet]){
  m.flipY=false
  m.colorSpace=T.SRGBColorSpace
  m.anisotropy=8
 }
 const {fixed,season,populate}=detailMeshes(q.walk,sheet,state.night)
 season.visible=false
 parent.add(fixed,season)
 function update(cam){
   season.visible=may(cam?.userData?.ridge)
   if(season.visible&&!season.children.length){
     populate()
     season.add(climber(tex,state.night))
   }
 }
 return {update,dispose(){tex.dispose();sheet.dispose()}}
}
