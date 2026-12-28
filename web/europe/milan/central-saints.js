// Veneranda Fabbrica, G108–G110. The observed gestures and lower hems
// remain distinct in all three tiers. There is no replacement attribute
// in the raised hand of G108. Dimensions away from the photos are inferred.
import {TAU,marble,trim,lintel,CARVE} from './stone.js'
import {head,foot,hand} from './sculpture.js'

const {sin,cos,abs,PI}=Math
const fold=0xd6c8b6
export function solid(b,rows,c=marble,detail){
  const n=[6,12,40][b.level]
  b.skin(rows.map(([y,w,d,x=0,z=0],i)=>Array.from({length:n},(_,j)=>{
    const a=TAU*j/n,p=[x+cos(a)*w,y,z+sin(a)*d]
    if(detail)detail(p,i,a)
    return p
  })),c,CARVE)
}
export function line(b,pts,rad,col=marble){
  b.sweep(pts,rad,col,CARVE,[4,6,9][b.level],b.level===2?2:1)
}
export function limb(b,s,front){
  const x=front?s*.042:s*.068,z=front?.057:-.054
  if(b.level===2)foot(b,s,x,z,false,true)
  else b.rod([x,.022,z-.037],[x,.019,z+.076],.027,marble,6,.031,CARVE)
  const kx=s*.044,kz=front?.081:.007
  solid(b,[[.009,.022,.027,x,z],[.085,.022,.027,x,z],[.147,.035,.039,x*.94,z-.009],
    [.182,.041,.045,kx,z+.001],[.227,.035,.039,kx,kz-.011],[.253,.036,.037,kx,kz],
    [.277,.04,.042,kx,kz+.003],[.378,.061,.069,kx,kz*.48],[.486,.059,.079,s*.051,.012]])
  if(b.level===2){
    for(let j=0;j<5;j++){
      const a=x+s*(j-2)*.011,t=z+.083-.003*j
      line(b,[[a,.024,t-.023],[a,.017,t],[a,.013,t+.015]],
        [.007,.007,.003],trim)
    }
  }
}
function mantle(b,pose){
  const walking=pose==='forward',senator=pose==='dorimedonte'
  const n=[12,32,88][b.level],m=[7,22,59][b.level]
  const rows=[]
  for(let i=0;i<=m;i++){
    const v=i/m,row=[]
    for(let j=0;j<n;j++){
      const a=j*TAU/n,x=cos(a),z=sin(a)
      const front=Math.max(0,z),side=Math.max(0,-x)
      const leading=front*Math.exp(-(((x+.392)*2.463)**2))
      const hem=walking?.039+.091*front+.051*side+.227*leading:
        senator?.026+.051*front+.048*leading+.026*x*front:.022+.031*(1+x)+.034*leading
      const waist=walking?.558-.082*x:senator?.571-.018*x:.56-.014*x
      const y=hem+(waist-hem)*v
      const axial=walking?a+.318*v:senator?a-.411*v:a+.932*v
      const rib=sin(11*axial+1.92*front*x+.77*sin(3*axial-.93*v))
      const thin=.0032*sin(19*axial-.719*v)+.0022*sin(23*a-1.45*v)
      const belt=Math.max(0,(v-.658)/.342)
      const twist=senator?22.77*v-8.24*x:walking?15*v+5.47*x:15.9*v-7.625*x
      const wrap=sin(twist)-.178*cos(twist*2.)
      const fall=(.0058*rib+front*.0137*wrap+.344*thin)*(.7+.41*sin(PI*v))
      const thick=fall*(1-belt)+thin*(1-.7*belt)
      const r=.112+.014*sin(v*PI)+.003*v+thick
      const t=.097+.009*v+.009*sin(v*PI)+thick
      const knee=(walking?.048:.026)*(1-v)-leading*(walking?.092:.044)*Math.max(0,1-2.04*v)
      row.push([x*r-.009*(1-v),y-.01*front*sin(v*PI)+.008*sin(4*a-3*v),z*t+.016+front*knee])
    }
    rows.push(row)
  }
  b.skin(rows,marble,CARVE)
  // The nested gathers are a single folded sheet over the hips. Its
  // upper and lower edges return into the main garment.
  if(b.level){
    const sheet=[],N=b.level===2?57:22,L=b.level===2?36:13
    for(let j=0;j<=L;j++){
      const v=j/L,row=[]
      for(let i=0;i<=N;i++){
        const a=(i/N*1.3-.15)*PI,x=cos(a),z=sin(a)
        const p=Math.max(0,z),q=sin(PI*v)**.624
        const h=walking?.567-.077*x:senator?.591-.019*x:.581-.003*x
        const r=walking?.096+.019*p:senator?.087+.013*p:.042+.034*p
        const t=TAU*(v*(senator?2.71:2.19)+.077*cos(2.38*a)+.071*sin(a-.28))
        const pleat=.0126*(.863*sin(t)+.207*cos(t*2.))
        const amp=(.045+pleat)*q
        row.push([(.088+amp)*x,h-v*r-.026*z-.019*p*q*cos(a),.017+(.083+amp)*z+.01*p])
      }
      sheet.push(row)
    }
    b.skin(sheet,trim,CARVE,false)
  }
  // Long fall at the right shoulder of G108, tied to the waist below.
  if(walking){
    solid(b,[[.15,.023,.041,-.102,-.06],[.218,.045,.071,-.104,-.053],
      [.391,.05,.118,-.117,-.027],[.517,.05,.102,-.119,-.016],
      [.632,.048,.11,-.127,-.018],[.756,.046,.091,-.102,-.014],
      [.808,.043,.072,-.086,-.008],[.833,.028,.042,-.072,.002],[.836,.002,.003,-.071]],
      fold,(p,i,a)=>{p[0]+=.01*cos(3*a+.59*i);p[1]+=.017*cos(2*a-i*.23)})
    if(b.level)for(let i=0;i<3;i++)line(b,[[-.072-.012*i,.827,.019],
      [-.09-.014*i,.792,.061],[-.095-.012*i,.718,.095],[-.112-.011*i,.627,.089],
      [-.12-.015*i,.589,.119],[-.135-.008*i,.394,.064],[-.114-.008*i,.224,.009]],
      [.004,.012,.011,.01,.009,.013,.003],i===1?trim:marble)
  }else{
    const h=senator?.423:.225
    solid(b,[[h,.004,.007,.135,.047],[h+.029,.025,.039,.142,.054],
      [.472,.046,.064,.125,.044],[.544,.034,.058,.113,.092],[.559,.021,.03,.105,.097]],
      lintel,(p,i,a)=>{p[0]+=.011*sin(6*a+.58*i);p[1]+=.011*cos(3*a+i)})
  }
}
export function torso(b,pose){
  const left=pose==='waist'
  const off=left?-.021:pose==='dorimedonte'?.009:.001
  solid(b,[[.415,.09,.061,.007],[.499,.107,.072,.003,.005],
    [.55,.092,.07,.003,.008],[.59,.087,.069,.001,.012],[.64,.09,.069,.002,.004],
    [.676,.099,.07,.001,.002],[.721,.114,.077,off*.571,0],[.758,.12,.075,off*.611,-.002],
    [.787,.127,.069,off*.741,-.004],[.809,.095,.057,off,-.005],
    [.833,.04,.044,off,-.007],[.862,.028,.031,off]],marble,(p,i,a)=>{
      const x=p[0],y=p[1],front=Math.max(0,sin(a))
      const muscle=(.015*Math.exp(-(((abs(x)-.059)/.048)**2+((y-.722)/.037)**2))-
        .004*Math.exp(-((x/.015)**2))+.006*Math.exp(-(((y-.637)/.032)**2)))
      p[2]+=muscle*front
      p[1]-=.104*x*Math.max(0,(y-.527)*2.98)
    })
  if(b.level===2)for(const s of [-1,1])line(b,
    [[off,.786,.056],[off+s*.056,.794,.051],[off+s*.114,.779,.026]],
    [.002,.005,.002],trim)
  return off
}
export function hair(b,angle,x){
  b.at(x,0,0,angle,t=>{
    for(let i=0;i<11;i++){
      const a=i*PI/10+.03,l=.115+.046*sin(a)+.018*sin(i*2.2)
      const point=(v,r,k)=>[(r+.005*sin(v*9+k))*cos(a),.952-v*l,-r*sin(a)-v*.029]
      line(t,[point(0,.048,0),point(.24,.058,1),point(.46,.055,2),point(.68,.049,3),
        point(.88,.063,4),point(1,.057,5)],[.005,.013,.013,.009,.011,.002],i%3?marble:lintel)
    }
  })
}
export function centralSaint(b,pose,joints){
  const walk=pose==='forward',belt=pose==='dorimedonte'
  const angle=walk?-.617:belt?.461:-.603
  // A square cap with a slightly broader lower course under the feet.
  b.box(0,-.058,.009,.314,.117,.352,lintel,CARVE)
  b.box(0,-.102,.009,.337,.028,.363,marble,CARVE)
  for(const s of [-1,1])limb(b,s,walk?s>0:s<0)
  mantle(b,pose)
  const off=torso(b,pose)
  for(const s of [-1,1]){
    const [elbow,wrist]=joints.slice(s<0?0:2)
    const shoulder=[s*.113+off,.766,-.002]
    const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t)
    const mid=mix(elbow,wrist,.278)
    mid[2]+=.006
    line(b,[[s*.079+off,.785,-.003],shoulder,mix(shoulder,elbow,.31),
      mix(shoulder,elbow,.74),elbow,mid,mix(elbow,wrist,.67),wrist],
      [.021,.046,.045,.031,.028,.031,.023,.018])
    if(b.level===2)hand(b,wrist,elbow,s,false,belt||walk&&s<0)
    else b.rod(wrist,mix(wrist,elbow,-.311),.021,trim,6,.015,CARVE)
  }
  if(b.level===2){
    b.at(off,0,0,0,t=>head(t,false,false,angle))
    hair(b,angle,off)
  }else solid(b,[[.796,.039,.033,off,-.017],[.867,.035,.042,off],
    [.907,.053,.066,off+.011*sin(angle),.011],[.968,.055,.05,off],[.997,.012,.017,off]],trim)
}
