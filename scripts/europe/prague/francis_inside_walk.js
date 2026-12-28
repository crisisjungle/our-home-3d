// Validate the plan against the actual room, including the bases of the
// pilasters, the pulpit stairs and both sides of each bank of benches.
// All cells on the nave floor must be reachable from the real doorway.
export function checkPlan(room){
  const pitch=.06,width=372,rows=304,z0=-9.12
  const cells=new Uint8Array(width*rows)
  const ok=i=>cells[i]===1
  const x=i=>pitch*(i%width),z=i=>pitch*Math.floor(i/width)+z0
  let n=0
  for(let i=0;i<cells.length;i++){
    if(!room.canWalk(x(i),z(i)))continue
    if(room.ground(x(i),z(i))!==0)throw Error('Unexpected step at '+[x(i),z(i)])
    cells[i]=1
    n++
  }
  const queue=[width*(rows/2)+10]
  cells[queue[0]]=2
  for(let j=0;j<queue.length;j++){
    const i=queue[j]
    for(const v of [i+1,i-1,i+width,i-width]){
      if(ok(v)){cells[v]=2;queue.push(v)}
    }
  }
  const lost=[]
  for(let i=0;i<cells.length;i++){
    if(ok(i)&&lost.length<4)lost.push([+x(i).toFixed(2),+z(i).toFixed(2)])
  }
  const radius=.18
  let near=0,first={}
  function segment(a,c,key){
    const dx=c[0]-a[0],dz=c[1]-a[1]
    const minX=Math.max(0,Math.floor((Math.min(a[0],c[0])-radius)/pitch))
    const maxX=Math.min(width-1,Math.ceil((Math.max(a[0],c[0])+radius)/pitch))
    const minZ=Math.max(0,Math.floor((Math.min(a[1],c[1])-radius-z0)/pitch))
    const maxZ=Math.min(rows-1,Math.ceil((Math.max(a[1],c[1])+radius-z0)/pitch))
    const den=dx*dx+dz*dz
    for(let r=minZ;r<=maxZ;r++){
      for(let k=minX;k<=maxX;k++){
        const i=r*width+k
        if(cells[i]!==2)continue
        const u=x(i)-a[0],v=z(i)-a[1]
        const t=den>1.e-9?Math.max(0,Math.min(1,(u*dx+v*dz)/den)):0
        if((u-t*dx)**2+(v-t*dz)**2>=radius*radius)continue
        cells[i]=3
        first[key]??=[+x(i).toFixed(2),+z(i).toFixed(2)]
        near++
      }
    }
  }
  for(const mesh of room.group.children){
    if(!mesh.geometry)continue
    const p=mesh.geometry.attributes.position.array,f=mesh.geometry.index.array
    for(let j=0;j<f.length;j+=3){
      const i=f[j]*3,v=f[j+1]*3,k=f[j+2]*3
      const lo=Math.min(p[i+1],p[v+1],p[k+1]),hi=Math.max(p[i+1],p[v+1],p[k+1])
      if(lo>1.79||hi<.15||hi-lo<1.e-5)continue
      for(const h of [.15,.47,.93,1.46,1.79]){
        if(h<lo||h>hi)continue
        const pair=[]
        for(const [a,b] of [[i,v],[v,k],[k,i]]){
          if((p[a+1]<=h)===(p[b+1]<=h))continue
          const t=(h-p[a+1])/(p[b+1]-p[a+1])
          pair.push([p[a]+(p[b]-p[a])*t,p[a+2]+(p[b+2]-p[a+2])*t])
        }
        if(pair.length===2)segment(pair[0],pair[1],mesh.name)
      }
    }
  }
  if(near||n!==queue.length)throw Error('Walking collision '+JSON.stringify({n,near,first,unreachable:n-queue.length,lost}))
  return n
}
