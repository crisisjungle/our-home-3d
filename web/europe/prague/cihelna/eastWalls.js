import * as T from 'three'
import {mix,frame} from '../vitus/mesh.js'
import {axes,panel,pipe,lead,iron,ash,sill,shadow,timber,glass} from './skin.js'
import {corner} from './eastRoof.js'
import {gateway} from './gateway.js'
import {wallLamp} from './museum.js'

const {W1,W2,W3,W4,W5,W6,W7,W8,W9,W10}=axes
const ivory=[.792,.731,.64],white=[.737,.706,.633],shade=[.366,.33,.289]
const ochre=[.384,.293,.109],rust=[.277,.201,.072],sand=[.46,.356,.136]
const dark=[.024,.016,.012],nut=[.132,.048,.024],brass=[.444,.203,.057]
const rose=[.691,.286,.241],brown=[.231,.088,.041]
const yellow=[.59,.421,.117],ironOxide=[.134,.107,.085]
const golden=k=>k==='W1'||k==='W5'||k==='W9'||k==='W10'
const d0={W1:-.56,W2:-.437,W3:-.469,W4:-.096,W5:-.491,W6:-.044,W7:-.913,W8:-.154,W9:-.469,W10:-.784}

// Local sign typesetting. Only the words visible in the panorama are used.
// The temporary poster and the obscured prefix are not interpolated.
const names=[
  ['CAFE CIHELNA','#3c1a1a',93,995],
  ['COFFEE MUSEUM PRAHA','#fbe4cf',71,977],
  ['KAFKA MUSEUM SHOP','#351d1d',82,1008],
  ['COFFEE','#1d1936',107,862],
  ['MUSEUM','#191330',102,875],
  ['PRAHA','#211d3a',105,718],
  ['KAFKA','#eee7db',98,739],['MUSEUM','#eee7db',98,861],['SHOP','#eee7db',98,675],
  ['Nº 102','#ecdebd',116,925],['2','#f6ebcb',107,496],['102','#f6e4bc',106,843],
  ['T E R R A C E','#ece3ce',84,841],['R E S T A U R A N T','#ece3ce',91,938],
  ['PEDAL CAR MUSEUM','#fff2d7',97,953],['BRICKS','#f2ede2',113,872],
  ['SPECIAL OFFER','#fff4e2',85,925],
  ['PRAŽSKÁ KANALIZACE','#37343a',91,1007],
  ['MALOSTRANSKÁ','#642c16',103,956],['PIVNICE','#642c16',108,697],['TERRACE','#372017',111,947],
  ['WHITE SWAN','#f4eee7',103,920],['BOUTIQUE APARTMENTS','#ebe6df',79,959],
  ['3','#f2efe6',114,385],['RESTAURANT','#efe3c8',73,954],
  ['& PUB','#efe3c8',93,750],['190 SEATS','#efe3c8',83,875],
  ['LUNCH','#f0e1c3',91,759],['DINNER','#f0e1c3',91,786],
  ['MALOSTRANSKÁ','#f6d189',85,967],['PIVNICE','#f6d189',94,705],
  ['FISH RESTAURANT','#563a2a',91,981],['CAFE · CZECH FISH','#695244',88,981],
  ['SEAFOOD · PICNIC','#735542',88,981],['CZECH FISH','#64422f',91,932]]
export function storeSign(){
  const c=document.createElement('canvas')
  c.width=1024;c.height=128*names.length
  const g=c.getContext('2d')
  g.textBaseline='middle';g.textAlign='center'
  for(const [i,[s,c,h,w]]of names.entries()){
    g.font='bold '+h+'px '+(i>=3&&i<=5||i>=12&&i<=15?'Arial, sans-serif':'"Times New Roman", serif')
    g.fillStyle=c
    const k=w/g.measureText(s).width
    g.save();g.translate(512,i*128+67);g.scale(k,1);g.fillText(s,0,0);g.restore()
  }
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
  return t
}
export function words(b,f,i,x,y,d,w,h){
  const a=x-w/2,c=x+w/2,t=1-(i+.031)/names.length,v=1-(i+.969)/names.length
  b.face('letter',f(a,y-h/2,d),f(c,y-h/2,d),f(c,y+h/2,d),f(a,y+h/2,d),1,[[0,v],[1,v],[1,t],[0,t]])
}

export function restaurantSigns(b){
  const q=axes.Q1
  for(const [i,u]of [7.682,10.813,13.91].entries()){
    const red=i===2
    const f=(x,y,d)=>q(u-y,x+7.076,d)
    words(b,f,i+12,red?-.024:.015,0,-.098,red?2.331:2.612,red?.335:.342)
    if(red){
      const amber=[.811,.516,.126]
      b.line('solid',q(u-.213,8.449,-.093),q(u+.213,8.449,-.093),.017,5,amber)
      for(const sign of [-1,1])b.line('solid',q(u+.213,8.449,-.093),q(u+.076,8.449+sign*.117,-.093),.018,5,amber)
    }else{
      words(b,q,15,u,8.792,-.096,.602,.149)
      for(let j=0;j<3;j++)for(let k=0;k<2;k++){
        const x=u-.198+j*.126+k*.063
        b.prism('solid',q,x,x+.111,8.893+k*.09,8.958+k*.09,-.101,-.089,ivory)
      }
    }
  }
}
export function offer(b,f,y){
  words(b,f,16,0,y,0,.504,.082)
}

// Inscription occupies the lower arc of the one large cover only.
export function coverWords(b,polar){
  const row=names.findIndex(([s])=>s==='PRAŽSKÁ KANALIZACE')
  b.grid('letter',48,1,(u,v)=>polar(.165+v*.039,Math.PI/2+.963*(1.-u*2),.013),
    (u,v)=>[u,1-(row+.022+.956*v)/names.length],1)
}

// Four elevations derived from the municipal panorama. In each successive
// horizontal strip split the plaster at every opening, so a reveal is a
// recess in the actual wall and casts shadows at oblique viewing angles.
function plaster(b,k,L,R,y0,top,holes){
  const span=[...new Set([y0,top,...holes.flatMap(h=>[h.y,h.h])])].sort((a,c)=>a-c)
  for(let j=1;j<span.length;j++){
    const y=span[j-1],h=span[j]
    let start=L
    for(const {a,c} of holes.filter(x=>x.y<h&&x.h>y).sort((a,c)=>a.a-c.a)){
      if(a<start-.001||c>R+.001)throw Error('Check window bays at '+k)
      if(a>start+.001)panel(b,k,start,a,y,h,d0[k],golden(k)?[.599,.653,.784]:.874)
      start=c
    }
    if(R>start+.001)panel(b,k,start,R,y,h,d0[k],golden(k)?[.599,.653,.784]:.874)
  }
}
const opening=(u,w,y,h,cut,kind='light',lit=0)=>({u,a:u-w/2,c:u+w/2,y,h,cut,kind,lit})
function stencil(b,k,hole){
  const {a,c,y,h,kind}=hole,f=axes[k],d=d0[k]
  const old=golden(k),door=['wood','coffee','gate','store'].includes(kind)
  const t=old?.179:door?.136:.203
  const frame=old?ochre:ivory
  const shade=old?rust:[.496,.439,.373]
  const rear=d-(kind==='store'?.449:door?.223:.167)
  const left=(p,n)=>p<0?a-n:c
  const right=(p,n)=>p<0?a:c+n
  for(const [w,q,col] of [[t+.018,.012,shade],[t,.043,frame],[t-.036,.059,frame]]){
    for(const s of [-1,1]){
      b.prism('render',f,left(s,w),right(s,w),y,h,d-.011,d+q,col)
    }
    b.prism('render',f,a-w,c+w,h,h+w,d-.006,d+q,col)
    if(!door&&kind!=='light')b.prism('render',f,a-w,c+w,y-w,y,d-.007,d+q,col)
  }
  for(const x of [a,c]){
    b.face('solid',f(x,y,d+.045),f(x,h,d+.045),f(x,h,rear),f(x,y,rear),shade)
  }
  for(const u of [y,h])b.face('solid',f(a,u,rear),f(c,u,rear),f(c,u,d+.046),f(a,u,d+.046),u===y?ash:shade)
  if(!door&&kind!=='plaque'){
    const w=kind==='light'?t+.087:.043
    b.prism('render',f,a-w,c+w,y-.104,y-.019,d-.044,d+.213,old?rust:shade)
    b.prism('solid',f,a-w-.017,c+w+.017,y-.024,y+.016,rear-.01,d+.236,ironOxide)
    b.prism('solid',f,a-w-.018,c+w+.018,y-.078,y-.011,d+.202,d+.238,old?dark:lead)
  }
  return rear
}
export function glazing(b,k,hole,d){
  const f=axes[k],{a,c,y,h,cut,u,kind,lit}=hole
  const old=golden(k),bars=kind==='grate'
  const finish=old?[.193,.124,.086]:kind==='light'?[.582,.533,.451]:white
  const sash=(l,r,B,H,p=.061,t=.018,wood=finish)=>b.prism('joinery',f,l,r,B,H,d+t,d+p,wood)
  const a0=a+.021,c0=c-.022
  b.panel('solid',f,a,c,y,h,d,shadow)
  b.panel('courtPane',f,a0,c0,y+.028,h-.023,d+.013,lit===2?[.782,.398,.128]:lit?[.43,.203,.062]:glass)
  for(const x of [a+.03,c-.03])sash(x-.03,x+.03,y,h)
  for(const v of [y+.047,h-.035])sash(a,c,v-.027,v+.027)
  if(cut){
    sash(a,c,cut-.041,cut+.044,.096)
    sash(a,c,cut-.066,cut-.045,.081,.061,old?rust:shade)
    sash(u-.037,u+.037,y,cut,.082)
    sash(u-.016,u+.016,y+.013,cut-.063,.089,.076)
  }else{
    const n=kind==='slit'?2:bars?3:4
    if(kind!=='single')sash(u-.026,u+.026,y,h,.062)
    if(kind!=='slit'){
      for(let j=1;j<n;j++){
        const v=mix(y,h,j/n)
        sash(a,c,v-.022,v+.023,.057)
      }
    }
  }
  if(bars){
    for(let i=0;i<6;i++){
      const x=mix(a,c,(i+.5)/6)
      b.line('solid',f(x,y,d+.124),f(x,h,d+.124),.014,5,iron)
    }
    for(const v of [.18,.581,.893]){
      const r=mix(y,h,v)
      b.line('solid',f(a,r,d+.136),f(c,r,d+.136),.015,5,iron)
    }
  }
  if(old&&kind==='light'){
    const p=(c-a)*.421
    for(const v of [u-p,u+p]){
      b.prism('joinery',f,v-.018,v+.018,y+.061,h-.062,d+.066,d+.079,ironOxide)
    }
  }
}

function oldDoor(b,k,hole,d){
  const f=axes[k],{a,c,y,h,u,kind}=hole
  const cafe=kind==='coffee',outer=cafe?nut:brown
  const head=kind==='gate'?h-.488:cafe?h-.169:h
  const s=(a,c,y,h,z,q,col)=>b.prism('joinery',f,a,c,y,h,d+z,d+q,col)
  b.panel('solid',f,a,c,y,h,d,dark)
  if(kind==='gate'){
    b.panel('courtPane',f,a+.036,c-.036,head+.061,h-.043,d+.008,[.046,.022,.016])
    for(let i=1;i<4;i++){
      const x=mix(a,c,i/4)
      s(x-.018,x+.018,head,h,.01,.072,outer)
    }
  }
  if(cafe){
    s(a,c,head,h,.03,.084,[.277,.018,.011])
    words(b,f,1,u,h-.084,d+.09,c-a-.062,.133)
  }
  for(const x of [a+.033,u,c-.033])s(x-.036,x+.036,y,head,.016,.114,outer)
  for(const v of [y+.061,head-.043])s(a,c,v-.043,v+.043,.032,.117,outer)
  const splits=cafe?[y+.138,y+.693,y+1.731,head-.102]:[y+.14,y+.515,y+1.219,head-.121]
  for(let i=1;i<splits.length;i++){
    const z=splits[i-1],v=splits[i]
    if(i>1)s(a,c,z-.044,z+.032,.03,.107,outer)
    for(const [l,r] of [[a+.074,u-.044],[u+.044,c-.074]]){
      const p=z+.038,t=v-.047
      if(cafe&&i>1){
        b.panel('courtPane',f,l,r,p,t,d+.034,i===2?[.651,.232,.029]:[.197,.057,.011])
      }else{
        s(l,r,p,t,.017,.052,outer)
        s(l+.051,r-.051,p+.053,t-.049,.051,.095,cafe?brown:[.186,.067,.028])
      }
      for(const x of [l+.012,r-.012])s(x-.014,x+.014,p,t,.049,.095,nut)
      for(const x of [p+.014,t-.014])s(l,r,x-.013,x+.013,.044,.095,nut)
    }
  }
  s(u-.067,u-.042,y+.953,y+1.214,.109,.131,brass)
  s(u-.182,u-.056,y+1.116,y+1.143,.125,.179,brass)
  const lip=d0[k]
  b.prism('dress',f,a-.028,c+.028,y-.18,y+.024,d-.021,lip+.223,ash)
  if(cafe){
    b.prism('solid',f,a+.091,c-.093,y+.022,y+.048,d+.075,lip+.223,[.347,.024,.021])
    b.prism('solid',f,u+.207,u+.363,y+1.397,y+1.536,d+.041,d+.052,brass)
  }
}
function bookshop(b,k,hole,d){
  const f=axes[k],{a,c,y,h,u}=hole
  b.panel('solid',f,a,c,y,h,d,[.008,.006,.008])
  b.prism('dress',f,a-.039,c+.039,y-.241,y+.027,d-.072,d0[k]+.262,ash)
  for(let i=0;i<3;i++){
    const v=mix(y+.483,h-.178,i/3)
    b.prism('joinery',f,a,c,v,v+.041,d+.015,d+.166,timber)
    for(let j=0;j<16;j++){
      const x=mix(a,c,j/16)
      b.panel('joinery',f,x,x+.031+.021*(j%2),v+.041,v+.297+.033*(j%3),d+.109,[nut,ivory,ochre,rose,iron][(i*3+j)%5])
    }
  }
  const w=(c-a-.162)*.5
  for(const x of [a+.033,c-.033])b.prism('render',f,x-.034,x+.034,y,h,d0[k]-.183,d0[k]+.01,white)
  for(const v of [y+.034,h-.046])b.prism('render',f,a,c,v-.031,v+.031,d0[k]-.17,d0[k]+.038,white)
  // The right leaf opens toward the court, around its outer hinge.
  const leaf=frame(f.plan(c-.073-w*.276,d0[k]+w*.961),f.plan(c-.073,d0[k]-.001))
  for(const s of [f.sub(a+.068,u,d0[k]-.097),leaf]){
    const open=s===leaf
    for(const x of [.039,s.w-.038])b.prism('joinery',s,x-.032,x+.032,y+.064,h-.057,-.031,.024,white)
    for(const v of [y+.094,y+.495,y+1.117,h-.093])b.prism('joinery',s,0,s.w,v-.04,v+.04,-.035,.031,white)
    b.panel('joinery',s,.066,s.w-.067,y+.132,y+.459,.004,white)
    if(!open)b.panel('courtPane',s,.063,s.w-.059,y+.453,h-.092,.001,[.426,.109,.017])
    const x=open?.103:s.w-.108
    b.line('solid',s(x,y+.932,.057),s(x,y+1.249,.057),.022,7,lead)
  }
}
function plaque(b,k,hole,d){
  const f=axes[k],{u,a,c,y,h}=hole,v=(y+h)/2
  b.prism('joinery',f,a,c,y,h,d-.009,d+.068,[.222,.018,.011])
  b.prism('solid',f,a+.107,c-.109,y+.174,h-.132,d+.067,d+.083,[.878,.542,.054])
  for(let i=0;i<3;i++)words(b,f,i+3,u,v+.302-.274*i,d+.088,.752,.229)
}
function openingSet(b,k,holes){
  for(const hole of holes){
    const d=stencil(b,k,hole)
    if(hole.kind==='store')bookshop(b,k,hole,d)
    else if(hole.kind==='plaque')plaque(b,k,hole,d)
    else if(['gate','coffee','wood'].includes(hole.kind))oldDoor(b,k,hole,d)
    else glazing(b,k,hole,d)
  }
}

// The eave follows the surveyed, slightly oblique edge. Carry the lining
// from the recessed plaster to the exact ends of the corrected roof.
function finishWall(b,k,L,R,floor,top,holes){
  const f=axes[k],old=golden(k),d=d0[k]
  const t=old?19.2:k==='W4'||k==='W6'?9.9:k==='W7'?19.42:14.12
  const stone=old?ochre:rose,ledge=old?rust:[.295,.083,.041]
  const raw=(x,u)=>corner(f(x,u),old?'77694':'77079')
  const A=raw(0,t),B=raw(f.w,k==='W3'?17.95:k==='W7'?14.12:t)
  plaster(b,k,L,R,floor,top,holes)
  openingSet(b,k,holes)
  for(const [at,p,start] of [[L,A,0],[R,B,f.w]]){
    const foot=f(start,floor)
    const hi=f(at,p[1]-.122,d)
    const roundStair=k==='W1'&&at===R||k==='W5'&&at===L
    const rounded=roundStair||k==='W10'||(k==='W5'&&at===R)||(k==='W9'&&at===L)
    if(!rounded)b.face('render',foot,p,hi,f(at,floor,d),stone)
    // A shifted corner of the low wing terminates at the upper storey.
    if(k==='W2'&&at===L){
      b.face('render',foot,raw(0,9.9),p,null,stone)
    }
  }
  const lip=(p,lower)=>[p[0],p[1]-lower,p[2]]
  b.face('render',f(L,top,d),f(R,top,d),f(R,B[1]-.122,d),f(L,A[1]-.122,d),stone)
  b.face('render',f(L,A[1]-.122,d),f(R,B[1]-.122,d),lip(B,.062),lip(A,.062),ledge)
  b.face('solid',lip(A,.062),lip(B,.062),B,A,ironOxide)
  for(const [deep,h,o,n,color] of [[.09,.158,.124,.068,stone],[.142,.09,.116,.151,ledge],[.232,.088,.044,.219,stone]]){
    const ring=(u,v,y,r)=>[
      f(L+u,A[1]-y,d+r),f(R-u,B[1]-y,d+r),f(R-v,B[1]-o,d+n),f(L+v,A[1]-o,d+n)]
    b.face('render',...ring(0,0,h+o,deep),color)
    b.face('render',f(L,A[1]-h-o,d),f(R,B[1]-h-o,d),f(R,B[1]-h-o,d+deep),f(L,A[1]-h-o,d+deep),ledge)
  }
  if(!old){
    b.line('solid',A,B,.067,10,ironOxide)
    const p=(u,y)=>[mix(A[0],B[0],u)-.037*f.dz,mix(A[1],B[1],u)-y,mix(A[2],B[2],u)+.037*f.dx]
    const m=Math.max(2,Math.round(Math.hypot(B[0]-A[0],B[2]-A[2])/.915))
    for(let i=1;i<m;i++)b.line('solid',p(i/m,.007),p(i/m,.154),.018,6,lead)
  }
}
function house(b){
  const L=.739,R=16.513,d=d0.W1
  const holes=[]
  for(const [i,u]of [3.131,6.509,10.58,14.031].entries()){
    holes.push(opening(u,1.116,16.846,18.484,17.776),opening(u,1.092,12.771,14.95,14.138),
      opening(u,1.077,9.424,10.913,10.304))
    if(i<2){
      const y=i===1?16.77:9.275
      for(const [t,w,q]of [[.097,.172,.229],[.171,.137,.163],[.236,.083,.109]])
        b.prism('render',W1,u-w,u+w,y-t,y-t+.082,d,d+q,rust)
    }
  }
  holes.push(opening(3.106,1.166,4.931,7.727,0,'wood'),
    opening(6.957,1.054,6.375,7.691,0,'grate'),opening(10.663,1.072,6.433,7.681,0,'grate'),
    opening(15.322,.603,7.241,7.793,0,'grate'))
  finishWall(b,'W1',L,R,2.63,18.89,holes)
  for(const y of [8.251,11.715,15.825]){
    b.prism('render',W1,L,R,y-.158,y+.159,d-.017,d+.047,ochre)
    b.prism('render',W1,L,R,y-.162,y-.129,d+.021,d+.058,rust)
    b.prism('render',W1,L,R,y+.127,y+.166,d+.022,d+.064,sand)
  }
  for(let i=0;i<35;i++){
    const y=18.632-i*.503
    if(y<4.344)break
    const r=(i%2?.55:.748)
    for(const [a,c]of [[L,L+r],[R-r,R]]){
      b.prism('render',W1,a,c,y-.454,y,d-.019,d+.068,ochre)
      b.prism('render',W1,a,c,y-.469,y-.439,d-.008,d+.071,rust)
    }
  }
  pipe(b,W1,L+.115,19.16,4.639,d+.113)
}
function store(b){
  const list=[1.861,4.152,6.57,8.869].map((u,i)=>opening(u,.968,11.481+i*.029,13.151+i*.029,12.481+i*.029,'light',i===2?2:+(i===3)))
  list.push(opening(1.869,.921,8.464,9.814,0,'square',1),opening(4.15,.932,8.463,9.795,0,'plaque'),
    opening(6.49,1.16,7.112,9.578,0,'coffee'),opening(8.838,.991,8.799,9.452,0,'slit'))
  finishWall(b,'W2',-.007,10.397,6.37,13.495,list)
  const d=d0.W2
  words(b,W2,0,7.061,10.107,d+.013,2.476,.316)
  b.prism('render',W2,-.017,10.403,10.547,10.746,d,d+.059,ivory)
  for(const u of [3.221,7.494]){
    b.line('solid',W2(u,10.927,d-.014),W2(u,10.927,d+.029),.053,9,ironOxide)
  }
  b.line('solid',W2(2.919,9.579,d-.012),W2(2.919,9.579,d+.086),.157,20,dark)
  pipe(b,W2,.241,13.633,7.123,d+.176)
  pipe(b,W2,10.016,13.689,7.089,d+.156)
  wallLamp(b,W2,9.246,10.216,d)
}
function wing(b){
  const d=d0.W3
  const list=[1.518,2.806,6.647,10.235,11.569,14.651,17.595,18.952].map(u=>opening(u,.867,11.589,13.212,12.544))
  list.push(opening(1.616,1.384,7.126,10.017,0,'gate'),opening(6.642,.948,8.248,9.613,0,'single'),
    opening(10.236,.908,7.117,9.533,0,'square',1),opening(11.569,1.121,7.09,9.554,0,'store'),
    opening(14.651,.952,8.314,9.617,0,'single'))
  finishWall(b,'W3',.176,W3.w-.039,6.37,13.518,list)
  b.prism('render',W3,.161,W3.w-.022,10.544,10.745,d,d+.054,ivory)
  b.prism('solid',W3,.341,.66,8.533,9.017,d-.042,d+.117,iron)
  words(b,W3,2,10.911,10.095,d+.013,3.365,.281)
  b.prism('solid',W3,3.694,4.96,7.444,9.952,d,d+.036,[.094,.044,.068])
  for(let i=0;i<3;i++)words(b,W3,i+6,4.327,9.826-.178*i,d+.039,1.012,.184)
  for(let i=0;i<8;i++){
    b.prism('render',W3,3.762,4.012+(i%3)*.126,8.983-.106*i,9.007-.106*i,d+.037,d+.04,shade)
  }
  const aux=[opening(1.154,.893,8.137,9.299,0,'square'),opening(2.881,1.116,7.174,9.341,0,'wood')]
  finishWall(b,'W4',0,W4.w,7.17,9.599,aux)
}
export function eastWalls(b,s){
  for(const tri of s.faces)b.face('render',...tri,null,rose)
  if(s.id==='77694'){house(b);passage(b);doorway102(b)}
  else{store(b);wing(b);street(b);gateway(b)}
}

function passage(b){
  const d=d0.W5,holes=[]
  for(const x of [2.574,7.29,9.69]){
    holes.push(opening(x,1.07,16.852,18.529,17.784),opening(x,1.051,12.78,14.949,14.119))
  }
  holes.push(opening(2.33,.616,9.347,10.273,10.044),
    opening(3.519,.839,8.483,10.536,0,'wood'))
  holes.push(opening(7.283,1.119,9.216,10.919,10.331),opening(9.681,1.024,9.238,10.868,10.239),
    opening(7.277,.944,8.401,8.886,0,'grate'))
  const end=W5.w+.803
  finishWall(b,'W5',.5767,end,2.63,18.867,holes)
  for(const y of [8.25,11.713,15.823]){
    b.prism('render',W5,.562,end,y-.151,y+.158,d-.014,d+.053,ochre)
    b.prism('render',W5,.562,end,y-.161,y-.124,d+.039,d+.065,rust)
  }
  for(let i=0;i<23;i++){
    const y=18.621-i*.504
    b.prism('render',W5,.53,i%2?1.08:1.273,y-.459,y,d-.02,d+.073,ochre)
  }
  for(const x of [6.874,7.187,7.522,7.792,9.351,9.535,9.734,9.916,10.081]){
    b.line('solid',W5(x,9.241,d+.05),W5(x,10.895,d+.05),.014,6,blackIron)
  }
  b.prism('solid',W5,9.26,10.19,8.404,8.91,d,d+.011,lead)
  pipe(b,W5,10.971,19.162,7.94,d+.136)
}
const blackIron=[.045,.031,.026]
// The measured 33.66 m street frontage. Two of the upper surrounds
// contain blind fields. Leave these filled, unlike the eleven lights.
function street(b){
  const f=W7,d=d0.W7,holes=[]
  for(const u of [1.822,4.089,6.409,8.684,10.993,13.259,15.593,17.834,20.191,22.467,26.06])
    holes.push(opening(u,1.039,11.508,13.179,12.526))
  for(const u of [1.804,4.083,8.688,17.842])
    holes.push(opening(u,1.043,8.087,9.463,0,'slit'))
  for(const [u,y,h,w]of [[13.224,6.831,9.462,1.189],[22.463,7.078,9.87,1.421],[26.015,7.168,9.526,1.347]])
    holes.push(opening(u,w,y,h,0,'wood'))
  finishWall(b,'W7',.379,f.w-.249,6.16,13.492,holes)
  for(const u of [28.691,31.083]){
    b.prism('render',f,u-.716,u+.708,11.407,13.36,d-.021,d+.097,ivory)
    b.prism('render',f,u-.516,u+.51,11.518,13.162,d+.093,d+.102,rose)
    b.prism('solid',f,u-.708,u+.709,11.413,11.476,d+.073,d+.162,lead)
  }
  b.prism('render',f,.382,f.w-.201,10.484,10.633,d,d+.057,ivory)
  pipe(b,f,12.113,13.769,6.83,d+.163)
  finishWall(b,'W6',0,W6.w,7.17,9.518,[])
  finishWall(b,'W8',0,W8.w,6.37,13.401,[opening(3.371,1.052,11.508,13.171,12.53)])
}

// No. 102. Two wall charts meet across the rounded rusticated corner.
// The dark grooves are actual recesses between courses. The two fields
// above the door's left jamb are blind in the street panorama.
function doorway102(b){
  const d=d0.W9,h=d0.W10
  const holes=[opening(3.514,1.291,8.322,10.427,0,'wood')]
  const row=[3.545,5.524,7.515]
  for(const [i,x]of row.entries()){
    holes.push(opening(x,1.049,16.844,18.52,17.835),opening(x,1.054,12.771,14.966,14.055))
    if(i)holes.push(opening(x,1.021,9.187,10.818,10.197),opening(x,.902,8.395,8.864,0,'slit'))
  }
  const a=1.413,c=W9.w-.562,t=.502
  finishWall(b,'W9',a,c,2.63,18.87,holes)
  finishWall(b,'W10',-.503,t,2.63,18.87,[
    opening(.012,.591,9.226,10.868,10.212),opening(.012,.591,12.764,14.95,14.058),
    opening(.012,.591,16.824,18.489,17.77)])
  b.prism('solid',W10,-.253,.288,8.415,8.887,h,h+.012,lead)
  for(const y of [8.25,11.713,15.823]){
    for(const [f,l,r,v]of [[W9,a,c,d],[W10,-.491,t,h]]){
      b.prism('render',f,l,r,y-.151,y+.158,v-.014,v+.054,ochre)
      b.prism('render',f,l,r,y-.161,y-.124,v+.039,v+.063,rust)
    }
  }
  for(const [y,z]of [[12.767,14.964],[16.854,18.516]]){
    b.prism('render',W9,1.519,2.759,y-.106,z+.127,d,d+.104,rust)
    b.prism('render',W9,1.576,2.71,y-.052,z+.073,d+.068,d+.121,sand)
    b.prism('render',W9,1.639,2.654,y+.011,z+.025,d+.106,d+.134,ochre)
  }
  const round=(s,y,w)=>{
    const x=W10(t,y,h+w),m=W10(W10.w+d+w,y,h+w),r=W9(a,y,d+w)
    return x.map((v,i)=>mix(mix(v,m[i],s),mix(m[i],r[i],s),s))
  }
  b.grid('render',11,1,(s,t)=>round(s,mix(5.93,19.2,t),.003),null,rust)
  for(let i=0;i<32;i++){
    const y=19.12-.371*i
    const depth=i<2?.165:.087
    b.grid('render',11,1,(s,t)=>round(s,y-.358+t*.358,depth),null,ochre)
    for(const v of [y-.358,y])b.grid('render',11,1,(s,t)=>round(s,v,depth*t),null,rust)
    for(const s of [0,1])b.grid('render',1,1,(u,t)=>round(s,y-.358+t*.358,depth*u),null,rust)
    b.prism('render',W9,c-(i%2?.346:.476),c,y-.345,y,d-.017,d+.066,ochre)
  }
  const corner=W10(W10.w,19.185)
  b.grid('solid',11,1,(s,t)=>t?corner:round(s,19.167,.004),null,ochre)
  const u=3.514,stone=[.508,.317,.209],cream=[.631,.434,.32]
  const cut=(x,z,y,v,q,tint)=>b.prism('dress',W9,x,z,y,v,d-.022,d+q,tint)
  for(const side of [-1,1]){
    const x=u+.734*side
    cut(x-.102,x+.102,8.264,10.782,.134,stone)
    cut(x-.118,x+.118,10.49,10.767,.189,cream)
    cut(x-.153,x+.153,10.864,11.29,.22,stone)
    for(const [r,col,p]of [[.111,cream,.229],[.085,stone,.243],[.041,cream,.248]]){
      b.line('solid',W9(x,11.084,d+.178),W9(x,11.084,d+p),r,10,col)
    }
  }
  cut(u-.859,u+.859,10.419,10.755,.141,cream)
  cut(u-.887,u+.887,10.763,10.875,.224,stone)
  cut(u-.579,u+.579,10.893,11.301,.124,[.109,.055,.027])
  words(b,W9,9,u,11.091,d+.131,.986,.348)
  for(const [y,w,r,col]of [[11.29,.939,.141,stone],[11.379,.973,.222,cream],[11.464,1.032,.318,stone]]){
    cut(u-w,u+w,y,y+.088,r,col)
  }
  for(const [i,[x,y,w,col]]of [[2.313,10.536,.107,[.027,.071,.137]],[4.592,10.551,.156,[.303,.017,.016]]].entries()){
    cut(x-w-.018,x+w+.018,y-.114,y+.114,.042,cream)
    cut(x-w,x+w,y-.101,y+.101,.056,col)
    words(b,W9,i+10,x,y,d+.06,w*1.936,.19)
  }
  for(let i=0;i<3;i++){
    const y=8.342-.166*i,half=.844+.188*i
    cut(u-half,u+half,y-.165,y-.021,.375+.231*i,ash)
    cut(u-half-.019,u+half+.019,y-.059,y,.402+.231*i,sill)
  }
  wallLamp(b,W9,1.942,10.938,d+.056)
}
