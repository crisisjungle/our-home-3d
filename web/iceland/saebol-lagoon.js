// Route 54 mountain side. The dark mark on the 2025 ortho lies *above*
// the inferred water, and the pale gravel extends several metres beyond it.
// Use the actual triangles underfoot to follow the two tapering ends.
import survey from './saebol-lagoon.json'
import {inflateMap} from './decode.js'
import {linkStation} from './road-profile.js'

export const lagoonLevel=.65

// Station from the middle of the bridge. As in roadside(), r<0 faces land.
// Return dry gravel toe, dark mark, near water, far water and grass rim.
export function lagoonBands(s){
  const {bands}=survey
  if(!(s>=bands[0][0]&&s<=bands.at(-1)[0]))return null
  let a=0,b=bands.length-1
  while(b-a>1){
    const mid=(a+b)>>1
    if(bands[mid][0]<s)a=mid
    else b=mid
  }
  const p=bands[a],q=bands[b],t=(s-p[0])/(q[0]-p[0])
  return p.slice(1).map((r,i)=>r+t*(q[i+1]-r))
}

export function lagoonGrid(peninsula,lattice){
  const {e,n,nx,ny,unit}=survey
  const size=nx*ny,heights=new Float32Array(size)
  const bytes=inflateMap(survey.data)
  if(bytes.length!==2*size)throw Error('Invalid Route 54 pool survey')
  for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){
    const base=peninsula.sample(e+i,n-j)
    heights[k]=base+(unit*bytes[k]-base)*(bytes[size+k]/255)
  }
  const grid=lattice(e,n,nx,ny,1,heights)
  grid.kind='saebol-lagoon'
  // Keep the sea on the far side of the road independent of this pool.
  // The level plane ends in dry terrain at all four limits.
  grid.wet=(x,z)=>{
    if(!grid.contains(x,z)||grid.sample(x,z)>=lagoonLevel)return false
    const q=linkStation(x,z)
    return !!q&&q[0]>=414&&q[0]<=644&&q[1]>=-49&&q[1]<=-12
  }
  grid.pool=(x,z)=>grid.wet(x,z)?lagoonLevel:undefined
  return grid
}
