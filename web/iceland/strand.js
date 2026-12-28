import {MathUtils,DataTexture,RedFormat,LinearFilter} from 'three'
import survey from './map.json'

// On this beach the OSM line runs along the top of the shingle. At the
// southern end the DEM there is still about 2.5 m above the bay. Estimated
// offsets east of the way, in metres every 40 m north from N2960. Constrain
// them by the 0.5 m ÍslandsDEM contour and the dark-water edge of the July
// 2023 Sentinel crop. Smooth through the reefs where they do not agree.
const offsets=[
  22,20,15,19,18,13,10,8,8,7,6,4,3,6,14,14,10,5,2,1,
  3,3,-2,-2,2,-5,-12,-10,-11,2,-6,0,-7,-16,-18,-24,-19,-4,
  -3,8,5,-11,-18,-29,-27,-12,5
]
const {smoothstep,lerp,clamp}=MathUtils
const shore=survey.shores.find(([id])=>id===7993023)[1]
function beach(n){
  const j=shore.findIndex(([,y])=>y>n)
  const [e,a]=shore[j-1],[x,b]=shore[j]
  const t=clamp((n-2960)/40,0,offsets.length-1),i=Math.min(Math.floor(t),offsets.length-2)
  return lerp(e,x,(n-a)/(b-a))+lerp(offsets[i],offsets[i+1],t-i)
}

// The 20 m wet-cell mask also clipped both arms of the lake behind the
// shingle. Trace the dark water on the July 11, 2023 Sentinel-2B 26WPT
// crop (R<32, G<44, B>0.8G), smooth at 8 m, simplify to 3.4 m. These
// local EN metres constrain the plan only. Keep the existing water datum.
const lake=[
  -1371,3697, -1385,3698, -1413,3714, -1483,3737, -1571,3737, -1588,3745,
  -1592,3761, -1587,3805, -1597,3841, -1614,3869, -1625,3905, -1655,3933,
  -1668,3955, -1682,4019, -1698,4057, -1699,4073, -1689,4105, -1688,4127,
  -1705,4177, -1729,4213, -1727,4229, -1717,4241, -1697,4248, -1682,4237,
  -1663,4199, -1657,4150, -1645,4139, -1591,4133, -1523,4145, -1473,4147,
  -1441,4135, -1430,4105, -1437,4021, -1409,3942, -1395,3924, -1333,3890,
  -1309,3889, -1289,3896, -1241,3933, -1227,3951, -1207,4001, -1220,4099,
  -1195,4131, -1181,4167, -1167,4173, -1151,4169, -1107,4115, -1099,4097,
  -1091,4053, -1096,4009, -1085,3967, -1094,3891, -1118,3851, -1132,3799,
  -1160,3743, -1181,3713, -1211,3706, -1267,3712, -1289,3741, -1299,3745,
  -1353,3704
]
function lakeBank(e,n,h){
  if(e<=-1750||e>-1050||n<3660||n>4340)return h
  let inside=false,d2=Infinity
  for(let i=0,j=lake.length-2;i<lake.length;j=i,i+=2){
    const x=lake[j],z=lake[j+1],dx=lake[i]-x,dz=lake[i+1]-z
    if((z>n)!==(lake[i+1]>n)&&e<x+(n-z)*dx/dz)inside=!inside
    const t=clamp(((e-x)*dx+(n-z)*dz)/(dx*dx+dz*dz),0,1)
    d2=Math.min(d2,(e-x-t*dx)**2+(n-z-t*dz)**2)
  }
  const distance=Math.sqrt(d2)
  // A few isolated wet cells extend north of the western arm. The
  // eastern limit keeps the outer coast and the beach correction intact.
  if(distance>(e<-1520?90:46))return h
  // On the east bank a narrow track runs above the water. Leave the
  // dry triangles which carry both verges at their original heights.
  const reach=lerp(22,8,smoothstep(e,-1230,-1190))
  const strength=inside!==(h<0)?1:1-smoothstep(distance,.32*reach,reach)
  const grade=clamp((inside?-.155:.155)*distance,-1.25,3.6)
  return lerp(h,grade,strength*smoothstep(e,-1750,-1730))
}

// Interpolate the original bay triangles outside a two-cell margin. The
// wet and dry halves use the same slope at zero, so the intersection runs
// across the diagonals without snapping to the closest row of DEM samples.
export function northwestBeach(parent,lattice){
  const e=-1760,n=4780,step=10,nx=123,ny=183
  const heights=new Float32Array(nx*ny)
  for(let j=0;j<ny;j++){
    const z=n-step*j
    const x=beach(z)+.61*Math.sin(.152*z)+.34*Math.cos(.367*z)
    const grade=clamp(parent.sample(x-22,z)/22,.115,.218)
    const fade=smoothstep(n-z,0,30)*smoothstep(z-2960,0,60)
    for(let i=0;i<nx;i++){
      const east=e+i*step,y=lakeBank(east,z,parent.sample(east,z)),d=x-east
      const amount=fade*(1-smoothstep(Math.abs(d),16,42))
      heights[j*nx+i]=lerp(y,Math.max(-3.7,d*grade),amount)
    }
  }
  return lattice(e,n,nx,ny,step,heights)
}

// The old atlas measures distance from uncorrected 5 m land cells. Build a
// small local field from the *rendered* zero contour, including both sides
// of the cape and the curved shingle beach. One texel spans three metres.
const west=-1760,south=1440,width=1024,height=1152,pitch=3
// Ten units per texel give 30 cm per unit. Reserve 16 negative units
// for the land side and halve the precision past the first 24 metres.
const zero=16,units=10,band=8,split=zero+band*units,limit=split+2*(255-split)
export function breakerMap(terrain){
  const data=new Uint16Array(width*height).fill(limit)
  const {elevation,spacing}=terrain
  function mark(x,z,u,v){
    const dx=(u-x)/pitch,dz=(v-z)/pitch
    const q=dx*dx+dz*dz
    if(q<1e-10)return
    x=(x-west)/pitch-.5;z=(z-south)/pitch-.5
    const left=Math.max(0,Math.ceil(x+Math.min(0,dx)-band))
    const right=Math.min(width-1,Math.floor(x+Math.max(0,dx)+band))
    const bottom=Math.max(0,Math.ceil(z+Math.min(0,dz)-band))
    const top=Math.min(height-1,Math.floor(z+Math.max(0,dz)+band))
    for(let j=bottom;j<=top;j++){
      const b=j-z
      for(let i=left,k=left+j*width;i<=right;i++,k++){
        const a=i-x,t=clamp((a*dx+b*dz)/q,0,1)
        const d=((a-dx*t)**2+(b-dz*t)**2)*units*units
        if(d<(data[k]-zero)**2)data[k]=zero+Math.round(Math.sqrt(d))
      }
    }
  }
  function section(x,z,a,u,v,b,s,t,c){
    const f=a/(a-b),g=a/(a-c)
    mark(lerp(x,u,f),lerp(z,v,f),lerp(x,s,g),lerp(z,t,g))
  }
  function triangle(x,z,a,u,v,b,s,t,c){
    if((b<0)===(c<0)){
      if((a<0)!==(b<0))section(x,z,a,u,v,b,s,t,c)
    }else if((a<0)===(b<0))section(s,t,c,x,z,a,u,v,b)
    else section(u,v,b,s,t,c,x,z,a)
  }
  // Probe the bay on the parent lattice first. Only its coastal cells
  // need a full-resolution visit. The diagonal runs SW to NE in EN space.
  const stride=20,east=west+width*pitch,north=south+height*pitch
  const row=new Float32Array(Math.ceil(width*pitch/stride)+1)
  const fine=new Float32Array(1+Math.ceil(stride/spacing(west,south,east,north)))
  for(let n=south;n<north;n+=stride){
    let a,b
    for(let e=west,k=0;k<row.length;e+=stride,k++){
      const c=elevation(e,n),d=row[k]
      if(n>south&&k&&Math.min(a,b,c,d)<.6&&Math.max(a,b,c,d)>-.6){
        const x0=e-stride,z0=n-stride
        const step=Math.min(stride,spacing(x0+.01,z0+.01,e-.01,n-.01))
        // Reuse the parent corners and the last row of each coastal
        // patch. The two triangles of adjacent cells share these heights.
        fine[0]=a
        for(let x=x0+step,i=1;x<=e;x+=step,i++)fine[i]=x===e?d:elevation(x,z0)
        for(let z=z0+step;z<=n;z+=step){
          let lo=fine[0]
          fine[0]=z===n?b:elevation(x0,z)
          for(let x=x0+step,i=1;x<=e;x+=step,i++){
            const hi=x===e&&z===n?c:elevation(x,z)
            triangle(x-step,z-step,lo,x,z-step,fine[i],x,z,hi)
            triangle(x-step,z-step,lo,x-step,z,fine[i-1],x,z,hi)
            lo=fine[i];fine[i]=hi
          }
        }
      }
      row[k]=c;a=d;b=c
    }
  }
  // Within 24 m the crests follow point-to-segment distance. Beyond
  // the break, two chamfer passes suffice for the change of water colour.
  for(const s of [1,-1]){
    for(let j=1;j<height-1;j++){
      const row=(s>0?j:height-1-j)*width
      for(let i=1;i<width-1;i++){
        const k=row+(s>0?i:width-1-i),above=k-width*s
        if(data[k]>=split)data[k]=Math.min(data[k],units+data[k-s],units+data[above],
          14+data[above-1],14+data[above+1])
      }
    }
  }
  // Retain the dry sign across the two texels bracketing the waterline.
  // Bilinear filtering then preserves the zero crossing at grazing angles.
  const bytes=new Uint8Array(data.length)
  for(let k=0;k<data.length;k++){
    const d=data[k]
    if(d<2*zero&&elevation(west+(k%width+.5)*pitch,south+(Math.floor(k/width)+.5)*pitch)>0)
      bytes[k]=2*zero-d
    else bytes[k]=d>split?split+((d-split+1)>>1):d
  }
  const field=new DataTexture(bytes,width,height,RedFormat)
  field.magFilter=field.minFilter=LinearFilter
  field.needsUpdate=true
  return field
}
export const breakerDistance=`
uniform sampler2D shoreField;
float localCoast(vec2 en,float regional){
  vec2 uv=(en-vec2(${west}.,${south}.))/vec2(${width*pitch}.,${height*pitch}.);
  float weight=1.-smoothstep(.442,.492,max(abs(uv.x-.5),abs(uv.y-.5)));
  float code=255.*texture2D(shoreField,uv).r;
  float d=max(0.,code-${zero}.+max(0.,code-${split}.))*.003;
  return mix(regional,d,weight);
}
`
