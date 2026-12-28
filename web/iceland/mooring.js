// The downstairs door in model/entry.py and the one on the airship share
// x=1.216 in apartment coordinates. The veranda projects towards local -Z.
// Coordinates here are relative to the hull centre, never to the camera.
export const threshold=-1.484,stairEnd=8.573,tread=.293
export const flightRadius=4100
export const berths=[
  {name:'双瀑步道',e:-1.783,n:-57.933,yaw:Math.PI-.134},
  {name:'红屋牧场',e:-125.25,n:575.268,yaw:2.714},
  {name:'下瀑河口',e:105.574,n:-18.378,yaw:-1.998},
  {name:'峡湾小镇',e:2099,n:-44,yaw:2.1}
]
export function en(site,x,z){
  const {e,n,c,s}=site
  return [e-c*x-s*z,n-s*x+c*z]
}
export function local(site,e,n){
  const x=e-site.e,z=n-site.n
  return [-site.c*x-site.s*z,-site.s*x+site.c*z]
}
const flat=(q)=>q.kind==='grass'||q.kind==='rock'
const footpads=[[-3.15,-5.15],[3.15,-5.15],[-3.15,5.15],[3.15,5.15]]
const footprint=[[-.414,-.4675],[.414,-.4675],[.414,.4675],[-.414,.4675]]
const probes=[[0,0],[-3.8,-6],[3.8,6],[-3.8,6],[3.8,-6],[threshold,-8.6],[threshold,-11]]
// No grading the land. Four independent screw feet stop the hull on uneven
// ground. Compute the extension steps only after establishing its level.
export function tryMooring(data,e,n,yaw){
  if(Math.hypot(e-18,n+44)>flightRadius-16)return null
  const site={e,n,yaw,c:Math.cos(yaw),s:Math.sin(yaw)}
  let high=-Infinity,low=Infinity
  for(const [x,z] of probes){
    const h=data.terrain.elevation(...en(site,x,z))
    if(h<.61||!Number.isFinite(h))return null
    if(z< -7)continue
    high=Math.max(h,high);low=Math.min(h,low)
    if(high-low>1.32)return null
  }
  const read=(x,z)=>data.sample(...en(site,x,z))
  // Check the yard and the veranda separately: do not occupy an existing
  // deck, road, stream or a farmyard. Include thin fence wires between pads.
  if(data.obstructed(site))return null
  for(let j=-9;j<=6;j++)for(let i=-4;i<=4;i++){
    if(j< -6&&(i>0||j< -7&&i< -3))continue
    const q=read(i,j)
    if(q.h<q.wet+.43||!flat(q))return null
    high=Math.max(q.h,high);low=Math.min(q.h,low)
    if(high-low>1.36)return null
  }
  site.h=high+1.025
  site.pads=footpads.map(([x,z])=>[x,z,site.h-read(x,z).h])
  if(site.pads.some(([, ,h])=>h<.96||h>2.43))return null
  // Resolve the last riser against the ground *at* the moving end, including
  // both edges of the lowest board and the first two unobstructed strides.
  for(let count=1;count<=11;count++){
    const end=stairEnd+count*tread
    const rise=(site.h-.555-read(threshold,-end).h)/(count+1)
    if(rise<.118||rise>.188)continue
    let good=true
    for(let i=0;i<=count+5&&good;i++){
      const z=-stairEnd-i*tread
      for(const dx of [-.84,0,.84]){
        const q=read(threshold+dx,z)
        const gap=site.h-.555-q.h-rise*Math.min(i,count)
        if(!flat(q)&&q.kind!=='path'||q.h<=q.wet+.24||
           i<=count&&(gap<.035||i===count&&gap>.32)||i>count&&(gap< -.15||gap>.61)){
          good=false;break
        }
      }
    }
    if(!good)continue
    // Read the actual four corners after the cheap rejection tests. The
    // compressible skirt follows the slope even on a diagonal triangle.
    for(const pad of site.pads){
      const [x,z,d]=pad
      pad.push(footprint.map(([dx,dz])=>[x+dx,read(x+dx,z+dz).h-site.h-.028,z+dz]))
      if(pad[3].some(([,y])=>y+d>.157||y+d<-.228))return null
    }
    const toes=[-1,1].map(sign=>read(threshold+sign*.868,-end+.073).h-site.h)
    return Object.assign(site,{end,rise,count,toes})
  }
  return null
}
// A golden-angle search keeps the result local. No fallback to the first
// meadow if the whole area is water or too steep for the supports.
export function findMooring(data,e,n,yaw,range=142){
  const max=Math.ceil((range/2.43)**2)
  for(let i=0;i<=max;i++){
    const r=2.43*Math.sqrt(i),a=i*2.3999632297
    const x=e+r*Math.sin(a),z=n+r*Math.cos(a)
    const site=tryMooring(data,x,z,yaw)
    if(site)return site
    if(i<55){
      for(const k of [1,-1,2]){
        const alt=tryMooring(data,x,z,yaw+k*Math.PI/2)
        if(alt)return alt
      }
    }
  }
  return null
}
// Upper porch, four existing painted steps, then the unfolding stair.
export function deckAt(site,x,z){
  const d=-z,u=Math.abs(x-threshold)
  // Continue the flat hall past the handoff plane (3.954 m), with room
  // for at least one full 84 mm walking substep on a slow device.
  if(d>=3.82&&d<7.51&&u<.683)return d<6.33?0:.037
  if(d<7.51||d>site.end||u>.676)return null
  if(d<=stairEnd)return -.039-.172*Math.min(3,Math.floor((d-7.51)/.257))
  return -.555-site.rise*Math.ceil((d-stairEnd)/tread)
}
export function underHouse(site,x,z){
  if(Math.abs(x)<3.88&&z> -6.26&&z<6.34)return true
  if(z> -7.86&&z<=-6.24&&x> -4&&x<.45)return true
  if(z> -7.32&&z<=-6.24&&x>.28&&x<3.66)return true
  return z>=-site.end-.15&&z< -7.39&&Math.abs(x-threshold)<1.115
}
