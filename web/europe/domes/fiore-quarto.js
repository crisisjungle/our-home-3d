// Florence. View Z0VtWKrbVfo at 00:09 for the three kinds of nave field.
// The exposed third-bay aisle follows Joanbanjo's photograph. See
// quarto.py for control points, quarto_stones.py for occlusions and cuts.
import { tex } from './stonework.js'
import { pair } from './sanctuary.js'

const half=2.746, carpet=half*3
const rise=3.47
const finish=(map,gain=1)=>tex(map,0xfffbf6,null,gain)
const page=finish('fiQuarto',1.025)
const wheel=finish('fiWheel'),axle=finish('fiAxle'),sill=finish('fiSill')
const chain=finish('fiChain'),ledger=finish('fiLedger')

// Both axes refer to the local frame. U runs east along X. The V origin
// of the source image is at the north (negative Z) end. No stacked panels.
function rect(b,x0,z0,x1,z1,material,uv){
  const p=[[x0,0,z0],[x0,0,z1],[x1,0,z1],[x1,0,z0]]
  const coords=[[0,0],[0,1],[1,1],[1,0]].map(([u,v])=>uv?uv(u,v):[u,1-v])
  b.surface(p,material,coords)
}

// The photographed kneelers cover most of the fourth-bay corner panels.
// Reduce the sky contribution directly under the rows and the barrier,
// retaining the actual photographed stone. A single continuous floor
// avoids depth conflicts with separate semi-transparent shadow patches.
function carvedFloor(b,x0,z0,x1,z1,material,read){
  const n=Math.ceil(Math.abs(x1-x0)/.318),m=Math.ceil(Math.abs(z1-z0)/.324)
  const finish={...material,vertex:([x,,z])=>{
    const y=Math.abs(z)
    const row=Math.max(0,Math.min(9,Math.round((x+7.74)/1.31)))
    const d=Math.hypot(x+7.74-1.31*row,Math.max(0,Math.abs(y-4.76)-2.718))
    const rail=Math.hypot(y-8.874,Math.max(0,Math.abs(x+.088)-7.806))
    const r=Math.hypot(9.923-Math.abs(x),y-9.94)
    const occlusion=.873-.391*Math.exp(-3.37*d*d)-.21*Math.exp(-14.23*rail*rail)
      -.294*Math.exp(-2.28*Math.max(0,r-1.37)**2)
    return [occlusion,occlusion*.974,occlusion*.948]
  }}
  const point=(u,v)=>[x0+(x1-x0)*u,0,z0+(z1-z0)*v]
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const a=i/n,c=(i+1)/n,y=j/m,d=(j+1)/m
    b.surface([point(a,y),point(a,d),point(c,d),point(c,y)],finish,
      [read(a,y),read(a,d),read(c,d),read(c,y)])
  }
}

// The four subimages are 752 px square, with eight pixels of edge padding.
function tile(i,u,v){
  return [((i%2)*768+8.5+751*u)/1536,1-(Math.floor(i/2)*768+8.5+751*v)/1536]
}

function sideBand(b,sign,extent,centre){
  // Follow the photographed pairs of octagons to the pale oblong tablet.
  // The vertical screen orientation on the south side reverses.
  const x0=-2.064,x1=1.157
  const band=(lo,hi,mat,first=0,last=1)=>{
    rect(b,lo,sign*(centre-rise),hi,sign*8.196,mat,(u,v)=>[first+u*(last-first),1-v])
  }
  band(x0,x1,ledger)
  for(const s of pair){
    const start=s<0?x0:x1
    for(let j=0;j<5;j++){
      const a=start+s*j*2.14
      if(Math.abs(a)>=extent)break
      const b=s*Math.min(extent,Math.abs(a)+2.14)
      const f=Math.abs(a-b)/2.14
      band(a,b,chain,j%2, j%2?1-f:f)
    }
  }
}

// Joanbanjo's west wheel is 5.900 m west of the third-bay axis.
// The column and the corner circle of the adjacent large roundel, both
// outside the fitted decoration, identify the bay independently.
export function thirdAisle(b,cx,sign,bay){
  b.frame(cx,0,0,()=>{
    const centre=sign<0?15.071:14.53
    const z0=(centre+rise)*sign,z1=(centre-rise)*sign
    const extent=bay*.5, start=3.48, station=5.9, edge=2*station-start
    rect(b,-start,z0,start,z1,wheel)
    for(const s of pair){
      // The second axial panel is placed by reflection across the big
      // perspective wheel. Its relationship is clear on the engraving.
      rect(b,s*edge,z0,s*start,z1,axle)
      const mid=station+3.179,z=centre*sign
      for(const k of pair){
        const d=s*(k<0?edge:extent)
        for(const t of pair){
          rect(b,s*mid,z+1.538*t,d,z+rise*t,sill)
          rect(b,s*mid,z+1.538*t,d,z,sill,(u,v)=>[u,1-v*.759])
        }
      }
    }
    // The southern band at c0_4 uses its own, much closer exposure.
    if(sign<0)sideBand(b,sign,extent,centre)
    else rect(b,-extent,z1,extent,10.721*sign,chain,(u,v)=>[u,1-(.04+v*.141)])
    for(let j=-6;j<6;j++){
      rect(b,extent*j/6,z0,extent*(j+1)/6,18.97*sign,page,(u,v)=>tile(3,.5*u,.22*v))
    }
  })
}

export function fourthBay(b,x,bay){
  const extent=bay*.5
  b.frame(x,0,0,()=>{
    // Four gridded corners, four quincunxes and a single six-lobed centre.
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
      const key=j&&k?0:j||k?1:2
      carvedFloor(b,(2*j-1)*half,(2*k-1)*half,(2*j+1)*half,(2*k+1)*half,page,
        (u,v)=>tile(key,k<0?1-v:v,j>0?u:1-u))
    }
    for(const s of pair){
      band(b,carpet*s,-carpet,extent*s,carpet,6,true)
      fourthAisle(b,s,extent)
    }
    // The measured choir cartouches start at X = 87.593 m. The plan
    // shows two bands of diamonds flanking three circular bosses and two
    // oblongs between the end of the nave and that outer octagon.
    const depth=87.593-x
    for(let i=0;i<5;i++){
      const a=(i-2.5)*2.94, c=a+2.94
      rect(b,extent,a,depth,c,page,(u,v)=>tile(3,(i%2+v)*.5,1-u))
    }
  })
}

const spoke=finish('fiSpokes'), rosa=finish('fiRosa'),lace=finish('fiLace')
const uv=(x,y)=>[x/1536,1-y/1152]
function band(b,x0,z0,x1,z1,n,cross=false){
  // On the north side, Z is negative. The gutter is in texture pixels.
  const tx=(t)=>x0+(x1-x0)*t,tz=(t)=>z0+(z1-z0)*t
  for(let j=0;j<n;j++){
    const a=j/n,c=(j+1)/n,odd=(j+1)%2
    const p=(u,v)=>uv(8.75+(odd+u)*309.5,776.5+367*v)
    if(cross)carvedFloor(b,x0,tz(a),x1,tz(c),spoke,(u,v)=>p(v,u))
    else carvedFloor(b,tx(a),z0,tx(c),z1,spoke,p)
  }
}
function fourthAisle(b,sign,extent){
  const c=sign<0?15.071:14.53,mid=3.11,outer=c+rise,inner=c-rise
  const field=(a,h,i)=>rect(b,a,sign*inner,h,sign*outer,spoke,
    (u,v)=>uv(i*768+8.5+751*v,384+(u-.5)*751*Math.abs(h-a)/6.94))
  field(-mid,mid,1)
  for(const s of pair){
    field(mid*s,carpet*s,0)
    band(b,s*carpet,sign*inner,s*extent,sign*outer,2,true)
  }
  if(sign<0)band(b,-extent,-carpet,extent,-inner,7)
  else{
    // Haklai's foreground has the large red diamond at X=74.86 m and
    // the thin oblong on the adjacent panel. Continue at the same pitch,
    // trimming only the two end tiles against the pier centre lines.
    const split=9.089
    for(const [x,pitch,z0,z1,material] of [
      [76.44-71.291,1.292,carpet,split,lace],
      [74.86-1.028-71.291,3.21,split,inner,rosa],
    ]){
      for(let i=Math.floor((-extent-x)/pitch);x+pitch*i<extent;i++){
        const start=x+pitch*i,lo=Math.max(-extent,start),hi=Math.min(extent,start+pitch)
        if(hi>lo)carvedFloor(b,lo,z0,hi,z1,material,(u,v)=>[(lo-start+(hi-lo)*u)/pitch,1-v])
      }
    }
  }
  for(let j=-6;j<6;j++){
    rect(b,extent*j/6,sign*outer,extent*(j+1)/6,sign*18.97,page,(u,v)=>tile(3,.5*u,.176*v))
  }

  // The five disks by the oblique passage under the high vault. The
  // procession from each aisle turns onto the outer cartouche pavement.
  const end=extent+3.397
  rect(b,extent,sign*inner,end,sign*outer,spoke,(u,v)=>uv(776.5+751*v,776.5+367*u))
  const far=108-20.407*Math.SQRT2-71.291-.011
  const near=end-inner
  const span=outer-inner
  const anchor=2*inner+near
  const pitch=(span*2+far-near)/3
  // Clip each oblong or roundel tile against the two long edges. This
  // register is turned 45 degrees to meet the octagonal choir pavement.
  function clip(poly,v,sign){
    const out=[]
    for(let j=0;j<poly.length;j++){
      const p=poly[j],q=poly[(j+1)%poly.length]
      const a=(p[1]-v)*sign,c=(q[1]-v)*sign
      if(a>=0)out.push(p)
      if(a*c<0)out.push([p[0]+(q[0]-p[0])*a/(a-c),v])
    }
    return out
  }
  for(let i=0;i<3;i++){
    const start=anchor+i*pitch
    const pos=(u,v)=>[(u+v)*.5,(u-v)*.5]
    const loop=[pos(start,near),pos(start,far),pos(start+pitch,far),pos(start+pitch,near)]
    const pts=clip(clip(loop,inner,1),outer,-1)
    b.surface(pts.map(([x,z])=>[x,0,sign*z]),page,pts.map(([x,z])=>
      tile(3,((x+z-start)/pitch+i%2)*.5,1-(x-z-near)/(far-near))))
  }
  // Triangular return between the right-angled and diagonal fields.
  const corners=[[end,inner],[end,outer],[end+span,outer]]
  for(const [d,m] of [[0,0x867e71],[.134,0xe3d3b9],[.631,0x8e8479],[.731,0xe4d8c5]]){
    const pts=corners.map(([x,z])=>[x+(end+span*.2929-x)*d/span*3.414,0,sign*(z+(outer-span*.2929-z)*d/span*3.414)])
    if(d===0)continue
    const p=d===.134?0:d===.631?.134:.631
    const prev=corners.map(([x,z])=>[x+(end+span*.2929-x)*p/span*3.414,0,sign*(z+(outer-span*.2929-z)*p/span*3.414)])
    for(let k=0;k<3;k++){
      const j=(k+1)%3
      b.surface([prev[k],prev[j],pts[j],pts[k]],d===.631?0xe3d5c1:0x70675b)
    }
    if(d===.731)b.surface(pts,m)
  }
}
