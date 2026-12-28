// Western screen viewed from the piazza and from the return stairs.
// Local X increases towards the south, +Z faces the square. W74/Wrose,
// Wwheel and Skarkkai supply different observations of the three runs.
// The carved front rail and the upper screen behind it have separate
// pitches. In particular, the northern posts do not share a vertical axis.
import {screenAxis,screenPitch,screenCourse,screenBase,screenTip,screenWaist} from './west-ridge.js'
import {openGable,intermediate} from './west-gables.js'
import {sideAxis,sideStep,sideWaist,sideTip,sideBase,sideCourse,wingDrop} from './west-wings.js'
import {arch,curve,marble,lintel,trim,CAND,CARVE,METAL,FRONT} from './stone.js'
import {bud} from './carving.js'
import atlas from './west-arcade.json' with {type:'json'}

const [W,H]=atlas.size,carved=FRONT+.375,iron=0x473f3c
const uv=([x,y,w,h],u,v)=>[(x+.5+(w-1)*u)/W,1-(y+.5+(h-1)*v)/H]
const sides=[-1,1]
export const cornices=[
  {side:0,x:screenAxis,y:screenCourse,step:1.278,n:9,offset:0},
  {side:-1,x:-13.896,y:sideCourse,step:1.354,n:6,offset:8},
  {side:1,x:13.896,y:sideCourse,step:1.354,n:6,offset:13}
]

// Open-sided patches follow a solid substrate. Rows run from crown to
// base, and from left to right to keep their normals facing the piazza.
function relief(b,tile,rows){
  let k=b.uv.length
  b.skin(rows.map(row=>row.map(p=>p.slice(0,3))),0xffffff,carved,false)
  for(const row of rows)for(const p of row){
    const [u,v]=uv(tile,p[3],p[4])
    b.uv[k]=u;b.uv[k+1]=v
    k+=3
  }
}

function portrait(b,i){
  const [tile,profile,chin]=atlas.heads[i]
  const yy=i===10?-.113:i===2||i===11?-.066:-.081
  const h=.517+yy
  // Where the overview only resolves a few pixels of stone (southern
  // group), even the front has a simple convex section, without a face.
  const simple=!profile.length||b.level<2
  const [a,m,n,j,c]=profile
  const sections=simple?[[0,.56,.542],[.18,.96,.621],[.72,.94,.619],[1,.78,.574]]:
    [[0,a*.64,.53],[.072,a,.606],[.221,m,.653],[.325,m,.643],
      [.409,n,.622],[.548,n,.648],[.64,j,.634],[chin,c,.611],[.91,c*.96,.56],[1,1,.514]]
  const width=i<8?.151:.153
  const rows=sections.map(([v,r,d])=>{
    const ring=[]
    const count=simple?6:12
    for(let k=0;k<=count;k++){
      const t=2*k/count-1,dx=t*r
      // The profile is tied to the hair and jaw. The shallow depth at
      // the centre is estimated; it is not a scan of the face.
      const nose=simple?0:Math.max(0,1-6*Math.abs(v-.548))*.044*Math.max(0,1-3.65*Math.abs(t))
      const cheek=simple?0:Math.max(0,1-5*Math.abs(v-.56))*.019*Math.sin(Math.PI*t)**2
      const z=d-.098*t*t+cheek+nose
      // Oblique sightlines from below otherwise bring the brows down
      // onto the eyes. Follow the camera ray through each profile.
      const y=yy-h*v+(.622-z)*(i<8?.51:.346)
      ring.push([width*dx,y,z,.5+dx*.5,v])
    }
    return ring
  })
  relief(b,tile,rows)
  for(const sign of sides){
    const k=sign<0?0:rows[0].length-1
    for(let j=1;j<rows.length;j++){
      const p=rows[j-1][k].slice(0,3),q=rows[j][k].slice(0,3)
      b.face(p,q,[q[0],q[1],.347],[p[0],p[1],.347],lintel,CAND)
    }
  }
  for(const index of [0,rows.length-1]){
    const row=rows[index]
    for(let k=1;k<row.length;k++){
      const p=row[k-1].slice(0,3),q=row[k].slice(0,3)
      b.face(p,q,[q[0],q[1],.347],[p[0],p[1],.347],marble,CAND)
    }
  }
}

// The two scallops under the abacus meet above the crown. The brackets
// run back to the wall, projecting to either side of the little portrait.
function corbel(b,i){
  b.box(0,-.027,.391,.531,.064,.697,trim,CARVE)
  b.box(0,-.234,.225,.43,.406,.291,0x584e45,CARVE)
  if(!b.level){
    b.box(0,-.352,.445,.461,.611,.372,lintel,CAND)
    return
  }
  portrait(b,i)
  const hood=curve([-.153,-.199],[-.156,-.079],[-.068,-.074],[0,-.113],4)
  const crown=hood.concat(hood.slice(0,-1).reverse().map(([x,y])=>[-x,y]))
  b.polygon([...crown,[.153,-.047],[-.153,-.047]],.508,.357,marble,CAND)
  for(const s of sides){
    const x=.192*s
    b.box(x,-.329,.37,.079,.564,.636,marble,CARVE)
    b.box(x,-.542,.489,.093,.191,.426,trim,CARVE)
    b.at(x,0,0,-s*Math.PI/2,t=>{
      const p=[[.032,-.636],[.101,-.676],[.194,-.682],[.23,-.627],[.453,-.59],[.612,-.661],[.68,-.642],[.68,-.511],[.032,-.511]]
      t.polygon(p.map(([z,y])=>[s*z,y]),0,.092,lintel,CARVE)
    })
    b.shaft(x,-.728,.661,[[0,.029],[.035,.064],[.074,.08],[.115,.071],[.134,.047]],6,trim)
    if(b.level===2){
      for(const k of [-1,0,1])bud(b,x+k*.036,-.693,.716,.027,marble)
      b.pin(x,-.693,.136,.092,.043,.062,lintel,6,CARVE)
    }
  }
  // Small curved bridge under the neck. Leave its underside hollow.
  const inner=arch(0,-.592,.296,.118,5)
  // Hollow front-to-back bridge, with a curved soffit under the chin.
  const section=inner.concat([[.149,-.459],[-.149,-.459]])
  b.polygon(section,.367,.604,marble,CARVE)
  b.band(inner,.662,.018,.034,marble,CARVE)
  // The carved soffit meets the dentil course; seen from below it
  // occludes the continuous frieze that runs behind each console.
  b.band(inner,.346,.022,.609,lintel,CARVE)
}

function frieze(b,tile,w){
  // Retain the two carved courses between the heads, including the
  // stepped horizontal fillets separating them.
  const profile=[[.016,.313],[.048,.292],[.177,.229],[.208,.242],[.234,.157],
    [.258,.131],[.306,.171],[.325,.135],[.456,.098],[.49,.054]]
  const rows=profile.map(([dy,z])=>[-1,1].map(s=>[s*w/2,-dy,z,(1+s)/2,dy/.494]))
  relief(b,tile,rows)
}

// Raised ogee made from one continuous sweep on each side. Its field
// carries the paired volutes and the central fleur-de-lys of the bay.
function scroll(b,w,tile){
  const h=w/2
  const rows=[]
  const m=b.level===2?10:5,n=b.level===2?16:8
  for(let j=0;j<=m;j++){
    const v=j/m,t=1-v
    const row=[]
    for(let i=0;i<=n;i++){
      const u=i/n,dx=u*2-1
      const stem=Math.max(0,1-4*Math.abs(dx))*(.5+.5*Math.cos(3*t))
      const lobe=Math.max(0,1-3*Math.abs(Math.abs(dx)-.513))*Math.max(0,1-6*Math.abs(t-.167))
      row.push([dx*h,.014+.822*t,.288+.021*(1-dx*dx)+.035*stem+.042*lobe,u,v])
    }
    rows.push(row)
  }
  relief(b,tile,rows)
  for(const s of sides){
    const x=s*(h-.037)
    const path=curve([x,.018],[x,.554],[s*.132,.414],[0,.811],b.level===2?9:5)
    b.band(path,.349,.041,.123,marble)
    if(b.level<2)continue
    b.band(path,.416,.016,.034,trim)
    // The curled inner moulding terminates on the upright lily.
    const sprig=curve([s*.447,.098],[s*.377,.328],[s*.143,.323],[s*.091,.126],6)
    b.band(sprig,.34,.018,.051,lintel)
    for(let k=4;k<=7;k++){
      const [u,v]=path[k]
      bud(b,u+s*.027,v+.043,.361,.032+.005*(k%2),marble)
    }
  }
  if(b.level===2){
    b.box(0,.149,.361,.212,.034,.051,trim,CAND)
    b.shaft(0,.152,.35,[[0,.032],[.154,.028],[.255,.046],[.33,0]],6,trim)
  }
}

// The three upturned pairs of leaves are separated by shadowed gaps.
// Their tips turn forward and down over the open rail.
function leaf(b,s,x,y,r,z,col){
  const path=[
    [0,0,0,.37],[.192,.606,.102,.657],[.468,.91,.231,.903],
    [.768,.964,.319,1.024],[.952,.866,.448,1.092],[.963,.751,.576,.938],
    [.863,.684,.632,.643],[.714,.799,.517,.072]
  ]
  const rows=path.map(([f,t,d,w],i)=>{
    const prev=path[Math.max(0,i-1)],next=path[Math.min(path.length-1,i+1)]
    const dx=(next[0]-prev[0])*x,dy=(next[1]-prev[1])*y
    const l=Math.hypot(dx,dy)
    return [[1,0],[.81,.68],[.434,.552],[0,1],[-.428,.552],[-.81,.68],[-1,0],[0,-.7]].map(([u,v])=>
      [x*f+dy*r*w*u/l,s+y*t-dx*r*w*u/l,z+Math.abs(x)*d+r*w*v])
  })
  b.skin(rows,col,CARVE)
}
function palm(b,centre){
  b.shaft(0,.717,.267,[[0,.095],[.163,.176],[.283,.117],[.305,.124],
    [.34,.098],[.427,.097],[.446,.123],[.487,.13],[.502,.159],[.54,.159],
    [.561,.095],[.657,.114],[.694,.098],[.987,.061],[1.112,.027]],8,marble,0,CARVE)
  // Stem runs into the upper fillet. Its crown is slightly higher on
  // the central run than on the two side returns.
  b.pin(0,1.68,.282,centre?.215:.135,.047,.064,marble,6,CARVE)
  const lift=centre?.063:0
  for(const s of sides){
    if(b.level===2){
      leaf(b,1.366+lift,s*.226,.354,.073,.237,marble)
      leaf(b,1.316+lift*.69,s*.189,.255,.059,.293,marble)
      leaf(b,1.32+lift*.41,s*.143,.136,.047,.343,trim)
      b.sweep([[s*.01,1.37,.372],[s*.038,1.571,.388],[s*.008,1.772+lift,.319]],[.023,.035,.01],trim,CARVE,6,1)
      b.sweep([[s*.047,1.074,.335],[s*.086,.946,.409],[s*.14,.887,.371]],[.016,.049,.034],trim,CAND,5,1)
    }else{
      for(let i=0;i<3;i++){
        const t=i*.055
        b.sweep([[0,1.329,.275],[s*(.138-t*.74),1.695+lift-2.21*t,.321],
          [s*(.219-t),1.643+lift-2.16*t,.39]],[.031,.078-t*.267,.043],marble,CARVE,5,2)
      }
    }
  }
}

// Ironwork is set behind the piercing. It does not take the place of the
// stone reveals, and is visible from either direction on the return stair.
function grille(b,x,base,w,h,z,n,lines,r){
  const line=(p,q)=>b.rod([...p,z],[...q,z],r,iron,4,r,METAL)
  for(let k=1;k<n;k++){
    const dx=w*(k/n-.5)
    line([x+dx,base],[x+dx,base+h])
  }
  for(let k=1;k<lines;k++){
    const y=base+h*k/lines
    const d=w/2
    line([x-d,y],[x+d,y])
  }
}

// The return stair climbs behind five successively taller spandrels.
// Its retaining wall is recessed from the handrail. The dark vertical
// opening behind the third full flower has its own sides and lintel.
function backing(b,x,base,w,h,door){
  const face=-.164,back=-.474
  const part=(a,c,lo,hi,tint=0xc9bbaa)=>{
    b.box(x+(a+c)*.5,(lo+hi)/2,(face+back)/2,c-a,hi-lo,face-back,tint)
  }
  const s=w*.5
  if(door){
    const lintelY=35.486-wingDrop,l=-.394,r=.387
    part(-s,l,base,h)
    part(r,s,base,h)
    part(l,r,lintelY,h)
    b.box(x,(base+lintelY)/2,back-.022,r-l,lintelY-base,.046,0x594d45,CAND)
    if(b.level===2)for(let k=0;k<9;k++)b.box(x,base+.175+.44*k,back+.007,r-l,.022,.027,0x423a32,CAND)
  }else part(-s,s,base,h)
}

function upper(b,{x:axis,side,y,n}){
  // The centres and spacing of this tier are measured independently of
  // the palm capitals below. Wwheel shows the first partial foil at left.
  const step=side?sideStep:screenPitch
  const c=side?sideAxis*side:axis
  const foot=y+.738
  const notes=[]
  for(let j=0;j<n;j++){
    const t=j-(n-1)/2,k=side?(side<0?j:n-j-1):Math.abs(t)
    const x=c+step*t
    const q=side?sideWaist(k):screenWaist(k)
    // pitch is the spring of the finial. Its tip stands another
    // 1.008 m above it. The visible clover centres set the waist.
    const top=side?sideTip(k)+.064-.331*3.239:screenTip(k)
    const base=side?foot:Math.min(y+1.862,q-.442)
    notes.push({x,top})
    if(side)backing(b,x,foot,step,q-.94,k===3)
    // The wall on the terrace is visible behind these openings from
    // the square. A second solid backing here would close the lights.
    if(!side&&k<=3&&b.level){
      const h=Math.max(1.483,q+.427-foot)
      grille(b,x,foot,step,h,-.221,7,Math.ceil(h/.769),.015)
      if(k===3||!k)b.rod([x-step/2,foot+h,-.221],[x+step/2,foot+h,-.221],.017,iron,5,.017,METAL)
    }
    b.at(x,q,0,0,t=>{
      const slot=side!==0||k<=2
      openGable(t,step,top-q,slot,!side&&!k,side)
    })
    if(base>foot&&b.level)for(const d of sides){
      b.box(x+d*(step*.5-.088),(base+foot)*.5,-.143,.063,base-foot,.239,lintel,CAND)
    }
  }
  // Shared mullions run continuously from the waist to the small
  // intermediate pinnacles. There is no second row of arches behind.
  for(let i=0;i<=n;i++){
    const left=notes[Math.max(0,i-1)],right=notes[Math.min(i,n-1)]
    const x=c+step*(i-n/2)
    const top=Math.max(left.top,right.top)-(side?.476:.575)
    const end=top-(side?1.856:2.181)
    b.box(x,(foot+end)/2,-.074,.192,end-foot,.421,marble,CAND)
    if(!b.level)continue
    b.box(x,(foot+end)/2,.138,.087,end-foot,.117,trim,CAND)
    if(!side)continue
    intermediate(b,x,end,top+.503)
    if(i>0&&i<n){
      const lower=left.top<right.top?left:right
      const y=lower.top+.342
      b.rod([x,y,-.082],[lower.x,y,-.082],.014,0xc3b9ad,5,.014,METAL)
    }
    if(b.level===2){
      b.pin(x,foot,-.291,end-foot,.044,.045,lintel,5)
      for(const s of sides)b.pin(x+s*.123,foot,.071,end-foot,.047,.048,marble,6)
    }
  }
}

function run(b,course,index){
  const {x,y,n,step,side,offset}=course
  const top=side?1.963:2.034,w=step*n
  const projection=side?.166:.299
  const bottom=side?sideBase:screenBase
  b.box(x,(bottom+y+.084)*.5,-.286,w,y+.084-bottom,.661,lintel)
  // W74 and Wwheel both show the carving projecting almost as far as
  // its brackets. The sightline under this lower lip is very oblique.
  b.box(x,y+.48,.068+projection/2,w,.96,.419+projection,marble,CAND)
  b.box(x,y+.98,.073+projection/2,w,.262,.433+projection,marble,CAND)
  b.box(x,y+top-.067,.194+projection,w,.134,.304,marble,CARVE)
  if(b.level){
    b.box(x,y+top-.027,.226+projection,w,.052,.351,trim,CAND)
    b.box(x,y+top-.087,.205+projection,w,.049,.318,lintel,CAND)
    b.box(x,y-.006,.261+projection/2,w,.057,.349+projection,marble,CAND)
    b.box(x,y-.505,.043,w,.043,.095,marble,CARVE)
    b.box(x,y+.838,.149+projection,w,.053,.301,lintel,CAND)
  }
  for(let j=0;j<n;j++){
    const cx=x+(j-(n-1)*.5)*step
    b.at(cx,y,projection,0,t=>{
      if(t.level){
        scroll(t,step,atlas.leaves[index])
        const turn=j===0?1:j===n-1?-1:0
        // End flowers turn back into the pier, leaving a partial fan.
        // The outer leaf at the north end returns towards the side
        // moulding immediately behind the Wwheel leaf. Do not project
        // a second crown through that opening in front of the stair.
        const shift=side<0&&j===0?.021:turn*(side?.177:.413)
        t.at(shift,0,0,0,v=>palm(v,!side))
        t.at(0,0,-projection,0,v=>frieze(v,atlas.frieze[index],step))
      }else t.pin(0,.842,.283,1.088,.149,.172,marble,5)
      if(j===n-1)return
      const q=step/2
      t.box(q,1.011,.153,.181,top-.037,.429,marble,CAND)
      if(t.level){
        t.box(q,1.027,.37,.109,top-.085,.089,trim,CAND)
        for(const s of sides){
          t.box(q+s*.111,1.148,.176,.069,top-.473,.282,lintel,CAND)
          if(t.level===2)t.pin(q+s*.079,.144,.359,top-.168,.027,.026,trim,4)
        }
      }
      t.at(q,0,-projection,0,v=>corbel(v,offset+j))
    })
  }
  upper(b,course)
}

export function westArcades(b){
  cornices.forEach((course,index)=>run(b,course,index))
}

