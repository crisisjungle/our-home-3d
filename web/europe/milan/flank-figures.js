// Individual crown figures in the Veneranda Fabbrica catalogue.
import {TAU,marble,trim,lintel,CARVE} from './stone.js'
import {line,solid,torso} from './central-saints.js'
import {along,tilt,bead,ridge,cap,portrait,step,stance,reach,wrap,chest,drop,sash,mail} from './flank-body.js'
import {summitFigures} from './ridge-figures.js'
export {portrait,step,stance,reach,wrap,chest,drop,sash,mail}

const {PI,cos,sin}=Math
const shadow=0xbeb09d,fold=0xd6c8b8,ivory=0xeee5d9
const sides=[-1,1]
// G54. The ring is open even from the distance. Behind its leaves the
// cloak descends from the left hand, at the other side from the libellum.
function laurel(b){
  stance(b,1)
  torso(b,'laurel')
  wrap(b,{lo:.355,hi:.569,slope:.031,lean:.123,front:.088,reach:.025,bias:.46,run:.72,phase:1.17})
  drop(b,1,.713,.211,.119,.048)
  const rows=[],n=[6,20,43][b.level],m=[4,13,26][b.level]
  for(let j=0;j<=m;j++){
    const v=j/m,row=[]
    for(let i=0;i<=n;i++){
      const u=i/n,x=.119-.197*v
      const bulge=sin(PI*u)
      const r=.008*sin(u*27+v)+.006*sin(u*13+.7*v)
      row.push([x+(.99-u)*v*.122-u*.04*(1-v)-.068*v*(1-v),
        .719-v*.718+.07*u*v,.114+.011*v+bulge*(.054+r)-.032*v])
    }
    rows.push(row)
  }
  b.skin(rows,trim,CARVE,false)
  for(const s of [0,n])ridge(b,rows.map(r=>r[s]),.004,lintel)
  reach(b,-1,[-.161,.604,.019],[-.134,.493,.08],true)
  reach(b,1,[.172,.613,.01],[.147,.696,.134],true)
  b.at(-.115,.414,.096,-.418,t=>{
    t.shaft(0,0,0,[[0,.013],[.019,.021],[.106,.019],[.109,.022],[.121,.015],[.121,0]],
      b.level?10:6,ivory,0,CARVE)
    t.box(-.016,.056,.001,.029,.086,.013,fold,CARVE)
  })
  const N=[10,24,44][b.level]
  const crown=(a,r,z=.159)=>[.115+cos(a)*r,.743+sin(a)*r,z+.013*cos(a)]
  const ring=Array.from({length:N+1},(_,i)=>crown(i*TAU/N,.05))
  line(b,ring,ring.map(()=>.009),fold)
  if(b.level)for(let i=0;i<(b.level===2?26:13);i++){
    const a=TAU*i/(b.level===2?26:13)
    line(b,[crown(a-.129,.05),crown(a,.051,.167),crown(a+.227,i%2?.064:.042,.165)],
      [.004,.008,.001],i%2?marble:trim)
  }
  portrait(b,.006,.538,.324,-.112,false,'long')
}
// G55. Bound at the right wrist, gazing at a small cross in the left.
function hesychius(b){
  stance(b,-1)
  torso(b,'hesychius')
  wrap(b,{lo:.284,hi:.536,slope:.042,lean:.084,front:.105,reach:.054,bias:-.45,run:-.74})
  drop(b,1,.688,.351,.131,.039)
  sash(b,1,.473,.731,.023,.092)
  reach(b,1,[.143,.598,.044],[.181,.713,.12],true)
  reach(b,-1,[-.153,.616,-.01],[-.157,.468,.029])
  b.at(.19,.734,.121,0,t=>tilt(t,0,0,-.3,u=>{
    u.box(0,0,0,.012,.129,.014,ivory,CARVE)
    u.box(0,.029,0,.069,.013,.014,trim,CARVE)
  }))
  solid(b,[[.004,.063,.062,-.107,-.029],[.081,.069,.071,-.108,-.037],
     [.284,.05,.049,-.119,-.016],[.368,.036,.037,-.135,-.002],
     [.405,.009,.021,-.116,-.008]],fold)
  for(const y of [.471,.49])b.shaft(-.156,y,.025,[[0,.028],[.006,.031],[.012,.029]],9,lintel,0,CARVE)
  ridge(b,[[-.175,.479,.021],[-.179,.443,.008],[-.157,.361,.02],[-.147,.316,.016]],.008,lintel)
  portrait(b,.002,.591,.191,-.054,false,'crop')
}
function emilio(b){
  stance(b,1)
  torso(b,'emilio')
  wrap(b,{lo:.244,hi:.516,front:.113,reach:.043,bias:.317,slope:.033,lean:.089,run:-.71,phase:.81})
  drop(b,1,.817,.404,.103,.016,.027)
  drop(b,-1,.436,.016,.071,-.013)
  reach(b,-1,[-.169,.598,.039],[-.077,.723,.149],true)
  reach(b,1,[.126,.586,-.018],[.211,.532,.123])
  if(b.level)ridge(b,[[.06,.802,.022],[.074,.719,.088],[.095,.591,.129],[.123,.514,.137],
    [.033,.462,.168],[-.085,.451,.103],[-.131,.523,.018]],.011)
  portrait(b,.01,.726,.019,-.019,false,'long')
}
// G57. A simple cuirass and skirt. The hanging scabbard projects past
// the hem and follows the left thigh down to the calf.
function joan(b){
  stance(b,-1,true)
  wrap(b,{lo:.318,hi:.556,run:.098,front:.018,reach:.016,phase:1.4,straight:.771,width:.133})
  mail(b,true)
  const n=[7,18,42][b.level],rows=[]
  for(let j=0;j<=8;j++){
    const v=j/8
    rows.push(Array.from({length:n+1},(_,i)=>{
      const a=-PI*i/n
      const r=.143+.035*sin(PI*v)+.012*cos(a*9+1.25*v)
      return [r*cos(a),.221+.576*v+.036*sin(a*5)*(1-v),(.102+.043*sin(PI*v))*sin(a)-.023]
    }))
  }
  b.skin(rows,fold,CARVE,false)
  reach(b,-1,[-.157,.594,.008],[-.132,.461,.057],false,2)
  reach(b,1,[.142,.617,-.01],[.149,.536,.087],true,2)
  b.at(.151,.491,.092,.137,v=>tilt(v,0,.061,.084,q=>{
    q.box(0,.018,0,.021,.129,.029,marble,CARVE)
    q.box(0,-.013,0,.103,.014,.023,lintel,CARVE)
    bead(q,0,.088,0,.017,.021,.017,trim)
    q.shaft(0,0,0,[[-.416,.002],[-.388,.009],[-.077,.016],[-.039,.017],[-.019,.019]],
       6,fold,0,CARVE)
    for(const y of [-.073,-.369])q.box(0,y,0,.034,.012,.029,lintel,CARVE)
  }))
  sash(b,-1,.548,.809,.014,.014)
  portrait(b,.004,.314,-.103,-.018,false,'crop')
}

// G58 looks west with the right forearm raised. The present fist has
// no surviving attribute. No modern implement is supplied.
function favonio(b){
  stance(b,1)
  torso(b,'favonio')
  wrap(b,{lo:.206,hi:.568,reach:.077,bias:.47,slope:.025,front:.181,lean:.051,run:-.65})
  drop(b,1,.426,.049,.103,-.062)
  sash(b,1,.629,.809,.012,.016)
  reach(b,-1,[-.19,.562,.055],[-.182,.683,.172],true)
  reach(b,1,[.155,.608,.028],[.134,.435,.057],true)
  portrait(b,.008,.496,-.073,.037,false,'crop')
}
function elder(b){
  stance(b,-1)
  torso(b,'elder')
  wrap(b,{lo:.302,hi:.641,front:.019,lean:.095,reach:.054,bias:-.445,run:-.912,phase:1.573,
    straight:.316,width:.131})
  sash(b,1,.661,.764,.028,.041)
  drop(b,1,.729,.341,.114,-.067)
  reach(b,-1,[-.162,.613,.017],[-.126,.467,.063],true)
  reach(b,1,[.145,.599,.019],[.08,.708,.104])
  portrait(b,-.005,.862,-.038,.018,'short','wave')
}
// A little girl reading, not a low second fold in the adult's mantle.
function teacher(b){
  stance(b,-1)
  chest(b,marble,.912)
  wrap(b,{lo:.031,hi:.674,width:.129,reach:.056,bias:-.393,straight:.89,phase:.96,front:.008})
  reach(b,-1,[-.175,.584,.047],[-.162,.565,.173],false,2)
  reach(b,1,[.18,.626,.013],[.199,.507,.119],false,2)
  portrait(b,.005,-.471,.436,.183,false,'cover',.917)
  b.at(.126,0,.153,-1.037,q=>{
    q.at(0,0,0,0,t=>{
      for(const s of sides)step(t,s,s*.05,s*.02,s*.052,.023)
      chest(t,trim,.936)
      wrap(t,{lo:.209,hi:.555,reach:.03,straight:.897,run:.191,width:.148})
      reach(t,-1,[-.141,.617,.101],[-.132,.799,.197],false,1)
      reach(t,1,[.144,.636,.129],[.072,.792,.237],false,1)
      portrait(t,0,-.178,.296,.089,false,'long',1.217)
    },.598,.647,.597)
  })
  // Two leaves meet at the spine. Slope the reading plane toward the child.
  b.at(-.084,.576,.189,-.427,q=>tilt(q,0,.319,-.116,v=>{
    for(const s of sides)v.at(0,0,0,s*.236,t=>{
      t.box(.054*s,0,0,.108,.012,.124,shadow,CARVE)
      t.box(.054*s,.009,.001,.102,.009,.117,trim,CARVE)
      if(b.level===2)for(let j=0;j<6;j++)t.box(.052*s,.014,-.039+.013*j,.063,.002,.002,fold,CARVE)
    })
  }))
}
function haggai(b){
  stance(b,1)
  chest(b)
  wrap(b,{lo:.026,hi:.711,straight:.979,reach:.038,bias:.492,phase:.825,width:.125})
  wrap(b,{lo:.403,slope:-.128,hi:.735,lean:-.076,run:1.3,phase:1.11,width:.153,c:fold})
  drop(b,-1,.786,.138,.116,-.041)
  sash(b,-1,.388,.805,.017,-.028)
  reach(b,-1,[-.148,.658,.099],[-.14,.839,.134],false,2)
  reach(b,1,[.146,.588,.026],[.079,.551,.139],true,2)
  // The attribute has a drum and a small pediment on a squared base.
  b.at(.072,.589,.144,.121,t=>{
    t.box(0,0,0,.135,.017,.097,lintel,CARVE)
    t.box(0,.041,0,.1,.077,.071,marble,CARVE)
    for(let j=-1;j<=1;j++)t.pin(.037*j,.005,.039,.078,.008,.007,trim,6,CARVE)
    t.box(0,.083,0,.129,.014,.091,trim,CARVE)
    t.shaft(0,.091,0,[[0,.039],[.03,.038],[.038,.042],[.057,.028],[.064,.007],[.071,.0]],
      b.level?12:6,ivory,0,CARVE)
  })
  portrait(b,0,-.167,-.036,.013,'short','crop')
}

function claudius(b){
  stance(b,-1,true)
  chest(b)
  wrap(b,{lo:.248,hi:.596,front:.048,reach:.042,bias:-.5,straight:.818,phase:.291})
  wrap(b,{lo:.466,hi:.747,width:.148,run:.615,lean:.061,slope:.082,c:fold})
  drop(b,1,.791,.331,.132,-.029)
  sash(b,1,.672,.799,.019,.037)
  reach(b,-1,[-.172,.608,.052],[-.08,.661,.149],false,1)
  reach(b,1,[.161,.661,.043],[.212,.842,.054],false,1)
  portrait(b,-.008,-.173,.201,.063,true)
}
function heaven(b){
  stance(b,-1)
  torso(b,'heaven')
  wrap(b,{lo:.173,hi:.624,run:-.811,lean:.061,slope:.036,front:.139,reach:.053,bias:-.391})
  drop(b,1,.737,.143,.13,-.007)
  reach(b,-1,[-.174,.644,.091],[-.163,.836,.179],true)
  reach(b,1,[.127,.594,.044],[.093,.689,.113])
  line(b,[[-.157,.855,.189],[-.149,.891,.191],[-.145,.929,.182]],[.009,.008,.005])
  portrait(b,.008,-.541,-.203,.063,false,'long')
}
function promise(b){
  stance(b,1)
  chest(b)
  wrap(b,{lo:.057,hi:.708,run:-.711,lean:.061,slope:.014,front:.128,reach:.063,bias:.272,phase:1.3})
  sash(b,1,.383,.769,.029,-.011)
  drop(b,1,.694,.238,.126,-.008)
  reach(b,-1,[-.157,.646,.063],[-.021,.703,.144],false,1)
  reach(b,1,[.132,.60,-.01],[.128,.464,.077],true,1)
  portrait(b,-.009,.129,-.16,.064,false,'crop')
}
// Fabbris' Saint Napoleon. A fold behind the advanced left thigh
// has a different origin from the sash held up at the other hip.
function napoleon(b){
  stance(b,1)
  torso(b,'napoleon')
  wrap(b,{lo:.182,hi:.557,front:.187,reach:.063,bias:.544,slope:.025,run:-1.172,lean:.05})
  drop(b,1,.552,.053,.123,-.058)
  reach(b,-1,[-.209,.612,.087],[-.242,.776,.122],true)
  reach(b,1,[.212,.677,.018],[.129,.553,.084],true)
  portrait(b,.013,.397,-.076,.044,false,'crop')
}
// G92. The stance is supported on the left leg. No lance or helmet.
function soldier(b){
  step(b,1,.061,-.037,.039,.018,true)
  step(b,-1,-.047,.043,-.104,.119,true,.052)
  b.box(-.048,.021,.075,.109,.058,.132,fold,CARVE)
  solid(b,[[.008,.063,.064,.101,-.071],[.104,.059,.059,.096,-.072],
    [.33,.046,.049,.114,-.045],[.521,.03,.037,.106,-.031]],fold,
    (p,i,a)=>{p[2]+=.007*sin(a*6+.331*i)})
  mail(b)
  wrap(b,{lo:.421,hi:.521,width:.124,run:0,front:-.032,straight:.989,phase:1.72})
  for(const s of sides){
    reach(b,s,[s*.173,.643,.001],[s*.157,.538,.082],true,1)
    b.shaft(s*.162,.546,.075,[[0,.026],[.014,.029],[.027,.024]],8,trim,0,CARVE)
  }
  portrait(b,.005,-.064,.052,.023,false,'crop')
}
function martyr(b){
  stance(b,-1)
  torso(b,'martyr')
  wrap(b,{lo:.02,hi:.587,front:.031,reach:.032,bias:-.523,slope:.01,run:.63,lean:-.009,
    phase:1.094,width:.122})
  wrap(b,{lo:.197,hi:.535,slope:-.104,run:1.29,width:.139,reach:.017,c:fold})
  drop(b,-1,.556,.188,.167,.049)
  reach(b,-1,[-.141,.627,-.024],[-.174,.519,.081],true)
  reach(b,1,[.253,.702,.027],[.224,.909,.083],true,0,.011,.014)
  portrait(b,.002,-.253,-.167,.043,false,'long')
}
function vitus(b){
  stance(b,-1)
  torso(b,'vitus')
  wrap(b,{lo:.119,hi:.614,front:.122,reach:.039,bias:-.447,run:1.193,lean:-.103,slope:-.043})
  drop(b,-1,.811,.079,.113,-.014,.04)
  sash(b,-1,.496,.812,.028,-.057)
  reach(b,-1,[-.129,.625,.079],[-.007,.724,.124])
  reach(b,1,[.144,.615,.08],[.004,.667,.156])
  portrait(b,.011,.412,.241,-.106,false,'long')
}
function primus(b){
  stance(b,-1)
  torso(b,'primus')
  wrap(b,{lo:.219,hi:.582,front:.074,reach:.034,bias:-.37,run:-.47,phase:1.811})
  drop(b,1,.573,.327,.108,.052)
  drop(b,-1,.362,.03,.095,-.084)
  reach(b,-1,[-.151,.628,.036],[-.009,.637,.141])
  reach(b,1,[.148,.599,.048],[.268,.551,.129],true)
  b.rod([.135,-.009,.087],[.311,.574,.126],.0046,shadow,7,.0056,CARVE)
  portrait(b,-.006,-.351,.169,.05,'short','crop')
}
function palm(b){
  stance(b,1)
  chest(b)
  wrap(b,{lo:.197,hi:.658,front:.093,reach:.045,bias:.318,run:.777,slope:-.051,lean:-.106})
  drop(b,-1,.795,.149,.122,-.045)
  reach(b,-1,[-.16,.677,.058],[-.018,.739,.093],false,1)
  reach(b,1,[.141,.613,-.027],[.141,.498,.091],true)
  b.rod([.143,.412,.131],[.143,.521,.091],.009,trim,5,.013,CARVE)
  for(let j=0;j<3;j++)ridge(b,[[.14,.484,.113],[.16+j*.016,.536-.008*j,.117],
    [.153+j*.021,.587-.012*j,.112]],.009)
  portrait(b,.003,.392,.047,-.062,false,'crop')
}

function cecilia(b){
  step(b,-1,-.076,-.027,-.094,.113,false,.084)
  step(b,1,.034,.069,.037,.04)
  b.box(-.072,.037,-.007,.087,.096,.153,fold,CARVE)
  chest(b,ivory,.926)
  wrap(b,{lo:.051,hi:.593,run:.712,straight:.966,slope:-.049,front:.029,reach:.087,bias:-.69})
  reach(b,-1,[-.162,.554,.042],[-.108,.512,.127],true,1)
  reach(b,1,[.153,.596,.06],[.096,.703,.122])
  b.at(.065,.701,.098,-.383,v=>{
    v.box(0,0,0,.094,.123,.027,lintel,CARVE)
    v.box(0,.004,.015,.088,.111,.009,trim,CARVE)
  })
  const A=[-.134,.79,.073],B=[-.041,.515,.153],C=[-.157,.503,.132]
  line(b,[A,B,C,A],[.012,.017,.016,.011],ivory)
  if(b.level)for(let j=1;j<12;j++)
    line(b,[along(A,B,j/12),along(A,C,(j+.4)/12)],[.002,.002],fold)
  portrait(b,.006,-.154,.12,.093,false,'wave',1.04)
}
function cross(b){
  stance(b,-1)
  chest(b,marble,.95)
  wrap(b,{lo:.091,hi:.619,run:1.074,front:.061,reach:.062,bias:-.421,lean:.041,
    phase:.982,straight:.183})
  drop(b,1,.602,.186,.121,-.049)
  reach(b,-1,[-.112,.622,.086],[.053,.594,.149],false,1)
  reach(b,1,[.142,.657,.067],[.004,.678,.166],true,1)
  b.at(-.033,.686,.171,.313,v=>{
    v.box(0,0,0,.224,.018,.016,marble,CARVE)
    v.box(-.064,0,0,.017,.086,.016,marble,CARVE)
  })
  portrait(b,.006,-.238,.184,.167,false,'long')
}

export const flankFigures={
  ...summitFigures,
  54:laurel,55:hesychius,56:emilio,57:joan,58:favonio,
  79:cecilia,80:elder,81:teacher,82:haggai,83:claudius,84:heaven,85:promise,
  91:napoleon,92:soldier,93:martyr,
  107:cross,111:vitus,112:primus,113:palm
}
export function flankFigure(b,id){
  cap(b,id===81)
  if(id===81){
    b.box(.081,-.021,.129,.193,.044,.193,marble,CARVE)
    b.box(.077,-.076,.109,.201,.069,.21,lintel,CARVE)
  }
  flankFigures[id](b)
}
