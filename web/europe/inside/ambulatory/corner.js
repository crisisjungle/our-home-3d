// The outer return of the north sacristy. The west half is recorded in
// plates 3447 and 3448, the exposed east edge in the walk at 38:49.
// Coordinates are measured east from x=136 and in from the wall z=-19.2.
// Base fillets follow the opposite respond; the carved breaks do not.
const seams=[
  [.327,-.012],[.418,.234],[.566,.706],[.829,.982],[1.175,1.153],
  [1.369,1.127],[1.612,1.041],[1.821,.938],[1.926,.941]
]
const swelling=[.031,.085,.072,.093,.042,.069,.038,.029]
const bands=[
 [0,1.28,.58],[.158,1.274,.79],[.195,1.255,1.13],[.239,1.185,.61],
 [.281,1.151,.82],[.32,1.191,.62],[.363,1.245,.85],[.413,1.251,.98],
 [.463,1.224,1.13],[.534,1.165,1.27],[.61,1.071,.875],[.732,1.02,.76],
 [.806,1.063,.82],[.845,1.109,.72],[.91,1.12,1.06],[.966,1.067,1.25],
 [1.013,.994,.61],[1.063,1.006,.9],[1.105,1.043,.94],[1.129,1.045,1.11],
 [1.173,1.004,.95],[1.223,.991,.84],[1.254,1,.86],[2.284,1,1],
 [3.84,1,1.018],[4.62,1,1.023],[7.33,1,.96],[14.73,1,.9],[20.74,1,.817],
 [21.56,1,.74],[21.589,1.104,.74],[21.742,1.136,1.1],[21.924,1.077,.72],
 [22.15,1.11,.83],[23.2,1.216,1.15],[23.448,1.28,.843],[23.62,1.291,.55],
 [23.634,.01,.32]
]
function onBend(i,u){
  const a=seams[i],b=seams[i+1],dx=b[0]-a[0],dd=b[1]-a[1]
  const sin=Math.sin(Math.PI*u)
  const offset=swelling[i]*sin/Math.hypot(dx,dd)
  return [a[0]+dx*u-dd*offset,a[1]+dd*u+dx*offset,.695+.326*Math.pow(sin,.39)]
}
const contour=Array.from({length:8*10+1},(_,j)=>{
  const i=Math.min(7,Math.floor(j/10))
  return onBend(i,j/10-i)
})
function transformed(x,d,t){return [136.782+(x-.782)*t,d*t-19.2]}
const base=contour.map(([x,d])=>transformed(x,d,1.28))
export function cornerBlocks(x,z){
  if(z> -17.21||x<135.68||x>138.82)return false
  // Both wall planes already exclude the back half.
  for(let i=1;i<base.length;i++){
    const [a,b]=base[i-1],[c,d]=base[i],dx=c-a,dz=d-b
    const q=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    if((x-a-dx*q)**2+(z-b-dz*q)**2<.327**2)return true
    if(a<=x&&x<c&&z<b+dz*(x-a)/dx)return true
  }
  return false
}
export function northTurn(k){
  let t=0
  const strip=contour.map(([x,d,g],i)=>{
    if(i)t+=Math.hypot(x-contour[i-1][0],d-contour[i-1][1])
    return [x,d,g,t]
  })
  k.grid('pierAshlar',80,bands.length-1,(u,v)=>{
    const [y,r,j]=bands[Math.round(v*(bands.length-1))]
    const [x,d,g,len]=strip[Math.round(u*80)]
    const [X,Z]=transformed(x,d,r)
    return [X,y,Z,.609+len/10.4,y/7.15,g*j*.882]
  })
  // Thin dark bed joints run around each shaft at a different elevation.
  for(const [i,heights] of [[1,[2.99,4.086,5.182]],[2,[2.781,4.223,5.603]],[3,[2.902,4.111,5.229]]]){
    for(const y of heights)k.rib('iron',Array.from({length:11},(_,j)=>{
      const [x,d]=onBend(i,j*.1),[X,Z]=transformed(x,d,1.001)
      return [X,y,Z]
    }),.006,0x62544a,4)
  }
}
