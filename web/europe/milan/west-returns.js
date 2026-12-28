// Stonework immediately beside the three west screens. Visible axes,
// register changes, exposed contours and carving tiles: west-returns.py.
// The old rear walls still carry the rooftop door reveals in west.js.
import {ShapeUtils,Vector2} from 'three'
import {curve,arch,CAND,CARVE,FRONT,marble,trim,lintel} from './stone.js'
import {wingDrop,wingY,wingScale} from './west-wings.js'
import {blind,halfCrest} from './west-gables.js'
import {carving} from './west-jambs.js'
import atlas from './west-returns.json' with {type:'json'}

const [W,H]=atlas.size
export const edgeSurface=FRONT+.46875
export const toe=23.655
const colour=0xffffff
const white=0xebe2da,cream=0xd8cabc
const bottom=25.325,middle=32.415,top=47.286
const inner=4.6575,outer=10.6725
const clamp=v=>Math.max(0,Math.min(1,v))
const uv=([l,t,w,h],u,v)=>[(l+.5+(w-1)*clamp(u))/W,1-(t+.5+(h-1)*clamp(v))/H]

// The northern strip which turns the corner is resolved by Wwheel
// at over twice the density of Wglass. Leave the rest of each face
// in the matching, separately rectified north or south elevation.
function register(index){
  const double=index<2
  const u=double?4.65:17.089,r=double?10.685:20.231
  const hi=double?top:middle
  return (x,y)=>{
    if(index===0&&x>=9.952&&y<middle)
      return uv(atlas.corner[0],(middle-y)/(middle-toe),(x-9.952)/.7205)
    if(index===2&&x<=18.018)
      return uv(atlas.corner[1],(middle-y)/(middle-toe),(x-17.089)/.929)
    return uv(atlas.wall[index],(hi-y)/(hi-toe),(x-u)/(r-u))
  }
}

// Split both at physical joints and at material boundaries. A triangle
// crossing a tile edge would put part of the main window on the return.
function field(b,index,l,r,y,h,d,back=2.03){
  if(r<=l||h<=y)return
  if(!b.level)return b.box((l+r)/2,(y+h)/2,(d+back)/2,r-l,h-y,d-back,marble,CAND)
  const corners=[[l,y],[r,y],[r,h],[l,h]]
  b.face(...corners.map(p=>[...p,back]).reverse(),marble,CAND)
  closeSides(b,corners,d,back)
  const gx=[l,r],gy=[y,h]
  const edge=index===0?9.952:index===2?18.018:0
  if(l<edge&&r>edge)gx.splice(1,0,edge)
  if(y<middle&&h>middle)gy.splice(1,0,middle)
  const tex=register(index)
  for(let i=1;i<gx.length;i++)for(let j=1;j<gy.length;j++){
    const a=gx[i-1],c=gx[i],t=gy[j-1],v=gy[j],z=d
    const face=[[a,t,z],[c,t,z],[c,v,z],[a,v,z]]
    const tx=face.map(([x,y])=>tex(x+(x===a?1:-1)*.0001,y+(y===t?1:-1)*.0001))
    b.face(...face,colour,edgeSurface,tx)
  }
}

// Make the reveal return into the brickwork on both sides of the arch.
// The plate stops at the same polygon as the front arris.
function cut(b,path,d,back,tex){
  if(!b.level)return b.polygon(path,(d+back)/2,d-back,cream,CAND)
  const vectors=path.map(p=>new Vector2(...p))
  for(const [i,j,k] of ShapeUtils.triangulateShape(vectors,[])){
    const tri=[path[i],path[j],path[k]]
    b.face(...tri.map(p=>[...p,d]),null,colour,edgeSurface,tri.map(p=>tex(...p)))
    b.face(...tri.map(p=>[...p,back]).reverse(),null,cream,CAND)
  }
  closeSides(b,path,d,back)
}

function closeSides(b,path,d,back){
  for(let i=0;i<path.length;i++){
    const a=path[i],c=path[(i+1)%path.length]
    b.face([...a,d],[...a,back],[...c,back],[...c,d],marble,CAND)
  }
}

// Reflected normals matter for the per-vertex occlusion bake as well
// as for lighting at grazing angles. The ten statues themselves are
// built in photographic order, outside the reflected frame.
function orient(b,side,build){
  const normals=b.n.length,indices=b.i.length
  b.at(0,0,0,0,build,side)
  if(side===1)return
  for(let j=normals;j<b.n.length;j++)b.n[j]=-b.n[j]
  for(let j=indices;j<b.i.length;j+=3){
    const tmp=b.i[j]
    b.i[j]=b.i[j+1];b.i[j+1]=tmp
  }
}

// A freestanding projecting figure has a different foot and shade from
// the one sheltered inside a trefoil. The CC0 outer pair uses a coarser
// 18 px per metre scale. No pose or front is reused across piers.
export function pierFigure(b,i,x,sections=atlas.figures[i][1]){
  const [[axis,head,foot],,[u,v,w,h],tile]=atlas.figures[i]
  const small=i>=8,high=i<4
  const z=high?2.606:3.134
  const rise=high?37.538:26.961
  const sx=small?1/18.42:.0197
  const sy=small?2.058/(foot-head):high?.02101:.02016
  const zoom=small?2.72:1
  if(!b.level){
    const [,,depth,rows]=sections[0]
    const profile=rows.filter((p,i)=>!i||i===rows.length-1||i%2===0).reverse().map(([j,l,r])=>
      [(foot-j)*sy,(r-l)*sx*.5,marble,Math.min(.01*depth,.0055*(r-l)*zoom),((l+r)*.5-axis)*sx])
    const [height,,,,dx]=profile.at(-1)
    return b.shaft(x,rise,z,[[0,0],...profile,[height,0,marble,0,dx]],6,marble)
  }
  const point=(a,c)=>[x+(a/zoom-axis)*sx,rise+(foot-c)*sy]
  const texture=(a,c)=>uv(tile,(a/zoom-u)/(w-1),(c-v)/(h-1))
  for(const raw of sections){
    const [name,offset,r,rows]=raw
    const section=small?[name,offset,r,rows.map(([j,l,w])=>[j,l*zoom,w*zoom])]:raw
    b.at(0,0,z,0,t=>carving(t,point,section,texture,edgeSurface))
  }
}

function support(b,x,i,side){
  const y=26.961
  // Two moulded discs, a five-lobed corbel and the visible return to
  // the stone. Do not bridge the open area between neighbouring piers.
  const sections=[[0,0],[0,.048],[.102,.122],[.19,.129],[.262,.18],[.382,.235],
    [.536,.28],[.673,.352],[.722,.365],[.746,.351],[.817,.351],[.864,.386],[.937,.388],[.95,.36]]
  const deck=x+(i===9?.105:0)
  b.box(x,y-.201,2.972,.523,.354,.393,lintel,CARVE)
  b.box(deck,y-.014,3.084,.709,.028,.582,marble,CARVE)
  if(!b.level||i>=8)b.shaft(x,y-.95,3.03,sections,8,cream,Math.PI/8,CARVE)
  else{
    const n=b.level===2?18:10
    const tile=atlas.support[i-4]
    const tex=([u,v])=>uv(tile,.5+side*(u-x)/.796,(y-v)/1.012)
    let old
    for(const [lift,r] of sections){
      const row=Array.from({length:n},(_,j)=>{
        const a=j*Math.PI*2/n
        return [x+r*Math.cos(a),y-.95+lift,3.03+r*Math.sin(a)]
      })
      if(old)for(let j=0;j<n;j++){
        const k=(j+1)%n
        const face=[row[j],row[k],old[k],lift===0?null:old[j]]
        if(j<n/2)b.face(...face,colour,edgeSurface,face.filter(Boolean).map(tex))
        else b.face(...face,marble,CARVE)
      }
      old=row
    }
  }
  if(b.level===2){
    for(let j=-2;j<=2;j++){
      const a=j*.608
      const p=x+Math.sin(a)*.248,d=3.03+Math.cos(a)*.251
      b.shaft(p,y-.649,d,[[0,.019],[.083,.084],[.187,.092],[.259,.121],[.351,.082]],
        6,white,0,CARVE)
    }
    b.shaft(x,y-.979,3.031,[[0,.018],[.061,.091],[.141,.089],[.175,.057]],7,marble)
  }
  orient(b,side,t=>pierFigure(t,i,side*x))
}

function reliefRib(b,index,x,y,h,width){
  // The upright has a broad convex arris and a pair of engraved,
  // shallower margins. Its face and the backing use the same stone.
  const tex=register(index)
  const path=[[-1,2.907],[-.818,2.98],[-.456,3.007],[-.334,3.058],[0,3.086],
    [.334,3.058],[.456,3.007],[.818,2.98],[1,2.907]]
  const outline=b.level===2?path:[path[0],path[2],path[4],path[6],path[8]]
  for(let k=1;k<outline.length;k++){
    const [dx,d]=outline[k-1],[qx,z]=outline[k]
    const l=x+dx*width,r=x+qx*width
    // Pre-split where the register changes, even at an acute angle.
    const edge=index===0?9.952:index===2?18.018:0
    const cuts=l<edge&&edge<r?[l,edge,r]:[l,r]
    for(let j=1;j<cuts.length;j++){
      const a=cuts[j-1],c=cuts[j]
      const dep=u=>d+(z-d)*(u-l)/(r-l)
      const p=[[a,y,dep(a)],[c,y,dep(c)],[c,h,dep(c)],[a,h,dep(a)]]
      b.face(...p,colour,edgeSurface,p.map(([u,v])=>tex(u+(u===a?.0001:-.0001),v+(v===y?.0001:-.0001))))
    }
  }
  b.box(x,(y+h)/2,2.861,width*2,h-y,.095,lintel,CAND)
}

function niche(b,index,axis,side,i){
  const x=axis+(axis>9?.092:.065)
  // Hood and supporting shelf are physically set back from the ribs.
  const sill=37.241,spring=39.876,d=2.912,back=2.172,r=.502
  const left=x-r,right=x+r
  b.box(x,(sill+40.831)/2,2.095,1.102,40.831-sill,.166,0xece1d6,CAND)
  field(b,index,axis-.748,left,sill,40.941,d)
  field(b,index,right,axis+.748,sill,40.941,d)
  field(b,index,axis-.748,axis+.748,middle,sill,d)
  field(b,index,axis-.748,axis+.748,40.941,45.244,d)
  const a=curve([left,spring],[left,spring+.185],[x-.346,spring+.328],[x-.209,spring+.283],5)
  const c=curve([x-.209,spring+.283],[x-.273,spring+.807],[x+.273,spring+.807],[x+.209,spring+.283],7)
  const trace=a.concat(c.slice(1),a.slice(0,-1).reverse().map(([u,v])=>[x+x-u,v]))
  cut(b,[...trace,[right,40.941],[left,40.941]],d,back,register(index))
  if(b.level){
    b.band(trace,d+.019,.028,.094,white,CARVE)
    const hood=arch(x,spring+.193,1.167,.978,6)
    b.band(hood,d+.038,.037,.114,cream,CARVE)
    if(b.level===2)b.band(arch(x,spring+.185,1.057,.746,7),d+.041,.017,.139,trim,CARVE)
    const foot=x+(i===1?side*.096:0),width=i===1?.693:.573
    b.box(foot,sill+.104,2.624,width+.021,.207,.662,white,CAND)
    b.box(foot,sill+.252,2.624,width,.09,.647,marble,CAND)
    b.box(x,sill+.015,2.641,1.071,.058,.781,marble,CAND)
  }else b.box(x,sill+.1485,2.624,.72,.297,.729,marble,CAND)
  orient(b,side,t=>pierFigure(t,i,side*x))
  cut(b,[[axis-.69,42.774],[axis+.69,42.774],[axis,45.018]],2.976,d-.03,register(index))
  blind(b,axis,42.774,1.381,2.244,2.976,false)
}

// The intermediate recess is continuous except at the two transepts
// of the horizontal cornice. Lower images show three complete tympana,
// with half of the next one returning along each side.
function doubleBody(b,index,side){
  for(const [y,h,upper] of [[bottom,30.636,false],[middle,45.244,true]]){
    field(b,index,inner,5.377,y,h,2.891)
    field(b,index,6.873,7.375,y,h,2.891)
    field(b,index,7.375,7.923,y,h,2.204)
    field(b,index,7.923,8.427,y,h,2.891)
    field(b,index,9.923,outer,y,h,2.891)
    for(const [x,i] of [[6.125,index?2:1],[9.175,index?3:0]]){
      if(upper)niche(b,index,x,side,i)
      else{
        field(b,index,x-.748,x+.748,y,h,2.864)
        support(b,x,4+i,side)
      }
    }
    if(b.level)for(const z of [4.762,5.337,6.915,8.372,9.959,10.559]){
      reliefRib(b,index,z,y,h,z<5||z>10?.103:.146)
    }
  }
}

function outerBody(b,index,side){
  const l=17.089,r=20.231
  field(b,index,l,r,bottom,30.636,2.865)
  support(b,18.66,6+index,side)
  if(b.level)for(const x of [17.201,17.384,18.018,19.434,20.128])
    reliefRib(b,index,x,bottom,30.636,x<17.5||x>20?.090:.113)
}

function gables(b,index,axes,w){
  const double=index<2
  // On G12 / G17 the course at 32.415 is the base of an occupied
  // niche. The triangular crest starts only at the trefoil hood above it.
  const y=double?top:37.282
  const tile=atlas.gable[index]
  const origin=axes[0]-w
  const width=w*(axes.length+1)
  const h=double?2.027:2.589
  const tex=(u,v)=>uv(tile,(u-origin)/width,1-(v-y)/h)
  const pitch=(lo,rise,d,back,material)=>{
    for(const x of axes){
      cut(b,[[x-w/2,lo],[x+w/2,lo],[x,lo+rise]],d,back,material)
      blind(b,x,lo,w,rise,d,true)
    }
    for(const sign of [-1,1]){
      const base=(sign<0?axes[0]:axes.at(-1))+sign*w*.5
      const edge=double?(sign<0?inner:outer):(sign<0?17.089:20.231)
      const path=[[base,lo],[edge,lo],[edge,lo+rise]]
      cut(b,sign>0?path:path.reverse(),d,back,material)
      halfCrest(b,base,edge,lo,rise,d)
    }
  }
  pitch(y,h,2.978,2.211,tex)
  if(double)pitch(middle,2.711,3.116,2.18,register(index))
}

// Both half bays are photographed nearly head-on in Wwheel. The
// carved ogee, block, collar and three curled leaves are one relief.
// Use that surface for the colour too, so that a second leaf cannot
// show up on the wall when the camera moves around the corner.
function returnRelief(b,index,base,end,lo,hi,outerFace){
  const north=hi<=middle&&((index===2&&end<base&&outerFace)||(index===0&&end>base&&outerFace))
  const single=index===2
  const tex=register(index)
  const n=north?(b.level===2?20:9):(b.level===2?8:5)
  const m=north?(b.level===2?36:16):(b.level===2?17:11)
  const key=outerFace?(north&&single?.61:.806):1
  const ridge=(v,w)=>Math.max(0,1-(v/w)**2)
  const at=(t,f)=>{
    const x=base+t*(end-base),y=lo+f*(hi-lo)
    const slot=clamp(t/key)
    const arch=.022+.317*Math.sqrt(slot*.92)+.096*slot**5
    const u=(t-key)*(north&&single?1.16:.96)
    const margin=Math.max(ridge(t,.094),outerFace?ridge(t-1,.082)*.74:0)
    const border=.126*Math.max(margin,ridge(f-1,.047))
    let stem=.199*ridge(f-arch,.064)*clamp((.181-u)*9)
    if(f>.427&&f<.713){
      const collar=Math.max(ridge(f-.639,.051),.41*ridge(f-.578,.067))
      stem=Math.max(stem,(.173+.086*collar)*Math.sqrt(ridge(u,.135+.054*collar)))
    }
    if(f>.611){
      const height=clamp((f-.61)*2.91)
      const stalk=.134*ridge(u,.078)*ridge(height-.48,.527)
      stem=Math.max(stem,stalk)
      for(let j=0;j<3;j++){
        const p=u+.147+.023*j
        const curl=.726+.087*j-.065*(p/.161)**2-.153*p
        const leaf=ridge(f-curl,.057)*ridge(p,.182+.012*j)
        stem=Math.max(stem,.23*Math.sqrt(leaf))
      }
    }
    const d=2.932+Math.max(border,stem)
    return [[x,y,d],tex(x+.0001*Math.sign(end-base)*Math.sign(.5-t),y+.0001*Math.sign(.5-f))]
  }
  const back=2.859
  const edge=(a,c)=>b.face(a,c,[c[0],c[1],back],[a[0],a[1],back],marble,CAND)
  const pts=[],uvs=[]
  for(let j=0;j<=m;j++){
    const row=Array.from({length:n+1},(_,i)=>at(i/n,j/m))
    if(end>base)row.reverse()
    pts.push(row.map(q=>q[0]))
    for(const q of row)uvs.push(...q[1],edgeSurface)
  }
  const first=b.uv.length
  b.skin(pts,colour,edgeSurface,false)
  for(let i=0;i<uvs.length;i++)b.uv[first+i]=uvs[i]
  for(let j=1;j<=m;j++)for(const i of [0,n])edge(pts[j-1][i],pts[j][i])
  for(let i=1;i<=n;i++)for(const j of [0,m])edge(pts[j][i-1],pts[j][i])
  b.box((base+end)/2,(lo+hi)/2,2.454,Math.abs(end-base),hi-lo,.844,marble,CAND)
}

function course(b,index,lo,hi){
  const double=index<2
  const l=double?inner:17.089,r=double?outer:20.231
  const center=(l+r)/2
  const h=hi-lo
  b.box(center,hi-.012,2.482,r-l+.114,.077,1.35,white,CAND)
  if(!b.level)return field(b,index,l,r,lo,hi,2.988)
  const posts=double?[l,5.377,6.125,6.884,7.649,8.417,9.175,9.952,r]:
    [l,18.018,18.66,19.438,r]
  for(let i=1;i<posts.length;i+=2)for(const s of [-1,1]){
    const end=posts[i+s]
    returnRelief(b,index,posts[i],end,lo,hi,end===l||end===r)
  }
  for(const s of [-1,1]){
    const x=s>0?r:l
    // Square returns sit against the pier sides, in front of the
    // receding staircase or of the main open screen.
    b.box(x,(hi+lo)/2,1.681,.073,h,2.491,marble,CAND)
    b.box(x,hi-.023,1.681,.154,.081,2.644,white,CAND)
    const end=[[-.02,lo+.035],[.489,lo+.417],[.781,lo+.81]]
    b.at(x,0,2.957,Math.PI/2,t=>{
      t.band(end,s*.046,.037,.088,cream,CARVE)
      t.box(.812,(lo+hi)/2,s*.068,.138,h,.11,white,CARVE)
    })
  }
}

// Wwheel x=120–196: the second, returning leaf is set back behind the
// frontal one. The two borders meet at the projecting arris. The ties
// above and below it go back to the reveal; the leaf does not bridge it.
function northTurn(b){
  const left=16.831,right=17.152
  const high=30.636,tile=atlas.turn
  const body=(a,c,lo,hi,back,d,stone)=>b.box((a+c)/2,(lo+hi)/2,(back+d)/2,c-a,hi-lo,d-back,stone,CAND)
  body(left,right,toe,high,.381,2.155,cream)
  body(16.549,right,middle-.082,middle+.007,2.035,2.435,marble)
  // These supports attach to the returned stone below the extended hood.
  body(16.482,right,high-.074,high+.009,1.933,2.372,cream)
  if(!b.level){
    body(16.961,right,high,middle,2.044,2.304,cream)
    return
  }
  // Two pieces of a continuous strip. Express the cut in the photograph
  // once to keep the meeting bed exactly registered across the UV break.
  const join=high-(high-toe)*(831-353)/(1100-353)
  const profile=[[0,2.154],[.103,2.194],[.285,2.213],[.386,2.197],
    [.422,2.253],[.6,2.24],[.751,2.257],[.883,2.239],[1,2.158]]
  for(const [i,lo,hi] of [[0,join,high],[1,toe,join]]){
    const tex=(u,v)=>i?uv(tile[i],u,v):uv(tile[i],v,u)
    const xyz=([u,d],y)=>[left+(right-left)*u,y,d]
    for(let j=1;j<profile.length;j++){
      const a=profile[j-1],c=profile[j]
      b.face(xyz(a,lo),xyz(c,lo),xyz(c,hi),xyz(a,hi),colour,edgeSurface,
        [tex(a[0],1),tex(c[0],1),tex(c[0],0),tex(a[0],0)])
    }
  }
  const x=u=>17.171-(u-120)*.00898
  const y=v=>middle-(v-141)*(middle-high)/200
  const tex=(u,v)=>uv(tile[2],(196-(120+(17.171-u)/.00898))/79,(middle-v)/(middle-high))
  // The third leaf rolls back just below the shorter, second leaf.
  // The outer contour is traced in image order. Interior color only
  // spans these solids, so there is no dark plate across the opening.
  const path=[[119,341],[119,150],[126,163],[137,150],[146,147],[157,148],
    [163,156],[162,166],[154,164],[160,171],[160,178],[155,182],[148,180],
    [152,189],[150,198],[143,194],[142,201],[147,208],[143,214],[146,229],
    [149,248],[166,264],[182,274],[188,286],[194,310],[196,341]]
  cut(b,path.map(([u,v])=>[x(u),y(v)]),2.342,2.054,tex)
  const emboss=(p,d)=>b.band(p.map(([u,v])=>[x(u),y(v)]),2.351,d,.053,cream,CARVE)
  emboss([[125,246],[132,261],[144,272],[169,284],[183,295],[194,314],[195,339]],.025)
  emboss([[121,207],[135,207],[145,207]],.017)
  if(b.level===2){
    emboss([[127,185],[132,168],[139,162],[149,155],[156,156],[161,161]],.014)
    emboss([[135,189],[142,175],[150,172],[157,177]],.013)
    emboss([[139,198],[146,192],[150,198]],.011)
  }
}

export function westReturns(b){
  for(let index=0;index<4;index++){
    const side=index%2?1:-1
    const double=index<2,axes=double?[6.125,7.649,9.175]:[18.66]
    const w=double?1.524:1.557
    // Only the stone frame is laid out from the paired axes. The
    // figure outlines, UVs and corners are all specific to that side.
    orient(b,side,v=>v.at(0,double?0:-wingDrop,0,0,t=>{
      if(double)doubleBody(t,index,side)
      else outerBody(t,index,side)
      course(t,index,toe,bottom)
      course(t,index,30.636,middle)
      if(double)course(t,index,45.244,top)
      if(double)gables(t,index,axes,w)
      else t.at(0,wingY(0)+wingDrop,0,0,b=>gables(b,index,axes,w),1,wingScale)
      if(index===2)northTurn(t)
    }))
  }
}
