// Fronts of 552, 551, 550, 549 and 548. Window centre lines are from
// A10/A19/A33 and the vertical slices of the 2023 municipal surface.
import {mortar,slate,pale,timber,green,brass,wall,texture,dye} from './frame.js'
import {bays,shopMin} from './atlas.js'
import {crowns} from './gables.js'
import {surfaces} from './surfaces.js'

const colour=[[.552,.387,.254],[.676,.623,.55],[.548,.277,.18],[.681,.589,.344],[.528,.487,.441]]
const levels=[28.23,27.62,26.32,25.4,24.732]
const axes=[[2.31,4.32,6.56,8.51],[3.4,6.994,9.659,12.352],[1.73,4.405,7.5,10.202],[2.868,5.875,8.931],[2.117,4.578,7.106,9.641]]
const lights=[
  [[25.846,27.608,.886],[21.669,23.799,.811],[18.143,19.875,.879]],
  [[24.464,26.103,1.268],[19.271,21.529,1.248],[14.725,17.223,1.507]],
  [[23.533,25.338,1.318],[18.98,21.239,1.336],[13.547,16.198,1.378]],
  [[22.994,24.401,1.169],[18.69,20.788,1.107],[14.121,16.43,1.206]],
  [[22.706,24.153,1.054],[18.331,20.498,1.084],[13.415,15.791,1.161]],
]
const belts=[
  [[13.894,.173],[16.61,.132],[25.676,.164]],
  [[13.493,.313],[22.992,.142],[27.602,.283]],
  [[12.461,.184],[17.52,.163],[22.014,.098]],
  [[11.206,.174],[17.836,.141],[21.943,.219]],
  [[12.149,.207],[16.949,.137],[21.778,.146]],
]
function shop(b,s,walk){
  const {f,tint}=s,i=f.i
  const level=u=>walk(...f.plan(u,.282))
  const low=Math.min(level(.125),level(f.w-.125),7.46)-.147
  const name='shop'+i
  // The photo is rectified in the frame of the wall. Preserve its
  // coordinate system through the jamb recesses and stone plinths.
  const strip=(a,c,l,h,d=0,t=1)=>{
    if(c-a<.005||h-l<.005)return
    s.patch(name,a,c,l,h,d,t,a/f.w,c/f.w,(l-shopMin)/(f.base-shopMin),(h-shopMin)/(f.base-shopMin))
  }
  b.prism('work',f,-.014,f.w+.014,low,f.base,-.382,-.176,dye(tint,.418))
  const colour=i===2?[.14,.093,.074]:i===3?[.083,.065,.044]:timber
  const cut=bays[i]
  for(let n=0;n<=cut.length;n++){
    const a=n?cut[n-1][1]:0,c=n===cut.length?f.w:cut[n][0]
    const y=level((a+c)*.5)
    strip(a,c,low,f.base)
    // Short stone plinth below the two cream shopfronts.
    if(c-a>.159&&i!==2){
      strip(a,c,low,y+.332,.022,.65)
      b.prism('work',f,a,c,y+.313,y+.359,-.041,.052,dye(slate,.819))
    }
  }
  for(const [j,[a,c]] of cut.entries()){
    const g=level((a+c)*.5)
    const sill=i===2&&j>0?g+(j===1?.447:.934):g
    const split=i===0&&j===1?3:c-a>1.537?2:1
    const r=i===1?.125:i===3?.051:.086
    const reveal=i===0||i===3?-.061:-.099
    strip(a,c,low,sill,.008,.81)
    strip(a,c,sill,f.base,reveal,.937)
    for(const [q,k]of [[a,-1],[c,1]]){
      const l=q+Math.min(0,k*r),h=l+r
      b.prism('work',f,l,h,low,f.base,-.121,.071,dye(i===2?colour:tint,.666))
      strip(l,h,low,f.base,.073,.827)
      if(r>.06)b.prism('work',f,l-.027,h+.027,low,g+.251,-.112,.123,dye(mortar,.457))
    }
    const w=c-a
    for(let m=0;m<=split;m++){
      const u=a+w*m/split
      const thick=m===0||m===split?.047:.032
      b.prism('work',f,u-thick,u+thick,sill,f.base,reveal-.024,reveal+.064,colour)
      strip(u-thick,u+thick,sill,f.base,reveal+.066,1.06)
    }
    if(i===0||i===1||i===3||j===0){
      b.prism('work',f,a,c,sill,sill+.15,reveal-.034,reveal+.053,dye(colour,.718))
      b.prism('work',f,a,c,f.base-.123,f.base-.054,reveal-.034,reveal+.026,dye(colour,.837))
      if(split===2&&i!==4){
        for(const side of [-1,1]){
          const u=(a+c)*.5+.085*side
          b.line('work',f(u,sill+.817,reveal+.119),f(u,sill+1.103,reveal+.119),.015,5,dye(brass,.696))
          for(const y of [.819,1.102])b.line('work',f(u,sill+y,reveal),f(u,sill+y,reveal+.124),.013,4,brass)
        }
      }
    }
    if(sill>g+.106)b.prism('work',f,a-.032,c+.032,sill-.063,sill+.016,-.115,.099,dye(slate,.931))
    else b.prism('work',f,a,c,g-.066,g+.013,-.139,.129,dye(slate,.726))
    b.prism('work',f,a,c,f.base-.024,f.base,-.126,.003,dye(colour,.688))
  }
}
function balcony(b,f,l,r,y,z,h,count){
  b.prism('work',f,l-.087,r+.087,y-.215,y-.045,-.056,z+.072,mortar)
  b.prism('work',f,l-.11,r+.11,y-.075,y,-.059,z+.103,pale)
  for(const [a,c,d,e,n]of [[l,r,z,z,count],[l,l,.035,z,5],[r,r,z,.035,5]]){
    for(const [at,thickness]of [[h,.028],[.084,.019],[h-.174,.018]]){
      b.line('iron',f(a,y+at,d),f(c,y+at,e),thickness,6)
    }
    for(let i=0;i<=n;i++){
      const u=a+(c-a)*i/n,v=d+(e-d)*i/n
      b.line('iron',f(u,y,v),f(u,y+h,v),i%4?.014:.021,5)
    }
  }
}
function oriel(b,s){
  const {f,patch}=s
  const a=1.095,c=4.022,y=16.846,h=22.037
  const sections=[[a,.015,0],[1.559,1.02,.171],[3.556,1.02,.839],[c,.015,1]]
  for(let i=1;i<sections.length;i++){
    const [l,d,p]=sections[i-1],[r,e,q]=sections[i]
    b.face('front',f(l,y,d),f(r,y,e),f(r,h,e),f(l,h,d),1.024,
      [[p,0],[q,0],[q,1],[p,1]].map(t=>texture('head0',...t)))
    for(const [lo,hi,z]of [[16.836,17.053,.096],[17.996,18.094,.054],[21.201,21.29,.055]]){
      b.line('work',f(l,(lo+hi)/2,d),f(r,(lo+hi)/2,e),z,7,mortar)
    }
  }
  b.prism('work',f,1.177,3.93,16.673,16.86,-.072,.918,dye(mortar,.64))
  for(const x of [1.426,3.715]){
    for(let j=0;j<5;j++)b.prism('work',f,x-.157,x+.157,15.199+j*.303,15.544+j*.303,.024,.233+.147*j,dye(mortar,.662+j*.049))
  }
  for(const x of [1.11,1.572,3.573,4.01]){
    const z=x<1.5||x>3.7?.085:1.033
    b.line('work',f(x,17.17,z),f(x,21.967,z),.061,6,mortar)
    s.orb(x,21.819,.081,.351,z,slate)
  }
  for(const x of [1.741,2.253,2.809,3.34])b.ring('work',f,x,17.528,1.041,.215,.024,4,mortar)
  const [x,z]=f.plan(2.497,.534)
  b.lathe('work',x,21.833,z,[[0,.767],[.245,.931],[.588,.696],[1.022,.458],[2.392,.127],[2.605,.05],[2.854,.016]],8,green,Math.PI/8,.833)
  s.orb(2.497,24.385,.078,.233,.534,slate)
  for(const [u,l]of [[1.317,4.122],[6.054,9.268]]){
    s.belt(u,l,21.691,.094,.081)
    s.edge(u,21.751,23.96,.198)
    s.edge(l-.201,21.751,23.96,.201)
  }
}

function timberBay(b,s){
  const {f}=s
  const l=4.671,r=9.23,h=18.012,y=13.719,z=1.272
  for(const [a,c,m,n,u,v]of [[l,l,.012,z,.717,.192],[l,r,z,z,0,1],[r,r,z,.013,.231,.802]]){
    b.face('front',f(a,y,m),f(c,y,n),f(c,h,n),f(a,h,m),1,
      [[u,0],[v,0],[v,1],[u,1]].map(t=>texture('head1',...t)))
  }
  for(const x of [l,l+.632,r-.681,r]){
    b.prism('work',f,x-.078,x+.078,y+.111,h-.094,z-.115,z+.046,timber)
    for(let j=0;j<6;j++){
      b.prism('work',f,x-.116,x+.116,y+.393+j*.611,y+.468+j*.611,z-.052,z+.085,dye(timber,1.458))
    }
  }
  for(const a of [13.613,14.56,17.623]){
    b.prism('work',f,l-.223,r+.223,a,a+.106,-.03,z+.115,timber)
    b.prism('work',f,l-.176,r+.176,a+.109,a+.184,-.022,z+.044,dye(timber,1.736))
  }
  balcony(b,f,l+.279,r-.266,h+.22,z+.057,.944,24)
  // Projecting stone portal, visible from the west in A19 & A33.
  for(const q of [l-.269,r-.321]){
    b.prism('work',f,q,q+.493,7.574,12.91,-.077,.333,dye(mortar,.338))
    b.prism('work',f,q-.067,q+.548,12.41,12.617,-.1,.43,dye(mortar,.574))
    for(let i=0;i<5;i++)b.prism('work',f,q-.077,q+.561,12.586+i*.18,12.788+i*.18,-.12,.581+.166*i,dye(mortar,.485))
  }
  s.belt(l-.389,r+.34,13.12,.492,1.274,.845)
}
function arch(b,s,x,y,w,h,z,tint,r=.06){
  b.rail('work',Array.from({length:19},(_,i)=>{
    const a=Math.PI*i/18
    return s.f(x+w*Math.cos(a),y+h*Math.sin(a),z)
  }),r,7,tint)
}
function details(b,s){
  const {f,light,belt}=s,i=f.i
  for(const [j,[lo,hi,w]]of lights[i].entries()){
    for(const [k,u] of axes[i].entries()){
      if((i===0&&j>0)||(i===1&&(k===1||k===2)&&j===2))continue
      light(u,lo,hi,w)
      if(i===1||i===3)belt(u-w*.5-.291,u+w*.5+.291,hi+.23,.136,.214)
      if(i===4&&j>0){
        arch(b,s,u,hi+.623,w*.68,.317,.139,mortar,.074)
        belt(u-w*.875,u+w*.875,hi+.487,.074,.16)
      }
      if(i===2&&j>0)arch(b,s,u,hi+.291,w*.578,.267,.114,mortar,.059)
    }
  }
  for(const [y,h] of belts[i])belt(0,f.w,y,h,.17)
  if(i===0){
    oriel(b,s)
    arch(b,s,4.263,10.91,2.362,1.626,.18,mortar,.108)
    arch(b,s,4.263,10.91,2.273,1.513,.181,pale,.049)
    for(const u of [6.724,8.34])light(u,15.118,16.425,.416,.08,.111)
  }
  if(i===1){
    timberBay(b,s)
    for(const u of [2.463,6.886,11.821])arch(b,s,u,10.275,1.487,1.456,.134,dye(mortar,.65),.091)
    for(const l of [.107,13.838])for(let j=0;j<24;j++){
      const y=13.925+j*.564,w=j%2?.572:.731
      s.panel(l===.107?.04:f.w-w,l===.107?w:f.w-.027,y,y+.517,.073,.975)
    }
  }
  if(i===2){
    arch(b,s,2.435,10.988,1.431,1.039,.162,mortar,.083)
    arch(b,s,7.01,10.787,1.185,.821,.15,mortar,.077)
    for(const u of [2.937,5.729,8.731])s.edge(u,12.893,25.975,.265,.072)
    s.oval(5.903,15.165,.386,.765,.047,.026)
  }
  if(i===3){
    balcony(b,f,4.185,7.48,13.718,.831,.947,22)
    for(const u of [4.372,7.275]){
      for(let k=0;k<4;k++)b.prism('work',f,u-.137,u+.137,12.875+k*.163,13.081+k*.163,-.025,.221+.146*k,mortar)
    }
  }
  if(i===4){
    for(const u of [3.527,5.866,8.412])s.edge(u,16.99,21.584,.168,.054)
    arch(b,s,2.976,10.784,1.262,.377,.092,dye(mortar,.712),.056)
  }
}
export function fronts(b,walk){
  const ff=axes.map((_,i)=>wall(i))
  for(const [i,f]of ff.entries()){
    const s=surfaces(b,f,colour[i])
    shop(b,s,walk)
    s.panel(0,f.w,f.base,levels[i])
    if(i>0){
      const g=ff[i-1]
      const hi=Math.max(levels[i-1],levels[i])
      b.face('work',g(g.w,7.381),f(0,7.381),f(0,hi),g(g.w,hi),dye(colour[i],.877))
    }
    crowns[i](b,s)
    details(b,s)
    for(const u of (i===1?[.031,14.312]:i===4?[.122]:[.121,f.w-.092])){
      const [x,z]=f.plan(u,.169)
      b.post('work',x,z,.068,7.601,levels[i]+.04,7,dye(green,.767))
    }
  }
}
