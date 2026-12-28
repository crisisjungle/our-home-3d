// West arm, from the paired stairs on the back of the façade to the
// octagonal crossing. Registration and measured patches in flank/summit.py
// and summit-stones.py. The far ends use the observed bond, extrapolated.
import slab from './ridge-tiles.json' with {type:'json'}
import {ridgeWalk,ridgeWidth,ridgeFloor,naveRail,eaveHeight,courseHeight,gutterHeight} from './nave-frame.js'
import {RIDGE,CARVE,marble,lintel,trim} from './stone.js'

const west=.73,east=87.991
const {walk,edges,runs,tags}=slab
const ink=0xffffff
const joint=0xd6c6ba
const mix=(a,b,t)=>a+(b-a)*t
const tileUV=(tag,u,v)=>{
  const [x,y,w,h]=tags[tag]
  return [(x+.5+(w-1)*u)/2048,(y+.5+(h-1)*v)/4096]
}

// The four vertices are TL, TR, BR, BL in the reprojected patch.
export function photographed(b,tag,points,color=ink,s0=0,s1=1,t0=1,t1=0){
  b.face(...points,color,RIDGE,[tileUV(tag,s0,t0),tileUV(tag,s1,t0),
    tileUV(tag,s1,t1),tileUV(tag,s0,t1)])
}

function layOut(known,spacing){
  // Join the ends of separate measured runs without shifting the
  // imaged arrises or leaving unusually narrow slivers at the end.
  const cuts=[west,...known,east],joints=[west]
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],c=cuts[i],n=Math.max(1,Math.round((c-a)/spacing))
    for(let j=1;j<=n;j++)joints.push(j===n?c:mix(a,c,j/n))
  }
  return joints
}

function surface(b,tag,left,right,height,z0,z1,shade=ink,start=0,end=1){
  // A shallow vee joint between neighbouring blocks has no holes.
  const floor=(x,z,h=0)=>[x,height(z)-h,z]
  const lip=b.level===2?.009:b.level?.005:0
  const a=left+lip,c=right-lip,attr=b.uv.length
  photographed(b,tag,[floor(a,z0),floor(a,z1),floor(c,z1),floor(c,z0)],shade,end,start)
  // Encode the distance along this particular, unequal slab for
  // derivative filtering. A shared metre grid drifts over the joints.
  for(let j=0;j<4;j++)b.uv[attr+3*j+2]=j<2?38:39
  if(!lip)return
  const drop=.004
  b.face(floor(left,z0,drop),floor(left,z1,drop),floor(a,z1),floor(a,z0),joint,CARVE)
  b.face(floor(c,z0),floor(c,z1),floor(right,z1,drop),floor(right,z0,drop),joint,CARVE)
}

export function naveWalk(b){
  const cuts=layOut(walk,1.11)
  const first=cuts.indexOf(walk[0])
  for(let i=0;i+1<cuts.length;i++){
    const k=i-first
    const sample=k>=0&&k<16?k:((k*7+5)%16+16)%16
    for(const [a,c,u,v] of [[-ridgeWidth,0,.5,1],[0,ridgeWidth,0,.5]])
      surface(b,'t'+sample,cuts[i],cuts[i+1],ridgeFloor,a,c,ink,u,v)
  }
  for(const end of [west,east]){
    for(const s of [-1,1]){
      const a=s*ridgeWidth
      b.face([end,ridgeWalk,0],[end,ridgeFloor(a),a],[end,eaveHeight-.04,a],
        [end,eaveHeight-.04,0],marble,CARVE)
    }
  }
}

function field(b,s,j){
  const a=edges[j],c=edges[j+1],u=s*a,w=s*c
  const get=z=>courseHeight(z,j)
  const stations=[],registered=new Map()
  for(const [side,row,x,ids] of runs){
    if(side!==s||row!==j)continue
    stations.push(...x)
    ids.forEach((k,i)=>{if(k>=0)registered.set(x[i],k)})
  }
  const cuts=layOut(stations,j===1&&s>0?.691:.756)
  for(let i=0;i+1<cuts.length;i++){
    const l=cuts[i],r=cuts[i+1]
    // Lower and upper slabs do not share a single strip of texture.
    const k=registered.get(l)??((s>0?24:0)+(i*7+5*j+Math.floor(i/9))%24)
    surface(b,'p'+k,l,r,get,Math.min(u,w),Math.max(u,w))
    // The visible 54 mm step changes the silhouette at grazing incidence.
    const lo=j===5?gutterHeight(c):courseHeight(w,j+1)
    b.face([l,get(w),w],[r,get(w),w],[r,lo-.006,w],[l,lo-.006,w],lintel,CARVE)
  }
  const above=j===0?ridgeFloor(u):courseHeight(u,j-1)
  if(!j)b.face([west,above,u],[east,above,u],[east,get(u)-.006,u],[west,get(u)-.006,u],trim,CARVE)
  for(const x of [west,east]){
    b.face([x,get(u),u],[x,get(w),w],[x,eaveHeight-.12,w],[x,eaveHeight-.12,u],marble,CARVE)
  }
}

function drain(b,s){
  const a=edges[6],c=naveRail.z-.006
  const count=86
  for(let i=0;i<count;i++){
    const l=mix(west,east,i/count),r=mix(west,east,(i+1)/count)
    const lo=s<0?-c:a,hi=s<0?-a:c
    surface(b,'p'+((i*11+7)%48),l,r,z=>gutterHeight(Math.abs(z)),lo,hi,0xddd3c9)
  }
  b.face([west,gutterHeight(c),s*c],[east,gutterHeight(c),s*c],[east,eaveHeight-.187,s*c],
    [west,eaveHeight-.187,s*c],lintel,CARVE)
  for(const x of [west,east])b.face([x,gutterHeight(a),s*a],[x,gutterHeight(c),s*c],
    [x,eaveHeight-.117,s*c],[x,eaveHeight-.117,s*a],lintel,CARVE)
}

export function roofPlane(b,s){
  for(let j=0;j<6;j++)field(b,s,j)
  drain(b,s)
  for(let i=0;i<8;i++)transverse(b,s,i)
}

function transverse(b,side,index){
  const x=11.2+9.6*index+.08699
  const cut=[ridgeWidth,1.39044,2.023,3.202,4.342,5.514,6.653,7.1346,7.68197]
  const fresh=index===3
  const high=ridgeWalk+.32814,low=ridgeWalk-.259934*(7.68197-ridgeWidth)+.42427
  const bed=u=>ridgeWalk-.022-.259934*(u-ridgeWidth)
  const top=u=>mix(high-.176,low,(u-cut[1])/(cut[7]-cut[1]))
  // Each ashlar is solid. The square caps project beyond the narrower
  // sloping blocks and the eastern faces have their own camera samples.
  function block(a,c,base,cap,tag,depth=.318,offset=0,colour=ink){
    const east=x+offset,west=east-depth
    const path=(k,z)=>[k,cap(z),side*z],foot=(k,z)=>[k,base(z),side*z]
    const at=(q,z)=>[q,cap(z)-.006,side*z]
    for(const [p,v] of [[east,false],[west,true]]){
      const f=(side>0)!==v
      photographed(b,tag,[foot(p,f?c:a),foot(p,f?a:c),at(p,f?a:c),at(p,f?c:a)],colour,0,1,0,1)
    }
    b.face(path(west,a),path(west,c),path(east,c),path(east,a),fresh?trim:marble,CARVE)
    for(const k of [west,east])
      b.face(at(k,a),at(k,c),path(k,c),path(k,a),fresh?trim:lintel,CARVE)
    for(const j of [a,c])
      b.face(path(west,j),path(east,j),foot(east,j),foot(west,j),fresh?marble:joint,CARVE)
    b.face(foot(west,a),foot(east,a),foot(east,c),foot(west,c),lintel,CARVE)
  }
  for(let i=0;i<8;i++){
    const a=cut[i],c=cut[i+1]
    const tag=fresh?'new'+(i%2):'rib'+((index+3*i+(side>0?2:0))%4)
    if(i===0||i===7){
      const y=i===0?high:low,ledge=i===0?.122:.108
      const pier=i===0?a+.127:c-.117
      const left=i===0?pier:a+.008,right=i===0?c-.008:pier
      block(left,right,bed,()=>y-ledge,tag,.309,-.034)
      block(i===0?a:pier,i===0?pier:c,bed,()=>y-ledge,tag,.378,0)
      block(a,c,()=>y-ledge-.001,()=>y,tag,.379,.002,ink)
    }else{
      block(a+.002,c-.002,bed,top,tag)
      if(b.level>0&&i<6)block(c-.002,c+.002,bed,z=>top(z)-.006,tag,.309,-.003,0x837970)
    }
  }
}
