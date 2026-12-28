// Fellsendi. The footprints and bearings come from OSM ways 223927463
// and 223927497. The east gable, north dormer and detached low shed are
// scaled from the 2015 photograph. Unseen openings are approximate.
const zinc=0x8e9da4,cap=0x526065,rain=0x475156,trim=0xabaea9
const pine=0x273b38,night=0x121e23,block=0x696761,cedar=0x544139

// Local +Z points outside the wall. Window recesses remain on the
// physical facade, with the same view-dependent reflection as the town.
function opening(b,x,y,z,w,h,door=false){
  const fill=door?0x544f46:0xe4e3cf
  b.slab(x,y,z,w+.092,h+.088,.075,night)
  b.slab(x,y+.039,z+.034,w,h,.078,door?trim:0x8c978d)
  const sill=door? .63:.07,glass=h-sill-.072
  if(door)b.slab(x,y+.074,z+.087,w-.135,.519,.061,fill)
  b.quad([x-w/2+.064,y+sill,z+.083],[x+w/2-.064,y+sill,z+.083],
         [x+w/2-.064,y+sill+glass,z+.083],[x-w/2+.064,y+sill+glass,z+.083],night,.84,1,1,-2.21)
  if(!door){
    b.slab(x,y-.039,z+.065,w+.106,.074,.137,cap)
    if(w>1.12)b.slab(x,y+.063,z+.093,.048,h-.06,.044,trim)
  }else b.slab(x+.285,y+.94,z+.122,.133,.022,.061,0xaca69a)
}
function eave(b,length,z,y){
  b.slab(0,y-.139,z,length,.127,.099,rain)
  for(const sign of [-1,1]){
    const x=sign*(length*.5-.545)
    b.tube(x,y-3.06,z*.967,.047,.047,2.99,rain,7)
    b.slab(x,y-.241,z*.983,.105,.108,.234,rain)
  }
}
function northDormer(b,ridge,pitch){
  const middle=.563,front=3.752,w=1.464,a=ridge-.72,low=ridge-2.152
  const base=z=>ridge-z*pitch
  const start=(ridge-a)/pitch,corner=(ridge-low)/pitch
  for(const k of [-1,1]){
    const x=middle+w*k
    b.tri([x,base(front)-.074,front],[x,low,corner-.123],[x,low,front],pine,.96)
    b.quad([middle,a,start-.1],[x,low,corner-.119],[x,low,front+.142],[middle,a,front+.142],
      0xb1bac0,k===1? .78:1.16,2.05,2.39,2.75)
    b.quad([middle,a,front+.142],[x,low,front+.142],[x,low-.119,front+.142],[middle,a-.119,front+.142],trim)
  }
  const l=middle-w,r=middle+w
  b.tri([l,low,front],[middle,a-.03,front],[r,low,front],pine)
  b.quad([l,base(front)-.051,front],[r,base(front)-.051,front],[r,low,front],[l,low,front],
    pine,.96,2*w,low-base(front),3.31)
  opening(b,middle,base(front)+.091,front,1.44,1.107)
}
function dwelling(b,w,d,base){
  const x=w*.5,z=d*.5,L=x+.236,Z=z+.245
  const eaveY=base+3.058,rise=3.722,ridge=eaveY+rise,pitch=rise/Z
  b.slab(0,base-2.35,0,w-.063,2.376,d-.07,block,3.272)
  b.slab(0,base,0,w,eaveY-base,d,pine,3.31)
  for(const sign of [-1,1]){
    const X=x*sign
    b.tri([X,eaveY,-z],[X,ridge,0],[X,eaveY,z],pine,.934)
    b.quad([-L,eaveY,Z*sign],[L,eaveY,Z*sign],[L,ridge,0],[-L,ridge,0],
      zinc,sign===1?1.077:.786,2*L,Math.hypot(Z,rise),2.75)
    eave(b,2*L,Z*sign,eaveY)
    for(const k of [-1,1]){
      const v=k*L,q=Z*sign
      b.quad([v,eaveY,q],[v,ridge,0],[v,ridge-.178,0],[v,eaveY-.178,q],zinc)
      b.quad([v,eaveY-.178,q],[v,ridge-.178,0],[v-.28*k,ridge-.178,0],[v-.28*k,eaveY-.178,q],cap,.84)
    }
    b.frame([X,0],0,-sign,()=>{
      opening(b,-2.8,base+.81,.015,.853,1.218)
      opening(b,2.68,base+.81,.015,.969,1.218)
      opening(b,0,base+.134,.015,1.072,2.149,sign===-1)
      opening(b,0,eaveY+.199,.015,1.084,2.148,sign===-1)
      if(sign<0){
        b.slab(0,base-.447,.554,1.63,.605,.918,block,3.272)
        b.slab(0,base-.576,1.196,1.79,.579,.385,block,3.272)
        b.slab(0,eaveY+.107,.133,1.44,.108,.285,cap)
        b.slab(0,eaveY+.685,.214,1.424,.043,.042,rain)
        for(let j=-4;j<=4;j++)b.slab(j*.166,eaveY+.17,.214,.021,.54,.021,rain)
      }
    })
    b.frame([0,z*sign],sign,0,()=>{
      for(const j of [-3.56,-.471,3.046])opening(b,j,base+.707,.015,1.51,1.36)
    })
  }
  b.slab(0,ridge-.065,0,L*2+.044,.115,.172,cap)
  northDormer(b,ridge,pitch)
  return ridge+.064
}
function shed(b,base){
  // Surveyed L with a broad garage bay at its eastern end. Both wings
  // meet at z=-.55 m. The high slit window faces the courtyard.
  const h=3.208,z=-.55
  b.slab(.545,base-2.09,-2.27,13.99,2.644,3.44,block,3.276)
  b.slab(.545,base+.54,-2.27,13.99,h-.54,3.44,cedar,3.064)
  b.slab(.545,base+h,-2.27,14.204,.124,3.61,cap)
  for(const x of [-6.45,7.54]){
    b.slab(x,base-.99,-2.27,.12,1.62,3.473,block)
    b.slab(x,base+.644,z-.18,.106,h-.61,.16,rain)
  }
  b.frame([0,z],1,0,()=>{
    for(let i=0;i<4;i++)opening(b,1.679+i*1.037,base+1.789,.008,.95,.47)
    b.slab(.326,base,.034,1.265,2.314,.105,0x3c3530,3.33)
    b.slab(.743,base+.978,.106,.126,.029,.056,trim)
  })
  const x=-3.825,y=base-.278
  b.slab(x,base-2.12,1.92,5.25,2.788,4.94,block,3.273)
  b.slab(x,base+.646,1.92,5.25,2.522,4.94,0x523d30,3.067)
  b.slab(x,base+3.134,1.92,5.398,.136,5.032,cap)
  b.slab(x,y,4.435,3.785,2.516,.125,0x2c2924)
  b.slab(x,y,4.487,3.615,2.437,.11,0x554737,3.33)
  b.slab(x,y,4.553,.049,2.435,.035,0x4c4944)
  for(const k of [-1,1]){
    for(const t of [.49,1.97])b.slab(x+k*1.675,y+t,4.543,.25,.073,.023,cap)
    b.slab(x+k*.132,y+.984,4.563,.028,.201,.038,trim)
  }
  // The long strip visible in #174 sits on the east end of the bay.
  b.frame([-6.45,.2],0,1,()=>{
    for(let i=0;i<4;i++)opening(b,.363+i*.908,base+1.793,.013,.826,.52)
  })
  b.slab(x,y-.38,4.869,3.889,.397,.721,block,3.276)
  return base+h+.163
}

// The gate, short white rails and utility pole are visible in #174.
// Their offsets from the mapped house are estimates in local metres.
function verge(b,e,n,a,t,ground,obstacle){
  const en=(x,z)=>[e-a*x-t*z,n-t*x+a*z]
  const height=(x,z)=>ground.elevation(...en(x,z))
  const white=0x97978c
  function fence(x0,z0,x1,z1,count,tall){
    const len=Math.hypot(x1-x0,z1-z0),span=len/count
    b.frame([x0,z0],(x1-x0)/len,(z1-z0)/len,()=>{
      let previous
      for(let i=0;i<=count;i++){
        const x=i*span,h=height(x0+(x1-x0)*i/count,z0+(z1-z0)*i/count)
        b.slab(x,h-.36,0,.088,tall+.43,.083,white)
        b.slab(x,h-.12,0,.147,.253,.142,0x514e43)
        if(i){
          for(const lift of [.124,.49,tall]){
            const width=lift===tall? .081:.057
            const l=previous+lift,r=h+lift
            for(const z of [-.031,.031]){
              b.quad([x-span,l,z],[x,r,z],[x,r+width,z],[x-span,l+width,z],white)
            }
            b.quad([x-span,l+width,-.031],[x,r+width,-.031],[x,r+width,.031],
              [x-span,l+width,.031],white)
          }
        }
        previous=h
      }
    })
  }
  fence(-5.73,4.72,-6.73,7.66,2,1.082)
  fence(-6.73,7.66,3.42,8.06,7,1.082)
  fence(3.42,8.06,3.1,12.62,4,1.082)
  fence(3.1,12.62,6.82,12.81,4,1.84)
  fence(6.82,12.81,7.23,8.69,4,1.84)
  const x=-46.683,z=-1.355,h=height(x,z)
  b.tube(x,h-.537,z,.123,.071,8.638,0x4b3930,8)
  b.slab(x-.07,h+7.897,z,.12,.187,1.936,white)
  for(const k of [-1,1])b.tube(x-.07,h+8.073,z+k*.687,.052,.062,.169,0x312f29,6)
  obstacle(...en(x,z),.42,1.99,h+8.242,a,t)
}

export function fellsendi(b,id,e,n,w,d,c,s,base,rnd,shades,glows,ground,obstacle){
  const house=id===223927463
  // Reverse the OSM angle of the shed so that the two local coordinate
  // frames point in the same direction. Keep the town random sequence.
  const a=house?c:-c,t=house?s:-s,az=Math.atan2(t,a)
  let top
  b.frame([-e,n],a,-t,()=>{
    if(house){
      top=dwelling(b,w,d,base)
      verge(b,e,n,a,t,ground,obstacle)
    }else top=shed(b,base)
  })
  shades.project(e,n,w,d,az,top-base-.82)
  const px=e-t*d*.536,pz=n+a*d*.536
  glows.push([-px,base+1.64,pz,(house? .69:.255)+rnd()*.267])
  shades.light(px,pz,house?5.25:2.83)
  return {top}
}
