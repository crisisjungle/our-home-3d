// Local skylight occlusion inside an enclosed building. A z-buffer
// counting all occluders (including the roof) would black out the nave.
// Voxelise the measured interior alone and trace short, two-sided rays.
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const src=process.env.SAN_RAFFAELE_JS?pathToFileURL(resolve(process.env.SAN_RAFFAELE_JS)+'/'):new URL('../../../../web/europe/galleria/',import.meta.url)
const {fingerprint}=await import(new URL('../milan/fingerprint.js',src))
const {sanctuary}=await import(new URL('sanctuary.js',src))
const {Batch}=await import(new URL('stone.js',src))
const b=new Batch(true)
sanctuary(b)
const g=b.output()
const scale=33,border=2,span=42
const {min,max}=g.boundingBox
const dims=['x','y','z'].map(k=>Math.ceil((max[k]-min[k])*scale)+2*border+1)
const [W,H,D]=dims,layer=W*H
// Bit set keeps the temporary volume under 40 MB.
const bits=new Uint32Array(Math.ceil(W*H*D/32))
const X=g.attributes.position.array.map((v,k)=>(v-min.getComponent(k%3))*scale+border)
function fill(i,j,k){
  const a=X[i],b=X[i+1],c=X[i+2]
  const u=X[j]-a,v=X[j+1]-b,w=X[j+2]-c
  const p=X[k]-a,q=X[k+1]-b,r=X[k+2]-c
  const m=Math.ceil(1.43*Math.max(Math.hypot(u,v,w),Math.hypot(p,q,r),Math.hypot(p-u,q-v,r-w)))||1
  for(let y=0;y<=m;y++){
    const t=y/m
    for(let x=0;x<=m-y;x++){
      const s=x/m
      const h=Math.round(a+s*u+t*p)+Math.round(b+s*v+t*q)*W+Math.round(c+s*w+t*r)*layer
      bits[h>>5]|=1<<(h&31)
    }
  }
}
const F=g.index.array
for(let i=0;i<F.length;i+=3)fill(3*F[i],3*F[i+1],3*F[i+2])
const N=64
const rays=Array.from({length:N},(_,i)=>{
  const y=1-2*(i+.5)/N,s=Math.sqrt(1-y*y),t=i*Math.PI*(3-Math.sqrt(5))
  return [s*Math.cos(t),y,s*Math.sin(t)]
})
const dirs=rays.map(([x,y,z])=>Array.from({length:span-2},(_,j)=>{
  const d=j+3
  return [Math.round(x*d),Math.round(y*d),Math.round(z*d),(.165+.835*(1-d/span))**1.5]
}))
const cache=new Map()
function proximity(x,y,z){
  const key=x+W*y+layer*z
  if(cache.has(key))return cache.get(key)
  const value=new Float32Array(N)
  for(let i=0;i<N;i++){
    const d=dirs[i]
    for(let j=0;j<d.length;j++){
      const x1=x+d[j][0],y1=y+d[j][1],z1=z+d[j][2]
      if(x1<0||y1<0||z1<0||x1>=W||y1>=H||z1>=D)break
      const k=x1+y1*W+z1*layer
      if(bits[k>>5]&(1<<(k&31))){
        value[i]=d[j][3];break
      }
    }
  }
  cache.set(key,value)
  return value
}
const normals=g.attributes.normal.array,a=Buffer.alloc(Math.ceil(X.length/6))
let average=0
for(let j=0;j<X.length;j+=3){
  const x=normals[j],y=normals[j+1],z=normals[j+2]
  const occ=proximity(Math.round(X[j]),Math.round(X[j+1]),Math.round(X[j+2]))
  let l=0,m=0,u=0,v=0
  for(let i=0;i<N;i++){
    const q=x*rays[i][0]+y*rays[i][1]+z*rays[i][2]
    if(q>.212){l+=q;m+=q*occ[i]}
    if(q<-.212){u-=q;v-=q*occ[i]}
  }
  const minOcclusion=Math.min(l?m/l:0,u?v/u:0)
  const k=Math.max(0,Math.min(15,Math.round((minOcclusion-.04)*17)))
  const index=j/3
  a[index>>1]|=k<<(4*(index&1))
  average+=k
}
console.log(fingerprint(g),cache.size,dims,average/(X.length/3))
writeFileSync(new URL('sanctuary-ao.json',src),JSON.stringify({[fingerprint(g)]:a.toString('base64')})+'\n')
