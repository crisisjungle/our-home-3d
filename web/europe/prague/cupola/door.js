// Municipal tower doorway, not an entrance to the church. The coordinates
// of the relief are pixels of Baťha's 2008 frontal view V24 projected
// onto the south return with depths constrained by the V72 corner view.
import {seq,profile,white,lerp,tau,stone,shade,trim,deep} from './moulding.js'
const {sqrt,abs,sin,cos,PI,min,max}=Math
const W=179.075034,a=1.85808332*PI/180,c=cos(a),s=sin(a)
const axis=(x,y,z)=>[-563.059411+c*x-s*z,y,-142.510409+c*z+s*x]
export const aperture=(x,y,z)=>axis((x-481)/W,12.340081+(1091-y)/W,z)
const clamp=x=>min(1,max(0,x))
const uv=(x,y)=>[clamp((x-180.5)/599),clamp((y-.5)/1089)]

// Shoe centres, with a 19 cm clearance at jambs, rear and the two
// shoulders where the passage opens out. The solid tower above this
// short recess is still the surface used by the flying camera.
export function bellThreshold(x,z){
  if(x< -564.41||x> -561.71||z< -146.56||z> -142.24)return
  const u=abs(c*(x+563.059411)+s*(z+142.510409))
  const d=c*(z+142.510409)-s*(x+563.059411)
  if(u>1.241||d>.187||d< -3.89)return
  if(d< -3.585||u>(d< -1.108?.772:.397))return null
  if(d>.046)return
  return d>=-.566?12.345665:12.478
}

function gate(m){
  const p=aperture, clay=0x8b8075
  function patch(nx,ny,fn,tint=white,tex=null){
    m.photo.grid(nx,ny,(...a)=>p(...fn(...a)),tint,'gate',(...a)=>uv(...(tex||fn)(...a)))
  }
  const face=(x0,y0,x1,y1,z)=>patch(2,3,(u,v)=>[lerp(x0,x1,u),lerp(y0,y1,v),z])
  // V24 resolves a striped riser and two visitors in shade. The visible
  // heads and shoes bound their depth given normal adult stature. Only
  // the recess visible from the street is modeled. There is no tower tour.
  m.stone.quad(p(367,1090,.046),p(600,1090,.046),p(600,1090,-.595),p(367,1090,-.595),0x736c63)
  const q=(x,y,z)=>axis(x,y,z)
  for(const [a,b,h,y,d] of [[-.61,.61,12.346,12.478,-.566],[-.965,.965,12.476,14.792,-3.777]]){
    m.stone.quad(q(a,h,d),q(b,h,d),q(b,y,d),q(a,y,d),d< -1?0x131315:0x27201d)
  }
  for(const [a,b,L]of [[-.61,.61,-.566],[-.965,.965,-.914]]){
    const R=L<-.9?-3.777:-.914
    m.stone.quad(q(a,12.478,L),q(b,12.478,L),q(b,12.478,R),q(a,12.478,R),0x332d29)
    m.stone.quad(q(a,14.789,L),q(a,14.789,R),q(b,14.789,R),q(b,14.789,L),0x151517)
    for(const t of [a,b]){
      m.stone.quad(q(t,12.475,L),q(t,12.475,R),q(t,14.79,R),q(t,14.79,L),0x191719)
      if(R< -1){
        const s=Math.sign(t)*.596
        m.stone.quad(q(t,12.475,L),q(s,12.475,L),q(s,14.79,L),q(t,14.79,L),0x251f1c)
      }
    }
  }
  m.stone.quad(p(372,657,-.01),p(591,657,-.01),p(591,657,-.94),p(372,657,-.94),0x51463e)
  for(const t of [0,1]){
    const side=(x,y,z)=>p(t?963-x:x,y,z)
    m.stone.quad(side(375,657,-.917),side(375,1091,-.917),side(375,1091,.011),side(375,657,.011),0x5c5046)
    for(const [x0,x1,z] of [[300,372,-.022],[255,300,-.041],[190,255,-.273]]){
      patch(3,7,(u,v)=>{
        const x=lerp(x0,x1,u),y=lerp(631,1093,v)
        return [t?963-x:x,y,z+.033*max(0,(y-1016)/77)]
      },white,(u,v)=>[t?961-lerp(x0,x1,u):lerp(x0,x1,u),631+454*v])
    }
    for(const [x,d0,d1] of [[255,-.273,-.024],[300,-.041,.005],[372,-.026,.013]]){
      m.stone.quad(side(x,628,d0),side(x,1093,d0),side(x,1093,d1),side(x,628,d1),clay)
    }
    const line=[[315,678],[324,676],[327,667],[350,667],[353,673],[361,677],
      [361,992],[354,995],[349,1005],[325,1005],[321,998],[315,994],[315,678]]
    m.stone.pipe(line.map(([x,y])=>side(x,y,-.015)),.007,0x695b53,4)
    m.stone.pipe([side(256,1016,-.014),side(307,1016,-.009),side(374,1016,.007)],.01,shade,5)
    m.stone.pipe([side(303,656,.007),side(303,1015,.007)],.012,0xa69886,4)
    // Curves on each side of the glazed fanlight.
    m.stone.pipe(seq(18,u=>side(254+18*sin(PI*u),227+213*u,-.011)),.015,stone)
    m.stone.pipe(seq(16,u=>side(241+32*cos(tau*u*1.17)*(1-.854*u),
      492-32*sin(tau*u*1.17)*(1-.854*u),.182)),.018,trim)
    // Return on the projecting shelf under the volute.
    const steps=[[623,-.108],[601,-.064],[582,.024],[576,.084],[563,.13],[557,.164],
      [545,.165],[538,.197],[525,.202],[520,.186],[520,-.042]]
    patch(8,steps.length-1,(u,v,i,j)=>{
      const [y,z]=steps[j]
      const x=lerp(202+.531*(y-520),323+.5*(y-520),u)
      return [t?960-x:x,y,z]
    })
  }
  face(375,658,590,756,-.063)
  for(const x of [381,474,489,582]){
    m.stone.pinch(p(x,660,-.038),p(x,748,-.038),.014,.016,0x352923,5)
  }
  // Rectified wall, with a shallow carved reveal around the fanlight.
  const xx=[188,226,257,289,302,313,356,372,388,420,460,478,500,538,582,591,606,650,676,705,732,772]
  const yy=[2,75,154,187,220,245,271,292,318,361,398,418,438,451,485,528,553,583,616,633,655]
  patch(xx.length-1,yy.length-1,(u,v,i,j)=>{
    const x=xx[i],y=yy[j]
    const offset=abs(x-480)
    const arc=Math.hypot(x-480,min(0,y-366))
    let r=offset>225?-.251:offset>173?-.079:-.046
    if(y<220)r=-.158
    else if(y<422&&arc<120)r=-.219
    else if(y>428&&y<553&&offset>129)r=.057
    else if(y>=551)r=-.011
    return [x,y,r]
  })
  m.stone.pipe(seq(28,u=>p(480+108*cos(PI*u),366-107*sin(PI*u),-.025)),.021,clay,6)
  m.stone.pinch(p(481,260,-.113),p(481,389,-.113),.014,.015,deep)
  for(const d of [-1,1]){
    m.stone.pipe(seq(23,u=>{
      const t=.238+u*1.101
      return p(480+d*156*cos(t),554-147*sin(t),.182)
    }),.029,stone,5)
  }
  // The shield is a separate carved volume. The outline follows the
  // shell, two rolls, escutcheon, leaves, and twin pendants.
  const edges=[[382,473,489],[389,459,501],[407,441,520],[425,434,529],
    [443,429,536],[468,408,554],[474,386,578],[492,378,586],[506,376,583],
    [534,387,580],[546,398,570],[552,401,562],[565,405,555],[583,405,553],
    [593,397,558],[600,417,537],[611,433,523],[621,433,527],[629,437,524],
    [641,445,512],[646,467,495]]
  const relief=(u,v,i,j)=>{
    const [y,x0,x1]=edges[j],x=lerp(x0,x1,u)
    const dx=(x-481)/108,dy=(y-535)/116
    const shell=clamp(1-((y-415)/45)**2)*.121
    const scroll=(.8+.2*cos(y*.112))*max(0,1-((abs(dx)-.63)/.23)**2)*.083
    const arms=.148*clamp(1-dx*dx-dy*dy)+.042*max(0,1-((abs(dx)-.451)/.044)**2)
    return [x,y,.203+arms+scroll+shell]
  }
  patch(34,edges.length-1,relief)
  for(const d of [0,1]){
    m.stone.grid(1,edges.length-1,(u,v,i,j)=>{
      const [x,y,z]=relief(d,v,i,j)
      return p(x,y,u?z:-.026)
    },0x695e55)
    const x=d?548:411,dir=d?1:-1
    m.stone.pipe(seq(19,u=>p(x+dir*15*cos(6.3*u)*(1-.75*u),
      494+16*sin(6.3*u)*(1-.75*u),.346-.022*u)),.015,0x76685a)
  }
  // The two half-courses rise to a stone key in the middle.
  const lip=[[0,86,156,.138],[59,113,185,.139],[125,136,202,.095],
    [197,149,215,.09],[241,161,222,.033],[257,166,225,.018],[294,172,232,-.056]]
  for(const d of [-1,1]){
    patch(lip.length-1,4,(u,v,i,j)=>{
      const [x,h,b,z]=lip[i]
      return [480+d*x,j===0?h:j===4?b:lerp(h,b,(j-1)/2),j===0?-.173:j===4?-.166:z]
    })
  }
}
function blocks(m){
  // V24 has a raked bed below each of the 3rd and 5th courses of the
  // transom. V72 ties both lines to the two pairs of lamp shadows.
  // Interpolate along each return instead of repeating the same strip.
  const joints=[[11.694,0],[12.19,0]]
  for(const y of [12.691,13.269,13.823,14.385,14.961,15.516,16.079,16.603,17.207]){
    const deep=y===14.961||y===16.079
    const r=deep?.019:.009
    joints.push([y-r,0],[y,deep?-.021:-.006],[y+r,0])
  }
  joints.push([17.32,0],[17.838,0],[18.595,0])
  for(const sign of [-1,1]){
    const h=sign<0?6.714:5.844
    const corners=[[1.187,-.281],[1.813,-.279],[2.434,-.273],[3.116,-.289],[3.682,-.267],[4.68,-.268],[h,-.275]]
    for(let j=1;j<corners.length;j++){
      const [x,d]=corners[j-1],[x1,d1]=corners[j]
      const U=u=>sign<0?1-u:u
      m.photo.grid(2,joints.length-1,(u,v,i,t)=>{
        const [y,r]=joints[t]
        return axis(sign*lerp(x,x1,U(u)),y,lerp(d,d1,U(u))+r)
      },0xf6f1ed,sign<0?'baseWest':'baseEast',
        (u,v,i,t)=>[(lerp(x,x1,U(u))-1.187)/(h-1.187),(18.595-joints[t][0])/(18.595-11.694)])
      m.stone.cornice((u,y,z)=>axis(sign*lerp(x,x1,(u+1)*.5),y,d+z),1,17.203,0,
        [[-.084,0],[-.017,.19],[.284,.204],[.326,.087],[.336,-.028]],0xada394)
    }
    const ends=sign<0?[[-h,-.275],[-6.809,-3.661],[-6.59,-5.175]]:
                         [[h,-.275],[5.816,-3.043],[5.247,-5.673]]
    for(let j=1;j<ends.length;j++){
      const [x,d]=ends[j-1],[x1,d1]=ends[j]
      m.photo.grid(3,4,(u,v)=>axis(lerp(x,x1,u),18.587-7.184*v,lerp(d,d1,u)),white,'foot')
    }
  }
  // Real coping retreats towards the narrower first order, out of
  // sight from the pavement but visible when flying close to the door.
  m.stone.grid(28,1,(u,v)=>axis((u-.5)*lerp(13.577,11.967,v)-.4,18.516+.087*v,-.314-v*1.918),shade)
}
export function portal(m){
  blocks(m)
  gate(m)
}
