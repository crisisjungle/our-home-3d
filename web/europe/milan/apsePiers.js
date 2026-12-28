// The four piers outside V19, V20 and V21, from UN_VOL_58553, the local
// photographic resection and VFD's catalogue. See scripts/europe/apsePiers.
// Plan coordinates [north, east] originate at the axial window. Positive
// along the tangent is always to the viewer's right. No reflected models.
import {ShapeUtils,Vector2} from 'three'
import {arch,oval,curve,CAND,STONE,WEATHER,marble,trim,lintel,shade,dark} from './stone.js'
import survey from './apsePiers.json' with {type:'json'}
const origin=150.249594,TILE=31,pi=Math.PI
const plan=survey.dbt.map(([e,s])=>[-s,e-origin])
const stone=0xd9cec2,edge=0xc2b5a7,inset=0xb1a08f
const add=([x,y],[u,v],k=1)=>[x+k*u,y+k*v]
const diff=([x,y],[u,v])=>[x-u,y-v]
const length=v=>Math.hypot(...v)
const unit=v=>v.map(x=>x/length(v))
const between=(p,q,t)=>add(p,diff(q,p),t)
const normal=([x,y])=>[-y,x]
const v3=([x,d],y)=>[origin+d,y,-x]
const offset=(p,n,w)=>add(p,n,w)
const surface=(b,p,n,draw)=>b.at(origin+p[1],0,-p[0],Math.atan2(n[1],-n[0]),draw)
const stations=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
const clamp=x=>Math.min(1,Math.max(0,x))

// Corners from the surveyed base and returns to the three window walls.
// The shaft steps in at its splayed plinth. Its right/left stop lines are
// separate in the two 2018 oblique cameras, not an extrusion of the plinth.
function layout(side,inner){
  const north=side>0
  const first=inner?(north?6:11):(north?0:16)
  const k=inner?5:6
  const ground=plan.slice(first,first+k).reverse()
  let upper
  if(inner){
    const a=north?7.307:7.364,b=north?9.008:9.059
    upper=[[a,1.035],[a,1.922],[b,1.922],
      [north?10.211:10.273,north?.739:.702],[north?9.621:9.671,north?.138:.103]]
  }else{
    // A flatter projecting bay and the extended return onto the sacristy.
    // Its last break is present both in the DBT polygon and in Chor 1.
    const x=north?0:-.112
    upper=[[19.85,-10.37+x],[20.441,-9.751+x],[21.70,-11.004+x],
      [21.701,-11.902+x],[21.705,-13.90+x],[20.71,-13.91+x]]
  }
  upper=upper.map(([x,z])=>[side*x,z])
  if(!north)upper.reverse()
  const panelCount=inner?4:3
  const run=inner||north?0:2
  const panels=Array.from({length:panelCount},(_,i)=>{
    const l=upper[i+run],r=upper[i+run+1],axis=diff(r,l)
    const n=normal(unit(axis))
    return {l,r,n,c:between(l,r,.5),width:length(axis)}
  })
  const firstId=inner?(north?3:7):(north?0:11)
  const upperId=inner?(north?16:19):(north?14:22)
  return {inner,side,ground,upper,panels,run,firstId,upperId}
}

function chain(points){
  const segments=points.slice(1).map((v,i)=>normal(unit(diff(v,points[i]))))
  return points.map((p,i)=>{
    const a=segments[Math.max(i-1,0)],b=segments[Math.min(i,segments.length-1)]
    const n=unit(add(a,b)),f=1/Math.max(.52,n[0]*a[0]+n[1]*a[1])
    return {p,n,out:t=>offset(p,n,f*t)}
  })
}
function cap(b,row,y,c,reverse=false){
  const outer=row.map(([x,z])=>new Vector2(x,z))
  for(const [i,j,k] of ShapeUtils.triangulateShape(outer,[])){
    b.face(v3(row[i],y),v3(row[reverse?j:k],y),v3(row[reverse?k:j],y),null,c)
  }
}
function strip(b,lo,y,hi,t,col,s=STONE){
  for(let i=1;i<lo.length;i++)b.face(v3(lo[i-1],y),v3(lo[i],y),v3(hi[i],t),v3(hi[i-1],t),col,s)
}
function masonry(b,q){
  const {ground,upper}=q
  const bottom=chain(ground),top=chain(upper)
  const levels=b.level===0?
    [[-.98,0],[4.61,0],[5.07,0,marble,1],[32.11,0,stone,1]]:
    [[-1.12,.01],[.18,.01],[.24,.04,trim],[.37,.04,lintel],[.55,-.015,marble],
      [.87,-.015],[.965,.043,trim],[1.088,.052,marble],[1.147,.126,trim],
      [1.261,.126,stone],[1.316,.059,shade],[1.42,.035,trim],[1.505,-.013,lintel],
      [4.347,-.013,stone],[4.425,.008,lintel],[4.504,.071,marble],[4.578,.093,trim],
      [4.642,.087,lintel],[4.686,.046,marble],[4.884,.107,marble,1],
      [4.931,.051,lintel,1],[5.096,0,marble,1],
      [29.867,0,stone,1],[30.093,-.027,lintel,1],[31.978,-.027,stone,1],
      [32.057,.072,trim,1],[32.148,.078,marble,1]]
  let last,low
  const returns=[]
  for(const [y,d,col=marble,up=0] of levels){
    const line=(up?top:bottom).map(({out})=>out(d))
    if(last)strip(b,last,low,line,y,col)
    last=line;low=y
    returns.push({line,y,col,up})
  }
  cap(b,last,low,lintel)
  if(q.inner)join(b,q,true,returns)
  join(b,q,false,returns)
  if(!b.level)return
  // Corbel table: the tiny pierced brackets below the continuous string
  // are scalloped even on the short return, unlike the plain nave wall.
  for(let j=1;j<ground.length;j++){
    const a=ground[j-1],p=ground[j],l=length(diff(p,a))
    const n=normal(unit(diff(p,a)))
    const bays=Math.max(1,Math.round(l/.796)),w=l/bays
    surface(b,between(a,p,.5),n,t=>{
      for(let i=0;i<bays;i++)t.repeat('东端台基花托',(i+.5-bays/2)*w,4.372,.018,0,g=>{
        g.band(arch(0,-.174,.765,.164,4),.015,.033,.117,lintel)
        g.shaft(.39,-.435,.042,[[0,0],[.092,.058],[.175,.121],[.209,.104],[.276,.064],[.354,.117]],6,stone)
        if(g.level===2){
          for(const s of [-1,1])g.rod([.39+s*.072,-.22,.109],[.39+s*.057,-.32,.162],.042,marble,5,.023)
        }
      },w/.78,1,1)
    })
  }
}
function uv([u,v,w,h],x,y){return [u+clamp(x)*w,v+clamp(y)*h]}
function fixZero(b,start){
  for(let k=start;k<b.n.length;k+=3)if(!(b.n[k]||b.n[k+1]||b.n[k+2]))b.n[k+1]=127
}
function skin(b,grid,chart,coords,c=0xffffff){
  let start=b.uv.length
  b.skin(grid,c,TILE,false)
  fixZero(b,start)
  for(let i=0;i<grid.length;i++)for(let j=0;j<grid[i].length;j++){
    const pair=uv(chart,...coords(i,j))
    b.uv[start]=pair[0];b.uv[start+1]=pair[1];start+=3
  }
}
// Profile stations are 1/16 of the photographed height. A closed stone
// volume follows each profile; the relief modulates only the forward half.
// At the ankles two separate volumes preserve the visible light between legs.
// Five close photographs resolve individual limbs. Each component gets
// its own closed section and projection, with the same placement for the
// source view and every oblique view. The unseen half remains unpainted.
function closeStudy(b,id,base,depth,parts){
  const [chart,H,W,T,,,reliefMap]=survey.plates[id]
  const all=parts.flat()
  const lo=Math.min(...all.map(p=>p[0])),hi=Math.max(...all.map(p=>p[0]))
  const left=Math.min(...all.map(p=>p[1])),right=Math.max(...all.map(p=>p[2]))
  const sx=W*.01/(right-left),sy=H*.01/(hi-lo)
  const feet=parts.filter(a=>a.at(-1)[0]>hi-20).map(a=>a.at(-1))
  const x0=feet.reduce((u,p)=>u+(p[1]+p[2])/2,0)/feet.length
  const sides=b.level===2?12:8
  const steps=b.level===2?2:1
  const minimum=Math.min(...all.map(p=>p[3]-p[4]))
  const maximum=Math.max(...all.map(p=>p[3]+p[4]))
  const sz=.01*T/(maximum-minimum)
  const z0=.5*(minimum+maximum)
  const highpass=(u,v)=>{
    const x=20*clamp(u),y=32*clamp(v)
    const ix=Math.min(19,Math.floor(x)),iy=Math.min(31,Math.floor(y))
    const row=k=>reliefMap[k*21+ix]*(1-(x-ix))+reliefMap[k*21+ix+1]*(x-ix)
    return (row(iy)*(1-(y-iy))+row(iy+1)*(y-iy))*.00047
  }
  for(const part of parts){
    const front=[],back=[],st=[]
    for(let k=steps*(part.length-1);k>=0;k--){
      const a=Math.floor(k/steps),f=k/steps-a
      const [y,l,r,d,rad]=part[a].map((v,j)=>{
        const q=part[Math.min(a+1,part.length-1)][j]
        if(!f||!j)return v+(q-v)*f
        // A bounded quadratic interpolation rounds the elbow and chin
        // without moving the outline off the recorded contour.
        const u=part[Math.max(0,a-1)][j],w=part[Math.min(part.length-1,a+2)][j]
        return Math.min(Math.max(q,v),Math.max(Math.min(q,v),.5625*(q+v)-.0625*(u+w)))
      })
      const shape=(angle,paint)=>{
        const x=(l+r)*.5+(r-l)*.5*Math.cos(angle)
        const u=x/400,t=y/800
        if(paint)st.push([u,t])
        const bump=paint?highpass(u,t):0
        return [(x-x0)*sx,base+(hi-y)*sy,depth+sz*(d-z0)+(sz*rad+bump)*Math.sin(angle)]
      }
      front.push(stations(sides,t=>shape(pi*t,true)))
      back.push(stations(sides/2,t=>shape(pi*(1+t),false)))
    }
    skin(b,front,chart,(i,j)=>st[i*(sides+1)+j])
    const a=b.n.length
    b.skin(back,stone,CAND,false);fixZero(b,a)
    for(const side of [0,-1]){
      const ring=front.at(side).concat(back.at(side).slice(1,-1))
      const r=ring[0],l=ring[sides],c=[(l[0]+r[0])/2,l[1],l[2]]
      for(let i=0;i<ring.length;i++){
        const point=ring[i],next=ring[(i+1)%ring.length]
        b.face(c,side?next:point,side?point:next,null,stone,CAND)
      }
    }
  }
}

function statue(b,id,base,depth){
  const fine=survey.profiles[id]
  if(fine&&b.level)return closeStudy(b,id,base,depth,fine)
  const [chart,H,W,T,edges,gaps,relief]=survey.plates[id]
  const ht=H/100,thick=T/100
  const minX=Math.min(...edges.map(e=>e[0])),maxX=Math.max(...edges.map(e=>e[1]))
  const scale=W/(100*(maxX-minX)),mid=edges[16].reduce((x,y)=>x+y)/2
  const bands=b.level===2?2:1,segments=b.level===2?12:6
  const gap=new Map(gaps.map(([i,l,r])=>[i,[l,r]]))
  const start=gaps.length?gaps[0][0]:16,end=gaps.length?gaps[gaps.length-1][0]:16
  const part=(a,z,side)=>{
    const front=[],back=[],st=[]
    for(let k=bands*z;k>=a*bands;k--){
      const v=k/bands,i=Math.floor(v),j=Math.min(16,i+1),f=v-i
      const edge=h=>{
        let [l,r]=edges[h]
        if(side){
          const light=gap.get(h)||[(l+r)/2,(l+r)/2]
          if(side<0)r=light[0];else l=light[1]
        }
        return [l,r]
      }
      const [l,r]=between(edge(i),edge(j),f)
      const y=base+ht*(1-v/16)
      const radius=Math.max(.018,.5*scale*(r-l))
      const c=((r+l)*.5-mid)*scale
      // Face and knees remain proud of the drapery. The adjustment stays
      // below 11% of measured depth; it cannot move the silhouette.
      const ry=Math.min(.5*thick,Math.max(.047,radius*(v<3?1.09:.885)))
      const lean=thick*(.09*Math.exp(-((v-1.41)**2)/2)+.036*Math.exp(-((v-12.1)**2)/2))
      const make=(angle,paint)=>{
        const x=Math.cos(angle),t=Math.sin(angle),u=(l+(r-l)*(.5+x*.5))/24
        if(paint)st.push([u,v/16])
        const e=paint?relief[Math.round(v*2)*21+Math.round(20*u)]*.000523:0
        return [c+x*radius,y,depth+lean+(ry+e)*t]
      }
      front.push(stations(segments,s=>make(pi*s,true)))
      back.push(stations(segments/2,s=>make(pi*(1+s),false)))
    }
    skin(b,front,chart,(i,j)=>st[i*(segments+1)+j])
    const pre=b.n.length
    b.skin(back,stone,CAND,false);fixZero(b,pre)
    // Cap each shoulder, opening and sole inside the contour.
    const seal=(index,down)=>{
      const ring=front.at(index).concat(back.at(index).slice(1,-1))
      const c=[(ring[0][0]+ring[segments][0])*.5,ring[0][1],(ring[0][2]+ring[segments][2])*.5]
      for(let i=0;i<ring.length;i++){
        const p=ring[i],q=ring[(i+1)%ring.length]
        b.face(c,down?p:q,down?q:p,null,lintel,CAND)
      }
    }
    seal(0,true);seal(-1,false)
  }
  if(!b.level){
    const r=W*.0034
    b.shaft(0,base,depth,[[0,r*.72],[ht*.61,r],[ht*.831,r*.78],[ht*.895,r*.46],[ht*.972,r*.41],[ht,r*.15]],5,stone)
    return
  }
  part(0,start,0)
  if(gaps.length){
    for(const side of [-1,1])part(start,end,side)
    if(end<16)part(end,16,0)
  }
}

// A clockwise half-octagon on the exposed return. Real photographs over
// processional shields, leaf cups and mask heads stay within that section.
function relief(b,id,sections,center=.02,facets=6){
  const [chart]=survey.plates[id]
  const lo=sections[0][0],hi=sections.at(-1)[0]
  const rows=sections.map(([h,r,d=r,z=0])=>stations(facets,t=>{
    const a=pi*t
    return [r*Math.cos(a),h,center+z+d*Math.sin(a)]
  }))
  skin(b,rows,chart,(i,j)=>[.5+.5*Math.cos(pi*j/facets),1-(sections[i][0]-lo)/(hi-lo)])
}
function bracket(b,id){
  const motif=({4:28,5:29,8:30,9:31})[id]
  const oct=pi/8
  b.shaft(0,0,.205,[[-.992,0],[-.937,.073,shade],[-.88,.127,stone],
    [-.822,.096,trim],[-.741,.116,lintel],[-.71,.16,marble],
    [-.662,.126,shade],[-.57,.172,stone],[-.428,.23,lintel],
    [-.361,.287,stone],[-.288,.299,trim],[-.238,.321,marble],[-.183,.301,shade],
    [-.138,.317,trim],[-.11,.298,stone],[-.053,.296,lintel],[0,.278,marble],[0,0,marble]],8,stone,oct)
  if(!b.level)return
  // Portrait and mask brackets are never substituted for one another.
  if(motif!=null){
    if(motif===29){
      relief(b,motif,[[-.319,.31,.32],[-.27,.316,.316],[-.19,.302,.309],[-.137,.309,.32],[-.055,.303,.304]],.232)
    }else{
      relief(b,motif,[[-.959,.051,.06],[-.84,.13,.13],[-.704,.124,.157],
        [-.587,.192,.222],[-.491,.276,.29],[-.382,.321,.333],
        [-.274,.314,.331],[-.213,.309,.317],[-.13,.299,.316],[-.04,.29,.294]],.222,8)
    }
  }
  const broad=id===12||id===5
  for(let j=-2;j<=2;j++){
    b.at(0,0,.203,j*.58,q=>{
      q.rod([0,-.608,.129],[0,-.421,broad?.248:.317],.063,stone,6,.096)
      q.rod([0,-.421,broad?.248:.317],[0,-.329,.273],.096,marble,6,.055)
      if(q.level===2){
        q.rod([0,-.527,.203],[0,-.406,.319],.023,trim,4,.045)
        q.rod([0,-.406,.319],[0,-.351,.305],.044,trim,4,.02)
      }
    })
  }
}

function moulding(b,y,z,r,h){
  b.shaft(0,y,z,[[0,r*.77],[.22*h,r,trim],[.45*h,r*.9,lintel],[.69*h,r,marble],[h,r*.79,shade]],8,stone,pi/8)
}

function crock(b,s){
  // Curls descend from the pendants, not upward as on the roof pinnacles.
  b.rod([0,.042,.008],[0,-.036,.049],.017*s,stone,4,.038*s)
  b.rod([0,-.036,.049],[0,-.052,.019],.038*s,trim,4,.019*s)
}
function canopy(b,corner,inner){
  const d=corner?.085:.227, r=corner?.281:.297
  const n=8
  const details=b.level===2
  // Upper cup, two dark undercuts, narrow crocketed collar, then the
  // long downward-pointing pendants above the lower statues.
  b.shaft(0,0,d,[[0,0],[0,r*.733,inset],[.096,r*.836,lintel],[1.226,r*.762,stone],
    [1.381,r*.671,shade],[1.483,r*.838,marble],[1.608,r*.657,shade],[2.398,r*.598,stone],
    [2.54,r*.856,trim],[2.72,r*.776,lintel],[2.77,r*.613,shade],[2.983,r*.811,marble],[3.025,0]],n,stone,pi/n)
  if(!b.level)return
  for(const [y,k,h] of [[1.248,.87,.121],[1.52,.93,.153],[2.467,.94,.217],[2.831,1,.128]])moulding(b,y,d,k*r,h)
  if(!corner){
    relief(b,inner?24:26,[[.024,.25,.268],[.142,.268,.281],[1.152,.234,.249],[1.339,.281,.279],
      [1.489,.262,.269],[1.592,.278,.277],[1.723,.199,.205],[2.321,.211,.221],
      [2.522,.267,.283],[2.695,.26,.27],[2.787,.205,.23],[2.927,.286,.285]],d,8)
  }
  for(let j=-2;j<=2;j++){
    b.at(0,0,d,j*pi/4,q=>{
      if(corner){
        q.band([[-.114,.065],[0,1.392],[.114,.065]],.235,.028,.082,marble)
        if(details){
          q.band(arch(0,.068,.194,.108,4),.261,.013,.077,trim)
          q.polygon([[-.107,.076],[0,1.318],[.107,.076]],.224,.023,stone,CAND)
          const coords=[[-.085,.136],[.085,.136],[.002,1.287]].map(([x,y])=>uv(survey.plates[inner?25:27][0],.5+x*1.4,1-y/3))
          q.face([-.085,.136,.249],[.085,.136,.249],[.002,1.287,.249],null,0xffffff,TILE,coords)
        }
      }else{
        q.pin(0,-.073,.238,1.356,.034,.024,marble,5)
        q.pin(0,-.098,.24,.104,.022,.054,trim,5)
      }
      q.pin(0,1.518,.181,1.005,.043,.027,stone,5)
      if(!details)return
      for(const h of [.167,.326,.507,.692,.882,1.072,1.251,1.822,2.092,2.37,2.562,2.867]){
        if(corner&&h<1.11&&j%2===0)continue
        q.at(corner&&h<1.3?.116*(1-h/1.4):0,h,h<1.36?.246:h<2.51?.2:.258,0,g=>crock(g,h>2.4?1.482:1.06))
      }
    })
  }
}
// The mouth of each drain is open. The projection and fall, section,
// lateral offset of the supported block and terminal silhouette vary.
const outlets=[
  [1.43,.016,.134,-.077,'round'],
  [1.56,-.008,.163,-.123,'claws'],
  [1.56,-.061,.148,.122,'beak'],
  [1.64,-.128,.178,-.139,'beast'],
  [1.42,-.137,.156,-.145,'wings'],
  [1.53,-.009,.154,.115,'folds'],
  [1.51,-.052,.164,.133,'beast'],
  [1.38,-.116,.151,.064,'round'],
  [1.227,-.041,.146,.139,'round'],
  [1.282,-.032,.143,-.152,'round']
]
function outlet(b,id){
  const [l,dy,r,dx,kind]=outlets[id-14]
  const y0=27.808+survey.plates[id][1]*.01
  // The pair over the outer southern face run almost parallel. At the
  // northern face their azimuths diverge. See camera 50 vs 47.
  const angle=[.098,-.124,0,0,0,0,0,0,.32,-.332][id-14]
  b.at(dx,0,0,angle,q=>{
    const n=q.level===2?12:7
    const mouth=kind==='wings'||kind==='beak'||kind==='folds'
    const ordinate=t=>y0+dy*t-(id===16?.096*Math.sin(t*pi):0)
    const at=(t,x,k)=>[x,ordinate(t)+k,l*t]
    const ring=(z,w,h=w,fall=0)=>stations(n,t=>{
      const a=t*2*pi
      return at(z,r*w*Math.cos(a),-r*h*Math.sin(a)+fall)
    }).slice(0,n)
    let form
    if(id===16) form=[[0,1.271],[.147,1.147,1.204],[.301,1.019,1.137],
      [.51,.851,1.061],[.622,.676,.872],[.77,.694,.727],[.84,.817,.728],[.91,.902,.692],[.985,.713,.53]]
    else if(id===17) form=[[0,1.412],[.172,1.231],[.341,1.141],[.535,1.151,1.311,.024],
      [.651,1.331,1.231,.065],[.768,1.234,1.124,.097],[.811,1.087,1.02,.071],[.882,.921,.873],[.985,.774,.746]]
    else if(id===18)form=[[0,1.432],[.25,1.311],[.421,1.037],[.619,1.011],[.787,.809],[.866,.833],[.936,.756],[.985,.683,.427]]
    else form=[[0,1.374],[.154,1.331],[.314,1.12],[.522,1.007],[.666,.846],[.742,1.057],[.805,1.188],[.878,1.097],[.958,.942],[.985,.914,mouth?.691:.901]]
    q.skin(form.map(v=>ring(...v)),stone,CAND)
    if(!q.level)return
    const [t,w,h=w]=form.at(-1)
    q.skin([ring(t,w,h),ring(1,w*1.085,h*1.11),ring(1.012,w*1.001,h),ring(1.012,.596*w,.672*h),ring(.967,.562*w,.642*h)],trim,CAND)
    q.skin([ring(.967,.562*w,.642*h),ring(.829,.41*w,.412*h),ring(.815,.016)],0x493c32,WEATHER)
    for(const s of [-1,1]){
      const jaw=(x,y,t)=>at(t,s*r*x,y)
      const band=(path,radii,c=stone)=>q.sweep(path.map(p=>jaw(...p)),radii,c,CAND,q.level===2?6:4,q.level===2?2:1)
      if(id===14||id===15){
        band([[.84,-.056,.069],[.828,-.094,.296],[.691,-.077,.481],[.636,-.096,.714]],[.067,.083,.057,.031])
        band([[.66,.09,.294],[1.124,.123,.466],[.826,.077,.686],[.832,.114,.786]],[.085,.064,.058,.039],trim)
        if(s>0)q.skin([ring(.698,1.107),ring(.731,1.177),ring(.753,1.103)],marble,CAND)
      }else if(id===16){
        // Three raised folds on the open edge of the hanging stone fabric.
        for(let j=0;j<3;j++){
          const h=.062*j-.091
          band([[1.18,h,.03],[1.053,h-.017,.201],[.89,h-.023,.426],[.771,h-.006,.647],[.612,h+.021,.823]],[.048,.039,.042,.035,.021],j===2?trim:marble)
        }
      }else if(id===17){
        band([[1.006,-.015,.285],[1.259,.134,.525],[1.117,.181,.657],[1.033,.079,.733],[.965,.028,.812]],[.059,.097,.098,.077,.058],marble)
        band([[1.02,.036,.355],[1.198,-.052,.481],[1.071,-.103,.598],[.804,-.131,.642]],[.105,.109,.079,.051])
        q.rod(jaw(.906,.132,.733),jaw(1.371,.25,.693),.083,stone,6,.019)
      }else if(id===18){
        // The wing and ridged neck are visible together on Chor 5.
        const line=[[.199,.153,.76],[.307,.312,1.09],[.551,.392,1.281],[.733,.397,1.408],[.769,.351,1.426],[.691,.239,1.361],[.725,.162,1.228],[.669,.103,.971],[.297,.033,.817]]
        const wing=line.map(([t,h,w])=>jaw(w,h,t)),c=jaw(1.071,.218,.451)
        for(let k=0;k<wing.length;k++){
          const l=wing[k],m=wing[(k+1)%wing.length]
          q.face(c,l,m,null,marble,CAND);q.face(c,m,l,null,stone,CAND)
          if(k<7)q.rod(l,m,.02,trim,4)
        }
        for(const [t,h,w]of line.slice(2,7))q.rod(jaw(.806,.12,.243),jaw(w,h,t),.027,stone,5,.017)
        for(let j=0;j<5;j++){
          const t=.343+.079*j
          band([[.986,.052,t],[1.097,-.025,t+.059],[.833,-.111,t-.001]],[.036,.049,.032],marble)
        }
        band([[.544,-.062,.793],[.743,-.13,.87],[.364,-.191,1.019]],[.075,.068,.017],stone)
      }else if(id===19){
        band([[.931,.141,.125],[.938,.082,.322],[1.162,.025,.481],[.664,-.042,.602]],[.037,.061,.067,.027])
        band([[.756,.123,.174],[1.073,.092,.392],[.886,.038,.527]],[.032,.042,.017],trim)
      }else if(id===20){
        band([[.914,.047,.363],[1.162,.106,.568],[1.147,.12,.687],[.926,.053,.803]],[.049,.092,.079,.042])
        band([[.831,.027,.663],[.922,.069,.795],[.596,.064,.958],[.217,.033,1.043]],[.062,.082,.053,.028],trim)
      }else if(id===22||id===23){
        band([[.721,-.086,.183],[.88,-.09,.441],[.85,-.086,.759],[.59,-.108,.916]],[.02,.039,.061,.045])
        band([[.881,.086,.699],[1.154,.069,.818],[.926,.021,.96]],[.064,.094,.048])
      }
      if(kind==='claws'){
        for(let j=0;j<3;j++){
          const t=.198+.174*j
          band([[.814,.062,t],[1.19,-.093,t+.081],[.79,-.144,t+.13]],[.057,.068,.038],marble)
        }
      }
      if(mouth||kind==='beast'){
        band([[.51,.079,.716],[.897,.177,.806],[.759,.145,.915]],[.081,.069,.027],trim)
        q.rod(jaw(.94,.048,.834),jaw(1.093,.048,.85),.034,dark,6,.024)
      }
    }
  })
}

function shelf(b,upperBottom){
  const y=upperBottom
  // Corbel terminates in a V, with a deep centre and two sloping returns.
  const outline=[[-.426,y-.042],[-.426,y-.115],[0,y-.322],[.426,y-.115],[.426,y-.042]]
  b.polygon(outline,.117,.35,lintel,CAND)
  for(const [z,c]of [[.281,stone],[.345,trim]]){
    const a=[-.413,y-.022,z],p=[0,y-.032,z+.141],r=[.413,y-.022,z]
    const v=[0,y-.311,z+.133]
    b.face(a,v,p,null,c,CAND);b.face(p,v,r,null,c,CAND)
    b.face([0,y-.068,-.065],a,p,r,c,CAND)
  }
  if(b.level){
    for(const s of [-1,1]){
      b.rod([0,y-.312,.476],[s*.429,y-.112,.337],.037,trim,5)
      b.rod([0,y-.371,.437],[s*.412,y-.171,.296],.032,lintel,5)
      b.rod([0,y-.039,.492],[s*.421,y-.039,.353],.035,marble,5)
    }
  }
}

// A narrow trefoil with three pierced spandrels above the open arcade.
// Its 32.1 m lip is higher than the wide open balustrade over each window.
function topBay(b,blocked){
  const spring=32.614,tip=34.527
  const path=arch(0,spring,.727,.583,b.level===2?7:3)
  if(blocked)b.box(0,32.806,-.178,.862,1.425,.186,shade)
  const edgeLoop=path.concat([[0,tip]])
  const holes=b.level?[[0,33.706,.044],[-.087,33.484,.051],[.087,33.484,.051],[0,33.313,.042]]:[]
  const loops=holes.map(([x,y,r])=>oval(x,y,r,r*1.393,b.level===2?7:4).slice(1))
  const flat=edgeLoop.concat(loops.flat())
  const points=ps=>ps.map(([x,y])=>new Vector2(x,y))
  for(const [a,p,c] of ShapeUtils.triangulateShape(points(edgeLoop),loops.map(points))){
    b.face([...flat[a],.055],[...flat[p],.055],[...flat[c],.055],null,marble)
    b.face([...flat[c],-.132],[...flat[p],-.132],[...flat[a],-.132],null,shade)
  }
  for(const loop of loops)for(let i=0;i<loop.length;i++){
    const p=loop[i],q=loop[(i+1)%loop.length]
    b.face([...p,.055],[...q,.055],[...q,-.132],[...p,-.132],stone,CAND)
  }
  b.band(path,.007,.047,.227,marble)
  for(const s of [-1,1]){
    b.box(s*.427,32.202,-.033,.087,1.077,.237,marble)
    b.band([[s*.417,32.551],[0,tip]],.021,.041,.193,marble)
    if(!b.level)continue
    b.pin(s*.43,30.142,.067,3.012,.044,.04,trim)
    b.band([[s*.409,32.631],[0,tip]],.117,.019,.084,trim)
    b.band(arch(.224*s,32.626,.245,.169,4),.052,.023,.102,marble)
    if(b.level===2){
      b.rod([s*.427,32.873,0],[s*.427,34.631,0],.044,marble,5,.056)
      for(const u of [.27,.48,.69,.855]){
        const x=s*(1-u)*.447
        const y=32.664+u*1.812
        b.rod([x,y,.04],[x+.061*s,y+.081,.094],.024,stone,4,.048)
        b.rod([x+.061*s,y+.081,.094],[x+.038*s,y+.107,.106],.048,trim,4,.018)
      }
    }
  }
  if(!b.level)return
  b.band(arch(0,32.748,.352,.369,4),.059,.024,.112,marble)
  b.box(0,32.075,.05,.857,.068,.231,trim)
  b.box(0,31.998,.019,.857,.078,.168,stone)
  for(const s of [-1,1])b.box(s*.367,31.618,.034,.046,.731,.112,stone)
  b.shaft(0,tip-.141,0,[[0,.037],[.143,.078],[.238,.039],[.334,.147],[.429,.089],[.591,.027]],6,marble)
  // Lower blind ogee, its three carved rosettes and a foliate knop.
  for(const s of [-1,1]){
    const g=curve([.423*s,30.264],[.391*s,30.942],[.193*s,30.695],[0,31.154],5)
    b.band(g,.064,.035,.164,marble)
    if(b.level===2){
      b.band(g.map(([x,y])=>[.876*x,y-.037]),.149,.019,.088,trim)
      b.band(arch(.175*s,30.236,.302,.25,4),.076,.026,.161,stone)
    }
  }
  b.shaft(0,31.102,.119,[[0,.039],[.063,.107],[.129,.065],[.183,.099],[.234,.061],[.372,.15],[.438,.065]],6,marble)
  if(b.level===2){
    b.band(arch(0,30.502,.356,.282,4),.091,.018,.124,trim)
    for(const [x,y]of [[-.153,30.327],[.153,30.327],[0,30.613]]){
      b.band(oval(x,y,.112,.114,9),.092,.02,.124,lintel)
      for(let j=0;j<5;j++){
        const a=j*2*pi/5
        b.rod([x,y,.115],[x+.068*Math.sin(a),y+.068*Math.cos(a),.148],.023,trim,4,.035)
      }
    }
    for(const s of [-1,1])b.rod([0,31.34,.14],[s*.114,31.473,.194],.051,stone,5,.091)
  }
}
function rib(b){
  b.shaft(0,4.821,0,[[0,.277],[.182,.208,stone],[2.276,.208],[2.317,.251,trim],
    [2.366,.302,marble],[2.442,.303,lintel],[2.514,.281,trim],[2.693,.162,marble],
    [7.752,.162,stone],[7.78,.162,marble],[22.357,.152,marble],[22.535,.227,stone],
    [22.799,.196,lintel],[22.824,.168,marble],[24.854,.159,stone],[27.192,.112,marble]],
    8,stone,pi/8,STONE)
  if(!b.level)return
  for(const s of [-1,1]){
    b.pin(s*.182,4.904,.026,7.89,.044,.061,trim)
    b.pin(s*.113,7.361,.116,5.232,.038,.049,marble)
    b.pin(s*.155,15.535,.025,11.866,.041,.041,trim)
    b.pin(s*.192,27.54,.036,3.89,.053,.038,trim)
    if(b.level===2){
      b.pin(s*.211,4.992,.015,7.541,.018,.021,lintel,4)
      b.pin(s*.083,15.501,.162,11.896,.023,.02,marble,5)
    }
  }
}
function plate(b,index,inner,frame){
  const {n,c,width}=frame
  const isCenter=width>1.359
  surface(b,c,n,q=>{
    const y=index===4||index===9?7.527:7.478
    const z=.251
    if(b.level&&survey.courses[index]){
      const chart=survey.courses[index]
      const p=width*.5
      const y0=15.927,y1=27.272
      q.face([-p,y0,.003],[p,y0,.003],[p,y1,.003],[-p,y1,.003],0xffffff,TILE,
        [uv(chart,1,0),uv(chart,1,1),uv(chart,0,1),uv(chart,0,0)])
      for(const s of [-1,1]){
        const x=s*width*.244
        q.pin(x,15.44,.067,14.81,.039,.042,trim,6)
        q.box(x,22.833,.037,.092,14.79,.073,stone)
        if(q.level===2){
          q.pin(x-.069,15.549,.037,13.673,.021,.023,lintel,5)
          q.pin(x+.069,15.549,.037,13.673,.021,.023,lintel,5)
        }
      }
    }
    if(b.level){
      for(const s of [-1,1]){
        const x=s*(width*.5-.138)
        q.box(x,18.675,.042,.061,26.562,.127,lintel)
        q.pin(x,5.095,.099,26.941,.037,.04,trim,5)
        if(isCenter&&b.level===2){
          q.pin(s*.477,4.91,.052,7.762,.033,.044,stone)
          q.pin(s*.451,15.306,.072,15.312,.043,.041,trim)
        }
      }
    }
    if(!b.level)q.pin(0,y-.973,.15,.973,.047,.251,lintel,6)
    else q.at(0,y,0,0,g=>bracket(g,index))
    statue(q,index,y,z)
    q.repeat('后殿·像顶悬龛'+inner,0,12.583,0,0,v=>canopy(v,false,inner))
    const count=isCenter?2:1
    for(let i=0;i<count;i++){
      const w=width/count
      q.repeat('后殿·窄券'+(!isCenter),w*(i+.5-count/2),0,0,0,t=>topBay(t,!isCenter),w/.854,1,1)
    }
  })
}

// The three window modules stop at |u|=6.62. Each return has a short,
// stepped jamb of its own. Terminal points overlap by 31 mm, with a
// separate depth, so the two modules never leave a slit of sky.
function join(b,q,axial,rows){
  const {side,inner,ground,upper}=q
  const left=axial?side>0:inner?side<0:side>0
  const index=left?0:-1
  const sideSign=axial||!inner?side:-side
  const axis=axial?[0,0]:[14.264*side,144.475-origin]
  const along=axial?[1,0]:[Math.sin(.7757),-side*Math.cos(.7757)]
  const out=normal(along)
  const point=(x,z)=>add(add(axis,along,sideSign*x),out,z)
  const d=axial?1.45:1.18
  const order=ps=>left?ps:ps.reverse()
  const base=order([point(6.589,d-.027),point(6.726,d-.022),point(6.794,d-.116),ground.at(index)])
  const jamb=order([point(6.589,d-.027),point(6.694,d-.018),point(6.737,d-.179),upper.at(index)])
  const low=chain(base),high=chain(jamb)
  let prev,y0
  const cross=(a,y,up,delta,col)=>{
    const endpoint=a.at(index)
    const line=(up?high:low).map(({out},i)=>i===(left?3:0)?endpoint:out(delta))
    if(prev)strip(b,prev,y0,line,y,col)
    prev=line;y0=y
  }
  for(const {line,y,col,up} of rows){
    if(y>31.398)break
    const delta=y<4.81?Math.min(.044,Math.max(-.02,length(diff(line.at(index),ground.at(index)))*.4)):.0
    cross(line,y,up,delta,col)
  }
  const u=rows.findLastIndex(r=>r.y<=31.398)
  const lowRow=rows[u],highRow=rows[u+1]
  const tip=y=>lowRow.line.map((p,j)=>between(p,highRow.line[j],(y-lowRow.y)/(highRow.y-lowRow.y)))
  for(const [y,dz] of [[30.433,0],[30.51,.044],[30.573,.036],[30.629,-.009],[31.391,-.009]]){
    if(y>y0)cross(tip(y),y,1,dz,marble)
  }
  surface(b,point(6.645,d-.018),out,t=>{
    t.pin(0,4.874,0,26.524,.051,.043,marble)
    if(t.level===2)t.pin(sideSign*.084,4.925,-.031,25.683,.023,.029,trim,5)
  })
}

function build(b,pier){
  masonry(b,pier)
  const {panels,upperId,firstId,inner}=pier
  for(let i=0;i<panels.length;i++){
    const slot=firstId+i
    plate(b,slot,inner,panels[i])
    if(i+1===panels.length)break
    const n=unit(add(panels[i].n,panels[i+1].n))
    const p=panels[i].r
    surface(b,p,n,q=>{
      q.repeat('后殿·折角束柱',0,0,0,0,rib)
      q.repeat('后殿·尖筒华盖'+inner,0,12.529,.071,0,v=>canopy(v,true,inner))
      const base=27.797
      q.repeat('后殿·折角兽座',0,0,.032,0,v=>shelf(v,base))
      statue(q,upperId+i,base,.287)
      outlet(q,upperId+i)
    })
  }
}

export function apsePiers(b){
  for(const side of [1,-1]){
    for(const inner of [false,true])build(b,layout(side,inner))
  }
}
