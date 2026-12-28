import packet from './western-snow.json'
import {inflateMap} from './decode.js'

// The ridge and the eastern foot of Kirkjufell are kilometres apart.
// Their terrain uses the same uv1 slot in disjoint parts of the map.
function trace(grid){
  const {e,n,step,nx,ny,data}=grid
  const bytes=inflateMap(data)
  if(bytes.length!==nx*ny)throw Error('Invalid snow survey')
  return {e,n,step,nx,ny,bytes}
}
function ramp(t){
  const x=Math.min(1,Math.max(0,t))
  return x*x*(3-2*x)
}
function value(table,x,z){
  const {nx,bytes}=table
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,l=i+nx*j
  const a=bytes[l]+u*(bytes[l+1]-bytes[l])
  const b=bytes[l+nx]+u*(bytes[l+nx+1]-bytes[l+nx])
  return (a+v*(b-a))/31
}
export function westernSnow(){
  const broad=trace(packet),fine=trace(packet.fine)
  return (positions,west,south,right,top,samples)=>{
    if(west> -117||right< -4800||south>234||top< -4800)return samples
    // Interpolate the actual stitched vertices of coarse and fine grids.
    for(let k=0;k<positions.length;k+=3){
      const h=positions[k+1],east=-positions[k],north=positions[k+2]
      if(h<104||north>234||east> -118)continue
      const x=(east-broad.e)/broad.step,z=(broad.n-north)/broad.step
      const global=ramp(Math.min(x,broad.nx-1-x,z,broad.ny-1-z)/13)
      const u=(east-fine.e)/fine.step,v=(fine.n-north)/fine.step
      const patch=ramp(Math.min(u,fine.nx-1-u,v,fine.ny-1-v)/8)*ramp((234-north)/116)
      const w=Math.max(global,patch)*ramp((h-104)/44)
      if(w<.004)continue
      const a=global>0?value(broad,x,z):0
      const b=patch>0?value(fine,u,v):0
      if(!samples)samples=new Int8Array(positions.length*2/3)
      const dst=k*2/3
      samples[dst]=Math.round(127*w*(a+patch*(b-a)))
      samples[dst+1]=Math.round(127*w)
    }
    return samples
  }
}
