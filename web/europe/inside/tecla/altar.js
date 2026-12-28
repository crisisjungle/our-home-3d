// Santa Tecla in the inner bay of the east wall of the north transept.
// All dimensions in metres. The caryatids carry the projecting, broken
// centre of the entablature. The four outer monoliths stand independently.
import survey from './survey.json' with {type:'json'}
import {station,both,tau,pi,soft,ivory,black,rust,shadow,mix} from './stonework.js'
import {beretta,carvingDepth} from './beretta.js'
import {enclosure} from './gates.js'
import {teclaAttic} from './acroteria.js'

const s=survey.dims
const sill=s.sill
export const teclaCentre=-24
export const teclaGate=[s.pitch*2.5,s.gate]
const plinth=[
 [.002,.085,3.14,3.976,0x85736a],
 [.085,.149,3.112,3.94,0xaa9387],
 [.149,.194,2.71,3.286,soft],
 [.194,.273,2.674,3.211,ivory],
 [.273,.345,2.331,2.884,soft],
 [.345,.422,2.313,2.824,ivory]
]
function pedestal(a){
  const {block,rib,panel,face,courses,surround}=a
  for(const [y,Y,r,d,col] of plinth)block(-r,r,y,Y,.001,d,col)
  block(-3.022,3.022,.14,1.6,.042,.928,soft)
  courses(0,3.056,.032,[[.159,.237,1.035,shadow],[.237,.279,1.061,ivory],
    [.279,.355,1.017,soft],[1.396,1.473,1.026,soft],[1.471,1.521,1.089,ivory],
    [1.519,1.567,1.044,rust],[1.566,1.65,1.007,soft]])
  for(const sign of both){
    const u=sign*2.531
    surround(u,.457,.941,.81,.844,.027)
    const x=sign*1.448
    block(x-1.48,x+1.48,1.636,2.411,.141,.912,soft)
    for(const [x0,r,d] of [[2.715,.249,.984],[2.217,.244,.923],[1.703,.257,.974],[1.119,.292,1.063]]){
      const c=x0*sign
      panel('pedestal',c-r,c+r,1.606,2.409,.889,d)
      surround(c,1.626,d+.003,r*1.644,.694,.012)
    }
  }
  courses(0,3.046,.048,[[2.318,2.362,.963,shadow],[2.36,2.394,.99,ivory],
    [2.394,2.427,1.013,soft,.022],[2.425,sill,s.trim,ivory,.055]])
  block(-.854,.854,1.573,2.408,.037,1.069,0xc9b196)
  // The flash obscures the middle in 3389. Use the undazzled veining from
  // 3388 and the readable small title from 3389 on its own raised lip.
  face('breccia',-.644,.644,1.622,2.075,1.072,[-.622,.626,1.658,2.07],1.256)
  surround(0,1.619,1.086,1.324,.474,.021)
  surround(0,1.57,1.082,1.571,.603,.013)
  courses(0,.894,.076,[[2.336,2.377,1.111,ivory],[2.377,2.406,1.085,shadow],
    [2.406,2.454,1.041,soft],[2.454,2.51,1.003,ivory]])
  // Paliotto. Its overall proportions and vertical borders are visible in
  // the catalogue. The central scene is partly covered by the cast grille.
  const m=s.slab
  block(-1.764,1.764,.419,1.475,.925,m-.065,ivory)
  courses(0,1.769,.926,[[.424,.465,m+.042,soft],[.465,.511,m,ivory],
    [.511,.557,m-.016,soft],[1.276,1.349,m-.014,soft],[1.349,1.419,m+.057,ivory,.071],
    [1.419,1.458,m+.016,soft,.024],[1.458,1.52,m+.069,ivory,.077]])
  surround(0,.551,m-.031,3.296,.71,.021)
  for(const side of both){
    const x=side*1.03
    block(x-.033,x+.033,.55,1.28,m-.078,m+.001,soft)
    surround(x+side*.288,.615,m-.055,.421,.577,.012)
    rib([[side*.961,.55,m-.022],[side*.961,1.271,m-.022]],.013,ivory)
  }
  block(-.196,.196,1.536,1.736,1.08,1.142,0x88542c,'gold')
  face('label',-.214,.185,1.539,1.772,1.146,[-.232,.176,1.539,1.755],.886)
}
function columns(a){
  const {plates,block,k,mat,at,lathe,rib,face,surround}=a
  const base=sill+s.foot,neck=base+s.ss,crown=neck+s.cap
  block(-2.966,2.966,sill,crown,.002,.179,0x8e7161)
  for(const side of both){
    block(side*2.725-.269,side*2.725+.269,sill,crown,.176,.36,0x714f40)
    block(side*1.438-.307,side*1.438+.307,sill,crown,.169,.443,0x604433)
    const u=side*1.272
    block(u-.116,u+.116,sill,crown,.439,.672,0x9e6d50)
    for(const j of [-1,0,1]){
      const x=u+j*.064
      rib([[x,sill,.669],[x,crown,.669]],.018,0xc89974)
    }
    const x=side*1.058
    block(x-.151,x+.151,sill,crown,.241,.812,0xa18771)
    block(x-.182,x+.182,sill+.019,sill+.136,.421,.857,0xbeb29e)
  }
  for(const [i,u] of [-s.outside,-s.inside,s.inside,s.outside].entries()){
    lathe(u,s.dc,[[sill,.233],[sill+.038,.235],[sill+.044,.202],[sill+.068,.216],
      [sill+.087,.216],[sill+.093,.198],[sill+.13,.185],[base-.028,.203],[base,.195]],black,'dusk',16)
    const key='shaft'+i,[l,,r]=plates[key]
    k.grid(mat,22,5,(t,v)=>{
      const angle=t*tau,radius=mix(.181,.155,v)+.009*Math.sin(pi*v)
      const d=Math.cos(angle),x=Math.sin(angle)
      return at(key,u+x*radius,mix(base,neck,v),s.dc+d*radius,mix(l,r,.5+.482*x),
        mix(base+.034,neck-.039,v),(.79+.22*d)*(i<2?1.13:1.18))
    })
    lathe(u,s.dc,[[neck-.037,.156],[neck-.022,.169],[neck+.009,.168],[neck+.035,.154]],rust,'dusk',16)
    const ac='acanthus'+i
    k.grid(mat,18,5,(t,v)=>{
      const d=Math.cos(t*tau),x=Math.sin(t*tau),rad=.155+.096*v*v
      return at(ac,u+rad*x,mix(neck,crown,v),s.dc+rad*d,mix(plates[ac][0],plates[ac][2],.5+x*.46),
        mix(neck+.01,crown-.016,v),1.24+.24*d)
    })
    for(let j=0;j<8;j++){
      const ang=tau*j/8
      const P=(r,y,delta=0)=>[u+r*Math.sin(ang+delta),neck+y,s.dc+r*Math.cos(ang+delta)]
      for(const y of [.05,.207])rib([P(.154,y),P(.187,y+.082),P(.221,y+.118,-.026),
        P(.234,y+.123,-.063),P(.239,y+.086,-.109)],[.018,.046,.042,.024,.012],0x403531,'dusk',5)
    }
    block(u-.256,u+.256,crown-.081,crown-.038,s.dc-.257,s.dc+.253,black)
    block(u-.271,u+.271,crown-.038,crown+.008,s.dc-.263,s.dc+.271,0x433633)
  }
  for(const [i,sign] of both.entries()){
    const c=s.dot*sign
    block(c-.462,c+.462,sill,crown,.021,.272,soft)
    face('niche'+i,c-.269,c+.269,4.412,5.953,.313)
    surround(c,4.947,.32,.424,.476,.018)
    surround(c,5.498,.319,.388,.283,.017)
    for(const edge of both){
      const x=c+edge*.271
      block(x-.017,x+.017,sill+.113,5.813,.255,.336,ivory)
    }
  }
}
function terms(a){
  const {block,rib,panel,courses,k,point}=a
  for(const [i,sign] of both.entries()){
    const x=sign*s.cx,br=sill+s.dy
    block(x-.097,x+.097,sill,br+.294,.06,.881,soft)
    block(x-.19,x+.19,br+.049,6.155,.293,1.004,0x94715b)
    courses(x,.139,.514,[[sill,sill+.048,1.123,soft,.033],[sill+.046,sill+.147,1.101,ivory,.011],
      [sill+.146,sill+.185,1.087,soft],[br-.068,br+.012,1.167,soft,.049],[br,br+.052,1.219,ivory,.063]])
    const low=sill+.183
    k.grid('dusk',20,12,(u,v)=>{
      const c=tau*u,r=.115+.023*v+.054*v**12
      return [...point(x+r*Math.sin(c),mix(low,br-.042,v),.94+.13*Math.cos(c)+.09*v**10),u,v]
    },soft)
    const key='flutes'+i
    k.grid(a.mat,30,11,(u,v)=>{
      const w=.106+.028*v+.04*v**10,y=mix(low,br-.051,v)
      const d=1.076+.082*v**10+.009*Math.cos(tau*u*6)
      return a.at(key,x+(2*u-1)*w,y,d,x+(2*u-1)*.118,y,1.07)
    })
    panel('bracket'+i,x-.194,x+.194,br+.045,br+.408,.666,1.157,[x-.18,x+.18,br+.04,br+.405])
    // Scale courses on the die. A pair of counter-curves carries the lower
    // moulding into the scroll at each angel's hip.
    for(let j=0;j<3;j++)for(let f=0;f<5;f++){
      const X=x+(f-2+(j%2)*.36)*.068,y=br+.108+j*.046
      rib([[X-.034,y,1.167],[X-.024,y-.028,1.167],[X,y-.037,1.17],[X+.024,y-.028,1.167],[X+.034,y,1.167]],.006,soft,'dusk',4)
    }
    for(const q of both){
      const h=x+.186*q
      const path=Array.from({length:18},(_,j)=>{
        const t=pi*.15+j*.377,r=.151-j*.0069
        return [h,br+.222+r*Math.sin(t),.983+r*Math.cos(t)]
      })
      rib(path,.031,ivory)
    }
    const wingX=x+sign*.202
    rib([[wingX,5.34,.908],[x+sign*.229,5.741,.88],[wingX,5.981,.918],
      [x+sign*.17,6.092,.974],[x+sign*.125,6.081,1.065]],[.048,.101,.082,.061,.04],soft)
    for(let j=0;j<3;j++){
      const X=wingX+j*.018*sign
      rib([[X,5.37+j*.094,.929],[X,5.78,.968+j*.021],[X-sign*.056,6.043,1.001+j*.023]],.016,ivory)
    }
  }
}
function roof(a){
  const {block,k,mat,at,courses,face,rake}=a
  courses(0,2.98,.02,[[6.129,6.191,1.049,soft],[6.19,6.247,1.078,ivory,.029],
    [6.246,6.311,1.021,soft],[6.31,6.364,1.064,ivory,.023],[6.363,6.415,1.067,soft,.048],
    [6.414,6.724,1.013,rust],[6.721,6.776,1.061,soft,.066],[6.776,6.819,1.082,ivory,.084],
    [6.819,6.966,1.019,shadow,.048],[6.966,7.008,1.159,ivory,.191]])
  face('frieze',-2.969,2.969,6.189,6.766,1.084)
  for(const side of both){
    const x=side*s.cx
    courses(x,.197,.531,[[6.109,6.165,1.332,soft,.017],[6.163,6.205,1.377,ivory,.042],
      [6.205,6.286,1.318,soft],[6.286,6.363,1.352,ivory,.019],[6.363,6.395,1.347,soft,.035],
      [6.394,6.755,1.326,rust],[6.754,6.826,1.405,ivory,.044],[6.825,7.113,1.402,shadow,.073],
      [7.112,7.187,1.457,soft,.102],[7.187,7.256,1.504,ivory,.143]])
    face('cap',x-.182,x+.182,6.366,6.746,1.338,[x-.17,x+.17,6.541,6.732])
    for(let i=0;i<10;i++){
      const u=side*(1.454+.166*i)
      block(u-.044,u+.044,6.809,6.966,.962,1.131,soft)
    }
    for(let i=0;i<5;i++){
      const u=x+(i-2)*.096
      block(u-.028,u+.028,6.844,7.12,1.341,1.453,soft)
    }
  }
  // The siren and rosette relief is on the soffit, visible when looking up.
  block(-1.628,1.628,7.159,7.264,.223,1.463,soft)
  k.grid(mat,47,19,(u,v)=>{
    const r=mix(-.701,.718,u),t=mix(6.712,7.098,v)
    const y=7.117-.017*Math.sin(pi*v)-4*carvingDepth('cap',r,t)
    return at('cap',mix(-.809,.809,u),y,mix(.837,1.412,v),r,t,1.2)
  })
  for(let i=0;i<13;i++){
    const x=(i-6)*.128
    block(x-.036,x+.036,6.797,6.955,.946,1.124,soft)
  }
  for(const sign of both)for(const [offset,t,d,col,plate] of [
    [0,.133,1.273,shadow,false],[.132,.09,1.323,ivory,true],
    [.221,.094,1.392,soft,true],[.313,.093,1.478,ivory,false]
  ]){
    const a0=sign<0?-1.604:.576,b0=sign<0?-.576:1.604
    const h=f=>{
      const q=sign<0?f:1-f
      return 7.249+.538*q-.179*q*q+offset
    }
    rake(a0,b0,h,f=>h(f)+t,.425,d,col,9,plate?'pediment':null)
  }
  for(const sign of both){
    const h=f=>7.247+.204*(sign<0?f:1-f)
    rake(sign<0?-.541:0,sign<0?0:.541,()=>7.241,h,.192,.79,ivory)
  }
}
export function santaTecla(k){
  const a=station(k,teclaCentre,'teclaMarble',survey.plates,2.06)
  pedestal(a)
  columns(a)
  terms(a)
  beretta(a)
  roof(a)
  teclaAttic(a)
  enclosure(a,...teclaGate,.151,s.rail)
}
