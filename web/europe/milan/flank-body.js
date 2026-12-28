// Veneranda Fabbrica, two north rows, the ridge and its three opposite
// figures. The side of the sculpture facing the street is +Z. The figure's
// right hand is on the visitor's left. Coordinates are fractions of height.
import {TAU,marble,trim,lintel,CARVE} from './stone.js'
import {head,foot,hand} from './sculpture.js'
import {line,solid,hair} from './central-saints.js'

const {PI,cos,sin,abs,max,min}=Math
const fold=0xd6c8b8
const sides=[-1,1]
const along=(a,b,t)=>a.map((p,i)=>p+t*(b[i]-p))
const ridge=(b,path,w,c=trim)=>line(b,path,path.map((_,j)=>w*(j===0||j+1===path.length?.32:1)),c)
const bead=(b,x,y,z,a,h,d,c=marble)=>solid(b,[-.997,-.68,0,.68,.997].map(v=>{
  const k=Math.sqrt(1-v*v)
  return [y+v*h,a*k,d*k,x,z]
}),c)
function cap(b,small=false){
  b.box(0,-.079,.003,small?.353:.326,.081,.364,lintel,CARVE)
  b.box(0,-.019,.004,small?.319:.308,.041,.335,marble,CARVE)
}
// Tilt about a local pivot, without moving the base of the neck. Pitch is
// essential for the downward gaze of G54 and the teacher in the G81 group.
function tilt(v,y,p,r,draw){
  const m=v.matrix
  v.matrix=m.clone().multiply(m.clone().makeTranslation(0,y,0))
   .multiply(m.clone().makeRotationZ(r)).multiply(m.clone().makeRotationX(p))
   .multiply(m.clone().makeTranslation(0,-y,0))
  draw(v)
  v.matrix=m
}
export function portrait(b,x,yaw,pitch=0,roll=0,beard=false,style='wave',size=1){
  b.at(x,.817*(1-size),0,0,q=>tilt(q,.833,pitch,roll,v=>{
    if(v.level===2){
      head(v,false,beard,yaw,false,style==='crop'||style==='cover')
      if(style==='long')hair(v,yaw,0)
    }else{
      solid(v,[[.794,.04,.035,0,-.011],[.844,.032,.036,0,0],
        [.862,.039,.052,0,.012],[.912,.051,.07,0,.009],[.96,.056,.057],
        [.992,.033,.036,0,-.011],[.998,.003,.004]],trim)
      if(v.level)v.at(0,0,0,yaw,t=>{
        t.rod([0,.916,.06],[0,.888,.074],.009,marble,5,.006,CARVE)
        if(beard)bead(t,0,.852,.049,.036,.036,.022,fold)
      })
    }
    if(style==='cover'){
      solid(v,[[.82,.053,.042,0,-.03],[.872,.067,.055,0,-.019],[.939,.063,.046,0,-.017],
        [.968,.061,.064,0,-.005],[.988,.042,.048],[1,.002,.003]],marble,(p,i,a)=>{
          if(i===2)p[1]+=.02*cos(a)
        })
    }
  }),size,size,size)
}
// The legs follow the hip, knee and heel independently. An advanced foot
// makes a corresponding ridge in the drapery rather than sliding off the cap.
export function step(b,s,ankle,z,kx,kz,boot=false,heel=0){
  b.at(0,heel,0,0,v=>{
    if(v.level===2)foot(v,s,ankle,z,boot,false)
    else v.rod([ankle,.021,z-.035],[ankle,.02,z+.081],.027,marble,6,.029,CARVE)
  })
  const xy=ankle+(kx-ankle)*.6,cz=z+(kz-z)*.6
  solid(b,[[.014+heel,.022,.027,ankle,z],[.058+heel,.025,.027,ankle,z],
    [.093+heel,.023,.025,ankle,z],[.159+heel,.037,.038,xy,cz-.029],
    [.19+heel,.039,.04,xy,cz-.017],[.232+heel,.033,.036,kx,kz-.014],
    [.253+heel,.036,.039,kx,kz+.003],[.268+heel,.035,.036,kx,kz],
    [.314+heel,.043,.047,kx,kz-.009],[.409,.058,.068,(kx+.052*s)*.5,kz*.43],
    [.483,.064,.079,.052*s,.006],[.526,.04,.052,.05*s,.001]],marble)
  if(boot){
    solid(b,[[.023+heel,.035,.044,ankle,z],[.069+heel,.032,.035,ankle,z],
      [.139+heel,.039,.039,xy,cz-.015],[.175+heel,.045,.045,xy,cz-.019],
      [.189+heel,.045,.048,xy,cz-.012],[.19+heel,.036,.043,xy,cz-.01]],fold)
    if(b.level>=1){
      ridge(b,[[ankle,.051+heel,z+.032],[xy,.136+heel,cz+.027],[xy,.189+heel,cz+.034]],.006)
      for(const t of [-1,1])ridge(b,[[ankle,.082+heel,z+.028],[xy+t*.023,.132+heel,cz+.024],
        [xy+t*.037,.183+heel,cz+.017]],.0046)
    }
  }
}
export function stance(b,s,boot=false){
  for(const j of sides)step(b,j,j===s?j*.044:j*.065,j===s?.051:-.065,
    j===s?j*.051:j*.054,j===s?.096:.002,boot)
}
export function reach(b,s,elbow,wrist,grip=false,sleeve=0,off=0,raised=0){
  const shoulder=[.116*s+off,.77+raised,.001],upper=along(shoulder,elbow,.366)
  const mid=along(elbow,wrist,.31)
  mid[2]+=.005
  const points=[along(shoulder,[off,.758,-.012],.32),shoulder,upper,along(shoulder,elbow,.703),
      elbow,mid,along(elbow,wrist,.71),wrist]
  line(b,points,[.023,.043,.042,.033,.028,.031,.022,.017])
  if(sleeve){
    const path=points.slice(0,sleeve===2?8:4)
    line(b,path,sleeve===2?[.035,.054,.057,.049,.05,.05,.043,.034]:[.034,.053,.054,.052],fold)
    if(b.level){
      const a=path.at(-1),c=path.at(-2)
      line(b,[along(c,a,.79),a,along(c,a,1.06)],sleeve===2?[.036,.039,.033]:[.05,.056,.046],trim)
      for(const k of [-1,1])ridge(b,path.map(([x,y,z],i)=>[x+.012*k,y-.003*k,z+.046-.014*(i>5)]),.006)
    }
  }
  if(b.level===2)hand(b,wrist,elbow,s,false,grip)
  else b.rod(wrist,along(wrist,elbow,grip?-.255:-.338),.022,trim,6,.016,CARVE)
}

// The outline of a garment is a surface through measured endpoints. Each
// layer has an independent hem, diagonal pull and point of suspension.
export function wrap(b,{lo,hi=.559,run=0,slope=0,lean=0,front=0,reach=0,bias=0,width=.127,phase=0,
  rhythm=2.63,straight=0,hem=0,c=marble}){
  const n=[10,28,70][b.level],m=[4,17,42][b.level],rows=[]
  for(let j=0;j<=m;j++){
    const v=j/m,fall=1-v,row=[]
    for(let k=0;k<n;k++){
      const a=k*TAU/n,x=cos(a),z=sin(a),f=max(0,z),q=sin(PI*v)
      const knee=max(0,1-(x-bias)**2*1.47)*f
      const start=lo+slope*x+front*knee+.011*sin(5*a+phase)
      const stop=hi+lean*x+.009*sin(3*a+phase+.55)
      const y=start*fall+stop*v-.021*f*q
      const u=a+run*v*.7+phase*.19
      const stiff=.71*sin(10*u+.77*cos(3*a+v))+.29*sin(19*u+.041*y)
      const pull=TAU*rhythm*v+run*x*7.38+phase+1.42*f*(1-v)+.441*sin(3.1*v)
      const sweep=sin(pull)+.266*sin(2*pull+.82)
      const relief=.0088*stiff*(.69+.72*straight)+.0123*sweep*f*(1-straight)
      const thick=relief*(.831+.35*q)+.006*q
      const drape=width-.012*v+.008*fall+thick
      const tz=.104+thick+.008*q
      row.push([drape*x+.007*sin(y*11+phase)+.019*hem*fall,y,z*tz+.008+reach*knee*(1-.54*v)])
    }
    rows.push(row)
  }
  b.skin(rows,c,CARVE)
  if(b.level)for(const edge of [0,m]){
    const inside=rows[edge].map(([x,y,z])=>[x*.81,y+(edge?.006:-.003),z*.81])
    b.skin(edge?[rows[m],inside]:[inside,rows[0]],fold,CARVE)
    if(b.level===2)line(b,[...rows[edge],rows[edge][0]],rows[edge].concat([0]).map(()=>.0039),trim)
  }
}
export function chest(b,c=marble,size=1){
  solid(b,[[.407,.109,.083,0,.006],[.502,.117,.089,-.004,.006],[.562,.101,.08],
    [.592,.105,.083,0,.001],[.674,.114,.083,0,.005],[.706,.122,.087,0,.004],
    [.765,.137,.081],[.794,.128,.065],[.817,.086,.054],[.837,.037,.04]],c,
    (p,i,a)=>{const d=.0055*sin(9*a+.58*i)+.0062*cos(3*a-.83*i)
      p[0]=p[0]*size+d*cos(a);p[2]+=d*sin(a)
      p[1]+=.009*cos(a+.31*i)})
}
export function drop(b,s,high,low,x=.128,z=.032,off=0){
  const rows=[[0,.009,.016],[.063,.04,.063],[.24,.049,.087],[.452,.045,.097],
     [.74,.048,.094],[.94,.037,.083],[1,.029,.041]]
  solid(b,rows.map(([v,w,d])=>[low+(high-low)*v,w,d,s*(x+.019*(1-v)-off*v),z-.038*v]),
    fold,(p,i,a)=>{p[2]+=.009*sin(5*a+.73*i);p[1]+=.014*cos(2*a+.39*i)})
  if(b.level)for(const j of [-1,0,1])ridge(b,rows.map(([v,w,d],i)=>[
    s*(x+.019*(1-v)-off*v+.019*j+.012*sin(i+j)),low+(high-low)*v+.006*j,
    z+d-.036*v-.006*j*j]),.009,j?marble:trim)
}
export function sash(b,s,low,high,thick=.025,swirl=.056){
  const path=[]
  for(let j=0;j<=12;j++){
    const u=j/12
    path.push([s*(.117-.228*u),high-(high-low)*u-swirl*sin(PI*u),
      .064+.059*sin(PI*u)-.014*cos(u*PI)])
  }
  line(b,path,path.map((_,i)=>thick*(.66+.54*sin(i*PI/12))),fold)
  if(b.level)for(const k of [-1,1])ridge(b,path.map(([x,y,z],j)=>[
    x,y+k*thick*.619,z+thick*(.54+.43*sin(j*PI/12))]),thick*.215,k<0?marble:trim)
}
export function mail(b,helmet=false){
  const waist=helmet?.536:.502
  solid(b,[[waist-.018,.117,.098],[waist,.125,.094],[waist+.027,.117,.087],
    [.648,.112,.081],[.699,.121,.089],[.741,.127,.093],[.789,.123,.079],
    [.803,.134,.077],[.822,.076,.055],[.827,.042,.044]],
    marble,(p,i,a)=>{if(i===4||i===5)p[2]+=.009*sin(a)**6})
  for(let j=0;j<2;j++){
    const row=Array.from({length:23},(_,i)=>{
      const a=i*TAU/22
      return [cos(a)*(j?.121:.127),j?.774+.019*cos(2*a):waist+.009*cos(2*a),sin(a)*.092]
    })
    line(b,row,row.map(()=>j?.005:.011),j?trim:lintel)
  }
}

export {along,tilt,bead,ridge,cap}
