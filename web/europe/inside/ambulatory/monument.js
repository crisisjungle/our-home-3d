// The dedication of 1577, recorded on the tablet installed in 1611.
// Marble depth and bronze bust projected from the same fourteen-photo
// reconstruction. Coordinates follow the central glass rather than V19.
import {tablets,ivory,earth,pale} from './tablets.js'
import atlas from './carlo.json'
import model from './dedication.json'
import {carveFigures} from './figures.js'
import {line} from '../stone.js'
const [axis,base,shoulder,w,,wing,cart,level,,end,jasper,j,high,p,trim,peak,cap]=model.tablet
const mix=(a,b,t)=>a+t*(b-a)
const dark=0x353331,cool=0xb8afa1,red=0xb2937f
const sides=[-1,1]
function panel(t){
  const {box,paint,bar,drape}=t
  // The central panel projects by ~.10 m more than the lists set in the
  // wall on its left and right. Keep the white border sharp in side view.
  box(axis,.012,.048,2*end-.41,1.124,.099,earth)
  box(axis,base-.045,.06,w*2+.128,shoulder-base+.089,.154,cool)
  const top=shoulder+.041
  box(axis,base-.007,.138,w*2+.031,top-base+.018,.025,dark)
  paint('inscription',axis,base,.152,w*2,top-base,0xf6f3ef)
  for(const s of sides){
    const x=axis+w*s
    box(x,base,.148,.027,top-base,.018,0x484340)
    box(x-.109*s,base+.104,.151,.022,top-base-.209,.012,0xd4c9b6)
    box(x-.126*s,base+.122,.151,.013,top-base-.247,.012,0x8e8370)
    const y=s>0?top:base
    box(axis,y,.148,2*w+.018,.026,.019,dark)
    box(axis,y-s*.117,.151,w*2-.204,.016,.011,ivory)
    for(const z of sides){
      box(x-s*.164,(z>0?top-.154:base+.153),.15,.127,.008,.025,earth)
    }
  }
  // Four separate recessed rectangles at the base. The central jasper
  // and the two circular inlays are taken from two different negatives.
  box(axis,.009,.083,2.318,.309,.193,pale)
  box(axis,.343,.066,1.707,.699,.179,ivory)
  paint('roundels',axis,.431,.159,1.521,.571)
  paint('jasper',axis,jasper,.1613,2*j,high-jasper)
  for(const d of [jasper-.012,high])box(axis,d,.162,j*2+.025,.012,.011,red)
  for(const [y,h,a] of [[.296,.041,.22],[.337,.034,.208],[.371,.044,.173],
    [1.012,.031,.186],[1.043,.026,.219],[1.069,.037,.178],[1.106,.021,.162]]){
    box(axis,y,a/2-.005,2*end-.41,h,a,y===.337?earth:pale)
  }
  for(const s of sides){
    const x=axis+s*p,k=s<0?'L':'R'
    // Separate feet, front and sides of the marble plinths. The
    // shafts slope away from the hands towards the reddish base.
    for(const [y,h,width,d,c] of [[0,.292,.518,.406,pale],[.292,.042,.531,.431,ivory],
      [.334,.029,.517,.414,cool],[.363,.038,.463,.403,pale],[.401,.552,.403,.357,pale],
      [.953,.024,.44,.394,cool],[.977,.035,.48,.415,ivory],[1.012,.047,.528,.445,pale]]){
      box(x,y,d*.5,width,h,d,c)
    }
    paint('plinth'+k,x,.409,.362,.302,.524)
    const {pierced}=t.carve('paw'+k,(X,Y,D,f,U,V)=>[x+(X-.5)*.332,1.252-Y*.226,D,U,1-V,f])
    pierced([[0,.251,.784],[.23,.299,.719],[.448,.276,.747],[.671,.201,.795],[.79,.106,.822],
      [.92,.073,.877],[.981,.181,.795]],.245,.051,.142,23,1.154)
    box(x,1.205,.157,.252,.041,.296,earth)
    box(x,1.245,.135,.213,1.814,.194,pale)
    const stop=s<0?2.457:2.15
    drape('inlay'+k,4,19,(u,v)=>{
      const q=v*(stop-1.259)
      return [x+(u-.5)*(.135+.018*q),1.259+q,.252+.073*q,u,v,1.055]
    })
    for(const dir of sides){
      bar('stone',[[x+dir*.086,1.222,.251],[x+dir*.11,2.152,.331],[x+dir*.143,2.664,.361]],.018,ivory)
      box(x+dir*.165,1.089,.115,.027,2.379,.15,ivory)
    }
    const middle=axis+s*(1.262+wing)*.5,span=wing-1.262
    box(middle,base+.037,.016,span+.123,shoulder-base-.031,.052,earth)
    box(middle,base+.046,.038,span+.042,shoulder-base-.087,.023,0x655d4b)
    paint(s<0?'nRelics':'sRelics',middle,base+.081,.051,span,shoulder-base-.15)
    for(const y of [base+.011,shoulder-.053]){
      box(middle,y,.017,span+.219,.035,.131,pale)
      box(middle,y+.031,.058,span+.231,.021,.082,cool)
    }
    for(const d of sides){
      for(const [dx,width,c,z] of [[.019,.024,cool,.041],[.045,.038,pale,.068],[.081,.029,cool,.062]]){
        box(middle+d*(span/2+dx),base+.046,z*.5,width,shoulder-base-.077,z,c)
      }
      box(middle+d*(span/2+.048),base+.009,.057,.114,.085,.055,ivory)
    }
    paint('course',middle,.476,.1025,span+.215,.466,0xd4cabb)
    for(const dy of [.441,.935])box(middle,dy,.111,span+.248,.038,.041,cool)
  }
}
function upper(t){
  const {box,bar,paint,carve,drape}=t
  const b=shoulder+.015
  for(const [d,y,h,c] of [[.114,b,.057,cool],[.137,b+.057,.028,ivory],[.225,b+.085,.063,pale],
    [.278,b+.148,.024,earth],[.298,b+.172,.042,pale],[.357,b+.214,.036,ivory]]){
    box(axis,y,d*.5,end*2+(d-.357)*1.21,h,d,c)
  }
  // Two inventories of relics on black stone with looped side handles.
  for(const s of sides){
    const left=s<0
    const c=axis+s*(cart-.478)
    // Both bodies rest on the upper cornice. Model the loop outside
    // the slab with its hole open to the wall behind it.
    const {pierced}=carve(left?'inventoryL':'inventoryR',(X,Y,D,f,U,V)=>[
      c+(X-.5)*1.096,level+.274-.613*Y,D,U,1-V,f])
    const rows=left?
      [[.061,.428,.559],[.099,.383,.604],[.177,.356,.641],[.214,.197,.79],[.327,.213,.843],
       [.401,.222,.824],[.508,.236,.857],[.616,.206,.878],[.737,.151,.897],[.833,.169,.921],
       [.926,.202,.817],[.946,.267,.762]]:
      [[.029,.418,.542],[.072,.373,.582],[.143,.343,.628],[.17,.177,.837],[.29,.112,.806],
       [.383,.094,.771],[.54,.075,.721],[.631,.052,.741],[.726,.065,.812],[.809,.027,.889],
       [.888,.107,.787],[.931,.151,.733]]
    pierced(rows,.108,.009,.026,26,1.43)
    const u=c+s*(left?.366:.388)
    const loop=(r,b,d)=>line(36,f=>[u+r*s*Math.cos(Math.PI*2*f),level-.089+b*Math.sin(Math.PI*2*f),d])
    bar('iron',loop(.087,.096,.109),.043,0x55524f,12)
    bar('iron',loop(.089,.103,.142),.011,0x706a62)
    bar('iron',loop(.067,.075,.131),.008,0x343431)
    bar('iron',[[u-.013*s,level-.164,.09],[u-.163*s,level-.231,.112]],.059,0x4d4945)
    // A short, stepped crown in dark marble.
    for(let m=0;m<2;m++){
      const R=.129+m*.036
      bar('iron',line(20,f=>[c+R*Math.cos(f*Math.PI),level+.111+R*.873*Math.sin(f*Math.PI),.119-m*.018]),.018,0x30302d)
    }
    // Separate horizontal capital under each short broken gable.
    const x=axis+s*p
    for(const [y,W,H,D] of [[3.476,.196,.06,.539],[3.536,.239,.043,.585],[3.579,.278,.059,.617],
      [3.638,.31,.055,.646],[3.693,.37,.046,.674],[3.739,.43,.041,.71],[3.78,.486,.05,.729]]){
      box(x,y,D*.5,W,H,D,y===3.739?cool:ivory)
    }
    const mould=(n,d,Z,depth)=>{
      const u=.561+.66*n
      const y=4.354-.441*n+.052*Math.sin(Math.PI*n)+d
      return [axis+s*u,y,Z+depth*n]
    }
    const dash=carve('wings',(X,Y,D,f,U,V)=>[X,Y,D,(U+1.53)/3.10,(V-3.431)/1.079,f])
    // Three parallel arcs returning towards the central tabernacle.
    for(const [height,D,Y,r,col] of [[-.13,.173,.264,.089,earth],
      [-.095,.239,.285,.039,cool],[-.055,.306,.297,.043,ivory],
      [-.018,.338,.322,.029,pale],[.022,.346,.327,.021,ivory],[.052,.338,.327,.016,cool]]){
      bar('stone',line(19,f=>mould(f,height,D,Y)),r,col,10)
    }
    dash.mesh(22,6,(u,v)=>{
      const [x,y,z]=mould(u,-.157+.218*v,.253+.095*v,.338)
      const p=axis+s*(.622+.694*u)
      return [x,y,z,1.17,p,y+.069]
    })
    dash.mesh(16,5,(u,v)=>{
      const [x,y,z]=mould(u,-.16,.054+.219*v,.319*v)
      return [x,y,z,.885,axis+s*(.668+.538*u),y+.098]
    })
    // Perspective taper of the short capital flanking each portrait.
    dash.mesh(13,7,(u,v)=>{
      const span=.113+.159*v
      return [x+span*(2*u-1),3.536+.316*v,.591+.152*v,1.157,
        axis+s*.932+(u-.5)*(.208+.341*v),3.532+.354*v]
    })
    box(x,3.83,.43,.495,.04,.674,cool)
    box(axis+s*1.043,3.866,.322,.174,.052,.371,cool)
    for(const dir of sides){
      const l=axis+s*p+dir*.22
      bar('stone',[[l-.108*dir,3.53,.536],[l,3.788,.707]],.028,ivory)
    }
  }
  const q=carve('lion',(X,Y,D,f,U,V)=>[axis+(X-.5)*.258,3.612-Y*.244,D,U,1-V,f])
  q.pierced([[.104,.324,.72,.065],[.139,.187,.842,.062],[.241,.119,.899,.05],[.354,.08,.933,.046],
    [.484,.067,.94,.039],[.654,.076,.944,.034],[.825,.10,.91,.026],[.88,.132,.88,.019],
    [.935,.161,.831,.013],[.957,.189,.786,-.002,.012]],.178,.13,.079,32,1.198)
  for(const [y,h,w,d] of [[3.567,.045,.168,.314],[3.612,.037,.19,.29],[3.649,.025,.238,.311]])box(axis,y,.139,w,h,d,ivory)
  box(axis,3.625,.252,.303,.066,.366,pale)
  box(axis,3.691,.22,.348,.067,.405,ivory)
}
function cell(t){
  const {box,bar,drape,carve}=t
  const recess=(x,y,d,f=1,U=x,V=y)=>[x,y,d,U/1.32+.5,(V-3.636)/1.404,f]
  const crown=(x,y,d,f=1)=>[x,y,d,(x+.754)/1.518,(y-3.31)/2.3,f]
  const bay=carve('recess',recess),plate=carve('crown',crown)
  // The niche cuts into the back wall. Remap visible veins at the sides
  // to cover the occluded area behind Biffi's bronze portrait.
  const rise=x=>4.418+.387*Math.sqrt(Math.max(0.,1.-x*x))
  bay.mesh(42,8,(u,v)=>{
    const theta=(2*u-1)*1.524
    const x=.37*Math.sin(theta)
    const y=3.773+v*(rise(x/.37)-3.773)
    // Keep the stone sample inside the narrow exposed strips left and
    // right of the mitre in 4394. The middle is behind the portrait.
    const f=1-Math.abs(x/.37)
    const p=x<0?.295+.089*f:.737-.114*f
    return [axis+x,y,.152-.27*Math.cos(theta),1.153+.184*f,1.32*(p-.5),3.636+(.498+.196*v)*1.404]
  })
  // A quarter-dome above the bronze fills the soffit, hiding
  // the raking surface on the far side of the marble surround.
  bay.mesh(44,9,(u,v)=>{
    const theta=(2*u-1)*1.524,x=.37*Math.sin(theta)
    return [axis+x,rise(x/.37)+.035*Math.sin(v*Math.PI),mix(.152-.27*Math.cos(theta),.232,v),
      1.191,.269+.053*v,4.214+u*.137]
  })
  for(const s of sides){
    bay.mesh(1,6,(u,v)=>[axis+s*.37,3.758+.711*v,.104+.131*u,1.128,s*.312,4.196+.188*v])
  }
  // Use the UV overrides in the last two arguments for obscured surfaces.
  const arc=(x,v=0)=>[axis+.37*x,rise(x)+v,.226]
  bar('stone',line(46,u=>arc(Math.sin((u-.5)*Math.PI))),.031,pale,10)
  bar('stone',line(46,u=>arc(Math.sin((u-.5)*Math.PI),.044)),.022,ivory,9)
  for(const s of sides){
    const x=axis+trim*s
    box(x,3.667,.104,.194,.99,.268,pale)
    box(x,3.714,.13,.257,.118,.317,cool)
    box(x,3.838,.145,.193,.045,.282,ivory)
    for(const n of sides)bar('stone',[[x+.079*n,3.827,.257],[x+.079*n,4.58,.257]],.018,ivory,8)
    bar('stone',[[axis+.37*s,3.69,.211],[axis+.37*s,4.451,.211]],.022,pale,9)
    for(let j=0;j<11;j++){
      const yy=3.905+j*.052
      bar('stone',line(12,u=>[x+.023*Math.sin(Math.PI*2*u),yy-.025*Math.cos(Math.PI*2*u),.241]),.009,earth,6)
    }
    box(x,4.602,.128,.235,.102,.348,cool)
    for(const [y,w,d] of [[4.688,.274,.334],[4.727,.317,.368],[4.762,.384,.389]])box(x,y,d*.5,w,.047,d,ivory)
    for(const r of [.057,.042])bar('stone',line(16,u=>[x+r*Math.sin(2*u*Math.PI),4.606+r*Math.cos(2*u*Math.PI),.305]),.017,pale)
    const X=s<0?.13:.895
    bay.mesh(7,13,(u,v)=>[x+(u-.5)*.136,3.875+.691*v,.262,1.125,1.32*(X+(u-.5)*.102-.5),3.636+(.195+.58*v)*1.404])
    bay.mesh(18,16,(u,v)=>{
      const h=Math.sin(u*Math.PI)*Math.sin(v*Math.PI)
      return [x+(u-.5)*.179,4.54+.203*v,.357+.043*h,1.12,
        1.32*(X+(u-.5)*.118-.5),3.636+(.821+.176*v)*1.404]
    })
  }
  plate.mesh(24,4,(u,v)=>{
    const x=2*u-1
    return [axis+.379*x,mix(rise(x)+.008,4.858,v),.205,1.124]
  })
  for(const [y,h,w,d] of [[3.63,.083,1.294,.378],[3.71,.069,.543,.386],[3.779,.077,.42,.296],
    [3.856,.027,.379,.261]])box(axis,y,(d-.129)*.5,w,h,d+.129,ivory)
  for(const s of sides)box(axis+s*.464,4.785,.156,.292,.056,.312,pale)
  box(axis,4.859,.199,1.296,.037,.398,ivory)
  // Split pediment. Upper edge profile and the horns measured from 4394.
  const y=x=>peak-.294*Math.abs(x)
  plate.mesh(24,4,(u,v)=>{
    const s=u*2-1
    return [axis+s*.648,mix(4.867,y(s)-.111,v),.31,1.233]
  })
  for(const s of sides){
    for(const [dy,d,r,c] of [[0,.393,.031,ivory],[-.041,.418,.041,pale],[-.085,.407,.024,cool],
      [-.13,.36,.031,ivory]]){
      bar('stone',[[axis,peak+dy,d],[axis+cap*s,peak-.294+dy,d]],r,c,10)
    }
    drape('crown',8,3,(u,v)=>crown(axis+s*u*cap,y(u)-.112,.044+v*.354,.834))
    box(axis+.574*s,4.848,.2,.188,.129,.371,cool)
  }
}

// Sloping reveals are installed separately by apse.js. The wall is
// physically cut for the recess, never drawn through the back of the bust.
export function splitSill(l,r,f){
  const a=axis-.375,b=axis+.375
  f(l,a,0)
  f(a,b,-.157)
  f(b,r,0)
}
export function monument(k,a,point,A,B,y){
  const t=tablets(k,a,point,atlas,'carlo')
  const wall=(l,r,b,h,d=0)=>k.grid('northAshlar',6,3,(u,v)=>{
    const x=mix(l,r,u),Y=mix(b,h,v)
    return [...t.g(x,Y,d),x/10.4+.434,Y/7.15-.014,1.053]
  })
  wall(A,axis-.376,0,y)
  wall(axis+.376,B,0,y)
  wall(axis-.376,axis+.376,0,3.723)
  wall(axis-.376,axis+.376,3.723,y,-.129)
  panel(t)
  upper(t)
  cell(t)
  carveFigures(k,t)
}
