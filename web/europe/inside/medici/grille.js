// Each half of the gate carries a centre ornament bearing the linked
// rings. In 183 the middle seam is just left of the altar axis.
import {p,both,dark,brass} from './stone.js'
import {line,tau} from '../stone.js'

export function grille({rod,turn,slab,face}){
  const d=p.grille,x=p.gateX,w=p.hinge,Y=p.lip
  const x0=x-4*w,x1=x+4*w
  const iron=0x34302b,bronze=0x655034
  const beam=(y,h,W,c,L=x0,R=x1,m='iron')=>slab(L,R,y,y+h,d-W,d+W,c,m)
  const sweep=(pts,r,c=iron,m='iron',s=5)=>rod(pts.map(([l,h,z=0])=>[l,h,d+z]),r,c,m,s)
  for(const [y,h,W,c]of [[.021,.077,.042,iron],[.105,.016,.032,dark],
      [Y-.249,.032,.046,iron],[Y-.217,.009,.039,bronze],
      [Y-.093,.061,.054,iron],[Y-.032,.032,.064,bronze]]){
    beam(y,h,W,c)
  }
  sweep([[x0,Y-.006,.057],[x1,Y-.006,.057]],.009,brass,'gold',6)
  for(const id of [-4,-2,0,2,4]){
    const t=x+id*w,a=id===0?.042:.037
    beam(.014,Y-.105,.049,iron,t-a,t+a)
    for(const s of both){
      const q=t+s*(a-.006)
      sweep([[q,.016,.054],[q,Y-.093,.054]],.004,bronze)
    }
    if(id===0)beam(.016,Y-.101,.056,iron,t-.008,t+.008)
    for(const s of both){
      if(Math.abs(id+s)>4)continue
      const u=t+s*(a+.062)
      for(const dx of both)sweep([[u+dx*.061,.108],[u+dx*.061,Y-.249]],.006)
      for(const y of [.264,.55])for(const dx of both){
        sweep(line(12,t=>{
          const ang=1.23*t*tau,r=.039*(1-.86*t)
          return [u+dx*(.019+Math.sin(ang)*r),y+.082*Math.cos(ang)*(1-.77*t)]
        }),.006)
      }
    }
  }
  for(const id of [-3,-1,1,3]){
    const t=x+id*w
    for(let i=0;i<6;i++){
      const u=t+(i-2.5)*(2*w-.446)/5
      turn(u,d,[[.093,.031],[.122,.042],[.151,.038],[.424,.02],[.586,.015],
        [.604,.022],[.619,.022],[.631,.017],[Y-.303,.023],[Y-.29,.031],[Y-.247,.031]],iron,'iron',7)
    }
    const a=Y-.151
    for(const j of [-3,-2,-1,1,2,3]){
      const s=Math.sign(j)
      const b=t+j*.185
      sweep(line(17,z=>{
        const theta=tau*z*1.196,r=.061*(1-.842*z)
        return [b-s*r*Math.cos(theta),a+r*Math.sin(theta)]
      }),.008)
      sweep([[b-s*.06,a],[b-s*.09,a-.026],[b-s*.114,a-.053],[b-s*.146,a-.068]],.007)
    }
    const ring=(x,y,r,z,color)=>sweep(line(16,t=>[x+r*Math.sin(t*tau),y+r*Math.cos(t*tau),z]),.008,color,'gold')
    ring(t,a,.063,.004,bronze)
    face('crest',t-.044,t+.044,a-.045,a+.045,d+.017,1.15)
    for(const j of [0,1,2])ring(t+Math.sin(j*tau/3)*.021,a+Math.cos(j*tau/3)*.021,.025,.023,brass)
  }
  // Short side returns to the wall piers and the rear rope (2013).
  for(const s of both){
    const u=x+4*w*s
    const end=u+s*.51
    for(const y of [.091,Y-.203,Y-.049])
      sweep([[u,y],[end,y,-.373]],.024,iron)
    for(const t of [.23,.5,.77,.997])sweep([[u+s*.51*t,.089,-.373*t],[u+s*.51*t,Y-.054,-.373*t]],.017)
  }
  sweep(line(20,t=>[2.016+.312*t,.768-.244*Math.sin(Math.PI*t),-t*(d-.596)]),.013,bronze,'oak')
  turn(2.328,.587,[[.033,.068],[.097,.017],[.782,.017],[.812,.031],[.846,.009]],bronze,'iron',7)
}
