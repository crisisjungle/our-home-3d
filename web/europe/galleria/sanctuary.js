// Five bays between the inner wooden vestibule and the chancel. Lengths
// are estimates from the union of the measured views in hall.json.
import {churchFrame} from './raffaele.js'
import {tone} from './stone.js'
import {axis,start,end,rear,bay,drum,aisle,cream,ash,grey,white,coffer,chalk,
  oak,brown,umber,bronze,gild,marble,wood,day,candle,surface,panel,rim,side,
  disk,track,mould,stock} from './hall-stone.js'
import {vaults} from './vaults.js'
import {furnish} from './fittings.js'
import {presbytery} from './presbytery.js'

const X=3.207,outer=5.564,frieze=6.237,cap=4.484
// Granite shaft, independent square plinth, moulded torus and abacus.
function column(f,s,i){
  const x=s*aisle,z=-axis(i)
  f.block(x-.341,x+.341,.005,.173,z-.346,z+.346,0x817464,true)
  f.pillar(x,z,[[.15,.338],[.2,.338],[.231,.314],[.248,.281],[.279,.315],
    [.312,.315],[.347,.274],[.389,.266],[.416,.242]],0x999086,16)
  for(let j=0;j<20;j++){
    const point=(k,h)=>{
      const a=k*Math.PI*.1,r=.236-.027*h+.011*Math.sin(h*Math.PI)
      return [x+r*Math.sin(a),.408+h*3.823,z+r*Math.cos(a)]
    }
    const l=j%5/5,u=l+.2
    for(let m=0;m<3;m++){
      const a=m/3,b=(m+1)/3
      const light=(i,v)=>.888+.238*Math.sin(v*Math.PI)+.205*Math.cos(i*Math.PI/5)
      surface(f,'column',[point(j,a),point(j+1,a),point(j+1,b),point(j,b)],
        [[l,a],[u,a],[u,b],[l,b]],[light(j,a),light(j+1,a),light(j+1,b),light(j,b)],0xe9ecfe,marble)
    }
  }
  f.pillar(x,z,[[4.142,.209],[4.168,.236],[4.193,.236],[4.202,.217],[4.236,.233],
    [4.254,.269],[4.279,.265],[4.298,.292],[4.35,.335],[4.388,.341]],cream,20)
  for(const [y,h,r,col] of [[4.376,4.428,.339,ash],[4.418,4.468,.352,chalk],[4.462,cap,.378,cream]])
    f.block(x-r,x+r,y,h,z-r,z+r,col,true)
}
function order(a,r,high=drum){
  // Continuous entablature. Depths are relative to the plaster line.
  const x=-r,y=high-drum
  stock(a,0,r,-.02,[[frieze-.041+y,.006],[6.264+y,.054],[6.313+y,.059],
    [6.342+y,.091],[6.408+y,.104],[6.437+y,.158],[6.498+y,.166]],chalk)
  a.block(x,r,6.49+y,7.246+y,-.135,.058,cream)
  const n=Math.max(1,Math.round(r*2/1.126)),w=r*2/n
  for(let j=0;j<n;j++){
    const c=x+j*w
    panel(a,'band',c,c+w,6.503+y,7.228+y,.071,1.21,0xf6ecdc)
    for(const dx of [-.421,-.375,-.329]){
      const d=c+w*(.5+dx)
      a.block(d-.012,d+.012,6.597+y,7.147+y,.05,.109,cream)
    }
    disk(a,c+w*.604,6.872+y,.222,.228,.083,0xbaa995,16)
    disk(a,c+w*.604,6.872+y,.199,.204,.085,cream,16)
    disk(a,c+w*.604,6.872+y,.117,.12,.088,chalk,12,'coffer')
  }
  stock(a,0,r,-.05,[[7.187+y,.061],[7.216+y,.144],[7.261+y,.146],
    [7.306+y,.201],[7.352+y,.204],[7.371+y,.237]],chalk)
  const count=Math.round(r*2/.495)
  for(let j=0;j<count;j++){
    const c=-r+(j+.5)*2*r/count
    a.block(c-.113,c+.113,7.351+y,7.647+y,.039,.307,cream)
    a.block(c-.139,c+.139,7.564+y,7.663+y,.247,.332,chalk)
    a.floor(c-.096,c+.096,.19,.304,7.348+y,null,ash)
  }
  stock(a,0,r,-.124,[[7.523+y,.034],[7.597+y,.291],[7.649+y,.356],
    [7.721+y,.357],[7.732+y,.372],[7.789+y,.3825],[high,.344],[high+.018,.065]],chalk)
}
function arcade(f,s){
  for(let i=0;i<=5;i++){
    const d=axis(i)
    column(f,s,i)
    // Corresponding Doric pilasters in the side aisles.
    const A=side(f,s,outer,d,1)
    A.block(.201,.799,.009,.179,-.048,.262,grey)
    A.block(.248,.752,.15,4.224,-.027,.142,cream)
    for(const [v,h,r,z] of [[.177,.279,.29,.235],[.284,.341,.26,.19],
      [4.157,4.246,.269,.181],[4.22,4.325,.304,.25],[4.332,cap,.338,.277]])
      mould(A,.5,r,v,h,-.02,z,chalk)
    if(i===5)continue
    const c=d+bay/2,w=bay/2,a=side(f,s,X,c,bay),x=w
    a.opening(0,bay,cap-.007,frieze,x,cap,1.423,0,-.493,cream,null,null,24)
    for(const [r,R,z,col] of [[1.418,1.469,.048,chalk],[1.469,1.533,.021,0xf0dcc0],
      [1.536,1.568,.054,chalk],[1.567,1.616,.066,ash],[1.609,1.671,.085,chalk]]){
      a.arch(x,cap,r,R,-.01,z,col,24)
    }
    // The moulded intrados has its own strip of carved leaves.
    for(let k=0;k<20;k++){
      const p=(j,b)=>[x+1.419*Math.cos(j*Math.PI/20),cap+1.419*Math.sin(j*Math.PI/20),b]
      const l=k%2?.08:.92,r=1-l
      surface(a,'aisle',[p(k,-.472),p(k+1,-.472),p(k+1,-.017),p(k,-.017)],
        [[l,.07],[r,.07],[r,.93],[l,.93]],[.86,.86,1.22,1.22],0xf1d9b6)
    }
    track(f,[s*aisle,cap+.061,-d],[s*aisle,cap+.061,-d-bay],.014,0x938469)
    const b=side(f,s,outer,c,bay)
    if(i===2){
      b.opening(0,bay,.005,6.704,x,4.188,1.384,0,-.20,cream,null,null,20)
      b.arch(x,4.188,1.36,1.453,-.022,.076,chalk,22)
    }else{
      b.panel(0,.002,bay,6.781,0,null,0xe6dbc9)
      b.block(0,bay,.016,.152,-.03,.068,0x908373)
      b.block(0,bay,.143,.187,-.018,.075,ash)
      b.block(0,bay,4.372,cap,-.01,.109,chalk)
      b.block(0,bay,cap,cap+.041,-.057,.148,chalk)
    }
  }
  const a=side(f,s,X,(start+end)/2,2).child(1,0,2,0)
  for(let j=1;j<5;j++){
    const x=s*((start+end)/2-axis(j))
    disk(a,x,5.738,.249,.252,.017,ash)
    disk(a,x,5.738,.227,.23,.026,chalk)
    disk(a,x,5.738,.19,.191,.035,white,22,'coffer')
  }
  a.block(-bay*2.5,bay*2.5,6.195,drum+.01,-.508,-.006,cream,true)
  order(a,bay*2.5)
}
function counter(f){
  const u=f.child(0,-.494,-1,-.494)
  u.panel(-5.62,3.152,5.62,6.695,.002,null,cream)
  u.panel(-3.259,6.622,3.259,11.171,.002,null,cream)
  order(u,X)
  for(const s of [-1,1]){
    u.panel(s<0?-outer:.897,.002,s<0?-.897:outer,3.17,0,null,cream)
    const a=side(f,s,X,(start+.462)/2,start-.462)
    a.block(0,a.w,4.457,drum,-.515,0,cream,true)
    order(a.child(a.w/2,0,a.w/2+1,0),a.w/2)
    const b=side(f,s,outer,(start+.42)/2,start-.42)
    b.block(0,b.w,.004,6.611,-.055,0,cream,true)
    b.floor(0,b.w,0,2.427,4.991,null,cream)
    const x=4.494*s
    u.block(x-.784,x+.784,.0,2.87,.0,.78,brown,true)
    u.block(x-.852,x+.852,2.83,2.942,-.07,.86,oak,true)
    for(const k of [-1,1]){
      const c=x+k*.321
      mould(u,c,.291,.14,2.665,.743,.836,umber)
      mould(u,c,.235,.358,1.435,.792,.859,brown)
      mould(u,c,.235,1.524,2.479,.792,.859,0x51311f)
    }
    u.block(1.471*s-.409,1.471*s+.409,.001,3.607,.004,1.562,oak,true)
    for(const x of [.988,1.726])mould(u,x*s,.092,.0,3.418,.32,1.628,brown)
    for(let j=0;j<3;j++)mould(u,1.387*s,.291,.182+j*1.049,1.072+j*1.049,1.52,1.59,brown)
    // The visible edges of the open glass doors inside the timber lobby.
    const g=u.child(s*.876,.928,s*.893,1.822)
    g.block(0,g.w,.121,2.56,-.008,.011,0x59675e,true)
    for(const h of [.104,.827,2.539])g.block(-.016,g.w+.016,h,h+.047,-.026,.024,bronze,true)
    for(const z of [0,g.w])g.block(z-.023,z+.023,.109,2.573,-.02,.022,bronze,true)
  }
  u.block(-1.895,1.895,2.74,3.804,.001,1.609,brown,true)
  for(const v of [2.753,2.824,3.538,3.764,3.883])u.block(-1.951,1.951,v,v+.054,.973,1.686,oak,true)
  u.block(-.805,.805,2.707,2.726,.234,1.316,0xffda93,true,null,candle)
  u.block(-2.467,2.467,3.846,4.075,.0,1.781,brown,true)
  u.block(-2.431,2.431,4.031,4.702,1.714,1.813,oak,true)
  for(let j=-5;j<=5;j++){
    const x=j*.428
    u.block(x-.198,x+.198,4.074,4.659,1.77,1.846,0x6f4329)
    u.block(x-.149,x+.149,4.167,4.563,1.793,1.87,0x4b2d1e)
  }
  for(const h of [4.073,4.653,4.736])u.block(-2.49,2.49,h,h+.076,1.58,1.911,oak,true)
  // Historical organ above the middle portal. Profile only, distinct
  // from the instrument at the far end of the left aisle.
  u.block(-1.589,1.589,4.04,6.201,.006,.901,brown,true)
  for(let j=-16;j<=16;j++){
    const x=j*.087,w=6.031-.537*Math.abs(Math.sin(j*.194))
    u.pillar(x,.914,[[4.571,.015],[4.971,.04],[w,.04]],0x968879,8)
    u.pillar(x,.914,[[4.98,.042],[5.01,.041]],gild,8)
  }
  for(const x of [-1.509,-.539,.539,1.509])mould(u,x,.057,4.471,6.235,.831,1.022,0x633e2e)
  u.block(-1.649,1.649,6.112,6.262,.008,1.127,oak,true)
}
export function sanctuary(b){
  const f=churchFrame(b),offset=b.v.length
  for(const s of [-1,1])arcade(f,s)
  counter(f)
  vaults(f)
  furnish(f)
  presbytery(f,order)
  for(let j=offset+1;j<b.v.length;j+=3)b.v[j]+=.438
}
