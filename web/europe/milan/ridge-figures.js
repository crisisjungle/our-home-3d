// West front G13–16 and the first paired pinnacles of the terrace.
// Veneranda Fabbrica catalogue, DC110 (side and rear outlines). Axes
// as in flank-body.js. The closed hands are not given missing attributes.
import {TAU,marble,trim,lintel,CARVE} from './stone.js'
import {foot} from './sculpture.js'
import {solid,line,torso} from './central-saints.js'
import {tilt,bead,ridge,portrait,step,stance,reach,wrap,chest,sash,mail} from './flank-body.js'

const {cos,sin}=Math
const fold=0xd6c8b8,white=0xeee6de
const sides=[-1,1]

// Back of a gathered mantle. Its free edge wraps from the forearm
// to the inner fold on the back. End both faces at the same hem.
function drop(b,s,high,low,x=.124,z=.022,off=.015){
  const w=[7,15,32][b.level],h=[5,14,27][b.level],rows=[]
  for(let j=0;j<=h;j++){
    const t=j/h,r=[]
    for(let i=0;i<=w;i++){
      const u=i/w
      const f=.16-2.087*u+.173*Math.sin(4*t+.41)*u
      const p=4.35*TAU*u+.97*sin(3.8*t+.414)-1.57*t
      const pleat=(.0095*cos(p)+.0033*cos(2.16*p))*(.49+.51*sin(Math.PI*t))
      const rad=x-off*t+.02*(1-t)+pleat
      const xx=s*(rad*cos(f)+.011*sin(t*4+.39)+.017*(1-t)**2)
      const base=low+.053*(u-.24)**2+.017*cos(9*u+.265)-.006*sin(p)
      const anchor=high-.041*sin(2.51*u)-.035*u
      const y=base+(anchor-base)*t
      const zz=(.107+pleat+.018*sin(3.14*t))*sin(f)+z*(1-u)*.63-.006
      r.push([xx,y,zz])
    }
    rows.push(r)
  }
  const underside=rows.map(row=>row.map(([a,c,d])=>[.914*a,c+.001,.921*d]))
  b.skin(rows,marble,CARVE,false)
  b.skin(underside.slice().reverse(),fold,CARVE,false)
  for(const j of [0,h])b.skin([rows[j],underside[j]],lintel,CARVE,false)
  for(const i of [0,w]){
    const edge=rows.map(r=>r[i])
    b.skin([edge,underside.map(r=>r[i])],trim,CARVE,false)
    if(b.level)line(b,edge,edge.map(()=>.0049),trim)
  }
}

function stud(b,x,y,z,r){
  bead(b,x,y,z,r,r,r*.57,white)
  if(b.level===2)bead(b,x,y,z+r*.52,r*.62,r*.63,r*.329,lintel)
}

function collar(b,h){
  for(let i=0;i<3;i++){
    const path=Array.from({length:15},(_,j)=>{
      const a=Math.PI*j/14
      return [.116*cos(a),h-.014*i-.023*sin(a),.024+.065*sin(a)]
    })
    line(b,path,path.map(()=>.0094),i===1?marble:trim)
  }
}

function biagio(b){
  stance(b,-1)
  chest(b)
  wrap(b,{lo:.023,hi:.632,run:-.181,lean:.006,reach:.029,straight:.914,width:.123})
  wrap(b,{lo:.378,hi:.778,run:.317,lean:-.028,phase:1.04,slope:.046,width:.133,straight:.82})
  drop(b,-1,.792,.316,.125,-.011,.022)
  collar(b,.813)
  reach(b,-1,[-.148,.592,.043],[-.103,.653,.124],true,1)
  reach(b,1,[.14,.599,.042],[-.024,.618,.131],true,1)
  // A flared, bound shaft in both hands. The catalogue is tentative
  // about its identification. The photograph shows no flame.
  b.at(-.06,.619,.136,-.057,t=>tilt(t,0,.038,.448,q=>{
    q.shaft(0,0,0,[[-.198,.014],[-.187,.019],[.051,.018],[.1,.031],
      [.118,.034],[.127,.029],[.13,.018],[.13,0]],9,fold,0,CARVE)
    for(const y of [.05,.082,.105])q.pin(0,y,0,.009,.033,.033,trim,9,CARVE)
  }))
  for(const s of sides)ridge(b,[[s*.059,.81,.052],[s*.045,.766,.094],[0,.712,.124]],.0031,lintel)
  b.box(0,.7,.124,.008,.063,.011,white,CARVE)
  b.box(0,.711,.125,.038,.008,.012,white,CARVE)
  portrait(b,-.007,.254,-.093,-.072,true,'wave')
}

function deLaSalle(b){
  step(b,1,.067,-.057,.052,-.007)
  step(b,-1,-.052,.069,-.054,.105)
  chest(b,marble,1.1)
  wrap(b,{lo:.031,hi:.786,width:.143,run:.036,slope:-.03,straight:1,front:.017,reach:.036,bias:-.62})
  for(const s of sides){
    drop(b,s,.785,.09,.132,-.052,.043)
    reach(b,s,[s*.15,.612,.018],[s*.091,.567,.132],true,2)
    b.box(.019*s,.805,.087,.033,.046,.015,white,CARVE)
  }
  // Closed volume. The projecting covers are separated by a page block.
  b.at(.039,.552,.154,-.231,t=>tilt(t,0,.281,-.123,v=>{
    v.box(0,0,0,.173,.04,.118,marble,CARVE)
    for(const s of sides)v.box(0,.023*s,0,.187,.008,.123,fold,CARVE)
    v.box(.091,0,0,.011,.051,.122,lintel,CARVE)
    if(v.level)for(let i=-1;i<2;i++)v.box(0,i*.009,.059,.165,.002,.002,fold,CARVE)
  }))
  portrait(b,-.006,-.055,-.262,.018,false,'long')
}

function alessandro(b){
  step(b,-1,-.052,-.041,-.052,.034,true)
  step(b,1,.034,.055,.047,.113,true,.016)
  mail(b)
  collar(b,.799)
  for(const s of sides){
    reach(b,s,[s*.178,.637,.015],[s*.152,.538,.132],true,1)
    drop(b,s,.635,.294,.139,-.051,.03)
  }
  wrap(b,{lo:.363,hi:.531,front:.035,reach:.045,run:.042,width:.137,straight:.963,phase:.64})
  const belt=[]
  for(let i=0;i<=16;i++){
    const a=Math.PI*i/16
    belt.push([.132*cos(a),.561-.039*sin(a),.014+.101*sin(a)])
  }
  line(b,belt,belt.map(()=>.008),trim)
  for(const [x,y,z] of belt)bead(b,x,y-.016,z,.008,.011,.007,fold)
  b.rod([-.139,.453,.17],[-.172,.589,.163],.014,fold,7,.016,CARVE)
  b.rod([.16,.53,.16],[.2,.314,.131],.022,lintel,6,.027,CARVE)
  portrait(b,-.004,-.039,-.239,.009,false,'crop')
}

function feliceWest(b){
  step(b,1,.046,-.06,.057,.012)
  step(b,-1,-.059,.052,-.048,.114)
  torso(b,'waist')
  wrap(b,{lo:.258,hi:.54,run:1.302,lean:.006,slope:.029,reach:.048,bias:-.346,front:.041})
  drop(b,1,.783,.031,.121,-.057,.021)
  drop(b,-1,.618,.195,.131,-.014)
  reach(b,-1,[-.145,.659,.054],[.026,.772,.101])
  reach(b,1,[.131,.609,.089],[-.066,.642,.145])
  sash(b,1,.473,.791,.026,.098)
  portrait(b,-.015,.309,-.072,.121,false,'wave')
}

function feliciano(b){
  stance(b,-1)
  chest(b)
  wrap(b,{lo:.348,hi:.788,run:.476,lean:-.009,slope:-.034,front:.024,reach:.026,straight:.48})
  drop(b,1,.778,.086,.122,-.051,.044)
  collar(b,.817)
  stud(b,-.109,.784,.069,.021)
  reach(b,-1,[-.16,.615,-.008],[-.141,.495,.039])
  reach(b,1,[.168,.632,.042],[.222,.727,.133],true)
  b.rod([.231,.704,.133],[.239,.824,.132],.015,trim,9,.017,CARVE)
  for(const y of [.716,.796])b.pin(.236,y,.132,.009,.018,.018,fold,9,CARVE)
  portrait(b,.007,.388,-.079,-.008,false,'crop')
}

function laurelWreath(b){
  step(b,-1,-.055,-.036,-.061,.029)
  b.box(.066,.067,.05,.13,.134,.194,fold,CARVE)
  b.box(.065,.138,.05,.133,.013,.194,marble,CARVE)
  // The lifted knee, square step and open wreath are visible in profile.
  b.at(0,.143,0,0,t=>{
    if(b.level===2)foot(t,1,.065,.022,false,false)
    else t.rod([.065,.024,-.006],[.077,.017,.108],.027,marble,6,.031,CARVE)
    const bent=[[.065,.029,.022],[.068,.064,.031],[.081,.111,.065],
    [.094,.167,.139],[.097,.207,.188],[.092,.23,.196],
    [.083,.258,.157],[.071,.286,.107],[.059,.325,.043],[.056,.347,.011]]
    t.sweep(bent,[.022,.024,.037,.034,.034,.038,.047,.056,.066,.061],marble,CARVE,[6,9,20][b.level],2)
  })
  torso(b,'laurel')
  wrap(b,{lo:.363,hi:.548,run:-.92,slope:.03,lean:-.036,front:.018,bias:.67,reach:.061,phase:.39})
  drop(b,1,.563,.236,.123,-.041,.024)
  reach(b,-1,[-.156,.586,-.028],[-.147,.471,.032],true)
  reach(b,1,[.181,.604,.043],[.155,.634,.154],true)
  const n=[14,24,48][b.level]
  const at=(a,r,x=.14)=>[x+.027*cos(a),.704+r*sin(a),.172+r*cos(a)]
  const hoop=Array.from({length:n+1},(_,i)=>at(i*TAU/n,.062))
  line(b,hoop,hoop.map(()=>.011),fold)
  if(b.level)for(let i=0;i<18;i++){
    const a=TAU*i/18
    for(const s of sides)line(b,[at(a,.061),at(a+.141,.07,.14+s*.007),at(a+.337,.078,.14+s*.012)],
      [.003,.006,.0016],trim)
  }
  portrait(b,-.003,.535,-.071,-.11,true,'crop')
}

function simeone(b){
  step(b,-1,-.058,.036,-.062,.117)
  step(b,1,.066,-.055,.031,-.013)
  solid(b,[[.002,.054,.047,-.088,-.091],[.118,.054,.049,-.089,-.088],
    [.241,.044,.042,-.083,-.063],[.401,.042,.036,-.086,-.04]],fold,
    (p,i,a)=>{p[0]+=.007*sin(a*6+.21*i)})
  torso(b,'sage')
  wrap(b,{lo:.217,hi:.608,lean:-.065,slope:-.037,run:.812,front:.064,bias:-.5,reach:.052,phase:.61})
  drop(b,-1,.728,.149,.116,-.011,.034)
  sash(b,-1,.48,.572,.024,.023)
  reach(b,-1,[-.169,.646,.069],[-.019,.722,.101])
  reach(b,1,[.159,.604,-.004],[.166,.501,.081],true)
  b.at(.161,.459,.085,-.242,t=>{
    t.rod([-.024,.008,.005],[.047,.018,-.008],.017,trim,9,.017,CARVE)
    t.band([[-.019,.01],[-.029,-.026],[-.032,-.055],[-.016,-.079]],.021,.009,.054,marble,CARVE)
  })
  portrait(b,-.005,-.354,-.263,.078,true,'wave')
}

function mario(b){
  // The crest is included in the measured total height.
  b.at(0,0,0,0,v=>{
    stance(v,-1,true)
    chest(v)
    wrap(v,{lo:.096,hi:.731,lean:-.066,slope:-.132,run:.707,
      reach:.041,bias:-.51,front:.095,phase:.64})
    sash(v,-1,.424,.795,.04,-.04)
    stud(v,-.103,.781,.069,.023)
    reach(v,-1,[-.159,.592,.017],[-.126,.496,.092])
    reach(v,1,[.14,.61,.023],[.077,.558,.115])
    portrait(v,-.004,.063,-.039,.012,true,'crop')
    v.shaft(0,0,0,[[.923,.058],[.941,.086],[.951,.084],[.959,.067],
      [.993,.056],[1.016,.025],[1.021,.025]],12,marble,0,CARVE)
    v.at(0,1.02,0,0,t=>{
      // Swept plume with a notched trailing edge.
      line(t,[[0,0,0],[0,.049,.033],[0,.111,.019],[0,.138,-.02],
        [0,.14,-.067],[0,.116,-.126],[0,.083,-.143]],
        [.014,.022,.036,.048,.047,.033,.009])
      if(t.level)for(let i=0;i<5;i++)ridge(t,[[0,.047,-.012],[.03,.125-i*.004,.031-i*.031],
        [.023,.168-i*.007,.011-i*.035]],.009)
    })
  },.915,.857,.934)
}
function youngMartyr(b){
  step(b,-1,-.068,-.049,-.058,.012)
  step(b,1,.034,.052,.068,.112)
  torso(b,'youth')
  wrap(b,{lo:.211,hi:.55,slope:.045,run:-1.095,front:.097,reach:.041,phase:.8,bias:.516})
  sash(b,1,.501,.542,.021,.014)
  drop(b,1,.697,.119,.124,-.027,.031)
  reach(b,-1,[-.161,.623,.022],[-.192,.475,.05],true)
  reach(b,1,[.174,.656,.027],[.171,.829,.051],true)
  portrait(b,.006,.224,-.117,-.107,false,'wave')
}
function feliceNorth(b){
  step(b,-1,-.048,.027,-.068,.132)
  step(b,1,.045,-.055,.043,-.018)
  torso(b,'waist')
  wrap(b,{lo:.303,hi:.537,slope:.047,lean:-.071,run:-.63,bias:-.468,front:.087,reach:.064})
  drop(b,-1,.805,.185,.123,-.042,.051)
  sash(b,-1,.454,.764,.027,.038)
  reach(b,-1,[-.13,.595,.007],[-.124,.476,.064],true)
  reach(b,1,[.149,.628,.027],[.276,.55,.118])
  portrait(b,-.004,.342,.219,-.068,false,'crop')
}

export const summitFigures={
  13:biagio,14:deLaSalle,15:alessandro,16:feliceWest,
  87:feliciano,88:laurelWreath,89:simeone,90:mario,94:youngMartyr,114:feliceNorth
}
