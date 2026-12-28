// Plečnik's third courtyard. Dimensions in metres along the paving, not
// east/north. The eastern edge follows the palace, the north-western edge
// leaves the smaller diagonal pattern at the Golden Gate untouched.
import * as T from 'three'
import layout from './exterior/layout.json'

const phi=.739, ux=Math.cos(phi), uz=Math.sin(phi)
const origin=[-784.80853151,-415.60783955]
const pitch=3.5

export function courtPoint(u,v) {
  return [origin[0]+u*ux-v*uz,origin[1]+u*uz+v*ux]
}

export const fountain=courtPoint(-14,0)
const rimCentre=courtPoint(-14+.028,.105)
export function vitusObstacle(x,z) {
  return (x-rimCentre[0])**2+(z-rimCentre[1])**2 < (2.5226+.106+.24)**2
}

const boundary=[
  [-88.3,-11.8],[-82.7,-11.45],[-67.64,-5.44],[-58.8,1.84],[-53,5.1],[-41.7,-3.5],[-27.3,1.2],[-22.1,-17.9],
  [-25.26,-19.7],[-25.25,-22.81],[-21.51,-30.47],[-18.85,-32.56],[-13.23,-43.6],[-14,-46.3],[-10.4,-53.1],
  // Continue the same slabs beneath the plaster line, 0.32 m beyond
  // the K0/K2/K4 wall sections. The old boundary followed the roof
  // overhang. At walking height it left a strip of the aerial roof map.
  [-5.4,-53],[18.3,-44.7],[18.1,-40.3],[25.17,-39.57],[25.34,9.64],
  [22.87,32.18],[22.81,32.63],[19.72,37.37],[17.89,37.9],[15.53,40.82],
  [15.29,42.64],[6.97,52.09],[5.94,52.35],[-.16,48.1],[-.535,48.997],
  [-2.81,46.76],[-6.4,53.07],[-7.68,53.9],[-27.78,45.15],
  [-100.07,10.51],[-98.264,5.341],[-92.382,.35],
]

// Keep the 62 empty squares at their observed positions. Use neighbours
// from the same band where people or the tower obscured an individual
// stone. The circular inlet is never used to fill in missing stones.
const recorded=new Map(layout.squares.map((c,i)=>[c.join(','),i]))
function tile(i,j) {
  if(i===0&&(j===-4||j===0||j===4))return layout.squares.length-1
  const present=recorded.get(i+','+j)
  if(present!==undefined)return present
  // A stable sample from the three nearest occupied rows, with a larger
  // neighbourhood outside the edges of V60. No procedural slab colours.
  let choice=0,best=Infinity
  for(let k=0;k<layout.squares.length-1;k++){
    const [x,y]=layout.squares[k]
    const h=Math.imul((i*7117^j*1741^k*10639),0x45d9f3b)
    const d=(Math.max(-6,Math.min(2,i))-x)**2+(Math.max(-9,Math.min(4,j))-y)**2
    const score=d*.015+((h^(h>>>16))&65535)/65536
    if(score<best){choice=k;best=score}
  }
  return choice
}

// Intersect the actual terrain triangles first with the survey footprint,
// then with the grid. Interpolating Y here is important. A second plane at
// the mean elevation would float above the eastern half of the courtyard.
function clip(poly,a,b,c) {
  if(!poly.length)return poly
  const out=[]
  let src=poly[poly.length-1],s=a*src[0]+b*src[1]+c
  for(const dst of poly){
    const d=a*dst[0]+b*dst[1]+c
    if((s<0)!==(d<0)){
      const t=s/(s-d)
      out.push(src.map((q,j)=>q+(dst[j]-q)*t))
    }
    if(d>=0)out.push(dst)
    src=dst
    s=d
  }
  return out
}
function bounds(poly) {
  const us=poly.map(p=>p[0]),vs=poly.map(p=>p[1])
  return [Math.min(...us),Math.min(...vs),Math.max(...us),Math.max(...vs)]
}

export function paveCourt(group,terrain,material) {
  const contour=boundary.map(([x,y])=>new T.Vector2(x,y))
  const parts=T.ShapeUtils.triangulateShape(contour,[]).map(ids=>{
    const poly=ids.map(i=>boundary[i])
    const planes=poly.map(([u,v],i)=>{
      const [x,y]=poly[(i+1)%3]
      return [v-y,x-u,u*y-v*x]
    })
    return {box:bounds(poly),planes}
  })
  const cache=new Map(),pos=[],tex=[],idx=[]
  const {columns,pad}=layout,rows=Math.ceil(layout.squares.length/columns)
  function section(poly){
    const [lo,back,hi,front]=bounds(poly)
    for(let i=Math.round(lo/pitch);i<=Math.round(hi/pitch);i++){
      const strip=clip(clip(poly,1,0,(.5-i)*pitch),-1,0,(.5+i)*pitch)
      if(strip.length<3)continue
      for(let j=Math.round(back/pitch);j<=Math.round(front/pitch);j++){
        const cut=clip(clip(strip,0,1,(.5-j)*pitch),0,-1,(.5+j)*pitch)
        if(cut.length<3)continue
        const key=64*i+j
        if(!cache.has(key))cache.set(key,tile(i,j))
        const cell=cache.get(key),n=pos.length/3
        for(const [u,v,h] of cut){
          const [x,z]=courtPoint(u,v)
          pos.push(x,h,z)
          tex.push((cell%columns+.5+(1-2*pad)*(u/pitch-i))/columns,
                   (Math.floor(cell/columns)+.5+(1-2*pad)*(v/pitch-j))/rows)
        }
        for(let k=2;k<cut.length;k++)idx.push(n,n+k-1,n+k)
      }
    }
  }
  const {position:p,indices:id}=terrain
  function point(i) {
    const x=p[i]-origin[0],z=p[i+2]-origin[1]
    return [ux*x+uz*z,ux*z-uz*x,p[i+1]]
  }
  for(let i=0;i<id.length;i+=3) {
    const a=id[i]*3,b=id[i+1]*3,c=id[i+2]*3
    if(Math.min(p[a],p[b],p[c])>-729||Math.max(p[a],p[b],p[c])<-872||
       Math.min(p[a+2],p[b+2],p[c+2])>-358||Math.max(p[a+2],p[b+2],p[c+2])<-485)continue
    const tri=[point(a),point(b),point(c)]
    const [l,t,r,d]=bounds(tri)
    for(const {box,planes} of parts){
      if(l>box[2]||r<box[0]||t>box[3]||d<box[1])continue
      let poly=tri
      for(const plane of planes)poly=clip(poly,...plane)
      if(poly.length>=3)section(poly)
    }
  }
  // Reflected-light readings on the lower court in C13 and the edge
  // behind the provost in M72. V60 is overhead and covers only the
  // central, more strongly lit part. Transition in plan, independent of
  // camera choice, retaining all recorded individual slab positions.
  const colours=[]
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i]-origin[0],z=pos[i+2]-origin[1]
    const u=ux*x+uz*z,v=ux*z-uz*x
    const dark=T.MathUtils.smoothstep(v+.17*u,6.06,33.74)
    const edge=T.MathUtils.smoothstep(-u+.204*v,25.246,53.88)
    // In D80 the granite in the narrow western vestibule is in shadow.
    // The orthophoto confirms that the same slab grid turns under both
    // buttresses, including a square drain east of the central lights.
    const west=T.MathUtils.smoothstep(-u,59.8,74.2)
    const scale=(.813-.549*dark-.182*edge)*(1-.55*west)
    colours.push(scale*(1-.113*dark-.32*west),scale*(1-.094*west),scale*(1-.039*dark+.166*west))
  }
  const g=new T.BufferGeometry()
  material.vertexColors=true
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  const floor=new T.Mesh(g,material)
  floor.name='Vitus · III. nádvoří · granite'
  floor.receiveShadow=true
  group.add(floor)
}
