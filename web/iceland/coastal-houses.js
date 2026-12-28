// Local metre boxes split along the returns of the original footprints.
// Roof white/blue contrasts are supported by the autumn drone and summer
// summit views. Pitches, openings and the hidden elevations are inferred.
const pearl=0xd7d8cc,grey=0xa0aaa9,blue=0x6c9cad,zinc=0xc9d3d8
const ivory=0xe0dfd2,ice=0xf7f8f6,slate=0x556066,ash=0x8f8b7c

// x limits, z limits, eave above centre terrain, rise, roof, wall, yard type
export const coastalPlan=new Map([
  [487956074,[
    [-10.2,9.8,-3.2,4.9,2.46,1.65,0x85939b,pearl,1]
  ]],
  [487956077,[
    [-7.1,7.8,-3.2,4.8,2.62,1.55,ice,pearl,1]
  ]],
  [487956078,[
    // The sea-level view resolves the near gable behind the lower group.
    [-9.4,9.2,-3.75,12,2.33,2.37,0xa4bbc7,ivory,3],
    [-5.1,.1,-6,-3.75,1.94,.5,slate,ash,0]
  ]],
  [487956083,[
    [-3.8,5.9,-8.9,.9,2.4,1.35,0x518795,pearl,2],
    [-9.9,7.7,.9,6.6,2.42,1.26,0x576563,grey,2]
  ]],
  [250746412,[
    [-4.1,4.2,-3.7,3.8,2.81,1.78,0xffffff,ivory,1]
  ]],
  [1503781673,[
    [-4,3.9,-3.2,.1,2.31,.72,zinc,grey,0],
    [0,3.9,.1,3.1,2.26,.6,zinc,grey,0]
  ]],
  [543879875,[
    [-18.2,-10.8,-9.9,9.8,3.37,1.7,pearl,grey,1],
    [-10.8,21.,-3.8,4.9,2.87,1.53,ice,ivory,1],
    [21.,26.5,-8.5,4.9,2.63,1.23,zinc,ash,0],
    [-10.8,-7.8,4.9,7.3,2.3,.57,grey,grey,0]
  ]],
  [242779393,[
    [-18.6,9.2,-13.8,-5.1,2.96,1.84,zinc,ivory,1],
    [-18.6,-13.5,-5.1,-3.,2.16,.49,grey,ash,0],
    [-.3,4.,-5.1,12.8,2.64,1.1,pearl,pearl,0],
    [4.,11.4,-5.1,-.86,2.36,1.09,grey,grey,0],
    [8.05,11.4,-.86,11.,2.58,.72,zinc,ash,0]
  ]],
  [242779398,[
    [-23.8,34.8,2.1,17.9,3.45,2.26,ice,pearl,1],
    [-23.8,-11.,-20.,2.1,3.15,1.83,blue,grey,1]
  ]]
])

const steel=0x565756,iron=0x434743,door=0x656b65
function wing(b,base,row,foot){
  const [l,r,u,v,eave,rise,tin,wall,kind]=row
  const X=(l+r)*.5,Z=(u+v)*.5,H=base+eave
  const along=kind!==3&&(r-l)>(v-u)
  const w=(along?r-l:v-u)*.5,d=(along?v-u:r-l)*.5
  const at=(x,y,z)=>along?[X+x,y,Z+z]:[X+z,y,Z-x]
  const value=(x,z)=>{const [e,,n]=at(x,0,z);return foot(e,n)}
  const block=(x,y,z,a,h,c,col,style=0)=>b.slab(...at(x,y,z),along?a:c,h,along?c:a,col,style)
  const height=Math.min(base-.46,H-2.19)
  const a=w+.16,c=d+.148,top=H+rise
  const gleam=tin===0xffffff?1.39:tin===ice?1.12:1.05
  const baseTone=kind===2?0x7c7769:0x727064
  for(const sign of [-1,1]){
    // At grazing angles only a short sliver of a wall is visible. Use
    // separated unlit panes and broad gate panels in place of lit floors.
    const z=sign*d,x=sign*w
    for(const side of [true,false]){
      const span=side?w:d
      const pt=(i,h,f=0)=>side?at(i,h,z+f*sign):at(x+f*sign,h,i)
      const slab=(i,h,f,s,g,o,col)=>side?block(i,h,z+f*sign,s,g,o,col):block(x+f*sign,h,i,o,g,s,col)
      const g=i=>side?value(i,z):value(x,i)
      const face=(a,j,r,h,f,col,t)=>b.quad(pt(a,j,f),pt(r,j,f),pt(r,h,f),pt(a,h,f),col,t)
      const strips=Math.ceil(2*span/1.13)
      for(let i=0;i<strips;i++){
        const s=-span+2*span*i/strips,t=-span+2*span*(i+1)/strips
        const low=Math.min(g(s),g(t),g(.5*(s+t)),height)-.32
        face(s,low,t,height+.023,-.011,baseTone,.71+.11*Math.cos(1.62*i))
        const shade=.829+.066*Math.sin(2.31*i+sign*3.82)
        face(s,height,t,H,.002,wall,shade)
        if(i)face(s-.018,height,s+.023,H,.009,wall,.57*shade)
      }
      slab(0,H-.224,.039,span*2+.066,.166,.077,steel)
      if(side&&kind){
        for(const t of [-1,1]){
          const x=t*(span-.29),low=g(x)-.038
          slab(x,low,.083,.099,H-.13-low,.092,steel)
        }
      }
      if(!side){
        b.tri(pt(-d,H),pt(d,H),pt(0,top),wall,.57)
        for(const k of [-1,1])b.quad(pt(0,top,.14),pt(k*c,H,.14),pt(k*c,H-.13,.14),pt(0,top-.13,.14),steel,.92)
        if((kind===1||kind===3)&&sign===1){
          const width=Math.min(4.81,d*1.347)
          const bottom=Math.min(g(0),height)
          face(-width*.5,bottom,width*.5,H-.22,.056,door,.64)
          for(let j=0;j<11;j++){
            const u=width*(j-5)/11
            face(u-.022,bottom,u+.019,H-.22,.063,door,.391)
          }
          slab(0,H-.275,.143,width+.34,.131,.184,steel)
          for(let j=0;j<2;j++)slab((j-.5)*width*.498,H-.743,.083,width*.426,.33,.041,0x24353b)
          for(const k of [-.5,0,.5])slab(width*k,bottom,.1,.078,H-.17-bottom,.123,iron)
        }
      }else if(kind){
        const count=Math.max(3,Math.floor(span*.57))
        for(let i=0;i<count;i++){
          const mid=(i+.5-count*.5)*span*1.76/count
          if((kind===2||kind===3)&&i===1){
            const start=g(mid)-.16
            slab(mid,start,.056,1.06,H-.23-start,.088,door)
            slab(mid,H-.87,.108,.464,.514,.034,0x283237)
          }else{
            const width=kind===1?1.43:1.21,height=kind===1?.462:.886
            slab(mid,H-height-.59,.038,width+.13,height+.13,.066,pearl)
            for(const k of [-1,1])slab(mid+k*width*.251,H-height-.528,.091,width*.456,height,.05,0x263035)
          }
        }
      }
    }
    const s=c*sign
    b.quad(at(-a,H,s),at(a,H,s),at(a,top,0),at(-a,top,0),tin,gleam,2*a,Math.hypot(c,rise),2.75)
    block(0,H-.14,s,2*a,.151,.078,steel)
  }
  block(0,top-.053,0,2*a+.016,.104,.157,grey)
}

export function coastalHouse(b,id,e,n,w,d,c,s,base,h,rnd,ground){
  // Keep all subsequent town draws independent of these nine records.
  if(id%4!==0)rnd()
  const floor=(x,z)=>ground.elevation(e-c*x-s*z,n-s*x+c*z)
  let width=w,depth=d
  b.frame([-e,n],c,-s,()=>{
    for(const row of coastalPlan.get(id)){
      wing(b,base,row,floor)
      width=Math.max(width,2*Math.max(-row[0],row[1])+.77)
      depth=Math.max(depth,2*Math.max(-row[2],row[3])+.77)
    }
  })
  return {w:width,d:depth,top:base+Math.max(h+Math.min(3.26,d*.193)+.62,
    ...coastalPlan.get(id).map(row=>row[4]+row[5]+.31))}
}
