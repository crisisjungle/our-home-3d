// SS Nome, apse above the Gloria. All control points refer to the
// 1920 x 2880 master (Mattis 005). They are fixed to the geometry, so
// moving to the side does not make the ornament follow the observer.
import { PI, tex } from './stonework.js'
import { relief } from './carved-relief.js'

const pair=[-1,1],sheet=tex('nomeApse',0xffeddf,null,.873)
const soft=0x493b2e,brass=0x876539,shadow=0x42382d
const uv=(u,v)=>[(u-320)/1280,1-(v-500)/2048]
const clamp=(p,l,h)=>Math.min(h,Math.max(l,p))
const blend=(a,c,t)=>a+(c-a)*t
const spot=(p,u,v)=>[p,uv(u,v)]
function grid(b,h,w,point,m=sheet){
  let row
  for(let j=0;j<=h;j++){
    const next=Array.from({length:w+1},(_,i)=>point(j/h,i/w))
    if(j)for(let i=0;i<w;i++){
      const q=[row[i],row[i+1],next[i+1],next[i]]
      b.surface(q.map(a=>a[0]),m,q.map(a=>a[1]))
    }
    row=next
  }
}

// Front-facing sample of the curved vault. Beyond the limits of the
// photographed arch keep only the unoccluded edge pigment. In particular,
// do not copy the pale foreground arch onto the recesses behind it.
function painted(p){
  const x=p[0]+18.12,h=p[1]-1.63992,z=p[2]
  const d=(x+.296368*h)/1.04299
  const v=clamp(1440-4300.8*(h-.296368*x)/(d*1.04299),568,1474)
  const edge=550*Math.sqrt(Math.max(.033,1-(Math.max(0,1012-v)/464)**2))
  return spot(p,960+clamp(4300.8*z/d,-edge,edge),v)
}
const at=(a,r,cut,w,y)=>[cut*r*Math.cos(a),y,w*r*Math.sin(a)]
const height=r=>10.657+.917*(1-r*r)
const moulding=[[10.657,1],[10.621,.988],[10.571,.986],[10.543,.999],
  [10.493,.984],[10.452,.979],[10.403,.987],[10.367,.999],[10.317,.995],
  [10.295,.981],[10.227,.975],[10.154,.982],[10.126,1],[10.076,1],[9.979,1]]

// The cornice under the shell dips towards the middle of the image. It
// returns around the sides of a shallow saucer.
function saucer(b,w,cut,spring,rise){
  const n=72
  const roof=(t,v)=>{
    const a=(v-.5)*PI,r=.004+.996*t
    const p=at(a,r,cut,w,height(r))
    const [,coords]=painted(p)
    const x=320+coords[0]*1280,y=2548-coords[1]*2048
    // Small raised shell and the fan of scallops around its hinge.
    const dist=Math.hypot((x-960)/79,(y-888)/84)
    if(dist<1&&y<900){
      const ray=Math.atan2(x-960,895-y)
      p[1]-=(.035+.072*dist+.033*Math.cos(ray*18))*Math.min(1,7*(1-dist))
    }
    return [p,coords]
  }
  grid(b,36,n,roof)
  for(let k=0;k<n;k++){
    const q=[painted([0,height(.004),0]),roof(0,k/n),roof(0,(k+1)/n)]
    b.surface(q.map(a=>a[0]),sheet,q.map(a=>a[1]))
  }
  for(let i=1;i<moulding.length;i++){
    const [lo,u]=moulding[i-1],[hi,v]=moulding[i]
    grid(b,1,n,(t,s)=>painted(at((s-.5)*PI,blend(u,v,t),cut,w,blend(lo,hi,t))))
  }
  // Fill the sides of the oval seat, stopping at the straight rear
  // spandrel. The upper surfaces behind the arch are concealed in 005.
  for(const sign of pair)grid(b,6,n/2,(t,s)=>{
    const a=s*PI/2,c=Math.cos(a)
    return painted([cut*blend(c,1,t),9.979-.802*t*(1-c),sign*w*Math.sin(a)])
  })
  for(const sign of pair){
    grid(b,1,n/2,(t,s)=>{
      const z=w*s*sign
      return painted([0,blend(height(Math.max(.004,s)),spring+rise+.067,t),z])
    })
    // The inset arch rises along the underside of the triangular fill.
    grid(b,1,n/2,(t,s)=>{
      const c=Math.cos(s*PI/2)
      return painted([0,blend(spring+rise*.843*c,height(Math.sin(s*PI/2)),t),w*sign*Math.sin(s*PI/2)])
    })
    // Match each of the six edges at the side wall to the fill above.
    // A single large face leaves a T-junction on the sloping edge.
    for(let i=0;i<6;i++){
      const wall=(q,roof)=>[cut*q,roof?9.979-.802*q:spring,sign*w]
      b.surface([wall(i/6,false),wall((i+1)/6,false),
        wall((i+1)/6,true),wall(i/6,true)],soft)
    }
  }
  // Sweep the bronze lip underneath the pale triumphal arch. The return
  // has measurable depth, so it must traverse several rows of the image.
  const turn=[[-.19,.131,511],[-.155,.103,517],[-.143,.073,524],
    [-.097,.062,528],[-.083,.02,533],[.003,.006,537],[.11,.026,544],[.155,.097,552]]
  for(let i=1;i<turn.length;i++)grid(b,1,48,(t,v)=>{
    const [x,d,mark]=turn[i-1+t],a=v*PI
    const p=[x,spring+(rise*.843+d)*Math.sin(a),(w+d)*Math.cos(a)]
    const u=960+(558+.4*(mark-535))*Math.cos(a)
    return spot(p,u,1021-(1021-mark)*Math.sin(a))
  },tex('nomeApse',0xf6e6cd,null,.634))
}

const archRise=2.047,opening=2.12
function shoulders(b,cut,w,impost){
  // The 28 inner segments and eight jamb segments rise to the 36
  // rim stations of each half of the saucer. Sampling the top edge on
  // the jamb's linear z increments opens a slit at the steepest part.
  const outer=(sign,y,z,t,u)=>{
    const a=t*PI/72
    return painted([cut,blend(y,9.177+.802*Math.cos(a),u),
      blend(z,w*sign*Math.sin(a),u)])
  }
  for(const sign of pair){
    grid(b,8,28,(u,v)=>{
      const a=v*PI/2,z=opening*sign*Math.sin(a)
      return outer(sign,impost+archRise*Math.cos(a),z,v*28,u)
    })
    grid(b,8,8,(u,v)=>{
      const z=sign*blend(opening,w,v)
      return outer(sign,impost,z,28+v*8,u)
    })
  }
  // Three stepped fillets follow the two-colour marble surround.
  for(const [dr,t,d] of [[.004,.041,.047],[.107,.039,.085],[.157,.029,.06],
    [.291,.043,.09],[.361,.066,.097],[.44,.073,.131]]){
    const m=tex('nomeApse',0xfff4e6,p=>painted(p)[1],.814)
    b.ring(cut-.008,impost,0,opening+dr,archRise+dr,t,d,m,56,0,PI)
  }
}

const nodes=[[0,0],[.206,.016],[.32,.024],[.399,.042],[.444,.013],
  [.616,.013],[.637,.041],[.68,.012],[.997,0]]
// Keep the outer wall, intrados and horizontal stone ledge on exactly
// the same stations. The lower edge of each moulding also returns at
// the spring, by up to 42 mm. A simple elliptical insert leaves slits.
const stations=nodes.slice(1).flatMap(([a,d],j)=>{
  const [f,e]=nodes[j]
  return Array.from({length:6},(_,i)=>[blend(f,a,i/6),blend(e,d,i/6)])
}).concat([nodes.at(-1),[1,0]])
export const conchAngles=stations.map(([q])=>PI/2*q)
function conch(b,w,cut,back,impost){
  // Alternating stars and flowers are narrower towards the small
  // scalloped top panel. The lower ledge is behind the gold canopy.
  const shape=(t,v,offset=0)=>{
    const a=(v-.5)*PI,d=t*PI/2
    return [cut+(back-cut)*Math.sin(d)-offset,
      impost+(archRise-offset)*Math.cos(d)*Math.cos(a),
      (opening-offset)*Math.cos(d)*Math.sin(a)]
  }
  for(let i=1;i<nodes.length;i++){
    const [f,d0]=nodes[i-1],[g,d1]=nodes[i]
    grid(b,6,64,(t,v)=>{
      const p=shape(blend(f,g,t),v,blend(d0,d1,t))
      const x=p[0]+18.12,h=p[1]-1.63992,d=(x+.296368*h)/1.04299
      const u=960+4300.8*p[2]/d
      const y=clamp(1440-4300.8*(h-.296368*x)/(d*1.04299),1131,1540)
      return [p,[(u-320)/1280,1-(1168+y-1110)/2048]]
    },tex('nomeApse',0xfff1de,null,.667))
  }
  for(let j=0;j<64;j++){
    const a=shape(.997,j/64),c=shape(.997,(j+1)/64)
    b.surface([a,c,[back,impost,0]],shadow)
  }
  for(const s of pair){
    let prior
    for(let k=0;k<stations.length;k++){
      const [q,d]=stations[k],a=conchAngles[k]
      const inner=shape(q,s===1?1:0,d)
      const outer=[cut+(back-cut)*Math.sin(a),impost,s*w*Math.cos(a)]
      const next=[spot(inner,960+s*294,1531-13*q),spot(outer,960+s*375,1531-13*q)]
      if(prior){
        const strip=q===1?[...prior,next[0]]:[...prior,next[1],next[0]]
        b.surface(strip.map(a=>a[0]),sheet,strip.map(a=>a[1]))
      }
      prior=next
    }
  }
}

export function nomeCeiling(b,width,spring,rise,cut,back,impost){
  const w=width/2
  saucer(b,w,cut,spring,rise)
  shoulders(b,cut,w,impost)
  conch(b,w,cut,back,impost)
}

// Golden openwork and chains. Mattis 005 shows the small pendant at
// the top and both spiral arms. Mattis 006 enlarges the central rosette.
// Depths of the folded leaves are estimates. No hidden rays were added.
export function baldacchino(b,face){
  const shift=face-.418,foot=7.764,scale=.00528
  const p=(u,v,d=0)=>[shift-d,foot+(1495-v)*scale,(u-960)*scale]
  const y=v=>p(960,v)[1]
  const arm=(trace,d,thick,gain=1)=>{
    const relative=trace.map(([v,l,r])=>[v-500,l-320,r-320])
    relief(b,sheet,[1280,2048],relative,[shift-d,foot,0],[640,995],scale,thick,soft,gain*.715,.42)
  }
  const mirror=rows=>rows.map(([v,l,r])=>[v,1920-r,1920-l])
  const stem=[[1334,885,894],[1343,869,911],[1355,858,918],
    [1371,861,913],[1387,870,900],[1413,866,899],[1436,868,901],
    [1456,872,906],[1476,881,911],[1489,895,916]]
  const curls=[[1362,815,828],[1374,803,831],[1392,801,818],[1411,787,805],
    [1436,781,798],[1452,784,803],[1467,793,815],[1478,806,837],[1488,824,856]]
  const flowers=[[1412,836,847],[1423,818,862],[1440,810,864],[1456,816,861],
    [1472,823,856],[1482,835,847]]
  for(const rows of [curls,mirror(curls)])arm(rows,-.103,.061,1.385)
  for(const rows of [flowers,mirror(flowers)])arm(rows,-.044,.097,1.237)
  for(const rows of [stem,mirror(stem)])arm(rows,.019,.11,1.239)
  arm([[1405,953,963],[1415,940,978],[1430,929,990],[1451,929,989],
    [1466,939,979],[1473,951,968],[1480,929,989],[1490,914,1006],
    [1498,906,1012]],.047,.098,1.294)
  // The rolled top of the canopy meets both scrolls. It turns behind
  // the angel on the left. The hand remains on the lower sculpted face.
  const lip=[[1488,.012],[1491,.042],[1493,.021],[1495,.037],[1498,.043],
    [1502,.017],[1505,.015],[1508,.041],[1512,.029]]
  for(let i=1;i<lip.length;i++)grid(b,1,26,(t,v)=>{
    const [level,d]=lip[i-1+t],q=2*v-1
    const pos=p(960+132*q,level+26*q*q,d-.271*q*q)
    return spot(pos,964+34*q,level+2*q*q)
  },tex('nomeApse',0xffedca,null,.791))
  // Gilded suspension bulb, smaller beaded collar, and two lengths of
  // beads on either side. The chain hangs from the boss in the shell.
  const globe=tex('nomeApse',0xfff3df,([,h,z])=>uv(960+z/scale,1495-(h-foot)/scale),1.513)
  const axis=shift+.049
  b.lathe(axis,0,[[y(1282),.061],[y(1271),.103],[y(1266),.096],
    [y(1257),.132],[y(1243),.152],[y(1230),.127],[y(1219),.073],[y(1215),.049]],globe,20)
  b.cylinder(axis,0,y(1222),y(1177),.018,brass,8)
  b.bead(axis,y(1207),0,.051,brass,10,.076)
  b.bead(axis,y(1194),0,.063,soft,8,.026)
  for(const sign of pair){
    const bead=(u,v,d)=>p(960+sign*u,v,d)
    const path=[
      [[12,1262,-.038],[23,1305,-.034],[43,1334,.011],[68,1349,.037]],
      [[24,1266,-.056],[38,1321,-.088],[75,1363,-.11],[117,1371,-.112],[148,1368,-.117]],
    ]
    for(const nodes of path){
      for(let i=1;i<nodes.length;i++){
        const a=bead(...nodes[i-1]),c=bead(...nodes[i])
        b.beam(a,c,.014,soft,.017)
        const n=Math.max(2,Math.round(Math.hypot(...a.map((v,j)=>v-c[j]))/.063))
        for(let k=0;k<n;k++){
          const q=a.map((v,j)=>blend(v,c[j],k/n))
          b.bead(...q,.024,k%2?0x5e482e:0x715337,6)
        }
      }
    }
    // A turned support joins each curved arm to the lower gilt band.
    for(const [u,v,d] of [[58,1475,-.013],[124,1475,-.142],[112,1470,-.113]]){
      b.beam(bead(u,v,d),bead(u-4,1508,-.014-.26*(u/132)**2),.037,soft,.047)
    }
  }
}
