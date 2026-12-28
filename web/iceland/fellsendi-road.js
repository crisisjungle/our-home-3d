// Landward of the mouth near Fellsendi. Heights in metres are fitted
// to two ground views, the 2 m ArcticDEM profile and the national DEM.
// The source tide texture, rock scatter and surveyed beach keep their
// original bounds. Only the dry side of the shared surface extends.
import {random} from '../outside-art.js'
import {linkSurface} from './road-profile.js'

const profile=[4.513,4.617,4.722,4.827,4.936,5.059,5.202,5.367,5.55,5.75,5.965,
  6.196,6.448,6.728,7.028,7.333,7.624,7.878,8.105,8.318,8.525,8.73,8.936,9.143,9.35]
function ramp(v){
  const t=Math.min(1,Math.max(0,v))
  return t*t*(3-2*t)
}
function crest(e){
  const t=(e-1120)*.1,i=Math.min(profile.length-2,Math.floor(t))
  return profile[i]+(profile[i+1]-profile[i])*(t-i)
}
function median(e){
  if(e<1148.9)return -477-(e-1148.9)*(6.1/37.5)
  if(e<1219.2)return -477-(e-1148.9)*(8.1/70.3)
  if(e<1289.8)return -485.1+(e-1219.2)*(1.7/70.6)
  if(e<1333.6)return -483.4+(e-1289.8)*(2.2/43.8)
  return -481.2+(e-1333.6)*(5/67.2)
}
export function vergeGrid(tidal,bay,peninsula,lattice){
  const {e,n,step,nx}=tidal,ny=tidal.ny+40
  const heights=new Float32Array(nx*ny),cover=new Uint8Array(2*nx*ny)
  heights.set(tidal.heights)
  cover.set(tidal.cover)
  for(let i=0;i<nx;i++){
    const x=e+i*step,y=crest(x),join=ramp(Math.min(x-e,tidal.east-x)/31)
    const center=median(x),grid=x>peninsula.east?bay:peninsula
    for(let j=tidal.ny-54;j<ny;j++){
      const z=n-j*step,k=i+j*nx
      const base=j<tidal.ny?heights[k]:grid.sample(x,z)
      const offset=z-center,side=Math.abs(offset)
      const shoulder=Math.max(0,side-3.74)
      const run=offset>0?6.91:8.84
      const edge=join*(1-ramp(shoulder/run))
      const bench=y-.021*Math.min(3.7,side)-shoulder*(offset>0? .288:.164)
      const bed=base+edge*(bench-base)
      const weight=ramp(Math.min(x-e,tidal.east-x,z+500)/7)
      heights[k]=bed+weight*(linkSurface(x,z,bed)-bed)
    }
  }
  const land=lattice(e,n,nx,ny,step,heights)
  land.kind=tidal.kind
  land.cover=cover
  return land
}

// Fine ballast positions are procedural. The two visible marker posts
// now belong to the continuous series in roadside.js.
export function fellStones(b,ground){
  const rng=random(2001298098)
  const hues=[0x4d4940,0x393530,0x625b50,0x403a36,0x6d6659,0x564c43]
  for(let j=0;j<483;j++){
    const x=1218+66*rng(),span=Math.max(0,1-Math.abs((x-1253)/28))
    const z=median(x)+3.93+rng()*(1.7+2.73*span)
    const r=.033+.121*rng()**2,h=(.38+.52*rng())*r
    const y=ground.elevation(x,z)-.08*h
    b.pebble(-x,y,z,r,h,(.56+.55*rng())*r,hues[Math.floor(rng()*hues.length)])
  }
}
