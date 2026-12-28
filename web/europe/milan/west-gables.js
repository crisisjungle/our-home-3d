// Pier and screen gables on the western front. The closed panels and
// perforated upper lights have different profiles. See west-gables-fit.py
// and the source-plate notes in CREDITS.txt.
import {roofLight} from './west-ridge.js'
import {Vector2,ShapeUtils} from 'three'
import {arch,curve,marble,lintel,trim,CAND,CARVE,METAL} from './stone.js'

const sides=[-1,1]
const shade=0xb5a89c,pearl=0xe1d6c9,stone=0xd2c4b7

// A swept drip and bead. The intervening step is lower than either rib.
// The profile turns back into the substrate at each outer edge.
function rib(b,a,c,d,w){
  const dx=c[0]-a[0],dy=c[1]-a[1],f=w/Math.hypot(dx,dy)
  const profile=b.level===2?[
    [-1,-.21,shade],[-1,.23,stone],[-.72,.62,marble],[-.57,.69,pearl],
    [-.41,.25,lintel],[.15,.24,stone],[.34,.52,pearl],[.49,.54,marble],
    [.76,.19,stone],[1,.098,marble],[1,-.22,shade]]:
    [[-1,-.21,shade],[-.645,.58,marble],[-.25,.23,stone],[.42,.523,marble],[1,-.22,lintel]]
  const at=([x,y],[t,z])=>[x+dy*t*f,y-dx*t*f,d+w*z]
  for(let j=1;j<profile.length;j++){
    const left=profile[j-1],right=profile[j]
    b.face(at(a,left),at(a,right),at(c,right),at(c,left),right[2],CARVE)
  }
}

// Small recurved leaves run up the outside of each stone rib.
// Taper back into the stone at the foot; round the projecting lip.
function hooks(b,p,q,z,side,n,r){
  if(!b.level)return
  const dx=q[0]-p[0],dy=q[1]-p[1]
  const tx=side*dy/Math.hypot(dx,dy),ty=-side*dx/Math.hypot(dx,dy)
  for(let j=0;j<n;j++){
    const t=(.84+j)/(n+1.27)
    const x=p[0]+dx*t,y=p[1]+dy*t
    const at=(a,h,w)=>[x+tx*a*r,y+ty*a*r+h*r,z+w*r]
    if(b.level===2){
      b.sweep([at(-.53,-.83,0),at(.23,-.22,.2),at(.59,.39,.37),
        at(.433,.918,.28),at(.056,.722,.194)],
        [.34*r,.52*r,.68*r,.388*r,.134*r],stone,CARVE,5,1)
    }else b.rod(at(-.46,-.623,0),at(.66,.61,.32),.68*r,stone,4,.335*r,CARVE)
  }
}

// The upper screen ends in a broad crown. The triangular returns
// carry a narrower, flat-topped bud. Both have a neck below the leaves.
export function crown(b,x,y,z,r,broad=false){
  b.at(x,y,z,0,t=>{
    if(!b.level){
      t.shaft(0,0,0,broad?[[0,.41],[1.468,.284],[2.101,.815],[3.251,0]]:
        [[0,.42],[1.598,.481],[1.827,.778],[2.404,.61],[2.414,0]],5,stone)
      return
    }
    const profile=broad?
      [[0,.386],[.38,.427],[.784,.317],[1.03,.387],[1.06,.53],[1.283,.523],[1.33,.398],
        [1.542,.456],[1.811,.717],[2.281,.664],[2.493,.449],[2.789,.364],[3.239,0]]:
      [[0,.47],[.28,.65],[.38,.47],[1.57,.527],[1.653,.852],[1.95,.814],
        [2.063,.694],[2.378,.694],[2.432,.48],[2.493,0]]
    t.shaft(0,0,0,profile,b.level===2?8:6,stone,Math.PI/8,CARVE)
    if(!broad)return
    for(const s of sides){
      t.sweep([[0,1.55,0],[s*.601,1.73,.011],
        [s*.846,2.116,.03],[s*.789,2.463,.064]],
      [.236,.342,.348,.071],marble,CARVE,b.level===2?6:4,1)
      if(b.level===2){
        t.sweep([[s*.12,1.417,.316],[s*.452,1.912,.618],
          [s*.361,2.445,.501],[s*.186,2.346,.416]],
        [.215,.287,.212,.037],pearl,CARVE,5,1)
      }
    }
  },broad?.72*r:r,r,broad?.843*r:r)
}

// A solid triangular crest carved on a pier. The lower two triangles
// flanking the recessed strip are blind arches, not open lights.
export function blind(b,x,y,w,h,d,pointed){
  const a=w/2
  const tip=[x,y+h]
  if(!b.level){
    b.band([[x-a,y],tip,[x+a,y]],d,.066,.105,stone,CARVE)
    if(pointed)crown(b,x,y+h-.083,d,.178)
    return
  }
  const ribWidth=pointed?.087:.079
  for(const s of sides){
    const start=[x+s*(a-.042),y+.006]
    const stop=[x+s*.028,y+h-.053]
    rib(b,start,stop,d+.007,ribWidth)
    hooks(b,[start[0]+s*ribWidth*.773,y+.058],
      [stop[0]+s*ribWidth*.811,stop[1]],d+.005,s,pointed?7:6,pointed?.078:.063)
  }
  if(pointed){
    crown(b,x,y+h-.073,d+.023,.185)
    const archH=h*.25
    const inside=arch(x,y+.023,w*.69,archH,b.level===2?7:4)
    b.band(inside,d+.012,.022,.063,marble,CARVE)
    const fold=[[x-a*.491,y+archH*.874],[x,y+h*.643],[x+a*.491,y+archH*.874]]
    b.band(fold,d+.008,.026,.063,stone,CARVE)
    if(b.level===2)b.band(fold.map(([u,v])=>[u,v+h*.078]),d+.01,.013,.059,marble,CARVE)
  }
  // The small moulding rolls out above the tympanum. Its top is
  // distinctly below the main crest and the reveals are closed in stone.
  else{
    const r=a-.052
    const rim=arch(x,y+.016,r*2,.554,b.level===2?9:5)
    b.band(rim,d+.004,.042,.099,stone,CARVE)
    b.band([[x-r*.59,y+.55],[x,y+h*.728],[x+r*.59,y+.55]],d+.019,.02,.067,marble,CARVE)
    if(b.level===2){
      b.band(arch(x,y+.013,r*2-.087,.483,9),d+.027,.016,.074,marble,CARVE)
      b.band(arch(x,y+.061,r*2-.033,.604,9),d+.007,.012,.052,shade,CARVE)
    }
  }
}

// A half bay turns the corner onto the side of the buttress. The
// sloping line meets a narrow square post, with its own cap above.
export function halfCrest(b,x,edge,y,h,d){
  const side=Math.sign(edge-x)
  const cw=Math.abs(edge-x)
  if(b.level){
    rib(b,[x,y+.01],[edge-side*.021,y+h-.051],d,.085)
    hooks(b,[x-side*.056,y+.014],[edge-side*.093,y+h-.06],d,-side,6,.07)
  }
  const a=edge-side*.067
  b.box(a,y+h*.49,d-.11,.161,h,.306,stone,CAND)
  if(b.level)b.pin(a,y+.023,d+.034,h-.014,.055,.049,marble,6,CARVE)
  const r=Math.min(.166,cw*.214)
  crown(b,a,y+h-.083,d-.056,r)
}

// A single solid frame carries every light in each upper bay. The
// polygon is pierced, with real reveals, all the way to the rear face.
function frame(b,out,open){
  const path=q=>q.map(([x,y])=>new Vector2(x,y))
  const rings=[out,...open],points=rings.flat()
  const front=.042,back=-.268
  const face=k=>[...points[k],front],rear=k=>[...points[k],back]
  const tris=ShapeUtils.triangulateShape(path(out),open.map(path))
  for(const [i,j,k] of tris){
    b.face(face(i),face(j),face(k),null,pearl,CAND)
    b.face(rear(k),rear(j),rear(i),null,stone,CAND)
  }
  let i=0
  for(const ring of rings){
    const reverse=ShapeUtils.isClockWise(path(ring))===(ring===out)
    for(let j=0;j<ring.length;j++){
      const a=i+j,c=i+(j+1)%ring.length
      const [u,v]=reverse?[c,a]:[a,c]
      b.face(face(u),rear(u),rear(v),face(v),stone,CAND)
    }
    i+=ring.length
  }
}

function clover(n){
  const ring=[]
  // Consecutive circular arcs meet at their outer intersection. Use
  // that intersection once, without crossing a neighbour's boundary.
  const end=Math.atan2(.188976,.002976)
  for(let j=0;j<4;j++){
    const a=j*Math.PI/2
    for(let k=0;k<n;k++){
      const v=a+end*(k*2/n-1)
      ring.push([.186*Math.cos(a)+.189*Math.cos(v),.186*Math.sin(a)+.189*Math.sin(v)])
    }
  }
  return ring
}

function beads(b,path,z,r,d){
  b.band([...path,path[0]],z,r,d,stone,CARVE)
}

// The upper lancet ends in two short notches, and sits above a matched
// pair of curved spandrel lights. The straight outline beside the cuts
// is a thick ledge, not the boundary of the daylight opening.
export function openGable(b,step,pitch,slot,ridge,side){
  if(!side)return roofLight(b,slot,ridge,frame,clover)
  const half=step/2-.079
  const f=half/.562
  const n=b.level===2?7:4
  // Return the bottom arris into the same block as the quatrefoil.
  // An overlapping second trefoil would leave a dark seam in the reveal.
  const turn=curve([-half,-1.078],[-half,-.831],[-.295,-.802],[-.193,-.843],b.level?4:2)
  const hood=curve([-.193,-.843],[-.218,-.407],[.218,-.407],[.193,-.843],b.level?6:4)
  const archway=slot?turn.concat(hood.slice(1),turn.slice(0,-1).reverse().map(([x,y])=>[-x,y])):
    [[-half,-.435],[half,-.435]]
  const outer=[...archway,[half,1.493],[0,pitch],[-half,1.493]]
  const upper=[[0,3.57],[.131,2.959],[.117,2.852],[.15,2.764],
    [.117,2.596],[0,2.532],[-.117,2.596],[-.15,2.764],[-.117,2.852],[-.131,2.959]]
  const lights=sides.map(s=>[
    [.047,2.111],[.093,2.274],[.189,2.345],[.251,2.334],[.331,2.25],
    [.346,2.121],[.408,2.038],[.441,1.866],[.444,1.482],[.056,1.873]
  ].map(([x,y])=>[x*s*f,y]))
  const holes=[upper,...lights]
  const lower=arch(0,ridge?.019:.226,.935,ridge?1.214:1.008,n)
  if(ridge){
    const bowl=arch(0,.019,.935,.447,n).map(([x,y])=>[x,.038-y])
    holes.push([...lower,...bowl.slice(1,-1).reverse()])
  }else{
    holes.push([...lower,[.383,.297],[.226,.445],[0,.49],[-.226,.445],[-.383,.297]])
    if(slot)holes.push(clover(n))
    else holes.push([[-.388,-.123],[0,.112],[.388,-.123]])
  }
  if(b.level===0){
    // Keep the silhouette and all three upper lights even at street
    // scale. The simplest circular arc still opens in both directions.
    frame(b,outer,holes.map((q,i)=>i===0?[q[0],q[4],q[6]]:i<3?[q[1],q[5],q[8],q[9]]:q))
    b.pin(0,pitch-.079,-.092,.964,.192,.06,stone,5)
    return
  }
  frame(b,outer,holes)
  if(slot)b.band(archway,.046,.024,.061,trim,CARVE)
  const lip=arch(0,ridge?.034:.208,1.046,ridge?1.324:1.155,n)
  b.band(lip,.057,.048,.093,marble,CARVE)
  const folded=[[-.476,1.286],[0,1.783],[.476,1.286]]
  b.band(folded,.062,.05,.094,marble,CARVE)
  if(b.level===2){
    b.band(folded.map(([x,y])=>[x,y-.104]),.059,.024,.074,stone,CARVE)
    b.band(lip,-.266,.024,.051,lintel,CARVE)
    for(const q of holes.slice(0,3))beads(b,q,.049,.015,.041)
    if(slot&&!ridge)beads(b,holes.at(-1),.051,.016,.056)
  }
  if(slot&&!ridge){
    const ring=Array.from({length:n*4},(_,i)=>[.444*Math.cos(i*Math.PI/(n*2)),.444*Math.sin(i*Math.PI/(n*2))])
    beads(b,ring,.063,.031,.084)
    if(side){
      // A single pale cruciform tie, visible through all four lobes
      // from both the piazza and the stair.
      const fix=(u,v)=>b.rod([...u,-.186],[...v,-.186],.021,0xc6c9cc,5,.021,METAL)
      fix([-.461,0],[.461,0]);fix([0,-.461],[0,.461])
      // The tie above the clover curves out at either side of its neck.
      // Keep the spandrels and the tip of the arch open around it.
      b.shaft(0,.432,.038,[[0,.067],[.214,.046],[.28,.105],[.359,.041],[.432,.022]],7,stone,0,CARVE)
      for(const s of sides){
        b.sweep([[s*.034,.688,.017],[s*.152,.745,.023],[s*.218,.712,.016],
          [s*.232,.627,.007],[s*.157,.597,.014]],[.043,.057,.048,.034,.016],marble,CARVE,b.level===2?6:4,1)
      }
    }
  }
  for(const s of sides){
    rib(b,[s*(half-.034),1.403],[s*.019,pitch-.037],.051,.079)
    hooks(b,[s*(half+.041),1.494],[s*.058,pitch-.056],.016,s,5,.081)
  }
  crown(b,0,pitch-.064,-.059,.331,true)
}

// Small intermediate pinnacles have a narrower cap than the seven
// prominent crowns. The square shaft follows the same pier below it.
export function intermediate(b,x,y,top){
  const h=top-y
  b.box(x,y+.388,-.066,.216,.852,.342,stone,CARVE)
  if(b.level===2)for(const s of sides){
    b.pin(x+s*.103,y-.034,.079,.852,.051,.043,marble,6,CARVE)
  }
  b.shaft(x,y-.036,-.068,[[0,.116],[h*.28,.152],[h*.38,.168],
    [h*.44,.119],[h*.89,.078],[h*.92,.112],[h,.079]],6,stone,0,CARVE)
  if(b.level===2)for(const s of sides){
    hooks(b,[x+.105*s,y+h*.31],[x+.069*s,y+h*.895],-.028,s,4,.044)
  }
  b.shaft(x,top-.057,-.068,[[0,.078],[.126,.084],[.142,.103],[.204,.091],
    [.215,.133],[.284,.139],[.306,.104],[.399,.109],[.494,0]],7,stone)
}

