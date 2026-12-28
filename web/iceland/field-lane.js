import survey from './map.json'

// Háls. Keep the farmhouse junction and the tip of OSM 540587370.
// The main stretch follows NATT M16-M-3390 and 3391 (1993), checked
// against the July 1991 orthophoto. Widths in metres approximate the
// worn surface, excluding the bright fringe on the older photographs.
export const fieldLaneId=540587370
const [,w,recorded]=survey.roads.find(([id])=>id===fieldLaneId)
export const fieldLane=[
  [...recorded[0],w],[-168.6,709.1,w],[-169.2,711.8,w],[-168.8,714.2,w],
  [-160.3,729.8,2.83],[-158.8,735.6,2.96],[-158.9,744.6,3.05],
  [-160.7,753.3,3.14],[-162.8,758.1,3.17],[-166.7,761.7,3.27],
  [-171.8,763.8,3.07],[-177.1,765.2,3.1],[-187.4,769.9,3.19],
  [-192.4,772.9,3.32],[-197.1,777.2,3.14],[-205.5,785.8,2.91],
  [-217.9,801.1,2.78],[-231.8,816.1,2.89],[-249.2,837.6,2.85],
  [-258.2,850.2,3.03],[-261.4,856.6,3.02],[-264.9,864.8,2.71],
  [-270.3,870.6,3.12],[-273.3,875.1,3.15],[-276.9,879.5,3.03],
  [-279.6,881.3,2.85],[-283.5,881.9,2.57],[-290.7,881.6,2.67],
  [-294.5,881.3,2.48],[-299.3,879.6,2.11],[-306.7,879.4,2.24],
  [-312.9,879.5,2.18],[-316.5,880.6,2.12],[-319.2,883.9,1.97],
  [...recorded.at(-1),1.77]
]

// Both the vegetation clearance and the visible surface use this line.
// Keep every other OSM entry and the underlying map data untouched.
export const surveyedRoads=survey.roads.map(row=>row[0]===fieldLaneId?[fieldLaneId,w,fieldLane]:row)

// Rotate the full trace into the vacant upper right of yardPaths.
// Spend more texels across the lane to resolve the two wheel marks.
const c=Math.cos(.75),s=Math.sin(.75),sx=.48,sy=1.05
const left=-141,bottom=686
export const inFieldSlot=(x,y)=>x>left&&y>bottom
export function fieldTile(e,n){
  const x=e+240,y=n-805
  return [-68+sx*(c*y-s*x),715+sy*(c*x+s*y)]
}

// Measure in world metres before the nonuniform packing. R describes
// exposed gravel, G measures distance from the two compacted tracks.
export function fieldMask(data,stride,scale){
  for(let k=1;k<fieldLane.length;k++){
    const [x,y,w]=fieldLane[k-1],[u,v,W]=fieldLane[k]
    const [a,b]=fieldTile(x,y),[A,B]=fieldTile(u,v)
    const dx=(A-a)/sx,dy=(B-b)/sy,len=Math.hypot(dx,dy)
    const i0=Math.floor((Math.min(a,A)+196-3*sx)*scale)
    const i1=Math.ceil((Math.max(a,A)+196+3*sx)*scale)
    const j0=Math.floor((Math.min(b,B)-367-3*sy)*scale)
    const j1=Math.ceil((Math.max(b,B)-367+3*sy)*scale)
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
      const e=((i+.5)/scale-196-a)/sx,n=((j+.5)/scale+367-b)/sy
      const along=(dx*e+dy*n)/len,side=Math.abs(dx*n-dy*e)/len
      const t=Math.max(0,Math.min(1,along/len)),over=along-len*t
      const edge=.5*(w+t*(W-w))-Math.hypot(side,over)
      const rut=Math.hypot(side-.765,over),p=2*(j*stride+i)
      data[p]=Math.max(data[p],Math.round(255*Math.min(1,.5+.49*edge)))
      data[p+1]=Math.max(data[p+1],Math.round(255*Math.min(1,1.28-2.82*rut)))
    }
  }
}

export const fieldLight=`
  bool inFieldSlot(vec2 tile){return tile.x>${left}.&&tile.y>${bottom}.;}
  vec3 fieldDrive(vec3 base,vec2 pt,vec3 world){
    vec2 p=pt-vec2(-240.,805.);
    vec2 tile=vec2(-68.,715.)+mat2(${-sx*s},${sy*c},${sx*c},${sy*s})*p;
    if(!inFieldSlot(tile)||tile.x> -4.||tile.y>751.)return base;
    vec2 mask=texture2D(yardPaths,(tile-vec2(-196.,367.))/vec2(192.,512.)).rg;
    if(mask.r<.012)return base;
    // In both negatives the westward arm has about half the contrast.
    float wear=1.-smoothstep(279.,321.,-pt.x);
    vec2 q=vec2(p.y-p.x,p.y+p.x);
    float patches=fbm(q*vec2(.092,.29))-.51;
    float scuff=fbm(pt*.62)-.51;
    float grit=farmSample(pt*.38,.0)-.252;
    float coarse=farmSample(mat2(.092,.114,-.114,.092)*pt,.0)-.252;
    float chip=clamp(5.68*grit+4.98*coarse,-.83,1.42);
    float speck=noise(pt*4.76)-.5;
    float broken=scuff*.81+chip*.193+.34*speck+.29*patches;
    float cover=smoothstep(.224,.791,mask.r+broken);
    float wheel=smoothstep(.22,.89,mask.g+broken*.55);
    float bare=clamp(.257+.69*wheel+.275*wear+.91*broken+.42*patches,.0,1.);
    float wet=smoothstep(-.08,.24,patches+.51*scuff);
    vec3 earth=mix(vec3(.089,.071,.048),vec3(.18,.161,.13),.37+.43*wheel+scuff);
    earth*=vec3(1.-.39*wet,1.-.31*wet,1.-.19*wet);
    vec3 norm=normalize(N.y<0.?-N:N);
    float close=1.-smoothstep(12.,68.,length(world-cameraPosition));
    if(close>.01){
      vec2 uv=pt*.163+vec2(.16,.38);
      float bed=farmSample(uv,.0);
      vec2 slope=vec2(farmSample(uv+vec2(.0027,0.),.0),farmSample(uv+vec2(.0,.0027),.0))-bed;
      norm=normalize(norm+close*vec3(slope.x*.95,.02,-slope.y*.95));
      float rock=smoothstep(.292,.472,bed+chip*.136);
      earth=mix(earth,vec3(.159,.153,.139),close*rock);
      chip+=close*(4.26*(bed-.26)+.27*speck);
    }
    earth*=clamp(.994+.576*chip+.57*scuff+.18*speck,.21,1.92);
    vec3 gravel=surface(earth,norm,.91);
    float ends=smoothstep(-321.8,-313.,pt.x)*smoothstep(695.9,698.6,pt.y);
    return mix(base,gravel,ends*cover*bare*(.48+.43*wear));
  }
`
