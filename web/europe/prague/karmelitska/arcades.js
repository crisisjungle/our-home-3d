// South side of Malostranské náměstí. u increases uphill (west) and
// the street is at positive depth. Keep each original eave as a local
// survey axis. Do not interpolate in a single straight world frame.
import {frame,mix} from '../vitus/mesh.js'
import {M,local,shift,patch,uv as atlasUV,shell,band,block,rgb,tint,line,recess,quoin,profile,taper,
  iron,white,sand,sand2,stone,metal,dark,oak,shadow,clay} from './stone.js'
import {openwork} from './nine.js'
import {nineRoof} from './nine-roof.js'
import {innFront,innMeasure,innRoof} from './inn.js'
import panels from './panels.json'
import data from './arcades.json'
export const houses=data.map((record,i)=>{
  const baseLine=frame(record.start,record.end)
  const f=shift(baseLine,record.d)
  const colour=rgb([0xe0cec5,0xb1aa9f,0xc7a681,0xdacebf,0xc1b297,0xd1d0cf][i])
  const edge=rgb([0xba7960,0xb1a599,0xb58c5b,0xd2c3ad,0xaa9776,0xbfbab6][i])
  const h={...record,no:i+5,f,baseLine,w:baseLine.w,colour,edge}
  return h.no===10?innMeasure(h):h
})
const A='arcade'
const rear=-3.419
const check=(x,z)=>x>=-633.154&&x<=-564.267&&z>=-135.479&&z<=-125.362
function free(x,z){
  for(const h of houses){
    const [u,d]=local(h.baseLine,x,z)
    if(h.no===10&&u>=7.267&&u<h.w+.356&&d>=-3.574&&d< -2.011)return true
    if(u<-.146||u>h.w+.146||d< -3.127||d>.105)continue
    if(h.no===5&&u<.288)continue
    if(d< -1.489){
      if(h.no===10&&u>h.w-1.084)continue
      return true
    }
    for(const [m,r,s,y]of h.arches){
      if(Math.abs(u-m)<r-.29&&s+(y-s)*Math.sqrt(Math.max(0,1-((u-m)/r)**2))>
        mix(h.datum[1],h.datum[2],u/h.w)+2.042)return true
    }
  }
  return false
}
export function karmelitskaWalk(x,z,walk){
  return check(x,z)&&free(x,z)?walk(x,z):null
}
export function pierBlocked(x,z){
  if(!check(x,z)||free(x,z))return false
  for(const h of houses){
    const [u,d]=local(h.baseLine,x,z)
    if(h.no===10&&u>-.151&&u<h.w+.369&&d> -1.714&&
       ((u<1.266&&d<.889)||(u>7.449&&d<.542)))return true
    if(u>=-.09&&u<=h.w+.09&&d<.054&&d> -3.574)return true
  }
  return false
}
function uv(h,x,y){
  const [u,v,w,t]=panels['s'+h.no]
  return [(u+.5+Math.min(w-1,Math.max(0,50*x)))/2048,
    (v+.5+Math.min(t-1,Math.max(0,t-(y-h.base)*50)))/2048]
}
function rect(b,h,l,r,lo,hi,d=0,shade=1){
  if(r-l<.001||hi-lo<.001)return
  const pos=(u,v)=>[mix(l,r,u),mix(lo,hi,v)]
  b.grid(A,1,1,(u,v)=>h.f(...pos(u,v),d),(u,v)=>uv(h,...pos(u,v)),shade)
}
function plate(b,f,key,x,w,y,h,d,level=1){
  const [u,v,n,t]=panels[key]
  b.grid(A,1,1,(a,c)=>f(x+(a-.5)*w,y+c*h,d),
    (a,c)=>[(u+.5+(n-1)*a)/2048,(v+.5+(t-1)*(1-c))/2048],level)
}
function step(b,h,a,e,y,t,p,shade=.96){
  const {f,edge}=h
  b.face(M,f(a,y),f(e,y),f(e,y,p),f(a,y,p),tint(edge,.507))
  b.face(M,f(a,t,p),f(e,t,p),f(e,t),f(a,t),edge)
  for(const u of [a,e])b.face(M,f(u,y),f(u,t),f(u,t,p),f(u,y,p),tint(edge,.659))
  rect(b,h,a,e,y,t,p,shade)
}
function contour(b,h,path,thickness,depth){
  const {f}=h
  const levels=[[-thickness,0],[-thickness,depth*.61],[-.664*thickness,depth],
    [-.273*thickness,depth],[0,depth*.742],[.003,0]]
  const pt=(i,j)=>[path[i][0],path[i][1]+levels[j][0]]
  b.grid(A,path.length-1,levels.length-1,
    (u,v,i,j)=>f(...pt(i,j),levels[j][1]),
    (u,v,p,i,j)=>uv(h,...pt(i,j)),(u,v,p,i,j)=>[.52,.658,.973,1,1,.935][j])
}
// All sashes sit behind real jambs. The sampled photographs include
// the carved stone, individual muntins and their different curtains.
function sashes(b,h,l=0,r=h.w){
  const {f,rows,w,colour,edge,no}=h
  for(const [j,[lo,hi,a,xs]]of rows.entries()){
    const low=j?(.5*(lo+rows[j-1][1])):Math.max(...h.arches.map(p=>p[3]))+.119
    const high=j===rows.length-1?h.height:.5*(hi+rows[j+1][0])
    let u=l
    for(const [k,x]of xs.entries()){
      const left=x-a,right=x+a
      rect(b,h,u,left,low,high)
      rect(b,h,left,right,low,lo)
      rect(b,h,left,right,hi,high)
      recess(b,f,x,a,lo,hi,.012,-.147,tint(colour,.593))
      rect(b,h,left,right,lo,hi,-.146,.924)
      // Light projecting sill on both the full and attic lights.
      step(b,h,left-.134,right+.134,lo-.106,lo+.005,.134)
      if(no!==7||j||k!==2){
        b.face(M,f(x-.012,lo,-.121),f(x+.012,lo,-.121),f(x+.012,hi,-.121),
          f(x-.012,hi,-.121),tint(no<7?stone:white,.763))
      }else{
        // The right sash is open towards the camera in the source.
        const panel=frame(h.baseLine.plan(left,h.d),h.baseLine.plan(left-.394,h.d+.353))
        line(b,panel,0,lo,panel.w,lo,.014,.021,white,4)
        line(b,panel,0,hi-.435,panel.w,hi-.435,.014,.021,white,4)
        line(b,panel,panel.w,lo,panel.w,hi-.435,.014,.026,white,4)
      }
      if(no===6&&j<2||no===9&&!j){
        const top=hi+(no===6?.937:.916)
        const rise=(k+j)%2?.219:.331
        const path=[[-.927,0],[-.736,.018],[-.447,.096],[0,rise],[.447,.096],[.736,.018],[.927,0]]
        contour(b,h,path.map(([dx,v])=>[x+dx,top+v]),.131,.188)
      }
      if(no===5&&!j||no===8&&!j){
        const y=hi+.585
        step(b,h,left-.407,right+.407,y,y+.147,.179)
        for(const s of [-1,1])taper(b,f,x+.675*s,
          [[y-.345,.047,.047],[y-.152,.081,.137],[y,.125,.172]],0,tint(edge,.921))
      }
      u=right
    }
    rect(b,h,u,r,low,high)
  }
  for(const t of h.ledges){
    const strong=t>h.height-.375||Math.abs(t-25)<.01||Math.abs(t-26.799)<.003
    const d=strong?.385:.132
    contour(b,h,[[l,t-.011],[r,t-.011]],strong?.228:.102,d)
  }
  if(no===8){
    for(let i=0;i<19;i++)block(b,f,.348+i*.592,.136,25.401,25.748,.003,.156,edge)
  }
  if(no===7){
    for(const x of [.432,2.467,4.505,6.265]){
      step(b,h,x-.135,x+.135,18.129,21.645,.083)
      step(b,h,x-.153,x+.153,22.13,25.648,.091)
    }
  }
  if(no===6||no===9){
    for(const s of [.228,h.w-.229]){
      // Keep the end pilaster off the west sash. The missing 2015
      // corner had been painted across the terminal 15 cm of glass.
      const l=no===9&&s>1?14.139:s-.225
      step(b,h,l,s+.221,h.ledges[0],h.height,.061)
    }
    for(const u of no===6?[4.713,8.947]:[4.755,10.35]){
      const lo=no===6?20.281:21.746
      line(b,f,u,lo,u,lo+1.45,.143,.024,metal)
      b.ring(M,f,u,lo+.677,.132,.104,.016,12,metal)
    }
  }
}
function roofEdge(b,h){
  const {f,w,no,height,edge,colour}=h
  if(no===6){
    // Three small rectangular lights in the steep tile strip.
    const face=(u,y,d=0)=>f(u,y,.18-.426*(y-height)+d)
    b.grid('clay',1,1,(u,v)=>face(u*w,mix(30.76,height,v),.237),
      (u,v)=>[u*w/5.325,v*1.104],.928)
    for(const x of [2.341,6.793,11.296]){
      const g=shift(f,.137)
      block(b,g,x,1.325,28.679,29.728,-.651,.015,sand2)
      b.grid(A,1,1,(u,v)=>g(x+1.222*(u-.5),28.722+.915*v,.022),
        (u,v)=>uv(h,x+1.184*(u-.5),28.846+.856*v))
      block(b,g,x,1.496,29.704,29.841,-.635,.123,metal)
    }
    return
  }
  if(no===9){
    // The pierced parapet is open all the way through above the eave.
    openwork(b,h)
    nineRoof(b,h)
    rect(b,h,5.273,10.359,height,27.052)
  }
  if(no===5||no===9){
    const [x,peak]=h.apex,hw=no===5?4.408:2.54,base=no===5?height:27.048
    const points=[[x-hw,base],[x+hw,base],[x,peak]]
    b.face(A,...points.map(p=>f(...p)),null,1,points.map(p=>uv(h,...p)))
    contour(b,h,[points[0],points[2],points[1]],.144,.184)
    if(no===5)for(const s of [-1,1]){
      const p=x+s*hw
      b.face('clay',f(x,peak+.025,.209),f(p,base+.041,.213),f(p,base-.168,-.457),f(x,peak-.112,-.461),
        .9,[[0,0],[0,hw/2.12],[.13,hw/2.12],[.13,0]])
    }
    if(no===5){
      for(const side of [-1,1]){
        const l=side<0?0:x+hw,e=side<0?x-hw:w
        b.face(M,f(l,height),f(e,height),f(e,height,-1.82),f(l,height,-1.82),edge)
      }
    }
  }
  if(no===10)innRoof(b,h)
}
function arcade(b,h,query){
  const {f,base,baseLine,w,arches,colour,edge,no}=h
  const ceiling=Math.max(...arches.map(a=>a[3]))+.119
  const floorAt=u=>query.walk(...baseLine.plan(u,h.d-.188))
  let start=0
  const inside=rear-h.d
  const pier=(l,r)=>{
    if(r-l<.009)return
    rect(b,h,l,r,base,ceiling)
    block(b,f,(l+r)/2,r-l,base,ceiling-.038,-.886,-.037,tint(colour,.674))
    const y=arches[0][2]
    const sign=(no===5&&l<7.443&&r>7.443)
    if(!sign)band(b,f,l-.063,r+.063,[[y-.099,.024],[y-.032,.102],[y+.063,.101],[y+.11,.004]],edge)
    block(b,f,(l+r)/2,r-l+.022,base,floorAt((l+r)/2)+.171,-.935,.021,tint(edge,.727))
  }
  for(const [k,[x,r,s,t]]of arches.entries()){
    const arc=u=>[x-r*Math.cos(u*Math.PI),s+(t-s)*Math.sin(u*Math.PI)]
    const n=20
    pier(start,x-r)
    start=x+r
    b.grid(A,n,1,(u,v)=>{
      const [a,y]=arc(u)
      return f(a,mix(y,ceiling,v))
    },(u,v)=>{const [a,y]=arc(u);return uv(h,a,mix(y,ceiling,v))})
    b.grid(M,n,1,(u,v)=>f(...arc(u),mix(-.918,.028,v)),null,tint(edge,.524))
    const path=Array.from({length:n+1},(_,i)=>arc(i/n))
    profile(b,f,path,[[0,.029],[.047,.086],[.113,.091],[.132,.007]],edge)
    if(no===5||no===8)taper(b,f,x,[[t-.045,.105,.081],[t+.298,.185,.123],[t+.358,.16,.068]],0,edge)
    for(const side of [-1,1]){
      const u=x+side*r
      b.face(M,f(u,base),f(u,s),f(u,s,-.913),f(u,base,-.913),nullShade(edge))
    }
    // Longitudinal and transverse segments meet above the walk channel.
    // Only the soffit is visible. The facade arches retain their own radii.
    const l=k?(x+arches[k-1][0])*.5:-.068
    const e=k+1<arches.length?(x+arches[k+1][0])*.5:w+.068
    const grade=floorAt(x)
    const vault=(u,v,lift=0)=>{
      const a=mix(l,e,u),d=mix(-.884,inside,v)
      const transverse=s+(t-s)*Math.sqrt(Math.max(0,1-((a-x)/r)**2))
      const longitudinal=grade+1.909+1.215*Math.sin(v*Math.PI)
      return f(a,Math.max(transverse,longitudinal)+lift,d)
    }
    b.grid(M,18,10,(u,v)=>vault(u,v),null,(u,v)=>tint(colour,.347-.181*v))
    // Successive lots rise at different rates. Turn the two edges up
    // into the floor above so the space behind each arch is closed.
    for(const u of [0,1]){
      b.grid(M,10,1,(v,t)=>vault(u,v,1.893*t),null,(v,t)=>tint(colour,.235-.081*v))
    }
    b.grid(M,18,1,(u,v)=>vault(u,0,1.764*v),null,tint(colour,.259))
    if(no===5||(no===9&&k===1)){
      const [a,,z]=f(x,0,inside+.778)
      const y=Math.max(t,grade+3.011)-.434
      b.post(M,a,z,.011,y,y+.712,4,dark)
      const rim=[[-.129,.008],[-.04,.107],[.057,.094],[.109,.021]]
      b.grid('dial',8,3,(u,v,i,j)=>{
        const [h,r]=rim[j]
        return [a+Math.cos(u*2*Math.PI)*r,y+h,z+Math.sin(u*2*Math.PI)*r]
      },()=>atlasUV('lamp',.5,.5),rgb(0xe2b969))
    }
    // Different bays expose different portions of the shops. Avoid
    // repeating a single storefront behind every arch of the same lot.
    const key=({6:['six'],7:['bar'],8:['eightDoor'],9:['nineDoor']})[no]?.[k]
    const mounted=(key,at,w,lo,h,lit=false)=>{
      const y=grade+lo
      block(b,f,at,w+.082,y-.034,y+h+.043,inside-.024,inside+.051,tint(oak,.527))
      if(lit)b.grid('dial',1,1,(u,v)=>f(at+(u-.5)*w,y+h*v,inside+.063),
        (u,v)=>atlasUV(key,u,1-v),.754)
      else patch(b,f,key,at-w*.5,at+w*.5,y,y+h,inside+.063,.767)
    }
    if(no===5){
      mounted(k?'cafeEast':'cafeWest',x-r*.743,.845,.97,1.344)
      if(!k)mounted('cafeFrame',x-.485,.68,1.571,.644)
    }
    if(no===6&&k===1){
      mounted('showcase',x-1.619,1.028,.698,.941)
      block(b,f,x,2.061,grade-.288,grade+1.541,inside-.039,inside+.037,tint(oak,.221))
      mounted('throughSix',x,2.079,1.518,1.194)
    }
    if(no===7)mounted('tap',x-1.524,.596,1.833,.815,true)
    if(no===8&&k===1){
      mounted('litLeft',x-.971,.416,.453,1.966,true)
      mounted('litRight',x+.987,.498,.453,1.989,true)
    }
    if(no===9&&k===0)mounted('glow9',x-.958,.491,1.458,.553,true)
    if(no===9&&k===1)mounted('bar9',x+.198,1.184,.478,1.982,true)
    if(key){
      const width=no===9?1.371:no===7?1.548:1.956
      block(b,f,x,width+.283,grade-.445,grade+2.54,inside-.047,inside+.067,tint(oak,.554))
      plate(b,f,key,x,width,grade+.308,2.087,inside+.079,.596)
      block(b,f,x,width+.087,grade-.382,grade+.325,inside+.034,inside+.096,tint(oak,.448))
    }
  }
  pier(start,w)
  if(no===9){
    // The strip light in the last bay is visible simultaneously from
    // V111 & S117. Its intersection lies behind the usual rear wall.
    const split=10.458
    block(b,f,split*.5-.098,split+.196,base-.495,ceiling+.391,inside-.083,inside,tint(colour,.194))
    block(b,f,(split+w+.196)*.5,w+.196-split,base-.495,ceiling+.391,inside-.861,inside-.778,tint(colour,.137))
    block(b,f,split-.032,.064,base-.495,ceiling+.391,inside-.831,inside,tint(colour,.138))
    // Complete the soffit over the setback. The next house has a
    // deeper arch, so the upright return is enclosed at the join.
    b.grid(M,1,1,(s,t)=>f(mix(split,w+.19,s),18.157,mix(inside-.828,inside+.013,t)),null,tint(colour,.134))
    b.grid(M,1,1,(s,t)=>f(w+.163,mix(base-.307,18.377,s),mix(inside-.837,inside+.043,t)),null,tint(colour,.162))
  }else block(b,f,w/2,w+.392,base-.495,ceiling+.391,inside-.083,inside,tint(colour,.194))
  if(no===5)plate(b,f,'five',7.443,.965,12.934,2.121,.071)
  if(no===7)plate(b,f,'seven',.41,.541,14.964,.852,.087)
  if(no===8){
    step(b,h,4.507,7.261,17.317,17.85,.068)
    plate(b,f,'eight',5.889,2.732,17.33,.476,.077,.92)
    plate(b,f,'wines',5.755,1.036,15.939,1.271,.081)
  }
  if(no===9)plate(b,f,'nine',5.493,.976,14.786,1.338,.08)
}
const nullShade=c=>tint(c,.721)
export function southFacades(b,query){
  for(const [i,h]of houses.entries()){
    if(h.no===10)innFront(b,h,query,plate)
    else{
      sashes(b,h)
      arcade(b,h,query)
    }
    const prev=houses[i-1]
    if(prev){
      const point=(a,y)=>a===prev?prev.f(prev.w,y):h.f(0,y)
      const top=h.no===10?27.217:Math.max(h.height,prev.height)
      b.face(M,point(prev,h.base-.91),point(h,h.base-.91),point(h,top),point(prev,top),h.edge)
      line(b,h.f,.049,h.base+.281,.049,Math.min(h.height,prev.height),.091,.063,metal,6)
    }
  }
}
export function arcadeRoofs(b,h){roofEdge(b,h)}
