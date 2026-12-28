import {HALF,arch,curve,marble,trim,lintel,shade,dark,FRONT,DOOR,CAND,METAL} from './stone.js'
import {bud,finial,crest,eaves} from './carving.js'
import {figure} from './statues.js'
import {outerWest} from './north-facade.js'
import {pierPair} from './pier-pair.js'
import {mainPortal,westPanels,inscription,smallLintel,sideRecess,classicalWindow} from './west-detail.js'
import {westReturns,toe} from './west-returns.js'
import {atticDrop} from './attic-frame.js'
import {sideBase,wingDrop} from './west-wings.js'
import {screenBase,screenCrowns} from './west-ridge.js'
import {westArcades} from './west-arcade.js'
import {lights,seats,highLight,roundLight} from './west-lights.js'

// The façade texture retains the reliefs and reveals. Project it back on
// each physical depth, not on a single plane including the spire skyline.
function imprint(b,x1,x2,y1,y2,z,surface=FRONT,tint=0xffffff) {
  const uv=surface===FRONT?[[x1,y1],[x2,y1],[x2,y2],[x1,y2]].map(([u,v])=>[u/68+.5,v/48]):
    [[0,0],[1,0],[1,1],[0,1]]
  b.face([x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z],tint,surface,uv)
}
function course(b,x,y,w,h,z,d,col=lintel){
  b.box(x,y,z-d*.5,w,h,d,col,CAND)
}
function plinth(b,x,w,z){
  course(b,x,.257,w+.195,.514,z+.149,4.16,shade)
  course(b,x,.619,w+.118,.211,z+.087,4.02,trim)
  course(b,x,1.497,w,1.641,z,4.01,marble)
  course(b,x,2.363,w+.026,.136,z+.061,3.64,lintel)
}
function jambGroup(b,x,w,h){
  const z=2.841
  const main=[-9.18,-6.15,6.15,9.18].indexOf(x)
  const low=main>=0?4.766:0
  const q=Math.abs(x)
  const returns=main>=0||q===18.66
  const edge=q===18.66?toe-wingDrop:toe
  const end=returns?edge:h
  const block=(lo,hi,back,front)=>b.box(x,(lo+hi)/2,(front+back)/2,w,hi-lo,front-back,marble)
  const back=z-5.42
  if(q===6.15){
    // Keep the return open down to the carved scrolls and bishop busts.
    const join=10.466
    b.box(x+Math.sign(x)*.218,(low+join)*.5,z-2.71,w-.436,join-low,5.42,marble)
    block(join,toe,back,z)
  }else block(low,returns?edge:h*1.006,back,z)
  // The front skin changes above the first corbel course. Keep the
  // rear at the measured doorway line behind the two outer shafts.
  if(q===9.18){
    block(toe,38.636-atticDrop,back,2.035)
    block(38.636-atticDrop,h*1.006,z-3.158,2.035)
  }else if(returns)block(edge,h*1.006,back,2.035)
  imprint(b,x-w*.5,x+w*.5,12.218,end,z+.022)
  if(main<0)plinth(b,x,w,z+.015)
  if(main<0)for(let k=0;k<4;k++){
    const s=k/3
    course(b,x,4.37+s*.249,w+.323-.052*k,.21,z+.324-.061*k,4.68,k%2?lintel:trim)
  }
  if(x===-31.46)outerWest(b)
  if(!b.level)return
  const sign=Math.sign(x)
  if(main<0){
    const single=q===18.66
    const posture=sign<0?(single?'hand':'folded'):(single?'teaching':q===28.52?'hand':'offered')
    if(x===-31.46)figure(b,-31.7274,7.628,z+.332,2.173,.078,'robe',posture)
    else{
      const attendant=x+(single?sign*.214:0)
      b.shaft(attendant,7.13,z+.203,[[0,.103],[.325,.251],[.557,.304],[.698,.24],
        [.779,.348],[.843,.388],[.963,.336]],7,marble)
      figure(b,attendant,8.083,z+.298,2.153,-sign*.104,'robe',posture)
      for(const s of [-1,1]){
        const u=attendant+s*.809
        b.pin(u,5.109,z+.086,7.445,.052,.053,trim,5)
        b.pin(u,7.317,z+.112,5.047,.087,.061,lintel,5)
        if(b.level===2)bud(b,attendant+s*.212,7.365,z+.422,.152)
      }
      b.box(attendant,6.704,z+.056,1.671,.099,.431,trim,CAND)
      b.box(attendant,6.867,z+.078,1.717,.122,.475,lintel,CAND)
    }
  }
  for(const k of [-1,1]){
    const u=x+k*(w*.5-(main<0?.23:.392))
    b.pin(u,7.908,z,end-7.904,.119,.104,trim,5)
    b.pin(u,7.822,z+.082,8.58,.153,.115,lintel,6)
    finial(b,u,13.379,z+.061,3,.206)
    if(b.level===2)finial(b,u,14.34,z+.056,2.14,.121)
    if(main>=0)continue
    // The north-west support straddles the corner. Its west and north
    // silhouettes are the same man, seen from the two different streets.
    if(x===-31.46&&k<0)continue
    b.shaft(u,4.944,z+.177,[[0,.221],[.102,.298],[.166,.27],[.212,.307]],6,trim)
    const pose=k<0?'carryL':'carryR'
    b.at(u,5.145,z+.273,k*.146,v=>figure(v,0,0,0,2.483,0,'atlas',pose),.836,1,.957)
    b.shaft(u,7.611,z+.17,[[0,.248],[.123,.328],[.195,.311],[.344,.191],[.392,.239]],6,marble)
  }
  if(returns)return
  for(const y of [25.02,32.9,46.88]){
    if(y>h+.8)continue
    const n=h>36?2:1
    course(b,x,y-.016,w+.184,.326,z+.233,4.12,trim)
    for(let i=-n;i<=n;i++){
      const cx=x+w*i/(2*n+1)
      const a=.462*w/(2*n+1)
      const paths=[[cx-a,y+.326],[cx,y+3.64],[cx+a,y+.326]]
      b.band(paths,z+.073,.119,.39,trim)
      if(b.level>1){
        bud(b,cx,y+3.48,z+.163,.168)
        b.band(arch(cx,y-.908,a*1.76,.627,4),z+.121,.061,.279,lintel)
      }
    }
  }
}
function pediment(b,x,w,y,rise,z,round){
  const half=w*.5
  const p=round?curve([x-half,y],[x-.235*w,y+rise*1.362],[x+.235*w,y+rise*1.362],[x+half,y],14):
    [[x-half,y],[x,y+rise],[x+half,y]]
  b.band(p,z,.156,.53,marble)
  b.band(p.map(([x,y])=>[x,y-.23]),z-.069,.112,.403,shade)
  if(b.level>1)b.band(p.map(([x,y])=>[x,y+.162]),z+.064,.037,.613,trim)
}
function gate(b,x,window){
  const w=3.25,h=6.9,apron=3.388,ped=9.145
  // Pilasters and the bronze door sit inside the recessed, shadowed jambs.
  if(Math.abs(x)>20){
    b.box(x,h*.505,.037,w+.43,h*1.012,.173,0x332e27)
    imprint(b,x-w*.5,x+w*.5,0,h,.164,DOOR,0xadb6a9)
    if(b.level)b.box(x,h*.481,.178,.052,.973*h,.064,0x363e39,METAL)
  }else b.repeat('开启侧门'+Math.sign(x),x,0,0,0,v=>sideRecess(v,x<0))
  b.repeat('西面圆拱窗 '+window.id,x,0,0,0,v=>{
    roundLight(v,window)
    classicalWindow(v)
  })
  if(!b.level)return
  const hinge=2.56
  for(const k of [-1,1]){
    const u=x+k*hinge,wx=.701
    course(b,u,h*.514,wx,1.04*h,.731,.894,marble)
    imprint(b,u-wx*.5,u+wx*.5,2.391,h,.751)
    b.pin(u+k*wx*.46,1.83,.718,h-1.79,.081,.071,trim,6)
    b.pin(x+k*(w*.5+.14),.09,.352,h,.133,.125,lintel,6)
    course(b,u,.837,wx+.312,1.67,.826,1.02,lintel)
    course(b,u,1.821,wx+.243,.255,.886,1.017,trim)
    course(b,u,h+.137,wx+.337,.432,.914,1.058,trim)
    course(b,u,h+.521,wx+.218,.368,.801,.993,shade)
  }
  const rw=4.051
  course(b,x,(ped+h)*.5,rw,ped-h,.571,.794,shade)
  imprint(b,x-rw*.5,x+rw*.5,h,ped,.592)
  course(b,x,h+.24,rw+.46,.186,.871,1.34,trim)
  course(b,x,h+.544,rw+.231,.171,.754,1.078,lintel)
  pediment(b,x,apron*2,ped,1.487,.886,true)
  smallLintel(b,x)
  // The pediment's outer ends in Pa8 lie below the two heads under
  // the projecting sill. The lintel never crosses either face.
  const lower=12.89,upper=18.22,rail=4.783,sy=19.203,rw2=1.259
  pediment(b,x,5.498,sy,1.369,.487,false)
  for(const k of [-1,1])
    b.pin(x+k*(rw2+.227),lower-.25,.18,upper-lower,.118,.11,trim,6)
  course(b,x,lower-1.045,rail,.283,.997,1.03,shade)
  course(b,x,lower-.789,rail+.341,.152,1.126,1.134,trim)
  course(b,x,lower-.085,rail+.078,.096,1.109,.256,trim)
  const n=15
  for(let i=0;i<=n;i++)b.pin(x+rail*(i/n-.5),lower-.73,.914,.647,.066,.052,trim,4)
}
function principal(b){
  mainPortal(b)
  highLight(b,lights.centre[1])
  roundLight(b,lights.centre[0])
  inscription(b)
}
export function westFront(b){
  b.at(0,0,0,-HALF,v=>{
    const columns=[6.15,9.18,18.66,28.52,31.46]
    const top=[46.351,46.351,32.89-wingDrop,24.67,24.67]
    seats(v,imprint,0,16.531,0,screenBase,2.2,5.133,2.33,screenBase-.003,lights.centre)
    // Keep the sill open. A continuous base course hid the bronze
    // inscription at the centre and the feet of the two outer doors.
    for(const side of [-1,1])plinth(v,side*3.882,2.536,.047)
    v.repeat('中门石雕',0,0,0,0,principal)
    v.repeat('西面北花窗',lights.north[1].axis,0,0,0,t=>highLight(t,lights.north[1]))
    v.repeat('西面南花窗',lights.south[1].axis,0,0,0,t=>highLight(t,lights.south[1]))
    v.repeat('西面山花',0,0,0,0,westArcades)
    screenCrowns(v)
    v.repeat('西面山花侧垛',0,0,0,0,westReturns)
    v.repeat('西面双排浮雕',0,0,0,0,t=>westPanels(t,columns))
    v.repeat('西门两侧的双垛',0,0,0,0,t=>{pierPair(t,-1);pierPair(t,1)})
    for(const s of [-1,1]){
      for(let j=0;j<5;j++)jambGroup(v,s*columns[j],j===2?3.142:2.985,top[j])
      const a=s<0?lights.north:lights.south,c=s<0?lights.left:lights.right
      const x=a[0].axis,outer=c[0].axis
      seats(v,imprint,outer,7.78,0,23.492,2.104,3.89,2.331,23.486,c)
      seats(v,imprint,x,7.021,6.899,sideBase,2.184,3.48,6.9,sideBase-.003,a)
      for(const sign of [-1,1]){
        const mid=x+sign*2.567
        v.box(mid,3.45,-1.092,1.883,6.9,2.184,marble)
        plinth(v,mid,1.68,.047)
        imprint(v,mid-.929,mid+.929,2.331,6.904,.032)
      }
      for(const side of [-1,1])plinth(v,outer+side*2.741,2.0,.047)
      gate(v,x,a[0])
      gate(v,outer,c[0])
      // The outermost small windows retain their lower course of eaves.
      {
        const u=23.54,y=23.556,w=7.124,n=6
        eaves(v,u*s,y,.047,w,n)
        const step=w/n
        for(let i=0;i<n;i++){
          const rel=1-(i+.5)/n
          const height=3.9+rel*7.6
          const z=s*(u-w/2+(i+.5)*step)
          if(height>4.3){
            v.box(z,y+(height-4)*.5,.097,step*.938,height-4,.319,marble)
            if(v.level)v.band(arch(z,y+.682+height*.21,step*.823,.9,3),.306,.085,.212,trim)
          }
          crest(v,z,y+Math.max(0,height-4),.112,step,Math.min(4,height),1)
        }
      }
    }
  })
}
