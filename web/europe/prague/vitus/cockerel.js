// Copper weather vane on the south transept, from V19. The support is
// fixed to the scan. Back-project sampled outlines onto the vane plane
// and give each part its own transverse section. No camera-facing flats.
import {TAU,lerp} from './mesh.js'

export function cockerel(b) {
  const x=52.3347,z=22.4589
  const eye=[47.1352552,130.340589,26.5142583]
  const h=Math.hypot(x-eye[0],z-eye[2]),dx=(eye[0]-x)/h,dz=(eye[2]-z)/h
  const copper='copper'
  const profile=[
    [123.88,.28],[124.21,.218],[124.73,.169],[124.86,.147],[124.91,.166],
    [125.26,.118],[125.27,.136],[125.3,.117],[125.81,.119],[125.845,.145],
    [125.875,.173],[125.914,.203],[125.984,.233],[126.049,.231],[126.135,.189],
    [126.154,.096],[126.498,.081],[126.643,.061],[126.7,.088],[126.735,.135],
    [126.758,.143],[126.774,.10],[126.81,.074],[126.839,.077],[126.864,.112],
    [126.914,.125],[126.965,.139],[127.02,.129],[127.071,.08],[127.078,.0]]
  b.grid('stock',24,profile.length-1,(u,v,i,j)=>{
    const [y,r]=profile[j]
    return [x+r*Math.cos(TAU*u),y,z+r*Math.sin(TAU*u)]
  },(u,v)=>[.5+.493*(dz*Math.cos(TAU*u)-dx*Math.sin(TAU*u)),v],
    u=>.79+.26*(dx*Math.cos(TAU*u)+dz*Math.sin(TAU*u)))
  for(const [y,r]of [[125.26,.12],[125.974,.239],[126.76,.148],[126.947,.146]]){
    b.lathe('oxide',x,y,z,[[-.014,r],[0,r+.007],[.018,r]],16)
  }
  for(let i=0;i<8;i++) {
    const angle=TAU*i/8
    const at=(u,y,w=0)=>[x+u*Math.cos(angle)-w*Math.sin(angle),y,z+u*Math.sin(angle)+w*Math.cos(angle)]
    b.line('oxide',at(.107,125.28),at(.119,125.845),.007,4)
    b.rail('oxide',[at(.091,126.139),at(.119,126.258),at(.25,126.314),at(.293,126.396),
      at(.256,126.458),at(.18,126.442),at(.175,126.39)],.027,6)
    b.rail(copper,[at(.074,126.305),at(.233,126.39),at(.29,126.435),at(.315,126.525)],.026,5)
    b.grid(copper,4,6,(t,v)=>{
      const radius=.21+.12*v+.018*Math.sin(Math.PI*t)
      return at(radius,126.393+.116*v+.035*(2*t-1)**2,(2*t-1)*.063*Math.sin(Math.PI*v))
    },null,1.22)
    b.line('oxide',at(.108,125.848),at(.183,125.911),.014,5)
    b.line('oxide',at(.228,125.998),at(.114,126.145),.013,5)
  }

  // Intersect a ray through the V19 pixel with the meridian of the vane.
  function at(u,v,d=0) {
    const a=(u-1920)/2511.893932,c=(v-1289.973736)/2511.893932
    const px=.06152748*a-.39575897*c+.91629101
    const py=.00391384*a-.91792759*c-.39672864
    const pz=.99809772*a+.02799593*c-.05492883
    const t=(d-h)/(px*dx+pz*dz)
    return [eye[0]+t*px,eye[1]+t*py,eye[2]+t*pz]
  }
  // Each section = [left,right,row,half-thickness]. The back follows
  // the same cutwork. The side visible to the photographer carries its
  // actual feather detail. Shading on the reverse is extrapolated.
  function section(curve,d=0,steps=24){
    function sample(t,j){
      const [l,r,v,depth]=curve[j],s=Math.sin(TAU*t)
      return [(l+r+(r-l)*Math.cos(TAU*t))/2,v,d+s*depth]
    }
    b.grid('vane',steps,curve.length-1,(t,v,i,j)=>at(...sample(t,j)),
      (t,v,p,i,j)=>{const [x,y]=sample(t,j);return [(x-184)/512,(y-1220)/390]},
      t=>.97+.19*Math.sin(TAU*t))
  }
  // Head, throat, breast, vent and the lower edge of the far wing.
  section([[279,283,1270,.006],[274,309,1281,.023],[269,319,1297,.042],[277,333,1325,.063],
    [289,344,1344,.055],[295,348,1378,.061],[287,350,1397,.07],[268,358,1416,.093],
    [251,377,1431,.109],[244,407,1450,.12],[248,449,1467,.129],[258,475,1484,.136],
    [277,477,1499,.129],[321,471,1520,.107],[358,465,1539,.087],[391,461,1553,.056],
    [430,454,1563,.022],[445,448,1564,.002]])
  section([[314,320,1262,.01],[284,309,1273,.014],[278,347,1277,.025],[281,370,1295,.025],
    [307,379,1309,.027],[332,386,1320,.022],[342,382,1328,.017],[345,363,1341,.011],[348,355,1350,.004]],.027,14)
  section([[264,270,1324,.004],[261,282,1337,.025],[256,284,1366,.034],[260,276,1376,.012],[266,269,1377,.001]],.01,12)
  section([[222,245,1295,.003],[219,249,1297,.008],[230,273,1300,.018],[254,276,1309,.017],[272,279,1316,.001]],.012,12)
  section([[270,279,1318,.001],[235,275,1320,.015],[216,263,1324,.021],[232,256,1327,.004]],.01,12)
  for(const [u,v]of [[276,1287],[291,1274],[314,1263],[342,1266],[360,1277],[379,1292]]){
    b.rail(copper,[at(u-6,v+12,.016),at(u+3,v+1,.017),at(u+8,v+.1,.012)],.011,4,1.28)
  }
  const iris=at(295,1307,.042)
  b.lathe('oxide',iris[0],iris[1],iris[2],[[-.018,0],[-.008,.019],[.009,.017],[.016,0]],9)
  // The outer and inner plume have different curvatures and depths.
  section([[528,545,1337,.004],[509,572,1342,.012],[491,586,1350,.023],[475,613,1365,.037],
    [458,617,1386,.055],[451,608,1408,.064],[449,602,1428,.063],[449,589,1447,.059],
    [438,581,1463,.062],[436,567,1476,.056],[451,570,1492,.043],[477,580,1510,.036],
    [516,594,1525,.02],[547,593,1532,.006]],-.009)
  const feather=(path,r,offset=0,shade=1)=>{
    const points=[]
    for(let j=0;j<13;j++){
      const t=j/12,p=lerp(lerp(path[0],path[1],t),lerp(path[1],path[2],t),t)
      points.push(at(p[0],p[1],offset))
    }
    b.rail(copper,points,t=>r*(1-.87*t),5,shade)
  }
  feather([[485,1384],[634,1281],[665,1437]],.027,.021,1.22)
  feather([[534,1350],[677,1367],[648,1458]],.028,-.007,1.04)
  feather([[518,1349],[671,1357],[575,1496]],.023,.062,1.27)
  feather([[498,1374],[656,1369],[634,1480]],.026,-.02,.87)
  feather([[503,1450],[569,1450],[604,1537]],.02,.063,.92)
  for(let i=0;i<5;i++)feather([[439+11*i,1460],[508+16*i,1475],[489+24*i,1533+4*i]],.024,.035-.012*i,.92)
  for(const s of [-1,1]){
    const d=s*.036
    b.rail(copper,[at(420+6*s,1542,d),at(427+8*s,1582,d),at(433+9*s,1617,d)],.018,6)
    for(let i=-1;i<=1;i++)b.rail(copper,[at(434+8*s,1615,d),at(420+26*i,1621,d),
      at(412+33*i,1636,d+i*.009)],.009,5)
  }
}
