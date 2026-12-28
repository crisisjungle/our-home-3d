// Hradčanské náměstí and Loretánská. The 8.5 m Hradčany lamp has eight
// brackets and four caryatids. The arm and garland sections, measured on
// Aw58 and Matěj Baťha, are estimates. The corner figures of the other
// lamp share the only detailed frontal plate that could be registered.
import {workshop,line,tau} from '../inside/stone.js'
import {mantle} from '../inside/reliefs.js'
const patina=0x305345,iron=0x223930,edge=0x537360,limestone=0xc2b9a9
const {cos,sin,PI}=Math
const atlas={aspect:114/320,woman:[0,0,1,1]}
const figure=[
  [.006,.386,.619],[.023,.35,.656],[.067,.338,.677],[.091,.373,.652],[.127,.398,.593],
  [.157,.382,.64],[.194,.279,.723],[.212,.172,.843],[.258,.12,.865],[.342,.09,.9],
  [.426,.064,.932],[.52,.039,.994],[.577,.021,.99],[.624,.094,.92],[.687,.149,.885],
  [.769,.148,.903],[.851,.127,.904],[.943,.127,.907],[.977,.139,.928],[.992,.094,.953]
]
export function candelabrum(mats,stations){
  const k=workshop(mats,'布拉格 · 八臂铸铁灯')
  const post=(rows,n=20,col=patina)=>k.lathe('metal',0,0,rows,n,col)
  // Limestone pedestal with heraldic plaques on the four facets.
  for(const [y,r,h] of [[-.19,.903,.577],[.387,.886,.098],[.479,.817,.134],
      [.61,.75,1.561],[2.158,.816,.096],[2.252,.891,.143],[2.38,.806,.078]])
    k.box('stone',0,y,0,r*2,h,r*2,limestone)
  for(let i=0;i<4;i++){
    const a=i*PI/2+.023,axis=(u,y,d)=>[cos(a)*u+sin(a)*d,y,-sin(a)*u+cos(a)*d]
    k.grid('arms',1,1,(u,v)=>[...axis((u-.5)*.538,1.003+.956*v,.765),u,v])
    for(const q of [-1,1]){
      k.rib('stone',[axis(q*.694,.672,.751),axis(q*.694,2.145,.751)],.049,limestone,5)
      const t=q===1?2.13:.696
      k.rib('stone',[axis(-.695,t,.754),axis(.695,t,.754)],.04,limestone,5)
    }
    const point=(x,y,d)=>axis(x*1.69,2.642+1.69*y,.498+1.69*d)
    mantle(k,'women',atlas,'woman',figure,point,{depth:.356,back:'metal',tone:iron,tint:0xffffff})
    const [x,,z]=axis(0,0,.489)
    k.lathe('metal',x,z,[[4.254,.12],[4.323,.136],[4.403,.156],[4.435,.156]],9,edge)
  }
  post([[2.427,.66],[2.505,.68],[2.563,.641],[2.58,.66],[2.644,.652],[2.653,.45],[4.408,.41],
    [4.427,.695],[4.464,.756],[4.53,.756],[4.575,.796],[4.669,.732],[4.731,.58],[4.732,.216],
    [5.11,.231],[5.271,.179],[7.038,.153],[7.139,.197],[7.222,.147],[7.311,.146],[7.356,.216],[7.414,.21],[7.43,.083]],20,patina)
  for(let i=0;i<8;i++){
    const a=i*PI/4,d=1.37
    const p=(u,y,r=0)=>[cos(a)*u+sin(a)*r,y,sin(a)*u-cos(a)*r]
    const rod=(n,fn,r=.024,col=iron)=>k.rib('metal',line(n,t=>p(...fn(t))),r,col,6)
    rod(1,t=>[.12+t*1.284,5.19+t*.127],.061)
    rod(16,t=>[.096+1.225*t,4.629+.685*(1-(1-t)**2)],.061,edge)
    for(let j=0;j<3;j++)for(const side of [-1,1]){
      const R=.206-j*.026
      rod(20,t=>[.36+j*.339+R*(1-t*.73)*cos(t*9.331),4.94+.156*j+.84*R*(1-t*.73)*sin(t*9.331),.076*side],.024,patina)
      rod(12,t=>[.257+j*.281+.191*sin(t*PI*.8),5.071+j*.047+t*.236,side*(.074+.091*sin(t*PI))],.028,edge)
    }
    for(let j=0;j<15;j++){
      const t=j/15
      const q=j%2===0
      rod(9,s=>{
        const b=(t+s/15),Y=7.257-1.635*b-.51*Math.sin(b*PI)
        return [.166+1.218*b+.021*Math.cos(s*tau),Y+.012*Math.cos(s*tau),.021*Math.sin(s*tau)*(q?1:.18)]
      },.012,iron)
    }
    const [x,,z]=p(d,0)
    k.lathe('metal',x,z,[[5.011,0],[5.023,.061],[5.11,.061],[5.134,.054],[5.279,.083],[5.332,.118],[5.421,.074],[5.538,.073],[5.63,.137]],9,iron)
    stations.push([x,5.63,z])
  }
  // Small finial. Silhouette from the street view, below the last 1.1 m.
  post([[7.401,.096],[7.527,.118],[7.66,.082],[7.89,.106],[8.076,.134],[8.137,.084],[8.24,.078],[8.347,.101],[8.43,.061],[8.50,.009]],9,patina)
  return k
}
