import {courtyardDoors,portico} from './museum.js'
import {arcade} from './door.js'
import {axes,face,panel,flashing,gutter,pipe,oak,timber,iron,lead,chalk,plaster,sill,ash,glass,shadow} from './skin.js'

function surround(b,f,u,y,w,h,d,options={}){
  const {color=plaster,bar=chalk,frame=.075,rows=2,lit=0,blind=false,cill=true}=options
  const a=u-w*.5,c=u+w*.5
  const box=(a,c,l,h,lift,col)=>b.prism('solid',f,a,c,l,h,d-.014,d+lift,col)
  for(const l of [a-frame,c])box(l,l+frame,y-.011,y+h+.019,.124,color)
  box(a-frame-.015,c+frame+.015,y+h,y+h+frame,.13,color)
  if(cill)box(a-frame-.072,c+frame+.072,y-.115,y+.017,.217,sill)
  if(blind){
    box(a,c,y,y+h,.011,sill)
    return
  }
  b.panel(lit?'lamp':'solid',f,a,c,y,y+h,d+.008,lit?[lit,lit*.477,lit*.155]:glass)
  for(const x of [a+.026,u,c-.026])box(x-.026,x+.026,y,y+h,.058,bar)
  for(let i=0;i<=rows;i++){
    const t=y+.021+(h-.042)*i/rows
    box(a,c,t-.024,t+.024,.057,bar)
  }
}
// The two pediment profiles are different, even though the lintels
// beneath them align along one continuous string course.
function hood(b,f,u,y,d,curved){
  const width=1.096
  const segments=curved?12:2
  const height=s=>y+.377*(curved?1.-s*s:1.-Math.abs(s))
  for(const [lift,depth,dz,tint]of [[.0,.102,.183,chalk],[.102,.057,.264,sill],[.159,.032,.318,lead]]){
    b.grid('solid',segments,1,(s,t)=>f(u+(s*2-1)*width,height(s*2-1)+lift+depth*t,d+dz),null,tint)
    b.grid('solid',segments,1,(s,t)=>f(u+(s*2-1)*width,height(s*2-1)+lift+depth,d+dz*t),null,tint)
  }
  b.grid('solid',segments,1,(s,t)=>f(u+(s*2-1)*width,y-.058+t*(height(s*2-1)-y+.058),d+.081),null,plaster)
}
function belt(b,f,a,c,y,depth,h=.15,reach=.224){
  b.prism('solid',f,a,c,y,y+h,depth-.051,depth+reach,sill)
  b.prism('solid',f,a-.021,c+.021,y+h,y+h+.051,depth-.051,depth+reach+.052,chalk)
  b.prism('solid',f,a,c,y-.09,y,depth-.031,depth+reach*.61,plaster)
}
function courses(b,f,a,c,d,base){
  for(const y of [7.82,12.464,20.46,21.56])belt(b,f,a,c,y,d,y<20?.121:.176,y===21.56?.45:.231)
  const n=Math.ceil((c-a)/.47)
  for(let j=0;j<n;j++){
    const x=a+(j+.5)*(c-a)/n
    b.prism('solid',f,x-.073,x+.073,21.283,21.566,d,d+.347,chalk)
  }
  for(let i=0;i<10;i++){
    const h=base+.411*i
    if(h>7.73)break
    b.panel('solid',f,a,c,h,h+.02,d+.004,ash)
  }
}
function houseGate(b,f,u,d){
  const w=1.409,y=7.55,foot=4.65
  b.panel('solid',f,u-w,u+w,foot,y,d+.023,shadow)
  const arch=(s,t,r)=>f(u+Math.cos(s*Math.PI)*r,y+Math.sin(s*Math.PI)*r,d+t)
  b.grid('solid',18,1,(s,t)=>arch(s,.026,t*w),null,shadow)
  b.grid('solid',18,1,(s,t)=>arch(s,.173,w+.241*t),null,chalk)
  for(const side of [-1,1]){
    const x=u+side*(w+.122)
    b.prism('solid',f,x-.124,x+.124,foot,y,d-.015,d+.173,chalk)
    b.prism('solid',f,x-.174,x+.174,y-.13,y+.04,d,d+.245,sill)
    for(const h of [5.83,7.02])b.prism('solid',f,u+side*.663-.57,u+side*.663+.57,h-.033,h+.033,d+.035,d+.078,iron)
  }
  b.prism('solid',f,u-.027,u+.027,foot,y+w,d+.035,d+.09,iron)
}
export function houseWalls(b){
  for(const k of ['H1','H2','H3','H4','H5','H6']){
    const f=axes[k],front=k==='H1',rear=k==='H3'
    const d=front?-.47:rear?-.628:k==='H2'?-.38:({H4:-.583,H5:-.578,H6:-.543})[k]
    panel(b,k,0,f.w,3.09,21.998,d,front?.93:1.13)
    for(const u of [0,f.w]){
      b.face('solid',f(u,3.09),f(u,3.09,d),f(u,22.027,d),f(u,22.027),sill)
    }
    const east=front?[[0,14.74,d],[14.74,34.6,-.335],[34.6,f.w,d]]:[[0,f.w,d]]
    for(const [a,c,at]of east){
      if(d!==at){
        b.prism('solid',f,a,c,3.09,21.953,d,at-.007,plaster)
        panel(b,k,a,c,3.09,21.953,at,.921)
      }
      courses(b,f,a,c,at,3.387)
    }
    b.prism('solid',f,0,f.w,21.79,22.009,d-.122,.127,plaster)
    b.prism('solid',f,0,f.w,22.009,22.038,d-.122,.144,ash)
    gutter(b,f,0,f.w,22.016,.18)
    if(['H4','H5','H6'].includes(k)){
      // The attached gable covers the lower stories on H4. Only the
      // upper casement is identifiable in the survey. No opening on H5.
      if(k!=='H5'){
        const u=k==='H4'?5.856:2.012
        surround(b,f,u,k==='H6'?17.837:17.73,1.037,1.853,d+.009,{rows:3,frame:.085})
        if(k==='H6'){
          surround(b,f,u,13.426,1.037,2.087,d+.009,{rows:3,frame:.085})
          // The three sash centres line up in both wide and zoomed
          // views of the courtyard. The middle one has a triangular head.
          hood(b,f,u,15.893,d+.009,false)
          belt(b,f,u-.986,u+.986,15.81,d+.007,.074,.198)
          surround(b,f,u,8.976,1.037,2.187,d+.009,{rows:3,frame:.085})
          b.prism('solid',f,u-.668,u+.668,7.381,8.77,d-.019,d+.076,ash)
          for(let i=0;i<12;i++){
            const y=7.40+i*.111
            b.prism('solid',f,u-.644,u+.644,y,y+.081,d+.049,d+.151,timber)
          }
          const x=5.62
          b.prism('solid',f,x-.291,x+.29,7.68,20.563,d-.019,d+.113,sill)
          for(const y of [8.817,12.46,13.061,20.298])belt(b,f,x-.322,x+.322,y,d+.021,.09,.114)
          for(const [base,top]of [[13.487,15.854],[16.444,20.04]]){
            b.prism('solid',f,x-.091,x+.091,base,top,d+.092,d+.127,plaster)
          }
          b.line('solid',f(x,16.182,d+.11),f(x,16.182,d+.154),.137,14,ash)
          b.line('solid',f(x,16.182,d+.153),f(x,16.182,d+.167),.104,14,sill)
        }
      }
      continue
    }
    const row=front?[2.658,5.282,7.874,10.498,13.122,17.026,19.778,23.298,26.146,29.602,32.386,36.258,38.85,41.474,44.098,46.754]
      :rear?[2.84,5.11,9.08,12.89,16.67,26.32,30.18,33.97,37.89,40.09]:[4.302,7.764,11.236]
    for(const [i,u]of row.entries()){
      const center=front&&i>4&&i<11
      const depth=center?-.329:d+.009
      const blind=k==='H2'&&i===1
      // The centre of the north end wall consists of blind panels.
      for(const [s,y,h]of [[0,5.53,1.36],[1,8.78,2.2],[2,13.426,2.087],[3,17.73,1.853]]){
        if(!s&&blind)continue
        if(!s&&front&&[8,14].includes(i)){
          surround(b,f,u,4.319,.95,2.58,depth,{color:sill,bar:oak,cill:false})
          continue
        }
        const high=rear&&!s&&u>9
        const base=high?(u>31?6.813:6.001):y
        surround(b,f,u,base,s===0?.976:1.037,high?7.165-base:h,depth,
          {rows:s===0?2:3,frame:.085,blind,color:s===0?sill:plaster,bar:chalk})
      }
      hood(b,f,u,15.893,depth,center)
      belt(b,f,u-.72,u+.72,11.427,depth,.067,.156)
    }
    if(rear){
      // The entrance bay breaks both the sill height and the rhythm.
      b.prism('solid',f,18.948,24.031,4.67,20.416,d,d+.184,chalk)
      for(const x of [20.634,22.423]){
        surround(b,f,x,11.03,1.114,2.126,d+.192,{rows:3})
        surround(b,f,x,15.245,1.114,2.16,d+.192,{rows:3})
        surround(b,f,x,18.967,1.114,.423,d+.192,{rows:1})
      }
      houseGate(b,f,21.52,d+.183)
      belt(b,f,19.428,23.62,10.772,d+.21)
      belt(b,f,19.428,23.62,13.882,d+.21)
      belt(b,f,19.428,23.62,18.054,d+.21)
    }
    for(const x of front?[14.74,34.61]:rear?[7.5,35.47]:[])pipe(b,f,x,22.012,front?4.52:x>9?6.445:4.7,.208,d-.034)
  }
}
const brickWindows={
  R1:[2.87,6.03,9.23,12.37,15.57,18.83],R2:[2.55,6.10,9.3,12.4,18.16],
  R3:[1.65,5.87,10.13],R4:[2.42,5.52,7.6],
  Q1:[6.,9.08,12.24,15.56],Q4:[2.91,5.6,8.414],R5:[3.05,4.774,6.501,8.18]
}
const backs={R1:-.14,R2:-.33,R3:-.385,R4:-.385,R5:-.023,Q1:-.17,Q2:-.085,Q3:-.07,Q4:-.054}
// Low wing behind the old brickworks. Preserve the municipal roof
// breaks and dormers. Their joint elevation is interpolated on each
// original edge and shares the corrected height table with the roof.
function wing(b,k,level){
  const f=axes[k],d=k==='V1'?-.015:k==='V5'?-.136:-.086
  const [a,c]=level
  if(k==='V5')return portico(b,f,a,c,surround)
  const lo=k==='V6'?5.324:3.575
  const end=Math.min(a,c)-.154
  panel(b,k,0,f.w,lo,end,d,.987)
  face(b,k,[f(0,end,d),f(f.w,end,d),f(f.w,c,d),f(0,a,d)])
  for(const [u,y]of [[0,a],[f.w,c]]){
    b.face('solid',f(u,lo),f(u,lo,d),f(u,y,d),f(u,y),plaster)
  }
  const top=f(0,a,d),back=f(f.w,c,d)
  b.face('solid',top,back,f(f.w,c),f(0,a),shadow)
  b.line('solid',f(0,a-.119,.067),f(f.w,c-.119,.067),.093,9,lead)
  b.face('solid',f(0,a-.247,d+.01),f(f.w,c-.247,d+.01),back,top,timber)
  if(k==='V1'){
    // The older warehouse gate and its left jamb remain legible under
    // the dormant vines. Do not infer openings behind the northern tree.
    b.prism('solid',f,.011,8.907,3.556,4.286,d-.016,d+.028,sill)
    const left=3.103,length=3.614
    for(let j=0;j<20;j++){
      const x=left+j*length/20
      b.prism('solid',f,x,x+length/20-.006,4.095,7.313,d+.009,d+.082,j%2===0?[.153,.083,.048]:[.135,.071,.043])
    }
    for(const u of [left,left+length*.5,left+length])b.prism('solid',f,u-.04,u+.04,4.07,7.324,d+.038,d+.109,timber)
    b.prism('solid',f,left-.091,left+length+.091,7.314,7.432,d-.019,d+.183,sill)
    pipe(b,f,.433,a-.114,3.87,.072)
  }else if(k==='V7'){
    for(const u of [1.387,3.59,4.794])surround(b,f,u,7.904,.684,1.239,d+.012,{bar:timber,color:sill,frame:.056,rows:2})
  }
}
// Three existing caps, each with two triangular top faces. Derive
// their drips from the perimeter. A diagonal within a cap occurs twice.
function terminals(b,s){
  const sides=new Map()
  const coat=[.651,.6,.504]
  for(const tri of s.flues){
    const flat=tri.every(v=>Math.abs(v[1]-tri[0][1])<.001)
    b.face('render',...tri,null,flat?sill:coat)
    if(!flat)continue
    for(let i=0;i<3;i++){
      const a=tri[i],c=tri[(i+1)%3]
      const key=[a.join(),c.join()].sort().join(':')
      if(sides.has(key))sides.delete(key)
      else sides.set(key,[a,c])
    }
  }
  for(const [a,c]of sides.values()){
    const along=dy=>b.line('solid',[a[0],a[1]-dy,a[2]],[c[0],c[1]-dy,c[2]],dy<.1?.053:.032,6,dy<.1?sill:plaster)
    along(.035);along(.163)
  }
}
function returns(b,s){
  terminals(b,s)
  for(const {kind,points:p}of s.wing){
    b.face('solid',p[0],p[1],p[2],null,
      kind==='recess'?[.458,.412,.337]:kind==='cheek'?timber:[.121,.147,.124])
    if(kind==='recess')continue
    const top=p.filter(q=>q[1]>10.771)
    if(top.length===2)b.line('solid',top[0],top[1],.058,6,timber)
    if(kind==='dormer'){
      const low=p.filter(q=>q[1]<10.771)
      if(low.length===2)b.line('solid',low[0],low[1],.049,6,lead)
    }
  }
}
export function brickWalls(b,s){
  returns(b,s)
  // The north gable above the passage consists of three original
  // facets, including the triangle above the eaves. No openings were
  // inferred behind the canopy on V2 and V3.
  for(const {k,points}of s.returns)face(b,k,points,k==='V2'?.74:.898)
  for(const k of new Set(s.eaves)){
    if(k==='V2'||k==='V3'||k==='V4'){
      const f=axes[k],[a,c]=s.ends[k]
      if(k!=='V2')b.line('solid',f(0,a-.073,.034),f(f.w,c-.073,.034),.069,8,lead)
      if(k==='V4'){
        surround(b,f,2.337,7.824,.932,1.396,.018,{rows:3,frame:.069})
        b.prism('solid',f,.433,1.442,7.389,7.964,.008,.036,sill)
        b.prism('solid',f,.924,.941,7.39,7.962,.037,.058,iron)
        b.prism('solid',f,.643,.781,9.284,9.502,.043,.16,lead)
        pipe(b,f,.108,a-.076,6.956,.105)
      }
      continue
    }
    if(k==='T')continue
    if(k[0]==='V'){
      wing(b,k,s.ends[k])
      continue
    }
    const f=axes[k],d=backs[k]
    const lo=k==='Q2'||k==='Q3'?6.668:3.189
    const court=k[0]==='Q'
    if(!arcade(b,k,d,lo)){
      panel(b,k,0,f.w,lo,9.458,d,court?.86:.94)
      b.prism('solid',f,0,f.w,lo,lo+(court?.32:.732),d-.01,d+.014,sill)
    }
    if(k==='Q3'){
      const high=s.slopes.flat().find(p=>Math.hypot(p[0]-f.a[0],p[2]-f.a[1])<.004)[1]
      face(b,k,[f(0,9.455,d),f(f.w,9.455,d),f(0,high,d)])
      b.face('solid',f(0,high,d),f(0,high),f(f.w,9.458),f(f.w,9.458,d),timber)
      b.face('solid',f(0,9.438,d),f(0,high,d),f(0,high),f(0,9.438),chalk)
    }
    flashing(b,f,0,f.w,9.45,9.458,d-.006,.018,shadow)
    b.prism('solid',f,0,f.w,9.345,9.441,d-.018,.027,timber)
    for(const u of [0,f.w])b.face('solid',f(u,lo,d),f(u,lo),f(u,9.458),f(u,9.458,d),chalk)
    for(const [i,u]of (brickWindows[k]||[]).entries()){
      const lit=k==='R1'&&i<3?.32:k==='R2'&&i>3?.29:k==='R3'&&i?.56:k==='R4'&&(i>0)?.87:0
      if(k==='R4'&&!i){
        b.prism('solid',f,u-1.467,u+1.022,3.387,9.47,d-.078,.028,sill)
        b.panel('solid',f,u-1.174,u+.669,3.508,8.52,.032,shadow)
        b.prism('solid',f,u-1.193,u+.721,6.622,6.731,.028,.124,ash)
        b.panel('lamp',f,u-1.128,u+.618,8.134,9.02,.036,[.47,.251,.089])
        for(const x of [u-1.13,u-.49,u+.094,u+.633])b.prism('solid',f,x-.018,x+.018,8.106,9.071,.023,.098,timber)
        continue
      }
      const slot=k==='R5'
      surround(b,f,u,slot?8.221:8.034,slot?.449:.758,slot?.804:.594,d+.008,
        {bar:timber,frame:.058,rows:1,color:chalk,lit})
      if(k==='Q1'||(k==='R3'&&i<2)||(k==='R1'&&i>=4))
        surround(b,f,u,5.655,.728,.664,d+.008,{bar:timber,frame:.05,rows:1})
    }
    courtyardDoors(b,k,f,d,surround)
    if(k==='Q1')for(const [i,u]of [7.682,10.813,13.91].entries()){
      b.prism('solid',f,u-.536,u+.536,5.072,9.229,d+.033,d+.069,i===2?[.236,.022,.017]:[.051,.059,.061])
      b.prism('solid',f,u-.52,u+.52,9.211,9.275,d+.025,d+.121,timber)
    }
    if(k==='Q4'){
      surround(b,f,5.58,3.54,1.41,2.782,d+.003,{bar:timber,cill:false})
      for(const u of [2.78,8.38])surround(b,f,u,4.71,.769,1.157,d+.006,{bar:timber})
    }
    if(k==='R1')pipe(b,f,16.533,9.43,3.81,.07)
    if(k==='R2')pipe(b,f,19.87,9.50,3.756,.071,-.174)
    if(k==='R4')pipe(b,f,3.791,9.43,3.561,.07,-.26)
  }
}
