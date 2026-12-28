import {patterns,d,mix,lift,oct,quarter} from './shape.js'
import {workshop,line} from '../inside/stone.js'

const shadow=0x263332,deep=0x334741,cast=0x4e655f,trim=0x677d73,high=0x809488
const pentagon=(z,w,y)=>{
  const r=w*.63
  return [[-r,y,z+.022],[r,y,z+.022],[w,y,z-.109],[w,y,.756],[-w,y,.756],[-w,y,z-.109]]
}
const arc=(a,b,rise,steps=9)=>line(steps,t=>{
  const u=(1-Math.cos(t*Math.PI))/2
  return lift(mix(a,b,u),rise*Math.sqrt(1-Math.abs(2*u-1)**1.44))
})
const pier=(k,x,z,profile,segments=8,tint=cast)=>
  k.lathe('plain',x,z,profile,segments,tint,Math.PI/segments,true)
const rod=(k,path,r,c=cast,n=6)=>k.rib('plain',path,r,c,n)
function finial(k,x,y,z,height){
  const h=height
  const p=(a,r)=>[y+a*h,r*h]
  pier(k,x,z,[p(0,.147),p(.08,.181),p(.145,.156),p(.17,.097),
    p(.612,.077),p(.759,.092),p(.805,.083),p(.914,.043),p(1,0)],7,trim)
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2
    const q=(v,r)=>[x+Math.cos(a)*r*h,y+v*h,z+Math.sin(a)*r*h]
    rod(k,[q(.242,0),q(.38,.145),q(.407,.235),q(.504,.242),q(.532,.186)],
      [.072*h,.056*h,.09*h,.065*h,.033*h],cast,5)
    rod(k,[q(.57,0),q(.664,.14),q(.736,.118)],[.065*h,.08*h,.033*h],trim,5)
  }
}
function pendant(k,x,y,z,h){
  const p=(v,r)=>[y+v*h,r*h]
  pier(k,x,z,[p(0,0),p(.153,.15),p(.246,.136),p(.323,.237),
    p(.378,.208),p(.455,.29),p(.55,.26),p(.616,.239),
    p(.696,.306),p(.732,.309),p(.78,.232),p(.97,.254),p(1,.34)],8,cast)
  for(let i=0;i<6;i++){
    const a=Math.PI/3*i
    const q=(v,r)=>[x+Math.cos(a)*r*h,y+v*h,z+Math.sin(a)*r*h]
    rod(k,[q(.239,.1),q(.408,.279),q(.561,.303),q(.603,.212)],
      [.014*h,.061*h,.087*h,.044*h],trim,5)
  }
}
function sprig(k,p,delta,r){
  rod(k,[p,p.map((x,i)=>x+delta[i]),lift(p.map((x,i)=>x+delta[i]),r*1.83)],
    [r*.59,r,r*.33],trim,5)
}
function leaves(k,x,z,y,r){
  for(let h=0;h<8;h++){
    const c=Math.sin(h*Math.PI/4),s=Math.cos(h*Math.PI/4)
    sprig(k,[x+r*.54*c,y-r*.74,z+r*.54*s],[r*.368*c,r*.464,r*.368*s],.184*r)
  }
}

// A pierced gable on a sloping line in plan. Both pairs of foils can
// be seen in the oblique photographs, even underneath the central drop.
function gable(k,detail,a,b){
  const point=(x,y)=>lift(mix(a,b,x),y)
  const arch=arc(a,b,.484,16)
  rod(k,arch,.029,deep)
  rod(k,arch.map(p=>lift(p,.026)),.012,high)
  rod(k,arch.map(p=>lift(p,-.026)),.009,trim)
  const knot=point(.5,.076)
  pendant(detail,knot[0],knot[1]-.096,knot[2],.111)
  for(const side of [-1,1]){
    const base=side<0?a:b
    const section=arc(base,knot,.174,10)
    rod(k,section,.014,trim)
    const invert=side<0?.117:.883
    rod(detail,[mix(base,knot,.062),point(invert,.067),point(invert,.111)], [.009,.012,.004],trim)
    rod(detail,[mix(base,knot,.945),point(.5+side*.106,.123),point(.5+side*.102,.14)], [.014,.012,.004],trim)
    rod(detail,[point(.5,.069),point(.5+side*.07,.172),point(.5+side*.183,.231),point(.5+side*.225,.318)],.009,high)
    for(const i of [2,4,6]){
      const pos=lift(arch[side===-1?i:16-i],.014)
      sprig(detail,pos,[(b[0]-a[0])*side*.083,.021,(b[2]-a[2])*side*.083],.017)
    }
  }
  const clover=line(32,t=>{
    const a=t*Math.PI*2,r=.12-.029*Math.cos(a*4+Math.PI)
    return point(.5+1.204*r*Math.cos(a),.309+r*.683*Math.sin(a))
  })
  rod(k,clover,.013,trim,6)
  const top=arch[8]
  finial(detail,top[0],top[1]-.013,top[2],.184)
  // The upper triangular shoulders stop at the extrados of the arch.
  // The lower trefoils and central rose stay completely open.
  for(let i=1;i<15;i++){
    const hood=p=>[p[0]*.94,p[1]+.021,p[2]-.071]
    k.quad('plain',arch[i],arch[i+1],hood(arch[i+1]),hood(arch[i]),deep)
  }
}

function faculty(whole,detail){
  const {shelf,sw,chair}=d
  // Broad pedestal console and free octagonal colonette under the seat.
  pier(whole,0,1.351,[
    [d.step,.206],[1.101,.206],[1.117,.185],[1.147,.178],[1.166,.193],
    [1.181,.151],[1.218,.148],[1.229,.176],[1.243,.173],
    [1.258,.128],[1.555,.116],[1.565,.132],[1.58,.143],
    [1.6,.125],[1.625,.163],[1.643,.22],[1.688,.212],
    [1.717,.243],[1.731,.298],[1.762,.291],[1.802,.337],[1.84,.39],
  ],8,trim)
  let prev
  for(const [y,w,r,gain] of [[chair-.171,sw-.052,shelf-.054,1],
    [chair-.149,sw-.003,shelf-.019,.86],[chair-.131,sw-.012,shelf-.022,.64],
    [chair-.097,sw-.006,shelf-.013,.95],[chair-.082,sw+.017,shelf+.008,1.016],
    [chair-.039,sw-.01,shelf-.008,.83],[chair-.032,sw+.006,shelf+.002,1.187],
    [chair,sw,shelf,1.12],[2.041,sw-.024,shelf-.053,1.08],[2.063,sw-.055,shelf-.1,1]]){
    const next=pentagon(r,w,y)
    if(prev)whole.ring(prev,next,y===chair?'chair':'bronze',gain)
    prev=next
  }
  whole.ring(prev,pentagon(1.136,.003,2.063),'bronze',.93)
  whole.box('plain',0,2.064,.887,.814,.525,.326,deep)
  whole.box('plain',0,2.575,.885,.853,.045,.366,cast)
  for(const s of [-1,1]){
    const x=s*.503
    whole.photo('mould',[x-.133,2.04,.744],[x+.133,2.04,.744],[x+.133,4.348,.744],[x-.133,4.348,.744])
    pier(whole,x,.891,[
      [1.963,.087],[2.136,.087],[2.156,.064],[2.503,.061],[2.555,.087],
      [2.611,.087],[2.644,.069],[2.693,.067],[2.741,.051],[3.654,.051],
      [3.68,.063],[3.697,.062],[3.708,.051],[3.77,.081],[3.801,.088],
      [3.824,.082],[3.853,.09],[3.868,.08],[3.874,.058],[3.986,.043],[4.14,.019],[4.195,.001],
    ],8,trim)
    leaves(detail,x,.891,3.768,.1)
    finial(detail,x,4.069,.891,.218)
    for(const side of [-1,1])rod(detail,[[x+.043*side,2.693,.91],[x+.043*side,3.685,.91]],.012,high)
    rod(whole,[[x,3.79,.891],[x,3.786,.733]],.061)
    rod(whole,[[.671*s,2.02,.699],[.671*s,4.371,.699]],.038,cast)
    const inner=[0,3.873,d.canopy],outer=[x,3.805,.891]
    gable(whole,detail,outer,inner)
    // Recess ceiling, kept behind the pierced foils.
    whole.quad('plain',[0,3.961,.722],[x,3.936,.731],[x,3.82,.885],[0,3.877,d.canopy-.024],shadow)
    rod(whole,[[0,3.844,d.canopy-.026],[.272*s,3.944,.834],[.465*s,3.903,.743]],.016,trim)
    rod(whole,[[0,3.903,.737],[.283*s,3.915,1.034],[.379*s,4.12,1.032]],.022,deep)
    // Sloped bronze return from the hood to the shaft.
    whole.quad('plain',[0,4.38,d.canopy],[x*.53,4.288,1.067],[x*.54,4.404,.734],[0,4.405,.734],deep)
  }
  const z=d.canopy
  pier(whole,0,z,[[3.824,.041],[3.872,.056],[3.901,.049],[4.137,.021],[4.344,.019],[4.387,.038],[4.41,.019]],6,trim)
  pendant(detail,0,3.695,z,.193)
  finial(detail,0,4.363,z,d.spike-4.363)
}

function court(k,detail){
  const z=Math.SQRT2*d.corner
  // Smaller statues are rotated through 45° relative to the faculties.
  // The brackets sit much nearer the shaft than the canopy above.
  k.photo('mould',[-.174,1.99,1.035],[.174,1.99,1.035],[.174,4.366,1.035],[-.174,4.366,1.035])
  pier(k,0,1.115,[
    [1.841,.137],[1.994,.137],[2.015,.115],[2.135,.094],[2.163,.066],[2.205,.062],
    [2.237,.045],[2.819,.045],[2.843,.056],[2.87,.05],[2.904,.074],
    [2.926,.119],[2.95,.14],[2.961,.164],[2.993,.163],[3.012,.177],[3.047,.177],[3.047,0],
  ],8,cast)
  leaves(detail,0,1.11,2.936,.125)
  for(const s of [-1,1]){
    const x=.161*s
    rod(k,[[x,1.957,1.037],[x,4.338,1.037]],.028,trim)
    rod(detail,arc([x,2.688,1.041],[0,2.714,1.131],.144),.013)
    rod(detail,[[x,2.69,1.04],[s*.123,2.75,1.062],[s*.079,2.728,1.082]],.012,trim)
  }
  const rim=.227,centre=1.114
  const hood=oct(rim,.098,4.157).map(p=>[p[0],p[1],p[2]+centre])
  const apex=[0,4.895,z]
  for(const j of [6,7,0,1,2]){
    const a=hood[j],b=hood[(j+1)%8]
    const arch=arc(a,b,.183,10)
    rod(k,arch,.016,trim)
    for(let i=0;i<10;i++){
      const p=arch[i],q=arch[i+1]
      k.quad('plain',p,q,mix(q,apex,.68),mix(p,apex,.68),cast)
    }
    rod(detail,arc(a,mix(a,b,.5),.065,6),.009,high)
    rod(detail,arc(mix(a,b,.5),b,.065,6),.009,high)
    const peak=arch[5]
    rod(k,[peak,mix(peak,apex,.63),apex],[.022,.015,.006],trim)
    for(const h of [.11,.31,.57,.81]){
      const p=mix(peak,apex,h)
      sprig(detail,p,[p[0]*.167,.036,(p[2]-centre)*.178],.018)
    }
    pendant(detail,a[0],4.105,a[2],.076)
    finial(detail,peak[0],peak[1]-.021,peak[2],.104)
  }
  // Recess is dark, with sides meeting at the rear of the canopy.
  pier(k,0,centre,[[4.188,0],[4.188,.187],[4.356,.17],[4.681,.091],[4.823,.026],[4.874,.001]],8,deep)
  finial(detail,0,4.84,z,d.finial-4.84)
}

export function pedestal(group,near,materials){
  const k=patterns(materials,'Karel IV. · sokl')
  const {plaque:r,pw:w,belt,edge}=d
  const panels=['front','lancet','east','lancet','back','lancet','west','lancet']
  k.courses([
    [d.step,1.241,.675],[1.133,1.226,.659,'shaft',.93,2],
    [1.166,1.161,.626],[1.177,1.177,.637,'shaft',.78,2],
    [1.201,1.106,.592],[1.224,1.113,.596,'shaft',1.24,2],
    [1.242,1.051,.558],[1.818,1.055,.56,'bronze',.712,2],
    [1.843,1.095,.6,'shaft'],[1.896,1.095,.6,'bronze',.761],
    [1.934,1.127,.614,'shaft'],[1.977,1.127,.614,'bronze'],
    [2.002,1.052,.598],[2.002,.722,.67],[4.318,.722,.67,'bronze',.78,2],
    [4.343,.79,.642,'shaft'],[4.383,.79,.642,'frieze',.91],
    [4.399,.81,.651,'shaft'],[4.468,.81,.651,'frieze',.821],
    [4.487,.834,.665],[4.513,.834,.665,'bronze'],[4.539,.78,.581,'shaft'],
    [belt,r,w,'bronze'],[edge,r,w,panels,1.14],
    [edge+.019,.78,.444,'shaft'],[5.212,.791,.451,'bronze',.991],
    [5.241,.777,.442,'shaft'],[5.274,.746,.42,'bronze',.814],
    [5.311,.78,.441,'shaft'],[5.349,.764,.438,'bronze',.991],
    [5.368,.709,.409,'bronze'],[5.468,.696,.379,'rim',.84],
    [5.484,.716,.392,'shaft'],[5.504,.713,.395,'bronze'],
    [5.529,.689,.384,'shaft'],[5.683,.691,.383,'bronze'],
    [5.684,.002,.001,'bronze',1.158]
  ])
  const low=oct(r,w,belt),highRing=oct(r,w,edge)
  for(let i=0;i<8;i++){
    rod(k,[low[i],highRing[i]],.015,trim)
    if(i%2){
      const j=(i+1)%8
      const a=mix(low[i],low[j],.5),b=mix(highRing[i],highRing[j],.5)
      rod(k,[a,b],.016,trim)
    }
  }
  k.finish(group)
  const bay=patterns(materials,'Karel IV. · fakulty')
  const fret=workshop(materials,'Karel IV. · kružby')
  faculty(bay,fret)
  bay.finish(group,quarter())
  fret.finish(near,quarter())
  court(bay,fret)
  bay.finish(group,quarter(Math.PI/4))
  fret.finish(near,quarter(Math.PI/4))
}
