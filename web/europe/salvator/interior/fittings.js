import {P,A,M,pi,E,sides,line,mix,clamp,colour as C} from './kit.js'
import {pewBacks,pews,centre,end} from './plan.js'
import {opening,balustrade} from './bays.js'
import {relief} from './retables.js'
const bell=(a,r)=>Math.exp(-(a*a)/(r*r))

// Clip a diagonal paving stone against the oblique front of a step or
// against a raised chapel. Interpolate its two source coordinates too.
function elevated(k,point,edges){
  let corners=[point(0,0),point(1,0),point(1,1),point(0,1)]
  for(const distance of edges){
    const next=[]
    for(let i=0;i<corners.length;i++){
      const a=corners[i],b=corners[(i+1)%corners.length]
      const d=distance(...a),e=distance(...b)
      if(d>=0)next.push(a)
      if(d*e<0)next.push(a.map((x,j)=>mix(x,b[j],d/(d-e))))
    }
    if(next.length<3)return
    corners=next
  }
  for(let i=1;i<corners.length-1;i+=2){
    const last=Math.min(corners.length-1,i+2)
    const patch=[corners[0],corners[i],corners[last],corners[i+1]]
    k.patch('marquetry',1,1,(u,v)=>patch[u+2*v])
  }
}

function floor(k){
  k.box(32.68,-.168,0,65.46,.156,21.471,C.sill)
  const d=.309
  for(let j=-34;j<=34;j++){
    for(let i=j%2;i*d<65.47;i+=2){
      const x=i*d,z=j*d
      if(x>57.66&&Math.abs(z)>4.71||x>61.381&&Math.hypot(x-60.406,z)>5.01)continue
      const a=(i+j+1024)/2%2,b=(i-j+1024)/2%2
      const shade=.818+.158*Math.cos(.63*j+.992*i)+.039*Math.sin(.691*j-1.217*i)
      const point=h=>(u,v)=>[x+(u-v)*.306,h,z+(1-u-v)*.306,
        (a+.052+.896*u)*.5,(b+.052+.896*v)*.5,shade]
      const abs=Math.abs(z)
      if(x>46.01&&abs>6.08&&x<57.44){
        elevated(k,point(.164),[(x)=>x-46.313,(x,y,z)=>Math.abs(z)-6.413])
      }
      if(x>33.66&&abs<4.98){
        elevated(k,point(.417),[(x,y,z)=>x-33.993-.229*Math.abs(z),(x,y,z)=>4.64-Math.abs(z)])
      }
      if(!(x>34.313+.229*abs&&abs<4.319||x>46.647&&abs>6.721)){
        k.patch('marquetry',1,1,point(0))
      }
    }
  }
  for(let j=0;j<3;j++){
    const level=.137*j
    for(const sign of sides){
      const q=(u,v,w)=>[33.371+.311*j+1.061*v+u,level+w,sign*4.64*v]
      k.sheet(1,1,(u,v)=>q(.323*u,v,.137),C.rose)
      k.sheet(1,1,(u,v)=>q(0,u,.137*v),C.maroon)
      k.rib([q(-.011,0,.125),q(-.011,1,.125)],.024,C.sill,5)
    }
  }
  for(const sign of sides){
    const p=(u,v)=>[mix(34.304+1.061*v,60.587,u),.411,sign*4.64*v]
    k.sheet(27,9,p,C.stone)
    k.box(51.78,.003,sign*8.57,10.934,.157,4.313,C.sill)
  }
  for(let j=0;j<4;j++){
    const h=.137*j
    const p=(u,v)=>[33.346+.311*j+.252*Math.abs(2*v-1)+u,h+.012,(v-.5)*2.068]
    k.sheet(2,2,(u,v)=>p(j===3?7.92*u:.336*u,v),C.red)
    if(j<3)k.sheet(2,1,(u,v)=>{
      const [x,y,z]=p(.285,u)
      return [x,y+.137*v,z]
    },0x85202b)
  }
  k.box(36.914,.419,0,2.143,.017,8.682,C.red)
  k.box(49.309,.418,0,18.658,.011,1.383,C.red)
}

function seats(k){
  const w=end-centre
  for(const s of sides)for(const x of pewBacks){
    const z=s*(end+centre)*.5
    k.box(x,0,z,.731,.071,w+.114,C.mahogany)
    k.box(x,.116,z,.094,.853,w,C.mahogany)
    k.box(x+.138,.444,z,.436,.086,w,C.walnut)
    k.box(x,.91,z,.203,.123,w+.191,C.walnut)
    k.box(x+.031,.904,z,.183,.051,w+.173,C.mahogany)
    const back=k.frame(x,z,E)
    back.rect('pew',0,.946,.105,w+.183,.066)
    const front=k.frame(x,z,-E)
    front.rect('rail',0,.919,.104,w+.183,.107)
    front.rect('rail',0,.712,.049,w-.13,.18)
    k.patch('pew',1,2,(u,v)=>[x+.104*(1-2*v),1.034+.017*Math.sin(pi*v),z+(u-.5)*(w+.187),u,v])
    for(let panel=0;panel<3;panel++){
      const mid=(panel-1)*w/3
      back.rect('rail',mid,.812,.056,w/3,.097)
      back.rect('benchCarving',mid,.144,.053,w/3-.152,.673)
    }
    for(const t of sides){
      const a=z+t*(w*.5-.051)
      k.box(x+.111,.038,a,.441,.565,.109,C.mahogany)
      k.box(x+.119,.054,a,.338,.46,.181,C.walnut)
      k.box(x+.013,.532,a,.219,.437,.151,C.mahogany)
      k.rib([[x-.105,.932,a],[x+.05,.946,a],[x+.221,.78,a],[x+.289,.563,a]],.083,C.walnut,6)
      k.box(x+.199,.112,a,.114,.391,.201,C.mahogany)
      const side=k.frame(x+.111,a,t<0?pi:0)
      side.rect('carvedEnd',0,.113,.118,.323,.392)
      side.rect('rail',-.108*t,.554,.096,.164,.361)
      side.wall(-.081*t,.062,.096,.319,.065,.086,C.walnut)
      k.patch('carvedEnd',4,12,(u,v)=>{
        const d=.173+.066*Math.cos(2*pi*v)-.079*Math.sin(pi*v*3)
        const a=-.092+.142*(1-v)+.124*Math.sin(pi*v)
        return [...side.pt(t*(a+(u-.5)*d),.259+v*.684,.122+.026*Math.sin(pi*u)),u,v]
      })
      side.curve(6,t=>[-.015+.058*Math.cos(pi*t),.481+.05*Math.sin(pi*t),.137],.021,C.walnut,4)
    }
  }
  // Three recessed panels close the eastern end of each bank.
  for(const s of sides)for(const [x,n,d] of pews){
    const edge=k.frame(x+(n-1)*d+.405,s*(end+centre)*.5,-E)
    edge.wall(0,.062,.021,w+.063,.821,.072,C.mahogany)
    for(const sign of [-1,0,1]){
      edge.rect('carvedEnd',w*sign/3,.178,.063,w/3-.229,.621)
      for(const t of sides){
        edge.wall(w*sign/3+t*(w/6-.093),.116,.079,.054,.761,.072,C.walnut)
      }
    }
    for(const y of [.063,.819])edge.rect('rail',0,y,.139,w+.124,.088)
    edge.wall(0,.886,.069,w+.206,.084,.161,C.walnut)
  }
}

function altarTable(k){
  const x=36.816
  const brass=0xba985e
  const clear=(...args)=>k.b.box('acrylic',...args,0xffffff)
  const edge=(...args)=>k.box(...args,0x787778)
  // Transparent supports, not solid masonry, are visible in Ulrichulrich's
  // view where the red runner continues behind the altar.
  k.box(x,1.376,0,.913,.139,2.118,C.ivory)
  k.frame(x-.459,0).rect('cloth',0,1.383,.008,2.106,.129)
  for(const s of sides){
    for(const h of [.453,1.362]){
      clear(x,h,.317*s,.738,.019,.484)
      edge(x-.355,h,.317*s,.022,.019,.479)
    }
    for(const t of sides){
      const q=s*(.334+.139*t)
      clear(x,.449,q,.709,.916,.031)
      for(const i of sides)edge(x+.351*i,.456,q,.011,.897,.009)
      k.lathe(x,q,[[.805,.009],[.819,.039],[.852,.052],[.879,.039],[.901,.007]],brass,8)
    }
    const z=-.688+.111*s
    k.lathe(x,z,[[1.519,.066],[1.539,.047],[1.569,.039],[1.588,.062]],brass,10)
    k.lathe(x,z,[[1.587,.038],[2.049,.033],[2.053,0]],0xf4ebd8,9)
    const d=x-.121
    clear(d,.45,2.884+.17*s,.439,.941,.023)
    edge(d-.216,.455,2.884+.17*s,.009,.936,.009)
  }
  clear(x-.121,.448,2.884,.51,.03,.619)
  clear(x-.121,1.391,2.884,.612,.033,.591)
  k.frame(x-.403,2.884).rect('book',0,1.133,.051,.405,.298)
  const bouq=[[1648,1044,1056],[1668,1021,1062],[1684,1008,1067],[1703,1007,1064]]
  relief(k,k.frame(x,.751),'roses',bouq,[1038,1.505,1703],.0087,.0072,.114,
    (x,y,u)=>.104*Math.sin(pi*u),14)
  const seat=k.frame(38.813,-1.948,E-.073)
  seat.wall(0,.903,.133,.818,.093,.718,C.red)
  seat.wall(0,.927,-.141,.741,.643,.081,0x711620)
  seat.curve(20,t=>[.781*(t-.5),1.574+.128*Math.sin(pi*t)**2,-.113],.043,C.mahogany)
  relief(k,seat,'bishopSeat',[[1676,670,706],[1692,631,733],[1713,631,732],[1729,625,736],
    [1773,632,731],[1795,639,728]],[681,.756,1795],.00847,.00828,.058,
    (x,y,u)=>.226*clamp((y-1727)/55),18)
  for(const s of sides){
    seat.wall(s*.378,.891,.189,.067,.266,.553,C.mahogany)
    seat.wall(s*.378,1.158,.177,.093,.063,.571,C.red)
    seat.curve(17,t=>[s*(.337-.203*Math.sin(pi*t)),.457+.442*t,.42],.052,C.mahogany)
    seat.wall(.323*s,.458,-.11,.084,.54,.067,C.mahogany)
  }
}

function chancel(k){
  for(const s of sides){
    // From the organ loft a dark rail with gilded panels returns on
    // both sides of the red carpet. Leave the centre physically open.
    const arc=t=>[41.508+1.262*t*t,s*(.802+3.833*t)]
    for(const [y,r,col]of [[.464,.073,C.dark],[.587,.042,C.bronze],[1.057,.031,C.bronze],[1.132,.063,C.mahogany]]){
      k.rib(line(26,t=>{const [x,z]=arc(t);return [x,y,z]}),r,col)
    }
    for(let m=0;m<4;m++){
      const [x,z]=arc(m/4)
      k.box(x,.532,z,.183,.553,.122,C.ebony)
      k.patch('giltRail',8,2,(u,v)=>{
        const [x,z]=arc((m+.141+.718*u)/4)
        return [x-.067,.601+v*.447,z,u,v]
      })
    }
    for(let j=0;j<3;j++){
      const x=46.335+3.661*j,z=s*4.067
      const f=k.frame(x,z,s<0?0:pi)
      f.wall(0,.429,0,3.673,.387,.812,C.mahogany)
      f.wall(0,.795,-.269,3.661,.886,.241,C.dark)
      f.wall(0,1.663,-.192,3.664,.087,.387,C.walnut)
      for(let i=-1;i<=1;i++)f.rect('benchCarving',1.181*i,.827,-.136,1.087,.777)
    }
  }
  const post=k.frame(42.101,4.182)
  post.wall(0,.421,0,.671,.996,.732,C.dark)
  for(const y of [.476,1.321])post.wall(0,y,.027,.732,.073,.787,C.bronze)
  relief(k,post,'goldSaint',[[1519,1334,1347],[1527,1335,1356],[1539,1325,1361],
    [1557,1325,1362],[1589,1319,1373],[1621,1323,1371],[1654,1324,1371],[1687,1327,1370]],
    [1347,1.393,1687],.01054,.00973,.163,(x,y,u)=>.156*Math.sin(pi*u))
}

function confession(k,x,s,figure){
  const f=k.frame(x,s*P.outer,s<0?0:pi)
  const {wall,rect,curve}=f
  wall(0,0,.429,2.843,2.537,.824,C.ebony)
  rect('confess',0,.036,.846,2.827,2.451)
  wall(0,2.424,.519,2.991,.116,.834,C.ebony)
  for(const t of [-1.327,-.474,.431,1.289]){
    wall(t,.113,.862,.069,2.238,.049,C.dark)
    wall(t,2.174,.879,.096,.066,.063,C.gilt)
  }
  curve(18,t=>[1.227*(t-.5),2.538+.239*Math.sin(pi*t),.854],.048,C.ebony)
  k.patch('pediment',16,1,(u,v)=>{
    const y=Math.sin(u*pi)*v
    return [...f.pt(1.214*(u-.5),2.515+.228*y,.848),u,.127+.803*y]
  })
  if(figure){
    const tag=figure===1?'saint':'cassock'
    const shape=figure===1?[[255,643,656],[278,623,671],[305,624,666],[342,616,674]]:
      [[328,262,279],[367,241,284],[409,225,296],[451,226,288],[494,231,272]]
    relief(k,f,tag,shape,figure===1?[646,2.774,342]:[261,2.774,494],
      figure===1?.00739:.00683,figure===1?.0121:.00636,.552,(x,y,u)=>.112*Math.sin(u*pi),16)
  }
}

function pulpit(k){
  const centreX=A[4]+.149,centreZ=-4.053
  const f=k.frame(centreX,centreZ,.318)

  k.lathe(centreX,centreZ,[[1.823,.068],[1.982,.178],[2.238,.291],
    [2.439,.571],[2.631,.709],[2.779,.918],[3.069,.95],[3.986,.89],[4.079,1.033]],C.mahogany,8)
  for(const [y,r]of [[2.437,.584],[2.647,.751],[3.002,.974],[3.963,.968]]){
    k.lathe(centreX,centreZ,[[y,r],[y+.066,r+.032]],C.gilt,8)
  }
  f.wall(0,3.048,-.421,1.317,2.918,.147,C.walnut)
  f.rect('pulpitPanel',0,4.028,-.333,1.285,1.581)
  const edge=k.frame(centreX-.614,centreZ-.399,E+.318)
  edge.rect('pulpitPanel',0,4.026,.075,.279,1.587)
  for(const sign of sides)edge.wall(sign*.114,4.036,.082,.046,1.569,.059,C.gilt)
  const face=[[314,238,393],[406,237,384],[489,198,376],[527,191,390],[571,151,389],
     [605,123,408],[656,132,404],[694,183,381],[737,219,358],[802,269,301],[824,279,297]]
  relief(k,f,'rostrum',face,[282,1.786,824],.00732,.00814,.928,
    (x,y,u)=>.156*Math.sin(pi*u)-.463*clamp((516-y)/31)-.191*clamp((y-688)/71))
  const top=[[12,306,325],[36,293,348],[59,288,359],[106,284,350],[130,279,354],
    [142,225,362],[176,213,406],[205,184,442],[258,172,453],[301,181,451],
    [321,204,420],[352,241,398]]
  relief(k,f,'soundboard',top,[316,5.612,352],.00784,.00821,.829,
    (x,y,u)=>.174*Math.sin(pi*u)-.228*clamp((228-y)/25))
  k.lathe(centreX,centreZ,[[5.588,.049],[5.627,.886],[5.923,.947],[6.101,1.109],
    [6.184,1.116],[6.546,.762],[6.817,.281],[6.864,.121]],C.mahogany,10)
  k.lathe(centreX,centreZ,[[6.118,1.12],[6.197,1.135]],C.gilt,10)
  // The back and the west return of the sounding board are visible
  // along the nave. Wrap the carving around these curved faces.
  for(const [h,end,tag,r,y0,y1] of [[2.865,4.031,'rostrum',.98,.218,.599],
      [5.651,6.249,'soundboard',1.133,.051,.52]]){
    k.patch(tag,36,4,(u,v)=>{
      const a=u*2*pi
      const d=r*(.979+.062*v)
      return [centreX+d*Math.cos(a),mix(h,end,v),centreZ+d*Math.sin(a),
        .5+.278*Math.sin(a*3),mix(y0,y1,v)]
    })
  }
  for(let j=0;j<9;j++){
    const t=2*pi*j/9
    k.lathe(centreX+.84*Math.cos(t),centreZ+.84*Math.sin(t),
      [[5.377,.032],[5.489,.091],[5.579,.047],[5.724,.058]],C.gilt,6)
  }
  const p=t=>[centreX+.729+3.321*t,2.929-2.857*t,centreZ-.168-1.586*t**2]
  for(let j=0;j<16;j++){
    const [x,y,z]=p(j/16)
    k.box(x,y-.156,z,.229,.192,.78,C.walnut)
  }
  const pos=(u,v)=>{
    const [x,y,z]=p(u)
    return [x,y+.078+v*.991,z+.393]
  }
  k.patch('stair',28,6,(u,v)=>{
    const x=386+248*u
    const top=506+113*u+267*u**2
    const bottom=683+68*u+211*u*u
    return [...pos(u,v),(x-369)/299,1-(mix(bottom,top,v)-484)/492]
  })
  for(const v of [0,1])k.rib(line(24,t=>pos(t,v)),.069,C.walnut)
  k.rib(line(24,t=>{
    const [x,y,z]=p(t)
    return [x,y-.201,z+.301]
  }),.099,C.mahogany)
  k.rib(line(24,t=>{
    const [x,y,z]=p(t)
    return [x,y+1.108,z+.409]
  }),.031,C.gilt)
}

function organ(k){
  const g=A[0]
  const f=k.frame(g,0,-E)
  opening(k,f,4.774,4.407,3.621,P.gallery,-.497,.519)
  k.box(g*.5,P.gallery-.304,0,g+.496,.348,P.nave*2,C.ivory)
  balustrade(k,(t,y)=>f.pt(9.677*(t-.5),y,.551),9.677,24)
  relief(k,f,'cherubs',[[455,349,523],[481,363,506],[515,369,502],[554,388,489],[576,415,461]],
    [437,8.032,576],.01113,.00933,.664,(x,y,u)=>.148*Math.sin(pi*u))
  for(const off of [.221,.351,.449]){
    f.curve(34,t=>[-(4.774+off)*Math.cos(t*pi),4.407+(3.621+off)*Math.sin(t*pi),.569],.047,C.ivory)
  }
  for(const s of sides){
    k.patch('organCurl',16,8,(u,v)=>{
      const pos=mix(4.383,.911,u)
      const edge=4.413+4.053*Math.sqrt(1-(pos/5.054)**2)
      return [...f.pt(s*pos,mix(edge,8.745,v),.589+.041*Math.sin(u*pi*6)),u,v]
    })
    f.wall(s*2.816,8.727,.599,3.758,.09,.167,C.ivory)
    const x=s*2.682
    f.wall(x,9.161,-2.081,2.448,3.289,1.811,C.mahogany)
    const trace=[[104,203,244],[121,184,265],[139,181,277],[165,181,305],
      [186,181,327],[216,147,327],[235,106,332],[281,112,329],[365,115,328],[383,111,329]]
    const outline=s<0?trace:trace.map(([y,a,b])=>[y,840-b,840-a])
    relief(k,f,'pipes',outline,[420,10.154,383],.0132,.0134,-.871,(x,y,u)=>
      .236*Math.cos(u*6*pi)**2+.112*bell(y-365,63))
    for(let i=0;i<8;i++){
      const z=-x+s*(i-3.5)*.061
      const h=.237*(1-Math.abs(i-3.5)/4)
      k.lathe(g-1.15,z,[[10.429,.019],[10.66,.026],[13.155+h,.024]],C.reed,6)
    }
  }
  f.wall(0,P.gallery-.033,.739,1.661,1.343,.392,C.walnut)
  for(const rows of [
    [[271,395,407],[286,379,409],[305,344,407],[326,342,404],[353,357,401]],
    [[271,465,474],[293,462,489],[308,463,519],[321,463,528],[350,466,507]],
    [[347,357,507],[408,359,506],[441,358,508],[458,340,524]]]){
    relief(k,f,'positive',rows,[432,9.063,458],.0114,.0108,.974,
      (x,y,u)=>.099*Math.sin(3*pi*u)**2)
  }
}

export function fittings(k){
  floor(k)
  seats(k)
  altarTable(k)
  chancel(k)
  for(const s of sides){
    for(let j=0;j<4;j++)confession(k,(A[j]+A[j+1])/2,s,j%2===1?2:0)
    for(const t of sides)confession(k,M+t*3.084,s,1)
    for(const i of [5,6])confession(k,(A[i]+A[i+1])/2,s,0)
  }
  pulpit(k)
  organ(k)
}
