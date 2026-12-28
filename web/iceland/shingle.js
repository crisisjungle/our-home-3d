import {MathUtils} from 'three'

// Upper pool, south bar. The plan outline comes from the August 2021
// orthomosaic. Views 32, 36, 99 and 100 show water between the stones,
// so the residual height above the pool is an estimate in centimetres.
export const poolLevel=10.86

export function wetShingle(e,n){
  if(n< -16.95||n> -8.24||e<6.91||e>16.14)return 0
  const {smoothstep}=MathUtils
  const toe=smoothstep(n,-16.95,-15.39)*(1-smoothstep(n,-9.31,-8.24))
  return toe*smoothstep(e,6.91,8.02)*(1-smoothstep(e,14.77,16.14))
}

export function gradeShingle(falls,lattice){
  // Keep the original acceptance heights for the shared scatter sequence.
  // Only the final placement, river bed and collision use the new surface.
  const west=6,north=-7,step=falls.step,size=1+12/step
  const prior=new Float32Array(size*size)
  const {clamp,smoothstep}=MathUtils
  for(let j=0;j<size;j++){
    const n=north-j*step
    const start=(west-falls.e+(falls.n-n)*falls.nx)/step
    prior.set(falls.heights.subarray(start,start+size),j*size)
    for(let i=1;i<size-1;i++){
      const e=west+i*step
      const rise=falls.heights[start+i]-poolLevel
      if(rise<-.035||rise>.35)continue
      // Preserve the surveyed deep side and roll into the dry south bank.
      // The original relief keeps the tongues on the east and west banks.
      const bar=wetShingle(e,n)
      // The tip sits in a shallow wash. The east margin projects farthest
      // near N = -13 m, then narrows towards both ends of the bar.
      const tip=smoothstep(n,-9.83,-8.85)*(.012+.01*smoothstep(e,11.04,11.56))
      const east=smoothstep(e,14.22,15.11)*(1-smoothstep(n,-14.55,-13.11)+smoothstep(n,-12.77,-11.51))
      const level=.173*(rise-.146)-tip-.017*east
      falls.heights[start+i]+=bar*clamp(level-rise,-.245,0)
    }
  }
  const old=lattice(west,north,size,size,step,prior)
  return (e,n)=>old.contains(e,n)?old.sample(e,n):undefined
}

// The 2021 orthomosaic shows a wet notch between the square block and
// the downstream gravel. Follow the turf edge and leave a narrow lip of
// damp grit. Heights between the observed water and turf are inferred.
export function gradeRiverToe(tile,lattice){
  const {step,nx,heights}=tile
  const east=81,north=24,w=1+14/step,h=1+10/step
  const before=new Float32Array(w*h),smooth=MathUtils.smoothstep
  const edge=[[81,16.5],[83,17.19],[84,17.54],[85.93,17.69],[87.54,18.64],
    [89.03,19.09],[89.56,17.84],[91.13,17.22],[91.72,20.18],[95,21.92]]
  for(let j=0;j<h;j++){
    const n=north-j*step,start=(east-tile.e+(tile.n-n)*nx)/step
    before.set(heights.subarray(start,start+w),j*w)
    for(let i=1;i<w-1;i++){
      const e=east+i*step
      const k=edge.findIndex(p=>p[0]>e)
      const [a,b]=edge[k-1],[x,y]=edge[k]
      const d=n-b-(e-a)*(y-b)/(x-a)
      const weight=smooth(e,81,83.52)*(1-smooth(e,92,95))*smooth(d,-1.37,.85)
        *(1-smooth(n,22.7,24))
      const water=e<87?1.6-(e-80)*1.04/7:.56-(e-87)*.43/7
      const shelf=water+Math.max(-.206,.157-.164*d+.039*Math.cos(n*4.42-e*3.2))
      heights[start+i]-=weight*MathUtils.clamp(heights[start+i]-shelf,0,.58)
    }
  }
  const old=lattice(east,north,w,h,step,before)
  return (e,n)=>old.contains(e,n)?old.sample(e,n):undefined
}

// The low beach along the south bank is about one metre wide in the
// survey. Retain the wet sample and smooth the turf above that strip.
export function gradeTidalBank(tile){
  const {e:west,n:north,step,nx,heights}=tile
  const {smoothstep}=MathUtils
  for(let e=109;e<203;e+=step){
    const gain=smoothstep(e,109,119)*(1-smoothstep(e,195,203))
    // Descend from the grass until the first submerged vertex.
    let k=(e-west+(north-18)*nx)/step
    while(heights[k]>0&&k>0&&north-Math.floor(k/nx)*step<48)k-=nx
    if(heights[k]>0)continue
    const shore=step*heights[k]/(heights[k]-heights[k+nx])
    const width=.98+.21*Math.sin(e*.52)+.156*Math.sin(e*1.076)
    const high=Math.min(3.34,heights[k+9*nx])
    for(let i=1;i<=8;i++){
      const d=i*step-shore
      const ramp=.128*d+(high-.576)*smoothstep(d,.53*width,4.54)
      const at=k+i*nx
      const wear=.058*Math.sin(4.17*e+.67*d)+.04*Math.cos(e*1.14-d*3.42)
      const limit=Math.max(.035,ramp+wear*Math.min(1,d))
      const blend=smoothstep(d,.09,.58)*(1-smoothstep(d,2.48,4.5))
      heights[at]-=gain*blend*MathUtils.clamp(heights[at]-limit,0,.97)
    }
  }
}

// Small tidal cuts cross the E204–256 return of the gravel bar. Trace
// centre lines and half-widths from the 2021 orthomosaic. Decimetre
// heights and depths are estimates for the same exposed tide mark.
export function gradeTidalCuts(inlet){
  const {e:west,n:north,step,nx,heights}=inlet
  // At the east end of the bar, centimetre-scale noise in the original
  // dry mask breaks the rim into isolated grid cells. Smooth only the
  // exposed sand before cutting the surveyed channels through it.
  const x0=(234-west)/step,y0=(north-72)/step
  const w=1+20/step,h=1+16/step,bar=new Float32Array(w*h)
  for(let j=0;j<h;j++){
    const a=(y0+j)*nx+x0
    bar.set(heights.subarray(a,a+w),j*w)
  }
  for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
    const k=j*w+i
    if(bar[k]<-.09||bar[k]>.269)continue
    const u=bar[k]*4+2*(bar[k-1]+bar[k+1]+bar[k-w]+bar[k+w])
    const v=bar[k-w-1]+bar[k-w+1]+bar[k+w-1]+bar[k+w+1]
    heights[(y0+j)*nx+x0+i]=MathUtils.clamp((u+v)/16,bar[k]-.054,bar[k]+.043)
  }
  function channel(level,path){
    for(let k=1;k<path.length;k++){
      const [a,b,r]=path[k-1],[x,z,s]=path[k]
      const dx=x-a,dz=z-b,w=1.46*Math.max(r,s)
      const x1=(Math.max(x,a)+w-west)/step,z1=(north-Math.min(z,b)+w)/step
      for(let j=Math.ceil((north-Math.max(z,b)-w)/step);j<=z1;j++){
        for(let i=Math.ceil((Math.min(a,x)-w-west)/step);i<=x1;i++){
          if(i<2||west+i*step>=256)continue
          const u=i*step+west-a,v=north-j*step-b
          const t=MathUtils.clamp((u*dx+v*dz)/(dx*dx+dz*dz),0,1)
          const distance=Math.hypot(u-t*dx,v-t*dz)/(r+t*(s-r))
          if(distance>1.44)continue
          const y=heights[j*nx+i]
          const shoulder=level*(1-.84*distance*distance)+.012*Math.cos(u*4-v*6)
          const weight=1-MathUtils.smoothstep(distance,.62,1.44)
          heights[j*nx+i]+=weight*(level>0?Math.max(0,shoulder-y):Math.min(0,shoulder-y))
        }
      }
    }
  }
  channel(.081,[[212,54.59,.77],[215.82,55.33,1.28],[218.33,56.46,.96]])
  channel(.058,[[227.82,54.31,.48],[231.73,55.48,.64]])
  channel(.057,[[235.7,73.12,1.08],[239.56,73.99,1.45],[244.21,75.10,.87]])
  channel(-.119,[[206.2,52.19,.92],[206.54,53.45,.91],[208.58,57.89,1.04],[212.88,61.31,1.12],
    [216.82,62.11,1.08],[220.42,64.41,1.14],[223.6,71.86,.85],[228.68,77.8,1.58]])
  channel(-.098,[[208.51,53.12,.59],[213.84,57.21,.87],[217.18,58.57,.74],[220.9,59.52,1.03]])
  channel(-.108,[[205.54,61.91,.907],[206.15,64.23,.84],[209.47,69.65,1.52],[212.85,75.21,1.18],
    [217.03,78.06,1.49],[221.82,82.41,.71]])
  channel(-.085,[[235.2,56.66,.53],[237.71,58.49,.68],[240.12,61.76,.9],
    [239.55,64.34,.72],[241.08,67.57,1.01],[245.17,68.21,.74],[249.53,70.18,1.58]])
  channel(-.089,[[238.4,56.31,.71],[242.71,58.83,1.11],[245.74,59.66,1.23]])
}
