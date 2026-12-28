// ZN49, front of G55 (working x 476). ZN48 gives the two bevels
// and the return on the west. These are deep screens in front of each
// octagon. Leave a gap below the helical leaves for the iron stay.
import {HALF,TAU,marble,trim,lintel,shade,CARVE,METAL,curve} from './stone.js'
import {bud} from './carving.js'
import {scallop} from './north-pinnacles.js'

const side=[-1,1],cove=0x8b7d73,iron=0x544840
const y=25.043,rise=2.319
const corners=[[.589,2.347],[1.36,1.578],[1.36,.439]]
const cap=0xd9cabc

function floret(b,x,h,z,k){
  b.shaft(x,h,z,[[0,.088],[.074,.132],[.133,.102],[.169,.156],[.223,.084],
    [.291,.113],[.349,.056],[.374,.092],[.425,.054],[.451,0]].map(([u,r])=>[u*k,r*k]),
    b.level>1?8:5,shade,TAU/16,CARVE)
  if(b.level===2)for(let i=0;i<4;i++)b.at(x,h,z,i*HALF,t=>{
    scallop(t,0,.071,.086,.116)
    scallop(t,0,.202,.069,.099)
  },k,k,k)
}

function hip(b,x,z,inner){
  const h=inner?3.311:3.578
  b.shaft(x,0,z,[[0,.148],[.487,.142],[.645,.167],[.821,.163],
    [1.472,.116],[2.366,.111],[2.521,.148],[2.552,.131],[2.764,.133],
    [2.908,.157],[3.032,.125],[3.14,.143],[h-.048,.088],[h,.118]],
    b.level>1?8:5,lintel,TAU/16,CARVE)
  floret(b,x,h,z,inner?.79:.953)
  if(b.level===2){
    b.pin(x,1.121,z+.113,1.281,.038,.042,trim,6,CARVE)
    b.shaft(x,2.366,z+.119,[[0,.042],[.105,.087],[.118,.086],[.142,.123],
      [.292,.095],[.433,.031],[.503,.064],[.553,0]],6,marble,0,CARVE)
    for(const s of side){
      scallop(b,x+.082*s,2.617,z+.161,.083)
      scallop(b,x+.094*s,2.723,z+.149,.101)
    }
  }
}

function opening(b,forward){
  const near=b.level===2
  const spring=.621
  for(const s of side){
    const inner=[[.408,0],[.407,spring],[.19,1.254],[.074,1.568],[0,1.729]]
    const outer=[[.591,0],[.591,spring],[.409,1.343],[.163,2.058],[0,rise]]
    const pts=q=>q.map(([x,t])=>[s*x,t])
    b.polygon(pts(inner.concat(outer.slice().reverse())),-.012,.201,marble,CARVE)
    b.band(pts(outer.slice(1)),.094,.054,.127,trim,CARVE)
    b.band(pts(inner),.054,.035,.127,shade,CARVE)
    // The cusps join the central arris. The lowest two cuts have
    // nearly horizontal tails in front of the black iron.
    const p=(u,v)=>[s*u,v]
    const arc=curve(p(.399,spring),p(.249,.609),p(.137,.701),p(.156,.817),near?6:3)
    arc.push(...curve(p(.156,.817),p(.174,.898),p(.147,.993),p(.078,1.036),near?5:2).slice(1))
    arc.push(p(.076,1.132))
    arc.push(...curve(arc.at(-1),p(.168,1.166),p(.131,1.296),p(.067,1.348),near?6:2).slice(1))
    arc.push(p(0,1.743))
    b.band(arc,.006,.022,.065,trim,CARVE)
    if(near){
      b.band(pts(outer.slice(1).map(([x,t])=>[x*.883,t-.104])),.087,.028,.051,lintel,CARVE)
      b.band(pts([[.388,.656],[.144,1.356],[0,1.783]]),.113,.016,.062,trim,CARVE)
    }
    for(let i=0;i<6;i++){
      const u=i/6
      const x=s*(.558*(1-u)+.033),t=.842+u*1.427
      if(near)scallop(b,x,t,.125,.141)
      else bud(b,x,t,.119,.071,cove)
    }
  }
  b.rod([-.611,spring,-.101],[.611,spring,-.101],.018,iron,5,.018,METAL)
  // A drip break under the open field and a thin rolled stop.
  b.box(0,-.019,-.042,1.224,.069,.411,lintel,CARVE)
  b.box(0,.017,.079,1.223,.038,.158,trim,CARVE)
  b.shaft(0,rise-.133,0,[[0,.158],[.113,.146],[.147,.188],[.184,.124],
    [.286,.086],[.419,.076],[.508,.128],[.537,.121],[.553,.086]],
    6,marble,TAU/12,CARVE)
  floret(b,0,rise+.409,0,1.03)
  if(forward&&near){
    b.box(0,rise+.719,-.35,.193,.175,.756,cove,CARVE)
    b.box(0,rise+.836,-.34,.149,.074,.717,cap,CARVE)
    for(const s of side)b.at(0,rise+.893,-.057,s*HALF,v=>{
      v.sweep([[0,-.122,.011],[0,.014,.115],[0,.056,.211],[0,-.021,.289],[0,-.069,.247]],
        [.102,.092,.068,.027,.009],trim,CARVE,6,2)
    })
  }
}

export function pierHoods(b){
  // Front, chamfers, then both returns. Derive each span from the
  // two hip centres so adjacent openings meet without duplicate posts.
  const span=(a,d,front)=>{
    const u=(a[0]+d[0])*.5,z=(a[1]+d[1])*.5
    const dx=d[0]-a[0],dz=d[1]-a[1]
    b.at(u,y,z,Math.atan2(-dz,dx),v=>opening(v,front),Math.hypot(dx,dz)/1.178,1,1)
  }
  const [a,c,d]=corners
  span([-a[0],a[1]],a,true)
  for(const s of side){
    const at=([x,z])=>[s*x,z]
    for(const [i,p] of corners.entries())b.at(0,y,0,0,v=>hip(v,s*p[0],p[1],i===2))
    for(const [p,q]of [[a,c],[c,d]])s<0?span(at(q),at(p)):span(at(p),at(q))
  }
}
