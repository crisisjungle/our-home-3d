// The daylight Vittoriano photograph (vetA) resolves about eleven tile
// channels and eight successive laps. Eitch's north eave in vetD supplies
// the darker channel tiles and the actual hip above the Piazza Navona front.
import {tex,PI} from './stonework.js'

const pitch=.35,exposure=.352
const eaves=0x714d37
export function romanTiles(x,z,dy,navona=false,corner=false){
  const map=corner?'forumHip':navona?'agneseTile':'romeRoof'
  const span=pitch*(corner?13:navona?13:11),step=exposure*(corner?7:navona?11:8)
  const d=Math.hypot(x,z),c=x/d,s=z/d
  const slant=Math.hypot(1,dy)
  return tex(map,corner?0xfff5f0:navona?0xfff5ec:0xf2d5c3,
    ([u,,v])=>[(u*c+v*s)/span,(-u*s+v*c)*slant/step],corner?1.758:navona?2.196:1.171)
}

function ridge(b,a,c,far,navona,corner){
  if(far)return
  const x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2]
  const run=Math.hypot(x,z)
  if(run<.04)return
  const s=z/run,t=-x/run,v=Math.hypot(run,y)/((corner?7:navona?11:8)*exposure)
  const tile=romanTiles(1,0,0,navona,corner)
  const material=tex(tile.map,tile.color,null,tile.gain*1.108)
  let prev
  for(let i=0;i<=4;i++){
    const h=.116*Math.sin(i*PI/4)+.022,w=.13*Math.cos(i*PI/4)
    const [p,q]=[a,c].map(([u,g,b])=>[u+w*s,g+h,b+w*t])
    const r=.368+w*.267
    if(prev)b.surface([prev[0],prev[1],q,p],material,[[prev[2],0],[prev[2],v],[r,v],[r,0]])
    prev=[p,q,r]
  }
}

// Clip each rounded cover tile to the two actual hips. The photograph
// determines the interval and direction. The section depth is approximate.
export function covers(b,points,mat,columns){
  const coord=points.map(p=>mat.uv(p)[0]*columns)
  const strip=(u,h)=>{
    const tips=[]
    for(let i=0;i<points.length;i++){
      const j=(i+1)%points.length,a=coord[i],c=coord[j]
      if(u<Math.min(a,c)||u>=Math.max(a,c))continue
      const p=points[i],q=points[j],t=(u-a)/(c-a)
      tips.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t+h,p[2]+(q[2]-p[2])*t])
    }
    if(tips.length!==2)return null
    if(tips[0][1]>tips[1][1])tips.reverse()
    return tips
  }
  const lo=Math.min(...coord),hi=Math.max(...coord)
  for(let k=Math.ceil(lo-.271);k+.739<hi;k++){
    let prev
    for(let j=0;j<=4;j++){
      const a=PI*j/4,h=.076*Math.sin(a)+.009
      const tips=strip(k+.505-.227*Math.cos(a),h)
      if(!tips)continue
      if(prev)b.surface([prev[0],tips[0],tips[1],prev[1]],mat)
      prev=tips
    }
  }
}

function pitchFace(b,p,q,high,far,navona,corner){
  const r=high.at(-1)
  const x=q[0]-p[0],z=q[2]-p[2],run=Math.hypot(x,z)
  const width=((r[2]-p[2])*x-(r[0]-p[0])*z)/run
  const tile=romanTiles(x,z,(r[1]-p[1])/Math.max(Math.abs(width),.01),navona,corner)
  if(width<0){
    const uv=tile.uv
    tile.uv=p=>{const [u,v]=uv(p);return [u,-v]}
  }
  const points=[p,q,...high]
  b.surface(points,tile)
  if(!far){
    b.beam(p,q,.104,eaves,.153)
    b.close(()=>covers(b,points,tile,corner||navona?13:11),2)
  }
}

export function hip(b,points,y,a,c,far=false,navona=false,corner=false){
  const ends=points.map(([x,z])=>[x,y,z])
  for(let i=0;i<4;i++){
    const high=i===0?[c,a]:i===1?[c]:i===2?[a,c]:[a]
    const p=ends[i],q=ends[(i+1)%4]
    pitchFace(b,p,q,high,far,navona,corner)
    ridge(b,p,high.at(-1),far,navona,corner)
  }
  ridge(b,a,c,far,navona,corner)
}

// Collegio Innocenziano on the north side of the church. One re-entrant
// corner with a valley, not a pair of roofs occupying the same space.
export function collegioRoof(b,far){
  const ends=[[-3.114,27.751,22.427],[-3.017,27.751,45.035],[32.833,27.778,45.258],
    [32.808,27.778,34.009],[10.159,27.767,34.004],[10.159,27.751,22.612]]
  const a=[3.485,30.581,28.982],joint=[3.57,30.581,39.472],c=[27.177,30.391,39.512]
  const peaks=[[joint,a],[c,joint],[c],[joint,c],[a,joint],[a]]
  for(let i=0;i<6;i++){
    pitchFace(b,ends[i],ends[(i+1)%6],peaks[i],far,true,false)
    if(i!==4)ridge(b,ends[i],peaks[i].at(-1),far,true,false)
  }
  ridge(b,a,joint,far,true,false)
  ridge(b,joint,c,far,true,false)
  if(!far)b.beam(ends[4],joint,.083,0x736458,.183)
}
