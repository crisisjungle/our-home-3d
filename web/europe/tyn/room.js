// Build the geometry independently of image decoding. The offline indirect
// illumination pass and the city runtime must traverse these exact batches.
import {Workshop} from './masonry.js'
import {structure} from './structure.js'
import {chancel} from './chancel.js'
import {pulpit} from './pulpit.js'
import {memorial,stations} from './memorial.js'
import {canopy,baptist} from './canopy.js'
import {chapels} from './chapels.js'
import {retables} from './retables.js'
import {organ} from './organ.js'
import {highAltar} from './high-altar.js'

const mix=(a,b,t)=>a.map((c,i)=>c+(b[i]-c)*t)
const field=([a,b,c,d],u,v)=>mix(mix(a,b,u),mix(d,c,u),v)
const len=(a,b)=>Math.hypot(...a.map((c,i)=>c-b[i]))
// A large undivided wall would interpolate the dark corners across the
// entire plaster. Sample long surfaces on a metre grid before ray tracing.
class InteriorWorkshop extends Workshop{
  surface(points,m,uv,shade=1){
    const [a,b,c,d]=points
    if(!d||typeof m!=='number'||Math.max(...points.map(p=>p[1]))<.26){
      return super.surface(points,m,uv,shade)
    }
    const nx=Math.ceil(Math.max(len(a,b),len(c,d))/1.812)
    const ny=Math.ceil(Math.max(len(a,d),len(b,c))/1.812)
    if(nx<=1&&ny<=1)return super.surface(points,m,uv,shade)
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
      const tile=arr=>[field(arr,i/nx,j/ny),field(arr,(i+1)/nx,j/ny),
        field(arr,(i+1)/nx,(j+1)/ny),field(arr,i/nx,(j+1)/ny)]
      super.surface(tile(points),m,uv?tile(uv):null,shade)
    }
  }
}
export function buildModel(){
  const b=new InteriorWorkshop()
  structure(b)
  chancel(b)
  highAltar(b)
  organ(b)
  retables(b)
  chapels(b)
  canopy(b)
  baptist(b)
  pulpit(b)
  memorial(b)
  stations(b)
  return b
}
