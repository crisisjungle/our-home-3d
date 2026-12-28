// Dark turf visible in the Caio Cezar 34476928 flight and both municipal
// images. Each control is east, north and an apparent width in metres.
// The intervening slope is not resolved. Keep the two traces separate.
export const bands=[
  // The lower trace moves west 1.4 m and north 2.4 m on the existing lattice.
  [[-81.73,562.24,.79],[-79.31,564.15,1.21],[-76.57,565.59,1.39],
    [-74.06,567.38,1.06],[-71.57,569.19,1.31],[-68.89,570.74,1.34],
    [-66.21,572.26,1.18],[-63.78,574.09,1.41],[-61.61,576.37,1.06],
    [-59.15,578.23,.98],[-58.23,578.7,.52]],
  [[-24.4,597.3,.42],[-22.16,599.68,.81],[-20.54,601.95,.96],
    [-19.66,605.04,.79],[-18.78,608.13,.73],[-18.84,611.31,.89],
    [-19.58,614.37,.84],[-20.1,615.33,1.03],[-21.18,618.14,.78],
    [-21.98,621.06,.99],[-23.06,623.87,1.04],[-23.98,626.74,1.09],
    [-25.17,629.52,.98],[-26.32,632.32,.91],[-27.05,635.25,.99],
    [-28.45,637.91,.78],[-29.39,640.78,1.02],[-30.31,643.68,1.12],
    [-31.71,646.36,1.01],[-33.07,649.05,.87],[-33.78,652,1.02],
    [-34.85,654.82,.89],[-36.04,657.6,1.07],[-37.19,660.38,1.22],
    [-38.1,663.26,1.06],[-39.25,666.05,.86],[-40.65,668.73,.93],
    [-41.65,671.58,.91],[-42.09,672.48,.48]]
]

// Visit grid points in the two ribbons. Measure signed distance across
// the line to distinguish the uphill shoulder. Fade out at the tips.
function walk(scale,phase,visit,reach=1.83){
  for(const line of bands)for(let i=1;i<line.length;i++){
    const [e,n,w]=line[i-1],[E,N,W]=line[i]
    const dx=E-e,dz=N-n,len=dx*dx+dz*dz
    const lower=line===bands[0],limit=lower?reach:1.83,pad=limit+.03
    const a=Math.floor((Math.min(e,E)-pad)*scale)
    const b=Math.ceil((Math.max(e,E)+pad)*scale)
    const c=Math.floor((Math.min(n,N)-pad)*scale)
    const d=Math.ceil((Math.max(n,N)+pad)*scale)
    for(let j=c;j<d;j++)for(let u=a;u<b;u++){
      const x=(u+phase)/scale-e,z=(j+phase)/scale-n
      const t=Math.min(1,Math.max(0,(x*dx+z*dz)/len))
      const distance=Math.hypot(x-t*dx,z-t*dz)
      if(distance>limit)continue
      const fade=i===1?Math.min(1,.15+t*1.4):i===line.length-1?Math.min(1,.12+(1-t)*2.21):1
      visit(u,j,distance,w+(W-w)*t,x*dz>z*dx,fade,lower)
    }
  }
}

// Beyond the lanes, the green channel of the drive mask has no wheel
// tracks. Use that space for a soft distance field. Nothing is stamped
// into the red gravel channel used by planting, chips and landings.
export function pastureMask(data,stride,scale){
  walk(scale,.5,(u,j,d,width,side,fade,lower)=>{
    const k=((j-367*scale)*stride+u+196*scale)*2+1
    // The northwest edge fades into a darker apron. It shows up in
    // both drone flights and the winter photographs. Extend the mask
    // only, leaving the shorter geometry query and gravel untouched.
    let apron=0
    if(lower&&!side){
      const uphill=Math.min(1,Math.max(0,(u/scale+76)/13))
      const radius=4.26-.86*uphill
      apron=(.526-.092*uphill)*Math.min(1,(radius-d)/(radius-1.24))
    }
    data[k]=Math.max(data[k],Math.round(255*fade*Math.max(apron,1-d/width)))
  },4.26)
}

// The imagery resolves a dark core and rough edges, not a reliable
// depth. Raise small clumps of sod on those edges, leaving the bottom
// at the DEM. A sparse 20 cm lattice shares both the yard draw call and
// its diagonal convention. The flight query uses these same vertices.
export function pastureBanks(positions,indices,elevation,hummock){
  const vertices=new Map(),step=4096,scale=5
  walk(scale,0,(u,j,d,width,side,fade)=>{
    const id=j*step+u
    if(vertices.has(id)&&vertices.get(id).d<=d)return
    vertices.set(id,{e:u/scale,n:j/scale,d,width,side,fade})
  })
  for(const [id,{e,n,d,width,side,fade}] of vertices){
    const clump=hummock(e*.97+n*.46,n*1.53)
    const edge=hummock(e*2.47+.21*clump,n*2.31)
    const x=(d-.51*width-.177*clump)/(.317+.095*edge)
    const hump=Math.exp(-x*x)*(side?.106:.082)
    const taper=Math.min(1,(1.83-d)/.59)
    const rise=(hump+.032+.019*edge)*(.93+.392*clump+.275*edge)*fade*taper
    vertices.set(id,positions.length/3)
    positions.push(-e,elevation(e,n)+rise-.058,n)
  }
  for(const [id,a] of vertices){
    const b=vertices.get(id+1),c=vertices.get(id+step),d=vertices.get(id+step+1)
    if(b!==undefined&&c!==undefined&&d!==undefined)indices.push(a,d,c,a,b,d)
  }
  return (xyz,e,n)=>{
    if(e< -84||e> -16||n<557||n>675)return 0
    const x=e*scale,z=n*scale,i=Math.floor(x),j=Math.floor(z),id=j*step+i
    const a=vertices.get(id),b=vertices.get(id+1),c=vertices.get(id+step),d=vertices.get(id+step+1)
    if(a===undefined||b===undefined||c===undefined||d===undefined)return 0
    const u=x-i,v=z-j
    return xyz[a*3+1]*(1-Math.max(u,v))+xyz[d*3+1]*Math.min(u,v)+xyz[(u>v?b:c)*3+1]*Math.abs(u-v)
  }
}

// Place short tufts on the same edges. The middle is lower and rougher.
// Preserve the measured terrain height where a cut is only inferred.
export function pastureFringe(rnd,blade){
  for(const line of bands)for(let i=1;i<line.length;i++){
    const [e,n,w]=line[i-1],[E,N,W]=line[i]
    const dx=E-e,dz=N-n,len=Math.hypot(dx,dz)
    const count=Math.ceil(len*10.71)
    for(let j=0;j<count;j++){
      const t=(j+rnd())/count
      const side=rnd()>.52?1:-1
      const axis=side*(w+(W-w)*t)*(.24+1.101*rnd()**1.52)/len
      const x=e+dx*t-dz*axis,z=n+dz*t+dx*axis
      const wind=Math.atan2(-dz,dx)+side*.86+.73*rnd()
      const h=.106+.171*rnd(),dry=.243+.465*rnd()
      const hue=.33+.617*rnd()
      blade(x,z,h,.75+.84*rnd(),wind,dry,hue)
      if(rnd()>.52)blade(x+.09*rnd(),z+.13*rnd(),.77*h,1.26,wind-.41,dry,hue*.76)
    }
  }
}

export const pastureLight=`
  vec3 brokenTurf(vec3 base,vec2 pt,float field){
    bool low=pt.x> -87.&&pt.x< -54.&&pt.y>556.&&pt.y<583.;
    bool high=pt.x> -46.&&pt.x< -15.&&pt.y>593.&&pt.y<676.;
    if(field<.031||!(low||high))return base;
    float broken=noise(pt*vec2(1.426,1.887))-.5;
    float clods=noise(pt*5.79+broken)-.5;
    float roots=farmSample(pt*.515+.042*clods,0.);
    // A pixel covering most of the bank averages its distance field
    // with the clear ground on either side. Recover some of that width
    // at grazing angles. Up close the clumps break across the centre.
    float span=length(fwidth(pt));
    float footprint=smoothstep(.074,.63,span);
    float tufts=smoothstep(.527,.896,noise(pt*.458)+.212*broken);
    float gap=field*(1.+.129*footprint)+.371*broken+.268*clods-(.41-.228*footprint)*tufts;
    float edge=smoothstep(.063,.543,gap);
    float dark=smoothstep(.197,.712,gap);
    float along=noise(pt*.495);
    float exposed=smoothstep(.1,.83,along+.21*broken);
    float wear=max(.22,.934+.741*clods+2.06*(roots-.235));
    vec3 soil=mix(vec3(.396,.277,.212),vec3(.101,.064,.056),exposed)*wear;
    soil+=vec3(.073,.09,.06)*(1.-footprint)*(.49+clods+tufts);
    if(low){
      float top=smoothstep(-71.,-60.,pt.x);
      soil+=vec3(.055,.049,.037)*(.39+3.57*top);
      // Once a pixel spans the dark core, include its grassy margins.
      edge*=1.-.48*smoothstep(.94,1.47,span);
    }
    vec3 damp=mix(vec3(.494,.602,.551),soil,dark);
    return base*mix(vec3(1.),damp,edge);
  }
`
