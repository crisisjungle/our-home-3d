// The outlet test follows the water after release. Here trace the last
// shallow approach to the upper fall over actual rock triangles. Crossing
// diagonally through two corners does not count as a connected stream.
const assert=require('node:assert/strict')
const {bounds:{W,H},surfaces,channel,textures}=require('../scripts/iceland/reconstruction/brink-scan.cjs')
assert.equal(surfaces.length,3)
for(let i=1;i<textures.length;i++)for(let j=0;j<i;j++)
  assert(!Buffer.from(textures[i]).equals(textures[j]),'Level changed but flow did not')
for(const [stage,[z,t,mix,,active]] of surfaces.entries()){
  const cells=textures[stage]
  assert.equal(cells.length,W*H*4)
  const depth=z.map((a,i)=>a-channel[i])
  let count=0,known=0,along=0,across=0
  for(let i=0;i<depth.length;i++){
    const weight=cells[i*4+3]/255
    if(depth[i]<.019||mix[i]<.61||t[i]>-.08)continue
    count++
    if(weight<.55)continue
    known++
    along+=cells[i*4]-128
    across+=Math.abs(cells[i*4+1]-128)
  }
  assert(known>.81*count&&known>2000,'Missing estimated current above lip')
  assert(along>known*6&&across>known*3,'Upstream current should turn around the basalt')
  for(const threshold of [.001,.019,.039]){
    const reached=new Uint8Array(z.length)
    const queue=[]
    function push(i){
      if(!reached[i]&&depth[i]>threshold&&z[i]>17.8){
        reached[i]=1
        queue.push(i)
      }
    }
    for(let i=0;i<z.length;i++)if(mix[i]<.061||i%W<2)push(i)
    for(let j=0;j<queue.length;j++){
      const i=queue[j],x=i%W
      if(x)push(i-1)
      if(x<W-1)push(i+1)
      if(i>=W)push(i-W)
      if(i<W*(H-1))push(i+W)
    }
    let exits=0
    for(let i=0;i<z.length;i++){
      if(z[i]<=17.9||active[i]<=.49||t[i]<=-.059||t[i]>.0||depth[i]<=threshold)continue
      assert(reached[i],`Stage ${stage} lost an inlet at cell ${i%W},${Math.floor(i/W)}`)
      exits++
    }
    assert(exits>=[150,480,750][stage],'Check for missing spill lanes')
    if(threshold===.019)console.log({stage,exits,known,cells:count,visited:queue.length})
  }
}
