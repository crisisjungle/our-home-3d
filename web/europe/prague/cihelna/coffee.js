import {frame} from '../vitus/mesh.js'
import {axes,lead,iron,sill,shadow} from './skin.js'
import {courtPoint} from './court.js'

// Café Cihelna, municipal panorama, leafless view. The two zoom
// settings share the same optical centre. Post depths are estimates
// constrained by the tables, not a stereo measurement.
const {W2}=axes
const cream=[.786,.72,.59],ivory=[.93,.872,.767]
const metal=[.032,.022,.017],beech=[.239,.077,.03],wine=[.38,.015,.022]
const olive=[.027,.059,.021],ceramic=[.398,.227,.153]
const objects=[]
function put(kind,u,v,r,h,a=0,tint){
  const [x,z]=W2.plan(u,v),y=courtPoint(x,z)
  if(!Number.isFinite(y))throw Error('Caffe pavement '+[x,z])
  const f=frame([x,z],W2.plan(u+Math.cos(a),v+Math.sin(a)))
  objects.push({kind,f,x,y,z,r,h,tint})
}
for(const [u,v,h]of [[1.162,.988,3.846],[5.237,1.134,3.829],[8.79,1.058,3.834]])put('fold',u,v,.264,h)
for(const [i,[u,v]]of [[1.254,.365],[4.23,.373],[8.373,.373]].entries()){
  put('table',u,v,.341,.759,0,i===2?ivory:beech)
  put('chair',u-.538,v+.069,.242,.857,1.576+(i===2?.144:-.122),metal)
  put('chair',u+.523,v+.047,.241,.857,-1.634-(i===1?.138:0),i===2?wine:metal)
}
for(const u of [5.764,7.257])put('pot',u,-.052,.228,1.09)
put('pot',.24,.022,.267,1.872)
put('board',9.193,1.128,.277,1.048,-.172)
put('bench',4.071,-.16,.27,.894)
const bench=objects[objects.length-1]
export function foregroundTop(x,z,pad=0){
  if(x< -102.4||x> -91||z> -178||z< -189.5)return -Infinity
  let level=-Infinity
  for(const q of objects){
    const dx=x-q.x,dz=z-q.z
    if(q===bench){
      const a=q.f.dx*dx+q.f.dz*dz,b=q.f.dx*dz-q.f.dz*dx
      if(Math.abs(a)<=.673+pad&&Math.abs(b)<q.r+pad)level=Math.max(level,q.y+q.h)
    }else if(dx*dx+dz*dz<(q.r+pad)**2)level=Math.max(level,q.y+q.h)
  }
  return level
}
export function foregroundShade(dot){
  for(const {x,z,r,kind}of objects)dot(x,z,r*(kind==='pot'?1.34:1.76),kind==='chair'?.479:.653)
}
function cover(b,{x,y,z,h}){
  b.lathe('solid',x,y,z,[[-.015,.273],[.068,.269],[.073,.075],[.137,.068],[.19,.039],
    [h-.034,.033],[h-.014,.067],[h+.016,.001]],12,lead)
  const layers=[[1.318,.182],[1.547,.29],[1.729,.306],[1.776,.307],[1.791,.308],[1.961,.311],
    [2.011,.311],[h-.12,.147],[h-.069,.156],[h,.061],[h+.006,.002]]
  const at=(u,v,i,j)=>{
    const a=u*2*Math.PI-.144*j
    const wave=Math.cos(u*16*Math.PI)
    const r=layers[j][1]*(1+wave*.108)
    const high=layers[j][0]+(j===0?.139:j<6?.077:0)*Math.sin(a*4)
    return [x+Math.cos(a)*r,y+high,z+Math.sin(a)*r]
  }
  b.grid('cloth',48,layers.length-1,at,null,(u,v,i,j)=>{
    const c=j===3||j===5?sill:j<2?cream:ivory
    return c.map(a=>a*(.854+.096*Math.cos(u*16*Math.PI)+.05*v))
  })
  for(let j=0;j<8;j++){
    for(let k=6;k<8;k++)b.line('solid',at(j/8,0,0,k),at(j/8,0,0,k+1),.006,5,sill)
  }
  b.post('solid',x,z,.066,y+1.189,y+1.411,8,iron)
}
function bistro(b,{f,y,tint,kind}){
  const seat=kind==='chair',board=kind==='bench',w=board?.648:seat?.207:.262
  const h=seat||board?.45:.742
  const run=seat||board?.184:.241
  for(const side of [-1,1]){
    const u=w*side*.876
    for(const sign of [-1,1]){
      b.line('solid',f(u,y-.026,-sign*run),f(u,y+h,sign*run),.013,6,metal)
    }
    if(seat||board)b.line('solid',f(u,y+h,-run),f(u,y+.868,-run-.079),.014,6,metal)
  }
  if(seat||board){
    for(let j=0;j<6;j++)b.prism('solid',f,-w,w,y+h,y+h+.021,-.2+j*.067,-.14+j*.067,beech)
    for(let j=0;j<(board?4:3);j++){
      const at=y+.669+.061*j,d=-run-.039-j*.011
      b.prism('solid',f,-w,w,at,at+.054,d,d+.026,beech)
    }
    if(seat)b.prism('cloth',f,-.19,.19,y+.47,y+.505,-.167,.182,tint)
  }else{
    b.lathe('solid',...f(0,y,0),[[.723,.302],[.744,.322],[.762,.322],[.765,.001]],24,tint)
    for(const s of [-1,1])b.line('solid',f(-w,y+.342,s*.034),f(w,y+.342,s*.034),.019,6,metal)
  }
}
function topiary(b,{x,y,z,h,r}){
  const tall=h>1.6,p=tall?.726:.285
  b.lathe('solid',x,y,z,[[0,r*.674],[.03,r*.737],[.92*p,r],[p,r],[p,r*.88],[p-.01,.004]],12,tall?lead:ceramic)
  b.post('solid',x,z,.04,y+p-.012,y+p+.214,7,iron)
  for(let j=0;j<9;j++){
    const key=j*3.87,dy=(h-p-.21)/9,k=p+.081+j*dy,a=(1-j*.088)*r*.92
    b.lathe('solid',x+.025*Math.sin(key),y+k,z+.022*Math.cos(key),[[0,.001],[.052,a],[.082,a*.916],[.202+.084*(1-j/9),.017]],9,olive.map(q=>q*(.77+.16*Math.cos(key)+.027*j)))
  }
}
function menu(b,{f,y,h}){
  for(const side of [-1,1]){
    for(const u of [-.217,.217])b.line('solid',f(u,y-.022,.24*side),f(u,y+h),.027,6,beech)
    const board=(u,t)=>f(u,y+t,side*.238*(1-t/h))
    b.face('solid',board(-.2,.154),board(.2,.154),board(.2,h),board(-.2,h),shadow)
    for(const t of [.146,h])b.line('solid',board(-.231,t),board(.231,t),.034,6,beech)
  }
}
export function coffeeFurniture(b){
  for(const q of objects){
    if(q.kind==='fold')cover(b,q)
    else if(q.kind==='pot')topiary(b,q)
    else if(q.kind==='board')menu(b,q)
    else bistro(b,q)
  }
}
