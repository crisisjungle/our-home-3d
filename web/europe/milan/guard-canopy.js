// A single tabernacle above the guard seen in the 352690805 upward pan.
// Like canopy.js, dimensions are relative to the height of the figure.
// The raking underside is visible. Its depth and the bed in the pier
// are estimated. Do not generalise this return to the other bays.
import {TAU,marble,lintel,trim,CARVE} from './stone.js'

const oct=TAU/8,old=0xc8b39a
const samples=(n,fn)=>Array.from({length:n},(_,j)=>fn(TAU*j/n))

// Closed courses. The first and last rings face away from their centres.
function mass(b,rows,col){
  const first=rows[0],last=rows.at(-1),n=first.length
  const centre=row=>row.reduce((p,q)=>p.map((x,i)=>x+q[i]/n),[0,0,0])
  const foot=centre(first),head=centre(last)
  for(let j=0;j<n;j++){
    const k=(j+1)%n
    b.face(first[j],first[k],foot,null,col,CARVE)
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],d=rows[i]
      b.face(a[k],a[j],d[j],d[k],col,CARVE)
    }
    b.face(last[k],last[j],head,null,col,CARVE)
  }
}

function seat(b,fine){
  // Rear tenon. The portal pier reaches z=-.117 at close range, -.159
  // on the thinner intermediate tier. Carry the bed inside both walls.
  const back=fine?-.147:-.172
  const tenon=[
    [1.071,.091,-.109,.022],[1.101,.1,-.083,.021],
    [1.127,.111,-.046,.021],[1.137,.115,-.044,.021],
    [1.144,.112,-.026,.021],[1.195,.123,.031,.012],[1.24,.133,.052,.005]
  ]
  mass(b,tenon.map(([y,r,z,x])=>[
    [x+r,y,z-.017],[x+r-.017,y,z],[x-r+.017,y,z],[x-r,y,z-.017],
    [x-r,y,back+.012],[x-r+.012,y,back],[x+r-.012,y,back],[x+r,y,back+.012]
  ]),lintel)
  // The wide soffit rolls under the five visible facets, narrowing again
  // over the helmet. The projection of the back edge is below the boss.
  const roll=[[1.118,.031],[1.125,.060],[1.14,.093],[1.166,.119],
    [1.192,.142],[1.209,.155],[1.25,.141]]
  mass(b,roll.map(([y,r])=>samples(fine?36:12,a=>{
    const d=r*(1+.038*Math.cos(6*a))
    return [.006+d*Math.cos(a),y+.014*Math.sin(a),.027+.829*d*Math.sin(a)]
  })),old)
  if(!fine)return
  // Low arris and the two small returns underneath the flared skirt.
  for(const s of [-1,1]){
    mass(b,[[1.112,.014,-.045,.085],[1.122,.024,-.041,.091],
      [1.143,.022,-.012,.095],[1.155,.017,.003,.101],[1.186,.023,.027,.112],
      [1.205,.015,.047,.12]].map(([y,r,z,x])=>samples(8,a=>[
        .008+s*x+r*Math.cos(a),y,z+r*Math.sin(a)])),marble)
  }
  mass(b,[[1.095,.008],[1.1,.021],[1.114,.029],[1.121,.039],[1.136,.05],
    [1.145,.042]].map(([y,r])=>samples(16,a=>{
      const d=r*(1+.135*Math.sin(4*a))
      return [.006+d*Math.cos(a),y,.014+d*Math.sin(a)]
    })),old)
}

// Rosettes at the shallow arch and in the band beneath the cap. Folded
// edges turn into a central boss, leaving a shadow below the lower lobes.
function rose(b,x,y,z,r,n){
  const shape=[[.72,-.48],[1,.11],[.94,.32],[.75,.445],[.47,.4],[.21,.51]]
  mass(b,shape.map(([reach,h])=>samples(n,a=>{
    const d=r*reach*(1+.124*Math.cos(6*a))
    const fold=reach>.4?.097:-.022
    return [x+d*Math.sin(a),y+d*Math.cos(a),z+r*(h+fold*Math.cos(6*a))]
  })),marble)
}

function moulding(b,x,y,z,w,h,r,depth,n){
  // A shallow, round-headed arch. End faces are closed even on the returns.
  const path=[]
  for(let i=0;i<=n;i++){
    const a=Math.PI*(i/n-.5),u=Math.sin(a),v=Math.cos(a)
    const l=Math.hypot(h*u,w*v)
    path.push(samples(6,t=>{
      const q=r*Math.cos(t)/l
      return [x+w*u+q*h*u,y+h*v+q*w*v,z-depth*Math.sin(t)]
    }))
  }
  mass(b,path,trim)
}

function facet(b,i){
  const side=Math.abs(i)===2
  const spring=side?1.28:1.235
  moulding(b,0,spring,.17,.076,.049,.008,.021,14)
  moulding(b,0,spring,.187,.076,.049,.0035,.008,14)
  rose(b,0,spring-.011,.16,.054,36)
  // Six flutes in the front field. The two side faces also show flutes,
  // but the far returns and the relief within the top band are less clear.
  for(let j=0;j<6;j++){
    const x=(j-2.5)*.024
    const y=spring+.05*Math.sqrt(1-(x/.076)**2)
    b.shaft(x,0,.158,[[y-.004,0],[y,.008],[1.414,.0085],[1.423,0]],6,trim,0,CARVE)
    moulding(b,x,1.417,.162,.0113,.017,.0038,.009,4)
  }
  for(let j=-1;j<=1;j++)rose(b,.045*j,1.486,.177,.019,24)
  b.box(0,1.45,.176,.155,.009,.021,trim,CARVE)
}

// Each arris is shared by adjacent facets. The outer short pilasters turn
// in below the stone drum. At a low angle the ends and their backs show.
function pendant(b,outer,rear,fine){
  const y=rear?1.238:outer?1.14:1.184
  const z=outer?.194:.193
  b.shaft(0,0,z,[[y+.009,0],[y+.012,.021],[y+.046,.024],[y+.05,.018],
    [1.437,.018],[1.451,.021],[1.528,.021],[1.54,0]],8,marble,oct/2,CARVE)
  if(!fine)return
  const neck=[[.001,.014,.009],[.006,.021,.012],[.019,.027,.004],
    [.029,.022,-.003],[.039,.018,-.012],[.042,.015,-.023]]
  mass(b,neck.map(([dy,r,d])=>samples(12,a=>[
    r*Math.cos(a),y+dy,z+d+r*Math.sin(a)])),lintel)
  b.shaft(0,0,z+.016,[[y+.044,0],[y+.047,.008],[1.434,.007],
    [1.443,0]],6,trim,0,CARVE)
}

export function guardCanopy(b){
  const fine=b.level===2
  seat(b,fine)
  // Cut the lower rear arris up towards the wall. A flat octagonal base
  // would bury the short edge behind the outer pendant on both sides.
  const drum=[[1.19,.125,.091],[1.217,.164,.096],[1.294,.169,.042],
    [1.444,.172],[1.456,.19],[1.52,.193],[1.53,.204],[1.55,.207],
    [1.565,.174],[1.582,.129],[1.627,.118],[1.646,.129],[1.652,.133],
    [1.663,.121],[1.672,.075]]
  mass(b,drum.map(([y,r,rise=0])=>samples(8,t=>{
    const a=t+oct/2
    return [r*Math.cos(a),y+rise*Math.max(0,.18-Math.sin(a)),-.012+r*Math.sin(a)]
  })),marble)
  for(let i=-2;i<=2;i++){
    if(fine)b.at(0,0,-.012,i*oct,v=>facet(v,i))
  }
  for(const s of [-1,1])for(let j=0;j<3;j++){
    b.at(0,0,-.012,s*oct*(j+.5),v=>pendant(v,j>0,j===2,fine))
  }
}
