// Outer bay, Altare della Presentazione. The 694 × 961 drawing in
// Nuovi Annali p.238 fig.6 is the elevation register. Its own marble
// hatch is never projected. Stone colours are from the adjacent views.
import study from './presentazione.json' with {type:'json'}
import depthData from './presentazione.bin'
import {ivory,soft,shadow,black,both,mix,pi} from '../tecla/stonework.js'
import {grille} from './grille.js'
import {makeStone} from './stone.js'

const p=study.measures
const X=x=>(x-348.5)/p.ppm,Y=y=>(942-y)/p.ppm
export const presentation={z:33.6,d:3.687,half:2.541,gate:p.gate,gateR:p.gateWidth}
const inner=X(472),outer=X(572)
const deck=Y(713),base=Y(612),shaft=Y(594)
const light=0xe3d4c3,back=0xb4a997
function relief(a,tag,x,X,y,Y,d,gain=1){
  const [w,h]=study.fields[tag]
  a.k.grid(a.mat,w-1,h-1,(u,v)=>a.at(tag,mix(x,X,u),mix(y,Y,v),d+a.depth(tag,u,v),u,v,gain))
}

function platform(a){
  const {block,courses,tablet,surround,face}=a
  for(const [lo,hi,r,d,c] of [
    [.001,.068,1.631,3.687,shadow],[.067,.14,1.611,3.647,soft],
    [.003,.42,2.494,1.124,back],[.14,.282,1.318,2.444,soft],
    [.28,.398,1.152,2.232,ivory],[.396,Y(718),2.337,.978,light]
  ])block(-r,r,lo,hi,.006,d,c)
  courses(0,2.358,.06,[
    [Y(888),Y(881),1.127,soft,.109],[Y(881),Y(876),1.091,ivory,.072],
    [Y(876),Y(867),1.04,ivory,.046],[Y(867),Y(863),1.028,soft,.018],
    [Y(777),Y(773),1.039,ivory,.031],[Y(773),Y(766),1.066,soft,.047],
    [Y(766),Y(761),1.105,ivory,.065],[Y(761),Y(755),1.044,soft,.036],
    [Y(755),Y(750),1.026,light],[Y(750),Y(744),1.015,soft,.016],
    [Y(721),Y(716),1.141,soft,.014],[Y(716),Y(711),1.167,ivory,.028]
  ])
  for(const s of both){
    surround(s*1.621,Y(863),.993,1.254,Y(781)-Y(863),.023)
    surround(s*1.635,Y(743),.994,1.246,Y(723)-Y(743),.017)
  }
  block(-.881,.881,Y(758),deck,.499,1.073,ivory)
  tablet('panel',-.777,.777,Y(744),Y(718),1.081,1.013)
  surround(0,Y(745),1.09,1.581,Y(718)-Y(745),.014)
  // Mensa and the separate Tantardini paliotto. Its carved edge at the
  // bottom carries the photographed signature and date, never a font.
  block(-.985,.985,Y(902),Y(798),.778,p.slab-.061,soft)
  courses(0,.986,.818,[
    [Y(912),Y(905),p.slab+.091,shadow,.058],[Y(905),Y(898),p.slab+.086,ivory,.027],
    [Y(807),Y(802),p.slab+.054,soft,.011],[Y(802),Y(794),p.slab+.09,ivory,.046],
    [Y(794),Y(792),p.slab+.062,shadow,.037]
  ])
  const z=p.slab-.006
  relief(a,'nativita',-.869,.869,Y(888),Y(814),z-.016,1.117)
  for(const s of both){
    const x=.927*s
    block(x-.064,x+.064,Y(898),Y(805),.787,z+.046,soft)
    block(x-.053,x+.053,Y(898),Y(805),.918,z+.078,light)
  }
  block(-.883,.883,Y(898),Y(887),p.slab-.066,z+.045,ivory)
  block(-.882,.882,Y(815),Y(805),p.slab-.078,z+.066,ivory)
  face('signature',-.877,.877,Y(896),Y(890),z+.047,[0,1,0,1],1.047)
  surround(0,Y(889),z+.043,1.728,Y(814)-Y(889),.022,soft)
  // The opening in the right plinth appears in the 2013 and 2016 views.
  a.oval(1.471,.971,.997,.131,.166,.019,0x605244,'dusk',16,5)
  a.ring(1.471,.969,1.015,.139,.175,.017,soft)
}
function pedestals(a){
  const {block,courses,tablet,surround}=a
  for(const s of both){
    const x=s*1.592
    block(x-.734,x+.734,Y(713),base,.029,1.053,soft)
    courses(x,.716,.212,[
      [Y(717),Y(709),1.227,ivory,.056],[Y(709),Y(702),1.185,soft,.042],
      [Y(702),Y(697),1.136,ivory,.025],[Y(624),Y(619),1.192,soft,.016],
      [Y(619),Y(613),1.243,light,.06],[Y(613),base,1.262,soft,.064]])
    for(const [i,axis] of [inner,outer].entries()){
      const u=axis*s
      block(u-.193,u+.193,Y(703),Y(621),.044,p.base-.013,light)
      tablet(i?'cream':'veins',u-.126,u+.126,Y(691),Y(635),p.base,1.052)
      surround(u,Y(695),p.base+.008,.294,Y(631)-Y(695),.014)
      surround(u,Y(698),p.base+.016,.337,Y(628)-Y(698),.012)
    }
    const u=s*1.592
    block(u-.264,u+.264,Y(701),Y(622),.049,1.113,soft)
    relief(a,s<0?'sceneL':'sceneR',u-.237,u+.237,Y(698),Y(625),1.147,1.173)
    surround(u,Y(700),1.182,.495,Y(624)-Y(700),.013)
  }
}
function corinthian(a){
  const {block,tablet,surround,lathe,capital,portrait}=a
  for(const [i,u] of [-outer,-inner,inner,outer].entries()){
    block(u-.178,u+.178,base,Y(289),.018,.578,0xb8a695)
    block(u-.214,u+.214,base,base+.041,.622,1.313,0x45352f)
    lathe(u,p.dc,[[base+.032,.192],[base+.047,.19],[base+.058,.164],
      [base+.066,.183],[base+.071,.184],[base+.118,.149],
      [base+.123,.155],[base+.139,.149],[shaft,.143]],black,'dusk',18)
    a.shaft('pillar'+i,u,p.dc,.149,shaft-.006,Y(331),0xffede1)
    lathe(u,p.dc,[[Y(335),.136],[Y(332),.156],[Y(326),.141]],0x352e2a,'dusk',16)
    capital('capital'+i,u,p.dc,Y(332),Y(294),.96)
  }
  for(const sign of both){
    const x=sign*1.593
    block(x-.371,x+.371,base,Y(292),.011,.251,0xbaad9f)
    block(x-.329,x+.329,base,Y(388),.176,.436,soft)
    tablet('niche',x-.237,x+.237,Y(461),Y(393),.481,.792)
    surround(x,Y(607),.49,.491,Y(391)-Y(607),.021,ivory)
    surround(x,Y(383),.44,.481,Y(337)-Y(383),.016)
    surround(x,Y(373),.442,.339,Y(347)-Y(373),.013)
    tablet(sign<0?'swagL':'swagR',x-.259,x+.259,Y(331),Y(295),.592,.971)
    block(x-.278,x+.278,base,base+.042,.131,1.202,ivory)
  }
  portrait('martin',18,1.008)
  portrait('beggar',16,1.083)
  portrait('catherine',21,1.063)
  // Pins along the edge of the wheel carried at the saint's side.
  a.rib([[1.366,3.042,1.031],[1.354,3.463,1.066],[1.373,3.778,1.038]],.032,0x9d8873)
  for(let j=0;j<6;j++){
    const y=3.166+.101*j
    a.rib([[1.354,y,1.048],[1.361,y,1.087]],.011,0x4b3c31,'iron',5)
  }
}
// The central pale stone is a forced-perspective chapel within the
// reredos. Its octagonal coffers, conch, back panel, steps and side
// groups occupy different returns. Neither face is a flat altar poster.
function chapel(a){
  const {k,at,mat,block,tablet,courses,rib,portrait}=a
  const h=Y(427),r=.839,depth=p.arch
  const end=Y(481),width=.466,wall=p.shell
  const curve=(u,v,t=0)=>{
    const phi=(u-.5)*pi
    const R=mix(r,width,v)-t
    return [R*Math.sin(phi),mix(h,end,v)+R*Math.cos(phi),mix(depth,wall,v)]
  }
  const n=32
  function rim(R,y,z,r,c){
    const path=Array.from({length:n+1},(_,i)=>{
      const phi=(i/n-.5)*pi
      return [R*Math.sin(phi),y+R*Math.cos(phi),z]
    })
    rib(path,r,c)
  }
  block(-.927,.927,deck,Y(291),.002,.081,soft)
  block(-.908,.908,deck,Y(306),.064,.091,ivory)
  // The tapered intrados maps from one photographed arch to the
  // other. Raised edges and recessed centres share the same surface
  // as the eight heads between them in Darafsh photograph 211.
  const [countU,countV]=study.fields.coffers
  k.grid(mat,countU-1,countV-1,(u,v)=>{
    const elevation=a.depth('coffers',u,1-v)
    return at('coffers',...curve(u,v,elevation),u,1-v,1.403)
  })
  for(const [delta,z,rad,c] of [[0,.018,.018,soft],[.047,.029,.034,ivory],[.083,.009,.021,soft],
    [.112,.004,.012,ivory]])rim(r+delta,h,depth+z,rad,c)
  block(-.055,.055,Y(336),Y(293),.438,.617,light)
  a.surround(0,Y(335),.626,.098,Y(301)-Y(335),.009)
  for(const sign of both){
    const u=sign*.674
    // Narrow front jambs leading to two oblique returns and small rear
    // pilasters. Both are stopped by an impost below the vaulted recess.
    block(.916*sign-.067,.916*sign+.067,deck,Y(295),.051,depth,ivory)
    for(const y of [-.046,0,.027]){
      const x=.927*sign
      block(x-.102,x+.102,h+y,h+y+.025,depth-.223,depth+.067,ivory)
    }
    k.grid(mat,11,3,(s,t)=>{
      const x=mix(r,width,s)
      return at('back',sign*x,mix(deck,mix(h,end,s),t),mix(depth,wall,s),s,t,.756+.217*t)
    })
    for(const t of [0,.034,.076]){
      rib([[sign*(r-.008),h-t,depth],[sign*(width-.017),end-t,wall]],.017,ivory)
    }
    const axis=.418*sign
    block(axis-.068,axis+.068,deck,end,.086,wall+.01,ivory)
    tablet('flank',axis-.067,axis+.067,Y(575),Y(496),wall+.031,1.06,.072)
    courses(axis,.067,.073,[[end-.109,end-.067,wall+.031,ivory,.004],
      [end-.067,end-.037,wall+.048,back,.017],[end-.037,end,wall+.063,light,.024]])
    // Fine rails bordering the perspective side openings.
    const p0=[sign*(r-.008),h-.151,depth],p1=[sign*(width-.011),end-.103,wall]
    rib([p0,p1],.035,light)
    rib([p0,[sign*(r-.013),deck,depth]],.021,soft)
    block(u-.222,u+.222,Y(343),Y(292),.083,.199,soft)
    tablet('voussoir',u-.173,u+.171,Y(325),Y(299),.301,1.32,.126)
  }
  rim(width,end,wall+.007,.023,ivory)
  rim(.317,end,wall+.005,.017,soft)
  // The tiny shell dies into the back wall, with individual radial ribs.
  k.grid(mat,31,9,(u,v)=>{
    const t=pi*u,R=.281*v
    const x=R*Math.cos(t),y=R*Math.sin(t)
    const z=wall-.021+.029*v+.005*Math.cos(t*21)
    const U=.5+.472*v*Math.cos(t)
    const V=.017+.961*v*Math.sin(t)
    return at('vault',x,end+y,z,U,V,1.427)
  })
  for(let j=1;j<20;j++){
    const t=j*pi/20
    rib([[.065*Math.cos(t),end+.065*Math.sin(t),wall-.009],
      [.265*Math.cos(t),end+.265*Math.sin(t),wall+.009]],.004,soft,'dusk',4)
  }
  a.oval(0,end+.006,wall+.009,.048,.021,.021,soft)
  tablet('back',-.352,.352,Y(645),end-.01,wall,.985,.074)
  tablet('back',-.306,.308,end+.009,end+.353,.103,.91,.064)
  // The small Virgin faces the high priest. Nine visible steps in
  // Darafsh 211, 212 and Kamaras 30732564461; earlier descriptions of
  // the altar mention a different staircase.
  const low=Y(712),high=Y(644)
  const bottom=-X(319),last=-X(331)
  block(-.951,.951,deck-.06,low,.038,1.085,light)
  for(let j=0;j<9;j++){
    const t=j/9,T=(j+1)/9,d=mix(.964,p.summit,t)
    const w=mix(bottom,last,t),y=mix(low,high,t),Y=mix(low,high,T)
    block(-w,w,deck-.019,Y,.09,d,ivory)
    block(-w-.003,w+.003,Y-.012,Y,.093,d+.012,soft)
    a.face('stair',-w,w,y+.001,Y-.01,d+.001,[.01,.99,t,T],1.18)
  }
  block(-.485,.485,deck,high,.079,p.summit,ivory)
  for(const sign of both){
    k.grid(mat,1,6,(u,v)=>{
      const x=mix(mix(bottom,last,v),mix(.457,.438,v),u)
      return at('cream',sign*x,mix(low,high,v),mix(.953,p.summit,v),u,v,.938+.151*v)
    })
    block(sign*.655-.221,sign*.655+.221,deck-.025,deck+.091,.062,.788,ivory)
  }
  for(const tag of ['backL','backR','witnessL','witnessR','priest','father','attendantL','basket','attendantR','virgin'])
    portrait(tag,tag==='priest'||tag==='virgin'?24:16,tag==='attendantR'?1.241:1.202)
}
function roof(a){
  const {block,courses,rake,portrait}=a
  const z=p.cornice
  courses(0,2.326,.017,[
    [Y(296),Y(291),z-.223,soft],[Y(291),Y(284),z-.172,ivory,.012],
    [Y(284),Y(278),z-.151,soft,.021],[Y(278),Y(256),z-.194,light],
    [Y(256),Y(249),z-.132,soft,.047],[Y(249),Y(243),z-.091,ivory,.093],
    [Y(243),Y(239),z-.043,soft,.14],[Y(239),Y(234),z,ivory,.194]
  ])
  for(const side of both){
    const x=outer*side
    courses(x,.194,.912,[
      [Y(296),Y(291),z-.061,ivory,.012],[Y(291),Y(283),z-.124,soft,.014],
      [Y(283),Y(277),z-.051,ivory,.026],[Y(277),Y(255),z-.119,light],
      [Y(255),Y(247),z-.072,soft,.048],[Y(247),Y(241),z-.006,ivory,.076],
      [Y(241),Y(234),z+.037,soft,.105],[Y(234),Y(225),z-.173,ivory,.023]
    ])
    const u=inner*side
    block(u-.158,u+.158,Y(234),Y(218),.364,1.174,light)
    const l=side<0?-1.49:0,h=side<0?0:1.49
    const y=t=>Y(235)+.579*(side<0?t:1-t)
    rake(l,h,()=>Y(236),t=>y(t)+.015,.373,p.pediment-.093,light)
    for(const [low,high,at,c] of [[-.193,-.16,-.042,soft],[-.16,-.106,-.029,ivory],
      [-.102,-.059,.001,soft],[-.059,-.034,.016,ivory],[-.034,.004,.035,light]]){
      const delta=low*2.417
      rake(side<0?l-delta:0,side<0?0:h+delta,t=>y(t)+(side<0?t:1-t)*low,
        t=>y(t)+(side<0?t:1-t)*low+high-low,.418,p.pediment+at,c)
    }
  }
  block(-.191,.191,Y(172),Y(165),.473,1.119,ivory)
  for(let i=0;i<5;i++)portrait('crest'+i,14,1.085)
}
export function presentazione(k){
  const a=makeStone(k,presentation.z,'bustiMarble',study,depthData,1.719)
  platform(a)
  pedestals(a)
  corinthian(a)
  chapel(a)
  roof(a)
  grille(a,p.gateWidth,p.gate,p.gatePeak)
}
