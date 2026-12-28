// V25 only. See scripts/europe/tecla/damasceno.py and the corresponding
// HiMeTop photographs. The two lower physicians at either side and the
// higher pair in the middle are NOT in the same row. An unbroken panel
// of St John offering his works to the Virgin survives under the middle.
const pi=Math.PI
const line=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const loop=(x,y,r,n=20)=>line(n,t=>[x+r*Math.sin(2*pi*t),y+r*Math.cos(2*pi*t)])
const lancet=(x,y,w,h)=>line(14,t=>{
  const a=t*2-1
  return [x+w*a,y+h*Math.sqrt(Math.max(0,1-Math.abs(a)*.87-a*a*.13))]
})
export function trace25(b,stone,iron,level){
  const {width:w,step,bottom,apex,height}=b
  const y=h=>bottom+height*h/20.98
  const edge=(pts,rad=.027,d=.037,s=1)=>stone(pts,d,rad,s)
  const band=(pts,rad=.019)=>iron(pts,.069,rad)
  const centre=apex-height*b.centre,rose=w*b.radius
  edge(loop(0,centre,rose,level>1?32:18),.053)
  if(level>1){
    edge(loop(0,centre,rose+.074,36),.031,.178,2)
    for(let i=0;i<3;i++){
      const a=i*2*pi/3
      edge(loop(Math.sin(a)*.54*rose,centre+Math.cos(a)*.54*rose,.447*rose,22),.031)
    }
    // No bars pass through the physician pairs or the three flowers.
    for(let i=1;i<16;i++){
      if(i>5&&i<9)continue
      const h=y(i*1.14)
      band([[-w/2,h],[w/2,h]])
    }
    band([[-.403*step,y(6.84)],[.403*step,y(6.84)]])
  }
  for(let j=-1;j<=1;j++){
    const x=j*step,base=j?5.7:6.84
    const high=y(j?17.846:17.731)
    edge(lancet(x,high,.407*step,.455*step),.046)
    if(level===1)continue
    for(const s of [-1,1]){
      const l=x+s*.204*step
      const h=y(base+.391)
      edge(lancet(l,h,.185*step,.268*step),.016,.011)
      // Upper trilobate lights and the small wing along each spine.
      const u=x+s*.369*step
      const start=j?7.82:8.945,end=j?9.057:10.196
      edge([[u,y(start)],[x+s*.179*step,y(start+.475)],
        [x+s*.112*step,y(end-.053)]],.021,.019)
    }
    edge([[x,y(base)],[x,y(base+.428)]],.017,.011)
    const cy=y(base+(j?.983:1.01)),r=.151*step
    const cx=x+(j===-1?.037:j===1?-.026:0)*step
    edge(loop(cx,cy,r*.452,13),.01,.011)
    // The photographs show three lobes with a red centre in the
    // higher opening, and blue centres on the two flanking flowers.
    for(let i=0;i<3;i++){
      const t=i*2*pi/3
      const p=line(20,f=>{
        const a=2*pi*f
        const d=.209*step+.151*step*Math.cos(a)
        const e=.139*step*Math.sin(a)
        return [cx+d*Math.sin(t)+e*Math.cos(t),cy+d*Math.cos(t)-e*Math.sin(t)]
      })
      edge(p,.011,.014)
    }
  }
}
