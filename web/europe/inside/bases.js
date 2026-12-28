// Plate XXVI H/I, Vallardi, 1871. Diagram at 79.7 px/m, local centre
// (645,470). Read the moulding line between the floor and the shaft from
// the right-hand profile. Preserve the flat foot and deep re-entrant hollows
// between lobes on the plan. Projects in the crossing use their larger shaft.
export const profile=[
  [0,142,.46],[14,142,.85],[15,141,1.08],[15.5,137,.91],
  [17,134,.61],[21,131,.53],[24,132,.66],[26,138,.64],[27,139,.6],
  [29,140,.79],[33,141,1],[37,140,1.02],[40,138,1.22],[43,135,1.42],
  [45,131,1.24],[46,126,.87],[48,123,1.3],[50,119,1.12],[53,117,.83],
  [57,115,.78],[61,115,.68],[64,117,.56],[65.5,122,.55],[67.5,122,.74],
  [69,124,.89],[72,125,.92],[75,124,1.04],[78,121,1.36],[80,116,1.29],
  [82,113,.78],[84,113,.61],[85,116,.77],[88,117,1.12],[91,113,1.17],
  [96,108,1.32],[98,104,.88],[99,100,.84]
]
// Angle and distances from the central axis in plate pixels. The shaft
// stops and plinth respectively have a scalloped neck and a flat nose.
const radial=[
  [0,142,107],[5.6,142.6,105],[6.5,143,104],[7.25,141,103],[8,138,101],
  [10.5,136.4,98],[13,135.9,95],[16,134.8,93],[19,132.8,92],
  [21.5,127.1,94],[22.5,124,95.3]
]
export function footing(k,R){
  const lobe=radial.concat(radial.slice(1,-1).reverse().map(([a,b,c])=>[45-a,b,c]))
  const size=R/1.275
  const rows=profile.length-1
  k.grid('baseCourse',8*lobe.length,rows,(u,v)=>{
    const i=Math.round(u*8*lobe.length),idx=Math.round(v*rows)
    const [height,width,shade]=profile[idx]
    const [a,pedestal,neck]=lobe[i%lobe.length]
    const t=-(45*Math.floor(i/lobe.length)+a)*Math.PI/180
    const b=Math.min(1,Math.max(0,(width-107)/35))
    const r=width/79.7*size*(b*(pedestal/142)+(1-b)*(neck/107))
    const y=height/79.7
    return [Math.cos(t)*r,y,Math.sin(t)*r,u*5,y*.76+.1,shade]
  })
}

// A pier engaged in an aisle wall presents half of the section, with
// the central lobe projecting towards the nave. Compare im52L and the
// references for V6–V8. Do not continue it through the outside façade.
export function respond(k,x,side,axis=29.189,scale=1){
  const z=side*axis
  const surface=axis<19.2?'pierAshlar':'respond'
  const lobes=radial.filter((_,i)=>![1,3,6,9].includes(i))
  const samples=lobes.concat(lobes.slice(1,-1).reverse().map(([a,b,c])=>[45-a,b,c]))
  const stack=profile.filter((_,i)=>![2,6,8,10,13,14,18,21,24,27,31,34].includes(i))
  const arc=(u,v,width,morph,gain)=>{
    const i=Math.round(u*samples.length*4)
    const [a,base,upper]=samples[i%samples.length]
    const t=(45*Math.floor(i/samples.length)+a)*Math.PI/180
    const d=width*scale*(morph*base/142+(1-morph)*upper/107)
    const g=.642+.37*(d/(width*scale)-.864)/.148
    const u0=axis<19.2?t*1.048/10.4+(side<0?.316:.613):t*width/17.55+x*.047
    const v0=v/(axis<19.2?7.15:17.55)
    return [x+side*Math.cos(t)*d,v,z-side*Math.sin(t)*d,u0,v0,gain*g]
  }
  // The two sacristy wall piers stand forward of the wall plane. Close
  // their cut returns at every moulding so neither side is a hollow shell.
  if(axis<19.2)for(const end of [0,1]){
    const pier=(u,v,width,morph,gain)=>{
      const [X,Y,Z,U,V,S]=arc(end,v,width,morph,gain)
      const p=end?u:1-u
      return [X,Y,Z+p*side*(19.215-axis),U+.021*p,V,S*(1-.26*p)]
    }
    k.grid(surface,1,stack.length-1,(u,v)=>{
      const [y,r,g]=stack[Math.round(v*(stack.length-1))]
      return pier(u,y/79.7,r/79.7,Math.min(1,Math.max(0,(r-107)/35)),g*.915)
    })
    k.grid(surface,1,6,(u,v)=>pier(u,1.211+14.253*v,1.36,0,.946))
    k.grid(surface,1,3,(u,v)=>pier(u,15.434+1.368*v,1.43+.345*v,.8,.77))
  }
  k.grid(surface,4*samples.length,stack.length-1,(u,v)=>{
    const [y,r,g]=stack[Math.round(v*(stack.length-1))]
    return arc(u,y/79.7,r/79.7,Math.min(1,Math.max(0,(r-107)/35)),g*.915)
  })
  k.grid(surface,4*samples.length,8,(u,v)=>arc(u,1.211+14.253*v,1.36,0,1.043-.24*Math.pow(Math.abs(2*v-1),9)))
  k.grid(surface,4*samples.length,3,(u,v)=>arc(u,15.434+1.368*v,1.43+.345*v,.8,.799))
  for(const [y,r,rr] of [[15.419,1.32,1.573],[15.545,1.585,1.476],[16.395,1.56,1.758],[16.52,1.763,1.788],[16.644,1.816,1.879],[16.769,1.901,1.911]]){
    k.grid(surface,4*samples.length,1,(u,v)=>arc(u,y+.126*v,r+(rr-r)*v,.95,v?.97:.514))
  }
}
