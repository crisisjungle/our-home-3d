import * as T from 'three'
import {landFragment,surfaceVertex} from './light.js'
import {bridgeFrame,swingFrame,yardLocal,drainBed,drainEdge} from './yard.js'
import {pastureBanks} from './pasture-bands.js'

const smooth=T.MathUtils.smoothstep
const bell=x=>Math.exp(-x*x)

// Smooth deterministic patches measured in the same ground coordinates as
// the gravel masks. A tussock and the bent stems around it share a wind lay.
export function hummock(x,z){
  function sample(u,v){
    let h=Math.imul(u,0x326648ab)^Math.imul(v,0x85ebca77)
    h=Math.imul(h^(h>>>16),0x7feb352d)
    return ((h^(h>>>15))>>>0)/2147483648-1
  }
  const i=Math.floor(x),j=Math.floor(z)
  const a=smooth(x-i,0,1),v=smooth(z-j,0,1)
  return (sample(i,j)*(1-a)+sample(i+1,j)*a)*(1-v)
    +(sample(i,j+1)*(1-a)+sample(i+1,j+1)*a)*v
}

// Interpolate the exact rendered triangle, on either side of the diagonal
// from (0,0) to (1,1). Both the sloping pads and the sod use this topology.
function heightAt(data,start,cols,rows,u,v){
  if(u<0||v<0||u>cols||v>rows)return 0
  const i=Math.min(cols-1,Math.floor(u)),j=Math.min(rows-1,Math.floor(v))
  const index=start+1+(i+j*(cols+1))*3,next=index+(cols+1)*3
  const a=u-i,b=v-j
  return data[index]*(1-Math.max(a,b))+data[next+3]*Math.min(a,b)
    +Math.abs(a-b)*(a>b?data[index+3]:data[next])
}

// A driveway is a rotated grid in metres. Keep its two axes to sample
// the finished grade for tyre-side grit and vegetation, including the
// high side of the white farm, where the survey passes below the apron.
export function padSurface(vertices,start,cols,rows,point,xy,width,length,back){
  const [e,n]=point(...xy(0,0))
  const [a,b]=point(...xy(1,0)),[c,d]=point(...xy(0,1))
  const dx=a-e,dz=b-n,tx=c-e,tz=d-n
  return (east,north)=>{
    const x=east-e,z=north-n
    return heightAt(vertices,start,cols,rows,
      (x*dx+z*dz+width)*cols/(2*width),(x*tx+z*tz+back)*rows/length)
  }
}

// The turf between the cabins and drive follows the brow visible in the
// guesthouse photographs. Its height is an estimate. The raised turf
// runs out before each gate, stair and bridge landing.
// The drive forms a shoulder uphill of the bend. Keep the crossfall low
// along the west porch and blend back to the DEM beyond the gravel.
export function porchGrade(y,x,z,half,Y){
  const edge=1-smooth(Math.abs(z),half+.98,half+4.73)
  const ramp=smooth(x,-7.63,-2.17)*(1-smooth(x,.914,3.61))
  const level=Y-.803-.042*Math.max(0,z)-.057*Math.max(0,-x)
  return y+edge*ramp*Math.max(0,level-y)
}

function sod(e,n,shoulder){
  const cloud=hummock(e*.413+n*.193,n*.431)
  const tuft=hummock(e*1.219+n*.326,n*1.136+cloud*.37)
  const ripple=hummock(e*2.86-n*.69,n*2.524+e*.27)
  const crest=628.61+.062*(e+81)-.316*Math.max(0,e+76)+.211*cloud
  const delta=n-crest
  const verge=.861*bell((e+80.86)/6.91)+.544*bell((e+72.14)/5.596)
  const mound=verge*bell(delta/(delta>0?1.764:3.598))
  const apron=bell((e+96.21)/4.54)*bell((n-645.61)/3.1)
  // The cut lies uphill behind the slide. Two strips of raised turf
  // border the stone drain and its short branch beneath the bridge.
  const [u,v]=yardLocal(swingFrame,e,n),[x,z]=yardLocal(bridgeFrame,e,n)
  const cut=v-1.634+Math.min(.305,.048*(u-1.093)**2)+.127*cloud+.074*tuft
  const bank=(.572+.129*tuft+.09*cloud)*bell(cut/(cut>0?2.83:.192))*bell((u-.58)/6.77)
  const swale=z-drainBed(x),drain=x-drainEdge(z)
  const edge=bell((Math.abs(drain)-.607)/.419)*bell((z-1.33)/5.21)
  const curb=bell((Math.abs(swale)-.739)/.456)*bell((x+1.612)/3.96)
  const channel=(1-.93*bell(drain/.376))*(1-.91*bell(swale/.349))
  const rough=bell((n-624.)/4.33)*bell((e+73.11)/9.33)
  const tussock=rough*(1-smooth(n,626.42,628.9))
  const emboss=.083*cloud+.064*tuft+.042*ripple+tussock*(.134*tuft+.071*ripple)
  const uplift=mound+.213*rough+.189*apron+(.214*curb+.246*edge)*channel
  const bare=smooth(shoulder,.014,.486)
  const trail=smooth(Math.hypot(x*1.92,z),1.691,2.42)
  const door=smooth(Math.hypot(e+71.361,n-628.8),.7,2.13)
  const grass=smooth(uplift+bank,.016,.173)
  // A short, steep turf edge remains at the uphill end even where the
  // gravel feathering overlaps the cut. The lower grade stays clear.
  const rise=bank*smooth(v,1.021,1.392)*(1-.128*bare)
  return Math.max(0.,rise+(uplift+emboss*grass)*(1-bare))*trail*door
}

export function meadow(scene,uniforms,ground,shades,cabins){
  const positions=[],indices=[],patches=[],offsets=[]
  const porch=cabins.find(site=>site.isWest)
  const swing=ground.elevation(swingFrame[0],swingFrame[1])
  function patch(west,south,east,north){
    const cols=(east-west)*6,rows=(north-south)*6
    const start=positions.length
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const e=west+i/6,n=south+j/6,k=positions.length/3
      const border=smooth(Math.min(i,j,cols-i,rows-j),.1,8.)
      const raw=ground.elevation(e,n)
      let grade=0
      if(porch&&east<=-91){
        const x=(porch.e-e)*porch.c-(n-porch.n)*porch.s+porch.w*.5
        const z=(porch.e-e)*porch.s+(n-porch.n)*porch.c
        grade=porchGrade(raw,x,z,porch.half,porch.Y)-raw
      }
      if(e> -73&&e< -65&&n>643&&n<651){
        // Gravel bank beneath the swing platform. Leave the downhill end
        // of the chute on the original lower slope. No DEM samples move.
        const [x,z]=yardLocal(swingFrame,e,n)
        const patch=(1-smooth(Math.abs(x-1.804),1.097,2.069))*
          (1-smooth(Math.abs(z+.154),.646,1.912))
        grade=patch*Math.max(0,swing+.117+.024*x+.113*z-raw)
      }
      const lift=border*Math.max(grade,sod(e,n,shades.shoulder(e,n)))-.043
      const y=raw+lift
      offsets.push(lift)
      positions.push(-e,y,n)
      if(i&&j){
        const a=k-cols-2
        // Leave a buried fringe under the visible edge and omit cells
        // deeper down, where the original DEM remains the visible surface.
        if(Math.max(offsets[a],offsets[a+1],offsets[k-1],offsets[k])>-.029){
          indices.push(a,k,k-1,a,a+1,k)
        }
      }
    }
    patches.push({start,west,south,cols,rows})
  }
  patch(-91,616,-58,653)
  patch(-109,638,-91,662)
  const bank=pastureBanks(positions,indices,ground.elevation,hummock)
  const geometry=new T.BufferGeometry(),xyz=new T.Float32BufferAttribute(positions,3)
  geometry.setAttribute('position',xyz);geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const mat=new T.ShaderMaterial({uniforms,vertexShader:surfaceVertex,fragmentShader:landFragment})
  const mesh=new T.Mesh(geometry,mat)
  mesh.name='Hálsaból · 草坡和院坪边缘'
  scene.add(mesh)
  function overlay(e,n){
    if(e< -180||n<612||e> -55||n>726)return bank(xyz.array,e,n)
    let y=0
    for(const fill of shades.fills)y=Math.max(y,fill(e,n))
    for(const region of patches){
      const {start,west,south,cols,rows}=region
      y=Math.max(y,heightAt(xyz.array,start,cols,rows,6*(e-west),6*(n-south)))
    }
    return y
  }
  return {overlay,elevation:(e,n)=>Math.max(ground.elevation(e,n),overlay(e,n))}
}
