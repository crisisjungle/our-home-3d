// The second intercolumniation, not the side wall. In the 1871 plan, the
// columns lie 3.48 and 3.42 metres apart on either side of the pier axis.
// The 7.50 m overall height is from Milano in fotografia. The baptismal
// vessel itself is 2.20 × 1.00 × 1.10 m, ICCD 0303268540.
import atlas from './north.json' with {type:'json'}
import {saints} from '../fonte/index.js'
import {tau} from '../stone.js'

const X=16,Z=-19.2,mat='naveNorth'
const marble=0xc3b5a4,cream=0xe4d9c6,brass=0xa2855c,iron=0x3a3533
const both=[-1,1]
const lerp=(a,b,t)=>a+(b-a)*t
const across=(n,f)=>Array.from({length:n+1},(_,j)=>f(j/n))
function photo(key,u,v,k=1){
  const [x,y,w,h]=atlas[key]
  return [x+w*u,y+h*v,k]
}
function front(k,key,base,gain=1){
  k.grid(mat,1,1,(u,v)=>[...base(u,v),...photo(key,u,v,gain)])
}
function profile(k,x,z,key,marks,gain=1){
  const ymin=marks[0][0],dy=marks.at(-1)[0]-ymin
  for(let j=1;j<marks.length;j++){
    const [a,r]=marks[j-1],[b,R]=marks[j]
    k.grid(mat,24,1,(u,v)=>{
      const theta=tau*u,rad=lerp(r,R,v),y=lerp(a,b,v)
      // Reverse the hidden side at its tangent; the same marble veins
      // meet at the seam even with anisotropic filtering.
      return [x+rad*Math.cos(theta),y,z-rad*Math.sin(theta),
        ...photo(key,.5+.499*Math.cos(theta),(y-ymin)/dy,gain)]
    })
  }
}
function column(k,x,z){
  // Scale the pedestal independently of the shaft. Dall'Orto 3800
  // shows the top of the pedestal roughly level with the upper hoop.
  const lower=1.204,foot=y=>y*lower,shaft=y=>foot(2.127)+(y-2.127)*(5.359-foot(2.127))/(5.359-2.127)
  const square=(y,w,h,c=marble)=>{
    const s=y<2?lower:1
    k.box(y<2?'stone':'baseCourse',x,y*s,z,w,h*s,w,c)
  }
  square(.005,.907,.222)
  square(.227,.851,.381,0xb9a897)
  square(.608,.889,.061,cream)
  square(.669,.831,.051,0x897564)
  square(.72,.774,.913)
  for(const side of both){
    for(const [y,h,r] of [[.007,.222,.454],[.227,.381,.427]]){
      front(k,'foot',(u,v)=>[x+side*(u-.5)*(2*r-.009),foot(y+h*v),z+side*(r+.001)],1.84)
      front(k,'foot',(u,v)=>[x+side*(r+.001),foot(y+h*v),z-side*(u-.5)*(2*r-.009)],1.84)
    }
    front(k,'post',(u,v)=>[x+side*(u-.5)*.762,foot(.723+.909*v),z+side*.389],1.21)
    front(k,'post',(u,v)=>[x+side*.389,foot(.723+.909*v),z-side*(u-.5)*.762],1.21)
  }
  square(1.63,.804,.05,cream)
  square(1.68,.841,.071,0x887661)
  square(1.751,.924,.062,cream)
  square(1.813,.673,.087,marble)
  profile(k,x,z,'base',[[1.9,.323],[1.96,.324],[1.99,.278],
    [2.014,.261],[2.052,.29],[2.084,.239],[2.127,.221]].map(([y,r])=>[foot(y),r]),1.59)
  profile(k,x,z,'arzo',[[2.127,.236],[2.199,.224],[3.147,.227],[4.216,.214],
    [4.973,.199],[5.359,.19]].map(([y,r])=>[shaft(y),r]),1.45)
  profile(k,x,z,'capital',[[5.359,.211],[5.391,.224],[5.419,.199],
    [5.521,.212],[5.636,.248],[5.774,.329],[5.852,.377]],1.4)
  for(let i=0;i<12;i++){
    const theta=tau*i/12,dir=(r,y,d=0)=>[x+r*Math.cos(theta)+d*Math.sin(theta),y,z+r*Math.sin(theta)-d*Math.cos(theta)]
    const hi=5.571+(i%2)*.116
    k.grid(mat,4,5,(u,v)=>{
      const a=(u-.5)*.142*(.42+.58*Math.sin(Math.PI*v))
      const folded=.211+.135*v+.025*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)
      return [...dir(folded,5.42+(hi-5.35)*v-.044*v**5,a),...photo('capital',.34+.287*u,.146+.549*v)]
    })
    k.rib('iron',[dir(.216,5.434),dir(.303,hi-.034),dir(.35,hi+.008),dir(.363,hi-.024)],.013,0x514b44,4)
  }
  square(5.85,.744,.051,0x8c7a6c)
  square(5.902,.794,.064,cream)
}

function ceiling(k){
  // Raised coffers enclosing a separately photographed God the Father and
  // the dove. One surround holds five coffers each way, the centre spans 3.
  const down=(key,x,y,z,w,h,gain)=>front(k,key,(u,v)=>[x+(u-.5)*w,y,z+(v-.5)*h],gain)
  k.box('stone',X,6.145,Z,3.85,.087,3.85,cream)
  down('ceiling',X,6.141,Z,2.682,2.682,2.24)
  down('painting',X,6.114,Z,1.178,1.144,2.6)
  for(const x of [-2,-1,0,1,2])for(const z of [-2,-1,0,1,2]){
    if(Math.abs(x)<2&&Math.abs(z)<2)continue
    const xx=X+.517*x,zz=Z+.517*z
    k.box('gold',xx,6.077,zz,.438,.055,.438,brass)
    down('rose',xx,6.071,zz,.395,.384,2.1)
    k.lathe('gold',xx,zz,[[6.017,.012],[6.038,.071],[6.079,.087]],8,0xc58e35)
  }
  for(const s of both){
    for(const [r,y,w] of [[.628,6.083,.041],[.722,6.11,.039],[1.316,6.051,.037],[1.361,6.013,.042]]){
      k.box('gold',X,y,Z+r*s,2*r+w,.069,w,0xc0985d)
      k.box('gold',X+r*s,y,Z,w,.069,2*r+w,0xc0985d)
    }
  }
}

function canopySide(k,dx,dz){
  const p=(u,y,d)=>[X+dx*u-dz*d,y,Z+dz*u+dx*d]
  const brick=(a,b,y,Y,back,d,c=marble,key='stone')=>{
    const [x,,z]=p((a+b)/2,y,(d+back)/2)
    k.box(key,x,y,z,b-a,Y-y,d-back,c,Math.atan2(dz,dx))
  }
  const strip=(r,y,Y,w,c=marble)=>brick(-r,r,y,Y,r-w,r,c)
  strip(1.956,5.965,6.028,.568,cream)
  strip(1.919,6.026,6.198,.523,brass)
  strip(1.974,6.193,6.261,.608,cream)
  strip(2.083,6.26,6.353,.694)
  strip(2.031,6.348,6.585,.641,0x635143)
  strip(2.19,6.584,6.661,.814,cream)
  front(k,'frieze',(u,v)=>p((u-.5)*3.815,5.983+.602*v,1.98),1.3)
  // The Greek key runs round the underside. Divide at the middle rosette.
  for(const s of both){
    front(k,'meander',(u,v)=>p(s*(.138+1.516*u),5.94,1.548+v*.297),1.91)
    brick(s*1.577-.042,s*1.577+.042,5.934,5.986,1.505,1.891,brass,'gold')
  }
  front(k,'rose',(u,v)=>p(.255*(u-.5),5.933,1.554+v*.257),1.72)
  for(let j=0;j<15;j++){
    const u=(j-7)*.279
    brick(u-.061,u+.061,6.372,6.585,2.001,2.145,cream)
    brick(u-.081,u+.081,6.527,6.588,2.101,2.159,marble)
    front(k,'rose',(s,v)=>p(u+(s-.5)*.103,6.362,2.037+v*.108))
  }
  // Two slopes rise under the blind triangular pediment, which has its
  // own front, soffit, rear and the abutting tiled roof behind it.
  const roof=u=>7.454-.812*Math.abs(u)/2.18
  for(const s of both){
    const x=u=>s*2.18*u
    k.grid('stone',1,1,(u,v)=>[...p(x(u),lerp(6.608,roof(x(u)),v),1.907),u,v*.4],0x665444)
    k.grid('baseCourse',1,1,(u,v)=>[...p(x(u),roof(x(u)),1.907+.278*v),u,v*.13],marble)
    k.grid('baseCourse',1,1,(u,v)=>[...p(x(u),roof(x(u)),lerp(Math.abs(x(u)),1.907,v)),u,v],0x957963)
    k.rib('stone',[p(0,7.455,2.187),p(2.19*s,6.643,2.187)],.045,cream)
    k.rib('baseCourse',[p(0,7.328,2.067),p(2.159*s,6.558,2.067)],.047,marble)
    for(let i=0;i<7;i++){
      const u=s*(.15+i*.295),y=roof(u)
      brick(u-.054,u+.054,y-.179,y-.003,1.941,2.117,cream)
    }
  }
  front(k,'tympanum',(u,v)=>p((u-.5)*.966,6.664+v*.527,1.94),.84)
  for(const x of [-1.396,1.396]){
    const [a,,b]=p(x,0,1.328)
    k.lathe('gold',a,b,[[5.83,.04],[5.866,.087],[5.917,.088]],8,brass)
    k.lathe('lit',a,b,[[5.812,.008],[5.829,.064],[5.843,.063]],8,0xffdc87)
  }
  // Three suspended cups per side on scrollwork, twelve in total.
  const string=(u,y)=>p(u,y,1.118)
  const level=u=>3.963+.112*Math.abs(u)
  for(const s of both)k.rib('iron',[p(s*.953,5.965,1.118),string(s*.953,level(.953))],.006,iron,4)
  k.rib('iron',across(16,t=>string((t-.5)*2.3,level((t-.5)*2.3))),.011,iron,5)
  for(let j=-5;j<=5;j++){
    const u=.207*j
    k.rib('iron',across(13,t=>{
      const r=.101-.093*t
      return string(u+r*Math.cos(7.8*t),level(u)+(j%2?.084:-.08)+r*Math.sin(7.8*t))
    }),.009,iron,4)
  }
  for(const u of [-.964,0,.964]){
    const y=level(u)-.75
    const [x,,z]=string(u,y)
    for(let j=0;j<3;j++){
      const t=tau*j/3
      k.rib('iron',[[x,y+.753,z],[x+.127*Math.cos(t),y,z+.127*Math.sin(t)]],.0051,iron,4)
    }
    k.lathe('caseGlass',x,z,[[y-.238,.002],[y-.214,.054],[y-.086,.069],
      [y-.029,.116],[y,.132],[y,.122],[y-.192,.049]],12,0x81c5a4)
    k.lathe('iron',x,z,[[y-.017,.131],[y-.01,.135],[y,.133],[y+.003,.126]],12,0x786747)
    k.lathe('alloy',x,z,[[y-.246,.009],[y-.231,.044],[y-.1,.052]],8,0x496d5a)
  }
}

function screen(k,dx,dz){
  // The fo3 photo shows bowed ironwork. The straight gap between the two
  // moulded bases is shorter than the distance between the columns.
  const p=(u,y,d=0)=>{
    const bow=1.727+.593*(1-(u/1.349)**2)+d
    return [X+dx*u-dz*bow,y*1.185,Z+dz*u+dx*bow]
  }
  const rod=(line,r=.011)=>k.rib('iron',line,r,0x948e88,4)
  const step=2.698/18
  for(const y of [.072,.181,.723,.884,1.758,1.861])
    rod(across(24,t=>p((t-.5)*2.698,y)),.016)
  for(let j=0;j<=18;j++){
    const u=(j-9)*step
    rod([p(u,.038),p(u,1.932)],.013)
    if(j%3===0){
      const [x,,z]=p(u,0)
      k.lathe('iron',x,z,[[.001,.043],[.009,.051],[.015,.036],[.023,.026],
        [.042,.023],[.06,.032],[.082,.014]],6,0x807d78)
    }
    if(j%2===0){
      k.rib('iron',[p(u,1.85),p(u,1.925),p(u,1.939),p(u,1.971),p(u,2.019)],
        [.014,.013,.018,.031,.001],0x777066,4)
      for(const s of both)rod([p(u,1.897),p(u+s*.061,1.95),p(u+s*.098,1.914)],.01)
    }
    if(j===18)continue
    for(const [y,r] of [[.127,.058],[.809,.075],[1.813,.061]]){
      rod(across(8,t=>p(u+step*.5+.062*Math.cos(t*tau),y+r*Math.sin(t*tau))))
      if(y>.8){
        const mid=u+step*.5
        for(const s of both)rod([p(mid+s*.048,y+.034),p(mid+s*.03,y+.008),p(mid+s*.019,y+.017)],.009)
      }
    }
    const c=u+.074
    for(const [y,s] of [[1.716,1],[.747,-1]]){
      rod(across(7,t=>p(c+.072*Math.cos(PI*t),y+.059*s*Math.sin(PI*t))))
      k.rib('iron',[p(c,y+.037*s),p(c,y-.021*s),p(c,y-.083*s)],
        [.008,.026,.001],0x777066,4)
    }
  }
}

const PI=Math.PI
function labrum(k){
  // Roman pseudo-elliptic labrum with a bronze lid, aligned to the nave.
  const sides=52
  const curve=(theta,a,b)=>{
    const square=t=>Math.sign(t)*Math.pow(Math.abs(t),.718)
    return [X+a*square(Math.cos(theta)),Z+b*square(Math.sin(theta))]
  }
  const shell=[[.293,.75,.33],[.346,.779,.377],[.495,.851,.399],
    [.855,1.031,.467],[.953,1.068,.486],[.971,1.1,.5],[1.032,1.1,.5],
    [1.042,1.047,.453]]
  for(let j=1;j<shell.length;j++){
    const [y,r,s]=shell[j-1],[h,R,S]=shell[j]
    k.grid(mat,sides,1,(u,v)=>{
      const [x,z]=curve(u*tau,lerp(r,R,v),lerp(s,S,v))
      const w=lerp(y,h,v)
      return [x,w,z,...photo('porphyry',.5+.495*Math.cos(tau*18*u),w-.24,2.6)]
    })
  }
  k.grid('gold',sides,4,(u,v)=>{
    const [x,z]=curve(u*tau,1.068*v,.47*v)
    return [x,1.1-.067*v*v,z,u,v]
  },0x805034)
  k.box('baseCourse',X,.012,Z,1.96,.067,1.075,marble)
  for(const s of both)for(const t of both){
    const x=X+s*.545,z=Z+t*.277
    // Four bronze paw supports. Toes are separate under each ankle.
    k.lathe('alloy',x,z,[[.079,.093],[.124,.102],[.16,.066],[.196,.073],
      [.263,.081],[.316,.114],[.344,.107]],10,0x5e442b)
    for(const j of [-1,0,1]){
      k.lathe('alloy',x+j*.041,z+t*.087,[[.082,.029],[.11,.037],[.152,.021]],6,brass)
    }
    const xx=X+s*.49
    k.rib('baseCourse',across(17,u=>[xx+.114*Math.sin(u*tau),.714+.112*Math.cos(u*tau),Z+t*(.466+.03*Math.cos(u*tau))]),.02,0x733d32)
    k.rib('baseCourse',[[xx,.817,Z+t*.422],[xx,.843,Z+t*.519]],.056,0x723e34)
  }
}

function paschalCandle(k){
  // Pale, high-shouldered stone holder behind the north gate. Its lobed
  // base can be seen through the second scroll band in plate 3800.
  const x=X-.161,z=Z-1.531,stone=0xe2d3bf
  k.lathe('stone',x,z,[[.004,.236],[.046,.25],[.086,.216],[.112,.183],
    [.253,.131],[.326,.132],[.412,.156],[.527,.159],[.547,.118],[.576,.091]],14,stone)
  for(let i=0;i<6;i++){
    const t=i*tau/6,dir=(y,r)=>[x+Math.sin(t)*r,y,z+Math.cos(t)*r]
    k.rib('stone',[dir(.519,.058),dir(.465,.139),dir(.348,.232),dir(.262,.198),
      dir(.301,.157)],[.065,.076,.082,.041,.03],stone,7)
  }
  k.lathe('alloy',x,z,[[.569,.084],[.582,.143],[.592,.147],[.603,.075]],16,0xb6a084)
  k.lathe('lit',x,z,[[.602,.051],[1.871,.049],[1.887,.008]],16,0xf0e8d5)
  k.lathe('iron',x,z,[[1.88,.004],[1.917,.003]],5,0x534b44)
}

export function baptistery(k){
  for(const u of both)for(const v of both)column(k,X+1.741*u,Z+1.713*v)
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
    canopySide(k,dx,dz)
    screen(k,dx,dz)
  }
  ceiling(k)
  labrum(k)
  paschalCandle(k)
  saints(k)
}
