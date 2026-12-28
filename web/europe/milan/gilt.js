// Metres from the cloud base. The local forward axis points to the
// piazza. See calibrate-lamps.py for the May 2022 crops and the fit.
import * as T from 'three'
import {GOLD,METAL,TAU} from './stone.js'

const scale=4.16, iron=0x48443d,steel=0x807b70,cable=0x302e2a,leaf=0xeab952
export const LENS=25
const norm=p=>p.map(k=>k/scale)
const radial=(theta,r,y)=>{
  const a=theta*Math.PI/180
  return [r*Math.cos(a),y,r*Math.sin(a)]
}
const slide=(p,v,k)=>p.map((x,i)=>x+k*v[i])
const mix=(p,q,t)=>p.map((x,i)=>x*(1-t)+q[i]*t)
function bar(b,p,q,r,c=iron,t=r,mode=METAL,n=b.level===2?7:4){
  b.rod(norm(p),norm(q),r/scale,c,n,t/scale,mode)
}
const rings=[[-.127,.73],[.433,.742]]
// First five columns give the ring, azimuth, reach, lamp height and
// a flag for a point behind the column not seen in the three close-ups.
// Two hidden positions are interpolated from the arc, not measured.
// Last two columns are aiming estimates, not a manufacturer focus chart.
const array=[
  [0,104.07,1.401,-.057,0,3.16,34],[0,70.70,1.390,-.102,0,2.45,41],
  [0,33.10,1.402,-.134,0,2.36,43],[0,344.71,1.430,-.085,0,2.14,49],
  [0,313.79,1.443,-.142,0,3.01,38],[0,282.12,1.431,-.059,0,2.44,42],
  [0,218.49,1.385,-.139,0,2.17,48],[0,178.88,1.358,-.092,0,3.03,37],
  [0,137.85,1.380,-.036,0,2.05,51],[0,250.31,1.408,-.099,1,2.64,40],
  [1,145.28,1.434,.358,0,.37,83],[1,101.18,1.434,.478,0,1.53,54],
  [1,49.79,1.393,.319,0,.52,72],[1,11.94,1.417,.406,0,1.16,69],
  [1,324.37,1.446,.312,0,.39,100],[1,189.42,1.416,.448,0,1.32,49],
  [1,242.29,1.461,.405,0,.49,79],[1,283.33,1.454,.359,1,1.37,58]
]
const xyz=(p,aim,spread,base=null,estimated=false)=>({
  p,base,estimated,axis:new T.Vector3(...aim).sub(new T.Vector3(...p)).normalize().toArray(),
  cone:Math.cos(spread*Math.PI/360)
})
export const lamps=array.map(([ring,theta,r,h,unknown,to,angle])=>{
  const [y,start]=rings[ring]
  return xyz(radial(theta,r,h),[0,to,0],angle,radial(theta,start,y),!!unknown)
})
lamps.push(
  xyz([-.725,2.851,.927],[-.078,3.541,.174],37),
  xyz([-.495,3.411,-.671],[.009,3.549,-.09],41),
  xyz([-.514,3.272,-.643],[.12,2.454,-.167],52)
)

function projectors(b){
  const hi=b.level===2,steps=hi?52:22
  for(const [h,r] of rings){
    for(let j=0;j<steps;j++)
      bar(b,radial(360*j/steps,r,h),radial(360*(j+1)/steps,r,h),.021,iron)
  }
  for(const a of [50,143,229,323]){
    bar(b,radial(a,.73,-.127),radial(a,.742,.433),.018)
    bar(b,radial(a,.728,-.121),radial(a,.492,-1.359),.023,steel)
  }
  const support=staffPoint(3.228)
  const back=[-.832,3.335,-.446]
  bar(b,support,back,.036,steel,.021)
  bar(b,staffPoint(3.841),back,.004)
  bar(b,staffPoint(3.16),back,.006)
  for(let i=0;i<lamps.length;i++){
    const {base,p,axis}=lamps[i]
    const seat=slide(p,axis,-.028),rear=slide(p,axis,-.053),rim=slide(p,axis,.04)
    const mount=base||(i===18?staffPoint(3.086):back)
    const foot=base?[p[0],p[1]-.062,p[2]]:seat
    bar(b,mount,foot,base?.011:.012,steel,.008)
    if(base)bar(b,foot,seat,.008)
    bar(b,rear,rim,.035,iron,.035,METAL,hi?10:6)
    bar(b,rear,slide(rear,axis,-.004),.035,steel,0)
    bar(b,rim,slide(rim,axis,.001),.029,0xb8bcc0,0,LENS,hi?10:6)
    if(!hi)continue
    bar(b,rim,slide(rim,axis,-.013),.036,steel,.036,METAL,10)
    bar(b,mount,mix(mount,foot,.08),.018,iron)
    const pivot=mix(mount,foot,.67)
    const joint=mix(pivot,rear,.56)
    b.sweep([pivot,[joint[0],joint[1]-.069,joint[2]],rear].map(norm),
      [.0022/scale,.0022/scale,.0022/scale],cable,METAL,4,3)
  }
}

const staffPoint=y=>[-.595-.058*y,y,.383+.0415*y]
function pole(b){
  const hi=b.level===2
  const hook=staffPoint(2.353),post=staffPoint(4.209)
  // Tubular grounded conductor, halberd and flag line. The fork at
  // the very top is above the 4.16 m gilded figure and its star crown.
  bar(b,staffPoint(-.09),post,.041,steel,.033)
  bar(b,post,staffPoint(6.18),.017,iron,.008)
  for(const [dx,dz] of [[0,0],[.068,.038],[-.071,.041],[.019,-.071]])
    bar(b,staffPoint(6.144),slide(staffPoint(6.278),[dx,0,dz],1),.004,steel,.0018)
  for(const k of [.12,.431,.927,1.596,2.276,2.435,3.091,3.192,3.767,5.799])
    bar(b,staffPoint(k),staffPoint(k+.042),.048,iron)
  const knee=radial(59,.738,.435)
  bar(b,knee,hook,.009,steel)
  bar(b,radial(100,.738,.435),hook,.008,iron)
  bar(b,staffPoint(.424),radial(146,.739,.435),.026)
  bar(b,staffPoint(-.085),[-.479,-1.432,.239],.032,steel)
  const pulley=slide(staffPoint(3.812),[-.075,0,.017],1)
  bar(b,pulley,staffPoint(3.812),.012)
  bar(b,pulley,[pulley[0],-1.33,pulley[2]],.0029,cable)
  if(hi)for(let j=0;j<8;j++){
    const y=.422+j*.333
    const q=staffPoint(y)
    bar(b,slide(q,[.02,0,.028],1),slide(q,[.091,.021,.025],1),.006)
  }
  // The crest is turned relative to the façade. Both leaves have a
  // raised midrib. The small concave edge is on the viewer's left.
  const shape=[[-.287,.199],[-.344,.172],[-.382,.115],[-.399,.032],[-.387,-.052],
    [-.356,-.123],[-.294,-.176],[-.322,-.092],[-.308,-.051],[-.267,-.025],
    [-.093,-.022],[-.062,-.048],[.167,-.035],[.233,-.048],[.291,-.078],
    [.365,-.073],[.44,-.029],[.54,0],[.44,.033],[.355,.076],[.287,.079],
    [.201,.044],[.146,.036],[-.07,.044],[-.22,.053],[-.278,.068],[-.308,.099],[-.311,.144]]
  b.at(...norm(post),.584,t=>{
    t.polygon(shape.map(a=>a.map(v=>v/scale)),0,.024/scale,leaf,GOLD)
    for(const k of [-1,1]){
      for(let i=0;i<shape.length;i++){
        const [x,y]=shape[i],[u,v]=shape[(i+1)%shape.length]
        const axle=a=>Math.min(.321,Math.max(-.331,a))
        const p=[x,y,k*.012],q=[u,v,k*.012]
        const a=[axle(u),0,k*.047],c=[axle(x),0,k*.047]
        if(Math.abs(axle(u)-axle(x))>.0001)t.face(norm(p),norm(q),norm(a),norm(c),leaf,GOLD)
        else t.face(norm(p),norm(q),norm(a),null,leaf,GOLD)
      }
    }
  })
  const profile=[[-.408,.032],[-.316,.042],[-.285,.076],[-.24,.048],
    [-.197,.042],[-.173,.101],[-.132,.114],[-.081,.083],[-.065,.042],
    [.109,.045],[.115,.071],[.168,.071],[.21,.086],[.263,.067],[.277,.049],
    [.318,.047],[.331,.152],[.4,.148],[.465,.098],[.55,.043],[.669,.011]]
  for(let i=1;i<profile.length;i++){
    const [a,r]=profile[i-1],[q,s]=profile[i]
    bar(b,staffPoint(4.209+a),staffPoint(4.209+q),r,leaf,s,GOLD,hi?14:7)
  }
}

export function apparatus(b){
  pole(b)
  projectors(b)
}
