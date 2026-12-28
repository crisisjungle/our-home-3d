import {frame,mix,lerp} from '../vitus/mesh.js'
import {axes,local,iron,ash,sill,timber,lead} from './skin.js'
import {standard} from './museum.js'
import {courtPoint} from './court.js'

// The bench line, the three pole bearings and the tree junctions come
// from the city panorama. Height/azimuth constrain only two dimensions.
// The 2023 crown and the April plan resolve the depth of the tree bed.
const {Q1:q,W2,W3}=axes
const fix=(f,u,v)=>{
  const [x,z]=f.plan(u,v)
  const y=courtPoint(x,z)
  if(!Number.isFinite(y))throw Error('Cihelná furnishing off pavement '+[x,z])
  return [x,y,z]
}
const along=frame([-93.85,-169.65],[-98.024,-173.371])
const trunk=[-97.189,-170.593]
const facing=frame(trunk,[-97.912,-171.288])
const bark=[.096,.059,.033],black=[.023,.018,.016],wood=[.315,.211,.111]
const seat=[.368,.305,.238]
const baseP=fix(q,5.113,11.826)
const highP=fix(q,9.474,17.064)
const shopP=fix(W3,18.37,2.393)
const lowP=fix(q,8.324,8.846)
export const standards=[[baseP,1.012],[highP,1.018],[shopP,1.036],[lowP,.95]]
export const bulbs=[...standards.map(([[x,y,z],h])=>[x,y+h*3.526,z]),W2(9.246,10.474,-.06)]
const roll=[[.018,2.647],[2.831,5.563]]
function benches(b){
  for(const [a,c] of roll){
    const h=7.429
    for(let i=0;i<6;i++){
      const z=-.227+i*.078
      b.prism('joinery',along,a,c,h-.052,h,z,z+.067,i%3===1?sill:seat)
    }
    for(const p of [a+.161,(a+c)/2,c-.168]){
      b.prism('solid',along,p-.029,p+.029,h-.089,h-.044,-.236,.24,black)
      for(const sign of [-1,1]){
        const v=.172*sign
        const [x,y,z]=fix(along,p,v)
        b.post('solid',x,z,.05,y-.018,y+.019,6,black)
        b.line('solid',along(p,y,v),along(p,h-.068,v*.746),.026,6,iron)
      }
      if(p===(a+c)/2){
        const turn=t=>along(p,h-.011+.058*Math.sin(t),.236*Math.cos(t))
        b.rail('solid',Array.from({length:11},(_,j)=>turn(j*Math.PI/10)),.016,6,black)
      }
    }
  }
}
function rail(b){
  const at=(x,y,z)=>facing(x,y,z)
  for(const u of [-.291,.291]){
    const [x,y,z]=fix(facing,u,0)
    b.post('solid',x,z,.047,y-.05,8.933,7,black)
  }
  b.line('solid',at(-.419,8.908,0),at(.415,8.908,0),.052,6,black)
}
const seed=(n=291)=>{
  let k=n
  return ()=>{k=(Math.imul(k,1664525)+1013904223)>>>0;return k/4294967296}
}
// Lift the changing outline of the leader and its principal forks out
// of the corrected east-facing view. Offset the smaller branches in
// depth and taper the stems. The individual twigs are inferred.
function sapling(b,tips,tall){
  const rng=seed()
  const at=(x,y,z=0)=>facing(x*tall,6.937+(y-6.937)*tall,z*tall)
  const lead=[[.0,6.853],[.008,8.782],[-.013,9.581],[-.016,10.281],[-.079,10.768],[-.164,11.335],[-.243,11.956]]
  const line=(a,c,width,batch=b)=>batch.line('solid',a,c,width*Math.sqrt(tall),5,bark)
  const points=lead.map(([x,y],i)=>at(x,y,.021*Math.sin(i)))
  for(let i=1;i<points.length;i++)line(points[i-1],points[i],.067-.009*i)
  const forks=[[1,-.86,9.64,.06],[1,.782,9.805,-.105],[2,-.895,10.27,.23],
    [2,1.105,10.682,-.06],[2,.134,11.093,.443],[3,-.812,10.99,.068],
    [3,.863,10.897,.317],[4,-.612,11.407,-.336],[4,.555,11.432,.107],
    [5,-.474,11.65,.056],[5,.234,11.75,-.03]]
  for(let r=0;r<3;r++){
    for(const [i,x,y,z]of forks){
      const angle=2.0944*r
      const e=at(x*Math.cos(angle)-z*Math.sin(angle),y-(r===1?.113:0),z*Math.cos(angle)+x*Math.sin(angle))
      let p=points[i]
      for(let j=1;j<=5;j++){
        const t=j/5,tip=lerp(points[i],e,t)
        tip[1]-=t*(1.-t)*.969
        tip[0]+=(rng()-.5)*.073
        line(p,tip,(.024-j*.003)*(1.136-.079*i))
        if(j>1){
          for(let k=0;k<3;k++){
            const a=lerp(p,tip,k/3),h=(.119+.183*rng())*tall
            const q=[a[0]+(rng()-.5)*h*2,a[1]+h*.672,a[2]+(rng()-.5)*h*2]
            const c=[q[0]+(rng()-.5)*h,q[1]+h*.53,q[2]+(rng()-.5)*h]
            line(a,q,.0063,tips);line(q,c,.0041,tips)
          }
        }
        p=tip
      }
    }
  }
}
// The planting along the bench and the separate bed behind the shop
// stay on their own grades. The photographs only resolve the outline.
const bed=frame(W3.plan(13.226,1.597),W3.plan(20.533,2.91))
function green(b,small,f,a,c,d,rise,width,source){
  const rng=seed(source)
  const fill=[[.034,.051,.017],[.052,.062,.022],[.026,.044,.016],[.07,.088,.031]]
  for(let j=0;j<Math.ceil((c-a)*44);j++){
    const u=mix(a,c,rng()),v=d+(rng()-.5)*width
    const [x,y,z]=fix(f,u,v)
    const h=y+rise*(.687+rng()*.407)
    const t=f(u+(rng()-.5)*.151,h,v+(rng()-.5)*.168)
    b.line('solid',[x,y-.052,z],t,.0062,4,bark)
    for(let k=0;k<8;k++){
      const angle=rng()*Math.PI*2,e=t[0]+Math.cos(angle)*.123,w=t[2]+Math.sin(angle)*.123
      const point=[e,h-.208*rng(),w],l=(k>3?.081:.132)*(rise+.591),color=fill[k%4]
      const batch=k>3?small:b
      batch.face('solid',point,[e+l,h+.012,w],[e+l*.813,h+.063,w-l*.375],[e-.03,h-.092,w-l*.625],color)
    }
  }
}
function benchPlanters(b,small){
  for(const [a,c]of [[-.134,1.126],[1.14,2.676],[2.692,4.126],[4.14,5.844]]){
    const level=7.203
    b.prism('render',along,a,c,6.669,level,-1.052,-.496,ash)
    b.prism('dress',along,a-.008,c+.008,level-.069,level+.037,-1.088,-.46,ash)
    b.prism('solid',along,a,c,level+.035,level+.046,-1.031,-.509,bark)
  }
  green(b,small,along,-.021,5.687,-.751,.642,.477,433)
}
// The panorama from inside the gate predates the timber benches.
// The mason's seat and all three menu displays share the same edge.
export const parapet=frame([-98.076,-174.138],[-95.061,-169.713])
const display=(u,d,r)=>frame(parapet.plan(u,d),parapet.plan(u+Math.cos(r),d+Math.sin(r)))
const menu=display(1.253,.886,.793)
const special=display(2.77,1.397,1.345)
const placard=display(3.367,2.488,.874)
const boards=[[menu,.498,.263,8.312],[special,.36,.077,8.339],[placard,.316,.317,7.912]]
export function seatingYard(b,small,old,offer){
  if(!old){benches(b);benchPlanters(b,small);return}
  const f=parapet
  b.prism('render',f,0,f.w,6.418,7.442,0,.224,[.552,.46,.339])
  b.prism('dress',f,-.007,f.w+.011,7.436,7.48,-.012,.24,[.091,.083,.074])
  const pebbles=seed(716)
  const surface=(s,t)=>{
    const u=.028+s*3.947,d=.222+t*1.542
    const p=fix(f,u,d)
    p[1]+=.018
    return p
  }
  b.grid('solid',14,4,surface,null,[.127,.096,.067])
  b.prism('dress',f,.025,3.919,6.752,6.974,1.714,1.779,ash)
  const colors=[[.271,.22,.182],[.247,.206,.171],[.076,.053,.029],bark,[.286,.195,.123],[.185,.125,.073]]
  for(let i=0;i<3568;i++){
    const [x,y,z]=surface(pebbles(),pebbles())
    const d=.007+pebbles()*.019
    small.face('solid',[x-d,y,z-d],[x-.001,y+d*.391,z+.01],[x+d,y,z+d],[x+.005,y+.005,z-.014],colors[i%6])
  }
  green(b,small,f,1.736,2.703,.721,.408,.493,434)
  green(b,small,f,3.832,5.182,2.274,.686,.804,681)
  const brass=[.28,.228,.13],cream=[.76,.726,.627]
  for(const p of [-.118,.118]){
    const [x,h,z]=fix(menu,p,0)
    b.post('solid',x,z,.029,h-.092,8.077,7,ash)
  }
  const slope=(u,v,d=0)=>menu(u,8.051+v*.685+d*.728,-v*.728+d*.685)
  b.face('solid',slope(-.48,-.32),slope(.48,-.32),slope(.48,.32),slope(-.48,.32),brass)
  const rect=(a,c,y,h,d,color)=>b.face('solid',slope(a,y,d),slope(c,y,d),slope(c,h,d),slope(a,h,d),color)
  rect(-.41,.41,-.229,.258,.014,black)
  rect(-.351,.352,-.216,.22,.016,cream)
  rect(-.143,.151,.169,.187,.021,black)
  // The price list cannot be read. Preserve only its column layout.
  for(let i=0;i<10;i++){
    const v=.121-.0331*i
    for(const c of [-.311,.014]){
      rect(c,c+.129+.078*Math.sin(i*1.32)**2,v,v+.006,.019,ash)
      rect(c+.237,c+.276,v,v+.006,.019,ash)
    }
  }
  const oak=[.279,.135,.039],slate=[.059,.05,.031]
  b.prism('joinery',special,-.304,.304,7.11,8.31,-.028,.034,slate)
  for(const p of [-.308,.308])b.prism('joinery',special,p-.021,p+.021,6.88,8.334,-.037,.059,oak)
  for(const v of [7.124,8.32])b.prism('joinery',special,-.326,.328,v-.019,v+.019,-.032,.06,oak)
  offer(b,(u,h)=>special(u,h,.039),8.191)
  const rng=seed(993)
  for(let j=0;j<6;j++){
    const h=8.059-j*.102
    for(let i=0;i<2;i++){
      const p=i?.172:-.25,n=i?6:16+Math.floor(rng()*9)
      for(let t=0;t<n;t++){
        const x=p+.0139*t
        small.line('solid',special(x,h-.008,.039),special(x+.008,h+.016*rng(),.039),.0038,4,cream)
      }
    }
  }
  for(const side of [-1,1]){
    const p=(x,t)=>placard(x,7.876-.955*t,side*(.021+.253*t))
    for(const x of [-.179,.179])b.line('joinery',p(x,0),p(x,1),.019,5,wood)
    b.face('render',p(-.179,0),p(.179,0),p(.179,.831),p(-.179,.831),wood)
  }
  const icon=(u,v)=>placard(u,7.876-.955*v,.046+.253*v)
  b.face('solid',icon(-.131,.186),icon(.13,.186),icon(0,.071),null,cream)
  for(const x of [-.088,0,.088])b.line('solid',icon(x,.219),icon(x,.39),.019,5,cream)
  b.face('solid',icon(-.163,.444),icon(.163,.444),icon(.163,.763),icon(-.163,.763),cream)
}
function shrubs(b,small){
  green(b,small,bed,0,7.254,-.951,.914,1.348,694)
  green(b,small,bed,.094,7.1,.111,.704,.944,313)
  // Short ventilator in front of the three-storey wall.
  const vent=axes.H6,p=2.415
  b.prism('render',vent,p-.708,p+.707,6.233,7.597,.183,1.179,ash)
  b.prism('solid',vent,p-.784,p+.779,7.587,7.68,.115,1.231,iron)
  for(let i=0;i<11;i++){
    const v=6.816+i*.069
    b.prism('solid',vent,p-.528,p+.519,v,v+.046,1.167,1.205,black)
  }
}
export function garden(b,small){
  for(const [p,s] of standards)standard(b,p,s)
  shrubs(b,small)
}
export function branches(b,small,summer){
  sapling(b,small,summer?1.704:1)
  if(!summer)rail(b)
}
const [u,v]=local(along,[...facing(0,0)])
export function gardenTop(x,z,pad=0,old=false){
  if(x< -103.4||x> -80.1||z< -208.1||z> -162.3)return -Infinity
  let value=-Infinity
  for(const [[a,y,c],s]of standards)if((x-a)**2+(z-c)**2<(.136+pad)**2)value=Math.max(value,y+s*4.065)
  const [a,r]=local(along,[x,0,z])
  if(old){
    const [u,d]=local(parapet,[x,0,z])
    if(u>=-pad&&u<parapet.w+pad&&d>-.014-pad&&d<1.724+pad)value=Math.max(value,d<.241?7.46:7.17)
    if(u>3.71-pad&&u<5.32+pad&&d>1.683-pad&&d<2.822+pad)value=Math.max(value,7.73)
    for(const [f,w,h,y]of boards){
      const [u,v]=local(f,[x,0,z])
      if(Math.abs(u)<w+pad&&Math.abs(v)<h+pad)value=Math.max(value,y)
    }
  }
  else if(a>=-.13-pad&&a<5.836+pad&&r> -1.083-pad&&r<.254+pad)value=Math.max(value,r<-.446?7.72:7.481)
  if((a-u)**2+(r-v)**2<(.328+pad)**2)value=Math.max(value,11.968)
  const [m,n]=local(bed,[x,0,z])
  if(m> -pad&&m<7.31+pad&&n> -1.854-pad&&n<.598+pad)value=Math.max(value,7.884)
  return value
}
