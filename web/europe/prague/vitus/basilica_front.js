// Painted west front and adjoining chapel of St John of Nepomuk.
// The two planes have different setbacks. Elevation coordinates below
// refer to W3 at 1920 × 1260. Each mark is back-projected into metres
// before adding the measured or profiled architectural relief.
import {frame,lerp,mix,TAU} from './mesh.js'
import control from './castle/west.json'

const base=frame([-663.90,-525],[-655.65,-502.75])
function plane([a,b,A,B,C,D,E,F,G,H,I]){
  return (x,y,d=0)=>{
    const w=G*x+H*y+I
    const u=(A*x+B*y+C)/w
    return base(u,(D*x+E*y+F)/w,a+b*u+d)
  }
}
const front=plane(control.front),chapel=plane(control.chapel)
const uv=(x,y)=>[(x-640)/992,(Math.min(y,1102)-361)/743]
const coordinates=(x,z)=>[(x+663.9)*base.dx+(z+525)*base.dz,(z+525)*base.dx-(x+663.9)*base.dz]
const apron={u:19.673,w:1.878,back:.949,step:.288,rise:.132,base:71.106}
export function basilicaStep(x,z){
  if(x< -662||x> -656||z< -509||z> -502)return null
  const [u,d]=coordinates(x,z),s=apron
  const v=d+.051*(u-s.u)
  const k=Math.ceil(5-(v-s.back)/s.step)
  if(k<1||k>5||Math.abs(u-s.u)>s.w-.048*k)return null
  return s.base+k*s.rise
}
export function basilicaBarrier(x,z){
  if(x< -667||x> -654||z< -526||z> -501)return false
  const [u,d]=coordinates(x,z)
  if(u>16.68&&u<23.73&&d>-.6&&d<1.885-.051*u)return true
  if(u>16.76&&u<22.05&&d>-.12&&d<1.37&&Math.abs(u-apron.u)>1.22)return true
  if(u<.35||u>16.92)return false
  const off=d+.061*u
  if(off<-.62)return false
  return off<(Math.abs(u-8.75)<1.509?1.248:1.12)
}

function face(b,f,vertices,d=0,s=1){
  const xyz=vertices.map(([x,y])=>f(x,y,d))
  b.face('gables',xyz[0],xyz[1],xyz[2],xyz[3],s,vertices.map(([x,y])=>uv(x,y)))
}
function patch(b,f,x,y,r,h,d=0,s=1) {
  if(r<=x||h<=y)return
  face(b,f,[[x,y],[r,y],[r,h],[x,h]],d,s)
}
function edge(b,k,f,l,r,d,e,shade=.89){
  b.face(k,f(...l,d),f(...r,d),f(...r,e),f(...l,e),shade)
}
function relief(b,f,x,y,r,h,d,key='redReturn',inside=-.017,s=1){
  patch(b,f,x,y,r,h,d,s)
  const v=[[x,y],[r,y],[r,h],[x,h]]
  for(let i=0;i<4;i++)edge(b,key,f,v[i],v[(i+1)%4],d,inside,i===2?.71:.94)
}

function windowBand(b,f,x,y,a,h,windows){
  let cursor=x
  for(const [l,top,r,sy]of windows){
    patch(b,f,cursor,y,l,h)
    cursor=r
    if(sy>top){
      const pos=(u,v)=>[mix(l,r,.5-.5*Math.cos(Math.PI*u)),mix(y,mix(sy,top,Math.sin(Math.PI*u)),v)]
      b.grid('gables',24,1,(u,v)=>f(...pos(u,v)),(u,v)=>uv(...pos(u,v)))
      b.grid('joints',24,1,(u,v)=>f(...pos(u,1),-.182*v),null,.57)
    }else patch(b,f,l,y,r,top)
    edge(b,'joints',f,[l,sy],[l,h],-.182,0,.68)
    edge(b,'joints',f,[r,sy],[r,h],-.182,0,.68)
    edge(b,'joints',f,[l,h],[r,h],-.182,0,.83)
    patch(b,f,l,top,r,h,-.181,.90)
    const sill=(u,s,d)=>f(mix(l-4,r+4,u),h+s,d)
    b.face('redReturn',sill(0,0,-.19),sill(0,0,.086),sill(1,0,.086),sill(1,0,-.19),.93)
    relief(b,f,l-4,h,r+4,h+3,.086)
  }
  patch(b,f,cursor,y,a,h)
}

function lowerWalls(b,f,x,r,end=1143,d=0){
  patch(b,f,x,1102,r,end,d)
  const count=Math.ceil((r-x)/55)
  for(let i=0;i<count;i++){
    const l=mix(x,r,i/count),a=mix(x,r,(i+1)/count)
    b.grid('westFoot',1,3,(u,v)=>f(mix(l,a,u),mix(end,1228,v),d+.024),
      (u,v)=>[.215+.303*(i%2?1-u:u),.06+.913*v],1.11)
    edge(b,'redReturn',f,[l,end],[a,end],d,d+.025)
  }
}

function doorSkin(b,f,quad,rect,d,shade=.94){
  const [l,y,r,t]=rect
  const uv=[[l,y],[r,y],[r,t],[l,t]].map(([x,h])=>[x/608,h/416])
  b.face('westDoors',...quad.map(([x,h])=>f(x,h,d)),shade,uv)
}
function basilicaDoor(b){
  const f=front
  patch(b,f,795,934,1211,1049)
  patch(b,f,795,1049,970,1102)
  patch(b,f,1039,1049,1211,1102)
  lowerWalls(b,f,795,970)
  lowerWalls(b,f,1039,1211)
  for(const x of [970,1039])edge(b,'joints',f,[x,1048],[x,1209],-.31,.146,.56)
  edge(b,'joints',f,[970,1049],[1039,1049],-.31,.146,.46)
  // W19 shows the left leaf open. Recess the dark doorway and use only
  // the visible right leaf. No part of the crowd is on the facade.
  b.face('shade',f(970,1048,-.305),f(1040,1048,-.305),f(1040,1227,-.305),f(970,1227,-.305),.37)
  doorSkin(b,f,[[970,1049],[1039,1049],[1039,1085],[970,1085]],[182,1,262,73],-.18,.84)
  doorSkin(b,f,[[1004,1085],[1039,1085],[1039,1208],[1004,1208]],[187,80,261,258],-.143,.81)
  // Portal inscription, scrolls and triangular cornice.
  for(const x of [952,1040]){
    relief(b,f,x,987,x+16,1102,.161,'joints')
    b.face('joints',f(x,1102,.161),f(x+16,1102,.161),f(x+16,1216,.161),f(x,1216,.161),.72)
    for(const a of [x,x+16])edge(b,'joints',f,[a,1102],[a,1216],.161,0,.67)
    relief(b,f,x-2,1038,x+19,1049,.19,'joints')
  }
  relief(b,f,968,994,1040,1048,.082,'joints')
  relief(b,f,949,980,1059,992,.251,'joints')
  const v=[[947,982],[1003,948],[1062,981]]
  face(b,f,v,.175)
  for(let i=0;i<2;i++){
    const a=v[i],c=v[i+1],x=[a[0],a[1]+5],y=[c[0],c[1]+5]
    face(b,f,[a,c,y,x],.274)
    edge(b,'joints',f,a,c,.271,0,.73)
    edge(b,'joints',f,x,y,.274,.173,.52)
  }
}

function lantern(b,x,z,base,large){
  const w=large?.721:1.132,h=large?1.529:1.874
  const n=8,offset=2.80
  const section=(i,y,r=1)=>[x+r*w*Math.cos(offset+i*TAU/n),base+y,z+r*w*Math.sin(offset+i*TAU/n)]
  b.lathe('green',x,base,z,[[-.295,1.11],[-.148,1.17],[-.024,1.067],[.038,1.083],[.082,.935]]
    .map(([a,r])=>[a,r*w]),8,.77,offset)
  for(let i=0;i<n;i++){
    const f=frame(section(i,0).filter((_,i)=>i!==1),section(i+1,0).filter((_,i)=>i!==1))
    const glow=large?'green':'patina'
    b.panel('shade',f,-.02,f.w+.02,base,base+h,-.09,.67)
    b.prism(glow,f,-.046,.066,base-.04,base+h,-.117,.074,.88)
    const arch=Array.from({length:11},(_,k)=>f((.5-.408*Math.cos(Math.PI*k/10))*f.w,
      base+h-.398+Math.sin(Math.PI*k/10)*f.w*.348,.035))
    b.rail(glow,arch,.042,5,.78)
    b.prism(glow,f,-.04,f.w+.04,base+h-.142,base+h+.055,-.12,.095,.99)
    if(!large)for(const p of [.287,.49,.713])b.line('patina',f(f.w*p,base,-.03),f(f.w*p,base+h-.24,-.03),.026,5,.85)
  }
  const profile=large?[[0,.92],[.089,1.18],[.179,1.21],[.237,1.33],[.294,1.34],[.355,1.08],
    [.49,.978],[.814,1.07],[1.04,1.068],[1.227,.965],[1.402,.774],[1.552,.391],
    [1.952,.108],[2.616,.075],[2.651,.181],[2.767,.304],[2.884,.239],[2.981,.055]]:
    [[0,1],[.089,1.117],[.184,1.25],[.261,1.30],[.33,1.07],[.601,.81],[.837,.79],
      [.915,.866],[.985,.52],[1.08,.304],[1.24,.048]]
  b.lathe('green',x,base+h,z,profile.map(([a,r])=>[a,r*w]),8,1.08,offset)
  const top=base+h+profile.at(-1)[0]
  const cap=(u,v)=>[x+u*.34,top+v,z+u*.94]
  b.line('brass',cap(0,-.03),cap(0,large?1.37:1.016),.019,6)
  if(large){
    for(const d of [-1,1]){
      b.line('brass',cap(-.278,.978+.224*d),cap(.278,.978-.224*d),.019,5)
      b.line('brass',cap(.17*d,.414),cap(0,.617),.016,5)
    }
  }else b.line('brass',cap(-.19,.786),cap(.19,.786),.021,5)
}

function sculpture(b,f,contour,depth,thickness){
  // Back and front skins share the measured outline but have different
  // relief. The back has no reflected photograph of the face.
  const ref=(u,k)=>{
    const [y,x,r]=contour[k]
    return [mix(x,r,u),y]
  }
  for(const side of [1,-1]){
    const mesh=side===1?'gables':'statue'
    b.grid(mesh,10,contour.length-1,(u,v,i,j)=>f(...ref(u,j),depth+
      side*thickness*Math.sqrt(Math.max(0,1-(2*u-1)**2))*Math.min(1,(contour[j][2]-contour[j][1])/21)),
      (u,v,p,i,j)=>uv(...ref(u,j)),side===1?1.17:.76)
  }
  for(const k of [0,contour.length-1]){
    const [y,l,r]=contour[k]
    edge(b,'statue',f,[l,y],[r,y],depth-thickness*.72,depth+thickness*.72)
  }
}

function upper(b){
  const f=front
  // Opening shaped by the arched top of the lattice window below S·G.
  windowBand(b,f,795,544,1211,690,[[975,609,1036,621]])
  patch(b,f,795,690,1211,717)
  for(const x of [845,1106]){
    relief(b,f,x,603,x+56,682,.039)
    face(b,f,[[x+9,615],[x+48,615],[x+28,642]],.101)
  }
  for(const x of [903,1066])relief(b,f,x,553,x+36,710,.114)
  for(const x of [795,1172])relief(b,f,x,546,x+39,708,.103)
  for(const [x,y,a,h,d]of [[763,535,1243,543,.478],[774,543,1233,551,.361],
    [782,551,1225,559,.281],[792,559,1216,566,.132],
    [777,715,1230,724,.457],[784,724,1222,733,.363],
    [792,733,1213,744,.24],[795,744,1211,751,.164]])relief(b,f,x,y,a,h,d)
  const a=[763,538],c=[1004,395],e=[1242,538]
  face(b,f,[a,c,e],.091)
  // Close the pitched face against the retained IPR nave roof.
  const rear=[[-662.4,84.62,-521.65],[-660.25,89.5,-516.85],[-658.25,84.62,-512.2]]
  for(const [j,p,q] of [[0,a,c],[1,c,e]]){
    const m=[p[0],p[1]+10],n=[q[0],q[1]+10]
    face(b,f,[p,q,n,m],.459)
    edge(b,'brick',f,p,q,.461,.088,.94)
    edge(b,'redReturn',f,m,n,.462,.086,.67)
    b.face('brick',f(...p,.09),f(...q,.09),rear[j+1],rear[j],.88)
    b.line('brick',f(...p,.451),f(...q,.451),.059,7,.93)
  }
  // Saint George and the dragon in the triangular tympanum.
  const vault=[[430,1002,1007],[445,980,1028],[461,955,1054],[486,943,1065],[508,943,1065],[528,943,1065]]
  sculpture(b,f,vault,.102,.107)
  for(const [x,y]of [[820,465],[921,401],[1083,400],[1187,462]]){
    const [u,h,z]=f(x,y,-.023)
    b.lathe('statue',u,h,z,[[-.985,.319],[-.684,.297],[-.591,.212],[-.385,.165],
      [-.316,.239],[-.277,.172],[-.218,.233],[-.132,.284],[0,.301],[.117,.27],[.238,.183],[.292,.057],[.31,0]],12,.84)
  }
  const left=[[597,814,819],[608,808,826],[617,806,826],[622,803,829],[633,796,833],[645,795,838],
    [655,802,831],[678,803,829],[691,802,832],[699,800,832]]
  const right=[[594,1183,1189],[604,1179,1193],[615,1177,1193],[620,1173,1201],[633,1167,1205],
    [642,1163,1200],[655,1173,1198],[676,1171,1197],[687,1172,1200],[696,1170,1201]]
  for(const [x,outline]of [[816,left],[1186,right]]){
    sculpture(b,f,outline,.353,.229)
    relief(b,f,x-17,697,x+17,716,.573,'statue')
    const u=x===816?809:1196
    b.line('brass',f(u,594,.37),f(u,614,.37),.015,6)
    b.line('brass',f(u-4,600,.37),f(u+4,600,.37),.016,5)
  }
  lantern(b,-658.211,-517.652,89.934,true)
}

function wings(b){
  const f=front
  for(const [x,r,w]of [[658,795,724],[1211,1346,1251]]){
    windowBand(b,f,x,800,r,909,[[w,864,w+38,864]])
    patch(b,f,x,909,r,1102)
    lowerWalls(b,f,x,r)
    relief(b,f,x,802,r,813,.132)
    relief(b,f,x,813,r,820,.084)
    relief(b,f,w-8,943,w+45,1026,.047)
    relief(b,f,w-7,1062,w+46,1098,.093)
  }
  for(const [x,r,y]of [[661,801,747],[1343,1205,745]]){
    const side=Math.sign(r-x)
    const curve=u=>[mix(x,r,u),mix(789,y,u*u)]
    b.grid('gables',16,1,(u,v)=>f(curve(u)[0],mix(curve(u)[1],803,v)),
      (u,v)=>uv(curve(u)[0],mix(curve(u)[1],803,v)))
    b.rail('brick',Array.from({length:17},(_,j)=>f(...curve(j/16),.11)),.084,7)
    const foot=f(x+22*side,802,.02)
    b.lathe('joints',foot[0],foot[1],foot[2],[[0,.485],[.293,.492],[.413,.557],
      [.538,.446],[.708,.486],[.759,.507],[2.642,.098],[2.708,.04]],4,.92,.399)
    b.post('patina',foot[0],foot[2],.053,foot[1]+2.675,foot[1]+2.818,6)
  }
  // Side returns at the stagger between the west wall and nave.
  for(const x of [658,795,1211,1343]){
    const y=x===795||x===1211?541:803
    edge(b,'redReturn',f,[x,y],[x,1228],0,-1.263,.87)
  }
}

function body(b){
  const f=front
  windowBand(b,f,795,717,1211,934,[[858,846,895,864],[969,781,1037,814],[1117,844,1155,863]])
  basilicaDoor(b)
  for(const [x,r]of [[797,838],[903,944],[1064,1103],[1168,1209]]){
    const outer=x===797||x===1168
    relief(b,f,x,750,r,outer?1102:934,.122)
    if(outer)lowerWalls(b,f,x,r,1145,.122)
    for(const [top,low,d]of [[755,789,.134],[789,794,.165],[795,801,.214],[802,808,.179],[808,814,.154]]){
      relief(b,f,x-3,top,r+3,low,d)
    }
    if(outer)for(const u of [x+6,x+14,x+22,x+30])b.line('redReturn',f(u,1036,.13),f(u,1136,.13),.013,5,.86)
  }
  relief(b,f,945,932,1062,941,.132)
  edge(b,'redReturn',f,[795,1142],[1211,1142],-.07,.085,.84)
}

export function churchWest(b) {
  body(b)
  wings(b)
  upper(b)
}

function chapelEntrance(b) {
  const f=chapel
  for(const [x,r]of [[1320,1432],[1504,1604]]){
    patch(b,f,x,1040,r,1102)
    lowerWalls(b,f,x,r,1145)
  }
  for(const x of [1432,1504])edge(b,'joints',f,[x,1038],[x,1181],-.177,.159,.45)
  doorSkin(b,f,[[1432,1038],[1504,1038],[1504,1180],[1432,1180]],[3,1,168,275],-.167,.91)
  for(const [x,r]of [[1324,1355],[1563,1596]]){
    relief(b,f,x,858,r,1102,.124)
    lowerWalls(b,f,x,r,1146,.126)
    relief(b,f,x-5,887,r+5,895,.193)
    relief(b,f,x-4,896,r+4,901,.159)
  }
  // W19: a pair of stone helical columns and their square abaci.
  for(const x of [1400,1535]){
    const [X,,Z]=f(x,1100,.349)
    const start=71.619,top=74.475
    b.lathe('statue',X,start,Z,[[0,.395],[.394,.392],[.451,.452],[.497,.369],[.54,.238]],4,1.52,1.978)
    b.grid('statue',17,48,(u,v)=>{
      const a=u*TAU,r=.197+.046*Math.cos(2*a+TAU*v*5.38)
      return [X+r*Math.cos(a),mix(start+.51,top,v),Z+r*Math.sin(a)]
    },null,1.59)
    b.lathe('statue',X,top,Z,[[0,.184],[.063,.248],[.123,.216],[.243,.29],[.294,.35],
      [.326,.308],[.406,.392],[.493,.422],[.54,.484]],9,1.45)
    relief(b,f,x-22,1025,x+22,1031,.661,'statue')
    relief(b,f,x-21,1032,x+21,1039,.535,'statue')
  }
  // The carved portal is lower at the two ends than at the centre.
  const arch=u=>[1468-54*Math.cos(u*Math.PI),1029-17*Math.sin(u*Math.PI)]
  b.grid('gables',32,1,(u,v)=>{
    const [x,y]=arch(u)
    return f(x,y+28*v,.394)
  },(u,v)=>{const [x,y]=arch(u);return uv(x,y+v*27)})
  b.grid('statue',32,1,(u,v)=>{
    const [x,y]=arch(u)
    return f(x,y+28,mix(-.19,.394,v))
  },null,.75)
  b.rail('statue',Array.from({length:33},(_,k)=>f(...arch(k/32),.446)),.052,7,1.43)
}

function chapelStairs(b) {
  const s=apron
  const plan=(x,y,d)=>base(s.u+x,y,d-.051*x)
  for(let i=1;i<=5;i++){
    const w=s.w-.048*i,h=s.base+s.rise*i
    const outer=s.back+(6-i)*s.step,inner=i===5?.391:outer-s.step
    const corner=(u,y,d)=>plan(mix(-w,w,u),y,d)
    const v=1-(i-1)/5
    const foot=h-s.rise-(i===1?.226:0)
    b.grid('westDoors',1,1,(u,t)=>corner(u,mix(foot,h,t),outer),
      (u,t)=>[(98+421*u)/608,(289+113*(v-.113*t))/416],.87)
    b.grid('westDoors',1,1,(u,t)=>corner(u,h,mix(outer,inner,t)),
      (u,t)=>[(98+421*u)/608,(289+113*(v-.118-.077*t))/416],.85)
    for(const t of [0,1]){
      b.face('statue',corner(t,foot,outer),corner(t,foot,inner),corner(t,h,inner),corner(t,h,outer),1.25)
    }
    b.line('statue',corner(0,h-.019,outer),corner(1,h-.019,outer),.017,5,1.63)
  }
}

function chapelRoof(b){
  // Bell-shaped tiled roof and the single circular dormer on W3. The
  // opposite faces use the measured roof plan instead of the front plate.
  const cx=-652.758,cz=-508.654
  const corners=[[-658.25,-508.8],[-655.65,-502.75],[-646.5,-506.7],[-648.9,-512.75]]
  const w=[[0,79.482,1299,1637,838],[.199,79.814,1351,1563,819],
    [.381,80.476,1362,1535,792],[.59,81.731,1365,1513,746],
    [.817,82.432,1381,1491,724],[1,82.979,1395,1472,702]]
  for(let k=0;k<4;k++){
    const f=frame(corners[k],corners[(k+1)%4])
    const normal=[-f.dz,f.dx]
    const at=(u,j)=>{
      const [t,y]=w[j]
      const start=f(mix(-.311,f.w+.311,u),y,k===0?.522:.307)
      const angle=(u-.5)*Math.PI*.5
      const end=[cx+1.255*(normal[0]*Math.cos(angle)+f.dx*Math.sin(angle)),y,
        cz+1.255*(normal[1]*Math.cos(angle)+f.dz*Math.sin(angle))]
      return lerp(start,end,t)
    }
    b.grid(k===0?'gables':'basilicaRoof',18,w.length-1,(u,v,i,j)=>at(u,j),(u,v,p,i,j)=>{
      if(k===0)return uv(mix(w[j][2],w[j][3],u),w[j][4])
      const [x,,z]=at(u,Math.min(j,3))
      return [(x+668)/59,(z+545)/45]
    },k===0?1.043:.89)
    b.grid('green',18,1,(u,v)=>at(u,0).map((n,i)=>i===1?n-.082*v:n),null,.63)
    b.face('joints',at(0,0),at(1,0),f(f.w,79.257),f(0,79.257),.72)
    b.line('lead',at(0,0),at(1,0),.074,7,.71)
    for(const u of [0,1])b.rail('brick',w.map((_,j)=>at(u,j)),.062,7,.96)
  }
  const wFace=frame(corners[0],corners[1])
  const eye=(x,y,d=0)=>wFace((x-1464)*.026+3.28,80.614-(y-789)*.026,-.34+d)
  patch(b,eye,1430,762,1496,821,.021)
  for(const x of [1430,1496])edge(b,'joints',eye,[x,762],[x,821],0,-1.443,.71)
  const lid=Array.from({length:21},(_,k)=>eye(1463-36*Math.cos(k*Math.PI/20),762-8.6*Math.sin(k*Math.PI/20),.059))
  b.rail('joints',lid,.064,7,.87)
  for(let i=1;i<lid.length;i++){
    const other=p=>[p[0]+wFace.dz*1.539,p[1],p[2]-wFace.dx*1.539]
    b.face('brick',lid[i-1],lid[i],other(lid[i]),other(lid[i-1]),.69)
  }
  b.rail('joints',Array.from({length:37},(_,k)=>eye(1463+17*Math.cos(k*TAU/36),790+17*Math.sin(k*TAU/36),.043)),.036,5,.92)
  lantern(b,cx,cz,82.721,false)
}

export function chapelWest(b){
  const f=chapel
  patch(b,f,1320,840,1604,1041)
  // End return to the surveyed southern corner of the chapel.
  b.face('joints',f(1604,861),f(1604,1226),[-655.65,69.22,-502.75],[-655.65,79.28,-502.75],.76)
  edge(b,'redReturn',f,[1320,841],[1320,1227],0,-1.83)
  edge(b,'redReturn',f,[1604,841],[1604,1227],0,-1.36)
  for(const [y,h,x,r,d]of [[840,847,1297,1634,.361],[847,854,1307,1621,.309],
    [854,861,1311,1610,.201],[861,867,1317,1605,.134]])relief(b,f,x,y,r,h,d)
  relief(b,f,1414,900,1516,1008,.073)
  const saints=[
    [[908,1460,1465],[911,1455,1472],[919,1458,1470],[926,1455,1473],[933,1450,1481],
     [942,1452,1490],[947,1454,1496],[952,1455,1478],[963,1456,1478],[976,1458,1476],[987,1455,1483]],
    [[962,1394,1402],[970,1390,1409],[976,1387,1411],[988,1394,1407],[996,1393,1410],[1004,1393,1408]],
    [[961,1528,1539],[969,1524,1545],[975,1522,1541],[983,1521,1539],[992,1523,1543],[1003,1522,1544]],
  ]
  for(const outline of saints)sculpture(b,f,outline,.344,.163)
  relief(b,f,1447,985,1486,1008,.522,'statue')
  for(const x of [1384,1515])relief(b,f,x,1004,x+38,1028,.588,'statue')
  chapelEntrance(b)
  chapelStairs(b)
  chapelRoof(b)
}
