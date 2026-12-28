// Malostranské náměstí 262/9, western bay. V111 has eight small eyes.
// The final three can also be surveyed from the oblique view, V112.
// In the older archive the opposite end is partly blocked. Leave its
// coarse representation alone.
import {M,block,band,tint,rgb,metal,iron} from './stone.js'
import {mix} from '../vitus/mesh.js'
const {sin,cos,PI,abs,max}=Math
const stone=rgb(0xb59872),edge=rgb(0xd6b586),shadow=rgb(0x8b694b)
const clay=rgb(0x813c29),back=rgb(0x45372e),copper=rgb(0x3b3531)
export const eyes=[10.7634,11.1949,11.6151,12.0675,12.5169,12.9435,13.4116,13.858]
export const course=x=>27.698+.0293*(x-12.33)

function cut(b,point,n,c,depth){
 for(const t of [0,1])b.grid(M,n,1,(_,v,i)=>point(i,v,t?depth:-.083),null,
     (u,v)=>tint(c,(t?.937:.59)+.068*v+.056*sin(u*PI*9)))
 for(const v of [0,1])b.grid(M,n,1,(_,t,i)=>point(i,v,mix(-.083,depth,t)),null,tint(shadow,v?.87:.71))
}
export function openwork(b,h){
 const F=h.f,l=10.328,w=h.w
 const y=course(12.33)
 const f=(x,t,d=0)=>F(x,t+course(x)-y,d)
 // The long lights have a shallow rounded base and a raised head.
 // Stone bridges between adjacent loops leave the little holes open.
 for(let j=0;j<eyes.length;j++){
  const X=eyes[j],x=((eyes[j-1]??l)+X)*.5,r=.5*(X-(eyes[j-1]??l))
  const at=(i,t,d)=>{
    const a=((i%22)%11)*PI/10,s=(i%22)<11?1:-1
    return f(x+s*(r-.13+.088*t)*cos(a),y-.024+s*(.232+(.094+.084*t)*sin(a)),d)
  }
  cut(b,at,22,tint(stone,1+.079*cos(j*8.3)),.088)
  const eye=(i,t,d)=>{
    const a=i*PI/6,ax=cos(a),ay=sin(a)
    const edge=1/max(abs(ax),abs(ay))
    return f(X+ax*mix(.042,.063*edge,t),y+ay*mix(.043,.074*edge,t),d)
  }
  cut(b,eye,12,stone,.085)
  // Small knee joints to the stone rail at the top and foot.
  const stem=(u,h0,span,w0,c)=>block(b,f,u,w0,h0,h0+span,-.08,.076,c)
  stem(x,y+.344,.055,.144,stone)
  stem(x,y-.451,.057,.145,stone)
 }
 // Return into the end pier above the meeting of the two rainheads.
 const pier=13.91,mid=.5*(pier+w+.17)
 block(b,f,mid,w+.17-pier,y-.459,y+.388,-.125,.066,stone)
 block(b,f,mid+.06,.377,y-.285,y+.345,.063,.229,tint(stone,1.09))
 block(b,f,mid+.06,.394,y-.299,y-.269,.17,.236,shadow)
 block(b,f,mid+.06,.44,y-.42,y-.326,-.015,.166,stone)
 // Lower attic panel. Narrow hollow vents above the coping.
 block(b,f,(l+w)*.5,w-l,h.height-.038,y-.43,-.113,.113,tint(edge,.773))
 const lower=y-.777
 for(let j=0;j<9;j++){
  const x=l+.21+.439*j
  const arc=a=>[x+.12*cos(PI*a),lower+.08*sin(PI*a)]
  b.grid(M,7,1,(u,v)=>f(...arc(u),.114+v*.019),null,shadow)
  b.grid(M,7,1,(u,v)=>{
    const [x,t]=arc(u)
    return f(x,mix(t,lower-.008,v),.117)
  },null,tint(back,.516))
 }
 band(b,f,l,w+.22,[[y+.356,-.096],[y+.357,.137],[y+.381,.214],
  [y+.436,.242],[y+.481,.328],[y+.553,.348],[y+.578,.251],[y+.578,-.183]],stone)
 block(b,f,(w+l+.22)*.5,w-l+.254,y+.569,y+.589,-.191,.366,copper)
 // Pantiles, the iron half-round and the visible stay brackets.
 const pitch=(w+.071-l)/19
 for(let j=0;j<19;j++){
  const x=l+pitch*(j+.5)
  const p=(u,v,t=0)=>f(x+.51*pitch*cos(u*PI),26.998+.079*sin(u*PI)-.134*v-t,.124+.513*v)
  b.grid(M,7,1,(u,v)=>p(u,v),null,tint(clay,1+.224*sin(1.71*j)))
  b.grid(M,7,1,(u,v)=>p(u,1,v*.022),null,shadow)
 }
 b.grid(M,1,9,(u,v)=>f(mix(l,w+.087,u),26.824-.148*sin(v*PI),.526+.136*cos(v*PI)),null,
    (u,v)=>tint(copper,.68+.53*v+.09*cos(15*u)))
 for(let j=0;j<5;j++){
   const x=l+.33+.898*j
   b.rail(M,[[26.128,.038],[26.395,.081],[26.659,.519],[26.716,.624],
     [26.854,.663]].map(([t,d])=>f(x,t,d)),.016,5,iron)
   block(b,f,x,.075,26.135,26.221,.011,.073,metal)
 }
}
