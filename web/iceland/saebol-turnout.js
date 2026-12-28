// Fellsendi turn and eastbound pull-off on Route 54. Chainages share the
// fitted road centre. The 2025 GRU orthophoto resolves the gravel limits.
// The shorter grass island survives in KartaView 2855610/457 and 458.
// Keep it open, without the temporary lorry and loader in the later view.
import {roadside} from './road-profile.js'
import {pave} from './paving.js'
import {random} from '../outside-art.js'

const asphalt=[0x47433e,1.3],gravel=[0xa89981,1.07],dust=[0x988669,1.]
const bank=[0x544c42,1.201]
const steel=0xb2b3ac,iron=0x787c79,white=0xf2f2e6
const mix=(a,b,f)=>a+(b-a)*f
const sample=(ground,e,n)=>ground.elevation(e,n)

// Cross sections are [outer s, outer r, inner s, inner r, height above
// terrain]. Heights taper to the junction with the older hillside paths.
// A short overlap is below the asphalt, keeping both edges walkable even
// if the centreline and the turnout have slightly different subdivisions.
const farm=[
  [884,-3.59,900.8,-3.59,.089],[884.54,-3.98,899.98,-3.98,.092],
  [885.7,-4.44,898.31,-4.44,.092],[887.12,-5.64,896.84,-5.64,.088],
  [888.06,-6.95,896.06,-6.95,.084],[888.65,-8.51,895.46,-8.51,.077],
  [888.96,-10.21,895.23,-10.21,.076],[888.61,-12.62,894.82,-12.62,.069],
  [887.97,-16.24,893.96,-16.24,.078],[887.45,-18.2,893.08,-18.2,.095],
  // At the crossing the lane lies east of mapped way 64526787. Ease
  // back to the track baked into the grass beyond the cross path.
  [887.04,-20.05,892.4,-20.05,.095],[886.52,-21.76,891.37,-21.76,.095],
  [885.73,-23.91,890.26,-23.91,.038],
  [884.93,-25.71,889.07,-25.71,-.016]
]
const loop=[
  [1026.6,3.59,1043.8,3.59,.089],[1027.32,4.12,1042.78,4.12,.092],
  [1028.87,4.89,1041.77,5.42,.087],[1031.38,6.79,1041.21,6.71,.079],
  [1033.97,9.46,1041.79,7.94,.071],[1036.44,12.22,1043.26,8.88,.066],
  [1038.19,15.47,1044.36,9.31,.063],[1038.88,19.92,1045.61,9.63,.061],
  [1039.45,22.26,1046.34,9.82,.06],[1042.05,24.05,1047.67,10.04,.06],
  [1044.79,23.13,1049.48,10.12,.06],[1047.84,22.45,1051.94,10.18,.06],
  [1051.48,21.72,1054.74,10.03,.06],[1055.12,21.42,1057.13,9.82,.06],
  [1060.94,21.49,1060.27,9.8,.06],[1066.47,21.77,1063.52,9.59,.06],
  [1068.93,21.66,1065.85,9.17,.06],[1073.27,18.58,1068.19,8.51,.061],
  [1075.06,15.89,1069.34,7.88,.062],[1077.64,10.57,1070.18,6.81,.069],
  [1079.07,8.07,1070.56,5.73,.074],[1081.26,5.81,1070.06,4.89,.086],
  [1083.16,4.39,1069.86,4.06,.092],[1085.4,3.59,1068.8,3.59,.089]
]
const trail=[
  [1032.9,-3.59,1037,-3.59,.089],[1032.48,-4.22,1035.72,-4.22,.083],
  [1031.91,-5.85,1033.88,-5.85,.067],[1031.31,-7.02,1032.55,-7.02,.049],
  [1030.45,-8.63,1031.58,-8.63,.043],[1028.51,-11.44,1029.69,-11.44,.039],
  [1025.81,-15.76,1027.02,-15.76,.055],[1023.14,-18.62,1024.35,-18.62,.086],
  [1021.57,-20.81,1022.98,-20.81,.089]
]

function surface(b,ground,rows,finish,divisions,width){
  const rand=random(54639+rows.length)
  // Retain the road cross section through each triangle cut. A single
  // gravel shader spans the verge and carriageway; its variable cutout
  // keeps the grass break natural without holes at the asphalt joins.
  function patch(A,B,C,D,[color,kind]){
    const corners=[A,B,C,D].map(([e,n])=>[-e,0,n])
    pave({facet(poly){
      let light=.97
      if(finish===gravel){
        const [x,,z]=poly[0]
        // Darker compacted fines along the west entry on the aerial.
        const stain=(e,n,sx,sz)=>Math.exp(-(((x+e)/sx)**2+((z-n)/sz)**2))
        light-=.37*stain(1298,-475.9,3.15,1.52)+.24*stain(1302.5,-475.1,2.71,1.87)
      }
      b.facet(poly.map(([x,y,z,u,v])=>{
        const blend=i=>u>v?A[i]*(1-u)+B[i]*(u-v)+C[i]*v:A[i]*(1-v)+D[i]*(v-u)+C[i]*u
        const side=blend(3)
        return [x,y+blend(2)-.042,z,kind===bank[1]?-2*side:side,blend(4)]
      }),color,light,kind)
    }},ground,corners,color,kind,sample)
  }
  let last
  for(const [s,r,t,v,h] of rows){
    const row=[],span=Math.hypot(t-s,v-r),mouth=Math.abs(r)<3.6
    const at=(f,rise)=>{
      const [e,n]=roadside(mix(s,t,f),mix(r,v,f))
      const edge=Math.min(f,1-f)
      const side=finish===asphalt?(edge<0?-.5:Math.min(.5,edge*span)):mouth?.44:
        edge<0?-.128:Math.min(.5,.144+.734*edge)
      return [e,n,rise,side,span]
    }
    const fringe=width/span
    row.push(at(-fringe*(.71+.65*rand()),-.024))
    for(let k=0;k<=divisions;k++)row.push(at(k/divisions,h))
    row.push(at(1+fringe*(.71+.65*rand()),-.024))
    if(last)for(let j=1;j<row.length;j++){
      const verge=j===1||j===row.length-1
      patch(last[j-1],last[j],row[j],row[j-1],verge&&finish===asphalt?bank:finish)
    }
    last=row
  }
}

// Small reflective lettering measured against the two uprights on #450.
// A few vector strokes keep the name legible from the uphill shoulder
// without a canvas, font, sign atlas or an extra material.
function nameplate(b,y){
  const rim=[[-.532,-.071],[-.488,-.111],[.438,-.111],[.534,0],[.438,.111],[-.488,.111],[-.532,.07]]
  const ring=(scale,z)=>rim.map(([x,h])=>[x*scale,y+scale*h,z,0,0])
  const back=ring(1,.039),front=ring(1,.065)
  b.facet(back,steel,.84,0)
  b.facet(front,white,1,0)
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length
    b.quad(front[i].slice(0,3),front[j].slice(0,3),back[j].slice(0,3),back[i].slice(0,3),iron)
  }
  b.facet(rim.map(([x,h])=>[x*.961,y+h*.807,.068,0,0]),0x144388,1,0)
  for(const dx of [-.47,.47]){
    b.slab(dx,y-.073,.032,.076,.147,.019,steel)
    b.slab(dx,y-.007,.071,.009,.014,.009,iron)
  }
  const strokes={
    F:[7,[[0,0],[0,10],[6,10]],[[0,5.4],[4.9,5.4]]],
    e:[7,[[5.8,1.3],[4.6,0],[1.4,0],[0,1.6],[0,5.1],[1.3,6.6],[4.4,6.6],[5.8,5.2],[5.8,3.6],[.4,3.6]]],
    l:[2,[[0,0],[0,10]]],
    s:[6,[[5.1,5.9],[3.8,6.6],[1.3,6.6],[.1,5.6],[.1,4.4],[1.31,3.7],[3.92,3],[5,2.11],[5,.93],[3.69,0],[.9,0],[0,.73]]],
    n:[7,[[0,0],[0,6.7]],[[0,5.1],[2,6.6],[4.1,6.6],[5.48,5.18],[5.48,0]]],
    d:[7,[[5.53,10],[5.53,0]],[[5.53,5.58],[3.91,6.6],[1.4,6.6],[0,5.1],[0,1.42],[1.4,0],[4,0],[5.53,1.2]]],
    i:[2,[[0,0],[0,6.62]],[[0,9.29],[0,9.74]]]
  }
  let cursor=-.413
  for(const letter of 'Fellsendi'){
    const [space,...paths]=strokes[letter]
    for(const path of paths)for(let i=1;i<path.length;i++){
      const [a,c]=path[i-1],[d,f]=path[i],scale=.707/Math.hypot(d-a,f-c)
      const P=(x,h,k,m)=>[cursor+.011*(x+scale*((f-c)*k+(d-a)*m)),
        y+.011*(h-5+scale*((a-d)*k+(f-c)*m)),.073]
      b.quad(P(a,c,-1,-.55),P(a,c,1,-.55),P(d,f,1,.55),P(d,f,-1,.55),white)
    }
    cursor+=(space+2.8)*.011
  }
  const p=(x,h)=>[x,y+h,.073]
  for(const k of [-1,1])b.quad(p(.412,.082*k),p(.448,.082*k),p(.516,0),p(.48,0),white)
}

// Only the unpainted reverse, folded rim and bolt positions are resolved
// on #462. Leave the unseen face unlettered.
function disc(b,y){
  const ring=(r,z)=>Array.from({length:28},(_,i)=>
    [r*Math.cos(i*Math.PI/14),y+r*Math.sin(i*Math.PI/14),z,0,0])
  const a=ring(.316,-.061),d=ring(.316,-.033)
  b.facet(a,0xdbdad2,1,0)
  b.facet(d,0x8c8e89,.83,0)
  b.facet(ring(.304,-.029),0xdad8ce,1,0)
  for(let i=0;i<28;i++){
    const j=(i+1)%28
    b.quad(a[i].slice(0,3),a[j].slice(0,3),d[j].slice(0,3),d[i].slice(0,3),iron)
  }
  for(const k of [-1,1]){
    b.slab(0,y+k*.24-.017,.001,.218,.034,.058,0x747570)
    for(const x of [-.084,.084])b.slab(x,y+k*.24-.009,.031,.017,.018,.011,0x494843)
  }
}

function furniture(b,ground,shades,obstacle){
  function frame(t,r,width,height,draw){
    const [e,n,s,c]=roadside(t,r),base=ground.elevation(e,n)
    // +X points to the right for a walker facing the town from the west.
    b.frame([-e,n],-s,-c,()=>draw(base))
    obstacle(e,n,width,.119,base+height,s,-c)
    shades?.ambient?.(e,n,width,.15,Math.atan2(-c,s),.59,.29)
  }
  frame(913.16,-5.61,1.074,2.04,y=>{
    for(const x of [-.47,.47]){
      b.tube(x,y-.171,0,.022,.022,2.14,steel,7)
      b.tube(x,y-.086,0,.059,.056,.169,0x8e897b,8)
    }
    nameplate(b,y+1.93)
  })
  frame(1123.21,4.54,.632,2.114,y=>{
    b.tube(0,y-.24,0,.029,.025,2.325,0x4a4943,8)
    b.tube(0,y-.11,0,.062,.05,.18,iron)
    disc(b,y+1.79)
  })
  // Low posts seen beyond the open area on #457 and #458.
  for(const t of [1040.17,1046.92,1052.53,1057.86,1063.27,1068.87]){
    frame(t,t<1044?23.65:22.83,.114,.81,y=>b.slab(0,y-.15,0,.104,.918,.109,0x88765e))
  }
}

export function turnout(b,ground,shades,obstacle){
  surface(b,ground,farm,asphalt,6,.59)
  surface(b,ground,loop,gravel,6,.84)
  surface(b,ground,trail,dust,2,.323)
  furniture(b,ground,shades,obstacle)
}
