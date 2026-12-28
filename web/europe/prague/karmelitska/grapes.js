// Karmelitská 267/33 · U Zlatého hroznu. V27 and V28 bracket
// the facade. The long wall's sill levels do not follow the rising road.
import {frame,mix} from '../vitus/mesh.js'
import {M,axes33,tower as f,Z,shift,windowPane,casing,plaque,returnTo,kerbstone,
  band,panel,patch,block,rgb,line,tint,span,shell,crown,recess,quoin,profile,taper,mirror,
  iron,white,oak,metal,sand,sand2,shadow,base,stone,dark,seam} from './stone.js'
const plaster=rgb(0xdad5c5),cornice=rgb(0xdbd3c1),mould=rgb(0xbcb0a1)
const grating=rgb(0x332d2d),lead=rgb(0x514c45)
function basement(b){
  const cuts=axes33.slice(0,6).map((x,i)=>{
    const y=[11.84,11.11,11.97,11.99,12.04,12.01][i]
    return [x,i===1?.682:.562,y,i===1?13.45:y+.799]
  })
  shell(b,f,0,20.53,10.36,13.512,cuts,plaster)
  for(const [i,[x,w,lo,hi]]of cuts.entries()){
    if(i===1){
      crown(b,f,x,w,lo,hi,.36,tint(plaster,.64),.085,.095,-.36,mould)
      band(b,f,x-.79,x+.79,[[hi-.079,.081],[hi+.023,.211],[hi+.118,.21],[hi+.16,.02]],mould)
      block(b,f,x,w*1.95,lo-.15,lo+.044,-.38,.041,sand2)
      continue
    }
    casing(b,f,x,w,lo,hi,.128,.047,mould)
    recess(b,f,x,w,lo,hi,.031,-.128,seam)
    if(i===5)panel(b,f,x-w,x+w,lo,hi,-.128,base)
    else{
      patch(b,f,'grill',x-w,x+w,lo,hi,-.128,.846)
      for(const s of [-1,1])line(b,f,x-w,lo+.398*(1-s),x+w,hi-.398*(1-s),-.091,.018,grating,4)
    }
  }
  // Air brick and red/blue address plates on the southern pier.
  plaque(b,f,'house33',.782,13.364,.338,.573)
  for(const x of [1.44,9.86]){
    block(b,f,x,.375,12.794,13.24,-.032,.026,sand2)
    block(b,f,x,.288,12.852,13.174,.026,.036,dark)
    for(let j=0;j<4;j++)line(b,f,x-.14,12.88+j*.091,x+.14,12.88+j*.091,.048,.015,lead,4)
  }
}
function terrace(b){
  const cuts=axes33.slice(0,6).map((x,i)=>i===5?
    [x,.599,13.51,15.44]:[x,.497,13.748,15.891])
  shell(b,f,0,20.53,13.512,17.129,cuts,plaster)
  for(const [i,[x,w,l,h]]of cuts.entries()){
    windowPane(b,f,x,w,l,h,'wLower',{edge:.157,depth:.186,post:.032,bar:lead,transom:.491,trim:mould})
    if(i===5){
      block(b,f,x,1.495,12.95,l,-.022,.04,mould)
      panel(b,f,x-.55,x+.55,13.17,l,.043,plaster)
    }
  }
  // Door, two dark blind arches and the short threshold.
  const arches=[[22.04,.826,11.82,15.4,.911],[25.118,.914,12.28,15.028,.82],
    [27.62,.873,12.31,14.98,.817]]
  shell(b,f,20.53,28.676,10.36,17.129,arches,plaster)
  for(const [i,[x,w,l,h,r]]of arches.entries()){
    crown(b,f,x,w,l,h,r,i?rgb(0x393638):'door33',.114,.078,i?-.129:-.365,mould,.732)
    if(i){
      band(b,f,x-w-.12,x+w+.12,[[l-.178,.015],[l-.053,.08],[l,.073],[l,-.13]],mould)
      block(b,f,x,.638,11.89,12.131,-.011,.033,mould)
      block(b,f,x,.486,11.93,12.074,.033,.047,grating)
    }else{
      for(let j=0;j<2;j++)block(b,f,x,w*2+.10-.12*j,l-.284+j*.145,l-.139+j*.145,-.35,.491-.266*j,sand2)
      for(const u of [x-.691,x,x+.691])block(b,f,u,.055,l,h-r,-.371,-.31,oak)
      for(let j=0;j<4;j++)block(b,f,x,w*2,l+.631+j*.664,l+.689+j*.664,-.36,-.305,oak)
      for(const s of [-1,1])line(b,f,x,h-r,x+s*.48,h-.233,-.318,.027,oak)
    }
  }
  line(b,f,28.593,11.58,28.593,24.31,.116,.094,metal,8)
  for(const y of [12.467,16.5,20.4,23.63])line(b,f,28.593,y,28.593,y+.063,.113,.113,iron,8)
  for(let j=0;j<2;j++){
    const cy=[18.6366,22.5409][j],h=j?.79:.992
    const windows=axes33.map(x=>[x,.496,cy-h,cy+h])
    shell(b,f,0,28.676,j?20.601:17.129,j?24.184:20.601,windows,plaster)
    for(const [x,w,lo,hi]of windows)
      windowPane(b,f,x,w,lo,hi,j?'wUpper':'wMiddle',
        {edge:.138,depth:.169,post:.031,bar:lead,transom:j?.618:.599,trim:mould})
  }
  line(b,f,.245,10.67,.245,24.36,.098,.086,metal,8)
  b.rail(M,[f(.245,24.31,.098),f(.245,24.524,.134),Z(.245,24.57,.684)],.084,7,metal)
  for(const y of [12.31,16.56,20,23.68])line(b,f,.245,y,.245,y+.045,.092,.108,iron,8)
  // Straight roof edge, bowed plaster. Join both with the variable
  // soffit rather than extending the bowed wall through the survey tiles.
  b.grid(M,26,4,(u,v,i,j)=>{
    const x=mix(.002,28.68,u)
    return [f(x,24.055,0),f(x,24.25,.118),f(x,24.31,.133),
      Z(x,24.498,.848),Z(x,24.652,.794)][j]
  },null,(u,v,p,i,j)=>tint(cornice,[1,.68,.9,.545,.68][j]))
  b.line(M,Z(.04,24.65,.833),Z(28.58,24.65,.796),.087,8,metal)
}
function corner(b){
  const l=28.676,r=35.23,x=31.832
  const g=shift(f,-.026),h=16.067
  shell(b,g,l,r,11.27,16.942,[[x,1.84,11.77,h]],plaster)
  crown(b,g,x,1.84,11.77,h,1.476,rgb(0x252124),.13,.104,-2.417,cornice)
  // First section of the vault only. No invented passage or shop beyond it.
  panel(b,g,x-1.84,x+1.84,11.778,14.46,-2.393,shadow)
  for(const s of [-1,1]){
    const a=x+s*1.875
    block(b,g,a,.198,11.57,14.612,-.22,.119,sand)
    block(b,g,a,.316,11.52,13.202,-.264,.161,sand2)
    for(let j=0;j<2;j++)block(b,g,a,.378,13.19+j*.379,13.29+j*.379,-.28,.207,mould)
  }
  for(const [lo,hi,dt,key]of [[16.942,20.635,.998,'lower33'],[20.635,24.56,.809,'upper33'],[24.56,27.488,.633,'dormer']]){
    const cy=lo<17?18.6366:lo<21?22.5409:25.839
    const windows=[x-.595,x+.595].map(u=>[u,.498,cy-dt,cy+dt])
    shell(b,g,l,r,lo,hi,windows,plaster)
    for(const [u,w,a,e] of windows)
      windowPane(b,g,u,w,a,e,key,{depth:.12,edge:.072,top:.044,ledge:0,bar:oak,transom:.626})
    const loSill=cy-dt
    band(b,g,x-1.304,x+1.304,[[loSill-.296,.015],[loSill-.128,.112],[loSill-.099,.129],[loSill-.065,.196],
      [loSill,.196],[loSill+.009,.018]],sand)
  }
  for(const [a,e] of [[l,29.926],[33.823,r]])quoin(b,g,a,e,11.475,27.41,sand,.34)
  for(const y of [16.434,24.37,27.523]){
    band(b,g,l,r,[[y-.238,.031],[y-.205,.122],[y-.092,.147],[y-.064,.214],
      [y,.256],[y+.065,.307],[y+.11,.308],[y+.197,.026]],cornice)
  }
  taper(b,g,x,[[15.933,.115,.141],[16.552,.262,.237],[16.582,.293,.199]],0,mould)
  patch(b,g,'scroll33',x-1.124,x+1.124,23.461,24.05,.092,1.006)
  patch(b,g,'bracket33',x-1.26,x+1.26,20.912,21.693,.084,.984)
  patch(b,g,'lion33',x-1.238,x+1.238,19.662,20.963,.107,.95)
  block(b,g,x,2.59,17.088,17.373,0,.094,sand)
  const curve=mirror(x,[[0,21.017],[.126,20.931],[.619,20.83],[.866,20.76],[.925,20.688],[1.258,20.672]])
  profile(b,g,curve,[[-.103,.113],[-.032,.174],[.005,.235],[.064,.248],[.105,.017]],cornice)
  // The corner mask turns with the wall. Fold the photographed relief
  // around the arris so neither half can disappear behind the quoins.
  const turn=(u,y,d)=>{
    const n=Math.abs(u)
    return Z(r+Math.min(0,u)-Math.max(0,u)*.122+d,y,.578-Math.max(0,u)+d+.016*Math.cos(3.08*n))
  }
  patch(b,turn,'grapes',-.546,.546,19.895,21.429,.094,1.08,18,3)
  patch(b,turn,'grapeGold',-.182,.182,19.924,20.46,.111,1.08,10,3)
  kerbstone(b,g,r-.322,11.71,1.16)
  b.face(M,g(r,27.76),Z(35.26,27.76,.73),Z(34.241,27.76,-7.14),null,sand)
  panel(b,g,l,r,27.412,27.776,.017,plaster)
}
export function grapes(b){
  basement(b)
  terrace(b)
  corner(b)
}
