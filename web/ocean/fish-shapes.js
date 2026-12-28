import * as T from 'three'
import {turn,form,sample} from './fish-form.js'

const {sin,cos,abs,sqrt,pow}=Math
const {lerp,clamp}=T.MathUtils

// +X points to the mouth. One model unit is one snout-to-tail length.
// The colour plates and proportions are authored from observation, not scans.
// eye = [x,y,r,iris], tail = [half spread, depth of fork, dye],
// median fins = [front insertion, rear insertion, height, rake], beat in Hz.
export const species={
  sergeant:{
    name:'五带豆娘鱼',length:.173,beat:2.27,stroke:.112,
    sections:[[-.30,.046,-.05,.016],[-.22,.073,-.08,.031],[-.09,.139,-.146,.055],[.08,.184,-.178,.079],[.215,.178,-.17,.077],[.337,.147,-.123,.056],[.444,.06,-.072,.027],[.489,-.009,-.042,.014],[.5,-.025,-.025,0]],
    eye:[.393,.026,.032,0xcbb444],tail:[.147,.116,0xa7dbe0],dorsal:[.24,-.25,.056,.07],anal:[.014,-.221,.069,.099],fin:0xa1cdd4,arm:0xe3f5ed
  },
  clown:{
    name:'双带海葵鱼',length:.131,beat:2.54,stroke:.133,
    sections:[[-.314,.061,-.057,.024],[-.222,.079,-.089,.044],[-.11,.152,-.142,.068],[.073,.196,-.181,.092],[.167,.193,-.189,.096],[.304,.166,-.15,.078],[.407,.123,-.103,.061],[.475,.049,-.052,.028],[.5,-.007,-.012,.002]],
    eye:[.393,.028,.030,0x87562c],tail:[.127,-.035,0xffc319],dorsal:[.229,-.235,.052,.056],anal:[.024,-.218,.062,.058],fin:0xffb10b,arm:0xffaa0e
  },
  butterfly:{
    name:'细纹蝴蝶鱼',length:.251,beat:1.84,stroke:.094,
    sections:[[-.327,.062,-.059,.021],[-.241,.145,-.169,.033],[-.153,.193,-.223,.045],[.037,.245,-.248,.065],[.161,.266,-.22,.068],[.258,.249,-.176,.06],[.33,.193,-.138,.045],[.415,.048,-.081,.022],[.472,.012,-.039,.013],[.5,-.012,-.023,.006]],
    eye:[.346,.052,.022,0x474940],tail:[.116,-.009,0xffdb0d],dorsal:[.324,-.29,.047,.075],anal:[.015,-.28,.048,.085],fin:0xffdb17,arm:0xc5dddf
  },
  parrot:{
    name:'黑鹦嘴鱼',length:.344,beat:1.57,stroke:.065,
    sections:[[-.286,.073,-.081,.029],[-.228,.084,-.087,.053],[-.09,.144,-.131,.079],[.095,.158,-.164,.098],[.28,.136,-.157,.082],[.411,.085,-.135,.069],[.473,.036,-.103,.049],[.494,-.006,-.074,.024],[.5,-.038,-.044,.013]],
    eye:[.30,.036,.019,0x8ccc58],tail:[.178,.077,0x0b3942],dorsal:[.23,-.241,.046,.045],anal:[.028,-.215,.041,.069],fin:0x19425b,arm:0x174451
  },
  sohal:{
    name:'红海刺尾鱼',length:.335,beat:1.61,stroke:.096,
    sections:[[-.257,.049,-.049,.016],[-.178,.069,-.079,.026],[-.075,.119,-.135,.044],[.082,.164,-.164,.065],[.239,.158,-.164,.066],[.356,.132,-.132,.055],[.461,.033,-.087,.026],[.498,-.048,-.065,.007]],
    eye:[.346,.066,.02,0x697380],tail:[.164,.153,0x101c2a],dorsal:[.27,-.183,.032,.05],anal:[.088,-.164,.04,.063],fin:0x132439,arm:0xffaa0e
  },
  puffer:{
    name:'纹腹叉鼻鲀',length:.301,beat:2.1,stroke:.036,
    sections:[[-.288,.029,-.028,.019],[-.21,.042,-.054,.031],[-.119,.065,-.087,.051],[-.025,.101,-.137,.082],[.158,.137,-.176,.13],[.287,.142,-.164,.122],[.378,.097,-.12,.084],[.469,.046,-.082,.048],[.493,.027,-.053,.034],[.5,-.01,-.021,.018]],
    eye:[.304,.06,.045,0xc89659],tail:[.073,-.013,0x8b8474],dorsal:[-.047,-.141,.087,.035],anal:[-.058,-.135,.058,.035],fin:0xb89753,arm:0xd2b96a
  },
  chromis:{
    name:'蓝绿光鳃鱼',length:.092,beat:3.04,stroke:.137,
    sections:[[-.296,.031,-.032,.018],[-.204,.067,-.055,.033],[-.052,.133,-.128,.059],[.134,.153,-.149,.068],[.278,.126,-.11,.056],[.438,.054,-.043,.03],[.5,.015,.009,.003]],
    eye:[.373,.047,.032,0xa0f1c7],tail:[.147,.151,0x8cdde0],dorsal:[.21,-.207,.033,.066],anal:[.036,-.211,.055,.068],fin:0x84d8c1,arm:0xd0f3d1
  },
  anthias:{
    name:'海金鱼',length:.123,beat:2.85,stroke:.122,
    sections:[[-.27,.039,-.039,.02],[-.176,.047,-.064,.032],[-.036,.117,-.107,.059],[.12,.146,-.145,.081],[.285,.131,-.124,.062],[.421,.043,-.046,.03],[.50,.011,.003,.005]],
    eye:[.355,.033,.026,0xf4a143],tail:[.157,.131,0xff594c],dorsal:[.241,-.183,.051,.067],anal:[.007,-.184,.047,.065],fin:0xf96150,arm:0xff8954
  },
  sardine:{
    name:'沙丁鱼',length:.148,beat:3.35,stroke:.114,
    sections:[[-.291,.021,-.021,.015],[-.151,.052,-.044,.031],[.094,.084,-.076,.049],[.269,.074,-.072,.041],[.403,.045,-.043,.028],[.5,.005,-.003,.006]],
    eye:[.381,.01,.023,0xe0e6d5],tail:[.098,.123,0x8cb1be],dorsal:[.062,-.068,.061,.057],anal:[-.137,-.222,.024,.048],fin:0x7b9fae,arm:0xb2c6cb
  },
  queen:{
    name:'女王神仙鱼',length:.337,beat:1.37,stroke:.096,
    sections:[[-.295,.069,-.074,.032],[-.24,.105,-.115,.043],[-.136,.181,-.188,.061],[.021,.207,-.219,.069],[.147,.214,-.211,.078],[.264,.176,-.161,.073],[.396,.092,-.109,.046],[.45,.022,-.074,.026],[.50,-.026,-.041,.009]],
    eye:[.341,.044,.023,0xfacf4e],tail:[.113,-.039,0xffdb0d],dorsal:[.232,-.25,.061,.083],anal:[.058,-.204,.047,.074],fin:0x3053a6,arm:0xffde20
  },
  blue:{
    name:'蓝光鳃鱼',length:.102,beat:2.53,stroke:.113,
    sections:[[-.268,.031,-.036,.017],[-.184,.07,-.068,.032],[-.02,.12,-.117,.052],[.14,.137,-.139,.069],[.28,.112,-.099,.051],[.42,.052,-.042,.029],[.5,.013,.008,.003]],
    eye:[.371,.038,.028,0x717bb6],tail:[.152,.169,0x758acf],dorsal:[.216,-.22,.036,.04],anal:[.028,-.21,.042,.063],fin:0x143ba8,arm:0x597ccf
  },
  blacksmith:{
    name:'黑匠豆娘鱼',length:.207,beat:1.95,stroke:.105,
    sections:[[-.30,.041,-.039,.017],[-.196,.073,-.064,.035],[-.025,.129,-.121,.065],[.128,.146,-.145,.071],[.297,.124,-.113,.058],[.427,.064,-.039,.033],[.5,.011,.005,.004]],
    eye:[.364,.04,.032,0xc9c6a5],tail:[.142,.091,0x365176],dorsal:[.232,-.201,.045,.048],anal:[-.036,-.21,.043,.063],fin:0x36516a,arm:0xa4adb0
  },
  rockfish:{
    name:'蓝岩鱼',length:.315,beat:1.51,stroke:.087,
    sections:[[-.317,.059,-.062,.024],[-.203,.088,-.083,.047],[-.084,.122,-.119,.069],[.132,.157,-.152,.09],[.29,.121,-.134,.078],[.417,.058,-.067,.054],[.494,.015,-.033,.031],[.50,.008,-.02,.015]],
    eye:[.343,.047,.041,0xa2a288],tail:[.118,.028,0x49555b],dorsal:[.243,-.237,.079,.028],anal:[-.064,-.209,.063,.068],fin:0x3e505b,arm:0x898977
  },
  squirrel:{
    name:'金鳞鱼',length:.194,beat:2.13,stroke:.094,
    sections:[[-.295,.032,-.036,.017],[-.203,.055,-.065,.035],[-.069,.115,-.098,.054],[.13,.155,-.149,.077],[.284,.122,-.136,.073],[.44,.058,-.068,.041],[.5,.004,-.009,.008]],
    eye:[.377,.026,.052,0x91daeb],tail:[.141,.144,0xd8c9b8],dorsal:[.232,-.236,.076,.045],anal:[-.045,-.215,.065,.062],fin:0xd53931,arm:0xf7c5af
  }
}

function breadth(rows,x,y){
  const [,a,b,d]=sample(rows,x)
  return d*sqrt(Math.max(0,1-((2*y-a-b)/Math.max(.001,a-b))**2))
}

function head(g,s,side){
  const [x,y,r,iris]=s.eye,z=breadth(s.sections,x,y),large=s===species.puffer
  // Four nested cups share a visual axis. The domed black lens sits above
  // the iris while the scleral ring is partly sunk into the cheek.
  const ball=(dx,dy,dz,w,h,d,color,n)=>g.ellipsoid(
    x+r*dx,y+r*dy,side*(z+r*dz),r*w,r*h,r*d,color,5,n)
  ball(0,0,-.095,1.26,1.22,.39,0x192421,18)
  ball(0,0,.078,1.04,1.01,.36,iris,22)
  ball(.095,.005,.24,.76,.78,.35,0x070d14,22)
  ball(.35,.30,.552,.136,.081,.077,0xdff6fa,10)
  ball(-.21,-.4,.521,.064,.061,.045,0x668695,8)
  const nx=x+(large?.119:r*1.68),ny=y*.61,nz=breadth(s.sections,nx,ny)
  g.ellipsoid(nx,ny,nz*side,.0045,.004,.003,0x302720,5,8)
  const low=s.sections.at(-1),ly=(low[1]+low[2])*.5
  const beak=s===species.parrot,bill=s===species.butterfly,w=beak?.072:bill?.029:large?.043:.047
  const crease=[],upper=[],lower=[]
  for(let i=0;i<=11;i++){
    const a=i/11,x=.5-w*a*a,y=ly+.006*a*a-.003*sin(a*Math.PI),z=side*(.001+breadth(s.sections,x,y)*a**.18)
    const v=(beak?.012:bill?.004:large?.009:.005)*(1-.74*a)
    crease.push([x+.001,y,z,v*.61])
    upper.push([x-.001,y+v*1.18,z,v])
    lower.push([x-.003,y-v*1.4,z,v])
  }
  g.rod(upper,beak?0xacc7c0:large?0x9d8871:0xc29b7a)
  g.rod(lower,beak?0x599691:0xead2b4)
  g.rod(crease,0x311e1c)
}

function caudal(g,s,fine){
  const [base,top,bottom,width]=s.sections[0]
  const [spread,fork,dye]=s.tail
  g.patch(fine?9:2,fine?36:6,(u,v)=>{
    const k=v*2-1,a=abs(k),long=s===species.sohal
    const edge=-.5+(fork>0?fork*pow(1-a,long?.47:1.15):-fork*a*a)
    const x=lerp(base+.026,edge,u)
    const y=lerp(k*(k>0?top:-bottom)*.97,k*spread,u)*(1-.045*sin(u*Math.PI))
    const z=width*.26*u*sin(k*Math.PI)*sin(u*3)
    return [x,y,z,dye,2,u,v,k]
  })
}

function median(g,s,sign,fine){
  const [start,end,h,sweep]=sign===1?s.dorsal:s.anal
  const spine=s===species.rockfish||s===species.squirrel
  g.patch(fine?72:10,fine?5:1,(u,v)=>{
    const site=lerp(start,end,u),[,top,bottom]=sample(s.sections,site)
    const base=sign===1?top:bottom
    const rise=Math.min(1,u*10)*Math.min(1,(1-u)*7)
    const edge=spine?1-.33*abs(sin(14*Math.PI*u)):1-.035*abs(sin(24*Math.PI*u))
    const spike=(sign>0&&s===species.anthias)?Math.exp(-(((u-.125)*95)**2))*.13:0
    const trailing=s===species.queen?Math.exp(-(((u-.89)*11)**2)):0
    const x=site-v*(sweep*(.37+u*.78)*Math.min(1,(1-u)*9)+.17*trailing+.7*spike)
    const y=base*(.945+.043*v)+sign*v*(h*rise*edge*(.86+.26*sin(u*10))+spike+trailing*.026)
    return [x,y,0,s.fin,1,u,v,sign]
  },sign>0)
}

function paired(g,s,side,fine){
  const large=s===species.puffer,parrot=s===species.parrot,sohal=s===species.sohal
  const ox=large?.141:sohal?.174:s===species.butterfly?.184:.181
  const oy=large?-.005:s===species.sardine?-.012:-.026
  const reach=large?.109:parrot?.219:sohal?.163:s===species.sardine?.122:.157
  const extent=large?.069:parrot?.066:s===species.sardine?.035:.07
  g.patch(fine?9:2,fine?17:4,(u,v)=>{
    const k=2*v-1,scallop=1-.062*abs(sin(v*13*Math.PI)),tip=reach*(.65+.35*sqrt(1-k*k))*scallop
    const y0=oy+k*extent*.21,z0=breadth(s.sections,ox,y0)
    const x=ox-tip*u
    const y=lerp(y0,oy+extent*(k-.09)+u*reach*(sohal?.68:parrot?-.34:-.13),u)
    const z=side*(z0*.93+u*(.077-.024*k*k)+.014*sin(u*Math.PI))
    return [x,y,z,s.arm,3,u,v,side]
  },side===1)
  if(large||!fine)return
  g.patch(12,6,(u,v)=>{
    const [,,bottom]=sample(s.sections,.139)
    const x=.139-u*(.085+.066*v),y=bottom+.024-u*(.036+.027*(1-v))
    const z=side*(.019+.047*u*sin(v*Math.PI*.75))
    return [x,y,z,s.fin,4,u,v,side]
  },side===1)
}

export function anatomy(s,fine){
  const g=form(),rows=s.sections
  // Cosine spacing spends most of the rings at the lips and peduncle.
  const count=fine?80:13
  const rings=Array.from({length:count+1},(_,i)=>sample(rows,lerp(rows[0][0],rows.at(-1)[0],.5-.5*cos(i*Math.PI/count))))
  g.patch(count,fine?40:8,(u,v)=>{
    const [x,a,b,d]=rings[Math.round(u*count)],q=sin(turn*v)
    const y=(a+b+(a-b)*q)*.5
    const gill=s===species.puffer?0:.043*Math.exp(-(((x-.208-.042*q*q)*80)**2))
    return [x,y,cos(turn*v)*d*(1-gill),0xffffff,0,u,v,q]
  })
  for(const side of [-1,1]){
    if(fine)head(g,s,side)
    else{
      const [x,y,r]=s.eye
      g.ellipsoid(x,y,side*breadth(rows,x,y),r,r,r*.62,0x0e1923,5,6)
    }
  }
  if(!fine)appendFins(g,s,false)
  return g.geometry(.11)
}

function appendFins(g,s,fine){
  for(const side of [-1,1]){
    median(g,s,side,fine);paired(g,s,side,fine)
  }
  caudal(g,s,fine)
}

export function membranes(s){
  const g=form()
  appendFins(g,s,true)
  return g.geometry(.11)
}
