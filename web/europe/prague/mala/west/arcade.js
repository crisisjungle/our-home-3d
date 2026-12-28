import {frame,mix,lerp} from '../../vitus/mesh.js'
import {bays,piers,behind,bollards,face} from './profile.js'
import {mint,patch,slot} from './relief.js'

const sill=[14.248,13.911,13.628,13.009,12.713,12.423,12.117,11.784,11.474,11.288]
const foot=[14.72,14.536,14.201,13.82,13.478,13.24,12.969,12.56]
const levels=[16.32,16.27,16.19,16.14,16.15,16.142,16.13,16.12]
const cornice=17.714
const balcony=16.364

function front(b,F,i){
  const w=F.w,h=levels[i]
  const d=foot[i]
  b.panel('ashlar',F,0,w,sill[i]-.778,d,0,.648)
  // Each coursed plaster joint follows the projection around the pier,
  // not a globally tiled rectangle. Continue the courses up the tower.
  const step=.309
  const top=cornice
  for(let y=h;y>d;y-=step){
    const from=Math.max(d,y-step)
    b.grid('westParts',2,1,(s,t)=>F(s*w,mix(from,y,t),0),
      (s,t)=>slot('pier',s,.079+.148*(1-t)),.995)
  }
  if(i===7){
    for(let y=h;y<top;y+=step){
      b.grid('westParts',2,1,(s,t)=>F(w*s,mix(y,Math.min(y+step,top),t)),
        (s,t)=>slot('pier',s,.079+.148*(1-t)),.967)
    }
    return
  }
  b.grid('westParts',2,1,(s,t)=>F(w*s,mix(h,top,t)),
    (s,t)=>slot('pier',s,.884-.76*t),1)
  b.prism('stucco',F,-.079,w+.079,h-.178,h-.09,-.056,.086,mint)
  b.prism('stucco',F,-.132,w+.132,h-.09,h+.065,-.06,.143,mint)
  b.prism('stucco',F,-.071,w+.071,h+.064,h+.106,-.048,.096,mint)
}

function supports(b){
  for(const [i,plan] of piers.entries()){
    for(let j=0;j<plan.length;j++){
      const F=frame(plan[j],plan[(j+1)%plan.length])
      if((i<7&&j===0)||(i===7&&j<5)){
        front(b,F,i)
        continue
      }
      if((i===7&&j>=5&&j<=6)||(i===8&&(j<=1||j===7))){
        for(let y=10.824;y<balcony;y+=1.717){
          const upper=Math.min(balcony,y+1.717)
          patch(b,'ashlar',F,0,F.w,y,upper,0,j===0?.953:.848)
        }
        continue
      }
      const yellow=i>=8||(i===7&&j<10),light=yellow?.741:.862
      b.panel('stucco',F,0,F.w,sill[i]-.81,yellow?balcony:cornice,0,yellow?light:[.961,1.092,1.449])
      const h=yellow?14.232:i===7?15.16:i<=1?16.271:i===2&&j===3?16.192:i<4?14.874:15.166
      b.panel('ashlar',F,0,F.w,sill[i]-.687,sill[i]+.493,.009,light*.815)
      b.prism('ashlar',F,0,F.w,h-.102,h+.06,-.032,.04,light*1.064)
    }
  }
  for(const [name,i,s,w,y,h] of [['six',1,.696,.306,16.845,.235],['eighteen',2,.15,.274,16.843,.204]]){
    const F=frame(piers[i][0],piers[i][1])
    patch(b,name,F,s*F.w-w/2,s*F.w+w/2,y-h/2,y+h/2,.025,.997)
  }
  patch(b,'tablet',frame(bays[2].left,bays[2].right),1.084,1.524,16.734,16.906,.033,.981)
  // Dark shield on the eastern jamb of the entrance. S12 also shows
  // a round lower sign absent from both 2017 views, so it is omitted.
  const shield=frame(...piers[6].slice(0,2))
  const mid=shield.w*.5
  b.grid('westParts',8,2,(s,t)=>shield(mid+(s-.5)*.279,13.963-
    (.485-.302*(2*s-1)**2)*t,.046),(s,t)=>slot('badge',s,t*(1-.622*(2*s-1)**2)),.89)
  patch(b,'sign',shield,mid-.082,mid+.058,15.369,15.505,.018,.969)
  b.line('iron',shield(mid,13.381,.014),shield(mid,13.554,.041),.016,5,.587)
  // The small stone traffic guards belong only to the red entrance.
  for(const [i,[x,z]] of bollards.entries()){
    b.lathe('limestone',x,[12.31,12.078][i],z,[[0,.267],[.117,.254],[.783,.185],[.85,.139],
      [.872,.105],[.906,.128],[.976,.174],[1.046,.179],[1.114,.151],[1.189,.071],[1.204,0]],10,.756)
  }
  b.rail('oxide',[face(-528.055,18.998,.152),face(-528.004,17.703,.286),
    face(-528.006,17.499,.144),face(-528.008,11.877,.141)],.062,7,.689)
}

function arches(b){
  for(const [i,{left,right,backL,backR,spring,crown}] of bays.entries()){
    const F=frame(left,right),G=frame(backL,backR)
    // In B16 the plaster meets the *front* corner of the stone facing.
    // Keep the jamb and kerb coordinates exactly as surveyed below.
    const cheek=i===7?frame(piers[7][6],piers[8][0]):i===8?frame(piers[8][1],right):F
    const lipDepth=i>=7?.083:0
    const s=t=>.5-.5*Math.cos(Math.PI*t)
    const y=t=>spring+(crown-spring)*Math.sin(Math.PI*t)
    const p=(t,d=0)=>cheek(cheek.w*s(t),y(t),d+lipDepth)
    const q=t=>G(G.w*s(t),y(t))
    const lip=i<7?cornice:balcony
    b.grid(i<7?'stucco':'plaster',22,2,(u,v)=>cheek(cheek.w*s(u),mix(y(u),lip,v),lipDepth),null,i>=7?[1.094,1.206,1.423]:.948)
    b.grid('vault',22,3,(u,v)=>lerp(q(u),p(u),v),null,(u,v)=>.185+.311*v*v)
    b.grid('vault',22,2,(u,v)=>G(G.w*s(u),mix(y(u),lip,v)),null,[.54,.594,.699])
    if(i<7){
      // The last four outer arches are much taller than the actual
      // openings. Preserve the broad infill seen above the intrados.
      const l=levels[i],r=levels[i+1]
      const rim=(t,h=0,d=.128)=>F(F.w*s(t),
        mix(l,r,t)+(17.518-mix(l,r,t))*Math.sin(Math.PI*t)+h,d)
      b.grid('stucco',24,1,(u,v)=>rim(u,(v-.5)*.165,.095),null,mint)
      for(const [h,d,width] of [[-.064,.112,.041],[.077,.152,.064]]){
        b.rail('stucco',Array.from({length:25},(_,j)=>rim(j/24,h,d)),width,5,mint)
      }
      const a=F.w/2
      b.prism('stucco',F,a-.143,a+.143,17.411,17.666,-.01,.216,mint)
    }else{
      for(const [u,v] of [[0,0],[F.w,cheek.w]]){
        const A=cheek(v,spring,lipDepth),B=F(u,spring)
        b.face('plaster',B,A,cheek(v,lip,lipDepth),F(u,lip),.771)
      }
      for(const [a,c] of [[-.093,.049],[F.w-.049,F.w+.104]]){
        b.prism('sandgold',F,a,c,spring-.121,spring+.06,-G.w*.232,.009,.845)
      }
    }
  }
}

// Groins meet along four elliptical diagonals. Keep a separate strip
// of normals for each side of a crease. The transverse arch heights
// are estimated from the registered S29 view down the passage.
function vaults(b){
  const limits=[-563.818,-559.092,-553.755,-545.96,-540.643,-536.174,-531.8,-526.411,-520.974,-517.038]
  const z=[-235.709,-235.191,-234.512,-233.641,-233.393,-233.198,-233.012,-233.157,-232.921,-232.822]
  const rear=[-563.701,-559.11,-553.67,-545.72,-540.647,-536.319,-532.172,-526.443,-520.967,-517.065]
  const rises=[17.574,17.574,17.027,16.968,16.887,16.954,16.98,16.049,16.049]
  const spring=[16.216,16.216,14.72,15.123,15.123,15.123,15.123,14.219,14.219]
  const edge=(i,s,t)=>{
    const x=mix(limits[i],limits[i+1],s)
    const u=mix(rear[i],rear[i+1],s)
    const [a,c]=[bays[i].backL,bays[i].backR]
    const front=x<a[0]?mix(z[i],a[1],(x-limits[i])/(a[0]-limits[i])):
      x>c[0]?mix(c[1],z[i+1],(x-c[0])/(limits[i+1]-c[0])):mix(a[1],c[1],(x-a[0])/(c[0]-a[0]))
    return [mix(u,x,t),mix(behind(u)-.023,front+.004,t)]
  }
  const sector=(i,side,sign,s,t)=>{
    const a=-Math.cos(Math.PI*s)
    const q=sign*mix(1,Math.abs(a),t)
    const [x,v]=edge(i,.5+.5*(side?q:a),.5+.5*(side?a:q))
    // Equal spring levels share a complete transverse arch, avoiding a
    // visible step across the centre of the plastered ceiling.
    const j=i+sign
    const height=side&&spring[i]===spring[j]?mix((rises[i]+rises[j])*.5,rises[i],t):rises[i]
    return [x,mix(spring[i],height,Math.sin(Math.PI*s)),v]
  }
  for(let i=0;i<bays.length;i++){
    for(const side of [true,false])for(const sign of [-1,1]){
      b.grid('vault',20,3,(s,t)=>sector(i,side,sign,s,t),null,(s,t)=>{
        const daylight=side?.5-.5*Math.cos(Math.PI*s):.5+sign*(1-t)*.5
        const q=.491+.196*daylight+.086*Math.sin(s*Math.PI)-.031*t
        return [q*.984,q*1.234,q*1.589]
      })
    }
    if(i&&spring[i]!==spring[i-1]){
      b.grid('vault',20,1,(s,t)=>lerp(sector(i-1,true,1,s,0),sector(i,true,-1,s,0),t),null,.461)
    }
    // Close the cover, including the depth step from the terrace to
    // the taller cornice. This stays behind the top of the opening.
    const cap=i<7?17.66:16.134
    b.grid('vault',8,3,(s,t)=>{
      const [x]=edge(i,s,1),p=behind(x)-.08
      const f=i<7?face(x,0)[2]:-232.201+.058*(x+524.813)
      return [x,cap,mix(p,f-.066,t)]
    },null,.221)
  }
  b.grid('vault',1,2,(s,t)=>[-526.411,mix(16.1,17.695,s),mix(-236.601,-233.103,t)],null,.234)
  b.panel('vault',frame([-563.702,-238.996],[-563.942,-235.702]),0,3.405,14.029,17.796,0,.316)
}

export function arcade(b){
  supports(b)
  arches(b)
  vaults(b)
}
