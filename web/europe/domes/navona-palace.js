// Piazza Navona, Palazzo Pamphilj. Registered on the right-hand range
// between the central three-storey order and the church-side loggia.
// Opposite wing mirrors this registration, as checked on Blackcat's
// frontal photograph. Pixel positions below are the 590 x 625 plate in
// scripts/europe/domes/navona_elevations.py, before the shared height survey.
import {tex,PI} from './stonework.js'
import {run} from './urban.js'

const levels=[[0,27.102],[80,23.614],[128,22.487],[150,21.762],[282,15.117],
  [409,8.873],[439,7.882],[450,7.33],[625,.047]]
const ashlar=0xd5cfc2,iron=0x3f3b37,trim=0xe4dfd5,mullion=0xc9bfb0
const Y=v=>{
  for(let i=1;i<levels.length;i++){
    const [a,p]=levels[i-1],[c,q]=levels[i]
    if(v<=c)return p+(q-p)*(v-a)/(c-a)
  }
  return .047
}
const columns=[18,111,210,315,420,520]
// Pixel rectangles of the glazing, not the wider sculpted casings.
const apertures=[
  [154,205,[[11,164,32,191],[101,164,124,191],[204,164,225,191],[308,164,326,191],[409,164,430,191]]],
  [207,282,[[6,234,30,278],[98,233,121,278],[199,233,222,278],[302,233,326,278],[406,233,432,278],[510,233,532,278]]],
  [294,411,[[5,344,28,403],[91,344,116,402],[196,341,216,407],[303,342,326,402],[407,343,429,401],[510,344,532,402]]],
  [450,625,[[7,477,34,509],[7,522,34,581],[98,478,124,509],[98,522,124,581],
    [184,476,239,625],[302,478,329,510],[302,521,329,581],[409,478,435,510],[409,521,435,581],[508,505,532,564]]]
]

export function sideRange(b,far,sign,core,width,balcony){
  const centre=sign*(core+width)*.5
  const z=u=>centre+sign*width*(u/590-.5)
  const finish=tex('pamphiljWing',0xfffdfa,null,1.065)
  const x=-.193
  function point(u,v,d=x){return[d,Y(v),z(u)]}
  function wall(l,r,lo,hi,d=x,shade=1){
    if(hi-lo<.001||r-l<.001)return
    const p=[[l,hi],[r,hi],[r,lo],[l,lo]]
    if(sign<0)p.reverse()
    b.surface(p.map(([s,h])=>point(s,h,d)),finish,p.map(([s,h])=>[s/590,1-h/625]),shade)
  }
  // Split the skin at both reveals. There is never a second, differently
  // scaled row of windows behind the railings, even in the distant model.
  function strip(lo,hi,holes){
    if(far){wall(0,590,lo,hi);return}
    let cursor=0
    for(const [l,top,r,base]of holes){
      if(l>=cursor){
        wall(cursor,l,lo,hi)
        wall(l,r,lo,top)
      }else{
        const prev=holes.find(t=>t[0]===l&&t[1]<top)
        wall(l,r,prev[3],top)
      }
      const next=holes.some(t=>t[0]===l&&t[1]>top)
      if(!next)wall(l,r,base,hi)
      const d=lo===450?-.039:-.064
      wall(l,r,top,base,d,.955)
      for(const [u,v,p,q]of [[l,top,l,base],[r,base,r,top],[l,base,r,base],[r,top,l,top]]){
        b.surface([point(u,v),point(p,q),point(p,q,d),point(u,v,d)],mullion,null,.804)
      }
      cursor=r
    }
    wall(cursor,590,lo,hi)
  }
  // The smaller transoms are as wide as the iron grilles below them.
  let last=0
  for(const [top,base,openings]of apertures){
    for(const [v]of levels){
      if(v<=last||v>top)continue
      wall(0,590,last,v)
      last=v
    }
    wall(0,590,last,top)
    strip(top,base,openings)
    last=base
  }
  for(const edge of [0,590])b.surface([point(edge,0),point(edge,625),point(edge,625,.021),point(edge,0,.021)],ashlar)
  if(far)return
  // Wing portone sits below the triangular hood, third bay from centre.
  balcony(b,z(211),5.922,Y(439),1.208,false)
  for(const du of [-1,1]){
    b.box(-.25,Y(539),z(211+du*31.77),.286,Y(454)-Y(624),.205,ashlar)
    b.box(-.385,Y(448),z(211+du*30.37),.565,.312,.282,trim)
  }
  for(const v of [61,367])b.cylinder(-.25,z(v),Y(526),Y(150),.049,iron,8)
  for(const [u,v,rx,ry]of [[520,179,.757,.68],...[32,125,217,310,403,490].map(p=>[p,40,.568,.508])]){
    b.ring(-.196,Y(v),z(u),rx,ry,.074,.076,trim,18)
  }
  const outer=z(520)
  b.ring(-.198,Y(494),outer,1.703,1.849,.116,.086,ashlar,20,0,PI)
  b.ring(-.199,Y(325),outer,1.747,1.766,.092,.078,trim,20,0,PI)
  for(const p of [464,572])b.box(-.229,14.19,z(p),.086,14.886,.319,trim)
  b.close(()=>{
    for(const [i,c]of columns.entries()){
      const at=z(c)
      for(const v of [194,281,405]){
        if(i===5&&v===194)continue
        b.box(-.218,Y(v),at,.127,.078,v===194?1.405:1.702,trim)
      }
      for(const v of [324,328])b.box(-.232,Y(v),at,.159,.084,2.36,ashlar)
      if(i===2){
        for(const s of [-1,1])b.beam([-.301,Y(324),at+s*1.326],[-.301,Y(306),at],.112,trim,.11)
      }else if(i===5)b.ring(-.236,Y(332),at,1.209,.581,.099,.098,trim,16,0,PI)
      if(i<5&&i!==2)b.box(-.231,Y(513),at,.143,.094,1.635,ashlar)
      for(const u of [-.57,.57])b.box(-.208,(Y(344)+Y(402))/2,at+u,.102,Y(344)-Y(402),.075,ashlar)
      // The French rails only occupy the narrow upper openings.
      b.box(-.264,Y(267),at,.046,.043,1.098,iron)
      run(1.055,8,p=>b.box(-.257,Y(272),at+p,.023,.62,.022,iron),0)
    }
    for(const u of [20,111,315,422,520]){
      const [top,bottom]=u===520?[505,564]:[522,581]
      // Diagonal members stop exactly at the rebate, including both
      // triangular end fields. No lattice is drawn across the portone.
      const r=u===520?11.5:12.9,h=bottom-top
      for(const s of [-1,1])for(let k=0;k<=16;k++){
        const y=k*5.26,start=Math.max(y-r*2,0),end=Math.min(y,h)
        if(end-start<1.)continue
        b.beam(point(u+s*(r-y+start),top+start,-.172),point(u+s*(r-y+end),top+end,-.172),.017,iron)
      }
    }
    // A setback railing follows the lower attic above the six oculi.
    b.box(.103,27.837,centre,.049,.042,width,iron)
    run(width,Math.ceil(width/.197),p=>b.box(.103,27.532,centre+p,.025,.621,.023,iron))
  },2)
}
