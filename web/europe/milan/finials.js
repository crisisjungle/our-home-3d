// Seen from the roof the western wall faces local -Z. A photographic
// contour gives height, width and a changing centre, never the depth.
// The stems and lobes have closed oval or rounded rectangular sections.
import cards from './finials.json' with {type:'json'}
import {TAU,FINIAL,TABLET,marble,CARVE} from './stone.js'

const uv=([x,y,w,h],s,t)=>[(x+.5+(w-1)*s)/2048,(y+.5+(h-1)*(1-t))/4096]
const limit=x=>Math.min(1,Math.max(0,x))

export function panel(b,key,points,uvs=[[0,0],[1,0],[1,1],[0,1]]){
  const {rect}=cards[key]
  // Top-left first is clockwise from the east. Reverse both rings so
  // ambient light is integrated on the outside of the tablet.
  b.face(...points.slice().reverse(),0xffffff,key==='tablet'?TABLET:FINIAL,
    uvs.map(([s,t])=>uv(rect,s,t)).reverse())
}

// Widths are measured parallel to the array of spires. 'side' mirrors a
// matched pair of winged figures. The reverse uses inferred sections.
export function relief(b,key,x,top,z,width,height,depth,side=1){
  const {rect,shape}=cards[key]
  const [, ,w,h]=rect
  const human=key==='group'||key.startsWith('wing')
  const column=key.startsWith('cone')
  const points=[],rings=[],texture=[]
  const leaf=shape[0].length===20
  const n=leaf?(b.level===2?32:16):b.level===2?(human?16:12):8
  const decimate=b.level===2?1:leaf?2:shape.length>30?3:2
  // On the wide roof photograph the shafts converge towards the top.
  // Undo that lean, retaining the small irregularities in each section.
  const centre=row=>.5*(row[1]+row[2])/(w-1)
  const lean=column?centre(shape[0])-centre(shape.at(-1)):0
  const bias=key==='group'?.37:key==='cross'?.27:column?.92:.69
  const sgn=x=>Math.sign(x)*Math.pow(Math.abs(x),bias)
  for(let i=0;i<shape.length;i++){
    if(i%decimate&&i!==shape.length-1)continue
    const [row,l,r]=shape[i]
    const a=(l+r)*.5,half=(r-l)*.5
    const spread=half/(w-1)
    const v=row/(h-1)
    const dz=depth*Math.min(1,Math.pow(spread*(human?4.29:2.4),.73))
    const centreX=x+lean*(1-v)*width
    const ring=[]
    for(let j=0;j<n;j++){
      const t=j*TAU/n,dx=leaf?Math.cos(t):sgn(Math.cos(t))
      const u=(a-side*dx*half)/(w-1)
      const k=Math.sin(t)
      const wave=human?Math.cos(u*TAU*3)*.147*Math.min(1,v*3):.089*Math.cos(4*t)
      const fold=key==='group'&&v<.62?.04*Math.sin(v*TAU*6):0
      // In the large flowers the outer curls overlap the base of the
      // stalk. Sampling depth independently keeps the undercuts local.
      const dr=leaf?Math.sign(k)*depth*shape[i][3+Math.min(j,n-j)*32/n]/255:sgn(k)*dz*(1+wave+fold)
      const p=[centreX+side*(.5-u)*width,top-v*height,z-dr]
      ring.push(p)
      texture.push(uv(rect,u,v))
    }
    rings.push(ring)
    if(!i||i===shape.length-1)points.push([centreX+side*(.5-a/(w-1))*width,top-v*height,z])
  }
  const offset=b.uv.length
  b.skin(rings,0xffffff,FINIAL)
  for(let i=0;i<texture.length;i++){
    b.uv[offset+3*i]=texture[i][0]
    b.uv[offset+3*i+1]=texture[i][1]
  }
  // The reverse and abrupt horizontal returns of the group are not
  // photographed. Resolve their own material per triangle instead of
  // interpolating through empty space between two atlas rectangles.
  const first=offset/3
  const end=b.i.length
  for(let k=end-(rings.length-1)*n*6;!leaf&&k<end;k+=3){
    const a=b.i[k],c=b.i[k+1],d=b.i[k+2]
    const j=(a-first)%n
    const u=b.p[3*a]-b.p[3*d],v=b.p[3*c]-b.p[3*d]
    const depth=b.p[3*a+2]-b.p[3*d+2],w=b.p[3*c+2]-b.p[3*d+2]
    const vertical=Math.abs(b.p[3*a+1]-b.p[3*d+1])+Math.abs(b.p[3*c+1]-b.p[3*d+1])
    const top=Math.abs(u*w-v*depth)>vertical*Math.max(Math.hypot(u,depth),Math.hypot(v,w))*.82
    if(top||human&&j>n/2){
      const point=i=>b.p.slice(3*i,3*i+3)
      // Duplicate the three vertices only at a change of material.
      for(const old of [a,c,d]){
        const m=b.p.length/3
        b.p.push(...point(old))
        b.c.push(193,174,154)
        b.n.push(...b.n.slice(3*old,3*old+3))
        b.uv.push(0,0,CARVE)
        b.i[k+(old===a?0:old===c?1:2)]=m
      }
    }
  }
  for(let i=0;i<2;i++){
    const row=i?rings.at(-1):rings[0]
    for(let j=0;j<n;j++){
      const k=(j+1)%n
      b.face(points[i],row[i?k:j],row[i?j:k],null,marble,CARVE)
    }
  }
}

// Measurements on a 2x inspection of Z44. A row is [v, left, right,
// forward projection, half depth]. Projection and half depth are model
// estimates in the same scale. Separate bodies leave the hand, knee and
// shield contours visible when the observer moves off the central axis.
const stoneGroup=[
  // Stem and continuous shaped ledge.
  [[1929,4321,4477,0,68],[1970,4317,4473,0,78],[2064,4311,4464,0,72],[2094,4257,4522,0,94]],
  [[1874,4181,4627,6,74],[1900,4146,4638,17,100],[1931,4140,4642,13,115],
    [1946,4153,4642,5,91],[1967,4152,4633,0,74],[1983,4191,4603,0,49]],
  // Recessed plane, behind the figures and their attributes.
  [[1724,4187,4602,-17,39],[1730,4164,4621,-12,46],[1822,4158,4626,-10,54],
    [1907,4163,4622,-5,48]],
  // Central figure, hair, draped torso and exposed lower legs.
  [[1452,4396,4406,24,7],[1456,4388,4411,26,15],[1466,4382,4418,29,24],
    [1483,4377,4423,30,30],[1497,4375,4426,28,29],[1508,4375,4427,27,28],
    [1522,4371,4428,20,24],[1528,4356,4442,18,36],[1536,4342,4447,15,43],
    [1562,4335,4454,24,56],[1587,4333,4458,27,63],[1609,4339,4454,27,65],
    [1634,4331,4450,30,69],[1664,4324,4458,32,61],[1683,4318,4462,34,69],
    [1716,4312,4474,33,66],[1748,4314,4479,33,61],[1767,4302,4468,32,53],
    [1786,4303,4466,31,51],[1803,4325,4455,31,33],[1811,4360,4448,33,22]],
  [[1743,4351,4396,58,30],[1772,4353,4394,65,24],[1802,4353,4389,72,19],
    [1845,4366,4388,79,12],[1872,4367,4382,84,10],[1883,4366,4391,91,11]],
  [[1747,4395,4429,57,23],[1771,4394,4433,61,27],[1806,4383,4426,62,26],
    [1836,4383,4406,72,17],[1864,4374,4395,85,12],[1882,4370,4391,95,12]],
  // Raised hands and sleeves.
  [[1542,4305,4311,72,5],[1553,4300,4314,73,11],[1568,4299,4328,67,14],
    [1588,4302,4337,60,22],[1607,4301,4334,48,22],[1632,4299,4339,33,34],
    [1651,4304,4336,19,31],[1667,4311,4325,21,19]],
  [[1543,4483,4489,69,5],[1551,4475,4493,71,12],[1567,4464,4495,62,17],
    [1582,4457,4494,57,23],[1604,4457,4497,41,23],[1634,4456,4503,31,34],
    [1655,4450,4496,22,27],[1673,4455,4483,20,15]],
  // Seated figures. Avoid a single slab crossing above both heads.
  [[1702,4161,4186,39,12],[1711,4149,4199,45,28],[1729,4142,4203,47,37],
    [1752,4151,4200,42,31],[1766,4152,4201,36,29],[1782,4147,4236,34,40],
    [1800,4140,4261,41,45],[1819,4139,4254,47,57],[1848,4142,4265,51,54],
    [1879,4153,4280,50,55],[1904,4154,4279,42,47]],
  [[1730,4244,4269,57,15],[1746,4238,4280,59,21],[1766,4240,4285,63,28],
    [1780,4227,4283,64,30],[1796,4224,4277,63,26],[1808,4231,4265,60,19]],
  [[1815,4326,4336,57,11],[1829,4302,4353,67,24],[1851,4262,4340,70,29],
    [1871,4240,4331,73,31],[1892,4256,4324,71,30],[1904,4303,4339,70,17]],
  [[1718,4603,4629,34,13],[1727,4586,4642,39,25],[1746,4574,4642,44,33],
    [1761,4582,4638,42,28],[1786,4572,4627,35,30],[1803,4525,4634,38,49],
    [1822,4510,4637,42,59],[1867,4490,4637,50,53],[1898,4504,4635,41,48]],
  [[1740,4496,4506,52,7],[1755,4488,4515,69,14],[1775,4484,4519,68,19],
    [1800,4499,4528,62,23],[1823,4497,4531,51,27],[1841,4506,4532,42,18]],
  [[1814,4430,4444,69,12],[1824,4422,4457,80,23],[1849,4401,4484,84,30],
    [1862,4383,4502,83,32],[1883,4359,4517,80,31],[1899,4354,4522,70,22]],
  [[1810,4582,4599,79,11],[1821,4562,4611,85,17],[1843,4547,4613,93,22],
    [1863,4544,4610,99,21],[1884,4552,4595,102,19],[1893,4563,4588,101,13]]
]

export function threeFigures(b){
  const {rect}=cards.group
  const q=.001195
  for(const [index,levels] of stoneGroup.entries()){
    const flat=index<3,n=b.level===2?12:8
    const xz=[],skin=[],rear=[],uvs=[]
    for(const [v,left,right,f,r] of levels){
      const y=(1452-v)*q,mid=.5*(left+right),half=.5*(right-left)
      const x=(4392-mid)*q,z=-.064-q*f
      xz.push([x,y,z])
      const east=[],west=[]
      for(let j=0;j<=n;j++){
        const a=j*Math.PI/n
        const dx=q*half*Math.cos(a),w=q*r*(flat?Math.pow(Math.sin(a),.33):Math.sin(a))
        const u=mid-dx/q
        const billow=index===3?v>1596&&v<1740?.117*Math.cos((v-1597)*.145+Math.cos(a)**2*4.9):0:0
        const turn=flat?.076*Math.sin(u*.064):0
        east.push([x+dx,y,z-w*(1+billow+turn)])
        west.push([x-dx,y,z+w])
        uvs.push(uv(rect,limit((u-4150)/526),limit((v-1452)/638)))
      }
      skin.push(east)
      rear.push(west)
    }
    let start=b.uv.length
    b.skin(skin,0xffffff,FINIAL,false)
    for(const [u,v] of uvs){
      b.uv[start]=u;b.uv[start+1]=v
      start+=3
    }
    b.skin(rear,marble,CARVE,false)
    for(const i of [0,levels.length-1]){
      const centre=xz[i]
      for(const row of [skin[i],rear[i]])for(let j=0;j<n;j++){
        b.face(centre,row[i?j+1:j],row[i?j:j+1],null,marble,CARVE)
      }
    }
  }
}
