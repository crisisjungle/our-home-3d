import {northWindow,northPaving} from './north.js'
import {west} from './west.js'
import {frame,lerp} from './mesh.js'
import {nave,choir,half,aisle,innerApse,outerApse,chapelRadius} from './plan.js'
import {arcade,archivolt,balustrade,clerestory,clusteredPier,cornice,windowBay} from './stone.js'
import {roof,quadripartite,rectPlan} from './vaults.js'

const stone=[4.04,6.74]
const front=(x,z,X,Z)=>frame([x,z],[X,Z])
const naveWindows=[['beatitudes','schwarz','mucha'],['pentecost','sepulchre','thun']]

function paving(b,shape,level=0,key='tiles',pitch=5){
  const [a,p,c,d]=shape
  b.grid(key,10,10,(u,v)=>{
    const q=lerp(lerp(a,p,u),lerp(d,c,u),v)
    return [q[0],level,q[1]]
  },(u,v,q)=>[(q[0]-23.92)/pitch,1-(q[2]+2.26)/pitch])
}

function aisleBay(b,a,e,sign){
  const s=sign
  const floor=rectPlan(a,s*half,e,s*aisle)
  quadripartite(b,floor,8.58,12.69,13.42,{diamond:e-a>9})
  const edge=sign<0?front(a,-half,e,-half):front(e,half,a,half)
  const shields=a===62.65&&s<0
  // The first north spandrel carries the three vertically stacked
  // arms next to the crossing pier, shown in C10 and N10.
  arcade(b,edge,shields?{r:2.17,apex:12.87}:undefined)
  clerestory(b,edge,{choir:a>62,heraldry:a>62&&!shields?'crests':null})
  const end=front(e,s*half,e,s*aisle)
  arcade(b,end,{spring:8.61,apex:12.47,top:13.38,secondary:true})
}

function room(b,a,e,s,outer,pane,options={}){
  const {open=true,r=0,low=2.5,high=12.26,leaves=6}=options
  const shape=rectPlan(a,s*aisle,e,s*outer)
  paving(b,shape)
  const f=s<0?front(a,-aisle,e,-aisle):front(e,aisle,a,aisle)
  const wall=s<0?front(a,-outer,e,-outer):front(e,outer,a,outer)
  if(open)arcade(b,f,{spring:8.53,apex:12.32,secondary:true})
  else b.prism('ashlar',f,0,f.w,0,14.11,-.4,.17,.89,stone)
  for(let x of [a,e]){
    const g=front(x,s*aisle,x,s*outer)
    if(x!==70||s<0)b.prism('ashlar',g,0,g.w,0,13.92,-.255,.255,.87,stone)
    if(open) {
      const wallX=x===70&&s>0?70.32:x
      b.post('trim',wallX,s*outer,.206,0,8.86,10)
      b.post('block',wallX,s*(outer-.36),.222,0,9.45,10)
    }
  }
  if(pane)windowBay(b,wall,pane,{lo:low,spring:8.61,apex:high,
    top:13.62,r:r||Math.min(2.54,wall.w*.411),leaves})
  else b.prism('ashlar',wall,0,wall.w,0,13.86,-.32,0,.94,stone)
  quadripartite(b,shape,8.55,12.55,13.22)
  if(open)cornice(b,wall,low-.26,.33,.08)
}

function sideChapelWalls(b){
  for(let s of [-1,1]){
    for(let i=0;i<3;i++){
      const a=nave[i],e=nave[i+1],name=naveWindows[s<0?0:1][i]
      room(b,a,e,s,20.05,name,{low:i===2?2.4:2.59})
    }
    // The western extension abuts the south tower and sacristy. These
    // smaller rooms have closed doors and no public through route.
    for(let i=3;i<5;i++){
      const a=nave[i],e=nave[i+1]
      const side=s<0?front(a,-aisle,e,-aisle):front(e,aisle,a,aisle)
      b.prism('ashlar',side,0,side.w,0,14.1,-.52,0,.90,stone)
      if(i===3||s<0){
        const width=i===4?2.58:1.62
        const g=side.sub(side.w*.5-width*.5,side.w*.5+width*.5,.117)
        b.panel('oakDark',g,0,g.w,0,3.23,.0,.61)
        b.prism('trim',g,-.16,g.w+.16,3.19,3.51,-.07,.17)
        for(const u of [0,g.w])b.line('trim',g(u,0,.1),g(u,3.33,.1),.126)
      }
    }
  }
  room(b,62.65,70,-1,21.27,'clerestory',{low:3.16,leaves:4})
  for(const [a,e] of [[70,77],[77,84]]){
    const side=front(a,-aisle,e,-aisle)
    b.prism('ashlar',side,0,side.w,0,14,-.3,.02,.83,stone)
    if(a===70){
      b.prism('oakDark',side,2.46,4.58,0,3.62,.02,.13)
      archivolt(b,side,1.21,0,2.81,3.94,.19,.144)
    }
  }
  for(let i=2;i<5;i++){
    room(b,choir[i],choir[i+1],1,19.54,i===2?'clerestory':'sideGlass',{leaves:i===2?4:3})
  }
  for(let i=3;i<5;i++)room(b,choir[i],choir[i+1],-1,19.34,'sideGlass',{leaves:3})
  room(b,70,77,1,21.8,'andrew',{leaves:6})
}

function radiatingChapel(b,i){
  const a=outerApse[i],d=outerApse[i+1]
  const [p,q,r,s]=chapelRadius[i]
  const middle=lerp(p,s,.5),line=frame(a,d)
  const panel=i===2?'sideGlass':i===1?'baptist':'lowerPane'
  arcade(b,line,{spring:8.58,apex:12.40,top:13.93,secondary:true})
  const chain=[a,p,q,r,s,d]
  const centre=lerp(lerp(a,d,.5),middle,.62)
  for(let k=0;k<chain.length-1;k++){
    const A=chain[k],B=chain[k+1],f=frame(A,B)
    if(k===0||k===4)b.prism('block',f,0,f.w,0,13.78,-.43,.04,.88,stone)
    else if(i===1&&k===2){
      windowBay(b,f,'sideGlass',{r:f.w*.416,lo:3.0,spring:9.14,apex:11.22,leaves:3})
      b.panel(panel,f,.33,f.w-.33,3.05,4.82,.23)
    }else{
      windowBay(b,f,i===2&&k===2?'sideGlass':'clerestory',{r:f.w*.39,
        lo:3.13,spring:8.78,apex:11.71,leaves:2})
    }
    b.post('trim',A[0],A[1],.212,0,8.74,8)
  }
  for(let j=0;j<chain.length;j++){
    const a=chain[j],p=chain[(j+1)%chain.length]
    const at=(t,v)=>{
      const pt=lerp(centre,lerp(a,p,t),v)
      const h=13.11-v**3*(4.63-3.96*Math.sqrt(Math.max(0,1-(t*2-1)**2)))
      return [pt[0],h,pt[1]]
    }
    b.grid('lime',10,8,at,(u,v,p)=>[p[0]/3,p[2]/3])
    b.rail('rib',Array.from({length:12},(_,k)=>at(0,k/11)),.086)
    b.face('tiles',[...a.slice(0,1),0,a[1]],[p[0],0,p[1]],[centre[0],0,centre[1]],null,1,
      [a,p,centre].map(([x,z])=>[(x-23.92)/5,1-(z+2.26)/5]))
  }
}

function chancel(b) {
  for(let i=0;i<5;i++){
    const f=frame(innerApse[i],innerApse[i+1])
    arcade(b,f,{spring:8.84,apex:11.78})
    const k=i-1,coloured=k>=0&&k<=2
    clerestory(b,f,{choir:true,centre:i===2,pane:coloured?'east'+k:'clerestory',
      subpane:coloured?'low'+k:'lowerPane',heraldry:[null,'textNorth',null,'textSouth',null][i]})
    const bay=[innerApse[i],innerApse[i+1],outerApse[i+1],outerApse[i]]
    quadripartite(b,bay,8.6,11.84,12.71,{diamond:true})
    paving(b,bay)
    radiatingChapel(b,i)
  }
  paving(b,[innerApse[0],innerApse[1],innerApse[4],innerApse[5]])
  paving(b,[innerApse[1],innerApse[2],innerApse[3],innerApse[4]])
}

function transept(b) {
  for(const s of [-1,1]){
    const end=s<0?-21.86:25.89
    const a=48.55,d=62.65,last=s<0?62.65:59.35
    paving(b,rectPlan(a,aisle*s,last,end))
    for(const x of [a,d]){
      const f=front(x,s*half,x,end)
      const boundary=frame(f.plan(7.17),f.b)
      if(x!==d||s<0)b.prism('ashlar',boundary,0,boundary.w,0,14.3,-.26,.26,.80,stone)
      const inside=(x===d&&s>0)||(x===a&&s<0)?f:f.sub(f.w,0)
      if(s<0){
        const first=x===a?inside.sub(0,7.17):inside.sub(f.w-7.17,f.w)
        const second=x===a?inside.sub(7.17,inside.w):inside.sub(0,inside.w-7.17)
        b.prism('ashlar',first,0,first.w,13.25,14.35,-.26,.24,.94,stone)
        clerestory(b,first,{pane:'clerestory',subpane:'lowerPane'})
        b.prism('ashlar',second,0,second.w,13.25,33.5,-.26,.24,.95,stone)
        cornice(b,second,19.03,.37)
        b.post('column',x,end,.48,0,23.8)
        continue
      }
      b.prism('ashlar',inside,0,f.w,13.25,33.5,-.26,.24,.83,stone)
      cornice(b,inside,14.37)
      balustrade(b,inside,14.49,.46)
      for(let j=0;j<2;j++){
        const f2=inside.sub(j*f.w*.5,(j+1)*f.w*.5,.266)
        b.panel('galleryNorth',f2,.18,f2.w-.18,15.1,18.93,.01,.72)
        b.line('trim',f2(.37,14.53,.27),f2(.37,23.34,.27),.14)
        archivolt(b,f2,f2.w*.415,18.87,23.24,28.25,.03,.12)
      }
      cornice(b,inside,18.97,.46)
      b.post('column',x,end,.48,x===d&&s>0?13.19:0,23.8)
    }
    if(s<0){
      const f=front(a,end,d,end)
      northWindow(b,f)
    }else{
      const f=front(d,end,a,end)
      windowBay(b,f,'judgment',{base:13.20,lo:14.23,spring:23.77,apex:29.61,top:33.39,r:5.37,leaves:6,steps:3})
      cornice(b,f,14.02)
      balustrade(b,f,13.54,.5,true)
      const base=front(last,end,a,end)
      b.prism('ashlar',base,0,base.w,0,13.31,-.3,.12,.96,stone)
      b.prism('oakDark',base,3,base.w-3,0,5.8,.13,.23)
      b.line('trim',base(base.w/2,0,.31),base(base.w/2,5.8,.31),.135)
      for(const x of [base.w*.27,base.w*.73]){
        b.post('trim',...base.plan(x,.18),.18,0,9.18)
      }
      archivolt(b,base,2.35,0,5.69,7.95,.38,.185)
    }
  }
}

export function shell(b,piers){
  for(let s of [-1,1]) {
    for(const row of [nave,choir])for(let i=1;i<row.length;i++)aisleBay(b,row[i-1],row[i],s)
    // The south side is open in front of St Wenceslas (ARÚP fig. 124).
    if(s<0)arcade(b,front(62.65,half*s,62.65,aisle*s),{spring:8.61,apex:12.47,top:13.38,secondary:true})
  }
  for(const args of piers)clusteredPier(b,...args)
  for(let i=0;i<14;i++){
    const x=i*7
    for(let j=0;j<4;j++){
      const z=(j-2)*aisle*.5
      if(j===0&&x<62.65&&x+7>48.55){
        if(x<48.55)paving(b,rectPlan(x,z,48.55,z+aisle*.5))
        if(x+7>62.65)paving(b,rectPlan(62.65,z,x+7,z+aisle*.5))
      }else paving(b,rectPlan(x,z,x+7,z+aisle*.5))
    }
  }
  northPaving(b)
  west(b)
  sideChapelWalls(b)
  chancel(b)
  transept(b)
  roof(b)
}
