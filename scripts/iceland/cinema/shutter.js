// Stratified time, film gate and lens. Start with a Latin hypercube, then
// exchange entries to avoid clumping in any projection (especially x vs y).
// Holding the pattern fixed avoids boiling in a long, slowly moving shot.
const saved=new Map()
export function sequence(n,depth){
 const key=n+(depth?'d':'f')
 if(saved.has(key))return saved.get(key)
 let state=2179+n
 const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
 const points=Array.from({length:n},(_,i)=>[(i+.5)/n-.5])
 const coord=i=>points[i][0]
 const wrap=d=>Math.min(1-Math.abs(d),Math.abs(d))**2
 const rank=Array.from({length:n},(_,i)=>i)
 for(let j=1;j<(depth?5:3);j++){
    for(let i=n-1;i>0;i--){
       const q=Math.floor(random()*(i+1)),a=rank[i];rank[i]=rank[q];rank[q]=a
    }
    const dist=Array.from({length:n},(_,i)=>Array.from({length:n},(_,q)=>
        points[i].map((x,k)=>wrap(x-points[q][k]))))
    function cost(i,q,r){
      let energy=0
      for(let a=0;a<n;a++)if(a!==i&&a!==q){
        const d=wrap(coord(r)-coord(rank[a]))
        for(let m=0;m<j;m++){
          const w=j===2&&m===1?5:1
          const s=dist[i][a][m]+d
          energy+=w/(s*s)
        }
      }
      return energy
    }
    if(n>2)for(let k=0;k<52*n;k++){
      const i=Math.floor(random()*n),q=Math.floor(random()*n)
      if(i===q)continue
      const a=rank[i],b=rank[q]
      if(cost(i,q,a)+cost(q,i,b)>cost(i,q,b)+cost(q,i,a)){
        rank[i]=b;rank[q]=a
      }
    }
    points.forEach((p,i)=>p.push(coord(rank[i])))
 }
 if(depth)for(const p of points){
    const u=p[3]*2,v=p[4]*2
    if(!u&&!v)continue
    const first=Math.abs(u)>Math.abs(v),r=first?u:v
    const theta=first?Math.PI*.25*v/u:Math.PI*(.5-.25*u/v)
    p[3]=r*Math.cos(theta);p[4]=r*Math.sin(theta)
 }
 saved.set(key,points);return points
}
