import {flankFigure} from './flank-figures.js'
import {centralSaint} from './central-saints.js'
import {folds} from './screen-relief.js'
import {carve} from './sculpture.js'
import {madonnina} from './madonnina.js'
import {TAU,marble,trim,lintel,dark,CAND,METAL,GOLD} from './stone.js'

// Each pose is expressed in fractions of the carved figure height. Arms
// use separate elbow and wrist landmarks. All figures stand on their own feet.
const poses={
  // G52 faces west while gesturing with his right hand. G53 presses
  // the right hand to the chest, gathering the mantle with his left.
  forward:[[-.154,.615,.039],[-.117,.674,.12],[.141,.58,-.005],[.171,.437,.066]],
  dorimedonte:[[-.154,.566,.023],[-.112,.554,.159],[.128,.583,-.033],[.157,.451,.021]],
  waist:[[-.106,.608,.073],[.063,.564,.14],[.155,.603,.043],[.047,.685,.116]],
  borea:[[-.151,.604,.029],[-.151,.698,.153],[.165,.612,.016],[.093,.511,.178]],
  cyprian:[[-.148,.587,.051],[-.073,.707,.152],[.158,.617,.056],[.103,.515,.183]],
  chin:[[-.156,.577,.044],[-.069,.5,.14],[.157,.673,.084],[.086,.811,.087]],
  wreath:[[-.118,.639,.082],[.05,.628,.16],[.181,.655,.048],[.15,.726,.172]],
  bouquet:[[-.179,.602,.018],[-.109,.556,.166],[.136,.601,.092],[-.043,.607,.116]],
  sprig:[[-.123,.713,.126],[.067,.829,.167],[.183,.805,.07],[.126,.966,.152]],
  wave:[[-.156,.657,.074],[-.061,.765,.125],[.212,.832,.064],[.165,.978,.123]],
  carryL:[[-.183,.886,.048],[-.106,.987,.088],[.163,.592,.041],[.092,.484,.113]],
  carryR:[[-.165,.654,.072],[-.036,.599,.137],[.194,.894,.062],[.091,.989,.064]],
  carryFold:[[-.156,.625,.04],[.004,.725,.129],[.166,.643,.06],[.024,.546,.152]],
  folded:[[-.151,.636,.052],[-.014,.566,.117],[.14,.597,.044],[.029,.551,.121]],
  hand:[[-.172,.577,.05],[-.071,.71,.147],[.139,.61,.03],[.13,.461,.088]],
  watch:[[-.139,.588,.041],[-.092,.587,.131],[.139,.583,-.027],[.137,.482,.014]],
  lowCloak:[[-.108,.649,-.035],[-.018,.631,.012],[.119,.565,-.036],[.102,.467,.006]],
  lowShawl:[[-.102,.569,.017],[-.087,.444,.087],[.115,.539,-.018],[.103,.514,.062]],
  lowRobe:[[-.113,.612,-.023],[-.123,.571,.043],[.096,.597,-.027],[.099,.511,.073]],
  mantle:[[-.136,.605,.065],[-.069,.67,.121],[.152,.598,.061],[.112,.568,.124]],
  robe:[[-.165,.596,.019],[-.072,.54,.088],[.125,.585,.003],[.134,.442,.044]],
  scepter:[[-.189,.7,.055],[-.166,.858,.152],[.138,.58,.029],[.098,.456,.066]],
  armed:[[-.204,.632,.007],[-.09,.563,.074],[.188,.61,.061],[.116,.56,.093]],
  signal:[[-.223,.829,.014],[-.129,.998,.078],[.15,.628,.015],[.084,.512,.062]],
  open:[[-.174,.66,.023],[-.288,.737,.133],[.155,.61,.025],[.29,.544,.096]],
  book:[[-.161,.595,.018],[-.02,.646,.116],[.15,.585,.05],[.075,.641,.197]],
  teaching:[[-.182,.651,.021],[-.211,.774,.137],[.186,.607,.048],[.095,.535,.086]],
  blessing:[[-.167,.638,.001],[-.138,.476,.058],[.192,.67,.005],[.207,.773,.116]],
  draped:[[-.166,.674,.078],[-.095,.53,.136],[.083,.643,.103],[-.048,.558,.127]],
  offered:[[-.153,.635,.064],[-.154,.478,.123],[.147,.618,.04],[.219,.556,.113]],
  guard:[[-.166,.636,-.02],[-.127,.566,.012],[.189,.644,.038],[.113,.588,.071]],
  salute:[[-.214,.779,.071],[-.126,.91,.117],[.164,.627,.048],[.081,.574,.093]]
}
function drapery(b,data,n,folds,color,surface){
  const rings=[]
  for(const [y,width,depth,drift,phase,lift=0] of data){
    const row=[]
    for(let j=0;j<n;j++){
      const a=TAU*j/n,h=Math.sin(a*folds+phase),f=1+.104*h+.036*Math.sin(3*a+phase)
      row.push([drift+width*f*Math.cos(a),y+lift*Math.cos(a+.28),depth*f*Math.sin(a)])
    }
    rings.push(row)
  }
  b.skin(rings,color,surface)
}
function head(b,n,col,surface,type){
  const helmet=type==='warrior'||type==='soldier'
  b.shaft(.009,0,.006,[[.82,.034],[.868,.031],[.88,.071, col,.065],[.924,.077,col,.068],
    [.97,.061],[.998,.029],[1,0]],n,col,0,surface)
  if(!b.level)return
  b.shaft(.004,0,.046,[[.855,.018],[.881,.043,col,.039],[.932,.058,col,.046],[.964,.049],[.972,0]],7,col,0,surface)
  b.rod([0,.929,.086],[0,.899,.108],.009,col,5,.008,surface)
  b.rod([-.029,.929,.09],[.027,.929,.092],.007,col,4,.007,surface)
  if(helmet)b.shaft(.007,0,0,[[.939,.086],[.955,.093],[.978,.079],[1.016,.019],[1.05,0]],7,col,0,surface)
}
// The gallery figures are visible from the opposite parapet just
// beyond the close tier. Keep the same ankle, cloak, neck and hand
// positions at that distance. The far hand is behind the cloth in FZ2.
function lowerOutline(b,pose,col,surface){
  const tunic=pose==='lowCloak',short=pose==='lowShawl'
  const taper=(rows,n)=>b.skin(rows.map(([y,w,d,x=0,z=0])=>
    Array.from({length:n},(_,i)=>[x+w*Math.cos(TAU*i/n),y,z+d*Math.sin(TAU*i/n)])),col,surface)
  const start=b.p.length
  const body=tunic?[
    [.33,.092,.055,0,-.03],[.34,.107,.07,0,-.028],
    [.532,.093,.07,0,-.027],[.611,.123,.091,.004,-.041],
    [.722,.139,.087,.004,-.048],[.804,.12,.077,0,-.051],
    [.858,.071,.055,.005,-.05],[.878,.036,.036,.005,-.045],
    [.902,.045,.061,.003,-.034],[.991,.059,.075,.004,-.041],
    [1.015,.054,.069,.007,-.044],[1.062,.027,.026,.016,-.072],[1.118,.01,.01,.015,-.036]
  ]:short?[
    [.036,.067,.06,.004,.007],[.173,.081,.062,.005,-.006],[.307,.087,.084,0,.012],
    [.399,.097,.084,0,.011],[.454,.12,.092,-.006,.006],
    [.561,.136,.095,-.006,0],[.694,.135,.083,-.006,-.004],
    [.764,.114,.077,-.005,-.009],[.803,.04,.044,0,.005],
    [.827,.046,.059,0,.013],[.914,.065,.078,0,.004],[.953,.045,.058,0,0],[.96,.001,.001]
  ]:[
    [.038,.08,.057,0,-.006],[.093,.085,.067,.004,.001],
    [.239,.092,.073,.003,.025],[.365,.093,.072,0,.021],
    [.526,.098,.073,-.006,.007],[.628,.103,.067,-.011,-.008],
    [.726,.127,.066,-.013,-.035],[.779,.08,.057,-.014,-.04],
    [.805,.046,.057,-.008,-.044],[.831,.051,.067,-.006,-.021],
    [.895,.065,.068,-.005,-.019],[.93,.041,.052,-.005,-.014],[.94,.001,.001,-.005,-.01]
  ]
  taper(body,8)
  if(tunic)taper([[.023,.091,.034,.015,-.082],[.277,.101,.036,.016,-.084],
    [.55,.113,.03,.011,-.083],[.75,.108,.04,.017,-.084]],6)
  for(const s of [-1,1]){
    const x=s<0?tunic?-.019:short?-.025:-.044:tunic?.054:short?.036:.038
    const z=tunic?(s>0?-.027:-.073):short?.016:s>0?-.034:-.023
    const leg=[[0,.031,.063,x,z+.026],[.022,.03,.061,x,z+.024],[.066,.026,.029,x,z]]
    if(tunic)leg.push([.135,.033,.037,x,z-.016],[.258,.034,.037,x,z-.008],[.386,.043,.046,x,z])
    taper(leg,5)
    const [elbow,wrist]=poses[pose].slice(s>0?2:0)
    const tip=short?s>0?[.079,.463,.059]:[-.069,.384,.087]:
      tunic?wrist.map((c,i)=>c+(c-elbow[i])*.48):
      s>0?[.076,.508,.083]:[-.111,.622,.049]
    b.rod([s*.09,tunic?.778:.714,tunic?-.05:-.032],elbow,.041,col,5,.034,surface)
    b.rod(elbow,wrist,.032,col,5,.023,surface)
    b.rod(wrist,tip,.019,col,5,.014,surface)
    if(s>0&&!tunic&&!short)b.rod(wrist,[.116,.522,.098],.014,col,5,.011,surface)
  }
  folds(b,pose,start,b.p.length)
}

function saint(b,type,pose){
  if(type==='spire')return flankFigure(b,pose)
  if(type==='mary'&&b.level)return madonnina(b)
  if(pose==='forward'||pose==='dorimedonte'||pose==='waist')return centralSaint(b,pose,poses[pose])
  if(b.level===2)return carve(b,type,pose,poses[pose])
  const gold=type==='mary',long=type==='robe'||type==='angel'||type==='reader'
  const surface=gold?GOLD:CAND,col=gold?0xf9bb37:marble,highlight=gold?0xffce54:trim
  const n=5,args=poses[pose]
  if(b.level===0){
    b.shaft(0,0,0,[[0,.057],[.68,.129],[.818,.118],[.91,.056],[1,0]],4,col)
    return
  }
  if(pose==='lowRobe'||pose==='lowCloak'||pose==='lowShawl')return lowerOutline(b,pose,col,surface)
  const gown=long?.032:type==='soldier'?.393:.415
  for(const sign of [-1,1]){
    const p=sign>0?.061:.033
    const x=.075*sign
    b.rod([x,.034,p-.045],[x-.013,.023,p+.067],.035,lintel,5,.03,surface)
    if(long)continue
    const knee=[.063*sign,.27,p],ankle=[x,.041,p-.052]
    b.rod(ankle,knee,.029,col,6,.052,surface)
    b.rod(knee,[.062*sign,.525,.009],.052,col,6,.083,surface)
  }
  const sway=long?-.038:-.023
  drapery(b,[[gown,.14,.1,sway,.9,.026],[(gown+.5)*.5,.126,.103,.004,.41,-.023],
    [.475,.116,.097,.016,.1,.043],[.533,.091,.075,.022,.81,-.027],
    [.582,.093,.077,.017,1.31,.012],[.691,.119,.091,.004,2.46,-.046],
    [.769,.147,.106,-.01,2.86,.008],[.814,.122,.071,-.008,3.33,.027],[.84,.044,.04,0,4.61]],8,3,col,surface)
  head(b,n,col,surface,type)
  for(let j=0;j<2;j++){
    const shoulder=[j?.121:-.124,.779,.019],elbow=args[j*2],wrist=args[j*2+1]
    const hand=wrist.map((c,i)=>c+.286*(c-elbow[i]))
    b.rod(shoulder,elbow,.051,col,n,.035,surface)
    b.rod(elbow,wrist,.04,col,n,.021,surface)
    b.rod(wrist,hand,.028,highlight,5,.018,surface)
  }
  if(type==='reader')b.box(.024,.633,.175,.19,.121,.034,lintel,CAND)
  if(type==='angel')for(const side of [-1,1]){
    const path=[[.053,.716],[.128,.971],[.285,1.161],[.319,1.168],[.305,.934],[.25,.76],[.119,.66]]
    const short=['wreath','bouquet','sprig','wave'].includes(pose)
    b.polygon(path.map(([x,y])=>short?[x*side*.587,.222+y*.679]:[x*side,y]),-.103,.052,trim,CAND)
  }
  if(type==='banner'||type==='warrior'){
    b.rod([-.154,.031,.067],[-.161,1.173,.134],.012,dark,5,.009,METAL)
    if(type==='banner')for(let j=0;j<3;j++)b.box(-.015,1.132-j*.045,.137,.309,.032,.014,dark,METAL)
  }

}
export function figure(b,x,y,z,h,a,type='robe',pose='robe'){
  b.repeat('雕像 '+type+' '+pose,x,y,z,a,v=>saint(v,type,pose),h,h,h)
}
