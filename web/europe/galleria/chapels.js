import {axis,bay,ash,cream,chalk,umber,brown,oak,bronze,white,marble,wood,gild,
  rim,panel,canvas,side,mould,track,lathe,wick,surface,disk} from './hall-stone.js'
import {virgin} from './retable.js'
const portoro=0x292421,broccatello=0x95644b,ivory=0xd9cbb6
// The left, polychrome altar has two scrolls, a recessed gilded figure,
// a carved frontal and a separate lower table.
function lady(a,z){
  const f=a.child(0,z,1,z)
  f.block(-1.298,1.298,.31,3.458,-.018,.097,portoro)
  for(const s of [-1,1]){
    const x=.962*s
    rim(f,'agate',x,.267,.467,3.58,.066,.217,broccatello)
    for(const [r,w,v,col] of [[.493,.045,.277,bronze],[.565,.038,.345,portoro],[.69,.063,.312,0x97563a],
      [.814,.048,.35,portoro],[.923,.031,.292,0x473633],[1.206,.05,.238,0x5a4439]]){
      mould(f,s*r,w,1.476,3.535,.087,v,col)
    }
    const l=s<0?-.967:.49,r=s<0?-.49:.967,u=s<0?.0:.757
    panel(f,'niche',l,r,1.483,3.599,.339,1.086,white,marble,[u,.022,u+.243,.798])
    const P=t=>[s*(.69+.399*t+.188*Math.sin(t*6.13)),1.353+.461*t,.374]
    for(let i=0;i<16;i++)track(f,P(i/16),P((i+1)/16),.056,broccatello,7)
    disk(f,s*1.034,1.786,.099,.097,.423,0xb67b50,14)
    disk(f,s*1.034,1.786,.052,.052,.426,bronze,14)
  }
  f.block(-.547,.547,1.428,3.48,.023,.106,0xffecd2)
  for(let j=0;j<22;j++){
    const point=i=>[.554*Math.cos(i*Math.PI/22),3.473+.536*Math.sin(i*Math.PI/22),.107]
    f.q([[0,3.458,.107],point(j),point(j+1)],null,0xffebd1)
  }
  for(const [r,R,b,v,col] of [[.498,.546,.104,.297,gild],[.544,.619,.115,.352,portoro],
    [.614,.721,.107,.33,broccatello],[.722,.792,.134,.367,portoro],[.79,.839,.114,.291,0x90634c]]){
    f.arch(0,3.486,r,R,b,v,col,28)
  }
  mould(f,0,.232,4.186,4.412,.016,.246,portoro)
  mould(f,0,.33,4.36,4.459,.009,.294,0x92604c)
  rim(f,'pedestal',0,.57,1.267,1.58,.051,.432,bronze,1.16)
  virgin(f,.248)
  rim(f,'inlay',0,.944,.402,1.193,.117,.752,broccatello,1.31)
  rim(f,'mantle',0,1.108,1.162,1.265,.103,.833,portoro,1.46)
  f.block(-1.09,1.09,.313,.412,.066,.806,broccatello)
  for(const s of [-1,1]){
    const x=s*.831
    rim(f,'cherub',x,.112,.437,1.169,.698,.826,bronze,1.021)
    for(const y of [.387,1.109,1.247])mould(f,x,.157,y,y+.047,.697,.841,portoro)
    for(const [a,b,r] of [[1.265,1.392,.043],[1.391,1.587,.021],[1.559,1.619,.049]]){
      f.pillar(x,.658,[[a,r*1.31],[b,r]],0xc5b6a2,12)
    }
    wick(f,x,.658,1.62,.416)
  }
}
function raphael(a,z){
  const f=a.child(0,z,1,z)
  for(const s of [-1,1]){
    const k=s<0?'matthew':'figino'
    const u=f.child(s*1.363,Math.abs(z)*(.5-s*.5),s*1.363,Math.abs(z)*(.5+s*.5))
    canvas(u,k,u.w/2,.405,1.723,1.728,.012,gild,.041,1.18)
    const x=s*.957
    for(const y of [.307,1.134,1.218])mould(f,x,.127,y,y+.073,.04,.619,0x6a564e)
    f.pillar(x,.476,[[.374,.147],[.485,.125],[.924,.081],[1.076,.157],[1.167,.15]],0x413d3b,12)
  }
  rim(f,'altarStone',0,.91,.418,1.124,.068,.627,portoro)
  mould(f,0,1.107,.34,.462,.04,.674,bronze)
  mould(f,0,1.102,1.114,1.231,.023,.721,portoro)
  mould(f,0,1.128,1.204,1.261,.044,.763,ash)
  mould(f,0,1.022,1.263,1.431,.017,.421,portoro)
  for(let i=-2;i<=2;i++)wick(f,.279*i,.523,1.263,.246)
  canvas(f,'tobias',0,.727,1.582,2.307,.095,portoro,.092,1.176)
  for(const s of [-1,1])mould(f,s*.745,.019,1.539,3.918,.157,.188,0xb99b66)
  mould(f,0,.857,3.952,4.027,.01,.218,0x675249)
}
function chapel(f,s){
  const a=side(f,s,5.564,axis(2)+bay/2,2).child(1,0,2,0)
  const depth=s<0?1.746:1.079
  a.block(-1.396,1.396,.01,.17,-depth,.43,0x796150,true)
  a.block(-1.391,1.391,.124,.324,-depth,.136,0x8c6a50,true)
  for(const [v,y]of [[.43,.163],[.136,.323]]){
    panel(a,'rail',-1.37,1.37,y-.137,y,v+.009,1.141)
    a.block(-1.399,1.399,y-.033,y+.006,v-.056,v+.023,0xc39c73,true)
  }
  surface(a,'floor',[[-1.362,.328,.12],[1.362,.328,.12],[1.362,.328,-depth],[-1.362,.328,-depth]])
  a.panel(-1.389,.31,1.389,5.623,-depth,null,cream)
  a.arch(0,4.188,1.38,1.437,-depth,.014,ivory,24)
  for(const s of [-1,1]){
    const x=s*1.384
    a.q([[x,.111,-depth],[x,.111,.024],[x,4.19,.024],[x,4.19,-depth]],null,cream)
    // Central break in the altar rail.
    mould(a,.898*s,.519,.343,.446,-.032,.17,0x674c37)
    mould(a,.902*s,.524,.937,1.012,-.052,.177,0x65473a)
    mould(a,.903*s,.531,1.013,1.052,-.068,.183,0xa88966)
    for(let i=0;i<5;i++){
      const x=(.476+i*.203)*s
      a.pillar(x,.071,[[.428,.059],[.486,.053],[.529,.036],[.698,.076],[.757,.076],[.819,.043],
        [.906,.033],[.941,.061]],i%2?0xb19a84:ivory,9)
    }
  }
  if(s<0)lady(a,-depth)
  else raphael(a,-depth)
}
function confessional(a){
  const oak=0x38241a
  a.block(-1.063,1.063,.012,.106,-.01,.585,oak,true)
  a.block(-.995,.995,.073,2.006,.016,.451,0x231b17,true)
  for(const x of [-.688,.688,0]){
    const middle=x===0,w=middle?.324:.282,h=middle?1.914:1.844
    a.arch(x,h-w,w,w+.053,.404,.553,oak,16)
    for(const s of [-1,1])mould(a,x+s*(w+.027),.044,.11,h-w,.371,.541,oak)
    if(!middle){
      mould(a,x,.237,.235,.48,.367,.689,brown)
      for(let j=0;j<6;j++)mould(a,x-.158+.062*j,.014,.882,1.39,.431,.483,0x624936)
    }else{
      mould(a,x,w,.11,.873,.436,.543,oak)
      mould(a,x,w-.08,.188,.774,.497,.549,0x492e20)
    }
  }
  for(const [w,y,h,z]of [[1.064,1.948,2.03,.549],[1.097,2.037,2.087,.579],[1.121,2.088,2.133,.612]]){
    mould(a,0,w,y,h,-.007,z,oak)
  }
  a.arch(0,1.913,.341,.431,.41,.551,oak,16)
}
function cross(a){
  // Long red hanging and the wooden crucifix in the first bay.
  for(let j=0;j<22;j++){
    const p=(i,h)=>[(i/11-1)*.816,h,.078+.031*Math.cos(i*1.912)]
    a.q([p(j,.517),p(j+1,.517),p(j+1,3.966),p(j,3.966)],null,j%2?0x842d20:0x6e231b)
  }
  mould(a,0,.074,.819,3.727,.087,.242,0x39251a)
  mould(a,0,.883,2.99,3.109,.093,.232,0x37241b)
  const c=0x885b38
  lathe(a,-.043,.346,2.808,.118,.301,c)
  a.pillar(0,.317,[[2.047,.132],[2.242,.113],[2.458,.105],[2.682,.178],[2.81,.183],[2.877,.081]],c,10)
  for(const s of [-1,1]){
    const elbow=[s*.418,2.864,.337]
    track(a,[s*.117,2.748,.326],elbow,.051,c,9)
    track(a,elbow,[s*.701,3.037,.256],.041,c,8)
    const knee=[s*.081,1.816,.417]
    track(a,[s*.07,2.071,.331],knee,.071,c,9)
    track(a,knee,[s*.02,1.439,.286],.05,c,9)
  }
  a.pillar(0,.344,[[1.952,.153],[2.077,.179],[2.259,.142]],0xa48a65,12)
}
export function sideAisles(f){
  for(const s of [-1,1]){
    const bayFace=j=>side(f,s,5.564,axis(j)+bay/2,2).child(1,0,2,0)
    chapel(f,s)
    confessional(bayFace(3))
    if(s>0){
      canvas(bayFace(4),'jerome',0,.672,1.367,2.132,.023,gild,.057,1.214)
      cross(bayFace(0))
    }
  }
}
