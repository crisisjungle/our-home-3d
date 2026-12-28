import {gates} from './bono/gates.js'
import {studio} from './bono/space.js'
import {architecture,throat} from './bono/vault.js'
import {shrine as sanGiovanni} from './bono/shrine.js'
import figures from './figures.json'
import depth from './figures.bin'
// Both ends of the transept have a three-sided extension beyond the
// main wall. Plan: Vallardi's general plan and south elevation, scaled
// by the 9.6 m grid. The photographed altars have different lettering,
// sculptural groups, canopy mouldings, balustrades and glazing.
import {tau,workshop,line,crown} from './stone.js'
import {mantle,uv} from './reliefs.js'
import albero from './albero.json'
import bono from './bono.json'
import windows from './wingGlass.json'
import wings from './wings.json'
import {mediciWall} from './medici/window.js'
import {archintoWall} from './nord/window.js'
import {borromeoWall} from './borromeo/index.js'
import {endWall} from './southdoor/index.js'
const light=0xe3dace,brown=0x684b31,gold=0xad8754,night=0x252626
const xMid=97.6,lip=38.40,bay=4.335
const {sin,cos,PI}=Math
const pToEdge=[[-bay,lip],[-bay,39.93],[-2.28,43.65],[2.28,43.65],[bay,39.93],[bay,lip]]
const lerp=(x,y,t)=>x+(y-x)*t
export function inChapel(x,z){
  const r=Math.abs(x-xMid),a=Math.abs(z)
  return a>31.82&&r<2.9||a>32.76&&r<6.46||a>34.21&&r<7.27
}
function transept(k,s,group,mats){
  const N=s<0,wing=N?'N':'S'
  const south=N?null:studio(k)
  const floor=N?.796:.631
  const P=(x,y,d)=>[xMid-s*x,y,s*d]
  const lineAt=(a,b,r,c,key='stone')=>k.rib(key,[P(...a),P(...b)],r,c,8)
  const block=(x,y,d,w,h,l,t=light,mat='stone')=>k.box(mat,xMid-s*x,y,s*d,w,h,l,t)
  const physical=(x,d,profile,n=16,t=light,mat='stone')=>k.lathe(mat,xMid-s*x,s*d,profile,n,t)
  function surf(mat,atlas,key,n,m,val,tint=0xffffff){
    k.grid(mat,n,m,(u,v)=>{
      const [x,y,d,tu=u,tv=v,gain=1]=val(u,v)
      return [...P(x,y,d),...uv(atlas,key,tu,tv),gain]
    },tint)
  }
  const arch=(x,rad,y,h,at,size,c)=>{
    k.rib('stone',line(40,t=>at(x+rad*(2*t-1),y+crown(2*t-1,rad,h))),size,c,9)
  }
  // Recess each bay in a separate plane. The middle window is concealed
  // behind the upper part of the altar up to its upper courses.
  function stained(key,width,bottom,apex,split,face,rise=2.02){
    const top=apex-rise,r=width*.5,sill=split===9?.179:.103
    const upper=split===9,center=key.startsWith('back')
    const head=(u)=>top+crown(u,r,rise)
    const start=center?12.84:bottom
    const mapping=(u,v)=>[...face((u-.5)*width,lerp(start,head(2*u-1),v),.058),
      ...uv(windows,key,u,(head(2*u-1)-start)*v/(apex-start))]
    k.grid('wingGlass',54,4,mapping)
    const surround=(w,y0,y1,offset,rr,c)=>{
      arch(0,w,y1,rise,(x,y)=>face(x,y,offset),rr,c)
      for(const side of [-1,1])
        k.rib('stone',[face(w*side,y0,offset),face(w*side,y1,offset)],rr,c,9)
    }
    surround(r,bottom,top,.104,sill,0x907f6d)
    surround(r+.246,bottom-.206,top+.03,.027,.164,light)
    for(const j of [0,1])k.rib('stone',[face(-r-.39,bottom-.204*j,.193),face(r+.39,bottom-.204*j,.193)],.10+.083*j,light)
    const pitch=width/split
    for(let i=0;i<split;i++){
      const m=(i+.5)*pitch-r
      const y=upper?bottom+(i%3===1?3.874:3.219)-.534:top-.052*Math.abs(m)
      arch(m,pitch*.459,y,.534,(x,h)=>face(x,h,.101),.046,0x95806b)
      if(upper&&i>0&&i<8){
        const cap=bottom+(i>=3&&i<=5?6.354:7.224)
        arch(m,pitch*.464,cap-.684,.684,(x,h)=>face(x,h,.112),.049,0x786f69)
      }
      if(i){
        const e=m-pitch/2
        const end=upper?Math.min(apex-.171,head(e/r)-.023,bottom+(i===1||i===8?4.18:i===4||i===5?5.918:6.83)):Math.min(head(e/r)-.042,y+.28)
        k.rib('stone',[face(e,bottom,.109),face(e,end,.109)],upper?.056:.049,0x8f7763)
        k.rib('stone',[face(e,bottom,.147),face(e,y,.147)],.032,light)
      }
    }
    if(upper){
      const y=N?37.40:37.57
      for(let n=0;n<2;n++)k.rib('stone',line(58,t=>face((1.89-.17*n)*cos(tau*t),y+(1.89-.17*n)*sin(tau*t),.157)),.061,0x9b8f7d,9)
      for(let n=0;n<8;n++){
        const a=tau*n/8
        k.rib('stone',line(19,t=>face(1.194*cos(a)+.443*cos(t*tau),y+1.194*sin(a)+.443*sin(t*tau),.136)),.055,0x827063,7)
      }
    }
  }
  function shell(){
    // End wall. Keep an actual opening below the carved arch, then
    // bridge the wall above it to the main vault.
    if(south){
      mediciWall(k,xMid-19.2,xMid-throat-.352,light)
      endWall(k,xMid+throat+.352,xMid+19.2,light)
      stained('highS',9.32,29.456,40.016,9,(x,y,f)=>P(x,y,lip-f),7.48)
      block(0,28.884,38.17,10.82,.344,.748)
      architecture(south)
      return
    }
    const start=20.22,peak=27.31
    for(const d of [-1,1]){
      if(d<0)archintoWall(k,xMid-19.2,xMid-bay,light)
      else borromeoWall(k,xMid+bay,xMid+19.2,light)
      const u=d*(bay+1.343)
      block(u,0,37.51,2.695,21.56,1.823,0xd2c0ad)
      for(let j=0;j<6;j++){
        const x=d*(bay+.154+.467*j)
        physical(x,36.58,[[0,.411],[1.126,.311],[1.244,.232],[20.647,.232],[21.083,.286],[21.47,.355],[21.87,.293]])
      }
      block(u,21.223,37.45,3.13,.49,2.41,0xbaa687)
      block(u,21.752,37.46,3.19,.218,2.774)
      block(u,0,35.296,2.53,1.816,2.74,0xb8a28d)
      for(const height of [.081,.184,1.68,1.778])block(u,height,35.29,2.652,.092,2.83,0xd5bfac)
      // Vertical marble narratives in deep black frames on the jambs.
      const key='edgeNR'
      const from=36.73,width=39.833-from
      surf('wings',wings,key,1,1,(u,v)=>[d*(bay-.028),4.771+16.18*v,from+u*width,d<0?u:1-u,v],0xe9d5c8)
      for(let j=0;j<5;j++){
        for(const h of [4.67+4.05*j,4.79+4.05*j])block(d*(bay-.019),h,38.265,.179,.091,3.064,h%1>.74?night:light)
      }
      block(d*(bay+.09),0,39.138,.186,22,1.635)
      for(const x of [-.41,0,.41]){
        const q=d*(bay+x*.27)
        lineAt([q,1.73,36.68+x*.28],[q,21.04,36.68+x*.28],.11,0xe0ccad)
      }
    }
    const envelope=(u)=>start+crown(u,bay,peak-start)
    k.grid('stone',52,1,(u,v)=>{
      const h=lerp(envelope(u*2-1),45.65,v)
      return [...P(bay*(u*2-1),h,lip),u*2.9,h/3]
    })
    // Diagonal faces of the inner apse. The two short reveals are the
    // thickness of the Gothic end wall, not additional openings.
    for(let j=1;j<=3;j++){
      const [x,d]=pToEdge[j],[x1,d1]=pToEdge[j+1]
      const cs=(x+x1)/2,r=(d+d1)/2,len=Math.hypot(x1-x,d1-d)
      const A=(x1-x)/len,B=(d1-d)/len
      const face=(u,y,f)=>P(cs+A*u+B*f,y,r+B*u-A*f)
      k.grid('ashlar',1,1,(u,v)=>[...face(len*(u-.5),28.52*v,0),u*len/3.11,v*8,.62])
      stained(['','left','back','right'][j]+wing,2.91,5.46,21.62,3,face)
      if(j!==2){
        k.grid('albero',1,1,(u,v)=>[
          ...face((u-.5)*(len-.16),1.02+3.654*v,.062),...uv(albero,'recess'+wing,u,v)])
        for(const [h,c,rr]of [[.937,night,.14],[4.63,night,.123],[4.81,light,.12],[4.976,night,.091],[5.097,light,.122]])
          k.rib('stone',[face(-len/2,h,.11),face(len/2,h,.11)],rr,c)
      }
    }
    for(const d of [-1,1])for(const [x,z] of [[4.287,39.98],[2.28,43.59]]){
      for(const j of [-1,0,1])physical(d*(x+.14*j),z-.127-.099*Math.abs(j),[[.5,.223],[1.27,.18],[18.83,.163],[19.21,.22],[19.32,.335],[19.69,.303],[19.89,.387],[19.989,.39],[20.12,.149],[23.45,.127]],11,0xb7a993)
    }
    stained('high'+wing,9.32,29.456,40.016,9,(x,y,f)=>P(x,y,lip-f),7.48)
    block(0,28.884,38.17,10.82,.344,.748)
    // The boss and the five springing points are common to every web.
    // Image coordinates below are measured on the uncropped sectors of
    // tr56 and tr18. Do not rectify the triangles as quadrilaterals.
    const boss=[0,26.471,39.695]
    const top=[.503,.268]
    const topCurve=x=>top[1]+(.746-top[1])*(.443*Math.abs(x)+.557*x*x)
    const face=(u,v)=>{
      const e=u*2-1
      const outside=.053+.554*(.53*Math.abs(e)+.47*e*e)
      const x=e*(bay+.116*v),y=lerp(start+crown(e,bay,boss[1]-start),envelope(e)+.061,v)
      return [x,y,lerp(boss[2],37.624,v)-.113*sin(PI*v),.5+x*.1013,1-lerp(topCurve(e),outside,v)]
    }
    const heightAt=e=>face((e+1)*.5,0)[1]
    surf('wings',wings,'arch'+wing,84,15,face)
    for(const v of [0,.922,1])k.rib('baseCourse',line(64,u=>P(...face(u,v).slice(0,3))),v===1?.14:.074,light,10)
    for(const side of [-1,1]){
      k.grid('stone',28,2,(u,v)=>{
        const x=side*u*bay
        return [...P(x,envelope(u)+.029,lerp(37.624,lip,v)),u*3.05,v*.641]
      })
      // Capitals are a little behind the stone face of the deep jambs.
      block(5.484*side,20.162,37.56,2.294,.343,2.46,lipColour)
      for(let i=0;i<3;i++)physical(side*(4.508+i*.486),36.419,
        [[19.03,.224],[19.72,.294],[19.81,.342],[20.14,.337],[20.226,.404]],11)
    }
    // The web fans from a keystone two metres behind the frontal arch.
    // From inside the aisle each sector and its raised ribs are in depth.
    const knots=[[-bay,boss[2]],[-2.28,43.65],[2.28,43.65],[bay,boss[2]]]
    const anchors=[[.069,.741],[.26,.905],[.73,.911],[.953,.748]]
    const projected=[[.156,.659],[.498,.748],[.884,.692]]
    for(let i=0;i<3;i++){
      const [x,d]=knots[i],[x1,d1]=knots[i+1],a=anchors[i],b=anchors[i+1],mid=projected[i]
      // Side frames touch the edge of the great arch. Match the exterior
      // spring and the back wall at the two other corners.
      const surface=(u,v)=>{
        const r=1-v,m=sin(PI*u),e=lerp(x,x1,u)*r
        const z=lerp(lerp(d,d1,u),boss[2],v)
        const end=i===0?1-u:i===2?u:0
        const bend=lerp(0,1.19,sin(v*PI))
        const y=lerp(lerp(21.334+(i===1?1.149:1.453)*m,boss[1],v)+bend,heightAt(e/bay),end)
        const U=lerp(lerp(a[0],b[0],u)+m*(mid[0]-(a[0]+b[0])/2),top[0],v)
        const V=lerp(lerp(a[1],b[1],u)+m*(mid[1]-(a[1]+b[1])/2),top[1],v)
        return [e,y,z,U,1-lerp(V,topCurve(e/bay),end*v)]
      }
      surf('wings',wings,'arch'+wing,25,24,surface)
      if(i>0){
        k.rib('stone',line(24,t=>P(...surface(0,t).slice(0,3))),.109,light,9)
        for(const h of [-.095,.095])
          k.rib('stone',line(24,t=>{const [x,y,z]=surface(0,t);return P(x+h,y+.016,z)}),.044,0xb8a18a,6)
      }
      k.rib('stone',line(22,t=>P(...surface(t,0).slice(0,3))),.116,light)
    }
    physical(0,boss[2],[[26.188,.061],[26.28,.212],[26.48,.326],[26.692,.183],[26.73,0]],13,light)
  }
  const mat=N?'albero':'bono',book=N?albero:bono
  const panel=(id,x,y,d,w,h,c=0xffffff)=>surf(mat,book,id,1,1,(u,v)=>[x+(u-.5)*w,y+h*v,d],c)
  const mm=0xe8d4ac,lipColour=0xc2a383
  function rail(){
    // Plan scale follows the two nearest free-standing piers. Each step
    // turns at both sides of the central outcrop.
    function apron(t,d){
      if(t<.53)return [t*1.883/.53,33.314-d]
      if(t<.74){
        const u=(t-.53)/.21,b=PI*.5*u
        return [1.883+(.825+.19*d)*sin(b),34.15-d-(.836)*cos(b)]
      }
      if(t<.86)return [lerp(2.708+.19*d,5.095,(t-.74)/.12),34.15-d]
      const u=(t-.86)/.14
      return [5.095+(.534+d)*sin(u*PI/2),34.957-(.807+d)*cos(u*PI/2)]
    }
    const ledge=(t,d)=>{
      const [x,z]=apron(Math.abs(t),d)
      return [x*Math.sign(t),z]
    }
    const riseCount=N?5:4,tread=N?.273:.34
    for(let i=0;i<riseCount;i++){
      const d=i*tread,y=floor*(1-i/riseCount)
      k.grid('baseCourse',68,1,(u,v)=>{
        const [x,z]=ledge(2*u-1,d+tread*(1-v))
        return [...P(x,y,z),x/1.881,z/1.7]
      },i%2?0x80604c:0xa87e66)
      k.grid('stone',68,1,(u,v)=>{
        const [x,z]=ledge(2*u-1,d+tread)
        return [...P(x,y-(1-v)*.173,z),x/1.913,v*.079]
      },0x715744)
      k.rib('baseCourse',line(68,t=>{const [x,z]=ledge(2*t-1,d+tread);return P(x,y,z)}),.024,0xc7866f,6)
    }
    if(south)gates(south,ledge,floor)
    else{
      for(const [h,r,c] of [[.068,.071,night],[.139,.042,0x745e48],[.944,.069,night],[1.003,.023,0xb99152]])
        k.rib('baseCourse',line(88,t=>{const [x,z]=ledge(2*t-1,0);return P(x,floor+h,z)}),r,c,7)
      const bounds=[0,.177,.342,.53,.655,.74,.801,.86,.93,1]
      for(const side of [-1,1]){
        for(let j=1;j<bounds.length;j++){
          const a=bounds[j-1],b=bounds[j]
          const pt=(u,v,shift=0)=>{
            const [x,z]=apron(lerp(a,b,u),0)
            return [x*side,floor+.11+.79*v,z-shift]
          }
          const [x,,z]=pt(1,0)
          physical(x,z,[[floor,.109],[floor+.145,.085],[floor+.39,.055],[floor+.83,.091],[floor+.992,.066]],9,0x3e4137,'alloy')
          if(j>1){
            surf('albero',albero,j%2?'railing':'desk',8,3,(u,v)=>[...pt(u,v),u,v])
            k.rib('baseCourse',line(20,t=>P(...pt(.52+.31*sin(t*tau),.11+.78*t,.014))),.043,mm,6)
          }else{
            for(const h of [.217,.74])k.rib('iron',line(36,t=>P(...pt(.5+.481*cos(t*tau),h+.175*sin(t*tau)))),.016,night)
            for(const q of [.21,.48,.79])k.rib('iron',[P(...pt(q,0)),P(...pt(q,1))],.016,night)
          }
        }
      }
    }
    // Only the narrow gated area in front of the altar is raised.
    k.grid('stone',68,1,(u,v)=>{
      const [x,z]=ledge(2*u-1,0)
      return [...P(x,floor,lerp(z,38.76,v)),x*.23,v*1.482]
    })
    block(0,.019,41.001,8.68,floor-.017,4.77,0xb39b87)
    surf('bono',bono,'mosaic',1,1,(u,v)=>[(u-.5)*6.39,floor+.007,36.57+3.27*v])
    for(let i=0;i<3;i++)block(0,floor+.156*i,41.334+i*.099,4.03-i*.396,.162,3.436-.27*i,i%2?0x603c29:0x493228)
    if(N){
      const R=(t)=>P(4.31+.03*sin(t*PI),.88+t*4.04,37.72)
      k.rib('gold',[R(0),R(1)],.038,gold)
      for(const pos of [[1.53,.156],[.72,.29],[.31,1.05]]){
        block(4.248,4.461-pos[1]*.41,37.72,pos[0],pos[1],.052,gold,'gold')
        panel('goldCross',4.248,4.461-pos[1]*.41,37.681,pos[0],pos[1],mm)
      }
    }
  }
  function statue(txt,x,y,d,h,rows,options={}){
    mantle(k,mat,book,txt,rows,(a,b,z)=>P(x+h*a,y+h*b,d-h*z),{depth:.443,sides:17,...options})
  }
  function column(x,d,bottom,shaftTop,end,r){
    const cap=shaftTop-.11
    physical(x,d,[[bottom-.12,r*1.472],[bottom+.01,r*1.476],[bottom+.087,r*1.23],[bottom+.13,r*1.34],[bottom+.17,r]],17,0x413732,'baseCourse')
    for(const [key,y0,y1,profile]of [['column'+wing,bottom+.143,shaftTop,[1,1.023,1.015,1, .966,.918,.907]],['cap'+wing,cap,end,[.91,1.2,1.14,1.38,1.51,1.62,1.6]]]){
      for(let n=0;n<3;n++)surf(mat,book,key,10,profile.length-1,(u,v)=>{
        const a=(u+n-.5)*tau/3,rr=profile[Math.round(v*(profile.length-1))]*r
        return [x+sin(a)*rr,lerp(y0,y1,v),d-cos(a)*rr,u,v,.68+.36*cos(a)]
      })
    }
    for(const [y,h,rad,tint] of [[end,.172,1.79,mm],[end+.18,.316,1.49,0xbc9677],[end+.48,.16,1.69,mm],[end+.62,.113,1.93,light]]){
      block(x,y,d,rad*r*2,h,rad*r*2,tint)
    }
  }
  // A manually traced silhouette for each of the six large groups.
  // Weight the visible relief by distance from the contour. A second
  // surface closes the back. It has no false mirror copy of the image.
  function sculpture(id,x,y,d,h,w,tint=0xffffff,depthScale=.355){
    const [off,n,m]=figures[id]
    if(off+n*m>depth.length)throw Error('石像深度数据不完整 '+id)
    for(const front of [true,false]){
      k.grid(front?mat:'baseCourse',n-1,m-1,(u,v)=>{
        const t=front?u:1-u
        const raw=depth[off+Math.round(v*(m-1))*n+Math.round(t*(n-1))]
        const relief=raw/255
        const z=d+(front?-1:.61)*depthScale*relief
        const gain=raw?front?.66+.51*relief:.433+.318*relief:0
        return [...P(x+w*(t-.5),y+v*h,z),...(front?uv(book,id,t,v):[t,v]),gain]
      },front?tint:0xae9b85,true)
    }
  }
  function statues(){
    for(const f of [-1,1]){
      const x=3.652*f,d=39.094
      block(x,floor,d,1.084,1.395,1.089,lipColour)
      panel('podium'+wing,x,floor+.118,d-.556,.952,1.142)
      for(const y of [floor,2.098,2.162])block(x,y,d,1.146,.091,1.156,mm)
      sculpture(wing+(f<0?'left':'right'),x,2.226,d-.129,2.99,f<0?1.645:1.384,0xfcfcff,.451)
    }
    sculpture('Nvirgin',0,3.314,41.861,3.12,1.405,0xfff9ec,.479)
    sculpture('NputtoL',-.48,6.084,41.95,.862,.471,0xfff1db,.136)
    sculpture('NputtoR',.443,6.138,41.95,.875,.454,0xfff1db,.133)
    physical(0,41.736,[[6.637,.18],[6.656,.224],[6.707,.194],[6.749,.214],[6.77,.187]],21,gold,'gold')
    for(let n=0;n<8;n++){
      const a=tau*n/8
      k.rib('gold',line(11,u=>P(.194*cos(a)*cos(PI*u/2),6.739+.198*sin(PI*u/2),41.736+.194*sin(a)*cos(PI*u/2))),.012,gold,6)
    }
    physical(0,41.736,[[6.914,.029],[6.976,.054],[7.026,.008]],10,gold,'gold')
    const low=[[.011,.338,.623],[.11,.182,.828],[.24,.046,.983],[.48,.103,.936],[.69,.126,.932],[.88,.232,.777],[.98,.056,.961]]
    for(const f of [-1,1])
      statue('saint'+wing+(f<0?'L':'R'),2.52*f,10.283,41.91,1.677,low,{ratio:.555})
    statue('angels'+wing,0,10.824,41.884,1.766,[[.027,.42,.677],[.141,.293,.793],[.282,.117,.831],[.426,.098,.903],[.594,.01,.985],[.878,.064,.94],[.99,.098,.942]],{ratio:N?1.639:.925})
  }
  function shrine(){
    const body=0x815d42
    block(0,1.08,42.433,5.9,2.31,1.493,body)
    block(0,1.194,41.441,4.86,1.252,1.792,light)
    panel('table'+wing,0,1.257,40.522,3.012,1.08)
    panel('base'+wing,0,1.161,41.645,5.931,2.217)
    for(const [y,d,w,t,h]of [[1.236,41.282,5.1,1.613,.08],[2.291,41.973,6.381,1.402,.158],[2.426,42.03,6.131,1.234,.09],[3.252,42.134,6.207,1.077,.113]]){
      block(0,y,d,w,h,t,mm)
    }
    block(0,3.29,42.914,5.83,5.39,.884,0x412e21)
    // Keep a dark niche behind the freestanding central figure. The
    // original uncropped photograph doubles the face in oblique views.
    const niche=(u,v)=>{
      const x=(u-.5)*3.087,y=6.673+Math.sqrt(Math.max(0,.96**2-x*x))
      return [x,lerp(y,8.073,v),42.126,u,(lerp(y,8.073,v)-3.37)/4.769]
    }
    surf(mat,book,'drum'+wing,38,5,niche)
    k.grid('stone',28,4,(u,v)=>{
      const x=(u-.5)*1.978
      return [...P(x,3.279+v*4.533,41.741+.625*Math.sqrt(Math.max(0,1-(u*2-1)**2))),u,v,.164]
    },0x644636)
    for(const f of [-1,1]){
      column(2.57*f,42.042,3.3,7.512,8.046,.223)
      column(1.961*f,41.601,3.304,7.661,8.226,.264)
      block(f*1.211,3.317,41.955,.592,4.668,.74,mm)
      panel('wing'+wing+(f===1?'R':''),f*1.211,3.328,41.571,.59,4.653)
      for(const x of [.908,1.536])for(const [r,t] of [[.047,mm],[.016,gold]])
        lineAt([x*f,3.326,41.619-r],[x*f,7.672,41.619-r],r,t)
    }
    for(const f of [0,.078,.167]){
      k.rib('baseCourse',line(32,t=>P((.922+f)*cos(t*PI),6.786+(.922+f)*sin(t*PI),41.639)),.058,f>.12?gold:mm,9)
    }
    // Project only the curved tympanum. Separate crest figures stand
    // forward of the back window, free of its mullions.
    block(0,8.061,42.406,3.331,1.432,.837,lipColour)
    block(0,8.889,42.212,5.991,.438,.673,mm)
    const front=(u,v)=>{
      const x=u*2-1,h=9.457+1.749*(1-x*x*.83),lo=8.113+.473*(1-Math.abs(x)),y=lerp(lo,h,v)
      return [x*2.982,y,41.446+.157*Math.abs(x)+.223*sin(PI*v),u,(y-8.035)/3.213]
    }
    surf(mat,book,'crown'+wing,42,14,front)
    for(const f of [0,.07,.147]){
      k.rib('baseCourse',line(40,t=>P(...front(t,1-f).slice(0,3))),f===0?.086:.034,f?0xb8a18a:light,8)
    }
    block(0,8.532,41.627,2.233,.829,.45,night)
    panel('inscription'+wing,0,8.568,41.391,2.139,.712,0xfffcec)
    panel('letteringN',0,8.613,41.378,1.881,.59)
    for(const h of [8.495,9.24]){
      block(0,h,41.378,2.218,.068,.101,gold,'gold')
      for(const f of [-1,1])physical(1.074*f,41.367,[[h-.073,.066],[h+.01,.1],[h+.102,.021]],9,mm)
    }
    for(let j=0;j<31;j++){
      const [x,y,d]=front(.056+j*.0296,.822)
      block(x,y,d-.11,.081,.103,.149,gold)
    }
    if(N){
      const shelf=40.913
      block(0,2.386,shelf,.98,.583,.671,brown,'gold')
      panel('tabernacle',0,2.425,shelf-.341,.851,.485)
      for(const y of [2.397,2.988])block(0,y,shelf,1.023,.077,.744,0xd09743,'gold')
      physical(0,shelf,[[2.953,.41],[3.18,.351],[3.282,.412],[3.317,.321],[3.413,.244],[3.668,.16],[3.764,.093],[3.829,0]],18,0xc69c68,'gold')
      sculpture('Nspire',0,2.433,shelf-.175,1.315,1.055,0xfff3db,.202)
      block(0,3.761,shelf,.044,.86,.077,0xe0b463,'gold')
      block(0,4.368,shelf,.509,.053,.077,0xe0b463,'gold')
      for(const f of [-1,1])for(let i=0;i<3;i++){
        const x=f*(1.06+.672*i)
        physical(x,41.056,[[2.464,.239],[2.544,.212],[2.687,.149],[2.963,.062],[3.055,.142],[3.155,.078],[3.411,.119],[3.459,.036]],16,0xcca34f,'gold')
        sculpture('Ntorch',x,2.465,40.965,1.035,.423,0xffedd3,.084)
        physical(x,41.056,[[3.448,.037],[4.967,.037],[4.969,.001]],10,0xfff3ce)
      }
    }
    statues()
  }
  shell();rail()
  if(south){
    sanGiovanni(south)
    south.finish(group,mats)
  }else shrine()
}
export function chapels(group,mats){
  for(const s of [-1,1]){
    const k=workshop(mats,s<0?'北横厅 · 树下圣母礼拜堂':'南横厅 · 圣若望礼拜堂')
    transept(k,s,group,mats)
    k.finish(group)
  }
}
