// Smiřický palác, 6/18. Pixel stations on the 960-wide S23 proof.
// X follows the KR facade breaks rather than a single straight plane.
import {mix,TAU} from '../../vitus/mesh.js'
import {face} from './profile.js'
import {relief,mint,pine} from './relief.js'

const X=p=>-562.5+(p-59.65)/22.47
const H=q=>16.14+(509.2-q)/22.13
const map=(p,q)=>[(p-54)/787,(q-64)/413]
const G=(p,q,d=0)=>face(X(p),H(q),d)
const spans=[[81,143],[174,234],[273,334],[366,427],[471,529],[565,624],[662,723],[757,817]]
const rows=[[177,209],[245,281],[316,358],[399,454]]

function pediments(b,r){
  for(const [i,[a,c]] of spans.entries()){
    const m=(a+c)/2
    // The four central first-floor hoods have a split crown, the
    // centre four of the row above use the reverse profile.
    for(const j of [0,1]){
      const rounded=(i>=2&&i<=5)===!j
      const q0=j?291.8:373
      const point=(s,w=0)=>{
        const p=mix(a-5,c+5,s),u=Math.abs(2*s-1)
        const q=rounded?q0+9*(1-Math.sqrt(1-u*u)):q0+12*(2*u-u*u)
        return [p,q+w]
      }
      b.grid('smir',14,1,(s,t)=>G(...point(s,5.2*t),.114),
        (s,t)=>map(...point(s,5.2*t)),.978)
      for(const w of [0,5.2]){
        b.grid('smir',14,1,(s,t)=>G(...point(s,w),.114*t),
          s=>map(...point(s,w)),w?.602:1)
      }
      b.rail('stucco',Array.from({length:15},(_,k)=>G(...point(k/14),.124)),.042,5,mint)
      if(!j)r.plate(X(m-2.8),X(m+2.8),H(396),H(378),.066)
    }
  }
}

function crown(b,r){
  const left=X(60),right=X(838)
  for(const [l,h] of [[60,269],[630,838]]){
    r.panel(X(l),X(h),H(146),H(129))
    b.prism('stucco',face,X(l),X(h),H(146),H(129),-.506,-.04,.768)
    b.line('tile',G(l,129,.006),G(h,129,.006),.064,6,.921)
  }
  for(const p of [258,638]){
    r.plate(X(p-11.5),X(p+11.5),H(146),H(119.5),.191)
    b.prism('stucco',face,X(p-11.5),X(p+11.5),H(146),H(120),-.435,-.009,.865)
    const [x,y,z]=G(p,119.5,.017)
    b.lathe('ashlar',x,y,z,[[0,.212],[.079,.212],[.105,.127],[.194,.168],[.311,.192],[.421,.096],[.448,0]],10,.995)
  }
  // Segmental gable, with the low attic rising behind the crown.
  const edge=s=>89.25+56.8*Math.pow(Math.abs(s*2-1),1.61)
  const x=s=>mix(268,631,s)
  const side=(s,t)=>[x(s),mix(edge(s),146.4,t)]
  b.grid('smir',42,4,(s,t)=>G(...side(s,t),.086),(s,t)=>map(...side(s,t)))
  b.grid('stucco',42,4,(s,t)=>G(...side(s,t),-.437),null,.815)
  b.grid('stucco',42,1,(s,t)=>G(x(s),edge(s),mix(-.437,.133,t)),null,mint)
  for(const [q,d,radius] of [[.1,.123,.068],[3.2,.166,.083],[6.3,.119,.062]]){
    b.rail('stucco',Array.from({length:43},(_,i)=>G(x(i/42),edge(i/42)+q,d)),radius,6,mint)
  }
  r.panel(X(404),X(493),H(97.4),H(72),-.206)
  b.prism('stucco',face,X(404),X(493),H(99),H(72.3),-.622,-.227,.813)
  b.line('opal',G(403,72,-.154),G(494,72,-.154),.095,6,.943)
  const oval=(s,t,d)=>G(448.5+15*t*Math.cos(TAU*s),126.6+9*t*Math.sin(TAU*s),d)
  b.grid('smir',24,2,(s,t)=>oval(s,t,.104),
    (s,t)=>map(448.5+15*t*Math.cos(TAU*s),126.6+9*t*Math.sin(TAU*s)),.57)
  b.rail('stucco',Array.from({length:25},(_,i)=>oval(i/24,1.12,.183)),.097,6,mint)
  // The survey roof is retained. Join its straight eave to the
  // slightly bent parapet rather than moving the roof ridge.
  b.grid('stucco',42,1,(s,t)=>face(mix(left,right,s),H(146.2)+t*.347,-t*1.113),null,.768)
  // Two street-facing dormers visible on the tiled front slope (S23).
  for(const [p,x0] of [[292,-552.54],[665,-534.02]]){
    const w=.509,d=-3.31,y=37.114
    b.prism('timber',face,x0-w,x0+w,y-1.55,y,d-1.18,d,.674)
    b.grid('smir',3,2,(s,t)=>face(mix(x0-w,x0+w,s),mix(y-.766,y,t),d+.015),
      (s,t)=>map(mix(p-8,p+8,s),mix(108,96,t)),.875)
    b.prism('pantiles',face,x0-w-.135,x0+w+.135,y,y+.079,d-1.238,d+.164,.766,[1.85,1.2])
  }
}

export function smir(b){
  const r=relief(b,'smir',face,(x,h)=>map(59.65+(x+562.5)*22.47,509.2-(h-16.14)*22.13))
  const l=X(60),a=X(838)
  let previous=146
  for(const [top,bottom] of rows){
    r.panel(l,a,H(top),H(previous))
    r.windows(l,a,H(bottom),H(top),spans.map(([p,q])=>[X(p),X(q)]))
    previous=bottom
  }
  r.panel(l,a,17.684,H(previous))
  // Keep the cornice and pilaster breaks in the image, including
  // both recessed downpipes and the two wider centre pilasters.
  for(const [p,q] of [[61,72],[147,163],[242,263],[341,359],[434,461],[534,556],[631,650],[731,749],[824,834]]){
    r.plate(X(p),X(q),H(215),H(157),.102)
    r.plate(X(p),X(q),H(452),H(233),.119)
    r.plate(X(p-1.3),X(q+1.3),H(260),H(234),.161)
    r.plate(X(p-1.4),X(q+1.4),H(466),H(448),.169)
  }
  pediments(b,r)
  for(const [u,v,d] of [[147,152,.293],[152,159,.197],[159,163,.092],[214,219,.131],
      [219,224,.257],[224,231,.169],[359,362,.108],[454,459,.23],[470,476,.227]]){
    r.plate(l,a,H(v),H(u),d)
  }
  for(const p of [246.4,638.1]){
    b.rail('oxide',[G(p-3.7,147,.286),G(p-3.7,219,.315),G(p,231,.228),G(p,453,.227),G(p,476,.296)],.051,6,pine)
  }
  crown(b,r)
}
