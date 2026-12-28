import {axes,panel,pipe,lead,glass,shadow,iron,ash,local} from './skin.js'
import {mix} from '../vitus/mesh.js'
import {words} from './eastWalls.js'
import {streetLamp} from './swan.js'
import {heads} from './arsenal.js'

const pink=[.732,.402,.282],umber=[.411,.196,.126],rose=[.58,.298,.184]
const ivory=[.79,.779,.69],chalk=[.764,.669,.546],copper=[.206,.061,.032]
const enamel=[.019,.037,.098],wood=[.124,.075,.039]
const bar=(b,f,u,w,y,h,d,z,col)=>b.prism('solid',f,u-w/2,u+w/2,y,h,d,z,col)
const u1=[2.862,5.307,10.168,14.79,18.245,21.425,24.564,27.662,31.207,35.154]
const u2=[3.12,6.066,8.997,11.931,14.912,17.886,20.82]
const u3=[2.31,4.954,7.654,10.368,13.067,15.786,18.514,21.23,24.068]
const u4=[2.886,5.537,8.119,10.447,13.204,16.44,19.946,23.103,26.278,29.65]
// Each opening is cut out of the measured wall plane. The masonry on
// both sides of a corner therefore meets behind the pipe, not in front.
function fill(b,k,y,h,items){
  let left=0
  const done=(a,c,lo,hi)=>{
    if(c-a>.0001&&hi-lo>.0001)panel(b,k,a,c,lo,hi)
  }
  for(const [u,w,t,v,kind]of items){
    const a=u-w/2,c=a+w
    if(a<left-.001||c>axes[k].w+.0001||t<y||v>h+.001)throw Error('Arsenal opening '+[k,u,w,y,h,t,v])
    done(left,a,y,h)
    done(a,c,y,t)
    done(a,c,v,h)
    left=c
    if(kind==='gate')portal(b,axes[k],u,w,t,v)
    else casement(b,axes[k],u,w,t,v,kind)
  }
  done(left,axes[k].w,y,h)
}
function casement(b,f,u,w,t,h,kind){
  const blind=kind==='blind',door=kind==='door',small=kind==='low',upper=kind==='high'
  const ancient=kind==='iron'||kind==='leaf',louver=kind==='vent'
  const depth=blind?-.031:door?-.181:ancient?-.25:small?-.139:-.124
  const a=u-w/2,c=a+w,col=ancient?[.481,.432,.326]:umber
  for(const x of [a,c])b.face('render',f(x,t),f(x,h),f(x,h,depth),f(x,t,depth),col)
  for(const y of [t,h])b.face('render',f(a,y),f(c,y),f(c,y,depth),f(a,y,depth),y===h?col:ash)
  if(blind){
    b.panel('render',f,a,c,t,h,depth,pink)
    return
  }
  const d=depth+.025
  const rail=(x,z,l,r,colour=ivory)=>bar(b,f,x,z,l,r,d-.012,d+.033,colour)
  b.panel(louver||door?'solid':'courtPane',f,a,c,t,h,depth,door?ivory:louver||ancient?shadow:glass)
  if(ancient){
    for(const side of [-1,1])rail(u+side*w*.48,.051,t,h,wood)
    for(const y of [t+.063,h-.034])rail(u,w,y-.027,y+.027,wood)
    if(kind==='leaf'){
      for(let i=-3;i<4;i++)rail(u+i*w/8,.013,t,h,wood)
      for(const y of [t+.18,h-.168])rail(u,w,y,y+.086,wood)
      rail(u-.323,.121,t+.897,t+.94,lead)
    }else{
      for(let i=-3;i<4;i++)rail(u+i*w/8,.016,t,h,iron)
      for(let i=1;i<9;i++)rail(u,w,mix(t,h,i/9)-.009,mix(t,h,i/9)+.011,iron)
    }
  }else if(louver){
    for(let i=0;i<9;i++){
      const l=mix(t,h,i/9)
      rail(u,w,l,l+.027,ash)
    }
  }else{
    const divided=door||upper||kind==='cross'
    for(const j of divided?[-1,0,1]:[-1,1])
      rail(u+j*(w*.5-.019),j===0?.061:.041,t,h)
    const bars=upper?[0,.237,.489,.724,1]:divided?[0,.571,1]:[0,1]
    for(const v of bars){
      const y=mix(t,h,v),r=v===.724||v===.571?.033:.016
      rail(u,w,y-r,y+r)
    }
    if(door){
      rail(u-.063,.025,t+.808,t+1.028,lead)
      rail(u-.121,.139,t+1.,t+1.027,lead)
    }
  }
  if(!ancient&&!louver)bar(b,f,u,w+.098,t-.038,t+.006,depth-.015,.056,lead)
  if(upper){
    for(const i of [-1,1]){
      const x=u+i*(w+.072)*.5
      bar(b,f,x,.072,t-.049,h+.092,-.014,.031,pink)
      bar(b,f,x+i*.033,.018,t-.06,h+.119,.026,.054,rose)
    }
    bar(b,f,u,w+.154,h,h+.064,-.011,.057,rose)
    bar(b,f,u,w+.186,h+.067,h+.094,.007,.073,pink)
  }
}
function portal(b,f,u,w,t,h){
  const r=w/2
  const lintel=x=>h-.34*(x*x)/(r*r)
  const under=(x,y,d)=>f(u+x,y,d)
  const edge=(a,c)=>under(a,lintel(a),c)
  b.grid('render',28,1,(s,q)=>under((s-.5)*w,mix(lintel((s-.5)*w),h,q),0),null,pink)
  b.grid('render',28,1,(s,q)=>edge((s-.5)*w,-.266*q),null,umber)
  for(const v of [-r,r])b.face('render',edge(v,0),edge(v,-.271),under(v,t,-.271),under(v,t,0),umber)
  for(let j=0;j<22;j++){
    const a=j*w/22-r+.006,c=a+w/22-.012
    b.face('solid',under(a,t,-.243),under(c,t,-.243),edge(c,-.243),edge(a,-.243),j%3?[.082,.039,.023]:[.064,.031,.019])
  }
  b.panel('solid',f,u-r,u+r,t,h-.039,-.264,shadow)
  for(const j of [-1,1]){
    const x=u+j*w*.25
    for(const y of [t+.168,h-.572])bar(b,f,x,w*.491,y,y+.139,-.26,-.204,wood)
    for(const y of [t+.484,h-.851])bar(b,f,u+j*w*.381,w*.245,y,y+.048,-.227,-.182,iron)
    b.line('solid',f(u+j*.078,t+1.014,-.226),f(u+j*.078,t+1.014,-.113),.036,8,ash)
  }
  b.line('solid',f(u,t,-.198),f(u,h,-.198),.031,6,shadow)
  b.rail('solid',Array.from({length:23},(_,j)=>edge(w*(j/22-.5),.003)),.052,7,rose)
}
function base(b,k,stripe){
  const f=axes[k],a=f.w*.5
  bar(b,f,a,f.w,2.788,3.744,-.041,.043,[.352,.201,.131])
  for(const [lo,hi,d,col]of [[4.186,4.254,.048,umber],[4.24,4.313,.078,wood],[4.312,4.336,.066,lead]]){
    const holes=k==='A1'?[[2.28,3.45],[4.75,5.88],[9.54,10.81],[14.15,15.436],[17.61,18.9],[20.8,22.1],[23.94,25.2],[27.04,28.28]]:
      k==='A2'?[[2.45,3.8],[10.45,13.44]]:k==='A3'?[[6.216,9.1],[15.12,16.45],[23.438,24.64]]:[[12.521,13.89],[25.572,26.9]]
    let last=0
    for(const [p,q]of holes){
      bar(b,f,(last+p)/2,p-last,lo,hi,-.016,d,col)
      last=q
    }
    bar(b,f,(last+f.w)/2,f.w-last,lo,hi,-.016,d,col)
  }
  const [p,q]=heads[k]
  const at=(x,y,d)=>f(x,mix(p,q,x/f.w)+y,d)
  for(const [t,h,d,c]of [[-.423,-.385,.096,rose],[-.385,-.288,.122,pink],[-.287,-.21,.163,rose],[-.21,-.094,.257,pink],[-.094,-.059,.373,umber]])
    b.prism('solid',at,0,f.w,t,h,-.12,d,c)
  if(!stripe){
    bar(b,f,a,f.w,6.37,6.436,0,.097,rose)
    bar(b,f,a,f.w,6.429,6.467,.008,.108,umber)
    return
  }
  const start=k==='A1'?7.932:0
  b.prism('solid',f,start,f.w,6.443,6.715,-.012,.031,chalk)
  for(let j=0;j<8;j++){
    const x=start+j*4.072
    if(x+3.85>f.w)break
    const item=[31,32,33,31,32,33,31,34][j]
    words(b,f,item,x+2.052,6.578,.043,3.667,.246)
    b.post('solid',...f.plan(x+.136,.047),.019,6.561,6.607,5,wood)
    if(j%2===0){
      bar(b,f,x+2.993,.112,6.706,6.771,.025,.211,iron)
      b.panel('lamp',f,x+2.951,x+3.038,6.695,6.719,.202,[.32,.17,.074])
    }
  }
}
function plaque(b,f,u,y=5.39){
  bar(b,f,u,.512,y-.105,y+.113,-.008,.027,enamel)
  for(const j of [-1,1])bar(b,f,u,.498,y+j*.099-.006,y+j*.099+.006,.027,.034,chalk)
  for(const [i,w]of [[0,.361],[1,.27]])bar(b,f,u,w,y+.014-i*.061,y+.029-i*.061,.027,.034,chalk)
}
function corner(b,k){
  const f=axes[k],lawn=k==='A1'
  const upper=lawn?u1.slice(2):u4
  const tall=upper.map((u,j)=>{
    const top=lawn?8.25:mix(8.22,7.982,Math.min(j,5)/5)
    return [u,lawn?1.01:1.054,top-.89,top+.89,'high']
  })
  if(lawn){
    tall.unshift([5.302,1.043,7.387,9.144,'blind'],[8.019,1.005,7.377,9.132,'blind'])
    tall.splice(-1,0,[32.938,1.072,7.347,9.115,'blind'])
  }
  const lower=lawn?[...u1.slice(0,8).map(u=>[u,1.028,4.112,5.754,'door']),
    ...[31.051,32.924,35.288].map(u=>[u,.579,4.845,5.587,'low'])]:
    u4.map((u,j)=>[u,j===4||j===8?1.086:.6,j===4||j===8?3.695:4.801,j===4||j===8?5.49:5.563,j===4||j===8?'cross':'low'])
  if(!lawn)lower.splice(1,0,[4.587,.401,4.84,5.536,'vent'])
  if(!lawn)lower.splice(3,0,[7.397,.363,4.84,5.519,'vent'])
  fill(b,k,2.829,6.467,lower)
  fill(b,k,6.467,10.19,tall)
  base(b,k,true)
  const p=lawn?26.103:9.196
  pipe(b,f,p,9.777,3.777,.089,-.03)
  if(lawn)streetLamp(b,f,32.44,6.325,0)
  for(const u of lawn?[7.87,16.616,23.,29.54,36.19]:[1.136,12.037])plaque(b,f,u)
}
function road(b,k){
  const f=axes[k],front=k==='A2',upper=front?u2:u3
  const low=upper.map((u,j)=>{
    if(j===(front?3:2))return [u,front?2.924:2.786,3.392,6.046,'gate']
    if(front&&j===0||!front&&(j===5||j===8))return [u,1.118,3.57,5.756,'cross']
    if(front&&[2,4].includes(j)||!front&&j<2)return [u,1.094,4.304,5.516,'blind']
    return [u,.916,4.235,5.281,'cross']
  })
  fill(b,k,2.798,6.41,low)
  fill(b,k,6.41,10.412,upper.map(u=>[u,1.076,7.114,9.012,'high']))
  base(b,k,false)
  const y=front?8.421:6.738
  for(const u of front?[.793,20.625]:[3.626,17.139])
    if(u<19)pipe(b,f,u,10.362,3.705,.127,-.068)
  for(const u of front?[9.184,22.608]:[3.688,9.558,16.976])streetLamp(b,f,u,6.397,.031)
}
function opposite(b){
  const f=axes.Y2,g=axes.Y3
  fill(b,'Y2',3.267,6.917,[1.183,3.93,7.659,10.477].map((u,j)=>[u,j?1.087:1.014,4.565,6.329,'iron']))
  fill(b,'Y3',3.272,7.09,[[2.052,1.136,3.914,6.335,'leaf'],[3.927,1.149,3.914,6.335,'leaf']])
  for(const k of ['Y2','Y3']){
    const v=axes[k],[a,c]=heads[k]
    const line=(u,y,d)=>v(u,y+mix(a,c,u/v.w),d)
    b.prism('solid',line,0,v.w,-.224,-.124,-.089,.24,[.581,.438,.304])
    b.prism('solid',line,0,v.w,-.129,-.068,-.102,.289,wood)
  }
  pipe(b,f,.149,6.949,3.973,.106,-.06)
  plaque(b,f,12.203,6.127)
  // The return ends at the untouched party walls.
  for(const [u,p,v]of [[0,[-102.6,-256.1],f],[g.w,[-112.1,-272.75],g]]){
    const top=u===0?6.981:7.849
    b.face('render',v(u,3.27),[p[0],3.27,p[1]],[p[0],top,p[1]],v(u,top),ivory)
  }
}
export function parkWalls(b,s){
  if(s.id==='76126')opposite(b)
  else{
    corner(b,'A1');corner(b,'A4')
    road(b,'A2');road(b,'A3')
    for(const [k,u,x,z,h]of [['A3',0,-101.75,-317.3,10.319],['A4',axes.A4.w,-45.95,-322.4,10.076]]){
      const f=axes[k]
      b.face('render',f(u,2.81),[x,2.81,z],[x,h,z],f(u,h),pink)
    }
  }
}
