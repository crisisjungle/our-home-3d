// St Luke's altar stands under the free Gothic baldachin on the north side.
// From the nave its open, cusped south arch frames the panel and the painted
// net vault. St John the Baptist's exposed carved wings stand opposite.
import { PI,tex,frame } from '../domes/stonework.js'
import { relief } from '../domes/carved-relief.js'
import { signs,archPoint,archivolt,mix,iron,stone,pale } from './masonry.js'
import { centrePier } from './plan.js'
import { traced,bronze,gold,bright,ebony } from './carving.js'
import { tableAt } from './retables.js'

const archStone=0x8b8171,high=0xbbaf97,dark=0x635a4b,oak=0x65412b
const canopyX=27.27,canopyZ=-centrePier
const span=1.437,inner=1.231,spring=3.41,rise=2.047

function finial(b,x,z,y,h,r,material=archStone){
  b.lathe(x,z,[[y,r],[y+h*.19,r*.939],[y+h*.239,r*1.319],[y+h*.282,r*.887],
    [y+h*.464,r*.873],[y+h*.492,r*1.148],[y+h*.583,r*.7],[y+h*.892,r*.117]],material,6)
  b.bead(x,y+h*.846,z,r*.59,material,6,r*.823)
  b.box(x,y+h*.932,z,.07,h*.166,.061,material)
  b.box(x,y+h*.915,z,.07,h*.046,r*1.776,material)
}

function bay(b){
  const at=(t,d=0,m=.12)=>{
    const [a,h]=archPoint(t,inner+m,rise+m,.681)
    return [-d,spring+h,a]
  }
  for(const [m,t,d,shade]of [[.005,.083,.278,dark],[.073,.046,.286,high],
    [.119,.104,.271,archStone],[.228,.073,.325,high],[.306,.037,.322,archStone]]){
    archivolt(b,.029,spring,0,inner+m,rise+m,t,d,shade,.681)
  }
  b.grid(24,1,(s,t)=>{
    const [x,y,z]=at(s,.089,.231)
    return [x,mix(y,5.738,t),z]
  },archStone)
  // Open trefoils beneath the molded arch, on the same curve as its intrados.
  const count=20
  for(let j=0;j<count;j++){
    const p0=at(j/count,.254,0),p1=at((j+1)/count,.254,0)
    const at0=t=>{
      const a=mix(j/count,(j+1)/count,t)
      const [x,y,z]=at(a,.245,0)
      const r=.053*(1+Math.cos(t*2*PI))
      return [x,y-r*.624,z-r*Math.sign(z)*.791]
    }
    b.rail(6,at0,.039,archStone,.046,[1,0,0])
    const [x,y,z]=at0(0)
    b.bead(x,y,z,.044,high,6,.066)
    if(j%2)b.bead(x-.013,y+.281,z*1.183,.076,archStone,6,.098)
  }
  b.box(0,5.764,0,.341,.147,span*2+.12,dark)
  b.box(-.044,5.837,0,.367,.068,span*2+.21,archStone)
  b.box(-.019,5.887,0,.389,.044,span*2+.29,high)
  b.wall(-.199,5.718,0,span*2,.129,'canopyFrieze')
  for(let i=0;i<7;i++){
    const z=mix(-span,span,(i+.5)/7)
    b.ring(-.157,6.043,z,.211,.153,.046,.087,archStone,10)
    b.beam([-.186,5.89,z-.134],[-.186,6.174,z+.146],.052,high,.066,[1,0,0])
  }
  b.box(-.066,6.234,0,.382,.085,span*2+.392,archStone)
  b.box(-.077,6.279,0,.42,.032,span*2+.418,high)
  b.box(-.231,2.957,0,.029,.028,span*2,iron)
  finial(b,-.276,0,5.624,1.096,.102)
}

function shelter(b){
  for(const s of signs)for(const t of signs){
    const x=s*span,z=t*span
    b.lathe(x,z,[[0,.317],[.363,.316],[.451,.291],[.51,.255],[.578,.231],[3.411,.214],
      [3.636,.228],[3.674,.256],[5.684,.238],[5.755,.271],[6.221,.179]],archStone,8)
    for(const j of signs)for(const c of signs){
      b.cylinder(x+.127*c,z+.129*j,.514,5.612,.072,high,6,.062)
    }
    finial(b,x,z,6.14,.957,.149)
    b.bead(x+s*.142,5.131,z+t*.174,.092,high,7,.128)
    b.cylinder(x+s*.142,z+t*.17,4.546,5.076,.103,high,7,.067)
    b.cylinder(x+s*.142,z+t*.17,4.472,4.551,.156,dark,7)
    b.frame(x,z,Math.atan2(t,s)+PI,()=>finial(b,-.286,0,5.264,.573,.087))
  }
  for(let i=0;i<4;i++){
    const a=i*PI*.5
    b.frame(-span*Math.cos(a),-span*Math.sin(a),a,()=>bay(b))
  }
  const vault=(x,z)=>{
    const a=Math.abs(x),c=Math.abs(z)
    return [x,5.752-.364*(a*a+c*c)-.154*a*c,z]
  }
  b.grid(18,18,(u,v)=>vault((v-.5)*2.82,(u-.5)*2.82),tex('canopyVault',0xffffff,null,1.21))
  // Ribs are laid on the same surface as the church's published vault image.
  const link=(p,q,w=.036)=>{
    b.rail(10,t=>{
      const a=vault(mix(p[0],q[0],t),mix(p[1],q[1],t))
      a[1]-=.024
      return a
    },w,gold,.046)
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2
    const p=[.762*Math.cos(a),.762*Math.sin(a)]
    link([0,0],p,.043)
    for(const k of signs)link(p,[1.314*(Math.cos(a)+k*Math.sin(a)),1.314*(Math.sin(a)-k*Math.cos(a))])
    const [,h]=vault(...p)
    b.cylinder(p[0],p[1],h-.082,h+.041,.122,bronze,9)
  }
}

function altarpiece(b){
  const s=.00564
  const body=traced(b,'luke',460,842,0,.123,0,s,oak)
  body.section([[359,32,429],[621,17,450],[632,15,455],[639,87,372],[710,97,346],[827,72,365]],.164)
  b.wall(-.102,1.396,0,2.299,1.462,'lukePanel')
  for(const q of signs){
    b.box(-.117,2.122,q*1.157,.069,1.521,.041,bright)
    b.box(-.121,2.124,q*.523,.04,1.506,.038,gold)
  }
  for(const h of [1.381,2.864])b.box(-.126,h,0,.081,.046,2.36,gold)
  // The narrow crucifix group is a separate carved tier above the gold panel.
  const upper=traced(b,'lukeUpper',400,650,-.052,2.867,0,.003641,oak)
  upper.section([[184,153,247],[239,137,263],[288,116,284],[320,42,352],
    [391,31,371],[569,17,382],[638,13,386]],.089)
  upper.statue([[322,119,130],[333,119,149],[351,151,192],[366,163,218],
    [391,171,213],[428,179,213],[448,174,219],[461,175,217],[490,177,208],[526,184,198]],.081,.043,oak)
  upper.statue([[334,247,255],[350,232,248],[368,209,238],[387,201,222]],.054,.036,oak)
  upper.statue([[407,61,78],[429,52,85],[451,43,87],[469,37,89],[561,34,93],[594,28,92]],.081,.038,oak)
  upper.statue([[391,314,326],[418,299,346],[456,294,356],[508,302,359],[591,298,367]],.081,.038,oak)
  upper.statue([[52,188,201],[80,174,214],[113,159,225],[162,152,226],[236,154,225]],.056,.043,bronze)
  for(const q of signs){
    for(const [z,h]of [[1.048,.913],[.641,1.673],[.298,1.527]]){
      b.cylinder(-.121,z*q,2.88,2.88+h,.024,gold,7)
      finial(b,-.121,z*q,2.878+h,.288,.038,gold)
    }
    for(let j=0;j<6;j++){
      const u=q*(.732+.046*(j%2))
      b.ring(-.033,2.981+j*.163,u,.151,.131,.022,.027,bright,8)
    }
  }
  tableAt(b,body,[53,363,693,836],.632)
  for(const q of signs)for(const z of [.369,.709]){
    b.cylinder(-.547,q*z,.938,1.61,.021,bronze,7)
    b.cylinder(-.547,q*z,1.583,1.926,.019,pale,7)
  }
}

export function canopy(b){
  b.frame(canopyX,canopyZ,0,()=>{
    // The parish plan fixes the four piers. The west cornice projects
    // to row 408 of Uoaei1's upright photograph at a height of 5.88 m.
    // Scale the stonework only. The painted panels keep their own ratios.
    const cover=Object.create(b)
    cover.surface=function(points,m,uv,shade){
      return b.surface.call(this,points.map(([x,y,z])=>[x,.934*y,z]),m,uv,shade)
    }
    shelter(cover)
    b.frame(.959,0,0,()=>altarpiece(b))
    for(const y of [.111,.935])b.box(-1.474,y,0,.038,.046,2.861,iron)
    for(let j=0;j<11;j++){
      const z=(j-5)*.241
      b.box(-1.483,.566,z,.021,.873,.018,iron)
      b.ring(-1.485,.717,z,.124,.173,.014,.022,bronze,9)
      b.bead(-1.472,1.061,z,.025,bronze,6,.049)
    }
  })
}

function triptych(b){
  const s=.00509
  const body=traced(b,'john',500,1027,0,.028,.007,s,oak)
  const {pos,section,statue,engaged}=body
  section([[16,239,244],[51,174,306],[56,165,314],[81,174,302],[106,179,299],
    [214,181,302],[223,159,327],[271,175,305],[287,148,337],[322,125,355],
    [344,120,370],[351,103,388],[386,117,366],[405,122,365],
    [642,129,373],[676,87,403],[696,110,384],[764,104,392],[796,82,427],[994,87,413]],.554)
  for(const [u,y0,y1,r]of [[151,422,651,6],[342,423,651,6],[195,111,217,5],[290,111,219,5]]){
    engaged(u,y0,y1,r,.049,oak)
  }
  for(const s of signs){
    const x=s===-1?113:360
    statue([[224,x-4,x+7],[237,x-9,x+8],[248,x-15,x+15],[274,x-11,x+14],
      [289,x-12,x+9],[315,x-11,x+13]],.066,.072,oak)
  }
  const inset=traced(b,'triptych',500,344,-.063,pos(0,667)[1],0,.004331,oak)
  inset.section([[23,115,389],[319,111,402],[338,119,400]],.143)
  inset.section([[43,23,52],[71,19,115],[97,18,135],[325,9,145],[335,17,143]],.105,.071)
  inset.section([[40,423,465],[57,392,470],[95,363,474],[321,355,484],[332,367,477]],.104,.071)
  // The centre is independently photographed straight on. Preserve the
  // shallow relief of the two foreground figures and the cloud of angels.
  const carving=traced(b,'baptism',338,514,-.147,pos(0,649)[1],0,.002271,0x774426)
  carving.section([[3,128,208],[18,85,247],[46,51,292],[81,24,314],
    [119,9,327],[201,7,331],[513,4,334]],.098)
  carving.statue([[18,142,193],[39,113,233],[61,57,263],[89,24,289],
    [149,35,311],[179,24,285],[193,67,213]],.034,.004,oak)
  carving.statue([[277,104,121],[298,103,135],[307,90,174],[318,83,197],
    [337,64,173],[356,62,120],[387,42,155],[406,39,172],[456,39,151],[497,7,129],[510,61,125]],.041,.016,oak)
  carving.statue([[321,195,211],[337,175,218],[359,176,207],[379,155,247],
    [419,153,238],[450,156,232],[482,165,218],[512,169,209]],.041,.019,oak)
  b.wall(-.125,pos(0,764)[1],.006,.785,.488,'cradle')
  const top=traced(b,'baptistPediment',278,340,-.051,pos(0,218)[1],0,.003043,oak)
  top.section([[4,129,144],[56,25,257],[64,5,268],[139,16,257],[179,18,258],[335,26,251]],.092)
  top.statue([[198,118,140],[206,72,200],[223,66,197],[232,117,154],[248,111,141],[275,125,138]],.027,.038,oak)
  for(const [v,l]of [[99,178],[222,158],[270,148],[353,107],[395,114],[656,54],[773,91]]){
    body.band(l,490-l,v,7,.202,oak)
  }
  tableAt(b,body,[52,452,794,1024],.832)
}
export function baptist(b){
  b.frame(28.991,5.447,0,()=>triptych(b))
}
