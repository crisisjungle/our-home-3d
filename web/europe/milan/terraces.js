import {scale as bayScale} from './north-frame.js'
import {TAU,curve,oval,arch,trim,dark,marble,shade,lintel,ROOF,CAND,WEATHER,SOFFIT,CUSP,CARVE,PANEL,CARTOUCHE,ATTIC_BLOCK,ATTIC_SLOPE} from './stone.js'
import panel from './rail-relief.json' with {type:'json'}
import overdoor from './lintel-relief.json' with {type:'json'}
import {bud} from './carving.js'
import {figure} from './statues.js'
import {canopy} from './canopy.js'
import {northCourses,northSlabs} from './north-roof.js'
import {southCourses,southSlabs,southOverlap} from './south-roof.js'
import {lowerGallery,lowerFigures} from './lower-gallery.js'

import {acanthus,flower} from './foliage.js'
import {relief} from './screen-relief.js'

// Sweep a stepped profile in a vertical plane. Smooth along the curve,
// keep the bead around the opening distinct from the darker soffit.
// The arclength coordinate gives the voussoirs radial joints.
function moulding(b,path,profile,col,surface=CUSP,taper=null){
  const lengths=[0]
  const rings=path.map(([x,y],i)=>{
    const p=path[Math.max(0,i-1)],q=path[Math.min(path.length-1,i+1)]
    if(i)lengths.push(lengths[i-1]+Math.hypot(x-p[0],y-p[1]))
    const dx=q[0]-p[0],dy=q[1]-p[1],d=Math.hypot(dx,dy)||1
    // Both lips run out at the spring of the pendent leaf. A full
    // width offset at the reversal would leave a folded rectangular end.
    let t=1
    if(taper)for(const [u,v] of taper)t=Math.min(t,Math.hypot(x-u,y-v)/.447)
    const run=.042+.958*t*t*(3-2*t)
    return profile.map(([h,z])=>[x-dy*h*run/d,y+dx*h*run/d,z])
  })
  const first=b.uv.length
  b.skin(rings,col,surface,false)
  if(surface!==CUSP)return
  for(let i=0;i<path.length;i++)for(let j=0;j<profile.length;j++){
    const k=first+3*(i*profile.length+j)
    b.uv[k]=lengths[i]/.567+.29
    b.uv[k+1]=(profile[j][1]+profile[j][0])/.73
  }
}

const thorn=[.452,.444]
// Cusp outline rectified from Bruno Sudret's photograph of the flying
// buttress. A second set of measurements, on Daniel Case's G54 gallery,
// places the darker return and the cap around the hanging leaf.
function archWeb(b,L,y0,y1,clearance,d,intrados=null,leaf=false,extrados=null,vault=null,northCove=false){
  const n=b.level===2?14:6
  const point=([x,y])=>[x*L,y0+x*(y1-y0)+y*(intrados?clearance(x):clearance)]
  const low=intrados?intrados(n):curve([.02,0],[.021,.302],[.076,.52],[.156,.484],n)
    .concat(curve([.156,.484],[.102,.675],[.304,.754],thorn,n).slice(1),
      curve(thorn,[.305,.728],[.498,.941],[.704,.683],n+2).slice(1),
      curve([.704,.683],[.737,.859],[.928,.757],[.985,.687],n).slice(1),[[.985,0]])
  const line=low.map(point)
  const edge=intrados?1.008:1.055
  const outer=[point([0,0]),point([0,edge]),point([1,edge]),point([1,0])]
  if(vault)vault(b,point,n,outer)
  else b.polygon([...outer,...line.slice().reverse()],0,d,northCove?0x9c8770:lintel,WEATHER)
  if(northCove){
    const z=d/2, cusps=[line[n],line[2*n],line[3*n]]
    const edge=[[-.004,-z],[-.024,-z*.62],[-.018,0],[-.024,z*.62],[-.004,z]]
    moulding(b,line,edge,0x736352,CUSP,cusps)
    for(const sign of [-1,1]){
      const wall=path=>path.map(([h,w])=>[h,sign*(z+w)])
      moulding(b,line,wall([[-.006,-.017],[-.018,.001],[-.018,.014],[-.003,.022],
        [.016,.017],[.023,-.003]]),trim,CUSP,cusps)
      moulding(b,line,wall([[.023,-.005],[.041,.022],[.134,.043],[.173,.013],
        [.186,.003],[.194,.002],[.201,.023],[.215,.027],[.231,-.004]]),marble,CARVE,cusps)
      const rim=extrados().map(point)
      moulding(b,rim,wall([[-.024,-.008],[-.008,.02],[.027,.033],[.04,.059],
        [.056,.059],[.064,.034],[.096,.022],[.108,-.003]]),marble,CARVE)
    }
    return
  }
  if(b.level<2&&(!b.level||!extrados)){
    b.band(line,0,.096,d+.111,0x997d68,SOFFIT)
    return
  }
  const outside=(extrados?extrados():curve([.011,.0],[.011,.735],[.35,.981],[.993,.931],22)).map(point)
  const z=d*.5,cusp=extrados?[line[n],line[2*n],line[3*n]]:leaf?[line[2*n]]:null
  if(b.level===1){
    // The south terrace overview sees both lower arches at this level.
    // Keep the junction of the two outer rolls and the three cusp tips
    // on the close model's photo-derived curves, omitting the smaller beads.
    const rim=outside.filter((_,i)=>i===0||i%2===1||i===outside.length-1)
    if(!vault)moulding(b,line,[[-.027,-z],[-.004,0],[-.027,z]],0xc1af9e,CUSP,cusp)
    for(const sign of [-1,1]){
      const curl=pts=>pts.map(([h,e])=>[h,(e+z)*sign])
      if(!vault)moulding(b,line,curl([[-.027,0],[.003,.124],[.071,.008]]),trim,CUSP,cusp)
      if(!vault)moulding(b,line,curl([[.071,.008],[.124,.061],[.207,-.01]]),0xcbb9a6,CUSP,cusp)
      moulding(b,rim,curl([[-.146,-.017],[-.061,.038],[-.023,.045]]),0xb7a593)
      moulding(b,rim,curl([[-.023,.045],[.031,.098],[.113,-.004]]),marble)
    }
    return
  }
  // The soffit is hollowed in two passes. The pale band nearest the
  // aperture turns back into a darker recess on both exposed faces.
  if(!vault)moulding(b,line,[[.001,-z-.045],[-.027,-z],[-.041,-z*.8],[-.024,-z*.53],
    [-.004,0],[-.024,z*.53],[-.041,z*.8],[-.027,z],[.001,z+.045]],extrados?0xc1af9e:0x938173,CUSP,cusp)
  for(const sign of [-1,1]){
    const curl=pts=>pts.map(([h,e])=>[h,(e+z)*sign])
    if(extrados){
      // Fine, pale bevels die out on all three points. The middle leaf
      // retains its full width where the carving joins the soffit.
      if(!vault)moulding(b,line,curl([[-.039,-.027],[-.053,.045],[-.021,.093],
        [.003,.124],[.034,.114],[.057,.028],[.071,.008]]),trim,CUSP,cusp)
      if(!vault)moulding(b,line,curl([[.054,.025],[.083,.027],[.124,.061],
        [.164,.039],[.207,-.01]]),0xcbb9a6,CUSP,cusp)
      moulding(b,outside,curl([[-.146,-.017],[-.114,.027],[-.061,.038],
        [-.023,.045],[.027,.045],[.054,-.007]]),0xb7a593)
      moulding(b,outside,curl([[-.023,.045],[-.016,.085],[.031,.098],
        [.072,.098],[.093,.051],[.113,-.004]]),marble)
      continue
    }
    moulding(b,line,curl([[-.039,-.029],[-.053,.045],[-.032,.086],[.003,.098],[.029,.089],[.056,.029],[.074,.008]]),0xe4d3be,CUSP,cusp)
    moulding(b,line,curl([[.054,.025],[.083,.027],[.123,.061],[.199,.04],[.25,-.01]]),0x9b8877,CUSP,cusp)
    moulding(b,outside,curl([[-.171,-.023],[-.129,.049],[-.062,.068],[-.03,.045],[.027,.043],[.067,-.007]]),0x78665a)
    moulding(b,outside,curl([[-.023,.045],[.009,.096],[.058,.115],[.091,.087],[.137,-.004]]),0xcab29b)
  }
}
// At intermediate distance the lower double gallery is almost edge-on.
// A closed triangular section keeps the reveal on both faces visible.
function stoneRim(b,path,x,y,width,depth,col){
  const rows=path.map(([a,c])=>{
    const dx=a-x,dy=c-y,t=width/Math.hypot(dx,dy)
    return [[a-t*dx,c-t*dy,-depth],[a-t*dx,c-t*dy,depth],[a+t*dx,c+t*dy,0]]
  })
  for(let i=1;i<rows.length;i++){
    const prev=rows[i-1],next=rows[i]
    for(let k=0;k<3;k++){
      const j=(k+1)%3
      b.face(prev[k],next[k],next[j],prev[j],col,CARVE)
    }
  }
}

// In the filmed terrace screen the four leaves stay vertical even when the
// coping rises: rotating the whole motif with the slope gives a wrong cross.
export function quatrefoil(b,cx,cy,r,depth,high=false,deepRim=false,passage=false){
  const close=b.level>1
  const n=close?12:4,thickness=passage?.056*r:close?.067*r:.083*r
  const a=r*(passage?.35:high?.363:.356),q=r*(passage?.483:high?.512:.483),h=depth*(high?.197:.264)
  const alpha=.75*Math.PI+Math.acos(q/(Math.SQRT2*a))
  const outline=oval(cx,cy,r,r,close?23:10)
  if(close){
    const e=.091*r,k=depth*.413
    moulding(b,outline,[[-e,-k+.016],[-e,-k*.7],[-e,k*.7],[-e*.55,k],[.42*e,k],
      [e,k-.019],[e,-k+.019],[.42*e,-k],[-e*.55,-k],[-e,-k+.016]],lintel,CARVE)
  }else if(deepRim)stoneRim(b,outline,cx,cy,.091*r,depth*.413,lintel)
  else b.band(outline,0,.109*r,0,lintel)
  for(let l=0;l<4;l++){
    const axis=l*TAU/4
    const px=cx+q*Math.cos(axis),py=cy+q*Math.sin(axis)
    const cut=Array.from({length:n+1},(_,k)=>{
      const t=axis+(2*k/n-1)*alpha
      return [px+a*Math.cos(t),py+a*Math.sin(t)]
    })
    if(close){
      const u=thickness
      moulding(b,cut,[[-u,-h],[-u,h],[0,h+.013],[u,h],[u,-h],[0,-h-.013],[-u,-h]],marble,CARVE)
      // The neck at each cardinal point physically joins the ring.
      const pt=radius=>[cx+radius*Math.cos(axis),cy+radius*Math.sin(axis)]
      b.band([pt(.883*r),pt(.95*r)],0,.0364*r,h*1.9,lintel,CARVE)
    }else if(deepRim)stoneRim(b,cut,px,py,thickness,h,marble)
    else b.band(cut,.015,thickness,0,marble)
  }
}
function stoneLace(b,L,y0,y1,units,depth=.36,high=false){
  const angle=Math.atan2(y1-y0,L),c=Math.cos(angle),s=Math.sin(angle)
  const step=Math.hypot(L,y1-y0)/units,r=step*.461
  const pos=(x,y=0)=>[x*c-y*s,y0+x*s+y*c]
  const edge=Math.hypot(L,y1-y0)
  const rail=(h,r,d,color)=>b.band([pos(0,h),pos(edge,h)],0,r,depth+d,color)
  if(!high)rail(0,.104,.115,lintel)
  if(!b.level){
    b.band([pos(0,.33),pos(edge,.33)],0,.273,0,shade)
    return
  }
  if(high){
    // From below, a deep rectangular slab would obscure the four lobes.
    // The lower member recedes to a narrow arris beneath the openings.
    rail(2*r+.137,.062,.011,marble)
    if(b.level===2){
      rail(2*r+.094,.025,.047,0x97826a)
      rail(2*r+.172,.022,.041,trim)
    }
  }else{
    rail(2*r+.084,.077,.024,marble)
    rail(-.196,.066,.112,trim)
  }
  if(!high&&b.level===2){
    rail(2*r+.024,.046,.081,0x9b8773)
    rail(2*r+.146,.028,.096,trim)
    rail(-.111,.041,.133,0x866f5d)
    rail(.048,.048,.143,marble)
  }
  for(let j=high?-1:0;j<units;j++){
    const center=(j+.5)*step
    const [cx,cy]=pos(center,r+(high?.056:.047))
    const [x,y]=pos((j+1)*step+(high?.152:0),2*r+(high?.179:.139))
    if(j>=0)quatrefoil(b,cx,cy,r,depth,high)
    const height=high?(j%2?.658:.592):j%2?.704:.511
    if(b.level===1){
      b.pin(x,y,0,height,.069,.039,trim,4)
      bud(b,x,y+height-.064,0,.092,lintel)
      continue
    }
    const p=pos((j+1)*step,.034),q=pos((j+1)*step,2*r+.09)
    b.band([p,q],0,high?.021:.037,high?.085:.215,lintel)
    // Two open, asymmetric hooks flank the vertical foot. Their upturned
    // ends leave a small cut through to the sky between adjacent stems.
    for(const side of [-1,1]){
      const end=pos((j+1+side*.381)*step+(high?.152:0),2*r+(high?.418:.266))
      const heel=[x+.026*side,y+(high?.532:.275)+side*.095]
      const curveEnd=[end[0]-.082*side,end[1]-.103]
      const curled=curve(heel,[x+.026*side,y+(high?.112:.063)+side*.062],curveEnd,end,6)
      b.band(curled,0,.029,high?.087:.124,marble,CARVE)
      b.sweep([[end[0]-.025*side,end[1]-.054,0],[...end,0],[end[0]-.037*side,end[1]+.028,0]],[.032,.041,.006],trim,CARVE,5,1)
    }
    b.shaft(x,y,0,[[0,.079],[.083,.073],[height-.073,.052],[height,.061]],7,marble,0,CARVE)
    if(high&&j===0)continue
    if(high){
      b.shaft(x,y+height,0,[[-.04,.045],[.011,.078],[.036,.077],[.069,.04],[.072,.004]],8,lintel,0,CARVE)
      for(let i=0;i<8;i++){
        const a=TAU*i/8
        const petal=(h,d)=>[x+d*Math.cos(a),y+height+h,d*Math.sin(a)]
        b.sweep([petal(-.043,.033),petal(.011,.071),petal(.056,.058),petal(.067,.019)],[.012,.021,.022,.009],marble,CARVE,5,1)
      }
    }else flower(b,x,y+height,0,j%2?.105:.093,angle)
  }
}

// Josef Moser's stair views a/b show the ends of the straight upper flights.
// Both spring from the lintel over the through-passage, with a solid pier
// and projecting canopy above the door. The two leaves drop inside the
// arched openings further up the slope. These measurements do not extend
// to the oblique flights of the choir or to the lower open walkway.
const gallery={
  foot:2.387,base:3.147,end:7.409,finish:9.536,cap:7.598,rise:.463,
  left:5.797,right:6.439
}
const peaks=[[.427,.462],[.355,.515]]
function galleryCurve(tip,n){
  return curve([.015,.003],[.015,.42],[.042,.512],[.246,.547],n)
    .concat(curve([.246,.547],[.308,.568],[tip[0]-.003,tip[1]+.112],tip,n).slice(1),
      curve(tip,[tip[0]-.094,.677],[.599,.82],[.681,.705],n).slice(1),
      curve([.681,.705],[.75,.86],[.828,.845],[.984,.855],n).slice(1),[[.984,0]])
}
const supportY=x=>gallery.base+(x-gallery.foot)*(gallery.end-gallery.base)/(gallery.finish-gallery.foot)
const capY=x=>gallery.cap+(x-1.76)*gallery.rise
const spans=[[gallery.foot,gallery.left],[gallery.right,gallery.finish]]

export function galleryFigures(b,side){
  canopy(b,side)
  if(!b.level)return
  for(let i=0;i<2;i++){
    const [a,c]=spans[i],x=a+(c-a)*peaks[i][0]
    const y=supportY(x)+(capY(x)-.334-supportY(x))*peaks[i][1]
    b.repeat('飞扶壁卷叶',x,y,0,0,acanthus,.826,.826,.826)
  }
}
export function upperGallery(b){
  const {foot,base,finish,end,left,right}=gallery
  const hi=b.level===2
  b.polygon([[foot,.456],[foot,base],[finish,end],[finish,1.712]],0,.701,marble,ATTIC_SLOPE)
  b.band([[foot,base],[finish,end]],0,.084,.912,trim)
  // The outermost quatrefoil is followed by a filled-in joint at the
  // pinnacle. The raking cornice continues over that joint.
  const tip=1.76+.309*gallery.rise-.021
  const start=tip-(finish-tip)/16
  b.at(start,0,0,0,v=>stoneLace(v,finish-start,capY(start),capY(finish),17,.153,true))
  const joint=[[.405,capY(.405)],[start+.016,capY(start+.016)]]
  b.polygon([...joint,...joint.slice().reverse().map(([x,y])=>[x-.26,y+.558])],0,.151,marble)
  b.band(joint.map(([x,y])=>[x-.264,y+.571]),0,.064,.168,trim)
  b.band(joint.map(([x,y])=>[x-.249,y+.531]),0,.026,.205,lintel)
  if(!b.level)return
  const detail=[[.57,capY(.57)],[finish,capY(finish)]]
  if(hi){
    const returnEdge=[[-.378,.346],[-.338,.389],[-.289,.391],[-.267,.347],[-.248,.348],
      [-.233,.311],[-.189,.29],[-.144,.224],[-.092,.211],[-.079,.176],[-.049,.126],[.026,.112]]
    const path=[...returnEdge,...returnEdge.slice().reverse().map(([h,z])=>[h,-z])]
    moulding(b,detail,path,marble)
    for(const s of [-1,1])moulding(b,detail,[[-.315,.382*s],[-.311,.406*s],[-.289,.406*s],[-.285,.382*s]],trim)
    b.band(detail,0,.071,.169,lintel,CARVE)
  }else b.band(detail.map(([x,y])=>[x,y-.18]),0,.203,.428,lintel)
  b.at(0,.646,0,0,walkPortal)
  const top=x=>capY(x)-.334
  b.polygon([[.626,3.144],[.626,top(.626)],[foot+.065,top(foot+.065)],[foot+.065,3.144]],0,.746,marble,ATTIC_BLOCK)
  b.box(2.555,1.901,0,.199,2.504,.722,lintel)
  b.box(.912,1.901,0,.308,2.504,.74,lintel)
  for(let i=0;i<2;i++){
    const [a,c]=spans[i]
    const h=t=>top(a+t*(c-a))-supportY(a+t*(c-a))
    b.at(a,0,0,0,v=>archWeb(v,c-a,supportY(a),supportY(c),h,.557,n=>galleryCurve(peaks[i],n),true))
  }
  b.polygon([[left,supportY(left)-.112],[left,top(left)],[right,top(right)],[right,supportY(right)-.112]],0,.714,marble,WEATHER)
  const mid=(right+left)*.5
  if(hi){
    b.pin(mid,supportY(mid)-.244,0,top(mid)-supportY(mid)+.159,.445,.391,lintel,8)
    // The inner face of the front block is a little wider than the
    // openwork behind it. Stop this return at the springing, not inside
    // the opening or in front of the carved lintel.
    b.polygon([[1.07,3.204],[1.07,top(1.07)-.045],[2.367,top(2.367)-.045],[2.367,3.204]],0,.859,marble,ATTIC_BLOCK)
    for(const s of [-1,1]){
      // The short stone webs tie the tabernacle, spirelet and projecting
      // plinth into the same wall. Do not leave the upper rings floating.
      b.box(1.76,4.035,s*.405,.311,.527,.204,lintel,CARVE)
      b.shaft(1.76,5.892,s*.405,[[0,.072],[.031,.099],[.14,.14],[.336,.165],[.541,.165]],8,lintel,Math.PI/8,CARVE)
      b.box(1.76,7.409,s*.36,.09,.143,.482,lintel,CARVE)
      b.pin(2.366,3.19,.39*s,3.07,.051,.048,lintel,5)
      b.rod([1.205,6.65,.351*s],[1.205,6.635,.465*s],.065,0x85663f,12,.059)
      b.rod([1.205,6.632,.458*s],[1.142,6.60,.607*s],.038,0xdeaf65,12,.039)
      b.rod([1.142,6.60,.606*s],[1.137,6.599,.615*s],.033,0x2e2417,12,0)
    }
  }
  // The rectangular face connecting the octagonal pier and the canopy
  // covers the blunt cut at the low end of the raking cornice.
  b.box(.675,5.484,0,.468,5.311,.841,marble)
  b.box(.756,8.833,0,.312,2.527,.76,marble)
  b.pin(.842,.662,0,6.198,.267,.198,marble,8)
  if(hi)for(const s of [-1,1]){
    b.box(.677,6.884,s*.441,.471,.16,.096,lintel)
    b.box(.676,6.965,s*.472,.509,.046,.099,trim)
    b.box(.782,8.129,s*.381,.336,.058,.136,lintel)
    b.box(.776,8.188,s*.419,.376,.066,.128,trim)
    for(const x of [.668,.892])b.pin(x,8.218,s*.367,1.892,.047,.041,marble,5,CARVE)
    b.box(.656,5.452,s*.426,.234,2.467,.03,lintel)
    b.box(.663,5.45,s*.447,.168,2.302,.017,marble)
  }
}
function corbel(b,x,y,z,a){
  // Side-by-side flutes and the small open arches of the canopy are
  // visible above the helmet in the upward pan of clip 352690805.
  b.at(x,y,z,a,v=>{
    const rows=[[0,.085],[.17,.134],[.274,.201],[.374,.292],[.429,.334],[.457,.338],[.479,.312],[.527,.337],[.558,.335],[.559,0]]
    v.shaft(0,0,0,rows,8,lintel,Math.PI/8,CARVE)
    v.shaft(0,2.333,0,[[0,0],[.011,.308],[.079,.319],[.103,.333],[.398,.329],
      [.438,.354],[.479,.369],[.525,.351],[.566,.204],[.634,.19],[.716,.237],[.798,.15]],8,marble,Math.PI/8,CARVE)
    if(v.level<2)return
    for(let i=-2;i<=2;i++){
      const r=i*TAU/8
      const u=.312*Math.sin(r),d=.312*Math.cos(r)
      v.at(u,0,d,r,q=>{
        q.band(arch(0,2.309,.262,.084,6),.027,.029,.078,lintel,CARVE)
        for(let h=-2;h<=2;h++){
          const px=h*.0482
          q.pin(px,2.401,.019,.364,.017,.015,trim,5,CARVE)
          q.band(arch(px,2.697,.045,.054,2),.037,.006,.016,trim,CARVE)
        }
        for(const sign of [-1,1]){
          const t=.112*sign
          q.pin(t,2.314,.033,.446,.031,.024,trim,6,CARVE)
          flower(q,t,2.302,.049,.052,r)
        }
        q.pin(0,.183,-.122,.165,.048,.068,marble,5,CARVE)
        flower(q,0,.328,-.062,.094,r)
      })
    }
    v.pin(0,3.123,0,2.186,.125,.073,marble,8,CARVE)
    // Continuous miniature diamond diaper along the recessed face.
    for(const sign of [-1,1])v.pin(sign*.089,3.115,.076,2.168,.024,.018,trim,6,CARVE)
    for(let j=0;j<14;j++){
      const h=3.215+j*.148
      v.band([[0,h-.075],[-.058,h],[0,h+.075],[.058,h],[0,h-.075]],.112,.013,.034,trim,CARVE)
      v.pin(0,h-.025,.121,.05,.019,.018,lintel,4,CARVE)
    }
    flower(v,0,5.328,0,.148,.2)
    for(let i=0;i<5;i++){
      const t=i*TAU/5
      flower(v,.104*Math.sin(t),5.335,.104*Math.cos(t),.084,t)
    }
  })
}
function section(L,rise){
  const start=.88,finish=L-.383,step=(finish-start)*.5
  const foot=2.981,base=1.241
  const end=rise-.274,edge=3.875
  const sill=u=>base+(end-base)*(u-foot)/(finish-foot)
  const mid=step+start,thickness=.621
  const consoleX=foot+.144,consoleY=.708
  return {start,finish,step,mid,foot,base,end,edge,sill,thickness,consoleX,consoleY}
}
// The figures have a much shorter close-up range than their supports.
// Instance them independently rather than baking four poses into each bay.
export function attendants(b,L,rise,top,bay,north){
  if(!top)return lowerFigures(b,bay,north,quatrefoil)
  const {consoleX:x,consoleY:y}=section(L,rise)
  for(const s of [-1,1])figure(b,x,y+.548,.442*s,1.703,s===1?0:Math.PI,'soldier','hand')
  if(!b.level)return
  const {start,step,mid,sill,end,edge}=section(L,rise)
  for(const [u,base,finish,clearance] of [[start,.22,sill(mid),(.59+end)*.5+edge-sill(mid)],[mid,sill(mid),end,edge]]){
    const xx=u+step*thorn[0],yy=base+(finish-base)*thorn[0]+thorn[1]*clearance
    b.repeat('飞扶壁卷叶',xx,yy,0,0,acanthus)
  }
}
export function flyer(b,L,rise,top,face=0,north=false,near=false){
  if(!top)return lowerGallery(b,archWeb,quatrefoil,face,north,near)
  const hi=b.level===2
  const {start,finish,step,mid,foot,base,end,edge,sill,thickness,consoleX,consoleY}=section(L,rise)
  // The solid rising partition starts on the INNER edge of the gallery.
  // Both visitor walks have an unobstructed path under this first cusp.
  b.polygon([[foot,.301],[foot,base],[finish,end],[finish,1.445]],0,thickness,marble,WEATHER)
  b.band([[foot,base],[finish,end]],0,.097,thickness+.216,trim)
  const curveTop=end+edge,curveBase=.59+edge
  const cap=u=>curveBase+(curveTop-curveBase)*(u-start)/(finish-start)
  if(b.level){
    b.at(start,0,0,0,v=>archWeb(v,step,.22,sill(mid),cap(mid)-sill(mid),thickness*.732))
    b.at(mid,0,0,0,v=>archWeb(v,step,sill(mid),end,edge,thickness*.732))
    b.box(start-.105,curveBase*.5,0,.364,curveBase,thickness,lintel)
    b.box(mid,(sill(mid)+cap(mid))*.5,0,.303,cap(mid)-sill(mid),thickness,marble)
    b.pin(mid,sill(mid),0,cap(mid)-sill(mid),.323,.284,marble,8)
    b.box(consoleX,consoleY+1.536,0,.446,2.463,thickness-.032,marble)
    for(const sign of [-1,1])corbel(b,consoleX,consoleY,.279*sign,sign===1?0:Math.PI)
    if(hi){
      b.pin(start,.174,0,curveBase,.31,.231,marble,8)
      b.pin(foot,.281,0,base-.163,.297,.239,lintel,6)
      for(const sign of [-1,1]){
        b.pin(mid,sill(mid),.267*sign,cap(mid)-sill(mid),.115,.128,lintel,6)
      }
      b.box(foot+.049,base-.071,0,.496,.166,.86,marble)
    }
  }
  b.at(start-.062,0,0,0,v=>stoneLace(v,finish-start+.28,curveBase,curveTop,14))
}
// The north walk is threaded through rectangular openings under the
// flying arches. DimiTalen 2010 and Moser, Dachaufgang a. Reuse the single
// legible panel on the near door. Height is an estimate from the photograph.
export function walkPortal(b){
  const middle=1.76
  for(const side of [-1,1]){
    const x=middle+.681*side
    b.box(x,1.197,0,.357,2.401,.701,lintel)
    b.box(x,.139,0,.38,.291,.763,shade)
    if(b.level===2)for(const dir of [-1,1]){
      b.pin(x-side*.128,.266,.323*dir,1.941,.061,.059,marble,6)
      b.box(x,2.164,.336*dir,.384,.119,.132,lintel)
    }
  }
  b.box(middle,2.279,0,1.739,.274,.752,marble)
  b.box(middle,2.518,0,1.687,.264,.833,lintel)
  b.box(middle,2.436,0,1.788,.118,.894,trim)
  b.box(middle,2.873,0,1.211,.739,.848,lintel)
  if(b.level<2)return
  for(const r of [0,Math.PI])b.at(middle,2.562,0,r,t=>{
    const grid=overdoor.map((row,j)=>row.map((value,k)=>{
      const u=k/(row.length-1),v=1-j/(overdoor.length-1)
      const rim=Math.min(1,u*14,v*11,(1-u)*14,(1-v)*11)
      return [(u-.5)*1.162,v*.592,.43+rim*(.015+.027*value/255)]
    }))
    const first=t.uv.length
    t.skin(grid,marble,CARTOUCHE,false)
    for(let j=0;j<grid.length;j++)for(let k=0;k<grid[j].length;k++){
      const i=first+3*(k+j*grid[j].length)
      t.uv[i]=k/(grid[j].length-1)
      t.uv[i+1]=1-j/(grid.length-1)
    }
    for(const side of [-1,1]){
      t.box(.589*side,.298,.432,.038,.628,.078,shade)
      t.box(0,.296+.309*side,.434,1.217,.033,.092,trim)
    }
  })
}
function screenPost(b,x,y,z){
  // In the views down the lower gallery the coping steps back around
  // each bundle of shafts. The square return is carved on the inner face.
  b.at(x,y,z,Math.PI,v=>{
    v.box(0,.611,0,.278,1.175,.523,lintel)
    v.box(0,1.104,0,.335,.116,.574,marble)
    v.box(0,1.174,0,.373,.068,.602,trim)
    if(v.level<2)return
    v.box(0,.651,.266,.188,.677,.022,0x77645a)
    for(const s of [-1,1])v.pin(.11*s,.212,.256,.821,.026,.028,marble,6,CARVE)
    for(let j=0;j<2;j++){
      const y=.34+j*.331
      const rows=panel.map((row,i)=>row.map((depth,k)=>{
        const u=k/(row.length-1),t=i/(panel.length-1)
        const rim=Math.min(1,u*9,t*9,(1-u)*9,(1-t)*9)
        return [(u-.5)*.184,y+(1-t)*.327,.279+rim*.068*depth/255]
      }))
      const first=v.uv.length
      v.skin(rows,trim,PANEL,false)
      for(let i=0;i<rows.length;i++)for(let k=0;k<rows[i].length;k++){
        const index=first+3*(i*rows[i].length+k)
        v.uv[index]=k/(rows[i].length-1)
        v.uv[index+1]=1-i/(rows.length-1)
      }
    }
  })
}
// The apron of Zairon #10 has six rectangular lights, each divided by
// a standing leaf. Their spacing follows the six gables on the outer
// parapet. The square return tracks the near side of each spire base.
export function balustrade(b,x,y,z,w,north=false){
  const step=1.274,end=3*step,close=b.level===2
  // Recess the stonework onto the inner edge of the clerestory ledge.
  b.at(x,y,z-.116,0,v=>{
    const course=(h,d,t,c)=>v.box(0,h,0,2*end,d,t,c,CARVE)
    course(.127,.263,.311,lintel)
    course(1.061,.156,.288,marble)
    if(close){
      course(.241,.053,.349,marble)
      course(.977,.039,.306,lintel)
      course(1.123,.047,.307,lintel)
    }
    // Eight visible joints, at x=570,657,729,829,1086,1344,1430,1514
    // in the (823,2483) crop of Strebewek 10. The two inserts are over
    // the second and fifth leaves. Positions are in metres from mid-bay.
    const joints=[-end,-2.168,-1.738,-1.299,.016,1.323,1.83,2.195,2.636,end]
    for(let j=1;j<joints.length;j++){
      const l=joints[j-1],r=joints[j]
      const tint=j===2||j===7?0xb3a492:j%2?marble:trim
      v.box((l+r)/2,1.174,0,r-l-.005,.071,.319,tint,CARVE)
      if(close)v.box((l+r)/2,1.206,0,r-l-.009,.011,.306,tint,CARVE)
    }
    for(let j=-3;j<=3;j++){
      const c=j*step
      v.box(c,.608,0,.448,.801,.272,j===-3?0xc5b8a7:marble,CARVE)
      if(close)for(const s of [-1,1]){
        // Slightly splayed inner arrises around the flat apertures.
        v.box(c+.226*s,.615,0,.033,.703,.247,lintel,CARVE)
        v.box(c+.186*s,.612,0,.061,.701,.284,marble,CARVE)
      }
      if(j===3)break
      const u=c+.5*step
      v.box(u,.612,0,.081,.807,.203,lintel,CARVE)
      if(close){
        v.at(u,0,0,0,t=>relief(t,'apron',.185,.447,.891,.123))
        for(const s of [-1,1]){
          v.box(u,.615,s*.115,.056,.719,.058,marble,CARVE)
          for(const h of [.375,.533,.689,.844])
            v.box(u,h,s*.123,.098,.037,.052,lintel,CARVE)
        }
      }else{
        v.shaft(u,.209,0,[[0,.176],[.199,.057],[.307,.114],[.412,.076],
          [.624,.191],[.769,.161]],6,marble,Math.PI/6,CARVE)
      }
    }
    for(const s of [-1,1]){
      const reach=w*.5-end
      if(north){
        // DC54 / DC196. The cap turns out three quarters of a metre,
        // then wraps around the pier above the inclined wall. Present
        // the two reliefs towards an approaching visitor in either bay.
        const u=(end-.029)*s
        v.at(u,0,.344,s*TAU/4,w=>screenPost(w,0,0,0))
        v.box(u,.578,.287,.254,1.115,.705,lintel,CARVE)
        v.box(u,1.074,.307,.282,.149,.707,lintel,CARVE)
        v.box(u,1.172,.32,.324,.068,.652,trim,CARVE)
        v.box((end+reach*.5)*s,.554,.647,reach,1.139,.271,marble,CARVE)
        v.box((end+reach*.5)*s,1.082,.647,reach,.121,.288,lintel,CARVE)
        v.box((end+reach*.5)*s,1.173,.647,reach-.005,.069,.309,trim,CARVE)
        if(close){
          for(const k of [-1,1]){
            v.pin(u-.148*s,.142,.646+k*.073,.944,.041,.037,marble,6,CARVE)
            v.pin(u+.027*s,.171,.748+k*.058,.873,.035,.031,marble,6,CARVE)
          }
          v.at(u-.14*s,0,.688,-s*TAU/4,t=>relief(t,'apron',.055,.482,.919,.171))
        }
        continue
      }
      v.box((end+reach*.5)*s,.563,-.214,reach,1.161,.287,lintel)
      v.box((end+reach*.5)*s,1.173,-.214,reach-.003,.069,.37,marble)
      screenPost(v,(end+.156)*s,0,-.107)
    }
  })
}
// The long limestone courses and transverse weatherings can be seen even
// above the arcade. Each end of the slab can have a separate width so the
// courses meet around the apse.
export function pitch(b,x1,x2,y1,y2,z1,z2,innerX=x1,innerY=x2,shadeColor=marble){
  const depth=Math.hypot(y2-y1,z2-z1)
  const aisle=y1<40
  const n=Math.max(1,Math.round(depth/(aisle?1.677:.986)))
  const a=[x1,y1,z1],d=[x2,y1,z1],e=[innerX,y2,z2],f=[innerY,y2,z2]
  // The side roof has narrow rectangular stones running down the pitch.
  // Appearance of a south bay: Zairon, Strebewek 10. On the upper roof
  // the overlapping weatherings run along the nave (Daniel Case).
  const tile=(x,v)=>[aisle?(x-1.6)/.8:x/1.64,v]
  b.face(a,e,f,d,shadeColor,ROOF,[tile(x1,0),tile(innerX,n),tile(innerY,n),tile(x2,0)])
  for(const [p,q] of [[a,d],[d,f],[f,e],[e,a]]){
    b.face(p,q,[q[0],q[1]-.71,q[2]],[p[0],p[1]-.71,p[2]],shade,CAND)
  }
  if(!b.level)return
  const point=(p,q,t,h)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t+h,p[2]+(q[2]-p[2])*t]
  // In Strebewek 10 the lower courses straddle the break between the
  // flat walk and the pitch. A material change alone would leave the old
  // courses cutting through the faces of the registered slabs.
  const south=y1===25.36&&z1>29.75&&x1<30.4&&x2>40
  const north=y1===25.36&&z1< -29.75&&x1<59.2&&x2>68.8
  const lip=(h,l=a,r=d,u=e,v=f,length=.015)=>{
    const height=aisle?.029:.055
    b.face(point(l,u,h,.002),point(r,v,h,.002),point(r,v,h,height),point(l,u,h,height),dark,CAND)
    b.face(point(l,u,h,height),point(r,v,h,height),point(r,v,h+length,.002),point(l,u,h+length,.002),lintel,CAND)
  }
  const left=[30.4,y1,z1],right=[40,y1,z1],leftEnd=[30.4,y2,z2],rightEnd=[40,y2,z2]
  const start=[59.2,y1,z1],end=[68.8,y1,z1],aEnd=[59.2,y2,z2],bEnd=[68.8,y2,z2]
  for(let j=1;j<n;j++){
    const h=j/n
    if(south&&z1+(z2-z1)*h>southCourses.at(-1)){
      lip(h,a,left,e,leftEnd)
      lip(h,right,d,rightEnd,f)
    }else if(north&&z1+(z2-z1)*h< -26.96){
      lip(h,a,start,e,aEnd)
      lip(h,end,d,bEnd,f)
    }else lip(h)
  }
  if(north){
    const pitch=northCourses[2]
    const course=(-pitch-z1)/(z2-z1)
    lip(course,start,end,aEnd,bEnd,.00425)
    b.at(64*(1-bayScale),0,0,0,northSlabs,bayScale,1,1)
  }
  if(south){
    // At the exposed cross joints a narrow pale top sits next to the
    // dark valley. The long generic weathering hides this second edge.
    for(const z of southCourses.slice(2)){
      const edge=(u,h)=>[z-southOverlap*u,y1+(y2-y1)*(z-southOverlap*u-z1)/(z2-z1)+h]
      const line=[edge(0,.002),edge(0,.029),edge(.72,.029),edge(1,.002)]
      for(let i=1;i<line.length;i++){
        const [a,h]=line[i-1],[c,k]=line[i]
        b.face([30.4,h,a],[40,h,a],[40,k,c],[30.4,k,c],i===1?dark:i===2?trim:lintel,CAND)
      }
    }
    for(const [i,z] of southCourses.slice(0,2).entries())
      b.box(35.2,25.837,z,9.598,.007,.019,i===0?0x9c8878:0xbfafa3,CAND)
    southSlabs(b)
  }
}
export function ridge(b,u,v,y=48.2){
  b.box((u+v)*.5,y-.096,0,v-u,.449,1.94,marble)
  b.face([u,y+.13,-.96],[u,y+.13,.96],[v,y+.13,.96],[v,y+.13,-.96],trim,ROOF,
     [[u/1.41,0],[u/1.41,1],[v/1.41,1],[v/1.41,0]])
  if(!b.level)return
  for(let x=u+9.6;x<v-.1;x+=9.6)for(const k of [-1,1]){
    b.rod([x,y+.07,.95*k],[x,y-1.87,9.55*k],.212,lintel,4)
    b.box(x,y+.21,1.16*k,.29,.39,.52,trim)
  }
}

