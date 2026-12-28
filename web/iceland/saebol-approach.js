// Grundargata west, between the refuge and the bend at the town limit.
// Street coordinates from the 2025 municipal orthophoto. KartaView
// 2855622/394,401,407 and 2855610/484,492,497 constrain elevations and
// visible finishes. Stair dimensions and planting heights are estimates.
import {approachLots,townEN,townUV,streetCos as C,streetSin as S,streetAngle} from './saebol-plan.js'
import {pave} from './paving.js'
import {placeVehicle} from './parking-vehicles.js'
import {cord} from './gardens.js'
import {random} from '../outside-art.js'
export {approachLots}

const white=0xe5e6de,claret=0x823730,stain=0x633d2d,pine=0xac8d6b
const slab=[0xa09b8f,-808,.133],ash=[0x696968,-809,.118],grit=[0x8a806e,-810,.073]
const at=(u,h,v)=>[-u,h,v]
const point=([u,v])=>{
  const [e,n]=townEN(u,v)
  return [-e,0,n]
}
const sample=(ground,e,n)=>ground.elevation(e,n)

function courts(b,ground,shades,obstacle){
  // Follow the same terrain diagonals as the road. Drop only the outer
  // edges of the clipped triangles into the lawn, leaving the tops flat.
  const lift=(height,u,v)=>typeof height==='function'?height(u,v):height
  function plane(points,[tint,style,height]=ash){
    pave({facet(poly){
      const face=poly.map(([x,y,z])=>{
        const uv=townUV(-x,z)
        return [x,y-.042+lift(height,...uv),z,...uv]
      })
      b.facet(face,tint,1,style)
      for(let i=0;i<poly.length;i++){
        const k=(i+1)%poly.length,[,,,s,t]=poly[i],[,,,u,v]=poly[k]
        if(s+u>1e-6&&s+u<2-1e-6&&t+v>1e-6&&t+v<2-1e-6)continue
        const A=face[i].slice(0,3),B=face[k].slice(0,3)
        b.quad(A,B,[B[0],B[1]-.16,B[2]],[A[0],A[1]-.16,A[2]],tint,.62)
      }
    }},ground,points.map(point),tint,style,sample)
  }
  // A sloping crushed-stone shoulder hides the vertical underside of a
  // pad. Keep both edges on the terrain's actual triangles. The outer
  // edge falls through the turf at a varying distance from the asphalt.
  const corner=new Map()
  function cap(p,q,rise,tint){
    const key=p.join(',')+','+rise,outer=corner.get(key)
    if(!outer){corner.set(key,q);return}
    // Round the outside turn between the two projected verge normals.
    // Without this face the underlying vertical black edge peeks through.
    const vertex=([u,v],lift)=>{
      const [e,n]=townEN(u,v)
      return [-e,ground.elevation(e,n)+lift,n,u,v]
    }
    b.facet([vertex(p,rise),vertex(q,-.022),vertex(outer,-.022)],tint,.93,-810)
    corner.delete(key)
  }
  function verge(a,b1,rise,width){
    const dx=b1[0]-a[0],dz=b1[1]-a[1],L=Math.hypot(dx,dz)
    const count=Math.ceil(L/1.16),tint=rise===ash[2]?0x847d6b:0x998d73
    let A,B
    for(let i=0;i<=count;i++){
      const x=a[0]+dx*i/count,z=a[1]+dz*i/count
      const f=width*(.91+.17*Math.sin(3.1*x+4.7*z)+.08*Math.cos(1.2*x-3.8*z))/L
      const p=[x,z],q=[x+f*dz,z-f*dx]
      if(!i||i===count)cap(i?b1:a,q,lift(rise,x,z),tint)
      if(i)pave({facet(poly){
        const face=poly.map(([x,y,z,,k])=>{
          const uv=townUV(-x,z),h=lift(rise,...uv)
          return [x,y-.042+h-k*(h+.022),z,...uv]
        })
        b.facet(face,tint,.91,-810)
      }},ground,[A,p,q,B].map(point),tint,-810,sample)
      A=p
      B=q
    }
  }
  function apron(points,finish=ash,edges=15,width=.293){
    plane(points,finish)
    for(let i=0;i<4;i++)if(edges&(1<<i))verge(points[i],points[(i+1)%4],finish[2],width)
  }
  const pad=(l,r,s,n,finish,edges,width)=>apron([[l,s],[r,s],[r,n],[l,n]],finish,edges,width)
  function join(rows,finish=ash,west=true,east=true){
    for(let i=1;i<rows.length;i++){
      const [v,L,R]=rows[i-1],[z,l,r]=rows[i]
      apron([[L,v],[R,v],[r,z],[l,z]],finish,(west?8:0)+(east?2:0),.39)
    }
  }
  // Paved access to each side street. The earlier road axes are
  // retained beneath these aprons. Where the driveway fans out the
  // 2025 edge is wider than the corresponding 3.4 m service way.
  pad(-391.45,-380.99,-80.52,-69.64,ash,1)
  pad(-393.02,-380.99,-69.64,-66.42,grit,4)
  pad(-376.33,-368.53,-81.02,-73.04,slab,1)
  pad(-376.33,-370.1,-73.04,-69.44,grit,6)
  pad(-368.84,-354.76,-93.31,-91.53,grit,9)
  pad(-355.96,-349.84,-91.53,-84.13,grit,7)
  pad(-302.52,-294.08,-98.51,-91.13,slab,3)
  pad(-302.24,-297.55,-91.13,-76.26,grit,4)
  pad(-227.16,-216.12,-79.81,-74.54,slab,4)
  pad(-227.16,-218.23,-82.92,-79.81,slab,1)
  // Hill-side access lane and the splayed corners of the first court.
  join([[-135.86,-417.97,-414.21],[-128.12,-417.39,-414.74],[-118.14,-417.21,-415.1],
    [-115.1,-417.44,-414.98]],grit)
  join([[-132.81,-280.32,-254.05],[-132.09,-280.46,-253.01],[-131.13,-280.49,-252.64],
    [-120.92,-279.92,-252.81],[-119.47,-279.19,-253.09],[-118.76,-277.8,-253.73]])
  verge([-280.32,-132.81],[-254.05,-132.81],ash[2],.27)
  verge([-253.73,-118.76],[-257.86,-118.76],ash[2],.47)
  verge([-265.49,-118.76],[-277.8,-118.76],ash[2],.54)
  // Match the 203730946 throat where the gravel walk comes in on
  // either side. Lower the corners through the walk's 61 mm surface.
  join([[-118.76,-265.49,-257.86],[-118.39,-265.09,-258.21],[-117.32,-264.67,-258.52],
    [-115.31,-264.58,-258.6],[-114.03,-264.41,-258.62]])
  const clamp=k=>Math.min(1,Math.max(0,k))
  const neckHeight=(u,v)=>.118-clamp((v+114.03)/.65)*(.022+.039*clamp((Math.abs(u+261.22)-1.71)*2.66))
  const neck=[[-114.03,-264.41,-258.62],[-113.48,-264.25,-258.75],
    [-112.86,-263.89,-258.96],[-112.13,-263.22,-259.37],[-111.28,-262.91,-259.58]]
  for(let i=1;i<neck.length;i++){
    const [z,l,r]=neck[i-1],[v,x,y]=neck[i]
    apron([[l,z],[r,z],[y,v],[x,v]],[0x676564,-810,neckHeight],10,.54)
  }
  verge([-259.58,-111.28],[-262.91,-111.28],neckHeight,.49)
  apron([[-280.53,-134.56],[-275.31,-134.54],[-274.34,-132.81],[-280.32,-132.81]],slab,8)
  apron([[-275.31,-134.54],[-258.66,-134.54],[-263.13,-126.96],[-271.14,-126.96]],slab,0)
  // The second court has two short turf islands between the parking
  // bays. Leave the longitudinal service lane continuous below them.
  join([[-126.84,-236.63,-163.47],[-126.19,-237.31,-162.83],[-124.91,-237.54,-162.18],
    [-121.91,-237.53,-162.17]])
  verge([-236.63,-126.84],[-163.47,-126.84],ash[2],.43)
  join([[-121.91,-237.53,-207.74],[-121.36,-237.51,-208.5],[-120.04,-237.44,-208.86],
    [-118.14,-237.12,-208.85],[-117.43,-236.37,-208.94]])
  verge([-208.94,-117.43],[-236.37,-117.43],ash[2],.53)
  join([[-121.91,-207.74,-195.31],[-121.36,-206.21,-196.43],[-120.21,-205.27,-197.08],
    [-118.02,-205.09,-197.27],[-113.81,-205.18,-197.33],[-111.47,-205.26,-198.73],[-110.65,-205.52,-198.86]])
  join([[-121.91,-195.31,-162.17],[-121.36,-194.43,-162.21],[-120.21,-193.98,-162.23],
    [-116.87,-193.86,-162.46],[-116.03,-193.89,-163.2]])
  verge([-163.2,-116.03],[-193.89,-116.03],ash[2],.56)
  for(const u of [-217.435,-185.55]){
    pad(u-1.45,u+1.34,-134.27,-126.84,slab,10)
    pad(u-15.86,u-11.14,-140.17,-134.37,grit,12)
    apron([[u-12.17,-143.6],[u-11.13,-143.6],[u-11.14,-140.17],[u-15.86,-140.17]],grit,8)
    pad(u-6.14,u-1.45,-134.26,-132.68,slab,12)
    pad(u+1.34,u+5.67,-134.26,-132.68,slab,6)
  }
  // Small rear courts, gravel margins and the footpath which turns up
  // the hill opposite the refuge. These follow grade behind the flats,
  // not the much lower threshold of the parking floor.
  join([[-146.1,-248.81,-245.84],[-142.4,-247.62,-245.63],[-134.66,-247.17,-245.42],
    [-127.74,-246.92,-245.15],[-116.46,-246.77,-245.25],[-114.27,-247.22,-245.13]],grit)
  apron([[-262.54,-148.09],[-248.81,-146.1],[-247.9,-144.41],[-262.5,-146.49]],grit,5)
  pad(-278.42,-256.26,-144.34,-143.12,grit,1)
  pad(-277.44,-269.64,-145.41,-143.44,slab,11)
  pad(-265.12,-260.16,-146.52,-143.41,slab,11)
  pad(-228.79,-206.18,-143.79,-142.84,grit,1)
  pad(-196.51,-174.48,-143.72,-142.87,grit,1)
  for(const [l,r,s] of [[-229.32,-221.18,-146.22],[-216.37,-208.04,-146.13],
    [-195.03,-189.45,-146.19],[-182.91,-176.21,-146.05]]){
    apron([[l+.71,s],[r-.04,s+.04],[r,-143],[l,-143]],slab,11)
  }
  // Narrow gravel walks behind the timber screens, with just enough
  // room to pass under the eaves.
  pad(-401.47,-390.77,-71.99,-71.22,grit,4)
  pad(-406.13,-404.65,-92.19,-82.77,grit,8)
  pad(-369.59,-355.65,-75.64,-74.72,grit,4)
  pad(-280.32,-278.64,-85.27,-74.97,grit,10)
  pad(-294.07,-284.73,-76.02,-74.92,grit,4)
  pad(-284.73,-280.32,-76.91,-74.94,grit,5)
  pad(-279.96,-272.66,-75.24,-73.59,slab,5)
  pad(-215.01,-205.41,-74.7,-73.44,grit,4)
  pad(-206.28,-205.11,-90.24,-81.64,grit,10)
  // The later aerial shows parked cars in different positions to the
  // street photographs. Axle direction and colour follow that aerial.
  const grade=rise=>({elevation:(e,n)=>ground.elevation(e,n)+rise})
  for(const [u,v,angle,model,tint,material=ash] of [
    [-387.17,-75.28,1.57,0,0xa6aeaf],[-386.51,-78.76,-1.47,4,white],
    [-372.04,-77.51,1.65,0,0x2c5676,slab],[-218.7,-76.44,-1.62,5,0x49474a,slab],
    [-277.56,-120.92,1.62,1,white],[-255.06,-130.17,-1.54,0,0x325677],
    [-231.43,-119.66,.036,1,white],[-228.12,-119.64,3.13,0,0x963533],
    [-221.79,-119.78,.08,0,0xa43d46],[-219.21,-119.71,3.081,4,0x952d38],
    [-185.19,-118.64,.015,5,0x2c3037],[-179.14,-118.61,3.08,4,0x4c5357]
  ])placeVehicle(b,grade(material[2]),shades,obstacle,...townEN(u,v),streetAngle+angle,model,tint)
}

// A narrow stringer, rail or board. Both ends sit on their own level
// so the fences follow the road and handrails follow the nosings.
function rail(b,A,B,w,h,color){
  const dx=B[0]-A[0],dz=B[2]-A[2],len=Math.hypot(dx,dz)
  const cross=(a,k,y)=>[a[0]+k*dz*w/len,a[1]+y,a[2]-k*dx*w/len]
  const row=a=>[cross(a,-.5,0),cross(a,.5,0),cross(a,.5,h),cross(a,-.5,h)]
  const p=row(A),q=row(B)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    b.quad(p[i],q[i],q[j],p[j],color,[.52,.83,1.04,.89][i],len,h)
  }
  b.quad(...p,color,.69)
  b.quad(...q,color,.71)
}
function balusters(b,A,B,tint){
  const len=Math.hypot(B[0]-A[0],B[2]-A[2])
  const step=(t,h)=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t+h,A[2]+(B[2]-A[2])*t]
  const bars=Math.ceil(len/.155)
  for(let i=0;i<=bars;i++){
    const t=i/bars
    if(!i||i===bars||i%9===0){
      const [x,y,z]=step(t,-.094)
      b.slab(x,y,z,.082,1.049,.082,tint)
    }else cord(b,step(t,.13),step(t,.93),.021,tint)
  }
  rail(b,step(0,.085),step(1,.085),.07,.068,tint)
  rail(b,step(0,.92),step(1,.92),.106,.064,tint)
}

// The apartments enter from the low side. The stairs and frost wall
// share the actual front door datum used by saebolVillage. The upper
// doors replace the two gaps in the repeated arrangement of windows.
function apartment(b,q,base,level,cast,site){
  const [l,r,,n]=q,x=(l+r)*.5,v=n-.23,y=base+2.83,t=v+1.74
  const pale=site==='road942',color=pale?white:claret
  const span=5.28
  for(const side of [-1,1]){
    const u=x+side*4.64
    for(const h of [base+.084,y]){
      b.slab(-u,h,v+.065,1.21,2.16,.136,white)
      b.slab(-u,h+.048,v+.136,1.071,2.02,.025,0xb8b9b3)
      const id=2*(1+Math.abs(Math.round(u*13+h))%97)
      const p=(a,c)=>[...at(u-.256+.7*a,h+.753+1.16*c,v+.16),id+a,c]
      b.facet([p(0,0),p(1,0),p(1,1),p(0,1)],0x484c4c,1,-804)
      b.slab(-u+.418,h+.924,v+.17,.148,.042,.104,0x474742)
      b.slab(-u-.829,h+1.771,v+.067,.17,.242,.138,0x494f4d)
      b.slab(-u-.829,h+1.802,v+.145,.118,.148,.033,0xe4d6a0)
    }
    const lo=side>0?.71:-span,hi=side>0?span:-.71
    balusters(b,at(x+lo,y,t),at(x+hi,y,t),color)
    const post=x+side*(span-.16)
    b.slab(-post,level(post,t)-.04,t-.19,.116,y-level(post,t),.13,0x5a4738)
    balusters(b,at(x+side*span,y,v+.02),at(x+side*span,y,t),color)
  }
  b.slab(-x,y-.16,(v+t)/2,span*2+.076,.16,t-v+.038,0x96836e)
  b.slab(-x,y-.193,t,span*2+.128,.181,.085,site==='road985'?claret:0xdbcfc0)
  b.slab(-x,base+2.683,v+.018,r-l-.515,.082,.065,site==='road985'?0x818887:0xd4ccc2)
  // Drop the stair to the measured concrete landing. A nonzero pitch of
  // the terrain mustn't open a gap at the toe or bury the top tread.
  const toe=-127.04,run=toe-t,foot=level(x,toe)+slab[2]-.032,steps=Math.max(14,Math.ceil((y-foot)/.146))
  const rise=(y-foot)/steps,pitch=run/steps
  for(let i=0;i<steps;i++){
    const z=toe-(i+.5)*pitch
    b.slab(-x,foot+i*rise-.044,z,1.38,rise+.04,pitch+.01,0x8f8579)
    b.slab(-x,foot+(i+1)*rise-.05,z,1.417,.052,pitch+.041,0xb0a395)
  }
  for(const d of [-.71,.71]){
    const high=at(x+d,y,t),low=at(x+d,foot,toe)
    balusters(b,high,low,site==='road985'?claret:0x877c72)
    rail(b,at(x+d,y-.27,t),at(x+d,foot-.24,toe),.113,.264,0x766458)
    const footPost=level(x+d,toe)-.158
    b.slab(-x-d,footPost,toe,.113,foot+.18-footPost,.113,color)
  }
  cast(x,(v+t)/2,span*2,t-v,y+1,.74)
  cast(x,(t+toe)/2,1.5,run,y+1,.67)
}

function terraces(b,level,levels,cast){
  // The slatted decks stand on posts at the seaward end. They do not
  // bridge between the separate, stepped roof rectangles.
  function deck(site,l,r,s,n,open){
    const h=Math.max(levels.get(site)+.124,...[l,r].flatMap(x=>[level(x,s)+.08,level(x,n)+.08]))
    const w=r-l,d=n-s,u=(l+r)/2,v=(s+n)/2
    const tint=site==='road680'?pine:stain
    b.slab(-u,h-.168,v,w,.154,d,tint)
    b.quad(at(l,h,s),at(r,h,s),at(r,h,n),at(l,h,n),site==='road680'?0xb29372:0x866049,1,w,d,-807)
    // A stepped screen breaks the long exposed edge.
    const outline=[[l,s],[r,s],[r,n],[l,n],[l,s]]
    for(let i=0;i<4;i++){
      if(i===open)continue
      const [x,z]=outline[i],[X,Z]=outline[i+1],L=Math.hypot(x-X,z-Z)
      const count=Math.ceil(L/1.65)
      for(let j=0;j<=count;j++){
        const a=x+(X-x)*j/count,c=z+(Z-z)*j/count
        const start=level(a,c)-.123
        b.slab(-a,start,c,.107,h+1.05-start,.105,tint)
      }
      if(i===3&&site==='road712')balusters(b,at(x,h,z),at(X,h,crossing(s,n)),tint)
      const start=i===3&&site==='road712'?crossing(s,n):z
      const H=i===2?.94:site==='road704'?1.52:1.01
      b.quad(at(x,h+.056,start),at(X,h+.056,Z),at(X,h+H,Z),at(x,h+H,start),tint,.9,L,H,-807)
      rail(b,at(x,h+H,start),at(X,h+H,Z),.112,.071,tint)
    }
    cast(u,v,w,d,h+1.6,.69)
  }
  const crossing=(s,n)=>s+(n-s)*.42
  deck('road712',-407.49,-400.44,-82.8,-76.42,1)
  deck('road704',-360.29,-355.88,-91.13,-82.52,3)
  deck('road680',-298.03,-293.94,-89.93,-76.24,1)
  deck('road691',-223.32,-218.13,-87.98,-83.11,1)
  const top=levels.get('road712')+2.84
  b.slab(404.97,top-.218,-86.58,.07,.22,11.46,claret)
  b.slab(400.07,top-.218,-92.31,9.84,.22,.07,claret)
  for(const {site,parts} of approachLots){
    if(parts[0][5]>5)apartment(b,parts[0],levels.get(site),level,cast,site)
  }
}

const leaves=[0x535e29,0x4b622d,0x6a753a,0x68713d,0x52632e]
function planting(b,green,level,cast,shades){
  const rnd=random(72639)
  const leaf=()=>leaves[Math.floor(rnd()*leaves.length)]
  function spray(x,y,z,w,h,az,tint,light){
    for(const offset of [0,1.59]){
      const a=az+offset,dx=Math.cos(a)*w*.54,dz=Math.sin(a)*w*.54
      green.quad([x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx-.11*h,y+h,z+dz+.12*w],
        [x-dx-.11*h,y+h,z-dz+.12*w],tint,light,1,1,5.038+.055*rnd())
    }
  }
  function tree(u,v,h,r,box=false,lowReach=1){
    const [e,n]=townEN(u,v),y=level(u,v),x=-u,rough=0x62523f
    if(box){
      const lip=Math.max(...[-.57,.57].flatMap(k=>[level(u+k,v-.56),level(u+k,v+.56)]))+.127
      b.slab(x,lip-.62,v,1.14,.6,1.11,pine)
      b.slab(x,lip-.025,v,1.03,.029,1,0x483a2b)
      for(const k of [-1,1]){
        b.slab(x,lip-.021,v+k*.524,1.147,.054,.072,0xc4a77b)
        b.slab(x+k*.539,lip-.021,v,.069,.053,.98,0xb29878)
      }
    }
    b.tube(x,y-.115,v,h*.018,h*.008,h*.716,rough,6)
    const tint=leaf(),count=box?10:15
    for(let j=0;j<count;j++){
      const t=(j+.4)/count,a=2.4*j+.49*rnd()
      const Y=y+h*((box?.34:.203)+(box?.48:.621)*t)
      // Shorten only low branches over the pavement by the timber fence.
      // Keep the trunk, the upper crown and the neighbouring trees fixed.
      const reach=Math.sin(a)<0&&Y-y<2.85?lowReach:1
      const d=r*(.58+.36*rnd())*Math.sqrt(1-.94*t*t)*reach
      const X=x+d*Math.cos(a)-.055*h*t,Z=v+d*Math.sin(a)
      cord(b,[x,y+h*(.27+.398*t),v],[X,Y+.095*h,Z],.0054*h,rough)
      for(let k=0;k<4;k++){
        const s=a+k*2.44,w=r*(.16+.198*rnd())*reach,p=X+w*Math.sin(s),q=Z+w*Math.cos(s)
        const z=Y+h*(rnd()-.59)*.109
        if(k===0)cord(b,[X,Y+.095*h,Z],[p,z+.153*h,q],.014,rough)
        spray(p,z,q,r*(.56+.55*rnd())*reach,h*(.171+.173*rnd()),s,k%2?tint:leaf(),.62+.414*t+.271*rnd())
      }
    }
    shades.tree(e,n,r,h)
    cast(u,v,2.55*r,2.55*r,y+h*1.22,.44)
  }
  // Pale square planters on the uphill edge of the gravel walk. The
  // gaps and the break in the row beside the small shed are intentional.
  for(const u of [-394.3,-388.23,-382.29,-376.31,-370.44,-364.38,-358.44,-352.39,
    -346.36,-334.72,-328.75,-322.65,-317.06,-310.8,-304.59,-298.55,-292.68,-286.62,-280.55]){
    const v=-116.17+.008*(u+394)+.22*(rnd()-.5)
    tree(u,v,3.66+1.41*rnd(),1.18+.54*rnd(),true)
  }
  for(const p of [
    [-466.2,-125.94,2.98,.93],[-456.19,-123.21,3.23,1.16],[-446.83,-120.83,3.66,1.27],
    [-442.28,-120.13,3.42,1.2],[-411.45,-78.64,2.32,1.3],[-386.24,-92.79,2.91,1.29],
    [-374.17,-94.32,4.98,1.54],[-372.03,-97.36,3.61,1.53],[-358.73,-96.54,2.86,1.26],
    [-299.72,-70.52,4.39,2.26],[-296.07,-68.55,5.02,2.34],[-291.51,-68.35,5.73,2.6],
    [-285.78,-70.26,4.65,2.32],[-281.43,-71.68,4.27,2.28],[-274.86,-79.62,4.41,2.75],
    [-273.67,-85.47,5.73,2.77],[-271.04,-91.22,5.94,2.16],[-274.49,-94.45,4.44,2.38],
    [-266.64,-94.57,4.21,1.67],[-223.49,-96.79,3.55,1.88],[-217.91,-98.28,4.72,2.1,false,.55],
    [-214.22,-96.48,4.17,2.12],[-219.21,-67.18,3.62,1.47],[-207.91,-66.38,3.51,1.4],
    [-251.91,-121.91,3.86,1.71],[-238.95,-120.84,3.71,1.44],[-205.41,-127.98,2.42,1.35]
  ])tree(...p)

  // Dark timber screens sit between the garden hedges and the public
  // pavement. Leave open driveways where each hedge turns into a plot.
  // Thin sprays around a dark, irregular stem mass. Give each shoot a
  // folded tip so views along the street don't line up with flat cards.
  function shoot(x,y,z,w,h,a,d,tint,light){
    const c=Math.cos(a),s=Math.sin(a)
    const p=(k,t,side)=>[x+w*c*k+d*side*s,y+t*h,z+w*s*k-d*side*c,k,.08+.8*t]
    const B=p(0,0,0),A=p(-.51,.43,.28),D=p(.49,.45,.81)
    const tip=p(.08,.99,1),mid=p(0,.61,.14)
    green.facet([B,A,mid,D],tint,.86*light,5.22)
    green.facet([A,tip,D,mid],tint,light,5.22)
  }
  function hedge(l,r,v,H,fence){
    const count=Math.ceil((r-l)/.49)
    let previous
    for(let i=0;i<=count;i++){
      const x=l+(r-l)*i/count,y=level(x,v)
      const taper=Math.min(1,.45+.17*Math.min(i,count-i))
      const rise=H*(.86+.16*rnd()+.098*Math.sin(.447*i))*taper
      const width=H*(.081+.054*rnd())*taper
      const edge=[at(x,y-.088,v-width),at(x,y+.61*rise,v-width),at(x,y+.69*rise,v),
        at(x,y+.59*rise,v+width),at(x,y-.088,v+width)]
      if(i)for(let j=1;j<edge.length;j++){
        b.quad(previous[j-1],previous[j],edge[j],edge[j-1],0x464f28,j===1?.58:.78,.5,H,-811)
      }
      previous=edge
      for(let j=0;j<11;j++){
        const side=j%2?-1:1
        const k=j/11,h=rise*(k*.79-.052),dx=.48*rnd()-.24
        const X=-x+dx,Z=v+side*width*(.61+.49*rnd())
        const reach=(.13+.13*rnd())*(1-.61*k)
        if(j===2||j===5)cord(b,[-x,y+.08,v],[X,y+h+.31*rise,Z+side*reach],.011,0x6b543c)
        shoot(X,y+h,Z,.44+.235*rnd(),rise*(.314+.108*rnd()),.97*(rnd()-.5),-side*reach,
          leaf(),.46+.31*rnd()+.52*k)
      }
    }
    const high=Math.max(level(l,v),level(r,v))+1.23*H
    cast((l+r)/2,v,r-l,.89*H,high,.62)
    if(!fence)return
    const z=v-.61,posts=Math.ceil((r-l)/2.18)
    let end
    for(let i=0;i<=posts;i++){
      const u=l+(r-l)*i/posts,h=level(u,z)
      b.slab(-u,h-.131,z,.109,1.058,.098,stain)
      if(i)for(const t of [.12,.35,.59,.813]){
        rail(b,at(end[0],end[1]+t,z-.06),at(u,h+t,z-.06),.056,.112,0x563b2e)
      }
      end=[u,h]
    }
  }
  hedge(-401.32,-385.12,-100.46,1.42,true)
  hedge(-374.29,-342.6,-99.45,1.78,true)
  hedge(-299.56,-272.03,-98.63,1.34,true)
  hedge(-225.16,-207.23,-98.33,1.64,true)
  hedge(-410.26,-406.71,-83.75,1.16,false)
  hedge(-389.74,-383.51,-82.32,1.11,false)
  hedge(-300.3,-282.33,-71.27,2.15,false)
}

export function approachYards(b,green,ground,shades,obstacle,levels){
  const level=(u,v)=>ground.elevation(...townEN(u,v))
  function cast(u,v,w,d,top,ao){
    const [e,n]=townEN(u,v)
    obstacle(e,n,w,d,top,C,S)
    shades.ambient(e,n,w,d,streetAngle,ao,.43)
  }
  courts(b,ground,shades,obstacle)
  b.frame([-2146,-78],C,-S,()=>{
    terraces(b,level,levels,cast)
    green.frame([-2146,-78],C,-S,()=>planting(b,green,level,cast,shades))
  })
}
