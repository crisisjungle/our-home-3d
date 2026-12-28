import {mix} from '../vitus/mesh.js'
import {point as P,shades as S,patches as tex,uv,width} from './stone.js'

// Measured on the 2023 IPR level-16 surface, between the southwest
// corner and the belfry. The last three bays are the transept. Windows
// are not equally spaced and the two western lower lights are shorter.
export const axes=[5.33,10.27,18.56,27.01,35.46,43.62,50.04,56.02]
export const radius=[.955,.958,1.144,1.145,1.12,.989,1.138,.956]
export const plinth=[5.33,10.29,18.52,27.0,35.37,43.61,50.01,55.97]
export const pilasters=[
 [1.018,1.34],[2.749,1.012],[7.81,.708],[12.39,1.017],[14.53,1.316],
 [22.78,1.284],[31.24,1.289],[39.57,1.306],[41.18,.805],[46.93,1.171],[53.06,1.124],
]
const full=i=>(i>=2&&i<=4)||i===6
export function bounds(i,upper){
 const u=axes[i],r=radius[i]
 const bottom=upper?30.721:21.914
 const tip=upper?(full(i)?36.514:35.788):i<2?25.078:26.903
 return [u-r,u+r,bottom,tip-(full(i)?1.114:.788),tip]
}

// Deep window reveals. The glazing is a polar fan joined to a grid,
// with an independent frame and lower-level ironwork.
function opening(w,box,d,depth,mat,low=false){
 const {b,line,side,raised,plate}=w
 const [a,c,y,s,h]=box,x=(a+c)/2,r=(c-a)/2
 const [u,v,U,V]=mat
 const back=d-depth
 const at=t=>[x-r*Math.cos(Math.PI*t),s+(h-s)*Math.sin(Math.PI*t)]
 const sample=(p,q)=>uv(mix(u,U,(p-a)/(c-a)),mix(V,v,(q-y)/(h-y)))
 const cellar=mat===tex.grate
 const frame=cellar?S.sand:S.carved
 const tone=cellar?.482:low?.726:.558
 for(const j of [a,c])side(j,y,j,s,back,d+.094,S.shadow)
 side(a,y,c,y,back,d+.039,S.shadow)
 plate(a,c,y,s,back,[u,mix(V,v,(s-y)/(h-y)),U,V],tone)
 for(let i=0;i<24;i++){
   const q=at(i/24),p=at((i+1)/24)
   b.face('photo',P(...q,back),P(...p,back),P(x,s,back),null,tone,
     [sample(...q),sample(...p),sample(x,s)])
   side(...q,...p,back,d+.093,S.shadow)
 }
 const profile=(off,z,g)=>b.grid('stone',24,1,(t,v)=>{
   const e=t*Math.PI
   return P(x-(r+off+z*v)*Math.cos(e),s+(h-s+off+z*v)*Math.sin(e),d+g)
 },null,frame)
 profile(0,.113,.089)
 profile(.113,.049,.145)
 for(const sign of [-1,1]){
   const wall=x+sign*(r+.07)
   raised(wall-.078,wall+.078,y-.029,s,d-.012,d+.094,frame,cellar?tex.stone:null)
 }
 const bars=low?6:9,rows=low?3:7
 const t=low?back+.113:back+.067
 for(let j=1;j<bars;j++){
   const u=mix(a,c,j/bars),Y=s+(h-s)*Math.sqrt(1-((u-x)/r)**2)
   line([u,y,t],[u,Y,t],j===bars/2?.024:.013,S.iron,4)
 }
 for(let j=1;j<rows;j++){
   const g=mix(y,s,j/rows)
   line([a,g,t],[c,g,t],j%3===0?.027:.014,S.iron,4)
 }
 line([a,s,t],[c,s,t],.026,S.black,5)
 if(cellar){
   // The basement windows have another diamond grille in front of the
   // plain rectangular glazing, visible both from the west and east.
   const pitch=.299
   for(let u=a-(s-y);u<c;u+=pitch){
     const x0=Math.max(a,u),x1=Math.min(c,u+s-y)
     if(x1-x0<.024)continue
     for(const sign of [-1,1]){
       const X=q=>sign<0?2*x-q:q
       line([X(x0),y+(x0-u),back+.19],[X(x1),y+(x1-u),back+.19],.014,S.gray,4)
     }
   }
 }else if(low){
   // The grille on the main storey stops before the arch. The bars
   // project slightly from the vertical reveals, as in v31 and v72.
   const top=mix(y,s,.614),bottom=y+.072
   const spacing=(c-a)/11
   const z=t=>d-.072+.169*Math.cos(Math.PI*(t-.36)/1.7)
   for(let j=1;j<=10;j++){
      const x=a+j*spacing
      for(let i=0;i<4;i++)line([x,mix(bottom,top,i/4),z(i/4)],[x,mix(bottom,top,(i+1)/4),z((i+1)/4)],.013,S.iron,4)
   }
   for(const r of [.06,.127,.746,.81,.987]){
     const Y=mix(bottom,top,r)
     line([a,Y,z(r)],[c,Y,z(r)],.024,S.iron,5)
   }
 }
}

function basement(w){
 const {plate,side,profile,raised}=w
 const offset=-.105
 // Key every joint to the same datum. Breaking the wall at an opening
 // must not stretch the masonry or move the adjacent coursing.
 const cap=17.925,pitch=.574
 const stone=(a,c,y,h)=>{
    if(c-a<.01||h-y<.01)return
    for(let i=0;i<11;i++){
      const upper=cap-i*pitch,Y=Math.min(upper,h),lo=Math.max(upper-pitch,y)
      if(Y-lo<.001)continue
      // The top drip only occurs once. Below course eight, repeat a
      // darker lower course at the foot of the sloping street.
      const j=i<8?i:i-4
      const s=970+280*Math.floor(j/4),t=642+79*(j%4)
      const span=[1.201,1.396,1.176,1.189,1.376,1.392,1.413,1.437][j]
      const origin=.621*Math.cos(i*5.18)
      const v=q=>t+1+77*(upper-q)/pitch
      for(let k=Math.floor((a-origin)/span);k<(c-origin)/span;k++){
         const start=origin+span*k,p=Math.max(a,start),q=Math.min(c,start+span)
         if(q-p<.001)continue
         const u=g=>s+3+(k%2?1-(g-start)/span:(g-start)/span)*270
         plate(p,q,lo,Y,offset,[u(p),v(Y),u(q),v(lo)],1.066+.019*Math.sin(k*13+i))
      }
    }
 }
 let left=0
 for(const [j,x]of plinth.entries()){
    const narrow=j<5
    const r=narrow?.581:.743,a=x-r,c=x+r
    const y=narrow?15.761:14.315,tip=narrow?17.041:17.214
    const s=narrow?tip-.044:tip-.323
    stone(left,a,11.82,17.925)
    stone(a,c,11.82,y);stone(a,c,tip,17.925)
    // The spandrels disappear behind the rounded head.
    for(const sign of [-1,1]){
      for(let i=0;i<12;i++){
        const u=i/12,v=(i+1)/12
        const p=t=>[x+sign*r*Math.cos(t*Math.PI/2),s+(tip-s)*Math.sin(t*Math.PI/2)]
        const m=p(u),n=p(v)
        const mat=(q,h)=>uv(1040+105*q,774-123*(h-tip))
        w.b.face('photo',P(...m,offset),P(...n,offset),P(m[0],tip,offset),
          null,.91,[mat(u,m[1]),mat(v,n[1]),mat(u,tip)])
        if(i!==11)w.b.face('photo',P(...n,offset),P(n[0],tip,offset),P(m[0],tip,offset),
          null,.91,[mat(v,n[1]),mat(v,tip),mat(u,tip)])
      }
    }
    opening(w,[a,c,y,s,tip],offset,.298,tex.grate,true)
    raised(a-.177,c+.177,y-.083,y,offset,offset+.137,S.sand)
    left=c
 }
 stone(left,width,11.82,17.925)
 stoneTrim(w)
 profile(0,width,[[17.81,-.122],[17.92,-.079,S.sand],[17.94,.056,S.honey],
   [18.068,.117,S.sand],[18.20,.117,S.sand],[18.244,-.022,S.carved],[18.29,-.34,S.honey]])
 side(0,11.87,0,18.27,-1.45,offset,S.sand)
 side(width,11.87,width,18.27,-1.53,offset,S.sand)
}

function stoneTrim({plate,profile}){
  for(let j=0;j<43;j++){
     const x=j*width/43,X=(j+1)*width/43
     plate(x,X,18.221,18.757,-.329,[1262,733,1508,793],1.016+.018*Math.sin(j*3.37))
  }
  profile(0,width,[[18.752,-.343],[18.795,-.366,S.sand],[18.828,-.501,S.carved]])
}

// The two brown stone reliefs flank only the upper transept opening.
// Their outlines, scroll terminations and individual surfaces are kept
// separate. Profiles are sampled from the v72 oblique at street level.
function support(w,u,h,d,sign){
 const {b}=w
 const edges=sign===-1?[
    [0,.071,.044,.028],[.061,.138,.02,.058],[.114,.194,-.002,.077],
    [.193,.246,-.008,.129],[.281,.263,-.025,.198],[.363,.229,-.037,.181],
    [.463,.185,-.014,.138],[.526,.159,.024,.126],[.595,.206,.037,.157],
    [.666,.225,.023,.164],[.715,.248,.007,.164],[.811,.247,.012,.174],
    [.898,.222,-.002,.141],[.963,.238,.023,.104],[1,.174,.014,.051],
 ]:[
    [0,.136,.022,.039],[.076,.165,.013,.063],[.137,.176,.016,.105],
    [.215,.201,.007,.113],[.267,.251,-.019,.138],[.321,.241,-.033,.131],
    [.394,.248,-.021,.174],[.459,.236,-.013,.185],[.574,.227,.022,.184],
    [.643,.244,.023,.211],[.744,.269,-.003,.207],[.818,.249,.022,.156],
    [.879,.254,-.003,.191],[.953,.177,.021,.151],[1,.139,-.01,.061],
 ]
 const [a,v,c,V]=tex.herm[sign<0?0:1]
 const at=(s,k)=>{
    const [t,r,o,depth]=edges[k],q=2*s-1
    return P(u+o+q*r,h-2.259+1.979*t,d+.185+depth*Math.sqrt(Math.max(0,1-q*q)))
 }
 b.grid('photo',12,edges.length-1,(s,t,j,k)=>at(s,k),
   (s,t,p,i,k)=>uv(mix(a,c,s),mix(V,v,edges[k][0])),1.119)
 for(const dir of [0,1])for(let k=1;k<edges.length;k++){
   const p=at(dir,k-1),q=at(dir,k)
   const back=([x,y,z])=>[x,y,z-.123]
   b.face('stone',p,q,back(q),back(p),S.sand)
 }
 w.raised(u-.236,u+.236,h-.34,h-.247,d,d+.381,S.carved)
 w.raised(u-.179,u+.179,h-2.275,h-2.188,d,d+.203,S.sand)
}

// Short western lights leave room for a tall stone panel, a pendant
// and a carved cartouche. The taller windows further east do not.
function tympanum(w,x,h,d){
 const {b,raised}=w
 const [u,v,U,V]=tex.shell
 for(const sign of [-1,1]){
    const a=x+sign*1.086
    raised(a-.184,a+.184,h+.318,h+.88,d+.046,d+.166,S.plaster,[141,552,233,683])
 }
 const rings=[[0,.066],[.091,.132],[.181,.085],[.263,.201],[.324,.31],
    [.395,.396],[.5,.426],[.568,.484],[.642,.493],[.747,.385],[.847,.331],[.91,.24],[1,.076]]
 b.grid('photo',19,rings.length-1,(s,t,j,k)=>{
   const [f,r]=rings[k],q=(2*s-1)*r
   return P(x+q,h+.185+1.936*f,d+.219+.076*Math.sin(Math.PI*s))
 },(s,t,p,j,k)=>uv(mix(u,U,.501+(2*s-1)*rings[k][1]*.332),
       mix(V,v,.108+.674*rings[k][0])),1.069)
}

function volutes(w,a,c,h,e){
 for(const sign of [-1,1]){
   const x=(a+c)/2+sign*((c-a)/2-.011)
   const steps=[]
   for(let i=0;i<=21;i++){
     const angle=i*.386,r=.183-.00651*i
     steps.push(P(x+sign*r*Math.cos(angle),h+.52+r*Math.sin(angle),e+.189+.022*i/21))
   }
   w.b.rail('stone',steps,.024,5,S.plaster)
 }
}

function head(w,box,i,tall,d){
 const {rim,raised,plate,arch}=w
 const [a,c,y,,h]=box,x=(a+c)/2
 const compact=i<2
 const crest=tall?37.57:27.85
 const spring=tall?36.51:26.93
 const r=compact?1.543:full(i)?1.949:1.681
 const points=arch(x,spring,r,crest-spring,22)
 // The eastern arch dies into the belfry. Truncate the moulding there,
 // retaining the measured radius instead of squeezing the last bay.
 if(i===7){
   const end=points.findIndex(([u])=>u>=width)
   if(end>0){
     const [p,y0]=points[end-1],[q,y1]=points[end]
     points.splice(end,points.length-end,[width,mix(y0,y1,(width-p)/(q-p))])
   }
 }
 rim(points,.121,d,d+.261,S.trim)
 rim(points.map(([u,h])=>[u,h+.113]),.213,d,d+.194,S.carved)
 rim(points.map(([u,h])=>[u,h+.317]),.066,d,d+.324,S.trim)
 if(compact&&!tall){
   plate(a-.262,c+.262,h+.077,spring+.776,d+.047,tex.shell,1.076)
   tympanum(w,x,h,d)
 }else if(tall&&h+.11<spring+.054){
   plate(a-.087,c+.087,h+.11,spring+.054,d+.047,tex.frieze,1.107)
 }
 for(const sign of [-1,1]){
   if(i===7&&sign>0)continue
   const v=x+sign*(r-.211)
   raised(v-.27,v+.27,spring-.159,spring+.074,d,d+.33,S.trim)
   raised(v-.2,v+.2,spring-.253,spring-.155,d,d+.264,S.carved)
   raised(v-.167,v+.167,spring-.644,spring-.221,d,d+.165,S.plaster,tex.upper,.91)
   const q=x+sign*((c-a)/2+.295)
   raised(q-.108,q+.108,y,spring-.471,d,d+.113,S.plaster,tex.render,.922)
 }
 if(tall||!compact){
   const tip=crest+.372
   w.b.grid('stone',3,5,(s,t)=>P(x+(2*s-1)*mix(.09,.178,t),mix(h-.018,tip,t),
    d+.116+.225*t+.027*Math.sin(s*Math.PI)),null,S.trim)
 }
 raised(a-.3,Math.min(c+.3,width),y-.131,y-.004,d,d+.166,S.carved)
 raised(a-.18,c+.18,y-.214,y-.132,d,d+.098,S.trim)
 if(tall&&i===6){
   for(const sign of [-1,1])support(w,x+sign*1.475,spring,d,sign)
 }
}

function row(w,upper){
 const {plate,b}=w
 const d=upper?-.577:-.492
 const y=upper?29.69:18.251,Y=upper?38.7:29.062
 let l=0
 for(let k=0;k<axes.length;k++){
   if(k===6&&!upper)continue
   const box=bounds(k,upper)
   const [a,c,lo,s,h]=box
   const over=(x,X,y,Y)=>plate(x,X,y,Y,d,tex.render,.924)
   if(k===7&&!upper){ // transept
     // The Allegory has a genuine recess. Leave its vault clear.
     const left=48.626,right=51.465
     over(l,left,y,Y)
     over(left,right,y,21.745)
     over(left,right,26.394,Y)
     over(right,a,y,Y)
   }else over(l,a,y,Y)
   over(a,c,y,lo)
   // Quad strips between the arched reveals and the cornice.
   b.grid('photo',24,1,(t,v)=>P(mix(a,c,.5-.5*Math.cos(Math.PI*t)),
      mix(s+(h-s)*Math.sin(Math.PI*t),Y,v),d),
     (t,v)=>uv(mix(21,114,t),mix(1109,677,v)),.924)
   opening(w,box,d,upper?.415:.451,upper?tex.panes:tex.grille,!upper)
   head(w,box,k,upper,d)
   l=c
 }
 plate(l,width,y,Y,d,tex.render,.931)
 for(const [x,span] of pilasters){
   const r=span*(upper?.451:.473),a=x-r,c=x+r
   const s=upper?30.562:19.174
   const h=upper?37.03:27.201
   const e=d+.229
   w.raised(a-.123,c+.123,y,s+.050,d,e+.136,upper?S.plaster:S.sand,
     upper?tex.render:tex.stone,.95)
   w.profile(a-.129,c+.129,[[s-.141,e+.139],[s-.12,e+.187,S.trim],[s,e+.184,S.carved],
     [s+.074,e+.117,S.plaster],[s+.171,e+.102,S.trim],[s+.223,e,S.plaster]])
   w.raised(a,c,s+.187,h,d,e,S.plaster,tex.render,.982)
   for(const sign of [-1,1]){
      const u=x+sign*(r-.064)
      w.raised(u-.055,u+.055,s+.224,h,d,e+.055,S.trim)
   }
   w.raised(a-.118,c+.118,h,h+.085,e,e+.104,S.carved)
   w.raised(a-.215,c+.215,h+.095,h+.847,d,e+.165,S.plaster,
     upper?tex.upper:tex.lower,1.113)
   if(!upper)volutes(w,a,c,h,e)
   w.profile(a-.25,c+.25,[[h+.839,e+.155],[h+.965,e+.232,S.trim],
      [h+1.083,e+.196,S.plaster],[h+1.198,d,S.trim]])
 }
 w.side(0,y,0,Y,-1.806,d)
 w.side(width,y,width,Y,-1.781,d)
}

function cornices(w){
 const {profile,raised}=w
 // The stepped underside crosses the very top of Baťha's close-up.
 // Use its unobstructed left span, registered to the projected levels.
 profile(0,width,[[28.076,-.536],[28.25,-.347,S.carved]])
 const moulding=[[28.25,-.347,184],[28.306,-.29,168],[28.406,-.237,144],
    [28.447,-.155,126],[28.495,-.103,111],[28.584,-.103,96],[28.626,-.029,81],
    [28.723,-.029,65],[28.754,.016,54],[28.868,.04,33],[28.96,.107,8]]
 for(let k=0;k<43;k++){
   w.b.grid('photo',3,moulding.length-1,(s,t,i,j)=>{
      const [y,d]=moulding[j]
      return P((k+s)*width/43,y,d)
   },(s,t,p,i,j)=>uv(mix(113,359,k%2?s:1-s),moulding[j][2]),1.111)
 }
 profile(0,width,[[28.96,.107],[29.111,.151,S.shadow],
   [29.168,.231,S.trim],[29.283,.252,S.carved],[29.349,.131,S.plaster],
   [29.415,-.069,S.trim],[29.55,-.243,S.carved],[29.811,-.586,S.plaster]])
 profile(0,width,[[37.97,-.611],[38.121,-.335,S.trim],[38.225,-.284,S.carved],
    [38.326,-.212,S.plaster],[38.711,-.168,S.shadow],[38.822,-.092,S.carved],
    [38.893,.091,S.plaster],[39.047,.211,S.carved],[39.179,.416,S.trim],
    [39.281,.401,S.carved],[39.316,-1.813,S.shadow]])
 for(let x=.35;x<width-.24;x+=.588){
   raised(x-.127,x+.127,38.364,38.709,-.362,.074,S.trim,tex.upper,.918)
 }
}

export function front(w){
 w.slab(0,width,11.92,39.27,-1.627,S.shadow)
 basement(w)
 row(w,false)
 row(w,true)
 cornices(w)
}
