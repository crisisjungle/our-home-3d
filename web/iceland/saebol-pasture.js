// The gravel track travels through both halves of this L. Sample the same
// corrected edge in both, retaining the original 50 cm foreshore vertices.
import {inflateMap} from './decode.js'
import {hallRill} from './saebol-court.js'
import plots from './saebol-pasture.json'

export function pastureGrids(bay,foreshore,lattice){
  return plots.map(({e,n,nx,ny,pitch,unit,kind,offsets})=>{
    const bytes=inflateMap(offsets)
    if(bytes.length!==nx*ny)throw Error('Invalid pasture survey')
    const delta=new Int8Array(bytes.buffer,bytes.byteOffset,nx*ny)
    const heights=new Float32Array(nx*ny)
    for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){
      const x=e+pitch*i,z=n-pitch*j
      const base=foreshore.contains(x,z)?foreshore:bay
      heights[k]=base.sample(x,z)+unit*delta[k]+hallRill(x,z)
    }
    const plot=lattice(e,n,nx,ny,pitch,heights)
    plot.kind=kind
    return plot
  })
}
