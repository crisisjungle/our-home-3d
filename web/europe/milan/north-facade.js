// Reliefs, archivolts and buttresses along the north nave only.
// Origins are at the unadorned face of the aisle wall (Z = -29.76 m).
// The two photo registrations set the socle edge and upper profile.
// The projecting corners of the west return are handled separately below.
import {TAU,HALF,arch,marble,trim,lintel,shade,CARVE} from './stone.js'
import {scale as railScale,sill as walk} from './north-frame.js'
import {pierHoods} from './pier-hoods.js'
import {standingFigure} from './flank-posts.js'
import {clothBearer,sideBearer} from './flank-atlantes.js'
import {bud,spout} from './carving.js'
import {uv,patch,mesh,relief,carving,consoleStone,FLANK,RELIEF} from './flank-stone.js'

const pair=[-1,1],golden=0xd9be9f,beige=0xc7b5a2,pale=0xe5d9ce
const coal=0x554940,shadow=0x9a8675,pi8=TAU/16
const rimY=4.412,wallZ=.343,pierZ=2.487,dieWidth=3.222

function base(b,j,w,z,count){
  const edge=(y,depth,h,col)=>b.box(0,y,z-.309+depth,w,h,.55,col,CARVE)
  // Keep a true slope at the foot of the stained-glass window. The lower
  // ledge touches the little corbels and returns around each buttress.
  b.box(0,1.476,z-.428,w-.092,5.151,.561,beige)
  edge(-.685,-.049,.732,shade)
  edge(-.25,-.061,.155,marble)
  edge(-.089,-.094,.166,golden)
  edge(.404,-.163,.825,lintel)
  edge(.85,-.083,.129,trim)
  edge(.969,-.117,.101,marble)
  edge(1.077,-.149,.123,beige)
  edge(4.237,-.055,.144,shadow)
  edge(4.325,-.014,.082,pale)
  edge(rimY-.025,.021,.05,trim)
  const span=w-.33
  patch(b,'plinth'+j%3,0,2.274,z-.139,span,2.312)
  if(!b.level)return
  const d=span/count
  for(let k=0;k<count;k++){
    const x=-.5*span+(k+.5)*d
    const spring=3.831
    // Three arches over a pier and seven or eight between adjacent piers.
    const arc=arch(x,spring,.999*d,.365,6)
    mesh(b,'brackets',8,3,(u,v)=>[x+(u-.5)*d,3.386+v*.904,z-.136,
      (.021+.211*(k%4)+u*.194),.031+v*.865])
    b.band(arc,z-.095,.054,.154,marble,CARVE)
    b.band(arc.map(([p,y])=>[p,y+.055]),z-.047,.027,.104,golden,CARVE)
    if(k||z>wallZ){
      const p=x-d*.5
      b.shaft(p,3.396,z-.103,[[0,.029],[.059,.073],[.163,.074],
        [.222,.133],[.305,.088],[.356,.124],[.396,.137],[.434,.118]],6,lintel,0,CARVE)
      if(b.level>1)for(const s of pair){
        b.rod([p,3.562,z-.007],[p+s*.096,3.727,z+.049],.018,beige,5,.039,CARVE)
        bud(b,p+s*.056,3.633,z+.044,.038)
      }
    }
  }
}

function trefoil(b,x,y,z,r,empty=false){
  // Two shallow round-headed lights below a raised centre cusplet.
  for(const s of pair){
    const p=(u,v)=>[x+s*u*r,y+v*r]
    if(!empty)b.polygon([p(.009,0),p(.457,0),p(.457,.441),p(.34,.656),
      p(.168,.817),p(0,1.049)],z,.069,lintel,CARVE)
    const frame=[p(.48,0),p(.48,.406),p(.411,.592),p(.29,.743),p(.088,.884),p(0,1.086)]
    b.band(frame,z+.06,r*.045,.12,trim,CARVE)
    b.band([p(.422,.069),p(.398,.216),p(.341,.319),p(.222,.357),p(.101,.308),p(.048,.225),
      p(.012,.107),p(0,.073)],z+.071,r*.031,.119,marble,CARVE)
    b.band([p(.001,.296),p(.129,.405),p(.129,.515),p(0,.675)],z+.072,r*.027,.091,trim,CARVE)
    if(b.level>1)b.pin(x+s*.445*r,y-.067,z+.037,r*.723,.046,.029,marble,6,CARVE)
  }
}

function frieze(b,j){
  const step=1.274*railScale
  // The little heads belong to the perforated foot of the parapet.
  // Stop the wall at that sill so the gallery can be seen through it.
  b.box(0,walk-.197,.038,9.6,.352,.526,beige,CARVE)
  b.box(0,walk-.077,.168,9.6,.135,.471,trim,CARVE)
  mesh(b,'frieze'+j,1,1,(u,v)=>[(u-.5)*7.644,22.627+1.258*v,.028,u,.429*v])
  if(!b.level)return
  for(let i=0;i<6;i++){
    const x=(i-2.5)*step
    trefoil(b,x,22.984,.15,1.058,true)
    for(const s of pair){
      const u=x+s*step*.499
      if(s<0&&i)continue
      b.pin(u,22.695,.084,1.039,.04,.043,trim,6,CARVE)
      b.rod([u,23.703,.075],[u,23.941,.263],.049,marble,6,.077,CARVE)
    }
  }
  b.box(0,23.964,.278,step*6,.036,.427,lintel,CARVE)
}

function archivolt(b,j,light){
  const {apex,rise,width}=light,spring=apex-rise
  const high=b.level===2
  const n=high?24:b.level?14:7
  const inner=arch(0,spring,width+.111,rise+.059,n)
  const outer=arch(0,spring,4.291,rise+1.322,n)
  // Alternating fillets, hollows and rolls. Inside the hollow are two
  // elongated carved sprays. The crest appears on V36 and V37.
  const rails=b.level?[[0,-.366],[.071,-.314],[.102,-.244],[.139,-.236],
    [.176,-.272],[.238,-.254],[.441,-.193],[.565,-.167],[.679,-.087],
    [.742,.044],[.795,.122],[.829,.191],[.864,.206],[.891,.136],
    [.921,.135],[.952,.207],[1,.18]]:[[0,-.366],[.73,.004],[1,.178]]
  mesh(b,'arch'+j,2*n,rails.length-1,(u,v,i,k)=>{
    const [t,z]=rails[k],p=inner[i],q=outer[i]
    return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,z,u,t]
  })
  if(!b.level)return
  b.band(outer,.122,.044,.225,lintel,CARVE)
  b.band(inner,-.257,.042,.118,pale,CARVE)
  for(const s of pair){
    const p=s*1.677
    // The path turns in towards the crown above the heads.
    const x=u=>p-s*(.031*u+.471*u*u)
    const y=t=>spring-.113+t*1.896
    const n=high?14:6
    mesh(b,'windowLeaves',n,n,(u,v)=>[x(v)+(u-.5)*(.355+.084*v),y(v),
      -.146+.084*Math.sin(u*Math.PI)+.223*Math.pow(1-v,3),u,v],RELIEF)
    b.shaft(p,spring-.238,.033,[[0,.033],[.064,.102],[.217,.171],
      [.308,.156],[.437,.071]],6,beige,0,CARVE)
    for(let k=0;k<6;k++){
      const v=(k+.29)/6
      b.pin(x(v),y(v),-.038,.343,.091,.041,marble,6,CARVE)
      if(high)for(const d of pair){
        const a=x(v)+.143*d,c=y(v)+.074
        b.rod([x(v),y(v),.022],[a,c,.092],.046,beige,5,.029,CARVE)
        bud(b,a,c,.102,.064)
      }
    }
  }
  if(j===2||j===3)consoleStone(b,'windowCrest',0,apex+1.033,-.083,.493,.772,.301)
}

function sill(b,light){
  const y=light.bottom,z=wallZ-.026
  mesh(b,'slope'+(39-light.n)%3,6,1,(u,v)=>[(u-.5)*(4.084-.215*v),
    rimY+v*(y-rimY),z+v*(-.439-z)])
  for(const s of pair){
    b.face([s*2.042,rimY,z],[s*1.9345,y,-.439],[s*1.9345,rimY,-.439],null,lintel,CARVE)
    if(!b.level)continue
    for(let i=0;i<3;i++){
      const u=2.042*i/3*s
      b.rod([u,rimY+.001,z],[u*.947,y+.003,-.439],.009,shadow,4,.008,CARVE)
    }
  }
}

function jamb(b,j,s,light){
  const n=39-j,inner=light.apex-light.rise
  const top=inner+2.893
  const x=s*2.459
  // Stone behind the statues returns to the material arch at the spring.
  b.box(s*1.67,(inner+4.389)*.5,-.385,.762,inner-4.389,.192,shadow,CARVE)
  patch(b,'die'+j,s*1.694,(inner+4.408)*.5,-.287,.713,inner-4.408)
  patch(b,'die'+j,s*2.705,13.656,.007,1.475,18.573)
  b.box(s*2.002,(inner+4.396)*.5,-.073,.172,inner-4.396,.381,beige,CARVE)
  if(!b.level)return
  b.pin(s*2.006,4.405,.083,inner-4.381,.108,.083,marble,8,CARVE)
  b.pin(s*2.102,4.407,.044,inner-4.409,.069,.068,trim,6,CARVE)
  b.pin(s*1.942,4.431,.046,inner-4.439,.031,.033,pale,6,CARVE)
  for(const x of [2.334,3.337]){
    b.pin(s*x,4.438,.044,18.998,.059,.044,marble,6,CARVE)
    if(b.level>1)b.pin(s*(x+.071),4.428,.019,18.896,.024,.025,trim,5,CARVE)
  }
  b.box(s*2.86,20.505,.075,1.041,5.149,.143,lintel,CARVE)
  patch(b,'die'+(j+2)%7,s*2.86,20.502,.153,.992,5.148)
  patch(b,'hood',s*2.86,17.547,.158,1.042,2.219)
  trefoil(b,s*2.86,16.939,.151,1.067,true)
  bud(b,s*2.86,18.033,.215,.224)
  b.pin(s*2.86,17.916,.213,.443,.05,.068,trim,6,CARVE)
  // Heights of the four carved brackets, not of the empty spaces.
  const feet=[15.847,12.858,9.811,6.769]
  for(let q=0;q<4;q++){
    const y=feet[q],p=s*1.605
    const tag=n+(s<0?'e':'w')+q
    const w=(j===0||j===1)?.787:.697
    const h=[1.711,1.716,1.665,1.668][q]
    consoleStone(b,'jamb',p,y,-.183,.572,.909,.455)
    carving(b,tag,p,y,-.052,w,h,.246)
  }
}

// Keep all templates metric: each bay has its own opening, stone and
// photograph ID even when its socle course is common to its neighbours.
export function northWindow(b,j,light){
  base(b,j,7.11,wallZ,8)
  sill(b,light)
  for(const s of pair)jamb(b,j,s,light)
  frieze(b,j)
  archivolt(b,j,light)
}

// Three tabernacles halfway between the standing figures on the socle
// and the paired warriors. Only the wider one has an open underside.
// The cheek is turned 90° on both returns. All measures are in metres.
function canopy(b,x,z,side=false){
  const y=12.594,w=side?.612:.987,d=side?.43:.648
  const tag=side?'cusp':'baldachin'
  // The outer colonnettes emerge from the ribs below. The middle canopy
  // is shaped on a half-octagon with three open, pointed gables.
  const profile=[[0,.477],[.128,.486],[.896,.413],[1.303,.408],[1.371,.491],
    [1.463,.488],[1.621,.32],[1.765,.357],[1.87,.29],[2.529,.287],
    [2.576,.364],[2.64,.371],[2.737,.235],[2.952,.298],[3.018,.36],[3.098,.304]]
  const high=b.level===2
  mesh(b,tag,high?16:8,profile.length-1,(u,v,i,j)=>{
    const [dy,r]=profile[j],a=(u-.5)*Math.PI
    return [x+w*r*Math.sin(a),y+dy,z+d*r*2*Math.cos(a),u,dy/3.098]
  },RELIEF)
  b.shaft(x,y,z,profile.map(([t,r])=>[t,w*r*.914,lintel,d*r*1.474]),8,lintel,pi8,CARVE)
  b.box(x,y+3.069,z,w*.496,.054,.524*d,trim,CARVE)
  if(!b.level)return
  b.shaft(x,y,z,[[0,0],[.024,w*.427],[.115,w*.448],[.223,w*.352]],8,shadow,pi8,CARVE)
  const sectors=side?1:3
  for(let i=0;i<sectors;i++){
    const a=(i-(sectors-1)*.5)*TAU/8
    const radius=d*(side?.939:.888)
    const span=side?.347:.319
    b.at(x+Math.sin(a)*.409*w,y,z+Math.cos(a)*radius,a,v=>{
      // Triangular pierced gables above round cusps. In the side canopy
      // the longer shafts below merge with the pointed middle moulding.
      const r=span/2
      for(const s of pair){
        const e=s*r
        v.pin(e,-.053,-.026,1.447,.031,.026,trim,6,CARVE)
        v.pin(e,.932,.016,.571,.073,.014,marble,6,CARVE)
        const edge=[[e,.018],[e*.733,.404],[0,1.059]]
        v.band(edge,.016,.025,.079,trim,CARVE)
        v.band([[e,.003],[e*.619,.179],[0,.254]],.034,.023,.069,marble,CARVE)
        if(high){
          v.pin(e,.996,.008,.116,.063,.037,beige,6,CARVE)
          for(let k=0;k<4;k++)bud(v,e*(1-k*.18),.143+k*.215,.053,.036)
        }
      }
      if(high){
        bud(v,0,1.05,.048,.057)
        v.band(arch(0,.411,.154,.135,4),.024,.019,.068,trim,CARVE)
      }
    })
  }
  for(const h of [1.46,2.672,3.069]){
    const r=w*(h<1.5?.427:.301)
    b.shaft(x,y+h,z,[[-.122,r*.925],[-.078,r*1.16],[-.021,r*1.16],[0,r]],8,marble,pi8,CARVE)
    if(high){
      for(let j=-3;j<=3;j++){
        const a=j*TAU/12,s=Math.sin(a),c=Math.cos(a)
        const p=x+s*r,q=z+c*r*d*2/w
        b.rod([p,y+h-.157,q],[p+.059*s,y+h-.068,q+.061*c],.048,beige,5,.032)
        bud(b,p+.067*s,y+h-.078,q+.067*c,.067)
        if(h===2.672)b.pin(p-.025*s,y+1.602,q-.063*c,.914,.027,.026,trim,5,CARVE)
      }
    }
  }
}

function lierne(b,s,z){
  const x=s*.556
  // The centre wall is narrow and almost flat. Leave a clear vertical
  // strip behind the statues, then a run of three recessed mouldings.
  b.box(x,13.838,z-.055,.162,18.905,.254,lintel)
  b.pin(x+.108*s,4.398,z+.051,18.664,.089,.088,beige,6,CARVE)
  b.pin(x-.036*s,4.394,z+.076,18.708,.053,.054,marble,7,CARVE)
  if(b.level===2){
    for(const u of [.013,.19])b.pin(x+u*s,4.396,z+.116,18.601,.025,.027,trim,5,CARVE)
    for(const h of [4.524,4.736,4.88,15.983,16.084]){
      b.pin(x+.077*s,h,z+.043,.057,.121,.127,lintel,8,CARVE)
    }
  }
}

function post(b,s,z,y=7.342){
  const x=s*1.161
  b.box(x,(y+4.39)/2,z-.083,.413,y-4.39,.421,marble)
  b.box(x,y-.086,z-.04,.524,.102,.553,beige,CARVE)
  b.box(x,y-.008,z-.04,.598,.068,.576,trim,CARVE)
  b.shaft(x,y,z,[[0,.343],[.139,.247],[.298,.196],[.343,.23],[.412,.194],
    [12.938-y,.178]],8,marble,pi8)
  for(const k of pair){
    b.pin(x+k*.114,y+.323,z+.087,12.878-y-.323,.086,.075,marble,6,CARVE)
    if(b.level>1)b.pin(x+k*.064,y+.407,z+.149,12.904-y-.407,.043,.04,trim,6,CARVE)
  }
  b.box(x,17.776,z-.088,.391,4.77,.364,marble)
  b.pin(x,15.583,z+.082,4.694,.114,.124,marble,6,CARVE)
  b.pin(x-.146*s,15.555,z+.041,4.485,.046,.052,trim,6,CARVE)
  canopy(b,x,z+.037,true)
}

function gableHead(b,x,z){
  b.box(x,24.708,z,.963,.675,.197,beige,CARVE)
  b.box(x,24.696,z+.105,.782,.611,.077,coal,CARVE)
  for(const s of pair){
    b.pin(x+.472*s,23.054,z+.106,2.319,.067,.073,trim,6,CARVE)
    b.box(x+.398*s,24.708,z+.183,.078,.678,.162,marble,CARVE)
  }
  relief(b,'trefoil',x,23.708,z+.118,1.14,1.371,.051)
  trefoil(b,x,23.04,z+.148,1.139,true)
  b.pin(x,24.334,z+.202,.801,.097,.103,lintel,6,CARVE)
  b.shaft(x,24.295,z+.242,[[0,.14],[.101,.137],[.25,.086],[.302,.159],[.395,.177],
    [.536,.127],[.658,.196],[.723,.14],[.851,.059],[.909,0]],6,marble,0,CARVE)
  if(b.level===2){
    b.rod([x,24.887,z+.389],[x,24.826,z+.474],.037,lintel,6,.034,CARVE)
    for(const s of pair){
      bud(b,x+.135*s,24.869,z+.394,.076,trim)
      bud(b,x+.09*s,24.628,z+.376,.073,marble)
    }
  }
}

// At the shoulder two separate figures stand on sloping corner blocks.
// A winged drain above each projects diagonally, clear of the capital.
function shoulder(b,j,s,z){
  const x=s*1.069
  b.at(x,0,z,s*.676,v=>{
    const kl=.829
    v.box(0,19.966,.025,kl,.171,.482,lintel,CARVE)
    v.box(0,20.077,.083,kl+.066,.073,.596,trim,CARVE)
    v.box(0,20.156,.071,kl,.086,.514,beige,CARVE)
    v.box(0,21.295,-.149,.914,2.233,.259,shadow,CARVE)
    if(v.level){
      for(const k of pair){
        v.pin(k*.421,20.162,.004,2.007,.042,.036,trim,6,CARVE)
      }
      v.band(arch(0,22.016,.788,.361,6),.023,.059,.142,marble,CARVE)
    }
    carving(v,'upper'+j+(s<0?'e':'w'),0,20.198,.121,.845,2.129,.209)
    v.box(0,22.49,.027,.842,.201,.62,beige,CARVE)
    spout(v,0,22.603,.062,.822)
    if(v.level){
      relief(v,'beast',0,22.56,.351,.831,.524,.04)
      for(const k of pair){
        v.pin(.376*k,22.382,.302,.508,.057,.046,marble,6,CARVE)
        bud(v,.361*k,22.824,.342,.073)
      }
    }
    v.box(0,22.963,.027,.823,.095,.514,marble,CARVE)
    if(v.level){
      v.box(0,23.992,-.012,.844,1.981,.338,beige,CARVE)
      trefoil(v,0,23.044,.164,.843,true)
      v.box(0,24.559,.121,.688,1.094,.142,shade,CARVE)
      v.pin(0,23.973,.193,.989,.076,.055,trim,6,CARVE)
    }
  })
}

function dais(b,tag,z,w,h,wide=false){
  const y=7.534
  consoleStone(b,'seat',0,y,z,w,.991,wide?.587:.541)
  standingFigure(b,tag,0,y,z+.227,w,h,wide?.298:.259)
  if(!b.level)return
  for(const s of pair){
    b.pin(s*w*.402,y-.181,z+.183,.138,.064,.052,trim,6,CARVE)
    if(b.level===2){
      b.rod([.159*s,y-.736,z+.143],[.261*s,y-.34,z+.374],.061,marble,6,.08)
      bud(b,.271*s,y-.401,z+.368,.085)
    }
  }
}

export function northPier(b,j){
  const z=2.106
  // The wall ends at local z=0. Close the front and both sides of the
  // socle before fitting the horizontal stone courses around its corners.
  b.box(0,1.653,1.069,2.784,5.491,2.249,beige)
  base(b,j,dieWidth,pierZ,3)
  for(const s of pair)b.at(1.267*s,0,1.206,s*HALF,t=>base(t,j,2.463,.343,3))
  b.box(0,14.879,.963,2.592,21.011,2.286,marble)
  b.box(0,24.644,1.102,2.675,.766,2.256,beige,CARVE)
  b.box(0,25.001,1.093,2.795,.081,2.33,trim,CARVE)
  b.shaft(0,24.99,1.121,[[0,1.065],[.117,1.039],[.186,.957],[.293,.991],[.341,.89]],
    8,shade,pi8,CARVE)
  if(!b.level){
    b.box(0,6.906,z+.09,.951,.334,.594,marble,CARVE)
    b.pin(0,7.041,z+.223,2.451,.338,.209,lintel,6,CARVE)
    b.pin(0,12.62,z+.198,3.013,.391,.257,shade,6,CARVE)
    return
  }
  pierHoods(b)
  const sample=j%5
  for(const [i,a,h] of [[0,4.421,4.16],[2,8.581,4.206],[1,12.787,3.171],[0,15.958,4.141],[3,20.099,2.933]]){
    patch(b,'stave'+(i+sample)%5,0,a+.5*h,z+.005,1.021,h)
  }
  dais(b,'central'+j,z+.076,[1.039,.938,1.391,.819,.892,.907,1.032][j],2.034,true)
  canopy(b,0,z+.042)
  gableHead(b,0,z+.017)
  for(const s of pair){
    lierne(b,s,z)
    post(b,s,z+.038)
    shoulder(b,j,s,z+.057)
    b.at(s*1.296,0,1.086,s*HALF,t=>{
      patch(t,'stave'+(j+1)%5,0,9.421,.004,1.006,4.19)
      for(const k of pair)lierne(t,k,.007)
      // Eastern faces without a readable plate get unlabelled pale stone.
      // Reversing the western photograph here would invert the attributes.
      dais(t,(s>0?'west':'east')+j,.092,.969,2.021)
      canopy(t,0,.078)
      t.box(0,24.109,.024,1.961,2.409,.105,beige,CARVE)
      gableHead(t,0,.094)
    })
  }
}

// Two adjacent faces wrap around the north-west corner. The bottom
// reliefs sit between the plinths. Neither photo also covers the wall
// around its panel: retain real projecting mouldings and their shadows.
function panel(b,j,upper){
  const west=j===2
  const tag=west?'westUpper':(upper?'highPanel':'lowPanel')+j
  const z=west?.058:upper?.3073:.22,y=west?5.7104:upper?5.6904:2.859
  const w=west?1.38:upper?1.271:1.41,h=west?1.0785:upper?1.089:1.225
  b.box(0,y,z-.101,w+.18,h+.199,.223,beige,CARVE)
  relief(b,tag,0,y,z+.013,w,h,upper?.129:.117)
  for(const s of pair){
    b.box(0,y+s*(h*.5+.029),z+.059,w+.161,.081,.159,marble,CARVE)
    b.box(s*(w*.5+.034),y,z+.077,.082,h+.044,.153,lintel,CARVE)
    if(b.level){
      b.box(s*(w*.5+.072),y,z+.109,.026,h+.072,.117,trim,CARVE)
      b.box(0,y+s*(h*.5+.071),z+.087,w+.193,.037,.177,trim,CARVE)
      b.box(0,y+s*(h*.5+.098),z+.055,w+.243,.021,.177,shadow,CARVE)
    }
  }
}

function ribbon(b,x,z,l,h){
  b.box(x,(l+h)/2,z-.053,.168,h-l,.23,beige,CARVE)
  if(!b.level)return
  b.pin(x+.091,l,z+.072,h-l,.034,.033,trim,6,CARVE)
  b.pin(x-.092,l,z+.078,h-l,.032,.029,lintel,6,CARVE)
  const n=Math.ceil((h-l)/2.594)
  for(let i=0;i<n;i++){
    const y=l+i*(h-l)/n,step=(h-l)/n
    mesh(b,'cornerRibbon',8,35,(u,v)=>[x+(u-.5)*.193,y+step*v,
      z+.08+.041*Math.sin(u*TAU*.5)+.013*Math.sin(31.42*v+4.9*u)],RELIEF)
    if(b.level===2)for(let j=0;j<6;j++){
      const a=y+j*step/6,d=step/6
      const spiral=Array.from({length:13},(_,k)=>[x-.057*Math.cos(TAU*k/12),a+d*k/12])
      b.band(spiral,z+.111,.011,.039,beige,CARVE)
      for(const s of pair){
        const y=a+d*(s<0?.749:.248)
        b.sweep([[x+.046*s,y-.022,z+.101],[x+.041*s,y+.033,z+.117],
          [x+.008*s,y+.054,z+.138],[x-.009*s,y+.017,z+.147],[x+.011*s,y,z+.137]],
          [.009,.017,.022,.018,.006],lintel,CARVE,5,1)
        bud(b,x-.018*s,y-.034,z+.126,.027,marble)
      }
    }
  }
}

function returnStaff(b,k,x,z){
  const end=k===3
  const peak=end?7.246:7.273
  // The body at the corner turns the full 90 degrees. Its footprint is
  // shared with west.js, which no longer draws a second figure there.
  const h=k===0?7.095:peak
  const d=end?.671:.647,w=end?.584:.563
  b.box(x,4.615,z-.063,w+.036,.237,d,beige)
  b.box(x,4.747,z-.06,w-.054,.113,d*.911,marble,CARVE)
  b.box(x,4.822,z-.071,w-.062,.041,d*.917,trim,CARVE)
  if(b.level){
    if(end)b.at(2.8415,4.93673,.15363,0,clothBearer)
    else b.at(x,4.836,z-.134,0,v=>sideBearer(v,k),.945,(h-4.832)/2.322,1)
  }else b.pin(x,4.77,z-.064,h-4.72,.239,.244,marble,7,CARVE)
  if(end){
    b.box(x,4.409,z-.014,w+.182,.155,d+.196,lintel,CARVE)
    b.box(x,4.463,z-.024,w+.146,.079,d+.128,trim,CARVE)
    b.box(x,4.568,z-.042,w+.083,.137,d+.067,beige,CARVE)
    b.box(x,4.624,z-.039,w+.069,.04,d+.079,marble,CARVE)
    b.box(x+.019,4.749,z-.053,w-.108,.173,d-.101,marble,CARVE)
    b.box(x,6.004,z-.204,.293,2.507,.22,lintel,CARVE)
    b.box(x-.092,8.03,z-.046,.284,1.209,.254,beige,CARVE)
    b.pin(x-.034,7.482,z+.091,5.25,.092,.081,marble,8,CARVE)
    if(b.level===2)for(let k=-3;k<=3;k++){
      const u=z-.041+.081*k
      bud(b,x+.281,h+.037,u,.036,beige)
    }
  }
  b.box(x,h+.082,z-.072,w,.165,d,lintel,CARVE)
  b.box(x,h+.15,z-.071,w+.012,.042,d+.017,trim,CARVE)
  b.box(x,h+.206,z-.083,w+.043,.072,d+.041,marble,CARVE)
  b.box(x,h+.286,z-.107,w-.074,.113,d-.048,beige,CARVE)
  b.box(x,h+.354,z-.107,w-.165,.046,d-.073,trim,CARVE)
  if(b.level===2)for(let j=-3;j<=3;j++)bud(b,x+j*.079,h+.027,z+.271,.044)
  for(const s of pair){
    b.pin(x+s*.117,h+.35,z+.068,12.967-h-.35,.079,.068,trim,7,CARVE)
    b.pin(x+s*.121,h+.375,z+.122,12.959-h-.375,.041,.04,marble,6,CARVE)
  }
  b.box(x,(h+13.067)/2,z-.098,.281,13.067-h,.35,marble)
  if(b.level)canopy(b,x,z+.051,true)
  b.box(x,19.088,z-.119,.332,7.487,.312,marble)
  b.pin(x,15.613,z+.002,7.355,.114,.113,trim,7,CARVE)
}

export function northReturn(b){
  b.box(0,12.187,-.067,5.385,24.863,.279,marble)
  b.box(0,.036,-.041,5.68,2.218,.392,beige)
  b.box(0,4.484,.134,5.946,.151,.738,trim,CARVE)
  b.box(0,4.36,.105,5.992,.089,.808,lintel,CARVE)
  b.box(0,4.279,.098,5.916,.079,.751,beige,CARVE)
  b.box(0,24.632,.101,5.588,.514,.375,marble,CARVE)
  for(const s of pair){
    const j=s<0?0:1
    b.at(j?1.5864:-1.4116,0,0,0,v=>{
      base(v,1+j,2.682,.456,3)
      panel(v,j,false)
      v.box(0,13.677,.148,1.863,18.27,.228,marble)
      panel(v,j,true)
      v.box(0,6.432,.265,1.792,.136,.234,beige,CARVE)
      v.box(0,6.492,.308,1.866,.057,.248,trim,CARVE)
      if(!v.level)return
      patch(v,'stave'+(j+2),0,9.031,.268,1.079,4.728)
      patch(v,'stave'+j,0,13.549,.267,1.079,4.326)
      patch(v,'stave'+(j+1),0,17.982,.268,1.079,4.541)
      patch(v,'stave'+(j+3),0,21.816,.267,1.079,3.129)
      ribbon(v,-.754,.29,4.558,22.908)
      ribbon(v,.754,.29,4.558,22.908)
      consoleStone(v,'cornerSeat',0,7.685,.327,1.03,1.12,.673)
      standingFigure(v,'cornerProphet'+j,0,7.685,.588,1.086,2.187,.309)
      canopy(v,0,.301)
      for(const k of pair){
        v.pin(.912*k,4.513,.279,18.315,.061,.046,marble,6,CARVE)
        v.pin(.623*k,4.518,.302,18.297,.047,.054,marble,6,CARVE)
      }
    })
  }
  returnStaff(b,0,-2.616,.378)
  returnStaff(b,1,-.192,.45)
  returnStaff(b,2,.363,.452)
  returnStaff(b,3,2.798,.153)
  if(b.level)for(let j=-2;j<=2;j++){
    const x=1.393*j
    b.at(x,0,.085,0,t=>gableHead(t,0,.148),1.178,.973,1)
  }
}

// First relief on the west face adjoining the north return. In this frame
// Z is west-positive and X points south. The lower face stays in westPanels.
export function outerWest(b){
  b.at(-31.7274,0,2.841,0,t=>{
    panel(t,2,true)
    t.box(0,6.379,.068,1.981,.094,.291,beige,CARVE)
    t.box(0,6.427,.106,1.997,.057,.298,trim,CARVE)
    t.box(0,4.968,.043,1.832,.203,.161,lintel,CARVE)
    t.box(0,5.093,.076,1.916,.067,.196,marble,CARVE)
    if(!t.level)return
    for(const s of pair){
      const x=s*.881
      ribbon(t,x,.082,4.721,22.881)
      t.pin(x+s*.217,4.791,.111,18.222,.047,.042,trim,6,CARVE)
      t.pin(x+s*.167,4.791,.082,18.222,.075,.069,marble,6,CARVE)
      if(t.level===2){
        t.pin(x-s*.13,4.782,.088,18.33,.026,.026,trim,5,CARVE)
        for(let k=0;k<5;k++)bud(t,s*(k+.5)*.179,4.965,.139,.084)
      }
    }
    consoleStone(t,'westConsole',0,7.628,.126,.952,.967,.653)
  })
}
