// The very long lens of Bernard's view from Hradčany resolves both
// pierced balustrades and the window rebates. Use the common 69.04 m
// foot of the railing to join all eight sections without a floating base.
import {bay,lerp,seq,tau,revolve,green,seam,deep,gilt,stone,shade,trim,dark,white,medallion,wheel} from './moulding.js'
import {glory} from './cap.js'
const {sin,cos,PI}=Math
function pier(m,f){
  m.photo.grid(12,7,(u,v,i,j)=>{
    const [y,a]=[[70.116,.371],[70.02,.417],[69.948,.347],[69.759,.333],
      [69.437,.395],[69.231,.512],[69.107,.51],[69.038,.573]][j]
    const b=(u-.5)*tau
    const p=Math.sign(cos(b))*Math.sqrt(Math.abs(cos(b)))
    const q=Math.sign(sin(b))*Math.sqrt(Math.abs(sin(b)))
    return f(q*a,y,3.934+p*a*.682)
  },white,'railBase',(u,v,i,j)=>[.5+.49*sin((u-.5)*tau),[0,.078,.15,.31,.64,.816,.925,1][j]])
  for(const d of [-1,1]){
    const path=seq(10,t=>f(d*(.273+.115*t+.095*Math.sin(t*PI)),69.918-.588*t,4.195+.052*t))
    m.stone.pipe(path,.049,shade,5)
  }
  const cap=[[70.09,.131],[70.19,.147],[70.29,.121],[70.36,.082],[70.464,.102],
    [70.53,.169],[70.63,.18],[70.688,.2],[70.771,.123],[70.82,.096],[70.9,.044],[70.98,.072],[71.081,.059],[71.203,.006]]
  m.photo.lathe(f,0,4.113,cap,white,8,'pin',(u,v,i,j)=>[.5+.458*sin(tau*u),1-(cap[j][0]-70.09)/1.113])
}
function rail(m,f,i){
  // In the photograph the centre of the anthemion is recessed behind
  // both corner piers. Gold groups alternate in the two adjacent spans.
  const z=x=>4.125-.117*x*x
  const front=(x,y)=>f(x,y,z(x))
  for(const [y,r] of [[70.135,.03],[70.01,.014],[69.76,.012],[69.114,.036]]){
    m.stone.pipe(seq(12,t=>front((t-.5)*2.833,y+(y>70?.033*cos(t*tau+PI):0))),r,deep,5)
  }
  const marian=i%2===1
  m.cut.grid(6,1,(u,v)=>front((u-.5)*(marian?.73:.765),70.113-v*.914),white,marian?'northwest':'west')
  for(const d of [-1,1]){
    const pts=[[1.19,70.031],[.978,70.087],[.671,70.128],[.495,70.1],[.409,69.97],[.389,69.771],[.427,69.55],[.303,69.376],[.07,69.201]]
    m.stone.pipe(pts.map(([x,y])=>front(d*x,y)),.025,deep)
    const cup=(x,y,r,b,span,rad=.033)=>{
      m.stone.pipe(seq(16,t=>{
        const a=b+t*span,e=r*(1.-.832*t)
        return front(d*(x+e*cos(a)),y+e*sin(a))
      }),rad,deep,5)
    }
    cup(.749,69.849,.318,1.83,-6.19)
    cup(1.024,69.815,.205,-.64,7.42)
    cup(.716,69.274,.206,-.31,7.9,.046)
    cup(.569,69.89,.156,.78,-6.08,.023)
    for(let k=0;k<3;k++){
      m.stone.pipe(seq(7,t=>front(d*(.705+.5*t),69.21+(.532-.085*k)*t+.103*sin(PI*t))),.034,deep,4)
    }
  }
}
function wall(m,f,i){
  m.photo.grid(8,5,(u,v)=>f((u-.5)*1.848,73.31-3.49*v,2.796),white,'lancet')
  // Recess the leaded lancet. Both the keystone and columns project
  // further out than the two horizontal irons.
  const x0=.36,y=71.964,b=70.081
  const arch=[[-x0,b],...seq(12,t=>[-x0*cos(t*PI),y+.364*sin(t*PI)]),[x0,b]]
  const rim=arch.map(([x,h])=>f(x,h,2.825))
  m.stone.pipe(rim,.032,shade,5)
  m.photo.grid(arch.length-1,1,(u,v,k)=>f(arch[k][0],arch[k][1],lerp(2.826,2.921,v)),0xd0c1af,'stone')
  for(const Y of [70.725,71.47])m.stone.pinch(f(-x0,Y,2.86),f(x0,Y,2.86),.012,.012,dark,4)
  const cap=seq(12,t=>f((t-.5)*1.13,72.788+.12*sin(PI*t),2.937))
  m.stone.pipe(cap,.039,trim,6)
  m.stone.pipe(seq(12,t=>f((t-.5)*1.13,72.858+.12*sin(PI*t),2.9)),.045,stone,5)
  const g=bay(i+.5)
  m.stone.lathe(g,0,2.844,[[69.69,.268],[70.153,.267],[70.23,.202],[70.274,.249],
    [70.31,.199],[72.854,.176],[72.88,.234],[72.916,.197],[73.061,.268]],stone,12)
  m.photo.grid(6,1,(u,v)=>{
    const a=(u-.5)*PI
    return g(.284*sin(a),73.281-.455*v,2.828+.27*cos(a))
  },white,'cap',(u,v)=>[u,.365+.635*v])
  for(const d of [-1,1])
    medallion(m.stone,g,d*.186,73.027,3.018,.081,.081,[[1,0],[.775,.032],[.21,.019]],trim,12)
}
const oct=u=>1/cos(((u+1/16)%(.125)-1/16)*tau)-1
function canopy(m){
  const f=bay(0)
  const copper=[[73.803,3.199],[73.86,3.206],[73.913,3.082],[74.033,2.858],[74.24,2.711],
    [74.383,2.685],[74.421,2.75],[74.55,2.705],[74.675,2.653],[74.721,2.729],
    [74.786,2.654],[74.852,2.55],[75.136,2.281],[75.415,2.129],[75.691,2.035],
    [76.121,1.989],[76.277,2.088],[76.281,2.337],[76.346,2.31],[76.639,2.265],
    [76.906,2.151],[77.118,1.974],[77.289,1.74],[77.555,1.277],[77.721,1.039],
    [77.924,.866],[78.148,.723],[78.45,.626],[78.696,.659],[78.803,.742]]
  const shade=(u,v,i,j)=>j===16||j===17?0x475d51:0xe5edec
  const drape=(u,j)=>{
    const [h,b]=copper[j],relief=.47*oct(u)
    return f(sin(tau*u)*b*(1+relief),h,cos(tau*u)*b*(1+relief))
  }
  m.photo.grid(96,copper.length-1,(u,v,i,j)=>drape(u,j),shade,'copper',(u,v)=>[Math.abs((u*8%2)-1),.975-v*.95])
  for(let i=0;i<16;i++)m.copper.pipe(copper.map((_,j)=>drape(i/16,j)),i%2?.028:.014,seam,5)
  for(let i=0;i<8;i++){
    const g=bay(i)
    // The hoods alternate with plain faces. Photos 25, 191 and 192
    // resolve the four returns above the cardinal arches.
    if(i%2===0){
      m.photo.grid(8,6,(u,v)=>g((u-.5)*.834,75.786-v*.796,2.291-.271*(u-.5)**2),white,'cowl',(u,v)=>[.041+.806*u,.116+.813*v])
      wheel(m.stone,g,0,75.351,2.299,.125,.065,deep,null,12)
      m.copper.pipe(seq(8,t=>g(.368*cos(t*PI),75.486+.17*sin(t*PI),2.262)),.046,seam)
    }
    m.copper.lathe(g,0,.554,[[78.58,.102],[78.742,.201],[78.903,.14],[79.017,.124]],seam,7)
  }
  for(const [y,r] of [[74.51,2.697],[74.753,2.663],[76.312,2.325],[78.81,.726]]){
    revolve(m.copper,f,[[y-.041,r-.068],[y-.026,r+.023],[y+.024,r+.013],[y+.044,r-.051]].map(([h,b])=>[h,b,b*.47]),seam,64,oct)
  }
  m.copper.lathe(f,0,0,[[78.54,.437],[78.978,.497],[79.03,.682],[79.31,.676],[79.46,.53],[79.841,.489],[80.168,.484],[80.286,.692],[80.393,.636]],0x507269,24)
  glory(m,false)
}
export function lantern(m){
  const f=bay(0)
  revolve(m.stone,f,[[68.701,3.561],[68.895,4.156],[68.983,4.229],[69.062,4.23],
    [69.113,3.986],[69.114,2.922],[69.226,2.718],[73.08,2.718],
    [73.105,2.87],[73.167,2.851],[73.23,2.938],[73.508,2.944],
    [73.579,3.017],[73.628,3.004],[73.703,3.113],[73.749,3.154],[73.828,3.123]].map(([y,r])=>[y,r,y<69.1?0:.46*r]),(u,v,i,j)=>[shade,deep,seam,deep,shade,shade,shade,shade,stone,trim,stone,trim,stone,trim,stone,shade][j],64,oct)
  for(let i=0;i<8;i++){
    wall(m,bay(i),i)
    pier(m,bay(i+.5))
    rail(m,bay(i),i)
  }
  canopy(m)
}
