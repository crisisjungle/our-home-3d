// Route 54, from the bend below Mýrar to the eastern end of the causeway.
// Distances are in metres along the four adjoining map ways. Zero is the
// midpoint of the bridge and positive offsets are to the left (seaward).
import survey from './map.json'
import link from './saebol-link.json'

const bridge=372165161
export const bridgeTransition=7.5
const segments=[]
let start=0,centre
for(const id of [13690530,543486428,bridge,372165162]){
  const line=survey.roads.find(item=>item[0]===id)[2]
  for(let i=1;i<line.length;i++){
    const [e,n]=line[i-1],[E,N]=line[i]
    if(E< -900)continue
    const len=Math.hypot(E-e,N-n)
    if(id===bridge)centre=start+len*.5
    segments.push({e,n,de:(E-e)/len,dn:(N-n)/len,len,start,id})
    start+=len
  }
}
for(const segment of segments)segment.start-=centre
export const linkEnd=segments.at(-1).start+segments.at(-1).len

// The orthophoto line is parameterised by the old stations. Keeping the
// measure lets the gravel aprons and every clipped road panel share the
// same curve, including the transitions to the two adjoining map ways.
function fitted(t){
  const w=(t-link.start)/link.pitch
  const i=Math.min(link.data.length-2,Math.max(1,Math.floor(w)))
  const A=link.data[i-1],B=link.data[i],C=link.data[i+1],D=link.data[i+2]||C
  const u=w-i
  function cubic(k,derivative=false){
    const a=(C[k]-A[k])*.5,b=A[k]-2.5*B[k]+2*C[k]-.5*D[k]
    const c=(D[k]-A[k]+3*(B[k]-C[k]))*.5
    return derivative?a+u*(2*b+3*u*c):B[k]+u*(a+u*(b+u*c))
  }
  const x=cubic(0,true),z=cubic(1,true),d=Math.hypot(x,z)
  return [cubic(0),cubic(1),z/d,x/d,cubic(2),cubic(3)]
}
export function linkStation(e,n){
  // Nominal chainage is only the initial estimate. Two projections
  // onto the spline also recover the transverse distance at the bends.
  let t=nearest(e,n).s,q
  if(t<34||t>linkEnd||!Number.isFinite(t))return null
  for(let i=0;i<2;i++){
    const [x,z,s,c]=fitted(t)
    t+=(e-x)*c+(n-z)*s
  }
  if(t<40||t>linkEnd)return null
  q=fitted(t)
  const r=(n-q[1])*q[3]-(e-q[0])*q[2]
  return [t,r,q[4],q[5]]
}

function nearest(e,n){
  let best=Infinity,s,r
  for(const p of segments){
    const x=e-p.e,z=n-p.n
    const f=Math.min(p.len,Math.max(0,x*p.de+z*p.dn))
    const d=(x-p.de*f)**2+(z-p.dn*f)**2
    if(d<best){best=d;s=p.start+f;r=z*p.de-x*p.dn}
  }
  return {s,r,distance:Math.sqrt(best)}
}
export function station(e,n){
  const q=nearest(e,n)
  return q.distance<.3?q.s:null
}

// Replace abrupt direction changes in the two bends and the bridge
// approaches by quadratic arcs. Tangents match the adjacent straights.
// Keep the bridge midpoint and all junctions fixed.
const bends=[]
let parkingJoin
for(let i=1;i<segments.length;i++){
  const prev=segments[i-1],p=segments[i],s=p.start
  if(prev.id===13690530&&p.id===543486428){
    // Different map ways end at the parking entrance. Give both their
    // shared mitre so grass cannot show through the inside of the bend.
    const scale=1+prev.de*p.de+prev.dn*p.dn
    parkingJoin={s,e:p.e,n:p.n,x:(prev.de+p.de)/scale,z:(prev.dn+p.dn)/scale}
  }
  if(prev.id===bridge||p.id===bridge){
    bends.push({prev,p,half:bridgeTransition})
  }else if(s> -1132&&s< -950||s> -441&&s< -245){
    bends.push({prev,p,half:Math.min(14,.39*prev.len,.39*p.len)})
  }
}
export function curvedSection(t,r){
  if(t>=40&&t<linkEnd-.01){
    const [x,z,s,c]=fitted(t)
    return [x-r*s,z+r*c,s,c]
  }
  if(parkingJoin&&Math.abs(t-parkingJoin.s)<.0001){
    const {e,n,x,z}=parkingJoin,k=1/Math.hypot(x,z)
    return [e-r*z,n+r*x,z*k,x*k]
  }
  for(const {p,prev,half} of bends){
    const f=(t-p.start)/half
    if(Math.abs(f)>=1)continue
    const u=.5+.5*f,v=1-u
    const x=prev.de*v+p.de*u,z=prev.dn*v+p.dn*u,k=1/Math.hypot(x,z)
    return [p.e+half*(u*u*p.de-v*v*prev.de)-r*z*k,
      p.n+half*(u*u*p.dn-v*v*prev.dn)+r*x*k,z*k,x*k]
  }
}
export function roadside(t,r){
  const curve=curvedSection(t,r)
  if(curve)return curve
  const p=segments.find(q=>q.start+q.len>=t)??segments.at(-1)
  const {de,dn}=p
  return [p.e+(t-p.start)*de-r*dn,p.n+(t-p.start)*dn+r*de,dn,de]
}

// [station, centre height before paving, crossfall to the left]. In two
// bends the 4 m cells mix the carriageway with the lower adjoining field.
// Retain the measured centre grade, using the delineators and both lane
// edges in KartaView 2855610 to constrain the direction of the crossfall.
const west=[
  [-1175,5.06,0],[-1154,5.21,.011],[-1138,5.32,.022],[-1118,5.515,.031],
  [-1095,5.685,.035],[-1074,5.884,.035],[-1048,6.12,.028],[-1018,6.298,.011],
  [-980,6.57,.024],[-947,6.87,.024]
]
const downhill=[
  [-472,14.164,.029],[-468,14.06,.033],[-456,13.55,.033],[-440,12.706,.03],
  [-424,11.654,.03],[-408,10.599,.025],[-394,9.757,.022],[-377,8.628,.008],
  [-366,7.835,.004],[-348,6.645,.011],[-330,5.454,.022],[-315,4.734,.016],
  [-303,4.199,-.005],[-294,3.926,-.012],[-282,3.708,-.014],
  [-270,3.527,-.013],[-254,3.366,-.006],[-240,3.322,-.009],[-227,3.427,-.008],
  [-215,3.635,0],[-207,3.661,0]
]
function ramp(x,a,b){
  const u=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return u*u*(3-2*u)
}
function ditchCut(s){
  return .71*ramp(s,-1160,-1126)*ramp(s,-968,-1040)
}
export function gradeApproaches(grid){
  const {e,n,step,heights,nx}=grid
  for(const curve of [west,downhill]){
    const s0=curve[0][0],s1=curve.at(-1)[0]
    const [x0,n0]=roadside(s0,0),[x1,n1]=roadside(s1,0)
    for(let x=Math.ceil((x0-e-11)/step);x<=(x1-e+11)/step;x++){
      for(let z=Math.ceil((n-n0-11)/step);z<=(n-n1+11)/step;z++){
        const i=z*nx+x
        const {s,r,distance}=nearest(e+x*step,n-z*step)
        if(distance>=10.9||s<=s0||s>=s1||heights[i]<1.52)continue
        const j=curve.findIndex(([t])=>t>s)
        const [t,y,k]=curve[j-1],[T,Y,K]=curve[j]
        const f=(s-t)/(T-t)
        const centre=y+(Y-y)*f,tilt=k+(K-k)*f
        const amount=ramp(s,s0,s0+14)*ramp(s,s1,s1-17)*ramp(distance,10.9,7.71)
        const apron=Math.max(0,distance-6.92)
        let level=centre+tilt*r-.003*distance
        if(curve===west){
          const ditch=r<0?ditchCut(s):0
          level-=(.31+ditch)*ramp(apron,0,2.35)
        }else{
          const descent=ramp(s,-471,-421)*ramp(s,-226,-322)
          level-=(.04+.237*descent)*apron
        }
        heights[i]+=Math.min(1.54,level-heights[i])*amount
      }
    }
  }
}

// The open cut in 2855610 / 348–354 is narrower than a peninsula cell.
// The break below the farm gate is mostly exposed gravel. Place the
// raised turf and its roots along the same ragged outer edge as the bed.
export function ditchEdge(s,k){
  return .249*Math.sin(.26*s)+.187*Math.sin(.976*s+k)
}
export function turf(s){
  const gate=ramp(s,-1119,-1111)*ramp(s,-1082,-1092)
  const breakInBank=ramp(s,-1065,-1058)*ramp(s,-1041,-1051)
  return (1-.94*gate-.73*breakInBank)*ramp(s,-1154,-1137)*ramp(s,-974,-990)
}
export function westernDrain(parent,lattice){
  const e=-576,n=568,nx=161,ny=109
  const heights=new Float32Array(nx*ny)
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=e+i,z=n-j,y=parent.sample(x,z),k=j*nx+i
    heights[k]=y
    const q=nearest(x,z)
    if(q.s< -1156||q.s> -972||q.r> -5||q.r< -13)continue
    const [cx,cz,dn,de]=roadside(q.s,0)
    const s=q.s+(x-cx)*de+(z-cz)*dn,d=(x-cx)*dn-(z-cz)*de
    const amount=ramp(s,-1154,-1138)*ramp(s,-974,-990)*ramp(d,5.76,6.71)*ramp(d,11.48,10.02)
    if(!amount)continue
    const edge=8.51+ditchEdge(s,1)
    const grass=turf(s),ragged=.05*Math.sin(1.19*s)+.074*Math.cos(.62*s)
    const grade=parent.sample(cx,cz)
    const bed=grade-.18-.84*Math.max(ditchCut(s),.57*grass)+.37*ragged
    const bank=parent.sample(...roadside(s,-11.4))
    const lip=bank+(.115+ragged+Math.max(0,grade-.23-bank))*grass
    const level=bed+(lip-bed)*ramp(d,edge-1.2,edge+.71)
    // A low gravel berm inside the break is visible in 349–350.
    const berm=ramp(Math.abs(s+1095),6,1)*ramp(Math.abs(d-6.72),1.98,.16)
    heights[k]+=amount*(level+.925*berm-y)
  }
  return lattice(e,n,nx,ny,1,heights)
}

// Fit a common datum through the shoulder, road and turnout so that
// the old 4 m terrain diagonal cannot reappear as a sawtooth in the paint.
// Taper to the unmodified bank outside the dry embankment. No change to
// the foreshore samples on which the shingle and the tide are registered.
export function linkSurface(e,n,old,sparse=false){
  const q=linkStation(e,n)
  if(!q)return old
  const [t,r,h,bank]=q,d=Math.abs(r)
  const lot=r>0?ramp(t,1013,1037)*ramp(t,1109,1077):ramp(t,1015,1029)*ramp(t,1054,1036)
  // Fellsendi climbs straight off the asphalt. Its sloping gravel
  // fan replaces the ditch before narrowing into a farm lane.
  const gate=r<0?ramp(t,878,887)*ramp(t,906,896):0
  if(d>16+lot*11+gate*6)return old
  const approach=ramp(t,61,124)*ramp(t,1100,1062)
  const shoulder=sparse?7.94:4.01
  const edge=ramp(d,16+lot*11+gate*6,shoulder+1.32+lot*13+gate*8.93)
  const lip=Math.max(0,d-shoulder)
  const crown=h+bank*Math.sign(r)*Math.min(d,3.35)-.010*Math.min(d,4.2)
  const flank=r>0?.267:.154
  const bed=crown-(flank+lot*(.019-flank))*lip*(1-gate)+gate*.055*Math.max(0,d-4)
  return old+approach*edge*(bed-old)
}

// Regional DEM shared by the sea-facing bend and the hillside approach.
// Fit the coarse vertices as well so the refined half-metre survey can
// preserve the exact same height at its western edge.
export function gradeLink(parent){
  const {e,n,nx,step,heights}=parent
  for(let x=504;x<=1172;x+=step)for(let z=-60;z>=-528;z-=step){
    const i=(x-e+(n-z)*nx)/step
    const old=heights[i]
    heights[i]=linkSurface(x,z,old,true)
  }
}
