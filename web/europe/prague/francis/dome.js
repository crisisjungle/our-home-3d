import {mix,TAU} from '../vitus/mesh.js'
import {xyz,shade,uv,patch,smooth} from './frame.js'

// The summit of the old IPR solid is a low polygonal cone. The draped
// 2023 surface and F43/F91 show a much fuller oval, an eight-bay
// lantern, a globe and the cross. Retain the old lookup triangles.
export function coverDome(meshes,id){
  let count=0
  for(const [name,entry] of Object.entries(meshes)){
    if(!(name==='roofs'||name==='surveyRelief'||name.startsWith('wall'))||!entry.owners?.includes(id))continue
    const {indices,position:p,owners}=entry
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==id)continue
      const top=Math.max(p[3*indices[3*i]+1],p[3*indices[3*i+1]+1],p[3*indices[3*i+2]+1])
      if(top<36.72)continue
      const changed=entry.superseded??=new Uint8Array(owners.length)
      changed[i]=1
      count++
    }
  }
  return count
}

const rad=Math.PI/180
// Peaks of the measured copper ribs in oval coordinates at y=36.50.
const ribs=[23.5,69.5,109.5,156.8,204.5,248.8,293.8,335.0]
const center=.233,axis=-14.897
const radial=(t,y,r,rx=7.105,rz=8.18)=>xyz(center+(rx+r)*Math.sin(t),y,axis+(rz+r)*Math.cos(t))
function frame(t,rx,rz){
  const c=Math.cos(t),s=Math.sin(t)
  const l=Math.hypot(c*rx,s*rz),a=c*rx/l,b=s*rz/l
  const x=center+s*rx,z=axis+c*rz
  return (u,y,d=0)=>xyz(x+a*u+b*d,y,z-b*u+a*d)
}

// Meridian sampled along the 2023 eaves, belly and upper rim. The third
// coordinate is the rib projection, measured separately from the fields.
const profile=[
  [35.467,1.034,.223],[35.552,1.037,.265],[35.69,1.022,.305],[35.81,1.022,.348],
  [35.947,1.011,.392],[36.4,1.004,.426],[37,.992,.435],[37.5,.986,.427],
  [38,.971,.419],[38.5,.956,.413],[39,.936,.409],[39.5,.916,.395],
  [40,.887,.379],[40.5,.85,.373],[41,.811,.363],[41.5,.769,.356],
  [42,.712,.341],[42.5,.651,.326],[43,.583,.305],[43.5,.505,.281],
  [44,.41,.218],[44.25,.349,.179],[44.44,.282,.157],[44.58,.238,.133],
]
const meridian=profile.reduce((a,[h,r],i)=>{
  a.push(!i?0:a[i-1]+Math.hypot(h-profile[i-1][0],7.73*(r-profile[i-1][1])))
  return a
},[])
const seamStops=[0,.037,.089,.13,.178,.28,.394,.516,.637,.751,.835,.872,.912,.957,1]
function cap(b,i,left,right){
  const leftArc=left*rad,rightArc=right*rad
  function profilePoint(s,j,extra=0){
    const t=mix(leftArc,rightArc,s)
    const [h,r,bump]=profile[j]
    const side=Math.min(s,1-s)
    const thick=.49*smooth((.145-side)*75)+.389*smooth((.103-side)*110)
       +.122*smooth((.06-side)*80)
    const amount=thick*bump
    const nr=7.222*r+extra+amount
    const dr=8.274*r+extra+amount
    const lift=smooth((h-37.)/8.)*(extra+amount*.55)
    return xyz(center+Math.sin(t)*nr,h+lift,axis+Math.cos(t)*dr)
  }
  // Two broad raised contours at each support, with the narrower and
  // flatter copper sheets in the intervening bay.
  const spans=[[0,.051,.49,.94],[.051,.10,.12,.81],[.10,.146,.067,.67],
    [.146,.857,0,1],[.857,.90,.67,.067],[.90,.949,.81,.12],[.949,1,.94,.49]]
  for(const [a,c,q,z] of spans){
    const field=a===.146
    const n=field?20:4
    const tint=.929+.039*Math.sin(5.376*i+.55)
    b.grid('details',n,profile.length-1,(s,t,k,j)=>profilePoint(mix(a,c,s),j),
      (s,t,p,k,j)=>uv(field?(i===6?'copper':'plainCopper'):'rib',field?(i%2?s:1-s):mix(q,z,s),1-meridian[j]/meridian.at(-1)),
      (s,t)=>shade(tint*(field?.954:.937)*(.966+.034*t),0,.168))
  }
  for(const [index,s] of seamStops.entries()){
    if(index===0)continue
    const heavy=index<=3||index>=seamStops.length-4
    const points=profile.map((_,j)=>profilePoint(s,j,.015))
    b.rail(heavy?'flashing':'seam',points,heavy?.027:.013,heavy?5:4,heavy?.99:.904)
  }
  for(const j of [1,3]){
    b.rail('seam',Array.from({length:29},(_,k)=>profilePoint(k/28,j,.016)),.027,5,.924)
  }
}

function band(b,key,at,lo,hi,row,n=64,tint=.95){
  b.grid(key,n,row.length-1,(s,t,i,j)=>at(mix(lo,hi,s),...row[j]),null,tint)
}
function support(b,t){
  const f=frame(t,7.116,8.228)
  // The raised Ionic piers project in two stages. Flat pads beneath
  // the paired shafts are also visible from the upper tower railing.
  for(const [k,y,h,w,z,shade] of [
    ['rose',26.58,29.211,.988,.649,.805],['coral',28.903,29.134,1.006,.695,.843],
    ['cream',29.132,29.249,1.055,.734,.982],['cream',29.242,33.947,1.041,.331,.884],
    ['rose',29.25,33.922,.819,.428,.934],['cream',33.698,34.014,1.132,.696,.978],
    ['coral',34.02,34.124,1.114,.744,.84],['cream',34.116,34.249,1.152,.833,.967],
    ['rose',34.25,34.831,1.14,.751,1.00],['coral',34.822,35.028,1.195,.792,.92],
    ['rose',35.02,35.133,1.253,.86,.93],['coral',35.12,35.204,1.287,.92,.756],
    ['rose',35.198,35.381,1.332,.975,.907],['cream',35.372,35.531,1.399,1.01,.962],
    ['seam',35.514,35.602,1.427,1.08,.79],['flashing',35.60,35.678,1.371,1.002,.87],
  ]){
    b.prism(k,f,-w,w,y,h,-.51,z,shade)
  }
  // Red cross and star above the pale pink shafts, visible on F107.
  b.prism('star',f,-.037,.037,33.68,33.932,.752,1.029,.93)
  b.prism('star',f,-.159,.159,33.778,33.839,.754,1.03,.97)
  for(let k=0;k<6;k++){
    const t=k*TAU/6
    b.face('star',f(.062*Math.sin(t-.53),33.548+.062*Math.cos(t-.53),1.039),
      f(.126*Math.sin(t),33.548+.126*Math.cos(t),1.042),
      f(.062*Math.sin(t+.53),33.548+.062*Math.cos(t+.53),1.039),f(0,33.548,1.036),.976)
  }
  for(const sign of [-1,1]){
    const x=sign*.518
    const [a,,c]=f(x,0,.574)
    b.lathe('cream',a,29.248,c,[[0,.419],[.116,.419],[.142,.368],
      [.179,.381],[.218,.36],[.242,.337],[.288,.333]],14,.965)
    b.grid('details',18,6,(s,v)=>{
      const angle=TAU*s
      const r=.339-.038*v+.012*Math.sin(Math.PI*v)
      return f(x+r*Math.sin(angle),mix(29.52,33.567,v),.574+r*Math.cos(angle))
    },(s,t)=>uv('pink',.488+.435*Math.sin(s*TAU),1-Math.abs(t*2-1)),
      s=>shade(.939+.044*Math.cos(s*TAU),0,.908))
    b.lathe('cream',a,33.508,c,[[0,.303],[.038,.348],[.086,.35],
      [.127,.33],[.154,.345],[.205,.386],[.237,.414],[.304,.39]],16,.958)
    b.prism('cream',f,x-.457,x+.457,33.786,33.998,.092,.993,.962)
    b.grid('details',4,3,(s,v)=>f(x+mix(-.443,.443,s),mix(33.60,34.02,v),1.009),
      patch('capital'),shade(1.07,0,.89))
    for(const side of [-1,1]){
      const points=Array.from({length:21},(_,j)=>{
        const a=TAU*1.52*j/20,r=.143-.123*j/20
        return f(x+side*(.29+r*Math.cos(a)),33.786+r*Math.sin(a),1.03)
      })
      b.rail('cream',points,.026,5,.802)
    }
  }
}

// The arched glass is recessed behind two stepped surrounds. Splayed
// returns close both jambs and the arch so windows read at grazing angles.
function light(b,angle,bottom,width,high,rise,lantern){
  const at=frame(angle,lantern?1.655:7.051,lantern?2.027:8.12)
  const field=lantern?'lanternWindow':'drumWindow'
  const arch=(s,v,r=0)=>mix(bottom-r,high+rise*(1-(s*2-1)**2)+r,v)
  const point=(s,v,r,depth)=>at((s*2-1)*(width+r),arch(s,v,r),depth)
  const offset=lantern?.024:.034
  b.grid('details',18,8,(s,v)=>point(s,v,0,offset),
    (s,v)=>uv(field,.03+.935*s,lantern?.951-.887*v:
      (v>.55?.098+.82*(1-v)/.45:.89-.58*v/.55)),shade(.81,.89,.184))
  const scale=lantern?.473:1.
  const profile=[[0,offset],[.004,.20],[.034,.244],[.071,.245],[.076,.205],[.163,.193],[.207,.226],[.229,.037]]
  for(const side of [0,1]){
    b.grid('cream',profile.length-1,2,(s,v,i)=>{
      const [r,d]=profile[i]
      return point(side,v,r*scale,d*scale)
    },null,.966)
    b.grid('cream',18,profile.length-1,(s,v,i,j)=>{
      const [r,d]=profile[j]
      return point(s,side,r*scale,d*scale)
    },null,.958)
  }
  const rows=lantern?3:6,cols=lantern?1:3
  for(let i=1;i<rows;i++){
    b.rail('iron',Array.from({length:11},(_,k)=>point(k/10,i/rows,0,offset+.013)),.017*scale,4,.96)
  }
  for(let j=1;j<cols;j++)b.line('iron',point(j/cols,0,0,offset+.013),point(j/cols,1,0,offset+.013),.022*scale,5,.95)
}

function lantern(b){
  const at=(a,y,d)=>radial(a,y,d,1.645,2.011)
  band(b,'rose',at,0,TAU,[[44.24,.221],[44.49,.211],[44.551,.118],[44.613,.153],
    [44.71,-.09],[47.11,-.09],[47.19,.024],[47.253,.062],
    [47.364,.057],[47.454,.221],[47.54,.296],[47.588,.323]],48)
  const cap=[[47.48,1.98,2.415],[47.558,2.014,2.448],[47.63,1.938,2.362],
    [47.813,1.857,2.302],[48.133,1.724,2.15],[48.487,1.549,1.887],
    [48.801,1.251,1.509],[49.075,.886,1.082],[49.284,.426,.548],[49.493,.177,.19]]
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    const f=frame(a+Math.PI/8,1.731,2.091)
    light(b,a,44.672,.367,46.622,.14,true)
    const [x,,z]=f(0,0,.063)
    b.lathe('rose',x,44.56,z,[[0,.199],[.099,.199],[.166,.165],[2.12,.133],[2.165,.152],
      [2.27,.177],[2.39,.222],[2.487,.222],[2.507,.18]],12,.961)
    b.grid('details',4,2,(s,t)=>f((s-.5)*.442,46.78+.302*t,.271),patch('leaf'),shade(1.05,0,.57))
    const point=(v,j)=>{
      const [h,rx,rz]=cap[j]
      const t=a+(v-.5)*TAU/8
      return xyz(center+rx*Math.sin(t),h,axis+rz*Math.cos(t))
    }
    b.grid('details',12,cap.length-1,(s,v,k,j)=>point(s,j),(s,t)=>uv('rib',s,1-t),shade(.931,0,.102))
    for(const s of [0,.333,.667])b.rail('seam',cap.map((p,j)=>point(s,j)),s===0?.027:.014,4,.96)
  }
}

function finial(b){
  const g=(a,h,d)=>xyz(center+a,h,axis+d)
  const [x,,z]=g(0,0,0)
  b.lathe('iron',x,49.39,z,[[0,.223],[.136,.278],[.211,.221],[.304,.137],[.479,.114],
    [.573,.144],[.628,.126],[.76,.064],[1.232,.075]],12,.932)
  for(let i=0;i<8;i++){
    const turn=i*TAU/8
    const path=Array.from({length:19},(_,j)=>{
      const a=j*TAU/15,r=.197*(1-j/22),d=.192+r*Math.sin(a)
      return g(Math.cos(turn)*d,49.798-.195*Math.cos(a)*r/.197,Math.sin(turn)*d)
    })
    b.rail('iron',path,.017,4,.905)
  }
  b.grid('details',20,12,(s,t)=>{
    const h=(t-.5)*Math.PI,r=.277*Math.cos(h)
    return g(r*Math.sin(s*TAU),50.73+.295*Math.sin(h),r*Math.cos(s*TAU))
  },(s,t)=>uv('ball',.48+.44*Math.sin(s*TAU),1-t),shade(1.216,0,.842))
  b.line('gold',g(0,50.97,0),g(0,51.25,0),.043,8,1.05)
  const metal=(a,h)=>g(a,h,0)
  // Seen above the gilded ball in F107. The lower crossbar is the
  // cross of the Knights of the Cross above their six-pointed star.
  b.line('iron',metal(0,50.942),metal(0,52.105),.029,8)
  for(const [y,w] of [[51.838,.303],[52.035,.147]]){
    b.line('iron',metal(-w,y),metal(w,y),.024,6)
    for(const end of [-w,w]){
      b.line('iron',metal(end,y-.048),metal(end,y+.047),.017,5)
    }
  }
  const outline=Array.from({length:13},(_,j)=>{
    const angle=TAU*j/12,r=j%2?.097:.172
    return metal(Math.sin(angle)*r,51.277+Math.cos(angle)*r)
  })
  b.rail('iron',outline,.014,4)
}

export function dome(b){
  // Join to the unchanged hips below the drum. The broad apron seals
  // the irregular 2009 ring even where its vertices recess under the
  // measured 2023 window sill.
  band(b,'flashing',radial,0,TAU,[[26.053,1.081],[26.25,.993],[27.526,.603],[27.763,.352]],96,.637)
  band(b,'rose',radial,0,TAU,[[27.46,.305],[28.672,.308],[29.05,.068],[29.205,.109],
    [29.346,.04],[29.479,-.145],[33.54,-.145],[33.64,.004],[33.726,.016],[33.877,.04],
    [34.095,.08],[34.342,.091],[34.692,.095],[34.879,.145],[35.168,.225],[35.403,.345],[35.519,.372]],96,.963)
  for(const [key,y,d,w] of [['cream',29.219,.221,.096],['coral',33.734,.112,.089],
    ['cream',33.977,.123,.147],['coral',34.962,.212,.106],['cream',35.271,.398,.205],
    ['seam',35.443,.433,.076]]){
    band(b,key,radial,0,TAU,[[y-w*.5,d-.184],[y-w*.26,d],[y+w*.332,d],[y+w*.5,d-.151]],96,.984)
  }
  for(let i=0;i<8;i++){
    const a=ribs[i],z=i===7?ribs[0]+360:ribs[i+1]
    cap(b,i,a,z)
    support(b,a*rad)
    light(b,(a+z)*.5*rad,29.464,1.144,33.211,.237,false)
  }
  lantern(b)
  finial(b)
}
